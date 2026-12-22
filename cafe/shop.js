(function(game){
  'use strict'
  const {ui,people,stamp,clock,day,at,C,L,A,dates,umbrellaNames,skyOptions}=game
  const {$,ico,button,cash,tabs,paint}=ui
  const choice={lend:'再次垫付',protect:'保留房租',collect:'先还旧账',ask:'询问还款时间'}
  function firstRain(w){
    const n=w.story.nights.at(-1)
    return n&&!n.done?n:null
  }
  function nextDate(w) {return dates.find(r=>r.t>w.t)}
  function rainName(i){return `<b class="${i?'blue':'red'}">${umbrellaNames[i]}</b>`}
  function slip(row,now){
    const paid=row.paid!==null
    return `<div class="receipt">
      <div class="row spread"><h3>${people[row.who].name}　¥${row.amount}</h3><span class="seal ${paid?'done':''}">${paid?'已归还':now>row.due?'已逾期':'待归还'}</span></div>
      <small>早餐欠条 Nº 0${row.id} · 陈远垫付</small><hr>
      <div class="fine">借出　${stamp(row.opened)}<br>约定　${stamp(row.due)}
      ${paid?' <br>到账　'+stamp(row.paid):''}</div></div>`
  }
  function evidence(){
    const s=ui.w.story,f=s.evidence
    if(!f)return ''
    const tests=game.compare(f)
    return `<p>第二天 09:05，林夏又来借钱。陈远手里有 <b>${cash(f.cash)}</b>，房租 <b>${cash(f.rent)}</b>，早餐要 12 元。</p>
      <div class="note pad">${s.hideNote?'这条时间线中，他在九点零五分没想起第一张欠条。':''}这次他选了「${choice[s.decision.choice]}」。${s.decision.reason}</div>
      <h3>固定钱包和时间，只改陈远记得的事</h3>
      <p class="fine">每次都用同一时刻的真实余额重新判断。这里不会更改账本、还款或城市进度。</p>
      <div class="stack pad">${tests.map(row=>`<div class="paper"><div class="row spread"><b>${row.title}</b><span class="tag">${choice[row.choice]}</span></div><p>${row.reason}</p></div>`).join('')}</div>
      ${s.neighbor?`<hr><h3>五分钟后，来的是阿敏</h3><p>${s.neighbor.reason}他对每个人分别记账。</p>`:''}`
  }
  function slips(w){
    const s=w.story,open=s.slips.filter(n=>n.paid===null).reduce((a,n)=>a+n.amount,0)
    return `<div class="row spread"><h2>陈远的账本</h2>${button('resident','跟随陈远',C,'link')}</div>
      <div class="pad">${ui.metrics([['现钱',cash(w.p[C].cash)],['待还给我',cash(open)],['明早房租',cash(game.housing.rent(w,C))]])}</div>
      ${s.evidence?button('evidence',ico('branch')+'如果他忘了呢？','','primary wide pad'):
      '<p class="fine pad">第二天 09:05，再来看看这笔账会不会改变他的选择。</p>'}
      ${s.slips.map(n=>slip(n,w.t)).join('')}
      ${!s.reminder&&w.t<at(2,9)?button('remind','提醒林夏还钱','','secondary wide'):''}
      ${s.hideNote?'<p class="note">记忆实验开启。第二天 09:05 做决定时，陈远不会想起第一张欠条。实际债务仍保留。</p>':''}
      <div class="note">旧账里还夹着一张便条。阿敏上回借的 8 元，第一天 07:20 就还了。</div>`
  }
  function conditions(n){
    const labels=[skyOptions[0],`左 · ${umbrellaNames[n.left]}`,`右 · ${umbrellaNames[1-n.left]}`,skyOptions[3]]
    return `<div class="weather pad">${tabs('drip',labels.map((s,i)=>[i,s]),n.weather)}</div>`
  }
  function rainNotes(w){
    const nights=w.story.nights
    if(!nights.length)return `<h2>伞还收在门后</h2><p class="pad">陈远在便签上写过两次停雨的愿望。两次都应验了，他想再试一次。</p>
      <p class="fine pad">第一天 20:40，来店里看看他想出了什么办法。</p>${button('nextBeat','前往第一晚','','primary wide pad')}`
    return `<h2>陈远的观雨簿</h2><p class="fine pad">他先写下预期，再看九点的雨落在哪儿。</p>${nights.slice().reverse().map(n=>`<section class="paper pad">
       <h3>第 ${n.day} 夜</h3>
       <p>只淋湿${rainName(n.target)}。左边是${rainName(n.left)}，右边是${rainName(1-n.left)}。</p>
       ${!n.done?conditions(n)+button('nextBeat','等到 21:00','','primary wide pad'):
         `<hr><b>${n.verdict}</b><p>${n.detail}</p>
         <details data-id="night${n.day}" open><summary>当晚谁看见了？</summary>
         ${[C,L,A].map(i=>`<p><b>${people[i].name}</b>　${game.recall(w,i,n.day)}</p>`).join('')}</details>
         ${button('rainTest','换一种雨试试 '+ico('next'),n.day,'link')}`}
       </section>`).join('')}`
  }
  function rainTest(d) {
    const w=ui.w,n=w.story.nights[d-1]
    if(!n?.done)return ''
    return `<p>第 ${d} 夜，左边是${rainName(n.left)}，右边是${rainName(1-n.left)}。纸条上要的是${rainName(n.target)}。</p>
      <p class="fine">同一晚，保持位置和在场人员不变，只改变落雨范围。下列推演不会写入居民记忆。</p>
      <div class="stack pad">${skyOptions.map((option,i)=>{
        const input=structuredClone(n)
        const sample=game.observe(input,i)
        const memory={story:{witnesses:n.present.map(who=>({who,day:d,wet:sample.wet.slice()}))}}
        return `<div class="paper"><div class="row spread"><b>${option}${i===n.weather?' · 实际':''}</b><span class="tag">${sample.verdict}</span></div>
          <p>陈远　${game.recall(memory,C,d)}</p><p>林夏　${game.recall(memory,L,d)}</p><p>阿敏　${game.recall(memory,A,d)}</p></div>`
      }).join('')}</div>`
  }
  function history(){
    const {story:s}=ui.w
    return `<h2>咖啡馆的三天</h2><p class="fine pad">回看只翻阅记录，不会改变城市进度。</p>
      ${s.notes.map((n,i)=>button('scene',`<span><small>${stamp(n.t)}</small><b>${n.title}</b></span><span class="end">${ico('chevron')}</span>`,i,'listing'+(ui.current===n?' selected':''))).join('')}
      ${!s.done?`<p class="fine pad">下一幕　${stamp(nextDate(ui.w).t)}</p>`:''}`
  }
  function notebook(){
    if(ui.cafeTab==='counter')return counterNotes(ui.w)
    return ui.cafeTab==='sky'?rainNotes(ui.w):ui.cafeTab==='diary'?history():slips(ui.w)
  }
  function inShop(w) {return w.p.filter(p=>!p.trip&&p.at===game.SHOP)}
  function counterNotes(w){
    const d=game.today(w),here=inShop(w),orders=d.meals
    const projection=orders>=7?'已经够排满六小时。':orders>=3?
      `够排三小时，再卖 ${7-orders} 份就能排满。`:`还要卖 ${3-orders} 份才有三小时的班。`
    return `<div class="row spread"><h2>今天的晨光</h2><small>07:00 – ${game.closing(w)}:00</small></div>
      <div class="pad">${ui.metrics([['收款',cash(d.cafe)],['晚餐',d.meals],['早餐',d.breakfast]])}</div>
      <div class="note pad">温言今天排班 ${d.shift} 小时。明天的班看今天的晚餐销量，${projection}</div>
      <h3 class="pad">在店里 · ${here.length}</h3>
      ${here.map(p=>ui.personRow(p.i)).join('')||'<p class="fine">暂时没有居民在这里。</p>'}
      <hr><h3>今日小票</h3>
      ${ui.events(w,e=>day(e.t)===day(w.t)&&e.place===game.SHOP&&(e.kind==='meal'||e.kind==='loan'&&e.change<0),null,25,true)}`
  }
  function counterView(w){
    const here=inShop(w),working=here.filter(p=>p.action==='上班')
    const lit=game.streetScene(w).lit
    const until=game.closing(w)
    const status=lit?'营业中':w.t%1440<420?'开门前':'已打烊'
    const shift=working.length?working.map(p=>people[p.i].name).join('和')+'正在值班。':'这会儿没有居民在柜台值班。'
    const eating=here.filter(p=>p.action==='吃晚餐')
    const line=eating.length?eating.slice(0,3).map(p=>people[p.i].name).join('、')+
      (eating.length>3?'等 '+eating.length+' 人':'')+'正在吃晚餐。':
      lit?`门口写着今天 ${until}:00 打烊。`:'门外还留着一盏小灯。'
    const title=lit?'柜台此刻':'门口的招牌'
    $('room').setAttribute('aria-label',`${stamp(w.t)} · 晨光咖啡${status}，${here.length} 位居民在场。`)
    $('paper').hidden=true
    document.querySelectorAll('.canopy').forEach(el=>el.hidden=true)
    const later=w.t%1440>=960&&w.t%1440<1260
    paint($('storyText'),`<div class="row spread"><h2>${title}</h2><small>${stamp(w.t)} · ${status}</small></div>
      <p>${shift}${line}</p>
      <div class="row">${w.story.done?button('finale','三日回顾','','secondary'):button('live','回到故事','','secondary')}
      ${button('dinner',later?'看十分钟后':w.t%1440>=1260?'到明天傍晚':'到今天傍晚','','primary')}</div>`)
  }
  function showShop(){
    const {w,current:n}=ui,s=w.story
    if(ui.cafeTab==='counter')return counterView(w)
    const viewing=ui.scene!==-1
    const pending=!viewing&&firstRain(w)
    const next=nextDate(w)
    const speaker=n.speaker===null?'旁白':people[n.speaker].name
    $('room').setAttribute('aria-label',`${stamp(n.t)} 晨光咖啡 · ${n.people.map(i=>people[i].name).join('、')}在场`)
    $('paper').hidden=day(n.t)>3||n.t%1440>=1200
    document.querySelectorAll('.canopy').forEach(el=>{
      el.hidden=!pending
      el.setAttribute('aria-pressed',String(pending&&pending.weather===+el.dataset.v))
    })
    const extra=[]
    if(viewing)extra.push(button('live','回到当前记录','','secondary'))
    else if(pending)extra.push(button('chooseRain',ico('rain')+skyOptions[pending.weather]+' · 改变雨势','','secondary'))
    else if(n.t%1440===1260)extra.push(button('rainTest','谁看见了雨？',day(n.t),'secondary'))
    else if(w.t<at(2,9)){
      if(s.reminder)extra.push('便签已夹进书里')
      else extra.push(button('remind','提醒林夏还钱','','secondary'))
    }else if(n.t===at(2,9,5)||n.t===at(2,9,10))extra.push(button('evidence','对照欠条记忆','','secondary'))
    if(viewing&&ui.scene<s.notes.length-1)extra.push(button('scene','下一条 '+ico('next'),ui.scene+1,'primary'))
    else if(next&&!viewing)extra.push(button('nextBeat',`到${day(next.t)===day(w.t)?clock(next.t):stamp(next.t)} ${ico('next')}`,'','primary'))
    else if(!viewing)extra.push(button('finale','三日回顾 '+ico('next'),'','primary'))
    paint($('storyText'),`<div class="row spread"><h2>${n.title}</h2><small>${viewing?'回看 · ':w.t>n.t?'手记 · ':''}${stamp(n.t)} · ${speaker}</small></div>
      <p>${n.speaker===null?n.line:'“'+n.line+'”'}</p><div class="row">${extra.join('')}</div>`)
  }
  function summary(){
    const s=ui.w.story
    const outstanding=s.slips.filter(row=>row.paid===null).reduce((sum,row)=>sum+row.amount,0)
    const correct=s.nights.filter(n=>n.verdict==='符合预期').length
    return `<div class="note">三天过去，陈远把纸条收进了账本。街上的日子还在往前走。</div>
      <h3>账本的最后一页</h3><p>对林夏，陈远选择了「${choice[s.decision.choice]}」。对阿敏，他选择了「${choice[s.neighbor.choice]}」。三天共开出 ${s.slips.length} 张欠条，${outstanding?'还有 '+outstanding+' 元待还。':'现已全部结清。'}</p>
      ${button('evidence','回看九点零五分的决定','','link')}
      <h3>三次观察，${correct} 次符合预期</h3>
      ${s.nights.map(n=>button('rainTest',`第 ${n.day} 夜　${n.verdict}<span class="end">${ico('chevron')}</span>`,n.day,'listing')).join('')}
      <p class="fine">${correct>=2?'连续的巧合值得记下来，仍不足以证明窗外有人。':'陈远还没有足够的理由排除巧合。'}</p>
      <div class="row pad">${button('branch','从起点试另一条时间线','','secondary')}${button('leave','返回街区','','primary')}</div>`
  }
  Object.assign(ui,{notebook,notebookForSlips:()=>slips(ui.w),nextDate,showShop,history,rainNotes,evidence,rainTest,conditions,summary,firstRain})
})(Bay)
