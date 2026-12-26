(function(game){
  'use strict'
  const {ui,people,places,storageKey,slotNames,day,clock,stamp,SHOP,HELPER,C}=game
  const {$,ico,button,paint,toast,open}=ui
  const modal=$('modal'),cart=$('cartGame')
  game.stallArt.tinyCart(game.brush($('cartIcon').getContext('2d')),22,30)
  const compact=()=>matchMedia('(max-width:760px), (max-aspect-ratio:1/1) and (max-width:1024px)').matches
  let tick=0,last=performance.now(),hiddenAt=0
  function returnNotice(minutes){
    if(minutes>=15){
      $('date').classList.add('returned')
      toast('欢迎回来。点上方时钟，查看离开时发生的事。')
    }
  }
  function persist(){
    if(ui.warning)return
    ui.book.savedAt=Date.now()
    try{
      localStorage.setItem(storageKey,JSON.stringify(ui.book))
      $('saved').textContent='已保存'
    }catch{
      ui.warning='浏览器无法存档，请在存档页导出备份。'
      alertSave()
    }
  }
  function alertSave(){
    $('warning').hidden=!ui.warning
    $('warning').textContent=ui.warning
    $('saved').textContent=ui.warning?'未保存':'已保存'
  }
  function render(reset=false){
    const {book:b,w}=ui
    document.body.classList.toggle('living',!!b.playing)
    $('street').hidden=ui.indoor
    $('inside').hidden=!ui.indoor
    $('lineName').textContent=b.active?slotNames[b.active]:'河湾区'
    $('day').textContent=`第 ${day(w.t)} 天`
    $('now').textContent=clock(w.t)
    const icon=w.shower>w.t?'rain':game.sky(w.t).dark?'moon':'sun'
    if($('date').dataset.sky!==icon){
      $('date').dataset.sky=icon
      $('date').querySelector('svg').outerHTML=ico(icon)
    }
    $('pause').innerHTML=ico(b.paused?'play':'pause')
    $('pause').setAttribute('aria-label',b.paused?'继续':'暂停')
    document.querySelectorAll('[data-do="speed"]').forEach(el=>{
      el.setAttribute('aria-pressed',String(+el.dataset.v===b.speed&&!b.paused))
    })
    $('chapter').textContent=w.story.done?' · '+(game.streetScene(w).lit?'营业中':'已关店'):` · 第 ${day(w.t)} 天`
    $('headline').textContent=w.story.done?'今晚卖出 '+game.today(w).meals+' 份套餐':w.story.notes.at(-1).title
    $('market').querySelector('small').textContent=w.market.permit?'常驻经营':w.market.live?'回摊接单':game.cart.finish(w.market)?'查看成绩':
      w.market.nights.length?'第 '+(w.market.nights.length+1)+' 晚 · ¥'+w.market.cash:'七晚试营业'
    $('press').title=w.week.count?'河湾周报 · 第 '+w.week.count+' 期':'河湾周报 · 第 '+day(w.week.next)+' 天开票'
    $('council').classList.toggle('pending',!!w.civic.session)
    $('council').title=w.civic.session?'正在审议 · '+game.issues[w.civic.session.kind].title:'下次议事 · '+stamp(w.civic.next)
    $('court').classList.toggle('pending',!!w.bench.live)
    $('caseButton').classList.toggle('pending',!!w.cases.current||!!game.inquiry.pending(w))
    $('airButton').classList.toggle('live',!!w.air.current)
    $('airButton').title=w.air.current?'正在追踪 · '+game.airwaves.subject(w.air.current):'河湾电台（F）'
    $('caseButton').title=w.cases.current?'在查 · '+game.inquiry.belongings[w.cases.current.owner][0]:'河湾调查局（J）'
    $('court').title=w.bench.live?'等待审理 · '+people[w.bench.live.worker].name:'巡回法庭'
    if(ui.indoor)ui.showShop()
    ui.renderPanel(reset)
    ui.map.draw()
    ui.sound.volume(w.shower>w.t||ui.indoor&&ui.cafeTab!=='counter'&&ui.current?.t%1440===1260&&w.story.nights[day(ui.current.t)-1]?.weather)
    alertSave()
  }
  function hold(){
    tick=0;ui.fraction=0;ui.book.paused=true
  }
  function close(){
    if(modal.open)modal.close()
    last=performance.now()
  }
  function changeView(cafe){
    ui.book.playing=false
    ui.view=cafe?'cafe':'street'
    ui.scene=-1
    $('inside').hidden=!cafe
    $('street').hidden=cafe
    if(!cafe)ui.map.resize()
    if(compact())window.scrollTo({top:0})
  }
  function select(i){
    if(ui.indoor)changeView(false)
    ui.book.who=i;ui.tab='person';ui.detail='diary'
    ui.map.stop()
  }
  function goScene(i=-1){
    hold()
    if(!ui.indoor)changeView(true)
    ui.scene=i
    const n=ui.current
    ui.cafeTab=n.t%1440>=1200?'sky':'slips'
    ui.sound.bell(659)
    if(compact())window.scrollTo({top:0})
  }
  function advance(minutes,manual=false){
    const n=ui.w.story.notes.length,edition=ui.w.week.count,pending=ui.w.cases.current
    const before=ui.w.civic.session,previous=ui.w.civic.past.at(0),lawsuit=ui.w.bench.live
    if(manual)hold()
    game.advance(ui.w,minutes)
    ui.scene=-1
    if(ui.w.story.notes.length>n){
      ui.sound.bell(523)
      if(ui.indoor&&ui.cafeTab!=='counter')ui.cafeTab=ui.current.t%1440>=1200?'sky':'slips'
    }
    if(!modal.open&&ui.w.civic.session!==before&&ui.w.civic.session)toast('议事厅收到新提案 · '+game.issues[ui.w.civic.session.kind].title)
    if(!modal.open&&previous!==ui.w.civic.past.at(0))toast('居民已完成投票，去议事厅查看结果。')
    if(!modal.open&&!lawsuit&&ui.w.bench.live)toast('巡回法庭收到新申请，明晚六点前可接手。')
    if(!modal.open&&edition!==ui.w.week.count)toast('河湾周报出刊了 · '+game.election.name(ui.w.week.archive[0].winner)+'当选代表。')
    if(!modal.open&&pending&&!ui.w.cases.current)toast('寄存委托已到期，调查局旧案里可以回看经过。')
  }
  function restore(){
    hold();changeView(false)
    ui.tab='person';ui.detail='diary';ui.map.overview()
    alertSave();ui.proposal=null
  }
  function exportFile(){
    const body=new Blob([JSON.stringify(ui.book)],{type:'application/json'})
    const link=document.createElement('a')
    link.href=URL.createObjectURL(body)
    link.download='City13-河湾区-'+Date.now()+'.json'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),3000)
    $('saveHint').textContent='备份包含三条时间线及其标记。请妥善保存。'
  }
  async function importFile(file){
    if(!file)return
    try{
      if(file.size>4000000)throw Error('excess')
      const next=game.decode(await file.text())
      if(!modal.open||!$('saveHint')||!confirm('导入备份会替换全部时间线和标记。确定导入吗？'))return
      ui.book=next;ui.warning='';close();restore();persist();render(true);toast('已载入备份，时间已暂停。')
    }catch{
      if($('saveHint'))$('saveHint').textContent='备份文件不完整、过大或版本不符。现有进度未更改。'
    }finally{if($('importFile'))$('importFile').value=''}
  }
  function dispatch(action,value=''){
    const b=ui.book,w=ui.w,n=+value
    if(action==='radio'){
      hold();persist();render();ui.radio.start(n);return
    }
    if(action.startsWith('wave-')){ui.radio.act(action.slice(5),value);return}
    if(action==='bureau'){
      hold();persist();render();ui.bureau.start();return
    }
    if(action.startsWith('case-')){ui.bureau.act(action.slice(5),value);return}
    if(action.startsWith('flat-')){
      if(!b.playing)dispatch('life-start')
      if(w.life)ui.flat.act(action.slice(5),value)
      return
    }
    if(action.startsWith('life-')){
      if(action==='life-start'){
        hold();close()
        if(ui.indoor)changeView(false)
        render()
      }
      ui.walk.act(action.slice(5),value);return
    }
    if(b.playing){
      if(action==='site'){ui.walk.mapChoice(n);return}
      if(action==='resident'){ui.walk.person(n);return}
      if(action==='hour'){ui.walk.act('wait',60);return}
      if(action==='pause'||action==='speed')return
      if(action==='guide'){ui.walk.act('guide');return}
      if(['market','enter','agenda','press','branch','council','court','roster','finance'].includes(action))ui.walk.act('leave')
    }
    if(action==='market'){
      close();hold();ui.stall.launch();return
    }
    if(action.startsWith('cart-')){ui.stall.action(action.slice(5),value);return}
    let reset=true,save=true
    switch(action){
      case 'dismiss':close();return
      case 'roster':ui.roster();return
      case 'talk':ui.talk(n);return
      case 'ask':ui.ask(value);return
      case 'polish':ui.polish();return
      case 'finance':ui.finance();return
      case 'agenda':
        $('date').classList.remove('returned')
        game.agenda();return
      case 'dayAhead':
      case 'attend':{
        const entries=game.calendar(w)
        const row=entries.find(r=>r.key===value)
        if(action==='attend'&&!row)return
        const target=row?Math.max(w.t,row.t):w.t+1440
        if(target>w.t){
          const skipped=entries.filter(r=>r.end<=target&&r.key!=='press')
          const warning=skipped.length?'将错过'+skipped.map(r=>r.title).join('、')+'，由居民自行处理。':''
          if(!confirm('推进全城到'+stamp(target)+'并暂停？'+warning))return
          advance(target-w.t,true)
          changeView(false)
          persist();render(true)
        }
        if(!row){game.agenda();return}
        if(row.action==='enter'){close();goScene();persist();render(true);return}
        dispatch(row.action);return
      }
      case 'press':ui.press();return
      case 'pollDay':{
        if(!confirm('推进整座城市到'+stamp(w.week.next)+'？期间居民自行生活、投票，逾期案件由代理审理员结算。'))return
        advance(w.week.next-w.t,true)
        changeView(false);persist();render(true);ui.press();return
      }
      case 'compareWeek':
        ui.branch()
        $('length').value='7'
        $('value').value=ui.slot.mark.policy.close===16?'20':'16'
        ui.simulate()
        return
      case 'council':ui.council();return
      case 'court':ui.court();return
      case 'verdict':ui.court(n);return
      case 'obtain':
        if(game.submit(w,value)){persist();ui.court(-1,true)}
        return
      case 'judge':{
        const chosen=$('award').value
        const error=game.judge(w,chosen===''?null:+chosen)
        if(error){$('feedback').textContent=error;return}
        persist();render();ui.court(0);ui.sound.bell(392)
        return
      }
      case 'delegate':{
        if(!w.bench.live||!confirm('将全城时间推进至审理期限，由代理审理员核对并结案吗？'))return
        advance(w.bench.live.until-w.t,true)
        persist();render();ui.court(0);return
      }
      case 'docket':{
        const t=game.at(n,21)
        if(t<=w.t||t-w.t>7*1440||!confirm('前进到'+stamp(t)+'？沿途的咖啡馆、表决和其他事项会自行发展。'))return
        advance(t-w.t,true)
        changeView(false);persist();render(true);ui.court();return
      }
      case 'past':ui.council(n);return
      case 'seat':ui.seat(n);return
      case 'proposal':
        if(game.selectPlan(w,n)){persist();ui.council(-1,undefined,true);render()}
        return
      case 'hearing':{
        const next=game.nextHearing(w)
        if(!w.story.done&&!confirm('前进到'+stamp(next.t)+'？咖啡馆会自行走完三天，没选择的夜晚不降雨。手记可以回看。'))return
        const vote=!!w.civic.session
        advance(next.t-w.t,true)
        changeView(false)
        persist();render(true);ui.council(vote?0:-1)
        return
      }
      case 'guide':ui.guide();return
      case 'saves':ui.saves();return
      case 'history':open('回看晨光咖啡',ui.history());return
      case 'branch':ui.branch();return
      case 'simulate':ui.simulate();return
      case 'evidence':open('同一时刻，三种记忆',ui.evidence());return
      case 'rainTest':open('目击者的回忆',ui.rainTest(n));return
      case 'finale':open('咖啡馆的三天',ui.summary());return
      case 'export':exportFile();return
      case 'import':$('importFile').click();return
      case 'zoom':ui.map.zoom(n);return
      case 'home':ui.map.overview();return
      case 'labels':ui.map.labels();return
      case 'sound':{
        try{
          const on=ui.sound.toggle()
          $('sound').innerHTML=ico(on?'sound':'quiet')
          $('sound').setAttribute('aria-pressed',String(on))
          toast(on?'已开启环境音':'已静音')
        }catch{toast('此浏览器无法播放声音。')}
        return
      }
      case 'pause':b.paused=!b.paused;ui.scene=-1;reset=false;break
      case 'speed':b.speed=n;b.paused=false;ui.scene=-1;reset=false;break
      case 'hour':advance(60,true);toast('已前进一小时，时间暂停。');break
      case 'tab':
        if(ui.indoor)ui.cafeTab=value
        else{ui.tab=value;if(value==='location')ui.place=null}
        save=false;break
      case 'detail':ui.detail=value;save=false;break
      case 'resident':select(n);break
      case 'focus':ui.map.focus(n);if(compact())window.scrollTo({top:0});return
      case 'site':
        ui.tab='location';ui.place=n;ui.map.stop()
        save=false;break
      case 'allPlaces':ui.place=null;save=false;break
      case 'enter':
        goScene()
        if(w.story.done)ui.cafeTab='counter'
        break
      case 'dinner':{
        const m=w.t%1440
        const delta=m>=960&&m<1260?10:(m>=1260?1440:0)+1020-m
        if(delta>60&&!confirm('整座城市将一起走到'+stamp(w.t+delta)+'，期间未处理的事情会自动发展。确定继续？'))return
        advance(delta,true)
        ui.cafeTab='counter'
        break
      }
      case 'scene':goScene(n);break
      case 'readEvent':{
        const i=w.story.notes.findIndex(e=>e.ref===n)
        goScene(i)
        break
      }
      case 'live':goScene();break
      case 'leave':changeView(false);select(C);break
      case 'slips':
        open('早餐欠条',ui.notebookForSlips())
        return
      case 'remind':{
        if(game.remind(w))toast('一张便签夹进了林夏的书里。')
        break
      }
      case 'chooseRain':{
        const night=ui.firstRain(w)
        if(night)open('给这个夜晚一场雨',`<p>${ui.current.line}</p>${ui.conditions(night)}
          <p class="fine pad">选择后回到店内，九点才会落雨。九点前可以更改。</p>`)
        return
      }
      case 'drip':
        if(game.setRain(w,n)){ui.cafeTab='sky';toast('21:00 · '+game.skyOptions[n])}
        reset=false
        break
      case 'nextBeat':{
        const next=ui.nextDate(w)
        if(!next)return
        advance(next.t-w.t,true)
        goScene()
        break
      }
      case 'apply':{
        let changed=false
        for(const key of Object.keys(game.policyFields)){
          if(game.changePolicy(w,key,+$('p-'+key).value))changed=true
        }
        if(game.setRate(w,+$('p-rate').value))changed=true
        toast(changed?'新规则已记入城市动态。':'规则没有变化。')
        break
      }
      case 'mark':
        if(!confirm('用'+stamp(w.t)+'替换当前时间线的旧标记吗？'))return
        ui.slot.mark=structuredClone(w);toast('已标记 '+stamp(w.t));break
      case 'rewind':
        if(!confirm('回到'+stamp(ui.slot.mark.t)+'？当前时间线在此之后的进度会被覆盖，其他时间线保留。'))return
        game.rewind(ui.slot)
        restore();toast('已回到标记。');break
      case 'activate':
        if(!b.slots[n])return
        b.active=n;restore();toast('当前时间线 · '+slotNames[n]);break
      case 'adopt':{
        const dest=+$('target').value,proposal=ui.proposal
        if(!proposal||![1,2].includes(dest)||dest===b.active)return
        if(b.slots[dest]&&!confirm('覆盖'+slotNames[dest]+'的全部进度与标记？此操作无法撤销。'))return
        b.slots[dest]={origin:proposal.origin,mark:structuredClone(proposal.start),world:proposal[$('moment').value]}
        b.active=dest;restore();toast('已进入'+slotNames[dest]+'，原时间线已保留。');break
      }
      case 'reset':
        if(!confirm('重新开始将清空本版本的全部时间线和标记。确认清空并新建吗？'))return
        ui.book=game.newBook();ui.warning='';restore();toast('新城市已就绪。');break
      default:return
    }
    close()
    if(save)persist()
    render(reset)
    if(compact()&&['site','allPlaces','resident'].includes(action)){
      $('tabs').scrollIntoView({block:'center'})
    }
  }
  function frame(t){
    const delta=Math.max(0,Math.min(350,t-last))
    last=t
    if(!document.hidden&&cart.open)ui.stall.tick(t)
    else if(!document.hidden&&!modal.open){
      if(!ui.book.paused){
        tick+=delta*ui.book.speed
        const steps=Math.floor(tick/2000)
        if(steps){
          tick%=2000
          advance(steps*5)
          if(Date.now()-ui.book.savedAt>=1500)persist()
          render()
        }
        ui.fraction=tick/2000
      }
      ui.map.tick(t)
    }
    requestAnimationFrame(frame)
  }
  function visibility(){
    if(document.hidden){
      hiddenAt=Date.now()
      persist()
    }else if(hiddenAt){
      if(!ui.warning&&!modal.open&&!ui.book.paused){
        const advanceBy=game.resume(ui.book,Date.now())
        returnNotice(advanceBy)
      }
      hiddenAt=0;last=performance.now()
      persist();render()
    }
    ui.sound.volume(false)
  }
  Object.assign(ui,{dispatch,persist,render,importFile})
  document.addEventListener('click',e=>{
    const el=e.target.closest('button[data-do]')
    if(el&&!el.disabled)dispatch(el.dataset.do,el.dataset.v,el)
  })
  modal.addEventListener('click',e=>{
    if(e.target===modal){
      const box=modal.getBoundingClientRect()
      if(e.clientX<box.left||e.clientY<box.top||e.clientX>box.right||e.clientY>box.bottom)close()
    }
  })
  document.addEventListener('keydown',e=>{
    if(modal.open||cart.open||e.altKey||e.ctrlKey||e.metaKey||e.repeat||e.target.closest('input,select,textarea'))return
    if(e.code==='KeyL'){
      e.preventDefault()
      dispatch(ui.book.playing?'life-leave':'life-start')
      return
    }
    if(e.code==='KeyR'){e.preventDefault();dispatch('flat-open');return}
    if(ui.book.playing){
      const m=ui.w.life.place
      const step={KeyW:-4,KeyA:-1,KeyS:4,KeyD:1,ArrowLeft:-1,ArrowRight:1,ArrowUp:-4,ArrowDown:4}[e.code]
      if(step){
        e.preventDefault()
        if(m+step>=0&&m+step<16&&!(step===1&&m%4===3||step===-1&&m%4===0))ui.walk.act('go',m+step)
        return
      }
      if(e.key==='Escape'){dispatch('life-leave');return}
    }
    if(e.code==='Space'&&!e.target.closest('button,summary')){e.preventDefault();dispatch('pause')}
    if(e.code==='KeyH')dispatch('hour')
    if(e.code==='KeyT')dispatch('agenda')
    if(e.code==='KeyC')dispatch(ui.indoor?'leave':'enter')
    if(e.code==='KeyM')dispatch('market')
    if(e.code==='KeyJ')dispatch('bureau')
    if(e.code==='KeyF')dispatch('radio')
    if(e.key==='Escape'&&ui.indoor)dispatch('leave')
  })
  document.addEventListener('visibilitychange',visibility)
  window.addEventListener('pagehide',()=>{if(!hiddenAt)persist()})
  window.addEventListener('storage',e=>{
    if(e.key===storageKey||e.key===null){
      hold()
      ui.warning='其他窗口更改了存档。已暂停并停止写入，请刷新以使用最新进度。'
      alertSave();render()
    }
  })
  ui.map.init();render(true);persist()
  if(ui.w.market.live&&!ui.w.market.live.auto)dispatch('market')
  returnNotice(ui.elapsed)
  requestAnimationFrame(frame)
})(Bay)
