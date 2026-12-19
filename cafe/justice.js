// Fictional River Bay employment code. The regular shift, punch and transfer records
// are captured before a hearing. No transcript or model can change the receipts.
(function(g){
  'use strict'
  const {people,places,day,at,clock,integer}=g
  const commercial=[4,9,2,10]
  const batches={4:30,9:60,2:15,10:30}
  const evidence=['contract','punch','bank','peer']
  const rates=[1,2,4]
  function makeBench(t) {
    const start=Math.max(5,day(t)+1)
    return {start,next:start,rate:2,todayRate:0,split:null,pending:null,live:null,closed:[]}
  }
  function setRate(w,v) {
    if(!rates.includes(v)||v===w.bench.rate)return false
    w.bench.rate=v
    const d=Math.max(w.bench.start,day(w.t)+1)
    g.record(w,'policy',[],`从第 ${d} 天起，每满 15 分钟的延时津贴为 ${v} 元。`,'已开班的工作和存档中的旧案件仍按各自当天的费率结算。',{place:g.HALL})
    return true
  }
  function prepare(w) {
    const b=w.bench,d=day(w.t)
    b.todayRate=d>=b.start?b.rate:0
    b.split=null
    if(d!==b.next)return
    b.next+=3
    // The day’s payroll service rotates across local businesses. Only one timecard
    // enters the split-pay pilot per round. The rest settle in the same transfer.
    const index=Math.floor((d-b.start)/3)
    for(let j=0;j<commercial.length;j++){
      const site=commercial[(index+j)%commercial.length]
      const eligible=w.p.filter(p=>people[p.i].work===site&&p.shift&&p.end-p.start>480)
      if(!eligible.length)continue
      b.split=eligible[Math.floor(index/commercial.length)%eligible.length].i
      break
    }
  }
  const overtime=(duration,rate)=>Math.floor(Math.max(0,duration-480)/15)*rate
  const due=file=>Math.max(0,overtime(file.out-file.in,file.rate)-file.bonus)
  function wage(w,p) {
    const b=w.bench,bonus=overtime(p.end-p.start,b.todayRate)
    const split=bonus>0&&p.i===b.split,pay=p.pay+(split?0:bonus),person=people[p.i]
    p.cash+=pay;g.today(w).wages+=pay
    p.paid=true;p.action='下班休息'
    const work=w.log.findLast(e=>e.kind==='work'&&e.ids[0]===p.i&&day(e.t)===day(w.t))
    const detail=split?'底薪已付，津贴另行结算。':bonus?`含延时津贴 ${bonus} 元。`:''
    const receipt=g.record(w,'income',[p.i],`${person.name}领到 ${pay} 元工资。`,`${places[person.work].name} · ${detail}余额 ${p.cash} 元。`,
      {place:person.work,change:pay})
    if(!split||!work)return
    const peer=w.p.find(q=>q.i!==p.i&&people[q.i].work===person.work&&q.start<=p.end&&q.end>=p.end)
    b.pending={worker:p.i,employer:person.work,in:work.t,out:w.t,base:pay,rate:b.todayRate,
      clockId:work.id,payId:receipt.id,peer:peer?.i??null,requested:bonus}
    g.record(w,'claim',[p.i],`${person.name}向巡回法庭登记了一笔 ${bonus} 元的延时津贴核对申请。`,
      '底薪里没有津贴。等 21:00 分账完毕，核对员才会收到完整流水。',{place:g.HALL})
  }
  function file(w) {
    const b=w.bench,n=b.pending
    if(!n)return
    const p=w.p[n.worker],unit=batches[n.employer]
    // The employer rounds to its own settlement interval. The employment code uses 15 minutes.
    const extra=n.out-n.in-480
    const bonus=Math.floor(extra/unit)*(unit/15)*n.rate
    let bonusId=null
    if(bonus){
      p.cash+=bonus;g.today(w).wages+=bonus
      const receipt=g.record(w,'income',[n.worker],`${people[n.worker].name}另收到 ${bonus} 元津贴。`,
        `${places[n.employer].name} · 分账转入，余额 ${p.cash} 元。`,{place:n.employer,change:bonus})
      bonusId=receipt.id
    }
    b.live={...n,bonus,bonusId,posted:w.t,until:at(day(w.t)+1,18),seen:[]}
    b.pending=null
    g.record(w,'case',[n.worker],`巡回法庭受理了${people[n.worker].name}的申请。`,'明晚 18:00 前可核对证据。若无人接手，届时由代理审理员依公约结算。',{place:g.HALL})
  }
  function submit(w,key) {
    const n=w.bench.live
    if(!n||!evidence.includes(key)||n.seen.includes(key))return false
    n.seen.push(key)
    return true
  }
  function judge(w,sum) {
    const b=w.bench,n=b.live
    if(!n)return '没有待审案件。'
    const auto=w.t>=n.until
    if(auto)n.seen=evidence.slice()
    if(!['contract','punch','bank'].every(k=>n.seen.includes(k)))return '还缺底薪约定、实际打卡或入账流水。请先调取这三项。'
    const amount=due(n)
    if(!auto&&sum!==amount)return '复核没有通过。只计算超出八小时的部分，并扣除另付的津贴。'
    const p=w.p[n.worker],name=people[n.worker].name
    p.cash+=amount
    g.today(w).wages+=amount
    if(amount)p.mood=Math.min(100,p.mood+5)
    const payment=g.record(w,'judgment',[n.worker],amount?`${name}收到 ${amount} 元补款。`:`${name}的津贴已经结清。`,
      `${auto?'代理审理员':'你'}核对了第 ${day(n.in)} 天的班次。延时 ${n.out-n.in-480} 分钟，已另付 ${n.bonus} 元。`,
      {place:g.HALL,change:amount})
    b.closed.unshift({...n,award:amount,by:auto?'auto':'player',resolved:w.t,receipt:payment.id})
    if(b.closed.length>8)b.closed.pop()
    b.live=null
    return ''
  }
  function justiceTick(w) {
    if(w.t%1440===1260&&w.bench.pending)file(w)
    if(w.bench.live&&w.t>=w.bench.live.until)judge(w)
  }
  function verifyCourt(w) {
    const b=w.bench
    if(!b||!integer(b.start,5)||!integer(b.next,b.start)||!rates.includes(b.rate)||
      ![0,...rates].includes(b.todayRate)||!(b.split===null||integer(b.split,0,19)))return false
    function record(n,phase){
      if(!n||!integer(n.worker,0,19)||people[n.worker].work!==n.employer||!commercial.includes(n.employer)||
        !integer(n.in,1,w.t)||!integer(n.out,n.in+495,w.t)||n.out-n.in>540||n.in%5||n.out%5||
        !rates.includes(n.rate)||!integer(n.base)||!integer(n.payId)||!integer(n.clockId)||
        n.requested!==overtime(n.out-n.in,n.rate)||!(n.peer===null||integer(n.peer,0,19)))return false
      if(phase==='pending')return day(w.t)===day(n.in)&&w.t%1440<1260
      if(n.posted!==at(day(n.in),21)||n.posted>w.t||n.until!==at(day(n.in)+1,18)||
        !integer(n.bonus,0,n.requested)||!(n.bonusId===null||integer(n.bonusId))||
        !Array.isArray(n.seen)||n.seen.length>4||!n.seen.every(k=>evidence.includes(k)))return false
      if(phase==='live')return n.until>w.t
      return integer(n.resolved,n.posted,n.until)&&n.resolved<=w.t&&integer(n.receipt)&&
        ['auto','player'].includes(n.by)&&n.award===due(n)
    }
    return (b.pending===null||record(b.pending,'pending'))&&(b.live===null||record(b.live,'live'))&&
      Array.isArray(b.closed)&&b.closed.length<=8&&b.closed.every(n=>record(n,'closed'))
  }
  Object.assign(g,{makeBench,setRate,prepare,wage,submit,judge,justiceTick,verifyCourt,overtime,due,rates})
})(Bay)
