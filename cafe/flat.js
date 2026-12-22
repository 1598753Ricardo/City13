// Shared-flat views use the ordinary modal. The drawing reads actual positions except for saved photographs.
(function(g){
  'use strict'
  const {ui,housing:h,life:l,people,places,day,stamp,clock}=g
  const {$,button,ico,face,cash,open}=ui
  const name=id=>people[id].name
  const place=id=>places[people[id].home].name
  const zones=['餐区','窗边','工作角']
  const awards=['三次结清','两顿同桌','两天家务']
  const tool=(key,label,v='',style='secondary',disabled=false)=>button('flat-'+key,label,v,style,disabled?'disabled':'')
  let page='home',selected=null,zone=0,notice='',plan=0,policy=0
  function nav(){
    const a=ui.w.life
    return `<nav class="flatNav">${[['home',h.active(ui.w)?'合租屋':'找室友'],['decor','布置'],['bills','房账'],['album','合影 '+a.house.albums.length]].map(([id,label])=>button('flat-nav',label,id,'flatTab',`aria-pressed="${page===id}"`)).join('')}</nav>`
  }
  function scene(change=false){
    return `<div class="roomScene"><canvas id="flatScene" width="400" height="152" aria-label="合租屋内景"></canvas>
      ${change?zones.map((label,i)=>tool('zone',label,i,'roomPin pin'+i+(i===zone?' chosen':''))).join(''):''}</div>`
  }
  function receipt(l){
    const grades=h.stampCount(l)
    const parts=[l.bills.filter(r=>!r.ownerDebt&&!r.playerDebt).length,l.meals.filter(m=>m.shared).length,l.chores.length]
    return `<div class="houseGoals">${awards.map((s,i)=>`<div class="${grades[i]&&(i||l.bills.length===3)?'achieved':''}"><small>${s}</small><b>${parts[i]} / ${i?2:3}</b></div>`).join('')}</div>`
  }
  function peopleList(){
    const w=ui.w,a=w.life
    const locals=people.filter(p=>l.here(w,p.i))
    const others=people.filter(p=>!l.here(w,p.i)&&a.friends[p.i]>0)
    const row=p=>{
      const near=l.here(w,p.i),trust=a.friends[p.i]
      const dest=w.p[p.i].trip?.to??w.p[p.i].at
      return `<div class="row spread housePerson">
        <div class="row">${face(p.i,true)}<div><b>${p.name} · ${place(p.i)}</b><br><small>交情 ${trust} · ${ui.status(w,p.i)}</small></div></div>
        ${near?(trust<1?tool('greet','打招呼',p.i,'secondary',a.greeted[p.i]===day(w.t)):tool('offer','商量租约',p.i,'primary')):
          button('life-go','去'+places[dest].name,dest,'secondary')}</div>`
    }
    return `<div class="row spread"><h2>一起住三晚</h2><small>手里 ${cash(a.cash)} · 押金 12 元</small></div>
      <p>每天 06:00 分担房租，第三次结账后退回剩余押金。试试一起吃饭、做家务，解锁专属合影。签约要当面商量，交情至少 1 点。</p>
      ${debt()}
      <h3 class="pad">身边的邻居</h3>
      ${locals.map(row).join('')||'<p class="fine">这会儿附近没人。去咖啡馆、书社或上班地点找找看。</p>'}
      ${others.length?'<h3>认识的街坊</h3>'+others.map(row).join(''):''}
      <div class="row spread pad">${button('life-tab','打开街坊心愿册','goals','secondary')}${tool('rules','合租说明','','link')}</div>`
  }
  function debt(){
    const h=ui.w.life.house
    return h.debt?`<div class="row spread note">你还欠房租 ${cash(h.debt)} ${tool('pay','用现款补交')}</div>`:''
  }
  function selectGroup(action,labels,current,disabled){
    return `<div class="flatChoices">${labels.map((text,i)=>button('flat-'+action,text,i,'option',`aria-pressed="${i===current}" ${disabled&&i===2?'disabled':''}`)).join('')}</div>`
  }
  function offer(){
    const w=ui.w,a=w.life,p=w.p[selected],share=h.split(w,plan)
    const error=h.terms(w,selected,plan,policy),restricted=a.friends[selected]<3
    const days=day(w.t)
    return `<div class="row spread">
      <div class="row">${face(selected,true)}<div><b>${name(selected)} · ${place(selected)}</b><br><small>交情 ${a.friends[selected]} · 室友持有 ${cash(p.cash)}</small></div></div>
      <b>你有 ${cash(a.cash)}</b></div>
      <div class="row spread pad"><h3>房租怎么分</h3><b>每天共 ${cash(share.amount)}</b></div>
      ${selectGroup('plan',h.rentPlans,plan,restricted)}
      <p class="note">你付 ${share.mine} 元，${name(selected)}付 ${share.theirs} 元。两人合租总额为本区单人日租加 8 元，随租金政策变化。</p>
      <h3>如果一方钱不够</h3>
      ${selectGroup('policy',h.policies,policy,restricted)}
      <p class="fine">你的部分先用现金，再抵押金。补缺每天最多 12 元，属于赠送。交情到 3 点才能让对方多付或互相补缺。</p>
      <p>签约即交押金 12 元。第 ${days+1} 至 ${days+3} 天清晨 06:00 结算，不自动续租。离开生活模式或关闭网页后，如果城市继续前进也会照常扣款。</p>
      <div class="row spread pad">${tool('nav','返回','home','link')}${tool('estimate','试算三晚','','secondary',!!error)}${tool('sign','签约 · 押金 ¥12','','primary',!!error)}</div>
      <div id="flatEstimate" role="status">${error?`<p class="red">${error}</p>`:''}</div>`
  }
  function forecast(){
    const w=ui.w,b=h.forecast(w),l=h.active(w),part=h.split(w,l.plan)
    const risk=b.ownerDebt+b.playerDebt
    return `<div class="billPreview"><b>如果现在收租</b>
      <p>你应付 ${cash(part.mine+b.playerOld)}，室友应付 ${cash(part.theirs+b.ownerOld)}，已含之前欠租。</p>
      <p class="fine">你会支出现金 ${cash(b.own+b.help)}、押金 ${cash(b.deposit)}，室友支出 ${cash(b.paid+b.receive)}。
      ${b.help?'你替室友补 '+b.help+' 元。':b.receive?'室友替你补 '+b.receive+' 元。':''}
      ${risk?'仍欠 '+risk+' 元。':'两边都够。'} 收租前余额仍会变化。</p></div>`
  }
  function front(){
    const w=ui.w,a=w.life,r=h.active(w),when=g.housing.nextDue(r),p=w.p[r.id],near=h.atHome(w)
    const meal=r.meals.at(-1),m=w.t%1440,d=day(w.t)
    const both=near&&l.here(w,r.id)
    const today=meal?.day===d
    const waiting=r.ready
    const tasks=[]
    if(!near){
      tasks.push(tool('return',`回家 · ${l.duration(w,h.address(r))} 分钟`,'','primary'))
    }else{
      if(waiting)tasks.push(tool('wait','等室友回来吃饭','','primary'))
      else if(!today&&!p.attempted&&m<=930)tasks.push(tool('cook',`做晚饭 · ${cash(h.mealCost(w))}`,'','primary',m<420))
      if(!r.chores.includes(d))tasks.push(tool('tidy','收拾屋子 · 20 分'))
      tasks.push(tool('nav','添置家具','decor'))
    }
    const msg=waiting?(waiting.guest?name(r.id)+'回请了今天这顿。':'两人份的饭备好了。')+' 室友下班后会直接回家，你在家时才能同桌。':
      today?meal.shared?'今天的晚饭是你们一起吃的。':'回来晚了，室友已经吃过了。':
      p.attempted||m>930?'今晚已错过备餐时间。明早七点后可以准备。':'15:30 前做饭，花 20 分钟、1 体力。一起吃完可恢复 3 点体力。'
    const companion=both&&meal?.shared&&today&&meal.choice===null
    const activity=companion?`<section class="nightOptions"><h3>今晚一起做点什么？</h3>
      ${h.evenings.map((item,i)=>{
        const locked=h.available(w,i)
        return tool('evening',`<b>${item.title} · ${item.minutes} 分</b><small>${locked||item.info+(i===2?'送给'+name(h.need(w).i)+'。':'')}</small>`,i,'nightPick',!!locked)
      }).join('')}</section>`:''
    const placeTitle=`<div class="row spread"><b>${place(r.id)} · 第 ${h.night(r)} 晚</b>
      <span class="tag">${stamp(w.t)}</span></div>`
    return `${placeTitle}${scene()}
      <div class="row spread"><span><b>${name(r.id)}</b>　${ui.status(w,r.id)}</span>
      <small>交情 ${a.friends[r.id]}　你有 ${cash(a.cash)} · 体力 ${a.energy}</small></div>
      <p class="fine">${msg}</p><div class="row">${tasks.join('')}</div>
      ${activity}
      ${a.house.team&&a.house.team.day>=d?`<p class="note">你和${name(a.house.team.id)}一起准备了第 ${a.house.team.day} 天的夜市。每份付费餐分给室友 2 元，已分 ${cash(a.house.team.paid)}。${button('market','去晚风小摊','','link')}</p>`:''}
      ${receipt(r)}
      <p class="fine">三项都达成，会获得你和${name(r.id)}的合影。结租后可查看纪念册。</p>
      <div class="row spread pad"><small>下次收租　${stamp(when)} · 剩余押金 ${cash(r.deposit)}</small>
      ${tool('sleep','过夜到 07:30','','primary')}</div>
      ${forecast()}${debt()}
      <div class="row spread">${tool('nav','调整补缺与查账','bills','link')}${tool('rules','合租说明','','link')}</div>`
  }
  function decorate(){
    const w=ui.w,a=w.life,r=h.active(w),home=a.house
    if(!r)return `<p>先请一位街坊合租，搬进去就能布置房间。已有的家具可以带到下个住处。</p>${tool('nav','找室友','home','primary')}`
    return `<div class="row spread"><b>${place(r.id)} · ${zones[zone]}</b><small>${cash(a.cash)} · 体力 ${a.energy}</small></div>
      ${scene(true)}
      <p class="fine">每个位置只能放一件。手作消耗一份材料和 2 点体力，需 40 分钟。直接购买只用 10 分钟。已拥有的家具可免费更换。</p>
      ${!h.atHome(w)?tool('return','先回合租屋','','primary'):''}
      <div class="cards pad">${h.furniture.filter(item=>item.zone===zone).map(item=>{
        const own=home.owned.includes(item.key),using=home.installed[zone]===item.key,can=h.atHome(w)
        const buttons=own?tool('place',using?'已摆放':'换上',item.key,'secondary',using||!can):
          tool('build',g.life.supplies[item.item].name+'制作',item.key,'secondary',!can||!a.items[item.item]||a.energy<2)+
          tool('buy','买入 '+cash(item.price),item.key,'primary',!can||a.cash<item.price)
        return `<section class="paper"><h3>${item.name}</h3><p>${item.line}</p><div class="row">${buttons}</div></section>`
      }).join('')}</div>`
  }
  function billTable(r){
    if(!r.bills.length)return '<p class="fine">第一笔房租尚未结算。</p>'
    return r.bills.map((b,i)=>`<details data-id="flat-${r.start}-${i}"><summary>${stamp(b.t)}　你 ${cash(b.own+b.help+b.deposit)} · 室友 ${cash(b.paid+b.receive)}</summary>
       <p>当日合租 ${cash(b.base+8)}，${h.rentPlans[b.plan]}，${h.policies[b.policy]}。</p>
       <p>你支付现金 ${cash(b.own+b.help)}，抵押金 ${cash(b.deposit)}。室友支付 ${cash(b.paid+b.receive)}。</p>
       <p>其中你补给对方 ${cash(b.help)}，对方补给你 ${cash(b.receive)}。你仍欠 ${cash(b.playerDebt)}，室友仍欠 ${cash(b.ownerDebt)}。</p></details>`).join('')
  }
  function bills(){
    const w=ui.w,a=w.life,home=a.house,r=home.lease
    let body=debt()
    if(r)body+=`<div class="row spread"><b>${name(r.id)} · ${place(r.id)}</b><small>${h.rentPlans[r.plan]} · 第 ${h.night(r)} 晚</small></div>
      ${forecast()}
      <h3>下次收租怎么补缺？</h3>
      ${selectGroup('adjust',h.policies,r.policy,a.friends[r.id]<3)}
      <p class="fine">立即生效。最多补 12 元，不形成欠条。室友会给自己留下一顿饭钱和备用金。</p>
      ${billTable(r)}`
    body+=`<h3 class="pad">已结束 · ${home.total} 份租约</h3><small>保留最近六份的明细</small>`
    return body+home.past.map(old=>`<section class="paper pad"><div class="row spread"><b>${name(old.id)} · 第 ${old.start} 天入住</b>
      <small>已退押金 ${cash(old.refund)}</small></div>
      ${receipt(old)}${billTable(old)}
      <p class="fine">室友用书桌赚到 ${cash(old.received)}。${h.stampCount(old).every(Boolean)?'合影已收录。':''}</p></section>`).join('')
  }
  function album(){
    const list=ui.w.life.house.albums
    return `<h2>我们住过的地方</h2><p class="fine">三个清晨都结清租金、至少两次同桌、两天做过家务，留下合影。同一室友保留最新一张。</p>
      ${list.length?`<div class="cards pad">${list.map((p,i)=>`<article class="souvenir"><canvas width="400" height="152" data-photo="${i}" aria-label="${name(p.id)}与住客的合影"></canvas>
        <b>和${name(p.id)} · ${place(p.id)}</b><br><small>第 ${p.start} 天 — 第 ${day(p.end)} 天</small></article>`).join('')}</div>`:
        tool('nav','回到小屋','home','primary pad')}`
  }
  function rules(){
    return `<div class="stack">
       <h3>从打招呼开始</h3><p>按 L 住进河湾，按 R 打开小屋。和在同一个地方的街坊打个招呼。交情到 1 点、押金够 12 元，就能当面签约。</p>
       <h3>每个清晨结一次账</h3><p>合租总价为单人日租加 8 元，三种方案决定每个人的份额。你的部分先扣现金再抵押金。可改补缺方式，不能在三晚中途更改分摊比例。欠租顺延，自己的欠款要还清才能签下一份。</p>
       <h3>怎么一起吃饭</h3><p>回屋后在 07:00 至 15:30 备餐，再在家等候。室友会改变原来的晚饭路线。上晚同桌、交情至少 3 点，室友留足租金与备用金后还够买菜，次日 07:00 会回请。</p>
       <h3>生活有代价</h3><p>逛街、帮工、做饭、赴约和过夜共用一个时钟。快进时，居民会处理自己的事情。合租期间不重复收宿舍房费。家中没有储物上限，装备以当前摆放的家具为准。</p>
       ${tool('nav','回去看看','home','primary')}</div>`
  }
  function show(reset=true){
    const w=ui.w
    if(!w.life)return
    const r=h.active(w),scroll=$('content').scrollTop
    const body=page==='offer'?offer():page==='rules'?rules():page==='decor'?decorate():page==='bills'?bills():page==='album'?album():r?front():peopleList()
    open('河湾合租簿',`<div class="flat">${nav()}${notice?`<p class="flatNotice" role="status">${notice}</p>`:''}${body}</div>`,true)
    if($('flatScene'))g.roomView($('flatScene'),w)
    $('content').querySelectorAll('[data-photo]').forEach(el=>{
      const pic=w.life.house.albums[+el.dataset.photo]
      g.roomView(el,w,{photo:pic,id:pic.id})
    })
    if(!reset)$('content').scrollTop=scroll
  }
  function update(){
    ui.persist();ui.render(true)
  }
  function act(key,v=''){
    const w=ui.w,a=w.life,i=+v
    if(!a)return
    const old=h.active(w),prev=a.diary[0]
    notice=''
    let error='',reset=true
    if(key==='open'){page='home';zone=0}
    else if(key==='rules')page='rules'
    else if(key==='nav')page=v
    else if(key==='offer'){
      selected=i;plan=0;policy=0;page='offer'
    }else if(key==='plan'||key==='policy'){
      if(key==='plan')plan=i
      else policy=i
      reset=false
    }else if(key==='estimate'){
      const result=h.simulate(w,selected,plan,policy)
      if(!result)return
      ui.paint($('flatEstimate'),`<div class="billPreview"><b>按现状让城市自行走过三晚</b>
        <p>你共付房租 ${cash(result.spent)}，退回押金 ${cash(result.refund)}，余 ${cash(result.cash)}，欠 ${cash(result.owe)}。</p>
        <p>${name(selected)}共付房租 ${cash(result.otherSpent)}，余 ${cash(result.theirs)}，欠 ${cash(result.otherOwes)}。</p>
        <table><thead><tr><th>${name(selected)}的生活</th><th>独住</th><th>合租</th></tr></thead>
          <tbody><tr><td>期末余额</td><td>${cash(result.beforeCash)}</td><td>${cash(result.theirs)}</td></tr>
          <tr><td>尚欠房租</td><td>${cash(result.beforeDebt)}</td><td>${cash(result.otherOwes)}</td></tr>
          <tr><td>去晨光吃晚饭</td><td>${result.beforeMeals} 次</td><td>${result.afterMeals} 次</td></tr></tbody></table>
        <small>模拟不改进度，假设你不另打工、不布置也不备餐，室友照常生活。</small></div>`)
      $('flatEstimate').scrollIntoView({block:'nearest'});return
    }else if(key==='zone'){zone=i;reset=false}
    else{
      if(key==='sign'){
        error=h.sign(w,selected,plan,policy)
        if(!error)page='home'
      }else if(key==='greet')error=l.greet(w,i)
      else if(key==='adjust')error=h.policy(w,i)
      else if(key==='pay')error=h.payDebt(w)
      else if(key==='return')error=l.move(w,h.address(old))
      else if(['build','buy','place'].includes(key))error=h.furnish(w,v,key)
      else if(key==='tidy')error=h.tidy(w)
      else if(key==='cook')error=h.cook(w)
      else if(key==='wait')error=h.waitDinner(w)
      else if(key==='evening')error=h.evening(w,i)
      else if(key==='sleep'){
        const q=a.promise
        if(!confirm('回家过夜，推进至'+stamp(h.nextDue(old)+90)+'？'+(q?.stage==='meet'&&q.meet<h.nextDue(old)?'会错过今晚的公园约定。':'期间居民和市政事务会自行发展。')))return
        error=h.sleep(w)
        if(!error&&!h.active(w))page='bills'
      }
      notice=error||((prev!==a.diary[0])?a.diary[0].msg:key==='return'?'到家了。':'')
      if(!error)update()
    }
    show(reset)
  }
  ui.flat={act}
})(Bay)
