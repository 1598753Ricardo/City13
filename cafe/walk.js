// One street, two viewpoints. Living here changes the clock only when the player acts.
(function(g){
  'use strict'
  const {ui,life:l,people,places,day,stamp,at,SHOP,STORE,PARK,C}=g
  const {$,ico,button,face,paint,open,toast,cash}=ui
  const btn=(action,label,id='',style='secondary',extra='')=>button('life-'+action,label,id,style,extra)
  const who=i=>people[i].name
  const icon=(i,size='')=>`<canvas class="walker ${size}" width="50" height="53" data-look="${i}" aria-hidden="true"></canvas>`
  const atPlace=i=>ui.w.p[i].trip?.to??ui.w.p[i].at
  const task=w=>w.life.promise&&l.wishes[w.life.promise.id]
  const tabNames=[['area','身边','place'],['goals','心愿册','paper'],['bag','背包','wallet']]
  const finishMsg='心愿实现'
  let tab='area',dest=null,banner='',walk=null
  function avatars(el){
    el.querySelectorAll('[data-look]').forEach(c=>{
      const b=g.brush(c.getContext('2d'))
      const style=l.origins[+c.dataset.look]
      b.box(0,0,50,53,g.mix(style.coat,'#ffedc2',.6))
      b.ellipse(25,30,22,22,'#ffdf87')
      b.box(0,45,50,8,g.mix(style.coat,'#fff3bf',.45))
      g.person(b,-1,24,51,{style,scale:2})
    })
  }
  function welcome(){
    open('住进河湾',`<div class="welcome">
      <h2>一张房卡，38 元，还有一整座城。</h2>
      <p>从晨光咖啡出发，打工、拜访街坊，帮他们把想了很久的事做成。选一种起步本领。</p>
      <div class="visaGrid">${l.origins.map((o,i)=>btn('join',icon(i)+`<b>${o.name}</b><span>${o.line}</span><em>领房卡 →</em>`,i,'visa')).join('')}</div>
      <p class="fine">你是暂住的新邻居，20 位居民的故事照常发生。生活模式下选路线不计时，行动才推进时间。每条时间线的住客互相独立。</p></div>`,true)
    avatars($('content'))
  }
  function tip(w){
    const a=w.life
    if(!a)return '住进河湾'
    const q=a.promise
    if(q)return q.stage==='meet'?'赴约 · '+who(q.id):'继续 · '+l.wishes[q.id].title
    return l.letters(w).length?'有回信待取':'回到街区生活'
  }
  function lives(w,k){return w.p.filter(p=>!p.trip&&p.at===k)}
  function moveBtn(w,k,text='',type='secondary'){
    return btn('go',text||`去${places[k].name} · ${l.duration(w,k)} 分`,k,type)
  }
  function guide(){
    open('住客指南',`<div class="stack">
    <div class="note">按 L 在旁观和亲身生活之间切换。街区中的框线指向本次目的地。点建筑预览，再点「出发」；也能用方向键沿相邻路口走。</div>
    <p><b>生活费</b>　蓝绿色店牌所在的公共地点里有工作和物资。每天最多帮工两班，同一店每天一班。打工同时得到工资与材料。公园可以免费歇脚。</p>
    <p><b>与人合作</b>　找到本人，接下一个心愿。带材料认识指定的帮手，约他们在公园碰头。21:15 之前邀请可约当晚，更晚的邀请要等到次日。见面时间为 22:15 至 22:35 前。你必须亲自完成碰面。</p>
    <p><b>另一条路</b>　去相应店里花钱订制成品，找到本人当面交付。这条路更快，但少了两个人一起做事的经历。</p>
      <p><b>周转</b>　到街坊身边点头像，可以当面借出或借入 16 元。次日 20:00 到期，按时还款增进交情。背包里可查看欠条。你借的钱可以当面还，也能到邮局转账。</p>
      <p><b>过夜</b>　付房费可在 07:30 满体力起床，没钱就值班换宿，10:00 带 7 点体力起床。离开生活模式后，若让城市自行跨日，你会免费回宿舍，恢复至 7 点体力。未完成的约定仍有期限。</p>
    <p><b>回礼</b>　完成心愿的次日 08:00 后，去邮局领取回信和物资。达到 6 个心愿，付费住宿每晚少 8 元。何川的单车能让步行速度翻倍。</p>
    <p><b>想保留另一种结果？</b>　先回到旁观模式，用时间实验标记。不同分支分别保存你的承诺、背包和街坊关系。</p></div>`)
  }
  function card(i){
    const w=ui.w,a=w.life,q=a.promise,wish=l.wishes[i],p=w.p[i],s=l.done(w,i)
    const near=l.here(w,i)
    const supplier=l.supplies[wish.item]
    let action=''
    if(!near)action=seek(w,i,'去找人')
    else{
      if(!s&&!q)action+=btn('take','答应帮忙',i,'primary')
      if(q?.id===i&&q.stage==='ready')action+=btn('finish','亲手交付','','primary')
      if(q?.stage==='seek'&&task(w).partner===i&&a.items[task(w).item]&&a.friends[i]>=1)
        action+=btn('invite','带材料约见面','','primary')
      if(a.greeted[i]!==day(w.t))action+=btn('greet','打招呼 · 10 分',i)
      if(!g.housing.active(w)&&a.friends[i]>0)action+=button('flat-offer','邀请合租',i,'secondary')
      if(g.housing.active(w)?.id===i)action+=button('flat-open','合租屋','','secondary')
      action+=btn('chat','聊聊',i,'link')
    }
    open(who(i)+'的心愿',`<div class="row profile">${face(i)}<div><h2>${wish.title}</h2>
      <small>${who(i)} · ${people[i].job} · 交情 ${a.friends[i]}</small></div></div>
      <div class="bubble pad"><p>“${s?l.result(i,s.choice).letter:wish.request}”</p><small>${ui.status(w,i)}</small></div>
      ${s?`<p>${stamp(s.when)} 实现 · ${s.joined?'和'+who(wish.partner)+'一起完成':'亲手交付'}</p>`:
      `<p><b>结伴</b>　带一份${supplier.name}，找${who(wish.partner)}帮忙。约好后去临水公园碰面。</p>
      <p><b>订制</b>　在${places[supplier.place].name}花 ${cash(wish.price)} 订制，亲手带给${who(i)}。</p>`}
      <p class="note">${s?'已经生效 · '+l.benefits[l.effect(w,i)]:['完成后可选',l.result(i,0).label,l.result(i,1).label].join(' · ')}</p>
      ${q&&q.id!==i&&!s?'<p class="fine">你已经答应了'+who(q.id)+'，一次只能接一份心愿。</p>':''}
      <div class="row pad">${action}</div>${near?creditPanel(w,i):''}`)
  }
  function creditPanel(w,i){
    const a=w.life
    if(a.loan)return loanPanel(w)
    const give=l.terms(w,i,'lend'),ask=l.terms(w,i,'borrow')
    return `<details data-id="credit${i}"><summary>街坊周转 · 16 元</summary>
      <p class="fine">约好次日 20:00 还款。一次只留一张欠条。借给对方后，他们会优先留出房租，余额足够时自动归还。</p>
      <div class="row pad">${btn('borrow','向对方借 16 元',i,'secondary',ask?'disabled':'')}<small>${ask||'晚还会失去 2 点交情。'}</small></div>
      <div class="row pad">${btn('lend','借给对方 16 元',i,'secondary',give?'disabled':'')}<small>${give||'钱不够会延到下一晚。'}</small></div></details>`
  }
  function loanPanel(w){
    const a=w.life,n=a.loan
    if(!n)return ''
    const mine=n.direction==='borrow'
    const pay=mine?(a.place===4||l.here(w,n.i)?btn('repay','归还 16 元'):moveBtn(w,4,'去邮局还款')):btn('forgive','改为赠送')
    return `<div class="receipt"><div class="row spread"><b>${mine?'欠':'借给'}${who(n.i)} 16 元</b><span class="seal">${w.t>n.due?'逾期':'待还'}</span></div>
      <p class="fine">约定 ${stamp(n.due)} · ${mine?'当面还或邮局转账':'每晚 20:00 检查还款'}</p><div class="row">${pay}</div></div>`
  }
  function decide(){
    const w=ui.w,q=w.life.promise
    if(!q)return
    const id=q.id,wish=l.wishes[id],available=ui.book.slots.findIndex(s=>!s)
    const choice=k=>{
      const alt=l.result(id,k)
      return btn('choose',`<span>方案 ${k?'乙':'甲'}</span><b>${alt.label}</b><p>${l.benefits[alt.benefit]}</p>
        <strong>选这个方向 →</strong>`,k,'forkOption')
    }
    open('你希望它带来什么变化？',`<div class="row profile">${face(id)}<div><h2>${wish.title}</h2>
      <small>${stamp(w.t)} · ${q.stage==='meet'?who(id)+'、'+who(wish.partner)+'和你一起做决定':'你和'+who(id)+'当面交付'}</small></div></div>
      <div class="forkChoices">${choice(0)}${choice(1)}</div>
      <div class="row spread">${btn('preview',ico('branch')+'推演未来三天')}
       ${available>0?`<label class="keepOther"><input type="checkbox" id="keepOther">另一个结果保存在${g.slotNames[available]}</label>`:'<small>分支已满，这次只改变当前时间线。</small>'}</div>
      <div id="vision" aria-live="polite"></div>
      <p class="fine">两条线都从此刻出发。推演不消耗城市时间，点击方案才会生效。</p>`,true)
  }
  function preview(){
    const w=ui.w,q=w.life.promise
    const results=l.compare(w)
    if(!results){$('vision').textContent='交付条件没有满足，请先到约定地点。';return}
    const [a,b]=results
    const person=who(q.id)
    const fields=[['money',person+'的余额（元）'],['mood',person+'的心情'],['ties',person+'和街坊的交情合计'],
      ['cafe','晨光的晚餐销量（份）'],['shift','温言的排班（小时）'],['readers','夜读会到场（人次）'],['treasury','市政余额（元）']]
    const changed=fields.some(([key])=>a[key]!==b[key])
    paint($('vision'),`<h3>${stamp(w.t+4320)} 的河湾区</h3>
      <table><thead><tr><th>三天后</th><th>甲</th><th>乙</th></tr></thead><tbody>
      ${fields.map(([key,label])=>`<tr class="${a[key]!==b[key]?'differs':''}"><td>${label}</td><td>${a[key]}</td><td>${b[key]}</td></tr>`).join('')}</tbody></table>
      <p class="fine">${changed?'深色行是两条线的差异。':'这些指标暂时相同。还要看后续相遇、出勤或你自己的行动。'}余额和心情取期末值，其余为三天内新增的场次、销量和排班或期末交情。</p>`)
    $('vision').scrollIntoView({block:'nearest'})
  }
  function completion(w,r,branch){
    const wish=l.wishes[r.id]
    const end=l.result(r.id,r.choice)
    open(finishMsg,`<div class="accomplished">
      <div class="medallion">${face(r.id)}${r.joined?face(wish.partner):''}</div>
      <small>河湾区 · 第 ${w.life.completed.length} / 20 枚心愿印章</small>
      <h2>${wish.title}</h2>
      <p>“${end.letter}”</p><small>—— ${who(r.id)}</small></div>
      <div class="note">${l.benefits[end.benefit]}${r.joined?' '+who(r.id)+'和'+who(wish.partner)+'的交情增加了 3 点。':''}</div>
      ${branch?`<p>另一种选择已存入${g.slotNames[branch]}。点击页首存档按钮可以切换。</p>`:''}
      <p class="fine">次日 08:00 后，河湾邮局会收到来自${who(r.id)}的回信。</p>
      <div class="row spread">${btn('tab','翻开心愿册','goals')+btn('tab','继续逛逛','area','primary')}</div>`)
  }
  function placeList(w){
    const a=w.life
    open('街区路线',`<div class="people">${places.map(p=>btn('go',
      ico(p.id===SHOP?'cup':'place')+`<span><b>${p.name}</b><small>${lives(w,p.id).length} 人在这儿</small></span>
       <span class="end">${p.id===a.place?'这里':l.duration(w,p.id)+' 分'}</span>`,p.id,'listing')).join('')}</div>`,true)
  }
  function neighbour(w,i){
    const a=w.life,s=l.done(w,i)
    return btn('card',face(i,true)+`<span><b>${who(i)}　${people[i].job}</b>
    <small>${s?'✓ ':''}${l.wishes[i].title}</small></span><span class="end">${s?'实现':a.promise?.id===i?'约定中':a.friends[i]?'交情 '+a.friends[i]:ico('chevron')}</span>`,i,'listing')
  }
  function seek(w,i,label){
    const a=w.life,p=w.p[i],k=atPlace(i)
    if(l.here(w,i))return btn('card','和'+who(i)+'说话',i,'primary')
    if(a.place===k&&p.trip)return btn('wait','等'+who(i)+'到场 · '+(p.trip.finish-w.t)+' 分',p.trip.finish-w.t)
    return moveBtn(w,k,label+' · '+places[k].name+' '+l.duration(w,k)+'分','primary')
  }
  function routeAction(w){
    const a=w.life,q=a.promise,i=q.id,s=l.wishes[i],item=l.supplies[s.item],j=s.partner
    let desc,actions
    if(q.stage==='meet'){
      const left=q.meet+20-w.t
      desc=`${stamp(q.meet)}，你和${who(i)}、${who(j)}在临水公园碰面。22:35 前完成。`
      if(a.place!==PARK)actions=moveBtn(w,PARK,'去临水公园 · '+l.duration(w,PARK)+' 分','primary')
      else if(w.t<q.meet)actions=btn('wait','等到碰面 · 22:15',q.meet-w.t,'primary')
      else if(l.here(w,i)&&l.here(w,j))actions=btn('finish','三人到齐，一起完成','','primary')
      else actions=btn('wait','等街坊到达 · 5 分',Math.min(5,left))
    }else if(q.stage==='ready'){
      desc='成品已经备好。趁对方还没休息，亲自送过去。'
      actions=l.here(w,i)?btn('finish','交给'+who(i),'','primary'):seek(w,i,'找'+who(i))
    }else{
      desc=`带${item.name}找${who(j)}合作，或去${places[item.place].name}订制（¥${s.price}）。`
      if(!a.items[s.item]){
        if(a.place===item.place)actions=btn('trade','买'+item.name+' · '+cash(l.cost(w,s.item)),s.item,'primary')
        else actions=moveBtn(w,item.place,'找材料 · '+places[item.place].name,'primary')
      }else if(!l.here(w,j))actions=seek(w,j,'找'+who(j))
      else if(a.friends[j]<1)actions=btn('greet','先认识'+who(j)+' · 10 分',j,'primary')
      else actions=btn('invite','约在'+(day(l.meetTime(w))===day(w.t)?'今晚':'明晚')+' 22:15','','primary')
      if(a.place===item.place)actions+=btn('buy','直接订制 · ¥'+s.price)
    }
    return `<article class="quest">
      <div class="row spread"><b>${who(i)} · ${s.title}</b>${btn('inspect','详情','','link')}</div>
      <small>${desc}</small><div class="row">${actions}</div>
      <small>${q.stage==='meet'?'会面截止':'最晚交付'}　${stamp(q.stage==='meet'?q.meet+20:q.until)}</small></article>`
  }
  function parcel(w){
    const c=g.inquiry.pending(w)
    if(!c)return ''
    const i=c.owner,p=w.p[i],dest=g.inquiry.destination(w),job=c.delivery
    const fee=g.inquiry.tip(w)
    let controls=''
    if(w.life.place!==dest)controls=moveBtn(w,dest,'去'+places[dest].name+' · '+l.duration(w,dest)+' 分','primary')
    else if(job.taken===null)controls=btn('pickup','从 '+(g.inquiry.pair(c)%c.n+1)+' 号柜取件','','primary')
    else if(p.trip)controls=btn('wait','等失主到达 · '+(p.trip.finish-w.t)+' 分',p.trip.finish-w.t)
    else if(!l.openHours(w))controls=btn('wait','等到早上 07:00',(1860-w.t%1440)%1440)
    else controls=btn('gift','送还 · 交情 +3','','primary')+btn('paid','收下谢礼 ¥'+fee+' · 交情 +1','','secondary',fee?'':'disabled')
    return `<div class="quest"><div class="row spread"><b>${job.taken===null?'取件':'送还'} · ${who(i)}的${g.inquiry.belongings[i][0]}</b>
      ${button('bureau','案卷','','link')}</div>
      <small>${job.taken===null?'先到寄存处领取失物':ui.status(w,i)} · ${stamp(job.due)} 截止</small>
      <div class="row">${controls}</div></div>`
  }
  function area(w){
    const a=w.life,k=a.place,p=places[k],here=lives(w,k)
    const id=l.supplies.findIndex(s=>s.place===k),item=l.supplies[id]
    const jobs=item?`<div class="localAction">
      <b>${item.work}</b><small>2 小时 · ${g.housing.effort(w)} 体力 · 工钱 ${cash(item.wage)}＋${item.name}</small>
      <div class="row">${btn('work',a.worked.includes(id)?'本班已完成':a.worked.length===2?'今天已满两班':'来帮工',id,'secondary',a.worked.includes(id)||a.worked.length===2?'disabled':'')}
      ${btn('trade','买'+item.name+' '+cash(l.cost(w,id)),id,'link')}</div></div>`:''
    const actions=[]
    if(k===l.home&&!g.housing.active(w))actions.push(btn('sleep','回宿舍休息'))
    if(k===SHOP||k===STORE)actions.push(btn('eat',k===SHOP?'点餐 ¥'+l.mealPrice(w)+' · 体力 +6':'买饭团 ¥8 · 体力 +3'))
    if(k===4&&l.letters(w).length)actions.push(btn('mail','取回信 · '+l.letters(w).length+' 封','','primary'))
    if(k===PARK)actions.push(btn('rest','歇脚 · 30 分钟'))
    const priority=here.filter(p=>p.i===C||p.i===a.promise?.id||p.i===task(w)?.partner)
    const sorted=priority.concat(here.filter(p=>!priority.includes(p)))
    const lease=g.housing.active(w)
    const text=lease?who(lease.id)+' · 合租第 '+g.housing.night(lease)+' 晚':a.house.debt?'补交欠租 · '+cash(a.house.debt):'找室友 · 合租三晚'
    return `<div class="row spread"><h2>${p.name}</h2>${btn('places','全部地点','','link')}</div>
      ${button('flat-open',ico('place')+text+ico('next'),'','moveIn wide','title="合租屋（R）"')}
      ${parcel(w)}
      ${lease?`<p class="fine">家在${places[g.housing.address(lease)].name} · 你下次应付 ${cash(g.housing.split(w,lease.plan).mine+a.house.debt)}。${lease.ready?'晚饭已备好。':''}</p>`:''}
      ${a.promise?routeAction(w):a.completed.length===20?'<div class="quest">全城 20 个心愿都已点亮！去心愿册回看故事。</div>':
        '<p class="fine pad">点街坊听心愿，点地图上的房子看路线。行动才会推进时间。</p>'}
      ${banner?`<p class="walkNote" role="status">${banner}</p>`:''}
      ${a.loan&&(a.place===4||l.here(w,a.loan.i))?loanPanel(w):''}
      ${actions.length?`<div class="row pad">${actions.join('')}</div>`:''}
      ${a.promise&&item?jobs:''}
      <h3 class="pad">在这里 · ${here.length}</h3>
      ${sorted.map(p=>neighbour(w,p.i)).join('')||'<small>街坊出门了，到心愿册里找找他们。</small>'}
      ${a.promise?'':jobs}`
  }
  function album(w){
    const a=w.life
    return `<div class="row spread"><h2>街坊心愿</h2><b>${a.completed.length} / 20</b></div>
    <p class="fine pad">选人听故事，走到对方身边才能接下约定。完成 6 个心愿后，每晚住宿减 8 元。</p>
    ${a.promise?routeAction(w):''}
    ${people.map(p=>neighbour(w,p.i)).join('')}`
  }
  function backpack(w){
    const a=w.life
    return `<h2>随身物品</h2>${loanPanel(w)}<p class="fine pad">点物品可以前往对应的店铺。</p>
      ${l.supplies.map((item,i)=>btn('go',ico('tag')+`<span><b>${item.name} × ${a.items[i]}</b><small>${places[item.place].name} · ${cash(l.cost(w,i))}</small></span><span class="end">${ico('chevron')}</span>`,item.place,'listing')).join('')}
      <div class="paper pad"><b>${l.origins[a.origin].name}</b><p>${l.origins[a.origin].line}</p><small>今天已帮工 ${a.worked.length} / 2 班 · 失约 ${a.missed} 次</small></div>
      <h3 class="pad">我的日记</h3>
      ${a.diary.map(e=>`<article class="entry"><time>${stamp(e.t)}</time><p>${e.msg}</p></article>`).join('')}`
  }
  function nextPlace(w){
    const a=w.life,q=a.promise
    if(g.inquiry.pending(w))return g.inquiry.destination(w)
    if(!q){
      const lease=g.housing.active(w)
      if(lease&&lease.ready)return g.housing.address(lease)
      return l.letters(w).length?4:lease?g.housing.address(lease):null
    }
    const s=l.wishes[q.id]
    if(q.stage==='meet')return PARK
    if(q.stage==='ready')return atPlace(q.id)
    return a.items[s.item]?atPlace(s.partner):l.supplies[s.item].place
  }
  function render(reset){
    const w=ui.w,a=w.life
    if(!a)return
    paint($('tabs'),ui.tabs('life-tab',tabNames,tab))
    paint($('panel'),tab==='area'?area(w):tab==='goals'?album(w):backpack(w))
    if(reset)$('panel').scrollTop=0
    paint($('lifeStats'),icon(a.origin)+`<div><b>${l.origins[a.origin].name}　${cash(a.cash)}</b><small>体力 ${a.energy} / 12　心愿 ${a.completed.length} / 20</small>${a.loan?'<small>背包 · '+(a.loan.direction==='borrow'?'待还':'待收')+' 16 元</small>':''}</div>`)
    avatars($('lifeStats'))
    const to=dest??nextPlace(w)
    const target=to!==null&&to!==a.place
    paint($('walkBar'),target?
      `<div><strong>${places[to].name}</strong><small>${l.duration(w,to)} 分 · ${lives(w,to).length} 人在场</small></div>${btn('go','出发 '+ico('next'),to,'walkGo')}${btn('places','路线','','soft')}`:
      `<div><strong>${places[a.place].name}</strong><small>${l.letters(w).length?'邮局有回信':'点地图选择下一站'}</small></div>${btn('places','地点','','soft')}${btn('tab','找人','goals','walkGo')}`)
  }
  function mapChoice(k){
    if(!Number.isInteger(k))return
    if(k===dest||k===ui.w.life.place)return act('go',String(k))
    dest=k;render(false);ui.map.draw()
  }
  function draw(b,elapsed){
    const w=ui.w,a=w.life,k=dest??nextPlace(w)
    if(!a)return
    const now=performance.now()
    const traveling=walk&&now<walk.end
    const path=traveling?walk.path:k!==null&&k!==a.place?g.route(a.place,k):null
    if(path){
      for(let i=1;i<path.length;i++){
        const [x,y]=g.iso(...path[i-1]),[u,v]=g.iso(...path[i])
        const count=Math.max(1,Math.round(Math.hypot(u-x,v-y)/8))
        for(let j=0;j<count;j++){
          const s=j/count
          b.ellipse(x+(u-x)*s,y+(v-y)*s,2,2,'#68422e')
          b.box(x+(u-x)*s-1,y+(v-y)*s-1,3,3,'#ffe18c')
        }
      }
    }
    const pt=traveling?g.point({trip:{path,begin:walk.begin,finish:walk.end}},now):g.door(a.place)
    let [x,y]=g.iso(...pt)
    if(!traveling){x-=17;y+=5}
    const s=1.4
    b.ellipse(x,y,12,6,'#112a36');b.ellipse(x,y-1,10,5,'#fbd168')
    g.person(b,-1,x,y,{style:l.origins[a.origin],scale:s,walk:traveling?Math.sin(elapsed*16):0,blink:elapsed%5<.16})
    b.poly([[x-6,y-44],[x+6,y-44],[x,y-36]],'#4c2924')
    b.poly([[x-4,y-43],[x+4,y-43],[x,y-38]],'#ffcf57')
  }
  function start(){
    const w=ui.w
    if(!w.life)return welcome()
    ui.book.playing=true
    tab='area';banner='';dest=null;walk=null
    ui.map.overview()
    ui.persist();ui.render(true)
  }
  function close(){if($('modal').open)$('modal').close()}
  function act(key,value=''){
    const w=ui.w,a=w.life,n=+value
    if(key==='start'){start();return}
    if(key==='join'){close();if(l.join(w,n))start();return}
    if(!a)return
    if(key==='leave'){
      ui.book.playing=false;dest=null;walk=null;close()
      ui.render(true);ui.persist();return
    }
    if(key==='guide')return guide()
    if(key==='card')return card(n)
    if(key==='chat')return ui.talk(n)
    if(key==='places')return placeList(w)
    if(key==='finish')return decide()
    if(key==='preview')return preview()
    if(key==='sleep'){
      if(g.housing.active(w))return ui.flat.act('sleep')
      return open('白帆宿舍',`<p>住宿后整座城一起前进。街坊会自行完成工作、约定和投票。</p>
      ${a.promise?`<div class="note pad">你还有一个约定，请留意时限。${a.promise.stage==='meet'?'会面在'+stamp(a.promise.meet):'交付截止于'+stamp(a.promise.until)}。</div>`:''}
      <div class="row pad">${btn('bed','付 '+cash(l.room(w))+' · 07:30 满体力','1','primary',a.cash<l.room(w)?'disabled':'')}
        ${btn('bed','值班换宿 · 10:00 体力 7','0')}</div>`)
    }
    if(key==='inspect'&&a.promise){
      const q=a.promise,s=task(w)
      return open(s.title,`<div class="row">${face(q.id)}<b>${who(q.id)}</b></div>
      <p>“${s.request}”</p><p>结伴需要${l.supplies[s.item].name}和${who(s.partner)}，也可以在${places[l.supplies[s.item].place].name}花 ${cash(s.price)} 元直接订制。</p>
      <p class="note">${l.benefits[s.effect]}</p>
      <div class="row spread pad">${btn('drop','放下约定','','danger')+btn('tab','继续','area','primary')}</div>`)
    }
    const old=a.place,completed=a.completed.length,promised=a.promise?.id
    let error='',branch=null
    if(key==='tab'){tab=value;dest=null;close();ui.render(true);return}
    if(key==='drop'&&!confirm('确定放下这份约定？交情会下降，已用掉的钱和材料不会退回。'))return
    if(key==='forgive'&&!confirm('送出这 16 元，对方不再需要还款。确定赠送吗？'))return
    if(key==='bed'&&a.promise?.stage==='meet'&&a.promise.meet<at(day(w.t)+1,6)&&!confirm('这一觉会错过今晚的约定，仍要过夜吗？'))return
    const last=a.diary[0]
    switch(key){
      case 'pickup':if(!g.inquiry.pickup(w))error='到案发的寄存处才能领取。';break
      case 'gift':case 'paid':
        if(!g.inquiry.deliver(w,key==='gift'?'gift':'tip'))error='还没到交付时机，看看失主现在在哪儿。'
        break
      case 'take':error=l.accept(w,n);break
      case 'borrow':case 'lend':error=l.issue(w,n,key);break
      case 'repay':error=l.repay(w);break
      case 'forgive':error=l.repay(w,'forgive');break
      case 'greet':error=l.greet(w,n);break
      case 'go':if(n!==a.place)error=l.move(w,n);break
      case 'trade':case 'work':error=l.trade(w,n,key==='work');break
      case 'buy':error=l.buy(w);break
      case 'invite':error=l.invite(w);break
      case 'choose':{
        const keep=$('keepOther')?.checked
        const slot=ui.book.slots.findIndex(s=>!s)
        const other=keep&&slot>0?structuredClone(w):null
        error=l.finish(w,n)
        if(!error&&other&&!l.finish(other,1-n)){
          const label=l.result(promised,1-n).label
          ui.book.slots[slot]=g.slot(other,who(promised)+' · '+label)
          branch=slot
        }
        break
      }
      case 'rest':error=l.rest(w);break
      case 'eat':error=l.dine(w);break
      case 'mail':error=l.collect(w);break
      case 'drop':error=l.miss(w,true);break
      case 'bed':error=l.sleep(w,!!n);break
      case 'wait':
        if(!g.integer(n,5,1800)||n%5)return
        g.advance(w,n);break
      default:return
    }
    close()
    if(error){toast(error);return}
    if(key==='go'&&old!==a.place&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const begin=performance.now()
      walk={path:g.route(old,a.place),begin,end:begin+560}
    }else walk=null
    dest=null;tab='area'
    banner=a.diary[0]!==last?a.diary[0].msg:''
    if(key==='go'&&old!==a.place)banner='到达'+places[a.place].name+'。'+banner
    if(promised!==undefined&&!a.promise&&a.completed.length===completed)toast('约定已结束，查看背包中的日记。')
    ui.persist();ui.render(true)
    if(a.completed.length>completed){ui.sound.bell(780);completion(w,a.completed.at(-1),branch)}
    if(innerWidth<761&&['go','take','invite','greet'].includes(key))$('tabs').scrollIntoView({block:'center'})
  }
  Object.assign(ui,{walk:{start,act,render,draw,tip,mapChoice,target:()=>dest??nextPlace(ui.w),person:i=>l.here(ui.w,i)?card(i):mapChoice(atPlace(i))}})
})(Bay)
