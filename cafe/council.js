// River ward assembly: petitions depend on the simulated town, not a sequence of cutscenes.
(function(g){
  'use strict'
  const {C,L,HELPER,people,at,day,clock,stamp,integer}=g
  const HALL=6
  const issues={
    late:{title:'给晚班留一盏灯',options:['连续三晚','先试一晚']},
    relief:{title:'一笔临时房租援助',options:['每人 12 元','每人 6 元']},
    fair:{title:'把书摊摆到河边',options:['两场夜读会','先办一场']}
  }
  function start(t) {
    return {next:Math.max(at(4,8),at(day(t)+(t%1440>=480?1:0),8)),session:null,past:[],received:0,spent:0}
  }
  function active(w,kind) {
    const d=day(w.t)
    return w.civic.past.find(m=>m.kind===kind&&m.passed&&d>day(m.vote)&&d<=day(m.vote)+m.duration)
  }
  function closing(w) {return active(w,'late')?Math.max(21,w.policy.close):w.policy.close}
  function outline(m,option=m.option) {
    const key=m.kind
    let cost,duration,amount=0,description
    if(key==='late'){
      duration=option?1:3
      cost=duration*18
      description=`从明晚起，市政按每晚 18 元承担照明和清洁费。晨光咖啡连续 ${duration} 晚至少营业到 21:00。卖出多少晚餐，仍由居民自己决定。`
    }else if(key==='relief'){
      amount=option?6:12
      cost=m.names.length*amount
      duration=0
      description=`按提案提出时的名单，给 ${m.names.length} 位有欠租或存款不足的居民每人发 ${amount} 元。表决通过当晚到账，下次交租仍按原规则收取。`
    }else{
      duration=option?1:2
      cost=duration*32
      description=`从明晚起，在临水公园办 ${duration} 场夜读会，每场 32 元。晚上 20:30 想去的居民自己出门，21:15 和到场的邻居换书。`
    }
    return {cost,duration,amount,description}
  }
  function petition(w) {
    const yesterday=w.days.at(-2)
    const need=w.p.filter(p=>p.rentDue>0||p.cash<g.housing.rent(w,p.i)).sort((a,b)=>b.rentDue-a.rentDue||a.cash-b.cash)
    const reason=w.p[HELPER].pay<42&&w.policy.close<21
    const previous=w.civic.past[0]
    let kind,author,text,names=[]
    const mandate=g.election.priority(w,need)
    if(mandate){
      kind=mandate.kind;author=mandate.id
      if(kind==='relief')names=need.map(p=>p.i)
      text='谢谢大家推选我。'+mandate.quote+'今天请各位审议这项承诺。'
    }else if(reason&&!active(w,'late')){
      kind='late';author=HELPER
      text=`昨天晨光只卖了 ${yesterday.meals} 份晚餐，我今天${w.p[HELPER].pay?'只剩半个晚班':'没排上班'}。我想试试开到九点，看看街上的人还来不来。`
    }else if(need.length&&(need.some(p=>p.rentDue>0)||previous?.kind!=='relief')){
      kind='relief';author=need[0].i;names=need.map(p=>p.i)
      text=`今早交过租，街坊里有 ${need.length} 人欠着租金，或手头的钱已不够再付一天。我想申请一笔临时补助。`
    }else{
      kind='fair'
      const lonely=w.p.filter(p=>Object.keys(p.ties).length<2)
      author=previous?.author===L?(lonely[0]?.i??16):L
      text=lonely.length?`最近有 ${lonely.length} 个人认识的街坊还不到两位。不如每人带一本书，来河边坐坐？`:
        '大家吃完饭就各自回家了。想请每个愿意来的人带本喜欢的书，到河边交换。'
    }
    const m={kind,author,text,names,posted:w.t,vote:at(day(w.t),19,30),option:0}
    if(outline(m).cost>w.treasury)m.option=1
    w.civic.session=m
    g.record(w,'petition',[author],`${people[author].name}向市政厅递交了「${issues[kind].title}」。`,text,{place:HALL})
  }
  function selectPlan(w,option) {
    const m=w.civic.session
    if(!m||!integer(option,0,1)||m.option===option)return false
    m.option=option
    g.record(w,'player',[],`市政厅改为审议「${issues[m.kind].options[option]}」。`,'19:30 由全体居民独立投票。',{place:HALL})
    return true
  }
  // Every ballot cites personal circumstances and the public cost; nobody sees future outcomes.
  function vote(w,m,p,plan=outline(m)){
    const d=people[p.i],ties=p.ties[m.author]||0
    const positives=[],negatives=[]
    function weigh(n,text){(n>0?positives:negatives).push({n,text})}
    if(m.author===p.i)weigh(5,'这是我递的提案')
    if(m.kind==='late'){
      if(p.i===C||p.i===HELPER)weigh(3,'我在晨光上班')
      if(p.end>=1080)weigh(2,'我经常下班晚')
      if(p.known&&p.known.close<20&&w.t-p.known.time<=2880)weigh(2,'上次去天还亮着就打烊了')
      if(p.reserve>=12)weigh(-1,'便利店的饭团便宜得多')
      if(m.option===0&&w.policy.close<18)weigh(-1,'一下延长这么久，怕没客人')
    }
    if(m.kind==='relief'){
      if(m.names.includes(p.i))weigh(4,'我就在申请名单上')
      if(m.names.some(i=>p.ties[i]>=2))weigh(2,'我有熟人正在为房租发愁')
      if(d.trait==='随和')weigh(1,'愿意和街坊互相搭把手')
      if(!m.names.includes(p.i)&&d.trait==='节俭')weigh(-2,'临时帮一次解决不了收入问题')
    }
    if(m.kind==='fair'){
      if(p.mood<58||Object.keys(p.ties).length<3)weigh(2,'最近正想找人聊聊')
      if(d.trait==='好奇'||d.work===2)weigh(2,'我对换书感兴趣')
      if(p.end>=1140)weigh(-2,'轮到我下班就太晚了')
      if(p.rentDue)weigh(-3,'还是先顾房租吧')
    }
    if(ties>=2)weigh(1,'我信得过'+people[m.author].name)
    if(d.trait==='热心')weigh(2,'街坊开口，我愿意帮一次')
    if(d.trait==='谨慎'||d.trait==='节俭')weigh(-1,'希望金库多留一点钱')
    if(m.option===1&&d.trait==='谨慎')weigh(2,'先小规模试试我能接受')
    if(w.air.current&&g.airwaves.concerned(w,m,p.i)){
      const tight=p.cash-8<g.housing.rent(w,p.i)+p.reserve
      weigh(tight?-5:-2,tight?'听说还得交 8 元，怕明天交租的钱不够':'还没弄清是不是真要另交 8 元')
    }
    if(plan.cost>w.treasury)weigh(-12,'现有预算不够')
    else if(plan.cost*3>w.treasury)weigh(-2,'一次要用掉金库三分之一以上')
    else if(plan.cost*5>w.treasury)weigh(-1,'这笔开支不小')
    const score=[...positives,...negatives].reduce((n,f)=>n+f.n,0)
    const value=Math.sign(score)
    const side=value>=0?positives:negatives
    const first=side.sort((a,b)=>Math.abs(b.n)-Math.abs(a.n))[0]?.text
    const second=value===0?negatives[0]?.text:null
    const reason=score===0&&second?`${first}，但${second}。`:first?first+'。':'对我影响不大，先听听邻居的意见。'
    return {i:p.i,value,reason}
  }
  function tally(w,m){
    const plan=outline(m)
    const votes=w.p.map(p=>vote(w,m,p,plan))
    const yes=votes.filter(v=>v.value===1).length,no=votes.filter(v=>v.value===-1).length
    return {...m,cost:plan.cost,duration:plan.duration,votes,yes,no,passed:yes>people.length/2&&plan.cost<=w.treasury}
  }
  function resolve(w) {
    const civic=w.civic
    const m=tally(w,civic.session)
    civic.session=null
    civic.next=at(day(w.t)+3,8)
    civic.past.unshift(m)
    if(civic.past.length>8)civic.past.pop()
    const d=g.today(w)
    if(m.passed){
      civic.spent+=m.cost;w.treasury-=m.cost;d.civicCost+=m.cost
      if(m.kind==='relief'){
        const amount=outline(m).amount
        for(const i of m.names){
          w.p[i].cash+=amount
          d.aid+=amount
          g.record(w,'aid',[i],`${people[i].name}领取了 ${amount} 元房租援助。`,
            `第 ${day(w.t)} 天议事结果，余额 ${w.p[i].cash} 元。`,{place:HALL,change:amount})
        }
      }
    }
    const why=m.passed?`支出 ${m.cost} 元。${outline(m).description}`:
      m.cost>w.treasury?'金库余额不足，没有拨款。':'未获全体居民过半支持，没有拨款。'
    g.record(w,'ballot',[m.author],`「${issues[m.kind].title}」${m.yes} 票赞成，${m.passed?'通过':'未通过'}。`,why,{place:HALL})
    g.election.settle(w,m)
  }
  function fair(w,m){
    const session=active(w,'fair')
    if(!session&&!g.life.reading(w))return
    if(m===1230){
      for(const p of w.p){
        if(p.trip||!p.ate||p.action==='上班'||p.action==='吃晚餐')continue
        if(!session&&day(w.t)<=3&&p.i===C)continue
        const selected=people[p.i].trait==='好奇'||(session?session.votes[p.i].value===1:p.i===L||p.ties[L]>=1||people[p.i].work===2)
        if(!selected)continue
        p.rest=0
        g.travel(w,p,g.PARK,'赴夜读会')
      }
    }
    if(m===1275){
      const here=w.p.filter(p=>p.at===g.PARK&&!p.trip&&p.action==='赴夜读会')
      const offset=day(w.t)%Math.max(here.length,1)
      const line=here.slice(offset).concat(here.slice(0,offset))
      const guests=line.map(p=>p.i)
      g.today(w).readers=guests.length
      g.record(w,'meeting',guests,`临水公园的夜读会来了 ${guests.length} 人。`,session?'到场的人会互相交换图书，离得远或工作未结束的人可能赶不上。':'林夏邀请街坊一起换书，活动由居民自己组织。',{place:g.PARK})
      for(let j=0;j<line.length;j++){
        const p=line[j],other=line[(j+1)%line.length]
        p.mood=Math.min(100,p.mood+4)
        if(other!==p){
          g.bond(w,p.i,other.i,1)
          g.record(w,'talk',[p.i,other.i],`${people[p.i].name}把一本书递给了${people[other.i].name}。`,
            '他们约好下次见面再聊结局。',{place:g.PARK})
        }
        p.action='夜读';p.rest=w.t+20;p.walked=true
      }
    }
  }
  function civicTick(w) {
    if(day(w.t)<4)return
    const c=w.civic,m=w.t%1440
    if(!c.session&&w.t===c.next)petition(w)
    if(c.session&&w.t===c.session.vote)resolve(w)
    if(m===1230||m===1275)fair(w,m)
    if(m===1380){
      const d=g.today(w),amount=Math.floor(d.rent/12)
      d.levy=amount
      c.received+=amount;w.treasury+=amount
      g.record(w,'levy',[],`房东向市政缴了 ${amount} 元。`,
        `当日实收房租 ${d.rent} 元的十二分之一，向下取整。居民无需额外缴费。`,{place:HALL})
    }
  }
  function nextHearing(w){
    const c=w.civic
    if(c.session)return {t:c.session.vote,label:'到 19:30 表决'}
    return {t:c.next,label:`到第 ${day(c.next)} 天提案日`}
  }
  Object.assign(g,{HALL,issues,makeCouncil:start,active,closing,outline,selectPlan,vote,tally,civicTick,nextHearing})
})(Bay)
