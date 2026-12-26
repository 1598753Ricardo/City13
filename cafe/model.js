// One five-minute clock drives the street and the café. No wall time or DOM in the simulation.
(function (game) {
  'use strict'
  const {C,L,A,SHOP,STORE,HELPER,PARK,places,people,clock,day,at,route,length}=game
  const ricePrice=8,step=5
  const policyFields={close:[16,17,18,19,20,21,22,23,24],rent:[18,26,34],voucher:[0,4,8]}
  const policyLabel={close:'咖啡馆打烊',rent:'每日房租',voucher:'套餐补贴'}
  function random(w) {
    w.seed=w.seed*16807%2147483647
    return w.seed
  }
  function record(w,kind,ids,text,why='',data={}) {
    const e={id:++w.seq,t:w.t,kind,ids,text,why,...data}
    w.log.push(e)
    game.election.note(w,e)
    // Journal details roll over independently from durable memories, loans and witness statements.
    if(w.log.length>560)w.log.splice(0,40)
    return e
  }
  function bond(w,a,b,points) {
    for(const [i,j] of [[a,b],[b,a]]){
      const p=w.p[i]
      p.ties[j]=Math.min(99,Math.max(-20,(p.ties[j]||0)+points))
    }
  }
  function feeling(p,value) {p.mood=Math.min(100,Math.max(0,p.mood+value))}
  function today(w) {return w.days.at(-1)}
  function sale(w,place,value,subsidy,kind) {
    const totals=today(w)
    if(place===SHOP){
      totals.cafe+=value
      totals.subsidy+=subsidy
      if(kind==='breakfast')totals.breakfast++
      else{
        totals.meals++
        if(totals.meals%4===0&&game.life.effect(w,C)==='coffee')game.life.income(w,C,4,'自己的咖啡机帮上了忙，店里每卖四份晚餐给一笔提成。')
      }
    }else totals.store+=value
  }
  function changePolicy(w,key,v) {
    if(!Object.hasOwn(policyFields,key)||!policyFields[key].includes(v)||w.policy[key]===v)return false
    const old=w.policy[key]
    w.policy[key]=v
    const suffix=key==='close'?' 点':' 元'
    record(w,'policy',[],`${policyLabel[key]}从 ${old}${suffix}调至 ${v}${suffix}。`,
      {rent:'明早六点按新标准收取。',close:'到店后才能看见新时间，已经出门的人可能扑空。',voucher:'到店用餐时从市政金库逐笔拨付，余额不足时恢复原价。'}[key],{key,old,value:v})
    return true
  }
  function shiftHours(demand){return demand>=7?6:demand>=3?3:0}
  function schedule(w) {
    const prev=today(w)
    const d=day(w.t)
    // A fixed day shift is paid by the owner. Only dinner receipts fund the flexible shift.
    const demand=prev?prev.meals:9
    const hours=shiftHours(demand)
    w.days.push({day:d,cafe:0,breakfast:0,meals:0,store:0,subsidy:0,wages:0,rent:0,missed:0,shift:hours,
      levy:0,civicCost:0,aid:0,readers:0})
    if(w.days.length>14)w.days.shift()
    for(const p of w.p){
      const def=people[p.i]
      const jitter=15*(random(w)%5)
      p.start=def.start
      p.end=p.start+(p.i===HELPER?60*hours:480+jitter)
      p.pay=p.i===HELPER?hours*7:def.wage
      p.shift=p.pay>0
      p.ate=false
      p.dinner=null
      p.chat=false
      p.walked=false
      p.rest=0
      p.attempted=false
      p.paid=false
      p.action='睡觉'
      if(p.i===HELPER){
        record(w,'shift',[p.i],hours?`温言今天上 ${hours} 小时晚班，收入 ${p.pay} 元。`:'今天没有晚班，温言少了一笔收入。',
          prev?`昨天晨光卖出 ${demand} 份晚餐。满 7 份排六小时，3 至 6 份排三小时，少于 3 份停班。`:'试营业，店长先排了一班。',{place:SHOP,orders:demand})
        if(hours<6)feeling(p,hours===0?-10:-4)
      }
    }
    game.prepare(w)
  }
  function create(seed=1313) {
    const w={version:10,air:game.airwaves.state(),cases:game.inquiry.empty(),life:null,t:340,seed,seq:0,policy:{close:20,rent:26,voucher:0},treasury:360,shower:0,week:game.election.newWeek(340),market:game.cart.fresh(),
      p:[],story:game.story(),log:[],days:[],civic:game.makeCouncil(340),bench:game.makeBench(340)}
    for(const def of people){
      const {i,home,trait}=def
      const p={i,at:home,cash:i===C?86:i===L?56:20+random(w)%45,trip:null,known:null,
        mood:54+random(w)%25,hunger:12,ties:{},reserve:({节俭:20,谨慎:12,热心:8,好奇:5,随和:2})[trait],
        rentDue:0,missed:0}
      w.p.push(p)
    }
    bond(w,C,A,2)
    bond(w,C,L,1)
    schedule(w)
    return advance(w,at(1,8,20)-w.t)
  }
  function travel(w,p,to,activity){
    if(p.trip)return
    if(p.at===to){p.action=activity;return}
    const path=route(p.at,to)
    const duration=5*Math.ceil(length(path)/4)
    p.trip={path,begin:w.t,finish:w.t+duration,to,activity}
    p.action='前往'+places[to].name
  }
  function arrive(w,p,m){
    if(!p.trip||p.trip.finish>w.t)return
    const r=p.trip
    p.trip=null;p.at=r.to;p.action=r.activity
    if(r.activity==='买晚餐')eat(w,p,m)
    if(r.activity==='回家吃饭')game.housing.serve(w,p)
    if(r.activity==='散步')p.rest=w.t+35
    if(r.activity==='在家休息'&&m>=1380)p.action='睡觉'
  }
  function wishForDinner(w,p){
    const mealPrice=game.life.mealPrice(w)
    const {voucher}=w.policy
    const granted=w.treasury>=voucher?voucher:0
    // The approved night schedule is posted publicly, overriding old information.
    const memory=!game.active(w,'late')&&p.known&&w.t-p.known.time<2880?p.known:null
    const affordable=p.cash-(mealPrice-granted)>=game.housing.rent(w,p.i)+p.reserve
    return {memory,price:mealPrice-granted,granted,affordable}
  }
  function dinner(w,p,m){
    if(p.attempted||p.trip)return
    p.attempted=true
    if(game.housing.dinner(w,p))return
    if(w.market.live&&game.cart.offer(w,p))return
    const {price,memory,affordable}=wishForDinner(w,p)
    let dest=SHOP,why
    if(!affordable){
      dest=STORE
      why=`手头 ${p.cash} 元，明天交租 ${game.housing.rent(w,p.i)} 元，还想留 ${p.reserve} 元。今天套餐要 ${price} 元。`
    }else if(memory&&m>=memory.close*60){
      dest=STORE
      why=`还记得${game.stamp(memory.time)} 看到的门牌，${memory.close} 点打烊，今天直接买饭团。`
    }else if(w.air.current&&game.airwaves.forego(w,p)){
      dest=STORE
      why='听说晨光套餐涨到 32 元，超出今晚的预算，先去买饭团。'
    }else why=`扣掉 ${price} 元餐费还能留够房租和备用金，去晨光吃份热的。`
    record(w,'plan',[p.i],`${people[p.i].name}想去${places[dest].name}。`,why,{place:dest,detour:affordable&&dest===STORE})
    if(dest===p.at)eat(w,p,m)
    else travel(w,p,dest,'买晚餐')
  }
  function eat(w,p,m){
    const cafe=p.at===SHOP
    const {price,granted,affordable}=wishForDinner(w,p)
    if(cafe){
      const hour=game.closing(w)
      p.known={time:w.t,close:hour}
      if(m>=hour*60||!affordable){
        const closed=m>=hour*60
        record(w,'miss',[p.i],`${people[p.i].name}改去买饭团。`,closed?
          `晨光已经打烊，记住门牌上的 ${hour}:00。`:'到店时补贴或价格变了，重新算了一下预算。',{place:SHOP,closed})
        feeling(p,-3)
        travel(w,p,STORE,'买晚餐')
        return
      }
    }
    const cost=cafe?price:ricePrice
    if(cost>p.cash){
      record(w,'miss',[p.i],`${people[p.i].name}回家煮粥。`,`只有 ${p.cash} 元，买不起 ${cost} 元的饭团。`,{place:p.at})
      p.missed++;today(w).missed++
      feeling(p,-7)
      p.hunger=38;p.dinner='家里';p.ate=true
      travel(w,p,people[p.i].home,'在家休息')
      return
    }
    const sub=cafe?granted:0
    w.treasury-=sub
    p.cash-=cost
    sale(w,p.at,cost+sub,sub,'dinner')
    feeling(p,cafe?5:1)
    p.hunger=cafe?0:12;p.action='吃晚餐';p.dinner=cafe?'套餐':'饭团';p.ate=true
    p.rest=w.t+25
    record(w,'meal',[p.i],`${people[p.i].name}吃了${p.dinner}，花了 ${cost} 元。`,
      `${places[p.at].name}收款 ${cost+sub} 元。${sub?'其中市政补贴 '+sub+' 元。':''}剩余 ${p.cash} 元。`,
      {place:p.at,change:-cost,sub})
  }
  function collectRent(w,p) {
    if(game.housing.bill(w,p))return
    const due=w.policy.rent+p.rentDue
    const paid=Math.min(due,p.cash)
    p.cash-=paid;p.rentDue=due-paid
    today(w).rent+=paid
    if(p.rentDue)feeling(p,-6)
    record(w,'rent',[p.i],`${people[p.i].name}交了 ${paid} 元房租。`,
      `${places[people[p.i].home].name} · ${p.rentDue?'欠租 '+p.rentDue+' 元，明天接着还。':'账已结清。'}余额 ${p.cash} 元。`,
      {place:people[p.i].home,change:-paid})
  }
  function activity(w,p,m,d) {
    const def=people[p.i]
    arrive(w,p,m)
    if(m===360){
      collectRent(w,p)
      p.action='起床';p.hunger=18
      feeling(p,Math.trunc((62-p.mood)/5))
    }
    if(m%10===0&&p.action!=='睡觉')p.hunger=Math.min(100,p.hunger+2)
    if(d<=3){
      if(m===460&&(p.i===L||p.i===A&&d===2))travel(w,p,SHOP,'在柜台等早餐')
      if(m===555&&(p.i===L||p.i===A&&d===2))travel(w,p,def.work,'等待开班')
      if(m===1200&&(p.i===C||p.i===A&&d===2)){
        // These two leave home for the night observation, regardless of their work hours.
        p.rest=0
        travel(w,p,SHOP,'在檐下看天')
      }
      if(m===1275&&(p.i===C||p.i===A&&d===2))travel(w,p,def.home,'在家休息')
    }
    if(p.shift){
      if(m===p.start-40&&p.at!==def.work)travel(w,p,def.work,'等待开班')
      if(m===p.start){
        p.action='上班'
        record(w,'work',[p.i],`${def.name}开始了今天的工作。`,`${places[def.work].name} · 预计 ${clock(p.end)} 下班。`,{place:def.work})
      }
      if(m===p.end){
        game.wage(w,p)
        if(game.life.effect(w,p.i)==='craft')game.life.income(w,p.i,4,'多了一门手艺，下班时额外接了一份活。')
      }
    }
    if(m===720){p.hunger=12;if(!p.shift)travel(w,p,PARK,'公园读书')}
    if((!p.shift||p.paid)&&!p.attempted&&m>=960&&p.hunger>=60)dinner(w,p,m)
    if(!p.trip&&p.rest!==0&&w.t>=p.rest){
      p.rest=0
      if(!p.walked&&m<1110&&(def.trait==='好奇'||def.trait==='随和'||p.mood<50)){
        p.walked=true
        travel(w,p,PARK,'散步')
      }else travel(w,p,def.home,'在家休息')
    }
    if(m===1380&&p.at===def.home&&!p.trip)p.action='睡觉'
  }
  function chat(w) {
    // Two people must actually be in the same public place. At most one chat per person/day.
    const here=w.p.filter(p=>!p.trip&&!p.chat&&['吃晚餐','散步','公园读书'].includes(p.action))
    for(const a of here){
      if(a.chat)continue
      const b=here.find(b=>!b.chat&&b.i!==a.i&&b.at===a.at)
      if(!b)continue
      a.chat=b.chat=true
      const first=!a.ties[b.i]
      bond(w,a.i,b.i,[a,b].some(p=>game.life.effect(w,p.i)==='circle')?2:1)
      feeling(a,3);feeling(b,3)
      const speaker=people[a.i].trait==='热心'?b:a
      record(w,'talk',[a.i,b.i],`${people[a.i].name}和${people[b.i].name}${first?'第一次搭话':'又聊了一会儿'}。`,
        `在${places[a.at].name}，${people[speaker.i].name}说，最近想${people[speaker.i].goal}。`,{place:a.at})
    }
  }
  function advance(w,minutes) {
    if(!game.integer(minutes,0,60*24*31)||minutes%step)throw RangeError('以 5 分钟步进，每次最多 31 天')
    for(let i=0;i<minutes;i+=step){
      w.t+=step
      const m=w.t%1440
      if(m===0)schedule(w)
      for(const p of w.p)activity(w,p,m,day(w.t))
      game.play(w)
      if(w.market.live||w.market.permit?.enabled)game.cart.tick(w)
      if(m>=960&&m<1320)chat(w)
      game.civicTick(w)
      game.justiceTick(w)
      if(w.life)game.life.tick(w)
      if(game.housing.active(w))game.housing.tick(w)
      game.election.closePoll(w)
      if(w.cases.current||w.cases.archive[0]?.delivery?.finished===null)game.inquiry.tick(w)
      if(w.air.current)game.airwaves.tick(w)
    }
    return w
  }
  function experiment(start,minutes,key,value) {
    const world=structuredClone(start)
    const journal=[]
    const first=start.seq
    if(key==='memory'){
      if(start.t>=at(2,9,5))throw RangeError('请使用第二天 09:05 之前的标记。')
      world.story.hideNote=!!value
    }else if(key==='rate')game.setRate(world,value)
    else if(key)changePolicy(world,key,value)
    const initial=structuredClone(world)
    let seq=first
    // Capture only this run's entries before the rolling journal trims earlier days.
    for(let rest=minutes;rest>0;rest-=360){
      advance(world,Math.min(rest,360))
      journal.push(...world.log.filter(e=>e.id>seq))
      seq=world.seq
    }
    return {initial,world,journal}
  }
  function predict(start,delta,policy={}) {
    const world=structuredClone(start)
    for(const [k,v] of Object.entries(policy))changePolicy(world,k,v)
    return advance(world,delta)
  }
  Object.assign(game,{record,bond,sale,travel,policyFields,policyLabel,today,shiftHours,changePolicy,create,wishForDinner,advance,predict,experiment})
})(Bay)
