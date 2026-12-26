// A two-day story about what the neighbours have actually heard.
// The private replay preserves both versions of a person's history (rumour and evidence).
(function(g){
  'use strict'
  const {day,people,places,SHOP,HELPER,integer}=g
  const sources=['起点','当面转述','打电话','公告栏','亲眼核价','查证答复']
  const venues=[1,2,4,5,6,9,10,12]
  const state=()=>({serial:0,stars:0,current:null,past:[]})
  const name=id=>people[id].name
  const latest=w=>w.air.current||w.air.past[0]
  const truth=r=>r.type==='vote'?'提案由市政金库出资，没有向每位居民另收 8 元的条款。':
    r.type==='price'?'晨光没有涨到 32 元，按当天菜单和补贴结算。':
    `底联记载，${name(r.actual)}经手了${name(r.owner)}的${g.inquiry.belongings[r.owner][0]}。`
  const claim=r=>r.type==='vote'?'听说这次提案一通过，每个人就得另交 8 元。':
    r.type==='price'?'听说晨光的晚餐涨到 32 元了。':
    `听说是${name(r.target)}经手了${name(r.owner)}的${g.inquiry.belongings[r.owner][0]}。`
  const subject=r=>r.type==='vote'?g.issues[r.motion.kind].title+' · 收费疑云':
    r.type==='price'?'晨光的涨价风声':name(r.owner)+'的寄存袋'
  const empty=()=>Array(20).fill(null)
  const status=(r,i)=>r.checked[i]?'verified':r.heard[i]?'rumor':'unknown'
  const informed=(r,i)=>!!(r.heard[i]||r.checked[i])
  const waiting=r=>r.heard.filter((item,i)=>item&&!r.checked[i]).length
  const active=w=>w.air.current
  const eligibleCase=(w,c)=>c?.outcome==='solved'&&!c.broadcast
  function latestCase(w){return w.cases.archive.find(c=>eligibleCase(w,c))}
  function contact(r,w,to,verified,via,from=null,place=null){
    if(r.checked[to]||!verified&&r.heard[to])return false
    const p=w.p[to]
    const entry={t:w.t,to,verified,via,from,place}
    if(verified)r.checked[to]=entry
    else r.heard[to]=entry
    r.log.push(entry)
    if(!verified){
      // Cautious listeners hold back unless the speaker is someone they know well.
      r.belief[to]=via===0||people[to].trait!=='谨慎'||(p.ties[from]||0)>=2
      if(to===r.target&&r.type==='vote')r.belief[to]=false
      else if(to===r.target&&r.actual!==r.target)p.mood=Math.max(0,p.mood-4)
    }else if(to===r.target){
      p.mood=Math.min(100,p.mood+(r.heard[to]?5:2))
    }
    return true
  }
  function groups(w){
    const map=new Map()
    for(const p of w.p){
      if(p.trip||p.action==='睡觉')continue
      if(!map.has(p.at))map.set(p.at,[])
      map.get(p.at).push(p.i)
    }
    return [...map.entries()].filter(([,members])=>members.length>=2)
  }
  function startGroup(w){
    return groups(w).filter(([loc,ids])=>venues.includes(loc)&&loc!==SHOP&&ids.length>=3)
      .sort((a,b)=>b[1].length-a[1].length||a[0]-b[0])[0]
  }
  function opening(w,vote=false){
    if(active(w))return null
    let sample=w
    if(vote&&!w.civic.session){
      sample=structuredClone(w)
      g.advance(sample,w.civic.next-w.t)
    }
    for(let i=0;i<300;i++){
      if(vote&&!sample.civic.session)return null
      const group=startGroup(sample)
      if(group)return {time:sample.t,place:group[0]}
      if(sample===w)sample=structuredClone(w)
      g.advance(sample,5)
    }
    return null
  }
  function launch(w,file=0) {
    if(active(w))return false
    const vote=file===-1
    if(vote)file=0
    let c,root,caller,origin,chain
    if(file){
      c=w.cases.archive.find(r=>r.serial===file)
      if(!eligibleCase(w,c))return false
      c.broadcast=true
      root=c.source
      origin=c.heardAt
      chain=[root]
    }else{
      const next=opening(w,vote)
      if(!next)return false
      g.advance(w,next.time-w.t)
      const [site,ids]=startGroup(w)
      origin=site
      const offset=(w.air.serial+w.seed)%ids.length
      chain=ids.slice(offset).concat(ids.slice(0,offset)).slice(0,3)
      if(vote&&chain.includes(w.civic.session.author)){
        chain=chain.filter(i=>i!==w.civic.session.author).concat(w.civic.session.author)
      }
      root=chain[0]
    }
    caller=chain.at(-1)
    const m=w.civic.session
    const r={id:++w.air.serial,file,type:vote?'vote':file?'parcel':'price',owner:file?c.owner:null,
      motion:vote?{vote:m.vote,kind:m.kind}:null,
      actual:file?c.group[c.tags.indexOf(c.target)]:null,target:vote?m.author:file?c.group[c.claim]:HELPER,
      at:w.t,end:w.t+2880,root,caller,origin,contacts:3,traced:[],verifiedAt:null,
      log:[],heard:empty(),checked:empty(),belief:Array(20).fill(false),posters:[],calls:[],
      avoided:[],startMeals:g.today(w).meals,baseline:null,result:null}
    w.air.current=r
    contact(r,w,root,false,0,null,file?null:origin)
    for(let i=1;i<chain.length;i++)contact(r,w,chain[i],false,1,chain[i-1],origin)
    g.record(w,'radio',[caller],`河湾电台收到来电 · ${subject(r)}。`,'有街坊想弄清听到的消息是否属实。')
    // Counterfactual keeps other decisions, inventory and RNG unchanged and never reruns the launch.
    const shadow=structuredClone(w)
    g.advance(shadow,2880)
    r.baseline=shadow.air.past[0].result
    return true
  }
  // Only copies of the same live episode share a link. City dates alone aren't unique.
  const episodes=w=>[w.air.current,...w.air.past].filter(Boolean)
  function parallels(book,r){
    if(!r.link)return []
    return book.slots.flatMap((s,index)=>{
      if(!s||index===book.active)return []
      const other=episodes(s.world).find(o=>o.link===r.link&&o.id===r.id&&o.at===r.at&&o.type===r.type&&o.file===r.file)
      return other?[{index,other}]:[]
    })
  }
  function split(book){
    const dest=book.slots.indexOf(null)
    const w=book.slots[book.active].world,r=active(w)
    if(!r||dest<1)return -1
    if(!r.link){
      const links=book.slots.flatMap(s=>s?[...episodes(s.world),...episodes(s.mark)]:[]).map(o=>o.link||0)
      r.link=1+Math.max(0,...links)
    }
    book.slots[dest]=g.slot(structuredClone(w),'第 '+r.id+' 期电台 · '+g.stamp(w.t))
    return dest
  }
  function currentSpeaker(r){
    if(r.verifiedAt!==null)return null
    if(!r.traced.length)return r.caller
    return r.heard[r.traced.at(-1)].from
  }
  function choices(r){
    const i=currentSpeaker(r)
    if(i===null)return []
    if(!r.traced.length)return [i]
    const subject=people[i]
    const rotation=(r.id+i+r.traced.length)%3
    const others=people.filter(p=>p.i!==i&&!r.traced.includes(p.i)&&
      (p.job!==subject.job||p.home!==subject.home))
    const score=p=>Number(p.job===subject.job)*10+Number(p.home===subject.home)*5+(p.i*13+r.at)%5
    const list=others.sort((p,q)=>score(q)-score(p)).slice(0,2).map(p=>p.i)
    list.splice(rotation,0,i)
    return list
  }
  function interview(w,who){
    const r=active(w)
    if(!r||r.verifiedAt!==null||w.t+15>=r.end||!choices(r).includes(who))return false
    const i=currentSpeaker(r)
    g.advance(w,15)
    if(who!==i)return false
    r.traced.push(i)
    if(i===r.root){
      r.verifiedAt=w.t
      contact(r,w,i,true,5)
      g.record(w,'radio',[i],'电台查到了首位转述者，向本人核对了原始记录。',truth(r))
    }
    return true
  }
  function call(w,i){
    const r=active(w)
    if(!r||r.verifiedAt===null||r.contacts<1||!integer(i,0,19)||r.checked[i]||w.t+10>=r.end)return false
    g.advance(w,10)
    if(r.checked[i])return false
    r.contacts--
    r.calls.push({i,t:w.t})
    contact(r,w,i,true,2)
    g.record(w,'radio',[i],`${name(i)}接到了电台的核实电话。`,truth(r))
    return true
  }
  function post(w,k){
    const r=active(w)
    if(!r||r.verifiedAt===null||r.contacts<2||!venues.includes(k)||r.posters.length||w.t+20>=r.end)return false
    g.advance(w,20)
    r.contacts-=2
    r.posters.push({k,t:w.t,until:Math.min(w.t+360,r.end)})
    g.record(w,'radio',[],`${places[k].name}贴出了核实公告。`,truth(r),{place:k})
    posters(w,r)
    return true
  }
  function posters(w,r){
    const p=r.posters[0]
    if(!p||w.t>=p.until)return
    for(const x of w.p)if(!x.trip&&x.at===p.k&&x.action!=='睡觉')contact(r,w,x.i,true,3,null,p.k)
  }
  function forecast(w){
    const r=active(w)
    if(!r||r.verifiedAt===null||r.contacts<2||w.t+20>=r.end)return null
    // Count distinct visitors in one copy of the city, with no poster or further player actions.
    const sample=structuredClone(w),visits=Object.fromEntries(venues.map(k=>[k,[]]))
    const until=Math.min(r.end,w.t+380)
    g.advance(sample,20)
    while(sample.t<until){
      for(const p of sample.p){
        const list=visits[p.at]
        if(list&&!p.trip&&p.action!=='睡觉'&&!list.some(x=>x.i===p.i))list.push({i:p.i,t:sample.t})
      }
      g.advance(sample,5)
    }
    return visits
  }
  function forego(w,p){
    const r=active(w)
    if(!r||w.t>=r.end||r.type!=='price'||status(r,p.i)!=='rumor'||!r.belief[p.i]||p.at===SHOP)return false
    if(people[p.i].trait==='随和'&&p.cash-32>=g.housing.rent(w,p.i)+p.reserve)return false
    r.avoided.push({i:p.i,t:w.t})
    return true
  }
  function spread(w,r){
    const pending=[]
    for(const [place,ids] of groups(w)){
      // Resolve every exchange from a frozen view of this moment. A person cannot
      // repeat the same news through ten consecutive people in a single tick.
      const order=ids.slice().sort((a,b)=>((a*7+Math.floor(w.t/15))%23)-((b*7+Math.floor(w.t/15))%23))
      const senders=order.filter(i=>r.checked[i]||r.heard[i]&&r.belief[i])
        .sort((a,b)=>Number(!!r.checked[b])-Number(!!r.checked[a]))
      const reserved=new Set()
      for(const i of senders){
        // Someone being shown a receipt listens instead of spreading a rumour in this round.
        if(reserved.has(i))continue
        const verified=!!r.checked[i]
        // People tell a story to anyone, but only pull out a receipt in response to a rumour.
        // One correction per speaker and day. Hearsay alone is not a copy of the receipt.
        if(verified&&(r.checked[i].via===1||r.log.some(e=>e.from===i&&e.verified&&day(e.t)===day(w.t))))continue
        const targets=order.filter(j=>i!==j&&!reserved.has(j)&&!r.checked[j]&&(verified?!!r.heard[j]:!r.heard[j]))
        targets.sort((a,b)=>(w.p[i].ties[b]||0)-(w.p[i].ties[a]||0))
        if(!targets.length)continue
        reserved.add(targets[0])
        pending.push([targets[0],verified,1,i,place])
      }
    }
    for(const row of pending)contact(r,w,...row)
  }
  function summary(w,r){
    const meals=w.days.filter(d=>d.day>=day(r.at)).reduce((s,d)=>s+d.meals,0)-r.startMeals
    const m=r.motion&&w.civic.past.find(x=>x.vote===r.motion.vote)
    const tomorrow=m&&w.days.find(d=>d.day===day(m.vote)+1)
    return {heard:r.heard.filter(Boolean).length,checked:r.checked.filter(Boolean).length,
      waiting:waiting(r),target:!!r.checked[r.target],avoided:r.avoided.length,
      poll:m?{yes:m.yes,no:m.no,passed:m.passed,spent:m.passed?m.cost:0,
        impact:m.kind==='relief'?(m.passed?m.names.length:0):m.kind==='fair'?tomorrow.readers:tomorrow.meals,
        votes:m.votes.map(x=>x.value),reasons:m.votes.map(x=>x.reason)}:null,
      detours:r.type==='price'?people.map(p=>r.avoided.filter(e=>e.i===p.i).length):null,
      meals,hours:g.today(w).shift,cash:w.p[r.target].cash,
      stars:Number(r.verifiedAt!==null)+Number(!!r.checked[r.target])+Number(!waiting(r)&&r.verifiedAt!==null)}
  }
  function close(w){
    const r=active(w)
    if(!r)return
    r.result=summary(w,r)
    w.air.stars+=r.result.stars
    w.air.current=null
    w.air.past.unshift(r)
    if(w.air.past.length>5)w.air.past.pop()
    if(r.result.target&&r.target!==r.root)g.bond(w,r.target,r.root,1)
    g.record(w,'broadcast',[r.target],`电台追踪结束 · ${subject(r)}。`,
      `${r.result.checked} 人收到核实，${r.result.waiting} 人仍只听过转述。${r.result.target?'消息已传到当事人。':'当事人还没有收到说明。'}`)
  }
  function tick(w){
    const r=active(w)
    if(!r)return
    if(w.t>=r.end){close(w);return}
    posters(w,r)
    if(r.type==='price'){
      for(const p of w.p){
        if(!p.trip&&p.at===SHOP&&r.heard[p.i]&&!r.checked[p.i]&&w.t%1440>=420&&w.t%1440<g.closing(w)*60){
          contact(r,w,p.i,true,4,null,SHOP)
        }
      }
    }
    const m=w.t%1440
    if([420,630,720,840].includes(m)||m>=960&&m<=1320&&m%15===0)spread(w,r)
  }
  function jump(w,minutes){
    const r=active(w)
    if(!r||![60,360,1440,2880].includes(minutes))return false
    g.advance(w,Math.min(r.end-w.t,minutes))
    return true
  }
  function concerned(w,m,i){
    const r=active(w)
    return r?.motion?.vote===m.vote&&r.belief[i]&&!r.checked[i]
  }
  function recall(w,i){
    const r=latest(w)
    if(!r||!informed(r,i))return {line:'我没听说过这件事。',source:'没有收到消息'}
    const event=r.checked[i]||r.heard[i]
    const via=event.from===null?sources[event.via]:name(event.from)+'告诉我的'
    const origin=event.place===null?'':' · '+places[event.place].name
    return {line:event.verified?truth(r):claim(r)+(r.belief[i]?'我还没看到核实记录。':'先别传了，我想等个准信。'),
      source:stampEvent(event)+' · '+via+origin}
  }
  function stampEvent(event){return g.stamp(event.t)}
  function valid(w){
    const b=w.air
    const person=i=>integer(i,0,19),place=k=>integer(k,0,places.length-1)
    const rows=(a,n,ok)=>Array.isArray(a)&&a.length<=n&&a.every(ok)
    const summaryOK=s=>!!s&&['heard','checked','waiting'].every(k=>integer(s[k],0,20))&&
      integer(s.stars,0,3)&&typeof s.target==='boolean'&&integer(s.avoided,0,60)&&integer(s.meals,0,1000)&&
      integer(s.hours,0,6)&&integer(s.cash,0,1e9)
    if(!b||!integer(b.serial,0,1e7)||!integer(b.stars,0,b.serial*3)||!Array.isArray(b.past)||
      b.past.length!==Math.min(5,b.serial-Number(!!b.current)))return false
    const pollOK=p=>!!p&&rows(p.votes,20,n=>integer(n,-1,1))&&p.votes.length===20&&
      integer(p.impact,0,1000)&&integer(p.spent,0,1e9)&&
      rows(p.reasons,20,s=>typeof s==='string'&&s.length<=640&&!/[<>&"'`]/.test(s))&&p.reasons.length===20&&
      p.yes===p.votes.filter(n=>n===1).length&&p.no===p.votes.filter(n=>n===-1).length&&typeof p.passed==='boolean'
    const detoursOK=s=>rows(s.detours,20,n=>integer(n,0,3))&&s.detours.length===20&&
      s.detours.reduce((sum,n)=>sum+n,0)===s.avoided
    const seen=(r,live,num)=>{
      if(!r||r.id!==num||!integer(r.at,500,w.t)||r.at%5||r.end!==r.at+2880||
        live!==(r.end>w.t)||!person(r.root)||!person(r.target)||!person(r.caller)||!place(r.origin)||
        !integer(r.startMeals,0,1000)||!summaryOK(r.baseline)||
        (r.link!==undefined&&!integer(r.link,1,Number.MAX_SAFE_INTEGER))||
        (live?r.result!==null:!summaryOK(r.result)))return false
      if(r.type==='vote'){
        if(r.file!==0||r.owner!==null||r.actual!==null||!r.motion||!Object.hasOwn(g.issues,r.motion.kind)||
          !integer(r.motion.vote,r.at+5,r.at+690)||r.motion.vote%1440!==1170||
          !pollOK(r.baseline.poll)||(!live&&!pollOK(r.result.poll)))return false
        if(live&&w.t<r.motion.vote&&(w.civic?.session?.vote!==r.motion.vote||w.civic.session.kind!==r.motion.kind))return false
        if(live&&w.t>=r.motion.vote&&!w.civic?.past?.some(m=>m.vote===r.motion.vote&&m.kind===r.motion.kind))return false
      }else if(r.motion!=null)return false
      else if(r.type==='price'){
        if(r.owner!==null||r.file!==0||r.actual!==null||r.target!==HELPER||!detoursOK(r.baseline)||(!live&&!detoursOK(r.result)))return false
      }else if(r.type!=='parcel'||!integer(r.file,1,w.cases.serial)||!person(r.owner)||!person(r.actual))return false
      const time=t=>integer(t,r.at,Math.min(r.end-5,w.t))&&t%5===0
      if(!rows(r.log,40,e=>e&&time(e.t)&&person(e.to)&&typeof e.verified==='boolean'&&integer(e.via,0,5)&&
        (e.from===null||person(e.from))&&(e.place===null||place(e.place)))||
        !rows(r.avoided,60,e=>e&&time(e.t)&&person(e.i))||
        !rows(r.calls,3,e=>e&&time(e.t)&&person(e.i))||
        !rows(r.posters,1,p=>p&&time(p.t)&&venues.includes(p.k)&&p.until===Math.min(p.t+360,r.end))||
        r.contacts!==3-r.calls.length-2*r.posters.length||r.contacts<0||
        !rows(r.traced,20,person)||!rows(r.belief,20,x=>typeof x==='boolean')||r.belief.length!==20||
        !Array.isArray(r.heard)||!Array.isArray(r.checked)||r.heard.length!==20||r.checked.length!==20)return false
      const first=empty(),proof=empty()
      let last=r.at
      for(const e of r.log){
        if(e.t<last||proof[e.to]||!e.verified&&first[e.to])return false
        last=e.t
        if(e.via===0){
          if(e.to!==r.root||e.verified||e.from!==null||e.t!==r.at)return false
        }else if(e.via===1){
          if(e.place===null||!person(e.from)||e.from===e.to||
            (e.verified?!proof[e.from]:!first[e.from]||!!proof[e.from]))return false
        }else if(e.from!==null||!e.verified)return false
        if(e.via===2&&!r.calls.some(x=>x.i===e.to&&x.t===e.t))return false
        if(e.via===3&&!r.posters.some(x=>x.k===e.place&&e.t>=x.t&&e.t<x.until))return false
        if(e.via===4&&(e.place!==SHOP||r.type!=='price'))return false
        if(e.via===5&&(e.to!==r.root||e.t!==r.verifiedAt))return false
        ;(e.verified?proof:first)[e.to]=e
      }
      const same=(a,b)=>a.every((e,i)=>e?b[i]&&['t','via','verified','from','to','place'].every(k=>e[k]===b[i][k]):b[i]===null)
      if(!first[r.root]||!first[r.caller]||!same(first,r.heard)||!same(proof,r.checked))return false
      let id=r.caller
      for(const i of r.traced){
        if(i!==id||!first[i])return false
        id=first[i].from
      }
      if(r.verifiedAt===null)return id!==null&&r.contacts===3
      return time(r.verifiedAt)&&id===null&&r.verifiedAt>=r.at+r.traced.length*15
    }
    return (b.current===null||seen(b.current,true,b.serial))&&
      b.past.every((r,i)=>seen(r,false,b.serial-i-Number(!!b.current)))
  }
  g.airwaves={state,sources,venues,latest,active,status,waiting,truth,claim,subject,eligibleCase,latestCase,valid,choices,
    opening,launch,split,parallels,currentSpeaker,interview,call,post,forecast,forego,tick,jump,concerned,recall}
})(Bay)
