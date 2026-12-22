// A player-owned food cart. All arrivals, money and time belong to the current city timeline.
(function(g){
  'use strict'
  const {day,at,people,places,SHOP,STORE,PARK,C,A,HELPER,integer}=g
  const sites=[
    {id:4,title:'邮局巷口',fee:6,area:'邮局和书社附近，摊费低，适合起步。'},
    {id:9,title:'工坊门前',fee:10,area:'工人下班早。摊位靠近晨光，容易赶上客流高峰。'},
    {id:1,title:'医院街角',fee:8,area:'医护下班晚。晚些时候仍有客人。'},
    {id:PARK,title:'临水公园',fee:8,area:'靠近南岸。夜读会当天，读者愿意多走一段路。'}
  ]
  const recipes=[
    {name:'海苔饭团',parts:[0,2]},
    {name:'煎蛋盖饭',parts:[0,3]},
    {name:'青菜汤面',parts:[1,4]},
    {name:'煎蛋汤面',parts:[1,3]},
    {name:'青菜拌饭',parts:[0,4]},
    {name:'海苔汤面',parts:[1,2]}
  ]
  const parts=['米饭','汤面','海苔','煎蛋','青菜']
  const equipment=[
    {id:'stove',name:'双眼炉',cost:36,why:'手动出餐只用 5 分钟，自动出餐间隔缩短到 10 分钟。'},
    {id:'ice',name:'保冷箱',cost:22,why:'收摊时最多留 3 份新鲜食材，下一晚抵进货费。'},
    {id:'light',name:'灯箱招牌',cost:30,why:'能吸引更远的客人，多走 4 格也愿意来。'}
  ]
  const opening=955,closing=1235,capital=72,unit=5
  const traits={随和:5,节俭:1,热心:4,谨慎:0,好奇:3}
  const promises=[
    {who:HELPER,title:'留一盏灯',ask:'你至少做 3 份，晨光也卖够 7 份，让我明天有整班。',met:n=>n.tickets.length>=3&&n.meals>=7},
    {who:0,title:'趁热开饭',ask:'连续 3 单亲手做对，每位客人等的时间都不超过 10 分钟。',met:n=>n.record>=3},
    {who:A,title:'留一份给街坊',ask:'给手头紧的居民送出至少 1 份暖心餐。',met:n=>n.free>=1},
    {who:10,title:'刚刚好',ask:'至少做 6 份，别做错，也别留下没卖掉的食材。',met:n=>n.tickets.length>=6&&!n.waste&&!n.unsold},
    {who:8,title:'老朋友',ask:'让至少 3 位以前吃过的客人再来一回。',met:n=>n.repeat>=3},
    {who:16,title:'画一张菜单',ask:'让我见到至少 4 种不同的成品。',met:n=>new Set(n.tickets.map(t=>t.dish)).size>=4},
    {who:2,title:'长街晚市',ask:'今晚至少做 10 份，别让任何排队的人空手离开。',met:n=>n.tickets.length>=10&&!n.missed}
  ]
  function requests(s){
    const i=s.nights.length
    return [i,[1,2,3,4,5,6,0][i]]
  }
  const station=id=>sites.find(s=>s.id===id)
  const preferred=id=>(id*5+traits[people[id].trait])%6
  const getTime=w=>w.t%1440
  const endOfNight=n=>at(n.day,20,35)
  function fresh(){
    return {cash:capital,gear:[],kept:0,nights:[],live:null,visits:people.map(()=>0),wins:0,best:0,permit:null}
  }
  const total=(s,key)=>s.nights.reduce((a,n)=>a+n[key],0)+(s.live?.[key]||0)
  function goals(s) {
    return [
      {name:'买下餐车',value:s.cash,target:360,unit:'元'},
      {name:'街坊常来',value:s.visits.filter(n=>n>=2).length,target:9,unit:'人'},
      {name:'亲手端饭',value:total(s,'manual'),target:18,unit:'份'},
      {name:'守住约定',value:s.nights.filter(n=>n.met).length,target:4,unit:'晚'}
    ]
  }
  function finish(s) {
    if(s.live)return ''
    if(s.permit)return 'resident'
    if(s.nights.length>=7)return 'complete'
    if(s.cash<(s.kept?6:6+unit))return 'broke'
    return ''
  }
  function newSeason(w){
    const s=w.market
    if(!finish(s)||s.permit?.enabled)return false
    const next=fresh()
    next.wins=s.wins
    next.best=s.best
    w.market=next
    return true
  }
  function nightDay(w) {
    const last=w.market.nights.at(-1)
    return Math.max(day(w.t)+(getTime(w)>opening?1:0),Math.max(last?.day||0,w.market.permit?.last||0)+1)
  }
  function estimate(w,site,stock){
    const s=w.market
    const spot=station(site)
    if(!spot||!integer(stock,1,16)||stock<s.kept)return null
    const purchase=(stock-s.kept)*unit
    return {purchase,cost:purchase+spot.fee,fee:spot.fee,day:nightDay(w)}
  }
  function buy(w,id) {
    const s=w.market,item=equipment.find(k=>k.id===id)
    if(!item||s.live||finish(s)||s.gear.includes(id)||s.cash<item.cost+6+(s.kept?0:unit))return false
    s.gear.push(id)
    s.cash-=item.cost
    g.record(w,'stall',[],`晚风小摊添置了${item.name}。`,`设备花费 ${item.cost} 元。${item.why}`)
    return true
  }
  function begin(w,settings) {
    const {site,stock,price,gifts=0,promise=w.market.nights.length}=settings,s=w.market
    const quote=estimate(w,site,stock)
    if(!quote||s.live||(!s.permit&&finish(s))||quote.cost>s.cash||![8,12,16].includes(price)||!integer(gifts,0,Math.min(stock,2)))return false
    if(s.permit){
      if(!s.permit.enabled||getTime(w)!==opening||promise!==0||quote.day!==day(w.t))return false
    }else if(!requests(s).includes(promise))return false
    const start=at(quote.day,15,55)
    g.advance(w,start-w.t)
    // Run the same city once before the cart diverts anyone. Retain only the comparison receipts.
    const baseline=s.permit?null:g.predict(w,closing-opening)
    const diners=baseline?baseline.p.filter(p=>p.dinner==='套餐').map(p=>p.i):[]
    const n={
      partner:g.housing.team(w)?.id??null,
      site,price,stock,gifts,promise,repeat:0,day:quote.day,cost:quote.cost,kept:s.kept,opening:s.cash,remaining:stock,
      baseline:baseline?g.today(baseline).meals:0,diners,queue:[],tickets:[],prepared:[],income:0,tips:0,manual:0,free:0,referred:[],
      missed:0,waste:0,combo:0,record:0,secrets:0,auto:!!s.permit,ready:w.t,latest:'开张了，先看看哪位街坊过来。'
    }
    s.live=n
    s.cash-=quote.cost
    s.kept=0
    g.record(w,'stall',[],`晚风小摊在${station(site).title}开张了。`,
      `备料 ${stock} 份，每份 ${price} 元。${gifts?'另有 '+gifts+' 份暖心餐名额。':''}`,{place:site})
    return true
  }
  function expected(w,p) {
    const s=w.market,n=s.live
    if(!n||n.queue.length>=n.remaining||n.queue.length>=4||getTime(w)>=closing)return null
    // A visitor who owes rent may accept a free meal, but cannot be charged without consent.
    const reserve=n.gifts-n.free-n.queue.filter(o=>o.free).length
    const rent=g.housing.rent(w,p.i)
    const free=reserve>0&&(p.cash-n.price<rent+p.reserve||p.rentDue>0||!p.shift)
    if(!free&&(p.cash<n.price+rent||p.rentDue>0))return null
    if(!free&&getTime(w)<1140&&n.remaining-n.queue.length<=reserve)return null
    const repeat=Math.min(s.visits[p.i],2)
    const dist=g.length(g.route(p.at,n.site))
    const def=people[p.i]
    const extra=(n.site===PARK&&g.active(w,'fair')?8:0)+(s.gear.includes('light')?4:0)+(!s.permit&&s.nights.at(-1)?.met?2:0)
    const priceEffect=free?5:(12-n.price)*1.25
    const competition=(w.treasury>=w.policy.voucher&&getTime(w)<g.closing(w)*60)?w.policy.voucher*.5:0
    const reach=8+(p.i*13+day(w.t)*7)%6+priceEffect+repeat*3+extra-competition+(n.partner!=null?4:0)
    if(dist>reach||w.t+Math.ceil(dist/4)*5>=endOfNight(n))return null
    if(def.trait==='节俭'&&n.price===16&&!free&&!repeat)return null
    // The first three evenings contain a timed observation at the café.
    if(day(w.t)<=3&&(p.i===C||p.i===A&&day(w.t)===2)&&getTime(w)>=1110)return null
    return {free,dist,repeat}
  }
  function offer(w,p) {
    const reasons=expected(w,p)
    if(!reasons)return false
    const s=w.market,n=s.live,i=p.i,regular=reasons.repeat>0
    const wait=(people[i].trait==='谨慎'?20:people[i].trait==='随和'?35:25)+(regular?5:0)
    const dish=regular?preferred(i):(preferred(i)+day(w.t)+2*i)%recipes.length
    // "The usual" is available only after a real matching purchase, not a guessed preference.
    const previous=s.nights.findLast(row=>row.tickets.some(t=>t.id===i))
    const usual=!s.permit&&s.visits[i]>=2&&n.secrets<2&&!reasons.free&&
      previous?.tickets.some(t=>t.id===i&&t.dish===dish)
    if(usual)n.secrets++
    const o={id:i,dish,wait,free:reasons.free,usual:!!usual,asked:false,arrival:p.at===n.site?w.t:null}
    n.queue.push(o)
    const why=reasons.free?'今天手头紧，去领一份暖心餐。':regular?
      `上回在晚风吃过饭，今天想点${recipes[dish].name}。`:
      `离${station(n.site).title}只有 ${reasons.dist} 格，${n.price} 元能买到热饭。`
    g.record(w,'plan',[i],`${people[i].name}准备去晚风小摊。`,why,{place:n.site})
    g.travel(w,p,n.site,'等小摊出餐')
    return true
  }
  const queue=n=>n.queue.filter(o=>o.arrival!==null).sort((a,b)=>(a.arrival+a.wait)-(b.arrival+b.wait)||a.id-b.id)
  function lose(w,o,why) {
    const n=w.market.live,p=w.p[o.id]
    n.queue.splice(n.queue.indexOf(o),1)
    n.missed++
    n.combo=0
    p.mood=Math.max(0,p.mood-2)
    n.latest=`${people[p.i].name}${why}，去买饭团了。`
    g.record(w,'miss',[p.i],n.latest,'没吃到小摊的晚餐，改去夜灯便利店。',{place:n.site})
    g.travel(w,p,STORE,'买晚餐')
  }
  function hand(w,o,automatic) {
    const s=w.market,n=s.live,p=w.p[o.id]
    const fast=!automatic&&w.t-o.arrival<=10
    const basic=o.free?0:n.price
    if(p.cash<basic){lose(w,o,'的钱不够');return}
    const remembered=o.usual&&!o.asked&&!automatic
    const tipLimit=(fast?(n.combo>=2?3:2):0)+(remembered?2:0)
    const tip=o.free?0:Math.min(tipLimit,Math.max(0,p.cash-basic-g.housing.rent(w,p.i)-p.reserve))
    const price=basic+tip
    const dish=recipes[o.dish].name
    const resident=people[o.id].name
    n.queue.splice(n.queue.indexOf(o),1)
    n.tickets.push({id:o.id,dish:o.dish,t:w.t,price,tip,manual:!automatic,free:o.free,remembered})
    p.cash-=price
    n.tips+=tip;n.income+=price;s.cash+=price;n.remaining--
    if(n.partner!=null&&!o.free){
      // The resident's cut is an actual transfer from this sale. No pay on donated meals.
      n.cost+=2;s.cash-=2
      const team=g.housing.team(w)
      if(team&&team.id===n.partner)team.paid+=2
      w.p[n.partner].cash+=2
      g.today(w).wages+=2
      g.record(w,'income',[n.partner],`${people[n.partner].name}分到 2 元夜市收入。`,'昨晚一起做了招牌，晚风的每份付费餐分 2 元。',{place:n.site,change:2})
    }
    if(!automatic)n.manual++
    if(o.free)n.free++
    if(fast)n.combo++
    else n.combo=0
    n.record=Math.max(n.record,n.combo)
    if(s.visits[p.i])n.repeat++
    s.visits[p.i]++
    p.hunger=0;p.ate=true;p.dinner=dish;p.action='吃晚餐';p.rest=w.t+25
    p.mood=Math.min(100,p.mood+(o.free?9:fast?6:3))
    const old=s.visits[p.i]===2?'成了回头客。':''
    n.latest=`${resident}接过${dish}，${o.free?'领到了一份暖心餐':'付了 '+price+' 元'+(tip?'，含 '+tip+' 元小费':'')}。${old}`
    if(remembered)n.latest='“你还记得！”'+n.latest
    const d=g.today(w)
    d.stallSales=(d.stallSales||0)+price
    d.stallMeals=(d.stallMeals||0)+1
    g.record(w,'meal',[p.i],n.latest,
      `晚风小摊 · ${station(n.site).title}，等了 ${w.t-o.arrival} 分钟，余额 ${p.cash} 元。`,
      {place:n.site,change:-price,cart:true})
  }
  function settle(w) {
    const s=w.market,n=s.live
    const d=g.today(w)
    s.kept=s.gear.includes('ice')?Math.min(n.remaining,3):0
    if(s.permit){
      const shop=s.permit
      shop.income+=n.income;shop.cost+=n.cost;shop.days++
      shop.last=n.day;shop.carry=s.kept
      for(const t of n.tickets)shop.visits[t.id]++
      shop.recent.unshift({day:n.day,site:n.site,income:n.income,cost:n.cost,sold:n.tickets.length,meals:d.meals})
      if(shop.recent.length>7)shop.recent.pop()
      s.live=null
      g.record(w,'stall',[],'晚风常驻摊结束营业。',`出餐 ${n.tickets.length} 份，净收入 ${n.income-n.cost} 元。`,{place:n.site})
      return
    }
    const row={day:n.day,site:n.site,price:n.price,stock:n.stock,kept:n.kept,carry:s.kept,partner:n.partner??null,
      cost:n.cost,income:n.income,tips:n.tips,free:n.free,manual:n.manual,waste:n.waste,promise:n.promise,repeat:n.repeat,referred:n.referred,
      unsold:n.remaining-s.kept,missed:n.missed,baseline:n.baseline,meals:d.meals,
      record:n.record,tickets:n.tickets,diverted:n.tickets.filter(o=>n.diners.includes(o.id)).map(o=>o.id)}
    row.met=promises[row.promise].met(row)
    s.nights.push(row)
    s.live=null
    const profit=row.income-row.cost
    g.record(w,'stall',[],`晚风小摊收摊了，卖出 ${row.tickets.length-row.free} 份，送出 ${row.free} 份。`,
      `收入 ${row.income} 元，支出 ${row.cost} 元。晨光卖出 ${d.meals} 份套餐。`,{place:n.site})
    if(finish(s)){
      s.best=Math.max(s.best,s.cash)
      if(finish(s)==='complete'&&goals(s).every(goal=>goal.value>=goal.target))s.wins++
    }
    return profit
  }
  function tick(w) {
    const s=w.market,n=s.live
    if(!n&&s.permit?.enabled&&getTime(w)===opening){
      if(!begin(w,{...s.permit,promise:0})){
        s.permit.enabled=false
        g.record(w,'stall',[],'晚风小摊暂停营业。','周转金不足，请调整备料或停业。')
      }
      return
    }
    if(!n)return
    for(const o of [...n.queue]){
      const p=w.p[o.id]
      if(o.arrival===null&&!p.trip&&p.at===n.site)o.arrival=w.t
      if(o.arrival!==null&&(w.t>=endOfNight(n)||w.t-o.arrival>=o.wait))lose(w,o,'没等到晚餐')
    }
    if(w.t>=endOfNight(n)){settle(w);return}
    if(n.auto&&n.ready<=w.t){
      const next=queue(n)[0]
      if(next){
        hand(w,next,true)
        n.ready=w.t+(s.gear.includes('stove')?10:15)
      }
    }
  }
  function next(w){
    const n=w.market.live
    if(!n)return
    while(w.market.live&&!queue(n).length)g.advance(w,5)
  }
  function prepare(w,id){
    const n=w.market.live
    if(!n||n.auto||!integer(id,0,parts.length-1)||!queue(n).length)return false
    if(id<2)n.prepared=[id]
    else if(n.prepared.length)n.prepared=[n.prepared[0],id]
    else return false
    return true
  }
  function serve(w,id) {
    const n=w.market.live
    if(!n||n.auto||n.prepared.length!==2)return false
    const o=queue(n).find(o=>o.id===id)
    if(!o)return false
    const correct=recipes[o.dish].parts.every((p,j)=>p===n.prepared[j])
    n.prepared=[]
    if(correct)hand(w,o,false)
    else{
      n.combo=0
      o.asked=true
      n.latest='配料不符，重新做一份。'
      if(n.remaining>n.queue.length){n.remaining--;n.waste++;n.latest+='损耗 1 份备料。'}
      else n.latest+='只剩预留食材，撤回这盘，食材留给排队客人。'
    }
    const cost=correct&&!w.market.gear.includes('stove')?10:5
    g.advance(w,Math.min(cost,endOfNight(n)-w.t))
    next(w)
    return correct?'served':'wrong'
  }
  function recall(w,id){
    const n=w.market.live
    if(!n||n.auto)return false
    const o=queue(n).find(t=>t.id===id)
    if(!o?.usual||o.asked)return false
    o.asked=true
    n.latest=`小票上写着，${people[id].name}上次点的是${recipes[o.dish].name}。`
    g.advance(w,5)
    next(w)
    return true
  }
  function auto(w){
    const n=w.market.live
    if(!n)return false
    n.auto=true;n.prepared=[]
    g.advance(w,endOfNight(n)-w.t)
    return true
  }
  function referral(w,id){
    const n=w.market.live,o=n&&queue(n).find(o=>o.id===id)
    if(!o||n.auto)return {error:'客人还没到。'}
    if(o.free)return {error:'这位客人需要暖心餐。'}
    const p=w.p[id],offer=g.wishForDinner(w,p)
    const walk=Math.ceil(g.length(g.route(n.site,SHOP))/4)*5
    if(getTime(w)+walk>=g.closing(w)*60)return {error:'赶不上晨光打烊。'}
    if(!offer.affordable)return {error:'客人留够房租后买不起套餐。'}
    return {walk,price:offer.price}
  }
  function refer(w,id){
    if(referral(w,id).error)return false
    const n=w.market.live
    n.queue=n.queue.filter(o=>o.id!==id)
    n.referred.push(id)
    n.prepared=[]
    n.latest=`${people[id].name}听了你的推荐，去晨光吃晚餐。食材留给下一位。`
    g.record(w,'plan',[id],n.latest,'能赶上打烊，预算也够买套餐。',{place:SHOP})
    g.travel(w,w.p[id],SHOP,'买晚餐')
    g.advance(w,5)
    next(w)
    return true
  }
  function contract(w,settings){
    const s=w.market,{site,price,stock,gifts}=settings
    const quote=estimate(w,site,stock)
    if(s.live||!quote||quote.cost>s.cash||![8,12,16].includes(price)||!integer(gifts,0,Math.min(2,stock)))return false
    if(!s.permit){
      if(finish(s)!=='complete'||!goals(s).every(q=>q.value>=q.target))return false
      s.permit={income:0,cost:0,last:0,days:0,carry:s.kept,recent:[],visits:people.map(()=>0)}
    }
    Object.assign(s.permit,{site,price,stock,gifts,enabled:true})
    g.record(w,'stall',[],`晚风小摊落脚${station(site).title}。`,`搭档每天按 ${stock} 份备料，售价 ${price} 元。`,{place:site})
    return true
  }
  function suspend(w){
    if(!w.market.permit||w.market.live)return false
    w.market.permit.enabled=false
    return true
  }
  function valid(w){
    const s=w.market
    const person=i=>integer(i,0,19),count=k=>integer(k,0,20)
    const ids=a=>Array.isArray(a)&&a.length<=20&&a.every(person)&&new Set(a).size===a.length
    if(!s||!integer(s.cash)||!integer(s.wins)||!integer(s.best)||!Array.isArray(s.gear)||
      s.gear.some(id=>!equipment.some(e=>e.id===id))||new Set(s.gear).size!==s.gear.length||
      !integer(s.kept,0,3)||!Array.isArray(s.nights)||s.nights.length>7||!Array.isArray(s.visits)||s.visits.length!==20)return false
    let funds=capital-s.gear.reduce((sum,id)=>sum+equipment.find(e=>e.id===id).cost,0),last=0,kept=0
    const visits=people.map(()=>0)
    const shop=s.permit
    if(shop!==null){
      if(!shop||s.nights.length!==7||typeof shop.enabled!=='boolean'||!station(shop.site)||![8,12,16].includes(shop.price)||
        !integer(shop.stock,1,16)||!integer(shop.gifts,0,Math.min(2,shop.stock))||!integer(shop.days,0,day(w.t))||
        !integer(shop.last,0,day(w.t))||!integer(shop.carry,0,3)||!integer(shop.cost)||!integer(shop.income)||
        !Array.isArray(shop.visits)||shop.visits.length!==20||!shop.visits.every(k=>integer(k,0,shop.days))||
        !Array.isArray(shop.recent)||shop.recent.length!==Math.min(7,shop.days)||!shop.recent.every(row=>row&&station(row.site)&&
        integer(row.day,1,day(w.t))&&integer(row.income)&&integer(row.cost)&&count(row.meals)&&count(row.sold)))return false
    }else if(s.live&&s.nights.length>=7)return false
    for(const [i,n] of [...s.nights,...(s.live?[s.live]:[])].entries()){
      if(i===7&&shop){
        kept=shop.carry;funds+=shop.income-shop.cost
        visits.forEach((v,j)=>visits[j]+=shop.visits[j])
      }
      if(!n||!station(n.site)||!integer(n.day,last+1,day(w.t))||![8,12,16].includes(n.price)||
        !ids(n.referred)||!integer(n.stock,1,16)||!integer(n.promise,0,6)||![i%7,(i+1)%7].includes(n.promise)||
        ![n.waste,n.missed,n.record,n.baseline].every(count)||n.kept!==kept||
        n.partner!=null&&!person(n.partner)||!Array.isArray(n.tickets)||n.tickets.length>n.stock)return false
      const served=new Set()
      let gross=0,tips=0,repeat=0,free=0,manual=0
      for(const t of n.tickets){
        if(!t||!person(t.id)||!integer(t.dish,0,5)||!integer(t.t,at(n.day,16),Math.min(w.t,endOfNight(n)))||
          typeof t.free!=='boolean'||typeof t.manual!=='boolean'||typeof t.remembered!=='boolean'||!integer(t.tip,0,t.remembered?5:3)||
          t.price!==(t.free?0:n.price+t.tip)||(t.free&&t.tip)||served.has(t.id))return false
        served.add(t.id)
        gross+=t.price;tips+=t.tip;free+=Number(t.free);manual+=Number(t.manual)
        if(visits[t.id]++)repeat++
      }
      if(n.income!==gross||n.tips!==tips||n.free!==free||n.manual!==manual||n.repeat!==repeat)return false
      if(n.cost!==station(n.site).fee+(n.stock-kept)*unit+(n.partner!=null?(n.tickets.length-free)*2:0))return false
      if(n===s.live){
        if(n.opening!==funds||n.day!==day(w.t)||getTime(w)<opening||getTime(w)>=closing||
          !integer(n.remaining,0,n.stock)||n.remaining+n.waste+served.size!==n.stock||!integer(n.gifts,0,2)||
          !ids(n.diners)||!count(n.combo)||!integer(n.secrets,0,2)||typeof n.latest!=='string'||n.latest.length>180||/[<>&]/.test(n.latest)||
          !integer(n.ready)||typeof n.auto!=='boolean'||!Array.isArray(n.prepared)||n.prepared.length>2||
          !n.prepared.every((k,j)=>j===0?integer(k,0,1):integer(k,2,4))||
          !Array.isArray(n.queue)||n.queue.length>Math.min(n.remaining,4))return false
        for(const o of n.queue){
          if(!o||!person(o.id)||served.has(o.id)||!integer(o.dish,0,5)||typeof o.free!=='boolean'||typeof o.usual!=='boolean'||typeof o.asked!=='boolean'||
            !integer(o.wait,20,40)||!(o.arrival===null||integer(o.arrival,at(n.day,16),w.t)))return false
          const p=w.p[o.id]
          if(o.arrival===null?p.trip?.to!==n.site:p.trip||p.at!==n.site)return false
          served.add(o.id)
        }
        kept=0
      }else{
        if(endOfNight(n)>w.t||!integer(n.carry,0,3)||!count(n.unsold)||n.unsold+n.carry+n.waste+served.size!==n.stock||
          !count(n.meals)||!ids(n.diverted)||!n.diverted.every(k=>served.has(k))||
          n.met!==promises[n.promise].met(n))return false
        kept=n.carry
      }
      last=n.day
      funds+=n.income-n.cost
    }
    if(shop&&!s.live){
      kept=shop.carry;funds+=shop.income-shop.cost
      for(let i=0;i<visits.length;i++)visits[i]+=shop.visits[i]
    }
    return s.live!==undefined&&s.cash===funds&&s.kept===kept&&visits.every((v,i)=>v===s.visits[i])
  }
  g.cart={sites,recipes,parts,promises,requests,equipment,station,unit,capital,closing,preferred,fresh,goals,finish,newSeason,valid,contract,suspend,referral,refer,
    nightDay,estimate,buy,begin,offer,queue,tick,next,prepare,serve,auto,recall}
})(Bay)
