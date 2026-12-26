(function(game) {
  'use strict'
  const icons={
    radio:'M3 9h18v12H3zM3 9l15-6M14 15a3 3 0 1 0 6 0a3 3 0 1 0-6 0M6 13h5m-5 4h5',
    lens:'M17 10a7 7 0 1 1-14 0a7 7 0 1 1 14 0M15 15l6 6M7 9q0-2 3-2',
    scales:'M12 3v17M7 21h10M3 7l9-2 9 2M5 7l-4 8h8L5 7m14 0-4 8h8l-4-8M1 15q4 5 8 0m6 0q4 5 8 0',
    hall:'M2 8l10-5 10 5H2zm1 13h18M5 18h14M6 11v5m6-5v5m6-5v5',
    sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19 M17 12a5 5 0 1 1-10 0a5 5 0 1 1 10 0',
    moon:'M20 15A9 9 0 0 1 9 3a9.4 9.4 0 1 0 11 12Z',
    pause:'M7 5h3v14H7zM14 5h3v14h-3z',play:'M6 4l13 8-13 8z',skip:'M5 5l10 7-10 7zM19 5v14',
    save:'M4 3h12l5 5v13H3V3h1M7 3v6h9V3M7 21v-8h10v8',
    quiet:'M3 9h4l5-5v16l-5-5H3zM16 10l5 5m-5 0 5-5',
    sound:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q6 7 0 14',
    help:'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2m0 3v.1',
    cup:'M3 9h14v6q0 5-5 5H8q-5 0-5-5zM17 10h2a3 3 0 0 1 0 6h-2M7 6q2-1 0-4m5 4q2-1 0-4',
    chevron:'M9 5l7 7-7 7',plus:'M5 12h14M12 5v14',minus:'M5 12h14',
    focus:'M3 9V4h6m6 0h6v5m0 6v5h-6m-6 0H3v-5M15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
    tag:'M3 3h9l10 10-9 9L3 12zM8 8v.1',
    people:'M2 20v-2q0-5 7-5t7 5v2M13 7a4 4 0 1 1-8 0a4 4 0 1 1 8 0M17 4q5 3 0 6m1 4q4 0 4 6',
    chart:'M4 20V4m0 16h17M9 16v-6m5 6V5m5 11v-4',
    branch:'M5 3v11q0 5 5 5h10M5 15q0-8 8-8h7M17 4l3 3-3 3m0 6 3 3-3 3',
    back:'M20 12H4m7-7-7 7 7 7',
    history:'M3 4v6h6M3 10a9 9 0 1 1 2 8M12 7v6l4 2',
    paper:'M5 3h10l5 5v13H5zM14 3v6h6M9 12h7m-7 4h5',x:'M6 6l12 12M18 6 6 18',
    person:'M16 7a4 4 0 1 1-8 0a4 4 0 1 1 8 0M5 21v-2a7 6 0 0 1 14 0v2',
    place:'M4 21V4h11v17M2 21h20m-7-11h5v11M8 9h3M8 13h3M9 21v-4',
    news:'M5 4h16v15q0 2-2 2H5q-3 0-3-3V8h3v11M9 8h8m-8 4h8m-8 4h4',
    pin:'M19 10q0 5-7 12-7-7-7-12a7 7 0 1 1 14 0M15 10a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
    happy:'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M8 10h.2m7 0h.2M8 15q4 4 8 0',
    wallet:'M20 8V4H5a2 2 0 0 0 0 4h16v12H5q-2 0-2-2V6m18 6h-5v4h5',
    food:'M4 3v5q0 3 3 3t3-3V3M7 3v18M19 3q-5 5-5 11h5m0-11v18',
    rain:'M6 15a5 5 0 0 1 0-10h2a6 6 0 0 1 11 4q5 5 0 6M9 15l-2 5m7-5-2 5m7-5-2 5',
    check:'M4 12l5 5L20 6',next:'M4 12h16m-7-7 7 7-7 7',
    swap:'M4 7h16l-4-4M20 17H4l4 4',alarm:'M5 18h14M6 18V10a6 6 0 0 1 12 0v8M10 21h4M12 4V2',
    lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 15v2'
  }
  const $=id=>document.getElementById(id)
  const ico=k=>`<svg viewBox="0 0 24 24" stroke="currentColor" fill="${['pause','play','skip'].includes(k)?'currentColor':'none'}" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true"><path d="${icons[k]}"/></svg>`
  const button=(act,label,v='',klass='secondary',attr='')=>`<button data-do="${act}" data-v="${v}" class="${klass}" ${attr}>${label}</button>`
  const face=(i,mini=false)=>`<canvas class="avatar${mini?' mini':''}" data-face="${i}" aria-hidden="true"></canvas>`
  const cash=n=>`¥${n}`
  const options=(array,current)=>array.map(([k,label])=>`<option value="${k}"${String(k)===String(current)?' selected':''}>${label}</option>`).join('')
  const tabs=(action,pairs,selected)=>pairs.map(([key,name,icon])=>button(action,(icon?ico(icon):'')+name,key,'',`aria-pressed="${key===selected}"`)).join('')
  function paint(container,html) {
    if(container._last===html)return
    const scroll=container.scrollTop
    const focus=container.contains(document.activeElement)?document.activeElement.dataset:null
    const sections=[...container.querySelectorAll('details[open]')].map(el=>el.dataset.id)
    container.innerHTML=html;container._last=html
    container.querySelectorAll('[data-face]').forEach(c=>game.portrait(c,+c.dataset.face))
    container.querySelectorAll('details[data-id]').forEach(el=>{if(sections.includes(el.dataset.id))el.open=true})
    if(focus?.do){
      const match=[...container.querySelectorAll('[data-do]')].find(el=>el.dataset.do===focus.do&&el.dataset.v===focus.v)
      match?.focus({preventScroll:true})
    }
    container.scrollTop=scroll
  }
  let timer
  function toast(text) {
    clearTimeout(timer)
    $('toast').textContent=text;$('toast').hidden=false
    timer=setTimeout(()=>$('toast').hidden=true,3400)
  }
  function open(title,html,big=false) {
    const m=$('modal')
    $('modalTitle').textContent=title
    m.classList.toggle('big',big)
    paint($('content'),html)
    if(!m.open)m.showModal()
    $('content').scrollTop=0
  }
  function status(w,i) {
    const p=w.p[i]
    return p.trip?p.action:`${game.places[p.at].name} · ${p.action}`
  }
  function soundscape(){
    let audio,master,wind,windVolume,loop,enabled=false
    const tones=[220,329.63,440,523.25,493.88,392,329.63,293.66,196,293.66,392,440,329.63,293.66,261.63,246.94]
    let index=0
    function bell(note,duration=1.3,level=.13){
      if(!enabled||document.hidden)return
      const now=audio.currentTime
      for(const [partial,amp] of [[1,level],[2,level*.19],[3,level*.06]]){
        const osc=audio.createOscillator(),gain=audio.createGain()
        osc.frequency.value=note*partial
        gain.gain.setValueAtTime(.0001,now)
        gain.gain.exponentialRampToValueAtTime(amp,now+.032)
        gain.gain.exponentialRampToValueAtTime(.0001,now+duration)
        osc.connect(gain).connect(master);osc.start();osc.stop(now+duration+.01)
      }
    }
    function toggle(){
      if(enabled){
        enabled=false;clearInterval(loop);master.gain.setTargetAtTime(0,audio.currentTime,.035)
        return false
      }
      if(!audio){
        audio=new AudioContext()
        master=audio.createGain();master.connect(audio.destination)
        const buf=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate),data=buf.getChannelData(0)
        for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
        wind=audio.createBufferSource();wind.buffer=buf;wind.loop=true
        windVolume=audio.createGain();windVolume.gain.value=.014
        const filter=audio.createBiquadFilter();filter.frequency.value=1450
        wind.connect(filter).connect(windVolume).connect(master);wind.start()
      }
      audio.resume().catch(()=>toast('浏览器暂时不能播放环境音。'))
      enabled=true;master.gain.value=.45;bell(523.25)
      loop=setInterval(()=>{
        if(document.hidden)return
        if(index%4===0)bell(tones[index]/2,4,.1)
        if(index%4!==3)bell(tones[index],2.6,.09)
        index=(index+1)%tones.length
      },1220)
      return true
    }
    return {toggle,bell,volume:(rain)=>{if(enabled)windVolume.gain.setTargetAtTime(document.hidden?0:rain?.135:.014,audio.currentTime,.2)}}
  }
  document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=ico(el.dataset.icon))
  const loaded=game.load(()=>localStorage)
  const ui={$,ico,button,face,cash,options,tabs,paint,toast,open,status,sound:soundscape(),
    book:loaded.book,warning:loaded.warning||'',elapsed:loaded.elapsed,view:'street',tab:'person',
    place:5,detail:'diary',cafeTab:'slips',scene:-1,night:0,
    get slot(){return this.book.slots[this.book.active]},get w(){return this.slot.world},
    get current(){return this.w.story.notes.at(this.scene)},
    get indoor(){return this.view==='cafe'}}
  game.ui=ui
})(Bay)
