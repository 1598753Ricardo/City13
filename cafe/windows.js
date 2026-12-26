(function(game){
  'use strict'
  const {ui,people,places,policyFields,policyLabel,slotNames,day,clock,stamp,today,HELPER,C,L}=game
  const {$,ico,button,cash,options,paint,open,metrics}=ui
  const unit=k=>k==='close'?' 点':' 元'
  function field(id,label,values,selected){
    return `<label>${label}<select id="${id}">${options(values,selected)}</select></label>`
  }
  function choices(key){
    if(key==='rate')return game.rates.map(v=>[v,v+' 元'])
    return policyFields[key].map(v=>[v,v+unit(key)])
  }
  function roster(){
    open('居民名册 · 20 人',`<input id="search" type="search" aria-label="搜索居民" placeholder="输入姓名、职业、性格或住处">
      <div class="people pad" id="residents"></div>`,true)
    function show(){
      const query=$('search').value.trim()
      const rows=people.filter(p=>[p.name,p.trait,p.job,places[p.home].name].some(q=>q.includes(query)))
      paint($('residents'),rows.map(p=>ui.personRow(p.i,'',ui.book.who===p.i)).join('')||'<div class="empty">没有找到这位居民。</div>')
    }
    $('search').oninput=show
    show()
    if(innerWidth>680)$('search').focus()
  }
  function finance(){
    const w=ui.w,d=today(w),p=w.p[HELPER]
    const tr=w.days.slice(-7).reverse().map(x=>`<tr><td>第 ${x.day} 天</td><td>${x.meals}</td><td>${x.cafe}</td><td>${x.store}</td><td>${x.subsidy}</td><td>${x.shift}h</td></tr>`)
    open('城市账本',`
      ${metrics([['市政余额',cash(w.treasury)],['今日工资',cash(d.wages)],['今日房租',cash(d.rent)]])}
      <p class="fine">今日房东缴回 ${cash(d.levy)} · 今日提案支出 ${cash(d.civicCost)} · 今日补贴 ${cash(d.subsidy)}</p>
      ${d.visitorRent||d.groceries?`<p class="fine">房租中含住客实付 ${cash(d.visitorRent||0)}，便利店收到合租屋菜钱 ${cash(d.groceries||0)}。</p>`:''}
      ${gActive(w)}
      ${d.stallMeals?`<p class="note">晚风小摊 · 今天出餐 ${d.stallMeals} 份，收到 ${cash(d.stallSales)}（含小费）。</p>`:''}
      <hr><h3>调整${slotNames[ui.book.active]}规则</h3>
      <p class="fine">仅修改当前所在的时间线。切换前可以先在时间实验里试算。</p>
      <div class="controls pad">${Object.keys(policyFields).map(key=>field('p-'+key,policyLabel[key],choices(key),w.policy[key])).join('')}
      ${field('p-rate','每刻延时津贴',choices('rate'),w.bench.rate)}
      ${button('apply','应用规则','','primary')}</div>
      <p class="fine">房租每天 06:00 收取，不够时欠款顺延。晚餐套餐原价 ${game.life.mealPrice(w)} 元，由有限的市政余额逐笔补贴，余额不足时按原价出售。便利店饭团 8 元。</p>
      <p class="fine">用工公约自第 ${w.bench.start} 天起施行。每刻为 15 分钟，津贴只计超过 8 小时的部分，变更从下一个适用工作日生效。</p>
      <h3>从一份晚饭到一份工作</h3>
      <div class="paper pad"><p>${ui.whoLink(HELPER)} 今晚${p.shift?'有 '+d.shift+' 小时的班，工资 '+cash(p.pay):'没有排班'}。${d.day===1?'第一天先排满六小时。':'昨天咖啡馆卖出 '+w.days.at(-2).meals+' 份晚餐。'}</p>
      <p>咖啡馆看前一天的销量排班。满 7 份排 6 小时，3 至 6 份排 3 小时，少于 3 份停班。每小时 7 元。</p></div>
      <h3>近七天流水</h3>
      <table><thead><tr><th>日期</th><th>套餐</th><th>咖啡馆</th><th>便利店</th><th>补贴</th><th>晚班</th></tr></thead>
      <tbody>${tr.join('')}</tbody></table>
      <p class="fine">套餐按份，收款与补贴按元。咖啡馆含早餐及补贴，晚班由前一天决定。经营收入未扣成本。工资来自雇主，房租付给房东，不进入市政余额。</p>
      <h3>近期变化</h3>${ui.events(w,e=>['meal','shift','miss','policy','loan'].includes(e.kind),null,8,true)}`,true)
  }
  function slots(){
    const b=ui.book
    return `<div class="stack pad">${b.slots.map((slot,i)=>`<div class="row spread paper"><div><b>${slotNames[i]}</b>
      <small>${slot?stamp(slot.world.t):'尚未创建'}</small>${slot?`<div class="fine">${slot.origin}</div>`:''}</div>
      ${b.active===i?'<span class="tag">正在这里</span>':slot?button('activate','切换',i,'secondary'):''}</div>`).join('')}</div>`
  }
  function saves(){
    const {book:b}=ui
    open('本地存档',`<p class="fine">${ui.warning||'自动保存在当前浏览器。换设备或移动文件前，请先导出备份。'}</p>
      ${slots()}
      <div class="controls pad">${field('away','城市在你离开时',[[0,'停止时间'],[1,'慢速 · 现实一小时过 15 分钟'],[4,'与现实同步']],b.away)}</div>
      <p class="fine">手动暂停优先。只补算当前时间线，最多七个城内日。网页关闭后不占用后台进程。其余时间线停在上次离开的时刻。</p>
      <hr>
      <div class="row">${button('export','导出备份')+button('import','导入备份')+button('reset','重开城市','','danger inline')}</div>
      <input hidden type="file" accept=".json,application/json" id="importFile">
      <div id="saveHint" role="status" class="fine pad"></div>`)
    $('away').onchange=()=>{b.away=+$('away').value;ui.persist();$('saveHint').textContent='已选择离开模式。'}
    $('importFile').onchange=()=>ui.importFile($('importFile').files[0])
  }
  function guide(){
    open('从河湾区开始',`<div class="stack">
      <div class="note">第一天 08:15，陈远替林夏付了早餐钱。明早她还会来。你想提醒她还钱，还是先看看她会怎么做？</div>
      <div><h3>跟住一个人</h3><p>点地图上的小人或打开居民名册。点他的所在位置可跟随行走，点建筑能看到谁在那里。拖动画面，滚轮缩放。</p></div>
      <div><h3>走进晨光咖啡</h3><p>进店先暂停，点欠条或看三夜的雨。按「到下一幕」时，整座城会一起前进。关店后陈远也会回到门口做实验。你可以保持沉默。</p></div>
      <div><h3>改一条规则</h3><p>在城市账本里调整房租、套餐补贴与打烊时间。营业额变化会影响温言的晚班。想保留当前结果，可以到时间实验建立分支。</p></div>
      <div><h3>时间与按键</h3><p>点顶部时钟或按 T 查看日历，能赶到开庭、议事和开票时刻。正常速度约每两秒过五分钟。空格暂停或继续，H 前进一小时，C 进出咖啡馆，Esc 关闭窗口。打开对话框期间暂停计时，关闭后恢复。</p></div>
      <div><h3>听市民表决</h3><p>第四天起，点议事厅查看谁递了提案。19:30 居民自己投票，点头像听他们解释。打开时间实验能比较不同政策带来的长期影响。</p></div>
      <div><h3>核对延时津贴</h3><p>第五天起，法庭定期受理分账核对申请。调取考勤和两笔流水，再按事发当天的公约签发裁决。</p></div>
      <div><h3>读河湾周报</h3><p>每七天街坊选一次代表。点周报，试算两种打烊时间，挑一位改票的人看他这周在意什么。当选人优先提交一次提案，居民再表决。</p></div>
      <div><h3>经营晚风小摊</h3><p>按 M 或点地图上的小摊，七晚内试着攒够车钱、积累回头客、完成手作和街坊的约定。出餐会改变居民预算和咖啡馆客流。</p></div>
      <div><h3>住进河湾</h3><p>按 L 在旁观和住客视角间切换。到居民身边听他们的心愿。每个心愿可以订制或找伙伴合作，交付时可以分别推演两个结局。点顶部时钟查看会面和还款期限。</p></div>
      <div><h3>和街坊合租</h3><p>领房卡后按 R，和一位熟人合住三晚。布置家具、做家务、安排晚饭，或在室友失去晚班时帮忙补一部分房租。每次清晨六点一起结账。</p></div>
      <div><h3>调查局</h3><p>按 J 接下失物委托，现场取证、询问街坊，在推理桌上排除组合。查清经手人和柜号，另行核实转述，有机会得到三星。</p></div>
      <div><h3>接听街坊热线</h3><p>按 F 打开河湾电台，追溯涨价传闻或调查局结案后的转述。用三点联络额度打电话或贴公告，观察 48 小时里的传播路线。</p></div>
      <small>20 位居民 · 本地规则模拟 · 河湾区 0.10</small>
      <div class="row">${button('enter','去看第一张欠条','','primary')+button('roster','选一位居民')}</div>
      </div>`)
  }
  function diff(a,b,id) {
    const entries=w=>w.journal.filter(e=>e.ids.includes(id))
    const one=entries(a),two=entries(b)
    // Global event numbers can differ when another resident buys a different meal.
    const same=(x,y)=>x.t===y.t&&x.text===y.text&&x.why===y.why
    const k=one.findIndex((x,i)=>!two[i]||!same(x,two[i]))
    const at=k<0?one.length:k
    const p=a.world.p[id],q=b.world.p[id]
    if(k<0&&one.length===two.length&&p.cash===q.cash&&p.mood===q.mood&&p.rentDue===q.rentDue)return ''
    const describe=e=>e?`${stamp(e.t)}　${e.text}${e.why}`:'该时段没有对应记录。'
    return `<details data-id="diff${id}" ${id===ui.book.who?'open':''}><summary>${people[id].name}　${cash(p.cash)} → ${cash(q.cash)}　心情 ${p.mood} → ${q.mood}</summary>
      <p>原条件 · ${describe(one[at])}</p><p>新条件 · ${describe(two[at])}</p></details>`
  }
  function simulate(){
    const k=$('rule').value,to=+$('value').value,days=+$('length').value
    const start=$('from').value==='mark'?ui.slot.mark:ui.w
    const labels={...policyLabel,memory:'第一张欠条',rate:'延时津贴'}
    if(k==='memory'&&start.t>=game.at(2,9,5)){
      ui.proposal=null
      paint($('report'),'<p class="note">这笔决定已经发生。请选择第二天 09:05 之前的标记。</p>')
      return
    }
    const base=game.experiment(start,1440*days),alt=game.experiment(start,1440*days,k,to)
    const a=base.world,b=alt.world
    const diffRows=people.map(({i})=>diff(base,alt,i)).filter(Boolean)
    const condition=w=>k==='memory'?(w.story.hideNote?'没想起':'记得'):k==='rate'?w.bench.rate+' 元':w.policy[k]+unit(k)
    const sum=(x,key)=>x.days.filter(d=>d.day>=day(start.t)).reduce((n,d)=>n+(d[key]||0),0)-(today(start)[key]||0)
    const row=(label,x,y)=>`<tr><td>${label}</td><td>${x}</td><td>${y}</td></tr>`
    const values=[
      row('条件',condition(a),condition(b)),
      row('套餐份数',sum(a,'meals'),sum(b,'meals')),
      row('咖啡馆收款',cash(sum(a,'cafe')),cash(sum(b,'cafe'))),
      row('小摊收款',cash(sum(a,'stallSales')),cash(sum(b,'stallSales'))),
      row('市政补贴',cash(sum(a,'subsidy')),cash(sum(b,'subsidy'))),
      row('工资与津贴',cash(sum(a,'wages')),cash(sum(b,'wages'))),
      row('议事拨款',cash(sum(a,'civicCost')),cash(sum(b,'civicCost'))),
      row('剩余金库',cash(a.treasury),cash(b.treasury)),
      row('最新表决',ballot(a),ballot(b)),
      row('温言最后一天排班',today(a).shift+' 小时',today(b).shift+' 小时'),
      row('温言余额',cash(a.p[HELPER].cash),cash(b.p[HELPER].cash)),
      row('全城欠租',cash(a.p.reduce((s,p)=>s+p.rentDue,0)),cash(b.p.reduce((s,p)=>s+p.rentDue,0)))
    ]
    const origin=`${slotNames[ui.book.active]} · ${stamp(start.t)} · ${labels[k]} ${condition(b)}`
    ui.proposal={origin,start:alt.initial,end:b}
    const targets=[1,2].filter(i=>i!==ui.book.active).map(i=>[i,slotNames[i]+(ui.book.slots[i]?'（已有进度）':'（空）')])
    paint($('report'),`<hr><h3>${diffRows.length} 人的生活记录有变化</h3>
      <p class="fine">${stamp(start.t)} 到 ${stamp(a.t)}。两边保持相同的随机序列和初始状态。</p>
      ${k==='memory'?'<p class="note">只影响第二天 09:05 陈远能否想起第一张欠条。钱包、真实债务和其余记忆保持不变。</p>':''}
      ${ui.comparison(a,b,start.t)}
      <details data-id="economy" ${ui.voteCompare?'':'open'}><summary>账本对照 · ${labels[k]}</summary>
      <table><thead><tr><th>项目</th><th>原条件</th><th>新条件</th></tr></thead><tbody>${values.join('')}</tbody></table></details>
      <div class="controls pad">${field('target','写入时间线',targets,targets.find(([i])=>!ui.book.slots[i])?.[0]??targets[0][0])}
        ${field('moment','从哪里接手',[['start','改动的时刻'],['end','推演结束时']],'start')}
        ${button('adopt','进入分支','','primary')}</div>
      <p class="fine">原城不会被改写。分支保留改动时刻的标记，可单独回退。</p>
      <h3>第一处可见差异</h3>
      <p class="fine">比较整个推演时段的个人手记、期末余额、欠租和心情。</p>
      ${diffRows.join('')||'<div class="empty">这次两边生活记录一致。试试提前打烊。</div>'}`)
    if($('compareVoter'))$('compareVoter').onchange=e=>{
      const {x,y}=ui.voteCompare
      paint($('ballotPair'),ui.side(x,y,+e.target.value))
    }
  }
  function branch(){
    ui.proposal=null
    const {slot,book}=ui
    open('时间实验',`<p class="fine">同一座城，两种走法。试算不会推进当前城市。</p>
      <div class="controls pad">
        ${field('from','出发点',[['mark','标记 · '+stamp(slot.mark.t)],['now','此刻 · '+stamp(ui.w.t)]],'mark')}
        ${field('length','推演时长',[[1,'24 小时'],[3,'3 天'],[7,'7 天']],1)}
      </div>
      <div class="controls pad">
        ${field('rule','只改变一项',Object.entries({...policyLabel,memory:'第一张欠条的记忆',rate:'延时津贴'}),'close')}
        ${field('value','新条件',choices('close'),16)}
        ${button('simulate','对照推演','','primary')}
      </div>
      <div id="report" aria-live="polite"></div>
      <hr><div class="row spread"><h3>${slotNames[book.active]}的标记</h3>
      <div class="row">${button('mark','标记此刻')+button('rewind','回到标记','','danger')}</div></div>
      <p class="fine">每条时间线只有一个标记。重设标记或回退前会询问你。</p>
      ${slots()}`,true)
    for(const key of ['rule','length','value','from'])$(key).onchange=()=>{
      if(key==='rule'){
        const memory=$('rule').value==='memory'
        $('value').innerHTML=options(memory?[[1,'没想起'],[0,'记得']]:choices($('rule').value),-1)
        if(memory&&$('length').value==='1')$('length').value='3'
        if($('rule').value==='rate')$('length').value='7'
      }
      ui.proposal=null;paint($('report'),'')
    }
  }
  function gActive(w){
    return game.active(w,'late')?'<div class="note">晚班延时提案正在执行，咖啡馆暂时至少开到 21:00。</div>':''
  }
  function ballot(w){
    const m=w.civic.past.at(0)
    if(!m)return '尚未表决'
    return game.issues[m.kind].title+' · '+(m.passed?'通过':'未通过')
  }
  Object.assign(ui,{roster,finance,saves,guide,branch,simulate})
})(Bay)
