// One local record, three independently advancing city timelines. Stored input is untrusted.
(function(game){
  'use strict'
  const {integer,people,places,policyFields}=game
  const storageKey='city13.river.book.10'
  const inquiryKey='city13.river.book.9'
  const housingKey='city13.river.book.8'
  const formerKey='city13.river.book.7'
  const stallKey='city13.river.book.6'
  const electionKey='city13.river.book.5'
  const courtKey='city13.river.book.4'
  const councilKey='city13.river.book.3'
  const previousKey='city13.river.book.2'
  const slotNames=['原城','分支 A','分支 B']
  const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
  const pid=i=>integer(i,0,people.length-1)
  const address=i=>integer(i,0,places.length-1)
  const okText=s=>typeof s==='string'&&s.length<=640&&!/[<>&"'`]/.test(s)
  const list=(xs,max,test)=>Array.isArray(xs)&&xs.length<=max&&xs.every(test)
  const time=t=>integer(t,0,1e9)&&t%5===0
  const money=n=>integer(n,0,1e9)
  function validPerson(p,i){
    if(!obj(p)||p.i!==i||!address(p.at)||!okText(p.action))return false
    if(![p.cash,p.reserve,p.rentDue,p.missed,p.pay].every(money)||![p.start,p.end,p.rest].every(time))return false
    if(!integer(p.hunger,0,100)||!integer(p.mood,0,100))return false
    if(![p.shift,p.ate,p.chat,p.walked,p.attempted,p.paid].every(x=>typeof x==='boolean'))return false
    if(p.dinner!==null&&!okText(p.dinner))return false
    if(!obj(p.ties)||!Object.entries(p.ties).every(([key,value])=>String(+key)===key&&pid(+key)&&integer(value,-20,99)))return false
    if(p.known!==null&&(!obj(p.known)||!time(p.known.time)||!policyFields.close.includes(p.known.close)))return false
    const r=p.trip
    if(r===null)return true
    return obj(r)&&address(r.to)&&okText(r.activity)&&time(r.begin)&&time(r.finish)&&r.finish>r.begin&&
      JSON.stringify(r.path)===JSON.stringify(game.route(p.at,r.to))
  }
  function note(n){
    return obj(n)&&integer(n.id,0,8)&&pid(n.who)&&money(n.amount)&&time(n.due)&&
      (n.paid===null||time(n.paid))&&(n.id===0||time(n.opened))
  }
  function validStory(s,t){
    if(!obj(s)||typeof s.reminder!=='boolean'||typeof s.hideNote!=='boolean'||typeof s.done!=='boolean'||s.done!==(t>=game.at(3,21)))return false
    if(!list(s.memory,8,note)||!list(s.slips,8,note)||s.memory.length!==s.slips.length+1)return false
    if(!s.slips.every((n,i)=>n.id===i+1&&n.id===s.memory[i+1].id&&n.paid===s.memory[i+1].paid))return false
    const planned=game.dates.filter(r=>r.t<=t)
    if(!list(s.notes,12,(n,i)=>obj(n)&&n.t===planned[i]?.t&&okText(n.title)&&okText(n.line)&&
      (n.speaker===null||pid(n.speaker))&&integer(n.ref)&&list(n.people,20,pid))||s.notes.length!==planned.length)return false
    if(!list(s.nights,3,(n,i)=>obj(n)&&n.day===i+1&&integer(n.left,0,1)&&integer(n.target,0,1)&&
      integer(n.weather,0,3)&&list(n.wet,2,v=>integer(v,0,1))&&list(n.present,20,pid)&&n.done===(t>=game.at(n.day,21))&&
      (!n.done||okText(n.verdict)&&okText(n.detail))))return false
    if(s.nights.length!==[1,2,3].filter(d=>t>=game.at(d,20,40)).length)return false
    if(!list(s.witnesses,60,r=>obj(r)&&pid(r.who)&&integer(r.day,1,3)&&list(r.wet,2,i=>integer(i,0,1))))return false
    if(t>=game.at(2,9,5)){
      const f=s.evidence
      if(!obj(f)||!money(f.cash)||!money(f.rent)||f.who!==game.L||!time(f.now)||!list(f.memory,5,note))return false
    }else if(s.evidence!==null)return false
    for(const [k,when] of [['decision',game.at(2,9,5)],['neighbor',game.at(2,9,10)]]){
      if(t>=when&&(!obj(s[k])||!okText(s[k].reason)||!['lend','ask','collect','protect'].includes(s[k].choice)))return false
    }
    return true
  }
  function validMotion(m,t,past){
    if(!obj(m)||!okText(m.kind)||!Object.hasOwn(game.issues,m.kind)||!okText(m.text)||!pid(m.author)||
      !time(m.posted)||m.posted>t||m.posted%1440!==480||m.vote!==m.posted+690||
      !integer(m.option,0,1)||!list(m.names,20,pid)||new Set(m.names).size!==m.names.length)return false
    if(!past)return m.vote>t
    if(m.vote>t||!list(m.votes,20,(v,i)=>obj(v)&&v.i===i&&integer(v.value,-1,1)&&okText(v.reason))||
      m.votes.length!==20||typeof m.passed!=='boolean')return false
    const plan=game.outline(m)
    return m.yes===m.votes.filter(v=>v.value===1).length&&m.no===m.votes.filter(v=>v.value===-1).length&&
      m.cost===plan.cost&&m.duration===plan.duration&&(!m.passed||m.yes>10)
  }
  function validCouncil(w){
    const c=w.civic
    if(!obj(c)||!time(c.next)||!money(c.spent)||!money(c.received)||c.next%1440!==480||
      !list(c.past,8,m=>validMotion(m,w.t,true)))return false
    if(c.session===null)return c.next>w.t&&c.next<=w.t+5760
    return validMotion(c.session,w.t,false)&&c.session.posted===c.next
  }
  function validLife(w){
    const a=w.life
    if(a===null)return true
    if(!obj(a)||!list(a.credit,20,k=>integer(k,-1,1))||a.credit.length!==20||
      !list(a.settled,20,k=>integer(k,0,game.day(w.t)))||a.settled.length!==20)return false
    const n=a.loan
    if(n!==null&&(!obj(n)||!pid(n.i)||!['borrow','lend'].includes(n.direction)||!time(n.opened)||
      n.opened>w.t||n.due!==game.at(game.day(n.opened)+1,20)))return false
    const today=game.day(w.t)
    if(!obj(a)||!integer(a.origin,0,2)||!address(a.place)||!money(a.cash)||!integer(a.energy,0,12)||
       !time(a.joined)||a.joined>w.t||!money(a.missed)||typeof a.picnic!=='boolean'||!integer(a.meals,0,2)||
       !list(a.worked,2,i=>integer(i,0,4))||new Set(a.worked).size!==a.worked.length||
       !list(a.friends,20,n=>integer(n,-5,20))||a.friends.length!==20||
       !list(a.greeted,20,d=>integer(d,0,today))||a.greeted.length!==20||
       !list(a.items,5,money)||a.items.length!==5||
       !list(a.diary,42,r=>obj(r)&&time(r.t)&&r.t<=w.t&&okText(r.msg))||
       !list(a.completed,20,r=>obj(r)&&pid(r.id)&&time(r.when)&&r.when>=a.joined&&r.when<=w.t&&
         typeof r.joined==='boolean'&&typeof r.claimed==='boolean'&&(r.choice===undefined||integer(r.choice,0,1)))||
       new Set(a.completed.map(r=>r.id)).size!==a.completed.length)return false
    const q=a.promise
    if(q===null)return true
    if(!obj(q)||!pid(q.id)||game.life.done(w,q.id)||!time(q.opened)||q.opened<a.joined||q.opened>w.t||
      q.until!==game.at(game.day(q.opened)+2,22,35)||q.until<=w.t)return false
    if(q.stage==='meet')return time(q.meet)&&q.meet%1440===1335&&q.meet>q.opened&&q.meet<q.until&&q.meet+20>w.t
    return (q.stage==='seek'||q.stage==='ready')&&q.meet===0
  }
  function validWorld(w){
    if(!obj(w)||w.version!==10||!time(w.t)||w.t<500||!integer(w.seq)||!integer(w.seed,1,2147483646)||!time(w.shower)||!money(w.treasury))return false
    if(!game.airwaves.valid(w))return false
    if(!game.inquiry.validate(w))return false
    if(!validLife(w)||(w.life&&!game.housing.valid(w)))return false
    if(!obj(w.policy)||!Object.entries(policyFields).every(([key,options])=>options.includes(w.policy[key])))return false
    if(!validCouncil(w)||!list(w.days,14,d=>obj(d)&&['day','cafe','breakfast','meals','store','subsidy','wages','rent','missed','shift','civicCost','aid','readers','levy'].every(k=>money(d[k])))||
      w.days.at(-1)?.day!==game.day(w.t))return false
    if(!list(w.p,20,validPerson)||w.p.length!==20||!validStory(w.story,w.t)||!game.verifyCourt(w)||!game.election.valid(w)||!game.cart.valid(w))return false
    if(!w.days.every(d=>money(d.stallSales??0)&&integer(d.stallMeals??0,0,20)&&money(d.groceries??0)&&money(d.visitorRent??0)))return false
    return list(w.log,560,e=>obj(e)&&integer(e.id)&&time(e.t)&&e.t<=w.t&&okText(e.kind)&&okText(e.text)&&okText(e.why)&&
      list(e.ids,20,pid)&&(!Object.hasOwn(e,'place')||address(e.place))&&
      ['change','other','before','sub'].every(k=>!Object.hasOwn(e,k)||integer(e[k],-1e9,1e9)))
  }
  function validBook(b){
    return obj(b)&&b.version===10&&pid(b.who)&&integer(b.active,0,2)&&integer(b.savedAt)&&
      (b.playing===undefined||typeof b.playing==='boolean')&&
      typeof b.paused==='boolean'&&[1,5,20].includes(b.speed)&&[0,1,4].includes(b.away)&&
      list(b.slots,3,s=>s===null||obj(s)&&okText(s.origin)&&validWorld(s.world)&&validWorld(s.mark)&&
        (!Object.hasOwn(s,'visit')||validVisit(s.visit,s.world)))&&
      b.slots.length===3&&!!b.slots[0]&&!!b.slots[b.active]&&(!b.playing||b.paused&&!!b.slots[b.active].world.life)
  }
  function decode(raw){
    if(typeof raw!=='string'||raw.length>4000000)throw Error('invalid backup')
    const book=JSON.parse(raw)
    if(book?.version===2){
      for(const slot of book.slots){
        if(slot===null)continue
        for(const w of [slot.world,slot.mark]){
          if(w.version!==2||!time(w.t))throw Error('invalid timeline')
          w.version=3
          w.civic=game.makeCouncil(w.t)
          for(const d of w.days)Object.assign(d,{levy:0,civicCost:0,aid:0,readers:0})
        }
      }
      book.version=3
    }
    if(book?.version===3){
      for(const slot of book.slots){
        if(slot===null)continue
        for(const w of [slot.world,slot.mark]){
          if(w.version!==3||!time(w.t))throw Error('invalid timeline')
          w.version=4
          w.bench=game.makeBench(w.t)
        }
      }
      book.version=4
    }
    if(book?.version===4){
      for(const slot of book.slots){
        if(slot===null)continue
        for(const w of [slot.world,slot.mark]){
          if(w.version!==4||!time(w.t))throw Error('invalid timeline')
          w.version=5
          w.week=game.election.newWeek(w.t)
        }
      }
      book.version=5
    }
    if(book?.version===5){
      for(const slot of book.slots){
        if(slot===null)continue
        for(const w of [slot.world,slot.mark]){
          if(w.version!==5||!time(w.t))throw Error('invalid timeline')
          w.version=6
          w.market=game.cart.fresh()
        }
      }
      book.version=6
    }
    // Retain receipts written by early trial builds before the regulars' challenge.
    if(book?.version===6)for(const slot of book.slots){
      if(slot===null)continue
      for(const w of [slot.world,slot.mark]){
        const s=w.market
        if(!s)throw Error('missing market')
        if(s.permit===undefined)s.permit=null
        if(s.live){
          if(s.live.secrets===undefined)s.live.secrets=0
          for(const o of s.live.queue){
            if(o.asked===undefined)o.asked=false
            if(o.usual===undefined)o.usual=false
          }
        }
        for(const n of s.live?[...s.nights,s.live]:s.nights){
          if(n.referred===undefined)n.referred=[]
          for(const t of n.tickets)if(t.remembered===undefined)t.remembered=false
        }
      }
    }
    if(book?.version===6){
      for(const slot of book.slots){
        if(slot===null)continue
        for(const w of [slot.world,slot.mark]){
          if(w.version!==6)throw Error('invalid timeline')
          w.version=7
          w.life=null
        }
      }
      book.version=7
    }
    if(book?.version===7)for(const slot of book.slots){
      if(!slot)continue
      for(const w of [slot.world,slot.mark])if(w.life&&w.life.loan===undefined){
        w.life.loan=null;w.life.credit=people.map(()=>0);w.life.settled=people.map(()=>0)
      }
    }
    if(book?.version===7){
      for(const slot of book.slots){
        if(!slot)continue
        for(const w of [slot.world,slot.mark]){
          if(w.version!==7)throw Error('invalid timeline')
          if(w.life)w.life.house=game.housing.fresh()
          w.version=8
        }
      }
      book.version=8
    }
    if(book?.version===8){
      for(const slot of book.slots){
        if(slot===null)continue
        for(const w of [slot.world,slot.mark]){
          if(w.version!==8)throw Error('invalid timeline')
          w.version=9
          w.cases=game.inquiry.empty()
        }
      }
      book.version=9
    }
    if(book?.version===9){
      for(const slot of book.slots){
        if(!slot)continue
        for(const w of [slot.world,slot.mark]){
          if(w.version!==9)throw Error('invalid timeline')
          w.version=10
          w.air=game.airwaves.state()
        }
      }
      book.version=10
    }
    if(!validBook(book))throw Error('invalid save')
    return book
  }
  function slot(world,origin) {return {world,origin,mark:structuredClone(world)}}
  function rewind(s){
    s.world=structuredClone(s.mark)
    delete s.visit
  }
  function newBook(){
    return {version:10,active:0,slots:[slot(game.create(),'河湾区 · 第一天'),null,null],who:game.C,
      paused:false,speed:1,away:1,savedAt:Date.now()}
  }
  function validVisit(v,w) {
    return obj(v)&&pid(v.who)&&time(v.start)&&time(v.end)&&v.end>v.start&&v.end<=w.t&&v.end-v.start<=10080&&
      ['opening','closing','received','spent','meals','misses','chats','shifts','cases','votes','elections'].every(k=>money(v[k]))&&
      v.opening+v.received-v.spent===v.closing
  }
  function catchUp(s,who,minutes){
    const w=s.world
    const v={who,start:w.t,end:w.t+minutes,opening:w.p[who].cash,received:0,spent:0,meals:0,
      misses:0,chats:0,shifts:0,cases:0,votes:0,elections:0}
    // The global journal rolls over. Read each six-hour segment before older entries are pruned.
    for(let left=minutes;left>0;left-=360){
      const previous=w.seq
      game.advance(w,Math.min(left,360))
      for(const e of w.log){
        if(e.id<=previous)continue
        if(e.kind==='judgment')v.cases++
        if(e.kind==='ballot')v.votes++
        if(e.kind==='elected')v.elections++
        if(!e.ids.includes(who))continue
        const amount=e.ids[0]===who?e.change:e.ids[1]===who?e.other:0
        if(amount>0)v.received+=amount
        if(amount<0)v.spent-=amount
        if(e.kind==='meal')v.meals++
        if(e.kind==='miss'&&e.closed)v.misses++
        if(e.kind==='talk')v.chats++
        if(e.kind==='work')v.shifts++
      }
    }
    v.closing=w.p[who].cash
    if(minutes>=15)s.visit=v
  }
  function resume(book,now) {
    const minutes=book.paused?0:Math.min(10080,5*Math.max(0,Math.floor((now-book.savedAt)*book.away/1200000)))
    if(minutes)catchUp(book.slots[book.active],book.who,minutes)
    return minutes
  }
  function load(storage) {
    try{
      const raw=storage().getItem(storageKey)??storage().getItem(inquiryKey)??storage().getItem(housingKey)??storage().getItem(formerKey)??storage().getItem(stallKey)??storage().getItem(electionKey)??storage().getItem(courtKey)??storage().getItem(councilKey)??storage().getItem(previousKey)
      if(raw===null)return {book:newBook(),elapsed:0}
      const book=decode(raw)
      const elapsed=resume(book,Date.now())
      return {book,elapsed}
    }catch{
      const book=newBook()
      book.paused=true
      return {book,elapsed:0,warning:'原存档无法读取，自动保存已停用。可导入备份，或在存档页重开。'}
    }
  }
  Object.assign(game,{storageKey,slotNames,slot,rewind,validBook,validWorld,newBook,resume,load,decode})
})(Bay)
