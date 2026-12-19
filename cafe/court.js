(function(g){
  'use strict'
  const {ui,people,places,day,at,stamp,clock}=g
  const {$,button,ico,face,cash,open,options}=ui
  const legalName='河湾用工公约'
  const name=n=>people[n.worker].name
  const shop=n=>places[n.employer].name
  const list=[['contract','01','工资约定'],['punch','02','考勤原件'],['bank','03','到账流水'],['peer','04','同事陈述']]
  function drawHall(canvas,file) {
    const b=g.brush(canvas.getContext('2d'))
    const {box,line,ellipse,poly,glow}=b
    box(0,0,384,80,'#704337')
    for(let i=0;i<38;i++){
      box(i*10,0,1,80,'#4c2d30');box(i*10+1,0,1,80,'#8e5536')
    }
    for(const x of [25,91,293,359]){
      ellipse(x,23,18,18,'#482a32');box(x-18,23,37,36,'#482a32')
      ellipse(x,23,15,15,'#52819a');box(x-15,23,31,32,'#6793a1')
      box(x-15,36,31,19,'#b9c59e')
      for(let i=0;i<8;i++){
        const a=8+(i*13+x)%14
        box(x-15+i*4,55-a,4,a,i%2?'#467178':'#56858a')
        box(x-14+i*4,58-a,1,4,'#ffdc8f')
      }
      box(x-1,7,3,48,'#603337')
      box(x-15,23,31,3,'#593036');box(x-15,37,31,2,'#5a3331')
      box(x-19,55,39,3,'#d88a52')
      glow(x,25,35,'#ffcf6322')
    }
    for(const x of [129,250]){
      box(x-8,0,16,80,'#bf7850');box(x-6,0,6,70,'#e8a467')
      box(x+5,0,3,70,'#673439');box(x-11,0,22,6,'#ffa760')
      box(x-12,57,24,14,'#794331');box(x-12,58,24,3,'#f1b171')
    }
    box(142,0,96,64,'#1b4040')
    for(const x of [145,233])box(x,0,2,61,'#a97b4a')
    box(189,12,3,25,'#ffce80')
    box(172,18,37,2,'#ffce80');ellipse(190,13,3,3,'#ffce80')
    for(const x of [174,206]){
      line(x,18,x-8,31,'#ffdb88');line(x,18,x+8,31,'#ffdb88')
      ellipse(x,31,8,3,'#e6a450')
    }
    box(182,37,17,2,'#f8c66c')
    glow(190,20,39,'#ffbe5c22')
    for(const x of [58,325]){
      box(x-1,0,2,14,'#311f28')
      poly([[x-10,21],[x-3,11],[x+3,11],[x+10,21]],'#daa453')
      box(x-6,21,13,3,'#fff4bb')
      glow(x,23,24,'#ffcc6688')
    }
    box(0,69,384,11,'#452531')
    box(0,71,384,2,'#9d5735')
    box(148,48,84,30,'#452832')
    box(148,48,84,4,'#e1a35a')
    for(let x=152;x<226;x+=14){
      box(x,55,8,22,'#773d35')
      box(x,55,2,22,'#9e5839')
    }
    g.person(b,file?.worker??0,65,81,{scale:2})
    g.person(b,file?.peer??3,316,81,{scale:2,flip:true})
    for(const x of [18,267]){
      box(x,66,98,14,'#482331');box(x,64,98,4,'#e7a256')
      box(x+6,71,86,7,'#754235');box(x+18,61,20,4,'#fff1af')
    }
  }
  function evidence(n) {
    const times=`${clock(n.in)} — ${clock(n.out)}`
    return {
      contract:`${shop(n)}与${name(n)}约定当班底薪 ${cash(n.base)}，覆盖 8 小时。延时津贴单独核算，不含在底薪内。`,
      punch:`第 ${day(n.in)} 天，${times}。当天考勤以两次打卡之间的时间计。开班记录 Nº ${n.clockId}，交班记录 Nº ${n.payId}。`,
      bank:`${clock(n.out)} · 底薪到账 ${cash(n.base)}，流水 Nº ${n.payId}。${n.bonusId?'21:00 · 另收津贴 '+cash(n.bonus)+'，流水 Nº '+n.bonusId+'。':'截至当晚 21:00，没有另付津贴的记录。'}`,
      peer:n.peer===null?'交班时，没有另一位同事仍在岗。没有可采的现场陈述。':`${people[n.peer].name}说：“我那会儿还在${shop(n)}，看到${name(n)}在 ${clock(n.out)} 交班。钱打没打我不知道。”`
    }
  }
  function materials(n,closed){
    const files=evidence(n)
    return `<div class="cards exhibits">${list.map(([id,key,title])=>{
      const done=closed||n.seen.includes(id)
      const body=done?`<p>${files[id]}</p>`:button('obtain','调取'+title,id,'link')
      return `<section class="paper"><h3><small>${key}</small> ${title}${done?' ✓':''}</h3>${body}</section>`
    }).join('')}</div>`
  }
  function title(n){
    return `<div class="row spread pad"><h2>${name(n)}与${shop(n)}</h2><span class="tag">第 ${day(n.in)} 天 · 津贴核对</span></div>
      <p>${name(n)}下班时只收到约定的底薪，申请核对 <b>${cash(n.requested)}</b> 延时津贴。请查明当晚还有没有第二笔入账。</p>
      <p class="note">${legalName} · 虚构规则<br>本班次超过 8 小时的部分，每满 15 分钟另付 ${n.rate} 元。已付的津贴应扣除，不足 15 分钟不计。</p>`
  }
  function hearing(n){
    const values=Array.from({length:Math.floor(n.requested/n.rate)+1},(_,j)=>[j*n.rate,j===0?'0 元 · 已结清':j*n.rate+' 元'])
    return `${title(n)}${materials(n,false)}
      <div class="controls pad"><label>应当补付<select id="award"><option value="">请核对证据后选择</option>${options(values,-1)}</select></label>
      ${button('judge','签发裁决','','primary')}</div>
      <p id="feedback" role="status" class="red"></p>
      <div class="row spread pad"><small>${stamp(n.until)} 前有效。届时代理审理员会结算。</small>${button('delegate','交给代理审理员','','secondary')}</div>`
  }
  function verdict(n){
    const minutes=n.out-n.in-480
    return `${button('court',ico('back')+'全部案件','','link')}${title(n)}
      <div class="paper pad">
      <div class="row spread"><b>${stamp(n.resolved)} · ${n.by==='auto'?'代理审理员':'玩家'}签发</b>
      <span class="seal done">${n.award?'补付 '+cash(n.award):'已结清'}</span></div>
      <p>延时 ${minutes} 分钟，共 ${Math.floor(minutes/15)} 个计费单位。应付 ${cash(g.overtime(n.out-n.in,n.rate))}，此前已付 ${cash(n.bonus)}，差额 ${cash(n.award)}。</p>
      <small>${n.award?'雇主已将款项转入居民钱包。':'无需重复支付。'} 裁决记录 Nº ${n.receipt}</small></div>
      ${materials(n,true)}
      ${button('resident','查看'+name(n)+'的档案 '+ico('next'),n.worker,'link pad')}`
  }
  function court(which=-1,stay=false){
    const {w}=ui,b=w.bench,slot=which>=0?b.closed[which]:b.live
    const scroll=$('content').scrollTop
    let html='<canvas id="hearingRoom" width="384" height="80" aria-label="河湾巡回法庭"></canvas>'
    if(which>=0)html+=verdict(slot)
    else if(b.live)html+=hearing(b.live)
    else{
      const d=b.pending||b.split!==null&&w.t%1440<1260?day(w.t):b.next
      html+=`<h2 class="pad">${b.pending?'等待当晚分账':'目前没有待审案件'}</h2>
        <p>从第 ${b.start} 天起，每隔三天轮到一家单位试行底薪、津贴分开发放。若有员工延时工作，系统会在 21:00 送交一份核对申请。</p>
        <p class="fine">按打卡时间核算，结合实际到账决定是否补付。城市按原速度行进，无人接手时代理审理员会在期限到时结案。</p>
        <div class="row spread pad"><small>会同时推进全城时间。</small>
          ${button('docket','到第 '+d+' 天 21:00 '+ico('next'),d,'primary')}</div>`
    }
    if(which<0){
      html+=`<hr><div class="row spread"><b>已结案 · 最近八件</b>${button('finance','设置未来津贴标准','','link')}</div>
        ${b.closed.map((n,i)=>button('verdict',face(n.worker,true)+`<span><b>${name(n)} · ${shop(n)}</b>
        <small>第 ${day(n.in)} 天 · ${n.by==='auto'?'代理审理':'本人审理'}</small></span>
        <span class="end">${n.award?'补付 '+cash(n.award):'已结清'}</span>`,i,'listing')).join('')||'<p class="fine">还没有裁决。</p>'}`
    }
    open('巡回法庭',html,true)
    drawHall($('hearingRoom'),slot)
    if(stay)$('content').scrollTop=scroll
  }
  ui.court=court
})(Bay)
