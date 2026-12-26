// A deduction puzzle on top of the actual ward. No narration or remote model decides what is true.
(function(g){
  'use strict'
  const {integer,day,places,people}=g
  const stickers=['银杏','浪花','月牙','燕子','山茶','风车','星星','贝壳']
  const belongings=[
    ['底片','装着河湾老街最后一天的照片。'],['校样','书页边上还有作者的铅笔字。'],
    ['木工图','纸上画着一张能看见大桥的长椅。'],['旧车票','背面写着第一次独自远行的日期。'],
    ['烘焙手册','每页都是试过几十次才留下的配方。'],['压花册','里面夹着第一片薄荷叶。'],
    ['报名回执','夜校要凭这张回执登记。'],['小扳手','手柄上有师傅刻的一个小小的林字。'],
    ['借书卡','纸卡上记着第一场河边读书会的名单。'],['旧相册','封面夹着一张外婆年轻时的照片。'],
    ['车铃','有点掉漆，转两下却还会响。'],['集邮册','就差一张灯塔邮票。'],
    ['家书','信纸上留着孩子画的铅笔小狗。'],['怀表','是工坊最后一批手工机芯。'],
    ['布样','为店门口的小猫选了几种挡雨的布。'],['明信片','山那边的老人托他带回来的。'],
    ['速写本','快要画完的十六处街景。'],['画展门票','原本打算放学后给女儿一个惊喜。'],
    ['船模','船舱里藏了一枚小小的指南针。'],['饭盒','盖子里贴了同事们的合影。']
  ]
  const objects=[
    ['值班本','半页值班本'],['票夹','压在夹子下的回单'],['印台','沾着蓝墨的存根'],['碎纸篓','拼起来的登记条']
  ]
  function empty(){return {serial:0,solved:0,stars:0,perfect:0,current:null,archive:[]}}
  function generator(seed) {
    let state=1+Math.abs(seed%2147483646)
    return n=>{state=state*16807%2147483647;return Math.floor(state/2147483647*n)}
  }
  function shuffle(values,rand){
    const arr=values.slice()
    for(let i=arr.length-1;i>0;i--){
      const j=rand(i+1)
      ;[arr[i],arr[j]]=[arr[j],arr[i]]
    }
    return arr
  }
  const range=n=>Array.from({length:n},(_,i)=>i)
  function permutations(a){
    if(a.length<2)return [a]
    return a.flatMap((x,i)=>permutations(a.filter((_,j)=>i!==j)).map(b=>[x,...b]))
  }
  const pool=new Map()
  function universe(n){
    if(!pool.has(n)){
      const p=permutations(range(n)),set=[]
      for(const tags of p)for(const bins of p)set.push({tags,bins})
      pool.set(n,set)
    }
    return pool.get(n)
  }
  // A row is [relation, first index, second index, polarity]. tags[person] and
  // bins[person] are independent permutations; both are indexed in local case order.
  function matches(row,state){
    const [kind,a,b,yes]=row
    const {tags,bins}=state
    const hit=kind===0?tags[a]===b:kind===1?bins[a]===b:kind===2?bins[tags.indexOf(a)]===b:
      kind===3?bins[a]<bins[b]:kind===4?bins[tags.indexOf(a)]<bins[tags.indexOf(b)]:Math.abs(bins[a]-bins[b])===1
    return hit===yes
  }
  function code(person,bin,n){return person*n+bin}
  function pair(c,state=c){
    const i=state.tags.indexOf(c.target)
    return code(i,state.bins[i],c.n)
  }
  function count(mask){
    let n=0
    for(;mask;mask&=mask-1)n++
    return n
  }
  // Derive all compatible answers from a subset of cards. The player's crossed-out
  // guesses never enter this calculation. 4 persons × 4 lockers fit in a 16-bit set.
  const cache=new WeakMap()
  function possibilities(c){
    let tables=cache.get(c)
    if(!tables){
      const max=1<<c.facts.length
      const table=new Uint16Array(max),faults=new Uint8Array(max)
      for(const state of universe(c.n)){
        let subset=0
        for(let k=0;k<c.facts.length;k++)if(matches(c.facts[k],state))subset|=1<<k
        if(c.fault==null)table[subset]|=1<<pair(c,state)
        else for(let person=0;person<c.n;person++){
          // Hypothesise exactly one mistaken recollection. Desk records cannot be inverted.
          const mask=subset^(1<<(c.n+person))
          table[mask]|=1<<pair(c,state)
          faults[mask]|=1<<person
        }
      }
      // Subset union: a witness is allowed to be missing; a contradiction is not.
      for(let bit=1;bit<max;bit*=2)for(let j=0;j<max;j++)if(!(j&bit)){
        table[j]|=table[j|bit]
        faults[j]|=faults[j|bit]
      }
      tables={table,faults}
      cache.set(c,tables)
    }
    return tables
  }
  const options=(c,mask=c.pinned)=>possibilities(c).table[mask]
  const mistakes=(c,mask=c.pinned)=>possibilities(c).faults[mask]
  const one=x=>x!==0&&(x&(x-1))===0
  const sufficient=(c,mask=c.pinned)=>one(options(c,mask))&&(c.fault==null||
      (mask>>c.n)===(1<<c.n)-1&&one(mistakes(c,mask)))
  function proof(c,mask=c.found){
    if(!sufficient(c,mask))return 0
    let answer=mask
    for(let part=mask;part;part=(part-1)&mask){
      if(count(part)<count(answer)&&sufficient(c,part))answer=part
    }
    return answer
  }
  function validSet(c){
    const scenes=(1<<c.n)-1,all=(1<<(c.n*2))-1
    return options(c,all)===(1<<pair(c))&&(c.fault==null||mistakes(c,all)===(1<<c.fault))&&
      !one(options(c,scenes))&&!one(options(c,all^scenes))&&count(proof(c,all))>=c.n
  }
  function candidates(c,i){
    const out=[]
    const scene=i<c.n
    for(let kind=0;kind<=(c.n===3?2:5);kind++){
      if(!scene&&(kind===2||kind===4))continue
      for(let a=0;a<c.n;a++)for(let b=0;b<c.n;b++){
        if(!scene&&a!==i-c.n)continue
        if(kind>=3&&a===b)continue
        const row=[kind,a,b,true]
        row[3]=matches(row,c)
        if(kind>=3&&!row[3])continue
        // No single receipt names either half of the answer outright.
        if(row[3]&&(kind===0&&b===c.target||kind===1&&c.tags[a]===c.target||kind===2&&a===c.target))continue
        if(c.fault!=null&&i===c.n+c.fault)row[3]=!row[3]
        out.push(row)
      }
    }
    return out
  }
  function createFacts(c,rand){
    const pools=range(2*c.n).map(i=>candidates(c,i))
    for(let t=0;t<320;t++){
      const facts=pools.map(p=>p[rand(p.length)])
      if(new Set(facts.map(f=>f.slice(0,3).join(','))).size!==facts.length)continue
      if(c.n===4&&!facts.some(f=>f[0]>2))continue
      const probe={...c,facts}
      if(validSet(probe))return facts
    }
    // Construct a proof by exclusion if sampling yielded too many ambiguous boards.
    // All non-owners rule out the target. All other lockers are excluded by the stubs.
    const k=c.tags.indexOf(c.target),j=(k+1)%c.n
    if(c.fault!=null){
      // Fallback: adapt a finite, verified pattern to the case's actual labels.
      const first=c.fault===k?j:c.fault,last=3-first-k
      const stubs=c.fault===k?
        [[2,c.tags[last],c.bins[first],false],[2,c.tags[last],c.bins[k],false],[0,first,c.target,false]]:
        [[0,last,c.tags[last],true],[0,first,c.target,false],[2,c.tags[first],c.bins[first],true]]
      const testimony=[]
      testimony[k]=c.fault===k?[1,k,c.bins[first],true]:[0,k,c.tags[first],false]
      testimony[first]=[0,first,c.tags[first],c.fault===k]
      testimony[last]=c.fault===k?[0,last,c.tags[last],true]:[1,last,c.bins[last],true]
      const alt=shuffle(stubs,rand).concat(testimony)
      if(!validSet({...c,facts:alt}))throw Error('Ambiguous witness file')
      return alt
    }
    const desk=range(c.n).filter(i=>i!==k).map(i=>[2,c.target,c.bins[i],false])
    if(c.n===4){
      const l=(k+2)%c.n
      desk.push(c.bins[j]<c.bins[l]?[3,j,l,true]:[3,l,j,true])
    }else desk.push([1,j,c.bins[j],true])
    const witness=range(c.n).map(i=>i===k?[0,i,c.tags[j],false]:[0,i,c.target,false])
    const fallback=shuffle(desk,rand).concat(witness)
    if(!validSet({...c,facts:fallback}))throw Error('Unexpected ambiguous tray')
    return fallback
  }
  const allowed=loc=>!['home'].includes(places[loc].type)
  function sites(w,n){
    if(![3,4].includes(n))return []
    const m=w.t%1440
    if(m<420||m>1290)return []
    return places.filter(k=>allowed(k.id)).map(k=>({id:k.id,people:w.p.filter(p=>p.at===k.id&&!p.trip).map(p=>p.i)}))
      .filter(r=>r.people.length>=n)
  }
  function available(w,n){
    const b=w.cases
    if(b.current||pending(w)||![3,4].includes(n))return null
    // Only search copies. The real city advances after the player confirms a dispatch.
    let sample=w
    const since=b.archive[0]?.started??-1440
    for(let step=0;step<=300;step++){
      if(sample.t>=since+120){
        const places=sites(sample,n)
        if(places.length)return {t:sample.t,places}
      }
      if(sample===w)sample=structuredClone(w)
      g.advance(sample,5)
    }
    return null
  }
  function build(w,n,place,disputed=false){
    if(disputed&&n!==3)return null
    const found=sites(w,n).find(k=>k.id===place)
    if(!found)return null
    const serial=w.cases.serial+1
    const rand=generator(w.seed+239*serial+place*117+n*83+w.t*7)
    const group=shuffle(found.people,rand).slice(0,n)
    const others=shuffle(w.p.filter(p=>!p.trip&&p.at!==place).map(p=>p.i),rand)
    if(others.length<2)return null
    const owner=others.find(id=>!w.cases.archive.slice(0,4).some(r=>r.owner===id))??others[0]
    const source=others.find(i=>i!==owner)
    const c={serial,n,place,started:w.t,deadline:w.t+(n===3?105:130),group,owner,source,
      heardAt:w.p[source].at,tags:shuffle(range(n),rand),bins:shuffle(range(n),rand),
      seals:shuffle(range(stickers.length),rand).slice(0,n),target:rand(n),claim:rand(n),
      found:0,pinned:0,marks:0,pick:null,heard:false,assisted:false,errors:0,notes:[]}
    c.fault=disputed?rand(n):null
    c.flag=null
    c.facts=createFacts(c,rand)
    return c
  }
  function take(w,n,place,disputed=false){
    if(disputed&&n!==3)return false
    const task=available(w,n)
    if(!task||!task.places.some(p=>p.id===place))return false
    g.advance(w,task.t-w.t)
    const c=build(w,n,place,disputed)
    if(!c)return false
    w.cases.current=c;w.cases.serial++
    g.record(w,'caseStart',[c.owner],`${people[c.owner].name}请调查局找回${belongings[c.owner][0]}。`,
      `${places[place].name}的寄存登记簿被水浸湿了。${n} 份寄存袋的编号需要重新核实。`,{place})
    return true
  }
  function clue(c,index){
    const [kind,a,b,yes]=c.facts[index]
    const speaker=index>=c.n
    const p=i=>speaker&&index-c.n===i?'我':people[c.group[i]].name
    const ink=i=>stickers[c.seals[i]]+'印'
    const bin=i=>`${i+1} 号柜`
    switch(kind){
      case 0:return `${p(a)}${yes?'经手了':'没经手'}带${ink(b)}的袋子。`
      case 1:return `${p(a)}登记的${yes?'是':'不是'}${bin(b)}。`
      case 2:return `带${ink(a)}的袋子${yes?'放在':'不在'}${bin(b)}。`
      case 3:return `${p(a)}的柜号比${p(b)}的小。`
      case 4:return `${ink(a)}的柜号比${ink(b)}的小。`
      case 5:return `${p(a)}和${p(b)}的柜号相差 1。`
    }
  }
  const claimTrue=c=>c.tags[c.claim]===c.target
  function sourceName(c,i){return i<c.n?objects[i][1]:people[c.group[i-c.n]].name+'的证词'}
  const timeCost=(c,i)=>i===c.n*2?10:i<c.n?10:15
  function inspect(w,i){
    const c=w.cases.current
    if(!c||!integer(i,0,c.n*2))return false
    const rumor=i===c.n*2
    if(rumor?c.heard:!!(c.found&(1<<i)))return false
    const cost=timeCost(c,i)
    if(w.t+cost>=c.deadline)return false
    if(rumor)c.heard=true
    else{c.found|=1<<i;c.pinned|=1<<i}
    g.advance(w,cost)
    c.notes.push({i,t:w.t})
    return true
  }
  function pin(w,i){
    const c=w.cases.current
    if(!c||!integer(i,0,2*c.n-1)||!(c.found&(1<<i)))return false
    c.pinned^=1<<i
    return true
  }
  function mark(w,id){
    const c=w.cases.current
    if(!c||!integer(id,0,c.n*c.n-1))return false
    c.marks^=1<<id
    if(c.pick===id)c.pick=null
    return true
  }
  function choose(w,id){
    const c=w.cases.current
    if(!c||!integer(id,0,c.n*c.n-1))return false
    c.pick=c.pick===id?null:id
    if(c.pick!==null)c.marks&=~(1<<id)
    return true
  }
  function hint(w){
    const c=w.cases.current
    if(!c||!c.found)return false
    const all=options(c,c.found)
    c.assisted=true
    c.pinned=proof(c)||c.found
    c.marks=((1<<(c.n*c.n))-1)^all
    if(c.fault!=null&&sufficient(c))c.flag=Math.log2(mistakes(c))
    if(c.pick!==null&&!(all&(1<<c.pick)))c.pick=null
    return true
  }
  function pending(w){
    const c=w.cases.archive[0]
    return c?.delivery&&!c.delivery.finished?c:null
  }
  function destination(w){
    const c=pending(w)
    if(!c)return null
    const p=w.p[c.owner]
    return c.delivery.taken===null?c.place:p.trip?.to??p.at
  }
  function tip(w){
    const c=pending(w)
    if(!c)return 0
    const p=w.p[c.owner]
    return Math.min(12,Math.max(0,p.cash-p.rentDue-g.housing.rent(w,p.i)-p.reserve-(p.ate?0:8)))
  }
  function pickup(w){
    const c=pending(w)
    if(!c||!w.life||c.delivery.taken!==null||w.life.place!==c.place)return false
    c.delivery.taken=w.t
    g.life.note(w,`在${places[c.place].name}取到了${people[c.owner].name}的${belongings[c.owner][0]}。`)
    return true
  }
  function deliver(w,method){
    const c=pending(w)
    if(!c||!['tip','gift','post'].includes(method))return false
    const i=c.owner,p=w.p[i],personal=method!=='post'
    if(personal&&(!w.life||c.delivery.taken===null||!g.life.here(w,i)||!g.life.openHours(w)))return false
    const fee=method==='tip'?tip(w):0
    if(method==='tip'&&!fee)return false
    const title=people[i].name+'的'+belongings[i][0]
    const text=personal?`你亲手送回了${title}。`:`邮局代为送回了${title}。`
    const delta=method==='gift'?3:method==='tip'?1:0
    const why=personal?`${fee?'收到 '+fee+' 元谢礼。':'没有收取谢礼。'}交情增加 ${delta} 点。`:
      w.t>=c.delivery.due?'超过送还期限，邮局接手。':'交给邮局代送。'
    if(personal){
      p.cash-=fee
      w.life.cash+=fee
      g.life.gain(w,i,delta)
      g.life.note(w,text+why)
    }
    p.mood=Math.min(100,p.mood+(personal?9:5))
    Object.assign(c.delivery,{finished:w.t,method,fee})
    g.record(w,'caseDelivery',[i],text,why,{place:personal?p.at:4,change:-fee})
    return true
  }
  function close(w,outcome,verdict=0,personal=false){
    const b=w.cases,c=b.current
    if(!c)return false
    const solved=outcome==='solved',truth=claimTrue(c)
    const checked=solved&&c.heard&&verdict===(truth?1:2)
    const stars=solved?1+Number(!c.assisted&&c.errors===0)+Number(checked):0
    const r={...c,outcome,verdict,stars,ended:w.t}
    if(solved&&personal)r.delivery={due:g.at(day(w.t)+1,20),taken:null,finished:null}
    b.current=null
    b.archive.unshift(r)
    if(b.archive.length>10)b.archive.pop()
    b.stars+=stars;b.solved+=Number(solved);b.perfect+=Number(stars===3)
    const owner=w.p[c.owner],carrier=c.group[c.tags.indexOf(c.target)]
    owner.mood=Math.max(0,Math.min(100,owner.mood+(solved?personal?0:6:-2)))
    if(solved){
      g.bond(w,c.owner,carrier,1)
      if(w.life&&!personal){
        g.life.gain(w,c.owner,1)
        g.life.note(w,`找回了${people[c.owner].name}的${belongings[c.owner][0]}，交情增加 1 点。`)
      }
    }
    if(checked){
      const affected=c.group[c.claim]
      w.p[affected].mood=Math.min(100,w.p[affected].mood+3)
      g.bond(w,affected,c.source,1)
    }
    const text=solved?`${people[c.owner].name}的${belongings[c.owner][0]}${personal?'已经找到，等新邻居送回':'已送回'}。`:'值班员调取了备份登记，代为归还失物。'
    const why=solved?`由${people[carrier].name}经手，寄存在 ${pair(c)%c.n+1} 号柜。${checked?truth?'转述已核实。':'误传已更正。':'未发布转述结论。'}`:'委托错过期限或已交还值班员。'
    g.record(w,'caseEnd',[c.owner,carrier],text,why,{place:c.place})
    return true
  }
  function submit(w,verdict=0,personal=false){
    const c=w.cases.current
    if(!c||!integer(verdict,0,2)||verdict!==0&&!c.heard)return 'invalid'
    if(c.pick===null||c.fault!=null&&c.flag==null)return 'empty'
    if(!sufficient(c))return 'short'
    if(c.pick!==pair(c)||c.fault!=null&&c.flag!==c.fault){
      c.errors++
      g.advance(w,15)
      return w.cases.current?'wrong':'timeout'
    }
    close(w,'solved',verdict,personal)
    return 'solved'
  }
  function tick(w){
    const c=w.cases.current
    if(c&&w.t>=c.deadline)close(w,'timeout')
    const job=pending(w)
    if(job&&w.t>=job.delivery.due)deliver(w,'post')
  }
  function validate(w){
    const b=w.cases,person=i=>integer(i,0,19),place=k=>integer(k,0,places.length-1)
    if(!b||!integer(b.serial,0,10000000)||!integer(b.solved,0,b.serial)||!integer(b.perfect,0,b.solved)||
       !integer(b.stars,b.solved,b.solved*3)||!Array.isArray(b.archive)||b.archive.length!==Math.min(10,b.serial-Number(!!b.current)))return false
    function record(c,live,num){
      if(c?.broadcast!==undefined&&(live||c.outcome!=='solved'||c.broadcast!==true))return false
      if(!c||c.serial!==num||![3,4].includes(c.n)||!place(c.place)||!allowed(c.place)||!place(c.heardAt)||c.place===c.heardAt||
        !integer(c.started,500,w.t)||c.started%5||c.deadline!==c.started+(c.n===3?105:130))return false
      const n=c.n,within=i=>integer(i,0,n-1),set=(a,fn)=>Array.isArray(a)&&a.length===n&&a.every(fn)&&new Set(a).size===n
      if(!set(c.tags,within)||!set(c.bins,within)||!set(c.seals,i=>integer(i,0,stickers.length-1))||
        !set(c.group,person)||!person(c.owner)||!person(c.source)||new Set([...c.group,c.owner,c.source]).size!==n+2||
        !within(c.target)||!within(c.claim)||!integer(c.found,0,(1<<(2*n))-1)||!integer(c.pinned,0,c.found)||
        (c.pinned&c.found)!==c.pinned||typeof c.assisted!=='boolean'||typeof c.heard!=='boolean'||!integer(c.errors,0,9)||
        !integer(c.marks,0,(1<<(n*n))-1)||!(c.pick===null||integer(c.pick,0,n*n-1))||
        !Array.isArray(c.facts)||c.facts.length!==n*2||!Array.isArray(c.notes)||c.notes.length>2*n+1)return false
      if(c.fault!=null&&(n!==3||!within(c.fault))||c.flag!=null&&(!within(c.flag)||c.fault==null))return false
      for(const [i,f] of c.facts.entries()){
        if(!Array.isArray(f)||f.length!==4||!integer(f[0],0,n===3?2:5)||!within(f[1])||!within(f[2])||
          typeof f[3]!=='boolean'||f[0]>=3&&!f[3]||matches(f,c)===(c.fault!=null&&i===n+c.fault)||
          i>=n&&([2,4].includes(f[0])||f[1]!==i-n))return false
      }
      let seen=0,t=c.started
      for(const row of c.notes){
        if(!row||!integer(row.i,0,2*n)||!integer(row.t,t+timeCost(c,row.i),Math.min(c.deadline-5,w.t))||
          row.t%5||seen&(1<<row.i))return false
        t=row.t;seen|=1<<row.i
      }
      if(seen!==(c.found|(c.heard?1<<(2*n):0))||!validSet(c))return false
      if(live)return c.deadline>w.t&&c.ended===undefined
      if(!['timeout','solved','returned'].includes(c.outcome)||!integer(c.ended,t,Math.min(w.t,c.deadline))||
        !integer(c.verdict,0,2)||c.verdict&&!c.heard)return false
      if(c.outcome!=='solved')return c.stars===0&&!c.delivery
      if(c.delivery!==undefined){
        const x=c.delivery
        if(!x||x.due!==g.at(day(c.ended)+1,20)||
          (x.taken!==null&&!integer(x.taken,c.ended,Math.min(w.t,x.due-1))))return false
        if(x.finished===null){
          if(c.serial!==b.serial||b.current||x.due<=w.t)return false
        }else if(!integer(x.finished,x.taken??c.ended,Math.min(w.t,x.due))||
          !['gift','tip','post'].includes(x.method)||x.method!=='post'&&x.taken===null||
          (x.method==='tip'?!integer(x.fee,1,12):x.fee!==0))return false
      }
      const checked=c.heard&&c.verdict===(claimTrue(c)?1:2)
      return c.pick===pair(c)&&sufficient(c)&&(c.fault==null||c.flag===c.fault)&&c.stars===1+Number(!c.assisted&&!c.errors)+Number(checked)
    }
    const latest=b.serial-Number(!!b.current)
    return (b.current===null||record(b.current,true,b.serial))&&b.archive.every((c,i)=>record(c,false,latest-i))
  }
  g.inquiry={empty,objects,stickers,belongings,universe,matches,options,proof,validSet,code,count,pair,one,sites,available,build,validate,
    pending,destination,tip,pickup,deliver,sufficient,mistakes,
    take,clue,sourceName,claimTrue,timeCost,inspect,pin,mark,choose,hint,close,submit,tick}
})(Bay)
