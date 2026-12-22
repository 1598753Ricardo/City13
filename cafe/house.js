// Rent, meals and furniture all use the live household's balances and the city clock.
(function(g){
  'use strict'
  const {at,day,people,places,integer}=g
  const rentPlans=['一人一半','我多付 6 元','我少付 6 元']
  const policies=['各付各的','我帮室友补','互相补缺']
  const furniture=[
    {key:'box',zone:0,name:'小冰柜',item:0,price:16,line:'每顿两人餐的菜钱从 8 元降到 4 元。'},
    {key:'table',zone:0,name:'双人餐桌',item:1,price:12,line:'每次同桌吃饭额外增加 1 点交情，彼此更快熟悉。'},
    {key:'plant',zone:1,name:'窗台花箱',item:3,price:8,line:'清晨室友心情多恢复 5 点。'},
    {key:'curtain',zone:1,name:'遮光窗帘',item:3,price:10,line:'每天清晨你的体力额外恢复 2 点。'},
    {key:'bench',zone:2,name:'修补台',item:0,price:18,line:'住在一起时，每班帮工少用 1 点体力。'},
    {key:'desk',zone:2,name:'折叠书桌',item:1,price:16,line:'室友歇班或只上半班，下午 15:00 可在家接单赚 6 元。'}
  ]
  const fresh=()=>({lease:null,debt:0,installed:[null,null,null],owned:[],past:[],albums:[],total:0,team:null})
  const active=w=>w.life?.house?.lease??null
  const atHome=w=>active(w)&&w.life.place===people[active(w).id].home
  const has=(w,key)=>!!active(w)&&w.life.house.installed.includes(key)
  const who=id=>people[id].name
  const address=l=>people[l.id].home
  const nextDue=l=>at(l.start+l.bills.length+1,6)
  const night=l=>l.bills.length+1
  const mealCost=w=>has(w,'box')?4:8
  const now=w=>w.t%1440
  function split(w,plan){
    const amount=w.policy.rent+8
    const mine=amount/2+[0,6,-6][plan]
    return {mine,theirs:amount-mine,amount}
  }
  function rent(w,i){
    const l=active(w)
    return l&&i===l.id?split(w,l.plan).theirs:w.policy.rent
  }
  function terms(w,id,plan,policy){
    const a=w.life
    if(!a||!integer(id,0,19)||!integer(plan,0,2)||!integer(policy,0,2))return '先选一位室友和分摊方案。'
    if(active(w))return '这份租约还没结束。'
    if(a.house.debt)return '先还清上次合租留下的租金。'
    if(!g.life.here(w,id))return '要见到本人，才能商量合租。'
    if(!g.life.openHours(w))return '请在 07:00 到 23:00 之间商量。'
    if(a.loan?.i===id&&w.t>a.loan.due)return '你们之间还有逾期的借条，先结清吧。'
    if(a.friends[id]<1)return '先打个招呼认识一下，需要 1 点交情。'
    if(a.friends[id]<3&&(plan===2||policy===2))return '交情达到 3 点，室友才愿多付或互相补缺。'
    if(a.cash<12)return '押金需要 12 元，先去帮工吧。'
    return ''
  }
  function entry(w,l,text,why,delta=0,kind='home'){
    const fields={place:address(l)}
    if(delta||kind==='rent')fields.change=delta||0
    g.record(w,kind,[l.id],text,why,fields)
    g.life.note(w,text+' '+why)
  }
  function sign(w,id,plan=0,policy=0){
    const error=terms(w,id,plan,policy)
    if(error)return error
    const a=w.life,home=a.house
    a.cash-=12
    const l=home.lease={id,start:day(w.t),signed:w.t,plan,policy,deposit:12,
      bills:[],meals:[],chores:[],ready:null,received:0}
    const {mine,theirs}=split(w,plan)
    entry(w,l,`和${who(id)}在${places[address(l)].name}合租三晚。`,
      `已交押金 12 元。按现价每早你付 ${mine} 元，室友付 ${theirs} 元。`)
    return ''
  }
  function policy(w,choice){
    const l=active(w)
    if(!l||!integer(choice,0,2))return '没有有效的合租安排。'
    if(choice===2&&w.life.friends[l.id]<3)return '互相补缺需要至少 3 点交情。'
    if(l.policy===choice)return ''
    l.policy=choice
    entry(w,l,'调整了合租约定。',`从下次收租起，${policies[choice]}。`)
    return ''
  }
  function forecast(w){
    const l=active(w)
    if(!l)return null
    const a=w.life,p=w.p[l.id],share=split(w,l.plan)
    let mine=share.mine+a.house.debt,theirs=share.theirs+p.rentDue
    const own=Math.min(mine,a.cash),paid=Math.min(theirs,p.cash)
    mine-=own;theirs-=paid
    const deposit=Math.min(l.deposit,mine)
    mine-=deposit
    const help=l.policy?Math.min(12,theirs,a.cash-own):0
    const receive=l.policy===2?Math.min(12,mine,Math.max(0,p.cash-paid-p.reserve-8)):0
    return {t:nextDue(l),plan:l.plan,policy:l.policy,base:w.policy.rent,playerOld:a.house.debt,
      ownerOld:p.rentDue,own,paid,deposit,help,receive,playerDebt:mine-receive,ownerDebt:theirs-help}
  }
  function stampCount(r){
    return [r.bills.every(b=>b.playerDebt===0&&b.ownerDebt===0),r.meals.filter(m=>m.shared).length>=2,r.chores.length>=2]
  }
  function closeLease(w,l){
    const a=w.life,h=a.house
    a.cash+=l.deposit
    const row={id:l.id,start:l.start,end:w.t,refund:l.deposit,bills:l.bills,meals:l.meals,
      chores:l.chores,received:l.received,decor:h.installed.slice(),origin:a.origin}
    const gold=stampCount(row).every(Boolean)
    h.total++
    h.past.unshift(row)
    h.past.length=Math.min(6,h.past.length)
    if(gold){
      const i=h.albums.findIndex(r=>r.id===row.id)
      if(i!==-1)h.albums.splice(i,1)
      h.albums.unshift({id:l.id,start:l.start,end:w.t,decor:row.decor.slice(),origin:row.origin})
      g.life.gain(w,l.id,2)
    }
    entry(w,l,`三晚到期，退回押金 ${l.deposit} 元。`,gold?`你和${who(l.id)}留下了合影。`:
      `和${who(l.id)}一起吃过 ${l.meals.filter(m=>m.shared).length} 顿饭。`)
    h.lease=null
  }
  function bill(w,p){
    const l=active(w)
    if(!l||l.id!==p.i||w.t!==nextDue(l))return false
    const a=w.life,b=forecast(w),d=g.today(w)
    const occupant=b.paid+b.receive,visitor=b.own+b.help+b.deposit
    a.cash-=b.own+b.help
    p.cash-=occupant
    l.deposit-=b.deposit
    a.house.debt=b.playerDebt;p.rentDue=b.ownerDebt
    d.rent+=occupant+visitor
    d.visitorRent=(d.visitorRent||0)+visitor
    if(b.help||b.receive)g.life.gain(w,p.i,1)
    if(b.playerDebt||b.ownerDebt){
      p.mood=Math.max(0,p.mood-5)
      if(b.playerDebt)g.life.gain(w,p.i,-1)
    }
    if(has(w,'plant'))p.mood=Math.min(100,p.mood+5)
    a.energy=Math.min(12,(b.playerDebt?7:10)+(has(w,'curtain')?2:0))
    const reason=b.help?`其中你帮室友补了 ${b.help} 元。`:b.receive?`室友帮你补了 ${b.receive} 元。`:''
    const debt=b.playerDebt+b.ownerDebt
    l.bills.push(b)
    entry(w,l,`第 ${l.bills.length} 晚房租，你付 ${visitor} 元，${who(p.i)}付 ${occupant} 元。`,
      reason+(b.deposit?'用了押金 '+b.deposit+' 元。':'')+(debt?'仍欠 '+debt+' 元。':'本晚结清。'),-occupant,'rent')
    if(l.bills.length===3)closeLease(w,l)
    return true
  }
  function payDebt(w){
    const a=w.life,h=a.house
    if(!h.debt)return '没有待付租金。'
    const paid=Math.min(a.cash,h.debt)
    if(!paid)return '手头没有现金，先帮工领工资。'
    a.cash-=paid;h.debt-=paid
    const d=g.today(w)
    d.rent+=paid;d.visitorRent=(d.visitorRent||0)+paid
    g.life.note(w,`补交合租欠款 ${paid} 元，尚欠 ${h.debt} 元。`)
    return ''
  }
  function furnish(w,key,method){
    const a=w.life,h=a.house,item=furniture.find(f=>f.key===key)
    if(!item||!atHome(w))return '请先回到合租屋。'
    if(h.installed[item.zone]===key)return '已经摆在这里了。'
    if(!h.owned.includes(key)){
      if(!['build','buy'].includes(method))return '还没有这件家具。'
      const price=method==='buy'?item.price:0
      const duration=method==='buy'?10:40
      if(a.cash<price)return '现金不足。'
      if(!price&&a.energy<2)return '手作需要 2 点体力。'
      if(!price&&!a.items[item.item])return '还缺一份'+g.life.supplies[item.item].name+'。'
      if(now(w)<420||now(w)+duration>1380)return '请在 07:00 到 23:00 之间布置。'
      if(price)a.cash-=price
      else{a.energy-=2;a.items[item.item]--}
      h.owned.push(key)
      g.advance(w,duration)
    }
    h.installed[item.zone]=key
    entry(w,h.lease,`在屋里放上了${item.name}。`,item.line)
    return ''
  }
  function effort(w){return Math.max(1,(w.life.origin===1?2:3)-(has(w,'bench')?1:0))}
  function tidy(w){
    const l=active(w),a=w.life
    if(!atHome(w))return '先回合租屋。'
    if(l.chores.includes(day(w.t)))return '今天已经收拾过了。'
    if(a.energy<1)return '需要 1 点体力。'
    if(now(w)<420||now(w)>1360)return '请在 07:00 至 22:40 之间动手。'
    a.energy--
    l.chores.push(day(w.t))
    g.life.gain(w,l.id,1)
    g.advance(w,20)
    entry(w,l,'客厅收拾好了。',`${who(l.id)}和你的交情增加 1 点。`)
    return ''
  }
  function cook(w,paidByRoommate=false){
    const l=active(w)
    if(!l||!paidByRoommate&&!atHome(w))return '先回合租屋。'
    const a=w.life,p=w.p[l.id],d=day(w.t),price=mealCost(w)
    if(l.ready||l.meals.some(m=>m.day===d)||p.attempted)return '已经安排了晚餐。'
    if(now(w)<420||now(w)>930)return '每天 07:00 到 15:30 可以备晚饭。'
    if(paidByRoommate){
      if(now(w)!==420||l.meals.at(-1)?.day!==d-1||!l.meals.at(-1)?.shared||
        p.cash<price+rent(w,l.id)+p.reserve+p.rentDue||a.friends[l.id]<3)return '室友今天不便回请。'
      p.cash-=price
    }else{
      if(a.cash<price||a.energy<1)return '需要 '+price+' 元和 1 点体力。'
      a.cash-=price;a.energy--
    }
    l.ready={day:d,cost:price,guest:paidByRoommate}
    const today=g.today(w)
    today.store+=price
    today.groceries=(today.groceries||0)+price
    if(!paidByRoommate)g.advance(w,20)
    entry(w,l,paidByRoommate?who(l.id)+'今天回请，给两人备好了晚饭。':'你为两个人备好了晚饭。',
      `买菜 ${price} 元。下班后室友会直接回家。`,paidByRoommate?-price:0)
    return ''
  }
  function serve(w,p){
    const l=active(w)
    if(!l||p.i!==l.id||!l.ready||p.at!==address(l)||p.trip)return false
    const a=w.life,shared=atHome(w)&&(!w.market.live||w.market.live.auto)
    const meal={...l.ready,t:w.t,shared,choice:null}
    l.meals.push(meal);l.ready=null
    p.hunger=0;p.ate=true;p.dinner='家常饭';p.action='在家吃饭';p.rest=0
    p.mood=Math.min(100,p.mood+(shared?8:3))
    if(shared){
      a.energy=Math.min(12,a.energy+3)
      g.life.gain(w,p.i,has(w,'table')?3:2)
    }
    entry(w,l,shared?`和${who(p.i)}一起吃了顿家常饭。`:`${who(p.i)}吃了你们家留的饭。`,
      shared?'你恢复了 3 点体力，室友心情变好了。':'你当时不在家，这一餐没有记作同桌。',0,'meal')
    return true
  }
  function dinner(w,p){
    const l=active(w)
    if(!l||p.i!==l.id||!l.ready)return false
    g.record(w,'plan',[p.i],`${who(p.i)}打算回家吃饭。`,'餐桌上已经留好了晚饭。',{place:address(l)})
    if(!serve(w,p))g.travel(w,p,address(l),'回家吃饭')
    return true
  }
  function tick(w){
    const l=active(w)
    if(!l)return
    const m=now(w),p=w.p[l.id]
    if(m===0)w.life.place=address(l)
    if(m===420)cook(w,true)
    if(m===900&&has(w,'desk')&&(!p.shift||p.end-p.start<=180)){
      l.received+=6
      g.life.income(w,l.id,6,'在合租屋的书桌接了一份抄写工作。')
    }
  }
  function waitDinner(w){
    const l=active(w)
    if(!l?.ready||!atHome(w))return '先回家准备晚饭。'
    const end=at(day(w.t),20,35)
    while(l.ready&&w.t<end)g.advance(w,5)
    return l.ready?'室友还在路上。':''
  }
  const evenings=[
    {title:'一起包夜班快件',minutes:60,info:'消耗 2 点体力，两人各领 10 元工钱。'},
    {title:'交换一件心事',minutes:25,info:'交情增加 2 点，室友心情恢复 6 点。'},
    {title:'给街坊留顿饭',minutes:15,info:'你出 8 元，室友负责联系。你们俩都会和对方更熟。'},
    {title:'准备明天的夜市',minutes:45,info:'消耗 1 体力。明天摊位多吸引 4 格外的客人，每份付费餐给室友 2 元。'}
  ]
  function need(w){
    const id=active(w)?.id
    return w.p.filter(p=>p.i!==id&&p.cash<rent(w,p.i)+p.rentDue+8)
      .sort((a,b)=>(a.cash-a.rentDue)-(b.cash-b.rentDue)||a.i-b.i)[0]
  }
  function available(w,key){
    const l=active(w),m=l?.meals.at(-1),job=evenings[key]
    if(!m||!m.shared||m.choice!==null||m.day!==day(w.t)||!job)return '要先同桌吃饭，每晚仅能安排一件事。'
    if(!atHome(w)||!g.life.here(w,l.id))return '两个人都在家才能开始。'
    const end=now(w)+job.minutes
    if(end>1380)return '太晚了，今天先休息。'
    if(key===0&&w.life.energy<2)return '需要 2 点体力。'
    if(key===2&&w.life.cash<8)return '需要 8 元。'
    if(key===2&&!need(w))return '今天没人需要接济。'
    if(key===3&&w.life.energy<1)return '备摊需要 1 点体力。'
    if(key===3&&g.cart.finish(w.market)&&!w.market.permit?.enabled)return '先去小摊开启新一轮经营。'
    const q=w.life.promise
    if(q?.stage==='meet'&&w.t<q.meet-45&&w.t+job.minutes>q.meet-45)return '赶不上和街坊的约定。'
    if((l.id===g.C&&day(w.t)<=3||l.id===g.A&&day(w.t)===2)&&now(w)<1200&&end>1200)return '室友今晚要出门观雨。'
    if(g.active(w,'fair')||g.life.reading(w)){
      if(now(w)<1230&&end>1230)return '赶不上夜读会。'
    }
    return ''
  }
  function evening(w,key){
    const reason=available(w,key)
    if(reason)return reason
    const l=active(w),a=w.life,id=l.id,p=w.p[id],m=l.meals.at(-1)
    m.choice=key
    if(key===0){
      a.cash+=10;a.energy-=2;p.cash+=10;g.today(w).wages+=10
      entry(w,l,'一起接下邮局的分拣活。','两人各领了 10 元报酬。',10,'income')
    }else if(key===1){
      g.life.gain(w,id,2)
      p.mood=Math.min(100,p.mood+6)
      const done=g.life.done(w,id)
      entry(w,l,`${who(id)}和你聊起了自己的心愿。`,done?g.life.result(id,done.choice).letter:g.life.wishes[id].request,0,'talk')
    }else if(key===3){
      a.energy--
      a.house.team={id,day:day(w.t)+1,paid:0}
      entry(w,l,`你和${who(id)}一起做了夜市招牌。`,`第 ${day(w.t)+1} 天摆摊时，每份付费餐分给室友 2 元。`)
    }else{
      const q=need(w)
      a.cash-=8;q.cash+=8;m.helped=q.i
      g.life.gain(w,q.i,2);g.bond(w,id,q.i,2)
      const text=`你和${who(id)}给${who(q.i)}送去了 8 元饭钱。`
      g.record(w,'neighborHelp',[q.i,id],text,'来自合租屋的个人赠送，不占用市政金库。',{place:address(l),change:8})
      g.life.note(w,text)
    }
    g.advance(w,evenings[key].minutes)
    return ''
  }
  function simulate(w,id,plan,choice){
    const copy=structuredClone(w)
    if(sign(copy,id,plan,choice))return null
    const end=at(active(copy).start+3,6)
    const base=g.predict(w,end-w.t)
    g.advance(copy,end-copy.t)
    const a=copy.life,p=copy.p[id],r=a.house.past[0]
    const meals=world=>world.log.filter(e=>e.t>w.t&&e.kind==='meal'&&e.ids[0]===id&&e.place===g.SHOP).length
    return {cash:a.cash,theirs:p.cash,owe:a.house.debt,otherOwes:p.rentDue,refund:r.refund,
      beforeCash:base.p[id].cash,beforeDebt:base.p[id].rentDue,beforeMeals:meals(base),afterMeals:meals(copy),
      spent:r.bills.reduce((n,b)=>n+b.own+b.help+b.deposit,0),
      otherSpent:r.bills.reduce((n,b)=>n+b.paid+b.receive,0)}
  }
  function valid(w){
    const h=w.life?.house,whoOk=i=>integer(i,0,19),cash=n=>integer(n,0,1000000000)
    const list=(xs,len,fn)=>Array.isArray(xs)&&xs.length<=len&&xs.every(fn)
    const unique=xs=>new Set(xs).size===xs.length
    const decor=items=>list(items,3,(key,z)=>key===null||furniture.some(f=>f.key===key&&f.zone===z))&&items.length===3
    const photo=r=>r&&whoOk(r.id)&&integer(r.start,1,day(w.t))&&r.end===at(r.start+3,6)&&r.end<=w.t&&
      integer(r.origin,0,2)&&decor(r.decor)
    function receipt(b,i,l){
      if(!b||b.t!==at(l.start+i+1,6)||b.t>w.t||![18,26,34].includes(b.base)||
        !integer(b.plan,0,2)||!integer(b.policy,0,2)||!integer(b.deposit,0,12)||
        !integer(b.help,0,12)||!integer(b.receive,0,12)||b.help&&b.receive||
        ![b.own,b.paid,b.playerDebt,b.ownerDebt,b.playerOld,b.ownerOld].every(cash))return false
      const s=split({policy:{rent:b.base}},b.plan)
      return b.own+b.deposit+b.receive+b.playerDebt===s.mine+b.playerOld&&
        b.paid+b.help+b.ownerDebt===s.theirs+b.ownerOld
    }
    function shared(l,closed){
      if(!l||!whoOk(l.id)||!integer(l.start,1,day(w.t))||!integer(l.received,0,18))return false
      const inRange=d=>integer(d,l.start,Math.min(l.start+2,day(w.t)))
      if(!list(l.bills,3,(b,i)=>receipt(b,i,l))||!list(l.chores,3,inRange)||!unique(l.chores))return false
      const food=m=>m&&inRange(m.day)&&[4,8].includes(m.cost)&&typeof m.guest==='boolean'
      if(!list(l.meals,3,m=>food(m)&&integer(m.t,at(m.day,16),Math.min(w.t,at(m.day,21)))&&typeof m.shared==='boolean'&&
        (m.choice===null||integer(m.choice,0,3))&&(m.choice!==2||whoOk(m.helped)))||
        !unique(l.meals.map(m=>m.day)))return false
      const remaining=12-l.bills.reduce((v,b)=>v+b.deposit,0)
      if(remaining<0)return false
      if(closed)return photo(l)&&l.bills.length===3&&l.refund===remaining
      return l.bills.length<3&&l.deposit===remaining&&integer(l.signed,w.life.joined,w.t)&&day(l.signed)===l.start&&
        integer(l.plan,0,2)&&integer(l.policy,0,2)&&nextDue(l)>w.t&&nextDue(l)<=w.t+1440&&
        (l.ready===null||food(l.ready)&&l.ready.day===day(w.t)&&!l.meals.some(m=>m.day===l.ready.day))
    }
    return !!h&&(!h.team||whoOk(h.team.id)&&integer(h.team.day,1,day(w.t)+1)&&integer(h.team.paid,0,32))&&
      cash(h.debt)&&cash(h.total)&&decor(h.installed)&&
      list(h.owned,6,k=>furniture.some(f=>f.key===k))&&unique(h.owned)&&h.installed.every(k=>!k||h.owned.includes(k))&&
      list(h.albums,20,photo)&&unique(h.albums.map(r=>r.id))&&list(h.past,6,l=>shared(l,true))&&
      h.past.length===Math.min(h.total,6)&&(h.lease===null||shared(h.lease,false))
  }
  function sleep(w){
    const l=active(w)
    if(!l)return '还没有住进来。'
    w.life.place=address(l)
    // Reaching the third morning ends the lease, so there is no separate dorm charge.
    g.advance(w,nextDue(l)+90-w.t)
    return ''
  }
  function team(w,d=day(w.t)){
    const contract=w.life?.house?.team
    return contract?.day===d?contract:null
  }
  Object.assign(g,{housing:{fresh,furniture,rentPlans,policies,active,atHome,address,has,split,rent,forecast,sign,terms,policy,team,
    bill,payDebt,effort,cook,dinner,serve,waitDinner,tidy,furnish,tick,sleep,nextDue,mealCost,night,stampCount,
    evenings,need,available,evening,simulate,valid}})
})(Bay)
