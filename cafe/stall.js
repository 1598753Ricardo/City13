// The cart is turn-based while the service window is open. A turn advances the same world as the map.
(function(g){
  'use strict'
  const {ui,cart:c,people,day,clock,stamp,stallArt}=g
  const {$,button,face,ico,cash,paint}=ui
  const dialog=$('cartGame')
  const box=$('cartBody')
  const who=id=>people[id].name
  const title=id=>c.station(id).title
  let mode='setup',plan=null,selected=null,nightIndex=0,lastTime=-100,feedback='',recent=null
  const money=n=>(n>0?'+':'')+n+' 元'
  const tool=(action,label,v='',style='secondary',attr='')=>button('cart-'+action,label,v,style,attr)
  const disabled=ok=>ok?'':'disabled'
  const option=(action,label,v,on)=>tool(action,label,v,'choice',`aria-pressed="${on}"`)
  const from=s=>s.nights.at(-1)
  const views=s=>`<div class="cartNav">${tool('album',ico('paper')+'七晚账簿','','soft')+tool('how',ico('help')+'玩法','','soft')}</div>`
  function targetCards(s){
    return `<div class="targets">${c.goals(s).map(goal=>{
      const met=goal.value>=goal.target
      return `<div class="target${met?' earned':''}"><small>${goal.name} ${met?'✓':''}</small>
        <b>${goal.value} / ${goal.target} ${goal.unit}</b><div class="meter"><i style="width:${Math.min(100,goal.value*100/goal.target)}%"></i></div></div>`
    }).join('')}</div>`
  }
  function setupPlan(w){
    const s=w.market,earlier=from(s)
    let site=earlier?.site??4
    if(c.station(site).fee+(s.kept?0:c.unit)>s.cash)site=4
    const max=s.kept+Math.floor((s.cash-c.station(site).fee)/c.unit)
    plan={site,price:earlier?.price??12,stock:Math.min(earlier?.stock??6,max),gifts:0,promise:c.requests(s)[0]}
    if(plan.promise===2)plan.gifts=1
  }
  function setup(w){
    const s=w.market,spot=c.station(plan.site),quote=c.estimate(w,plan.site,plan.stock)
    const can=quote&&s.cash>=quote.cost
    const quest=c.promises[plan.promise]
    const start=c.nightDay(w)
    const team=g.housing.team(w,start)
    return `<div class="cartGrid">
      <section class="menuMap">
        <div class="row spread"><h2>今晚，在哪儿支摊？</h2>${views(s)}</div>
        <p class="fine">点地图选址。街坊会看路程、价格、手头的钱和上次光顾的经历。</p>
        <div class="cartMap"><canvas id="cartMap" width="920" height="515" aria-label="四个备选摊位"></canvas>
         ${c.sites.map(site=>{
           const p=g.places[site.id],[x,y]=g.iso(p.x,p.y,40)
           return tool('site',site.title+' · ¥'+site.fee,site.id,'siteFlag',`aria-pressed="${site.id===plan.site}" style="left:${(460+x)/9.2}%;top:${(55+y)/5.15}%"`)
         }).join('')}
        </div>
        <p class="areaText"><b>${spot.title}　</b>${spot.area}${from(s)?.met?' 上晚守约，街坊帮忙招呼，客源范围多 2 格。':''}</p>
        <div class="row spread"><h3>今晚的约定</h3><small>二选一 · 守约后下晚有人帮忙招客</small></div>
        <div class="pickQuest">${c.requests(s).map(i=>{
          const q=c.promises[i]
          return option('promise',face(q.who,true)+`<span><b>${who(q.who)}</b><small>${q.title}</small></span>`,i,plan.promise===i)
        }).join('')}</div>
        <p class="questQuote">“${quest.ask}”</p>
      </section>
      <section class="supplies">
        <div class="row spread"><h3>开张准备</h3>${tool('upgrade',ico('plus')+'添置设备','','link')}</div>
        <h4>每份售价</h4>
        <div class="options">${[8,12,16].map((v,i)=>option('price',`<b>¥${v}</b><small>${['平价','日常','精制'][i]}</small>`,v,v===plan.price)).join('')}</div>
        <p class="fine">高价能多赚一份，但愿意绕路的街坊更少。</p>
        <h4>备料份数</h4>
        <div class="stepper">${tool('stock',ico('minus'),-1,'secondary','aria-label="减少一份" '+disabled(plan.stock>Math.max(1,s.kept)))}
          <b>${plan.stock} 份</b>${tool('stock',ico('plus'),1,'secondary','aria-label="增加一份" '+disabled(plan.stock<16&&quote.cost+5<=s.cash))}</div>
        <p class="fine">${s.kept?'含上晚保留 '+s.kept+' 份。':''}每份进价 5 元，可做任一道菜。${s.gear.includes('ice')?'保冷箱最多留 3 份。':'没用完的当晚报废。'}</p>
        <h4>预留暖心餐</h4>
        <div class="options">${[0,1,2].filter(v=>v<=plan.stock).map(v=>option('gifts',v?v+' 份':'不预留',v,v===plan.gifts)).join('')}</div>
        <p class="fine">免费招待手头紧的街坊。19:00 后，剩余名额也可以卖出。</p>
        <div class="billLine"><span>摊费 ${cash(quote.fee)} ＋ 进货 ${cash(quote.purchase)}</span><b>−${cash(quote.cost)}</b></div>
        ${team?`<p class="miniPromise">${who(team.id)}帮忙招客，范围多 4 格，每份付费餐分给室友 2 元。</p>`:''}
        <p class="fine">${can?`卖出 ${Math.ceil(quote.cost/(plan.price-(team?2:0)))} 份付费餐可回本。`:'周转金不足，换个摊位或少备一点。'}</p>
        ${tool('begin',`开摊 · 第 ${start} 天 16:00 ${ico('next')}`,'','primary wide startSale',disabled(can))}
        <p class="fine">开摊推进全城时间，20:35 收摊。期间居民照常行动、投票和结账。</p>
      </section>
    </div>`
  }
  function ledger(s){
    return `<div class="cartPane">
      <div class="row spread"><h2>七晚试营业</h2>${tool('back','返回','','secondary')}</div>
      <p>七晚后，四个目标各点亮一枚印章。全收集即可拿到常驻摊位。停业或重开不会回滚城市。</p>
      ${targetCards(s)}
      <div class="row spread"><h3>每晚的账</h3><small>累计满星 ${s.wins} 次 · 历史最高结余 ${cash(s.best)}</small></div>
      ${s.nights.map((n,i)=>tool('review',`<span><b>第 ${i+1} 晚　${title(n.site)}</b><small>第 ${n.day} 天 · ${n.tickets.length} 份 · ${n.met?'已守约':'未守约'}</small></span>
         <span class="end">${money(n.income-n.cost)} ›</span>`,i,'listing')).join('')||'<p class="fine">还没有结账。试试邮局巷口，定价 12 元，先备 6 份。</p>'}
      <h3>熟客本</h3><div class="visitors">${people.filter(p=>s.visits[p.i]>0).sort((a,b)=>s.visits[b.i]-s.visits[a.i]).map(p=>
        `<div class="row">${face(p.i,true)}<span>${p.name} · ${s.visits[p.i]} 次<small>常点${c.recipes[c.preferred(p.i)].name}</small></span></div>`).join('')||'<small>来过一次，下次就会点自己最喜欢的菜。</small>'}</div>
    </div>`
  }
  function how(){
    return `<div class="cartPane"><h2>从第一份晚饭开始</h2>
      <p>你带着 72 元，在河湾区试营业七晚。每个城内日最多出一次摊，可以隔天摆。点击地图上的摊位，选择今晚售价、备料和一份街坊的约定。</p>
      <h3>看单 → 配餐 → 递出去</h3>
      <p>选排队的客人，先选米饭或汤面，再加一种配菜。按数字 1–5 选材料，按 Enter 出餐。可以随时换客人或换料，点出餐才会走时间。</p>
      <p>正确出餐用 10 分钟。做错会耽搁 5 分钟，有多余备料时还会损耗一份。每位街坊耐心不同，超时会转去便利店。想让搭档完成剩余订单，点「托管到收摊」。</p>
      <h3>小费与口碑</h3>
      <p>客人到摊后 10 分钟内手动出餐，若留足房租和备用金后还有余钱，会给你最多 2 元小费。连续三单起最多 3 元。送暖心餐不收钱，也不收小费。老客会记得这个摊子，愿意走更远。</p>
      <h3>熟客的“老样子”</h3>
      <p>从第三晚开始，每晚最多两位熟客省去菜名。直接做对有机会多收 2 元小费。想不起来可以花 5 分钟翻小票。开摊前可以查七晚账簿。</p>
      <h3>和整座城一起过夜</h3>
      <p>没有虚拟人流，客人从居民里来。每人只吃一次晚餐，分走晨光的客流可能让温言少上班。收摊后会对照同一时间不摆摊时的结果。中途退回街区会暂停，继续城市时钟则由搭档接手，随时可以回来。</p>
      <p>每晚可换位置、添置设备。七晚挑战看资金、回头客、亲手端饭和履约。现金不足以支付最低摊费和一份备料时会提前结束。</p>
      ${tool('back','明白了','','primary')}</div>`
  }
  function gear(s){
    return `<div class="cartPane"><div class="row spread"><h2>海风工坊 · 改装餐车</h2>${tool('back','回去备料')}</div>
      <p class="fine">设备本轮七晚内有效。工坊会为你留出最低开摊费用。</p>
      ${c.equipment.map(item=>{
        const owned=s.gear.includes(item.id),allowed=s.cash>=item.cost+6+(s.kept?0:c.unit)
        return `<section class="paper pad"><div class="row spread"><h3>${item.name} · ${cash(item.cost)}</h3>
        ${tool('buy',owned?'已装上':allowed?'购买安装':'周转金不足',item.id,'primary',disabled(!owned&&allowed))}</div>
        <p>${item.why}</p></section>`
      }).join('')}<p>${feedback}</p></div>`
  }
  function kitchen(w){
    const s=w.market,n=s.live,orders=c.queue(n)
    let active=orders.find(o=>o.id===selected)||orders[0]
    if(!active)return ''
    selected=active.id
    const dish=c.recipes[active.dish]
    const secret=active.usual&&!active.asked
    const referral=c.referral(w,active.id)
    const timeLeft=o=>Math.min(o.arrival+o.wait,g.at(n.day,20,35))-w.t
    const now=c.promises[n.promise]
    const preview=n.prepared.map(i=>c.parts[i]).join(' ＋ ')
    return `<div class="serviceGrid">
      <div class="kitchen">
        <div class="window"><canvas id="stallScene" width="416" height="176" aria-label="晚风摊前的食客与餐台"></canvas>
          <div class="orderBalloon"><small>${who(active.id)}${s.visits[active.id]?' · 老客':''}${active.free?' · 暖心餐':''}</small>
            <b>${secret?'老样子！':dish.name}</b><span>${secret?'和上次一样':dish.parts.map(j=>c.parts[j]).join(' ＋ ')}</span></div>
          <span class="cartClock">${clock(w.t)}　${title(n.site)}</span>
        </div>
        <div class="prep">
          <div class="topLine"><b>先选主食，再加配菜</b><small>${n.combo?'快手连击 × '+n.combo:'选料时不会走时间'}</small></div>
          <div class="ingredients">${c.parts.map((part,i)=>tool('part',`<span class="hotkey">${i+1}</span>
            <canvas width="42" height="36" data-food="${i}" aria-hidden="true"></canvas>${part}`,i,
            'partBtn',`aria-pressed="${n.prepared.includes(i)}"`)).join('')}</div>
          <div class="row spread assembly">
            <span><small>餐盘</small><br><b id="prepared">${preview||'等你选料'}</b></span>
            ${tool('serve',`递给${who(active.id)} ${ico('next')}`,'','primary',disabled(n.prepared.length===2))}
          </div>
          <div class="callout" role="status">${feedback||n.latest}</div>
        </div>
      </div>
      <div class="rail">
        <div class="orderStats"><span>备料<b>${n.remaining} 份</b></span><span>已出餐<b>${n.tickets.length} 份</b></span>
          <span>营业额<b>${cash(n.income)}</b></span></div>
        <div class="row spread"><h3>等餐 · ${orders.length}</h3><small>${n.queue.length-orders.length} 人在路上</small></div>
        <div class="tickets">${orders.map(o=>tool('customer',face(o.id,true)+
          `<span><b>${who(o.id)}${o.free?' · 暖心':''}</b><small>${o.usual&&!o.asked?'老样子':c.recipes[o.dish].name}</small></span>
          <strong class="${timeLeft(o)<=10?'red':''}">余 ${timeLeft(o)} 分</strong>`,o.id,'ticket',`aria-pressed="${selected===o.id}"`)).join('')}</div>
        ${secret?`<div class="promiseResult"><b>还记得上次那份吗？</b><small>直接做对，小费上限多 2 元。</small>${tool('recall','翻小票 · 耗时 5 分钟','','link')}</div>`:''}
        <div class="referral">
          ${tool('refer','推荐去晨光 · 耗时 5 分钟','','link',disabled(!referral.error))}
          <small>${referral.error||`步行 ${referral.walk} 分钟，套餐 ${cash(referral.price)}。让出这单，不消耗备料。`}</small>
        </div>
        <div class="miniPromise"><b>${now.title}</b><p>${now.ask}</p></div>
        <p class="fine">出餐用 ${s.gear.includes('stove')?5:10} 分钟。做错会耗时，可能损失一份备料。</p>
        <div class="row">${tool('auto','托管到收摊')+tool('how','怎么玩','','link')}</div>
      </div>
    </div>`
  }
  function receipt(s,i,review=false){
    const n=s.nights[i],profit=n.income-n.cost,over=c.finish(s)
    const count=c.goals(s).filter(k=>k.value>=k.target).length
    const headline=review?'小摊旧账':over==='broke'?'周转金见底了':over==='complete'?(count===4?'拿到常驻摊位！':`七晚收官 · 点亮 ${count} 枚印章`):
      profit>0?'收摊了，今晚赚了 '+profit+' 元':profit===0?'收摊了，刚好回本':'收摊了，今晚亏了 '+(-profit)+' 元'
    const errand=c.promises[n.promise]
    const difference=g.shiftHours(n.meals)-g.shiftHours(n.baseline)
    const certificate=over&&!review
    return `<div class="cartPane">
      <div class="row spread"><h2>${headline}</h2><span class="tag">${title(n.site)} · 第 ${n.day} 天</span></div>
      ${certificate?targetCards(s):''}
      <div class="cashSlip">
        <div><small>${n.partner!=null?'含室友分成的支出':'进货和摊费'}</small><b>−${cash(n.cost)}</b></div>
        <div><small>收入含小费 ${cash(n.tips)}</small><b>+${cash(n.income)}</b></div>
        <div><small>本晚净收入</small><b class="${profit<0?'minus':'plus'}">${money(profit)}</b></div>
      </div>
      <p>卖出 ${n.tickets.length-n.free} 份，送出 ${n.free} 份。手作 ${n.manual} 份，最高连击 ${n.record}。${n.repeat} 位回头客，${n.missed} 位没等到。${n.waste?'做错损耗 '+n.waste+' 份。':''}${n.carry?'留存 '+n.carry+' 份。':''}${n.unsold?'剩余报废 '+n.unsold+' 份。':''}</p>
      ${n.partner!=null?`<p>${who(n.partner)}分到 ${(n.tickets.length-n.free)*2} 元，已逐单付清。</p>`:''}
      <div class="promiseResult"><b>${n.met?'✓ 守约':'未达成'} · ${who(errand.who)}的约定</b>　${errand.ask}${n.met&&i<6?' 下一晚有街坊帮你招客。':''}</div>
      <h3>同一个傍晚，如果你没开摊……</h3>
      <table><thead><tr><th>对照至 20:35</th><th>不开摊</th><th>实际</th></tr></thead>
        <tbody><tr><td>晨光咖啡晚餐</td><td>${n.baseline} 份</td><td>${n.meals} 份</td></tr>
        <tr><td>温言次日排班</td><td>${g.shiftHours(n.baseline)} 小时</td><td>${g.shiftHours(n.meals)} 小时</td></tr></tbody></table>
      <p class="fine">${n.diverted.length?`${n.diverted.map(who).join('、')}原本会去晨光吃饭。`:'两边没有相同的套餐客人转到小摊。'}
      ${difference<0?`温言明天少赚 ${-difference*7} 元。`:difference>0?'温言明天的班变长了。':'温言的排班没有变化。'}${n.manual===0&&n.tickets.length===0?'下次试试换到邮局巷口，或把价格调低。':''}</p>
      <details data-id="tickets${n.day}"><summary>逐单查账 · ${n.tickets.length} 笔</summary>
        ${n.tickets.map(t=>`<div class="row spread ticketRow"><b>${clock(t.t)} · ${who(t.id)}</b><span>${c.recipes[t.dish].name}　${t.free?'暖心餐':cash(t.price)}${t.tip?'（含小费 '+t.tip+'）':''}${t.remembered?' · 记住口味':''}</span></div>`).join('')}
      </details>
      ${n.referred.length?`<p>你把${n.referred.map(who).join('、')}介绍去了晨光。</p>`:''}
      ${certificate&&count===4?tool('lease','四枚印章齐了 · 让小摊常驻河湾','','primary wide pad'):''}
      <div class="row spread pad">${review?tool('album','返回账簿'):tool('album','查看七晚进度')}
        ${review?'':over?tool('restart','再试七晚','','primary'):tool('next','筹备下一晚 '+ico('next'),'','primary')}</div>
    </div>`
  }
  function contractPage(s) {
    const previous=s.permit||from(s)
    const field=(key,label,values,v)=>`<label>${label}<select id="lease-${key}">${ui.options(values,v)}</select></label>`
    return `<div class="cartPane">
      <h2>落脚河湾</h2>
      <p>保留本轮资金、熟客和设备。搭档每天 15:55 按计划备料，20:35 收摊。周转金不足时会自动停业。可以随时回来查账。</p>
      <div class="controls pad">
        ${field('site','位置',c.sites.map(t=>[t.id,t.title+' ¥'+t.fee]),previous.site)}
        ${field('price','售价',[8,12,16].map(k=>[k,cash(k)]),previous.price)}
        ${field('stock','每日备料',Array.from({length:16},(_,i)=>[i+1,(i+1)+' 份']).filter(([n])=>n>=s.kept),previous.stock)}
        ${field('gifts','暖心餐名额',[0,1,2].map(k=>[k,k+' 份']),previous.gifts||0)}
      </div>
      <p>每日每份 5 元，另收摊费。有保冷箱时，上晚留存的食材不用重新购入。</p>
      <p id="leaseError" role="status" class="red"></p>
      <div class="row spread pad">${tool('back','返回')+tool('contract','确认常驻经营','','primary')}</div>
    </div>`
  }
  function permanent(s){
    const p=s.permit,n=s.live
    const sold=p.visits.reduce((sum,v)=>sum+v,0)
    const canAfford=s.cash>=6+(s.kept?0:5)
    return `<div class="cartPane">
      <div class="row spread"><h2>${title(p.site)} · 常驻摊</h2><span class="tag">${n?'营业中':p.enabled?'等下一晚':'已停业'}</span></div>
      <p>搭档每天 15:55 进货，20:35 收摊。每晚备 ${p.stock} 份，售价 ${cash(p.price)}，其中 ${p.gifts} 份优先给需要帮助的街坊。</p>
      ${n?`<div class="note">今天已经做了 ${n.tickets.length} 份，收入 ${cash(n.income)}，还有 ${n.remaining} 份。</div>`:''}
      <div class="cashSlip"><div><small>已结账</small><b>${p.days} 晚</b></div><div><small>已出餐</small><b>${sold} 份</b></div><div><small>累计净收入</small><b>${money(p.income-p.cost)}</b></div></div>
      <p class="fine">周转金包含试营业结余。离开此页后点播放，居民仍会自行到店。资金不够进货时暂停营业。</p>
      <div class="row pad">
        ${!n&&canAfford?tool('lease',p.enabled?'调整经营方案':'恢复营业'):''}
        ${!n&&p.enabled?tool('suspend','暂停营业'):''}
        ${p.enabled?tool('skipShop','快进到收摊','','primary'):tool('restart','重新试营业','','danger')}
      </div>
      <h3>最近七晚</h3>
      <table><thead><tr><th>日期</th><th>地点</th><th>出餐</th><th>净收入</th></tr></thead>
      <tbody>${p.recent.map(r=>`<tr><td>第 ${r.day} 天</td><td>${title(r.site)}</td><td>${r.sold}</td><td>${money(r.income-r.cost)}</td></tr>`).join('')}</tbody></table>
      ${tool('album','试营业账簿与熟客','','link pad')}</div>`
  }
  function mainMode(s){return s.permit?'permanent':s.live?'cook':c.finish(s)?'receipt':'setup'}
  function render(scroll=false){
    const w=ui.w,s=w.market
    const titleText=mode==='cook'?'正在出餐':mode==='receipt'?'收摊结算':mode==='setup'?'试营业':'摊主手册'
    const index=mode==='receipt'?s.nights.length:Math.min(7,s.nights.length+1)
    $('cartTitle').textContent=`晚风小摊 · ${s.permit?'常驻经营':titleText}`
    $('cartWallet').textContent=`${s.permit?clock(w.t):'第 '+index+' / 7 晚'}　¥${s.cash}`
    const html=mode==='lease'?contractPage(s):mode==='permanent'?permanent(s):mode==='setup'?setup(w):mode==='cook'?kitchen(w):mode==='how'?how():mode==='upgrade'?gear(s):
      mode==='album'?ledger(s):receipt(s,mode==='review'?nightIndex:s.nights.length-1,mode==='review')
    paint(box,html)
    if(mode==='setup')stallArt.mapPreview($('cartMap'),w,plan.site)
    if(mode==='cook'){
      box.querySelectorAll('[data-food]').forEach(canvas=>stallArt.icon(canvas,+canvas.dataset.food))
      stallArt.windowView($('stallScene'),w,selected,performance.now()/1000)
    }
    if(scroll)box.scrollTop=0
  }
  function launch(){
    const w=ui.w,s=w.market
    ui.book.paused=true
    if(s.live&&!s.permit){
      s.live.auto=false
      c.next(w)
    }
    mode=mainMode(s)
    if(mode==='setup')setupPlan(w)
    feedback='';selected=null;recent=null
    if(!dialog.open)dialog.showModal()
    render(true)
    ui.persist()
  }
  function close(){
    if(!dialog.open)return
    if(ui.w.market.live)ui.w.market.live.auto=true
    dialog.close()
    ui.persist();ui.render()
  }
  function action(name,value){
    const w=ui.w,s=w.market,v=+value,old=mode
    feedback=''
    if(name==='exit'){close();return}
    if(name==='album'){mode='album'}
    else if(name==='review'){nightIndex=v;mode='review'}
    else if(name==='how'){recent=mode;mode='how'}
    else if(name==='back'){mode=mode==='how'&&recent?recent:mainMode(s)}
    else if(name==='upgrade')mode='upgrade'
    else if(name==='lease')mode='lease'
    else if(name==='contract'){
      const config=Object.fromEntries(['site','price','stock','gifts'].map(k=>[k,+$('lease-'+k).value]))
      if(!c.contract(w,config)){
        $('leaseError').textContent='请检查周转金是否充足，暖心餐不能超过备料份数。'
        return
      }
      mode='permanent'
    }else if(name==='suspend')c.suspend(w)
    else if(name==='skipShop'){
      const d=s.live?.day??c.nightDay(w)
      if(!confirm('推进全城到第 '+d+' 天 20:35，期间的事件将自行处理。'))return
      g.advance(w,g.at(d,20,35)-w.t)
    }
    else if(name==='buy'){
      if(c.buy(w,value)){
        const item=c.equipment.find(i=>i.id===value)
        feedback='装上了'+item.name+'。'
        const max=s.kept+Math.floor((s.cash-c.station(plan.site).fee)/c.unit)
        if(max<1)setupPlan(w)
        else{plan.stock=Math.min(plan.stock,max);plan.gifts=Math.min(plan.gifts,plan.stock)}
        ui.sound.bell(660)
      }
    }else if(name==='next'){
      setupPlan(w);mode='setup'
    }else if(name==='restart'){
      if(!confirm('开始新一轮七晚？重置小摊资金、客源、设备与账簿。已经发生的城市事件、居民收支和最高成绩会保留。'))return
      c.newSeason(w);setupPlan(w);mode='setup'
    }else if(mode==='setup'){
      if(name==='site')plan.site=v
      if(name==='price')plan.price=v
      if(name==='promise'){
        plan.promise=v
        if(v===2&&!plan.gifts)plan.gifts=1
      }
      if(name==='gifts')plan.gifts=v
      if(name==='stock'){
        plan.stock=Math.max(1,s.kept,Math.min(16,plan.stock+v))
        plan.gifts=Math.min(plan.stock,plan.gifts)
      }
      if(name==='begin'){
        if(!c.begin(w,plan))return
        selected=null
        c.next(w)
        mode=s.live?'cook':'receipt'
        ui.sound.bell(523)
      }
    }else if(mode==='cook'){
      if(name==='customer')selected=v
      if(name==='recall'&&!c.recall(w,selected))return
      if(name==='refer'){
        if(!c.refer(w,selected))return
        selected=null
      }
      if(name==='part'&&!c.prepare(w,v))feedback='先选米饭或汤面，再放配菜。'
      if(name==='serve'){
        const result=c.serve(w,selected)
        if(!result)return
        ui.sound.bell(result==='served'?790:195)
        selected=null
      }
      if(name==='auto'){
        if(!confirm('剩下的订单交给搭档？时间到 20:35，自动出餐没有小费，也不计手作。'))return
        c.auto(w)
      }
      if(!s.live)mode='receipt'
    }
    ui.persist()
    render(mode!==old)
  }
  dialog.addEventListener('cancel',e=>{e.preventDefault();close()})
  dialog.addEventListener('keydown',e=>{
    if(e.repeat||mode!=='cook'||e.altKey||e.ctrlKey||e.metaKey)return
    if(/^[1-5]$/.test(e.key)){e.preventDefault();action('part',String(+e.key-1))}
    if(e.key==='Enter'&&ui.w.market.live?.prepared.length===2){
      e.preventDefault();action('serve')
    }
  })
  function tick(t){
    if(mode!=='cook'||!dialog.open||t-lastTime<90||!ui.w.market.live)return
    lastTime=t
    stallArt.windowView($('stallScene'),ui.w,selected,t/1000)
  }
  ui.stall={launch,action,close,tick}
})(Bay)
