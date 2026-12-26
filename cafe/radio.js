// On-air studio, switchboard and a step-by-step playback of the stored handoffs.
(function(g){
  'use strict'
  const {ui,airwaves:a,people,places,stamp,slotNames}=g
  const {$,open,button,face,ico,paint}=ui
  const action=(key,text,value='',style='secondary',disabled=false)=>button('wave-'+key,text,value,style,disabled?'disabled':'')
  const name=i=>people[i].name
  const title=r=>`第 ${r.id} 期 · ${a.subject(r)}`
  const stars=r=>'★'.repeat(r.result.stars)+'☆'.repeat(3-r.result.stars)
  let panel='home',selected=0,cut=0,viewIndex=0,notice='',marked=5
  const live=()=>ui.w.air.current
  const slot=()=>panel==='issue'?ui.w.air.past[viewIndex]:live()
  function welcome(){
    const b=ui.w.air,opp=a.opening(ui.w),vote=a.opening(ui.w,true),c=a.latestCase(ui.w)
    const file=c?`${name(c.owner)}的${g.inquiry.belongings[c.owner][0]}`:'寄存处的传闻'
    return `<div class="studioStart">
      <section><canvas id="studioArt" width="408" height="204" aria-label="河湾电台录音室"></canvas>
        <div class="broadcastIntro"><small>河湾区　/　街坊热线</small>
        <h2>一句话，能改变多少人的决定？</h2>
        <p>一通电话，48 个城内小时。找到头一个说起这件事的人，再用三点联络额度，让核实过的消息赶在闲话前面。</p></div>
      </section>
      <section class="airControls"><div class="row spread"><b>选一条热线</b><small>累计 ${b.stars} ★</small></div>
        <div class="hotline"><h3>晨光晚餐涨到 32 元了？</h3>
        <p>有人听到价格就改去便利店。先追查谁把旧价签上的数字当成了晚餐价。</p>
        ${action('start','接听 · '+(opp?stamp(opp.time):'暂无消息源'),0,'primary wide',!opp)}</div>
        <div class="hotline"><h3>表决前夕 · 每人另交 8 元？</h3>
        <p>谁会因为担心交钱而改票？赶在提案日 19:30 前核实消息。开票后只能追踪后续影响。</p>
        ${action('start',vote?(vote.time>ui.w.t?'快进至':'接听 · ')+stamp(vote.time):'本次投票前暂无热线',-1,'secondary wide',!vote)}</div>
        <div class="hotline"><h3>${file}</h3><p>${c?'寄存柜已经打开，但街坊还在转述当时那句话。带上底联去追踪。':'先在调查局找回一件失物，就可以追踪这起案件的转述。'}</p>
        ${c?action('start','追踪第 '+c.serial+' 号卷宗',c.serial,'secondary wide'):button('bureau','去调查局接案','','secondary wide')}</div>
        <div class="row spread">${action('help','玩法说明','','link')+action('past','往期节目 · '+b.past.length,'','link',!b.past.length)}</div>
      </section>
    </div>`
  }
  function explain(){
    return `<section class="broadcastIntro"><h2>怎样跑完一期节目</h2>
      <ol class="guideList">
       <li><b>追查来路。</b> 从来电人开始问。根据上一位说的职业和住处认出下一位街坊。每通追问用 15 分钟，找错人也会花时间。</li>
       <li><b>分配三点额度。</b> 核实原始记录后，可以打给一人（1 点，10 分钟），或在一处公共地点贴出 6 小时的公告（2 点，20 分钟）。如果对方在拨号期间已收到核实消息，不再扣点。</li>
       <li><b>听见不等于相信。</b> 谨慎的居民对不熟的人有所保留。街坊在早晨、工作间隙和晚饭时段与同地的人交谈。熟人优先，走在路上、睡着的人不会参与，当轮听来的话要等下一轮才能转述。</li>
       <li><b>核实靠凭据。</b> 路过公告的人、接到电话的人、查到源头的当事人、听过传闻又进店看到菜单的人可以传递核实信息。每人每天只向一位听过传闻的街坊出示凭据。仅听过口头更正的人没有原件，不会继续转交。</li>
       <li><b>别错过正事。</b> 选择时不走时。快进会让整座城市继续生活，期间的晚饭、开庭与约定都可能发生。点任一头像追踪消息来路，拖动时间条回看，不会改写城市。</li>
       <li><b>换个做法。</b> 直播时可以把当前城市复制到空分支，时间和联络额度也会保留。去另一条线采取不同措施。两边都收播后，点头像可以对比同一个人两次分别听到了什么。</li>
       <li><b>三颗星。</b> 追到源头一颗，让当事人收到核实一颗。追到源头且追踪期结束时没人只听说过传言，再得一颗。过了 48 小时停止传播，保留最近五期节目。</li>
      </ol>${action('back','返回','','primary')}</section>`
  }
  function history(){
    return `<section class="broadcastIntro"><h2>往期节目</h2><p class="fine">录音室保留最近五期的传播路径和两种结果。</p>
      ${ui.w.air.past.map((r,i)=>action('issue',`<span><b>${title(r)}</b><small>${stamp(r.at)} 开播</small></span>
        <span class="end">${stars(r)} ›</span>`,i,'listing')).join('')}
      ${action('back','返回','','secondary pad')}</section>`
  }
  const xy=i=>[58+(i%5)*126+(Math.floor(i/5)%2)*12,47+Math.floor(i/5)*94]
  function arc(e,edge){
    const [x,y]=xy(e.from),[u,v]=xy(e.to)
    const d=Math.hypot(x-u,y-v),vx=(u-x)/d,vy=(v-y)/d
    const bend=(d>200?42:16)*(e.verified?1:-1)
    const cx=(x+u)/2-vy*bend,cy=(y+v)/2+vx*bend
    const scale=29/Math.hypot(cx-u,cy-v)
    const endX=u+(cx-u)*scale,endY=v+(cy-v)*scale
    const col=e.verified?'proof':'story'
    return `<path d="M${x},${y} Q${cx},${cy} ${endX},${endY}" class="${col}${edge?' hot':''}" marker-end="url(#tip-${col})"/>`
  }
  function pointText(e){
    if(e.via===0)return e.place===null?'最初的案外转述':'在'+places[e.place].name+'第一次说起这件事'
    if(e.via===1)return `在${places[e.place].name}从${name(e.from)}那里听到${e.verified?'核实结果':'转述'}`
    if(e.via===3)return '在'+places[e.place].name+'看了公告'
    return ['','','接听了电台的电话','','在晨光看了菜单','与电台核对了原始记录'][e.via]
  }
  const voteName=v=>['反对','弃权','赞成'][v+1]
  function compareListener(r){
    if(!r.result||cut!==r.log.length)return ''
    const others=a.parallels(ui.book,r).filter(x=>x.other.result)
    if(!others.length&&r.type==='parcel')return ''
    const control=r.motion?'不介入 · '+voteName(r.baseline.poll.votes[selected])+'　'+r.baseline.poll.reasons[selected]:
      r.type==='price'?'不介入时会因涨价传闻改道 '+r.baseline.detours[selected]+' 次。':''
    return '<div class="listenerCompare"><b>收播时的'+name(selected)+'</b>'+
      [{index:ui.book.active,other:r},...others].map(({index,other:o})=>{
        const e=o.checked[selected]||o.heard[selected]
        const text=e?(e.verified?'已核实':'只听过传言')+' · '+stamp(e.t):'没听说'
        const count=o.avoided.filter(x=>x.i===selected).length
        const ballot=o.motion?' · 投票'+voteName(o.result.poll.votes[selected])+'　'+o.result.poll.reasons[selected]:''
        return `<div>${slotNames[index]}　${text}${count?' · 改道 '+count+' 次':''}${ballot}</div>`
      }).join('')+control+'</div>'
  }
  function view(r){
    const rows=r.log.slice(0,cut)
    const open=!!r.result||r.verifiedAt!==null
    const first=rows.filter(e=>!e.verified),sourced=rows.filter(e=>e.verified)
    const old=id=>first.find(e=>e.to===id)
    const confirmed=id=>sourced.find(e=>e.to===id)
    const see=e=>open||r.traced.includes(e.to)
    const edges=rows.filter(e=>e.from!==null&&see(e)).map(e=>arc(e,e.to===selected||e.from===selected||e===rows.at(-1))).join('')
    const chosen=people[selected]
    const tiles=people.map(p=>{
      const [x,y]=xy(p.i)
      const verified=confirmed(p.i),unconfirmed=old(p.i)
      const state=verified?'known':unconfirmed?'heard':'none'
      const label=verified?'已核实':unconfirmed?'听过传闻':'尚未听说'
      const icon=verified?'✓':unconfirmed?'?':''
      return button('wave-select',face(p.i,true)+`<span>${p.name}</span>${icon?`<em>${icon}</em>`:''}`,p.i,
        'signal '+state+(p.i===r.target?' target':''),`aria-label="${p.name} · ${label}" aria-pressed="${p.i===selected}" style="left:${100*x/632}%;top:${100*y/375}%"`)
    }).join('')
    const selectedEvents=rows.filter(e=>e.to===selected)
    const middle=selectedEvents.map(e=>`<div><time>${stamp(e.t)}</time>　${see(e)?pointText(e):'来路尚未核实'}</div>`).join('')
    const paths=selectedEvents.filter(see).filter(e=>e.from!==null).map(e=>{
      let path=[e.to],next=e
      while(next&&next.from!==null&&path.length<21){
        path.unshift(next.from)
        next=e.verified?confirmed(next.from):old(next.from)
        if(next&&!see(next))break
      }
      return `<div class="routeLine"><b>${e.verified?'核实':'口信'}</b>　${path.map(name).join(' → ')}</div>`
    }).join('')
    const label=cut===r.log.length?(r.result?'收播':'现在'):stamp(rows.at(-1).t)
    return `<div class="waveHead"><span>${first.length} 人听过</span><span>${sourced.length} 人核实</span><span>${first.filter(e=>!confirmed(e.to)).length} 人待澄清</span></div>
      <div class="signalMap">
       <svg viewBox="0 0 632 375" preserveAspectRatio="none" aria-hidden="true"><defs>
       <marker id="tip-proof" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><polygon points="0,0 6,3 0,6" fill="#43d7be"/></marker>
       <marker id="tip-story" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><polygon points="0,0 6,3 0,6" fill="#ffae63"/></marker>
       </defs>${edges}</svg>${tiles}
      </div>
      <div class="waveLegend"><span>？听过传闻</span><span>✓ 收到核实</span><span>虚线圈 · 当事人</span></div>
      <div class="recording"><b>${label}</b>
        <input type="range" id="airScrub" aria-label="回放每一次传递" min="1" max="${r.log.length}" value="${cut}">
        ${action('latest','最新','','link')}</div>
      <div class="listener"><div class="row spread"><b>${chosen.name} · ${chosen.job}</b><small>${chosen.trait} · 住在${places[chosen.home].name}</small></div>
       ${middle||'<small>在这个时刻，还没有收到本期消息。</small>'}${paths}${compareListener(r)}
      </div>`
  }
  function trace(r){
    const i=a.currentSpeaker(r),start=!r.traced.length
    const speaker=people[i],room=places[speaker.home].name
    const asked=r.traced.map(name).join(' ← ')
    const opts=a.choices(r)
    return `<h3>第一步 · 追问消息来源</h3>
      <div class="callCard"><div class="row">${face(start?r.caller:r.traced.at(-1),true)}
      <div><b>${start?name(r.caller)+'来电':name(r.traced.at(-1))+'的回话'}</b><small>${start?'热线记录':asked}</small></div></div>
      <p>${start?a.claim(r):`“是个住在${room}的${speaker.job}告诉我的。你去问问吧。”`}</p></div>
      <p class="fine">${start?'接听来电，问清来路。':'对照职业和住处，判断接下来应该问谁。'}每次用 15 分钟。</p>
      <div class="airChoices">${opts.map(id=>action('ask',face(id,true)+`<span><b>${name(id)}</b><small>${people[id].job} · ${places[people[id].home].name}</small></span><em>${start?'接听':'追问'} ›</em>`,id,'airOption',ui.w.t+15>=r.end)).join('')}</div>
      <p class="fine">查清来路后，才能使用电话和公告。追查期间，口信仍会传播。</p>`
  }
  function forecast(){
    const r=live(),visits=a.forecast(ui.w)
    const routes=a.venues.map(k=>{
      const list=visits[k]
      const focus=list.filter(x=>r.heard[x.i]&&!r.checked[x.i])
      const names=list.map(({i,t})=>name(i)+' '+g.clock(t)).join('、')
      return action('venue',`<b>${places[k].name}　${list.length} 人</b>
        <span>${focus.length?'已有传闻待澄清 · '+focus.map(x=>name(x.i)).join('、'):'暂未发现待澄清的访客'}</span>
        <small>${names||'没有访客'}</small>`,k,'airVenue')
    })
    return `<section class="broadcastIntro"><h2>选址 · 公告期间谁会来？</h2>
      <p>${stamp(ui.w.t+20)} 起，按不再干预的情况试算到 ${stamp(Math.min(ui.w.t+380,r.end))}。时间是首次到场的时刻。贴出公告后，实际去向可能会变。</p>
      <p class="fine">点一个地点带回直播间，确认张贴才会走时和扣点。</p>
      <div class="airVenues">${routes.join('')}</div>${action('venue','返回直播间',marked,'link')}</section>`
  }
  function send(r){
    const w=ui.w
    const activePoster=r.posters[0]
    const count=site=>w.p.filter(p=>p.at===site&&!p.trip&&p.action!=='睡觉').length
    const verified=r.checked[selected]
    return `<div class="row spread"><h3>分配联络额度</h3><b class="tokens">${r.contacts} / 3 点</b></div>
      <div class="callCard"><small>查到来路 · ${r.traced.map(name).reverse().join(' → ')}</small><b>${a.truth(r)}</b></div>
      <p class="fine">当事人　${name(r.target)} · ${r.checked[r.target]?'已经收到核实':'还没收到核实'}</p>
      <section class="dispatchBox">
        <b>① 给一位居民打电话</b><p>点头像选择收件人。本人直接收到核实，也可以当面告诉街坊。</p>
        ${action('call',verified?name(selected)+'已收到核实':'打给'+name(selected)+' · 1 点 / 10 分钟',selected,'primary wide',!!verified||r.contacts<1||w.t+10>=r.end)}
      </section>
      <section class="dispatchBox"><b>② 在一处贴出公告</b>
      ${activePoster?`<p>${places[activePoster.k].name} · ${stamp(activePoster.t)} 至 ${stamp(activePoster.until)}，${r.checked.filter(e=>e?.via===3).length} 人看过。</p>`:
        `<p>公告保留六小时，最晚到收播。${action('forecast','试算各处人流 ›','','link',r.contacts<2||w.t+20>=r.end)}</p>
         <select id="posterSite" aria-label="选择公告地点">${ui.options(a.venues.map(k=>[k,places[k].name+' · 现在 '+count(k)+' 人']),marked)}</select>
         ${action('post','贴公告 · 2 点 / 20 分钟','','secondary wide',r.contacts<2||w.t+20>=r.end)}`}
      </section>`
  }
  function result(r){
    const others=a.parallels(ui.book,r).filter(x=>x.other.result)
    const columns=[['不介入',r.baseline],...others.map(x=>[slotNames[x.index],x.other.result]),[others.length?slotNames[ui.book.active]:'实际',r.result]]
    const flag=key=>key?'已收到':'没收到'
    const row=(text,k)=>`<tr><td>${text}</td>${columns.map(([,s])=>'<td>'+(k==='target'?flag(s[k]):s[k])+'</td>').join('')}</tr>`
    const pollRow=(label,f)=>`<tr><td>${label}</td>${columns.map(([,s])=>'<td>'+f(s.poll)+'</td>').join('')}</tr>`
    const changes=r.motion?people.filter(p=>r.baseline.poll.votes[p.i]!==r.result.poll.votes[p.i]):[]
    return `<div class="row spread"><h3>收播 · 两天对照</h3><b class="radioStars">${stars(r)}</b></div>
      <div class="callCard">${aLine(r)}</div>
      <table class="impact"><thead><tr><th>两天里</th>${columns.map(([label])=>'<th>'+label+'</th>').join('')}</tr></thead><tbody>
      ${row('听过传闻','heard')}${row('收到核实','checked')}${row('仍待澄清','waiting')}
      ${row(name(r.target)+'本人','target')}
      ${r.motion?pollRow('赞成 / 反对',p=>p.yes+' / '+p.no)+pollRow('议案',p=>p.passed?'通过':'未通过')+
        pollRow('市政支出',p=>p.spent+' 元')+pollRow({fair:'次晚夜读人数',relief:'领补助人数',late:'次晚套餐销量'}[r.motion.kind],p=>p.impact):''}
      ${r.type==='price'?row('改道去买饭团','avoided')+row('晨光晚餐销量','meals')+row('收播日班时','hours'):''}
      </tbody></table>
      ${r.motion?`<div class="voteDiff">${changes.length?'选票不同 · 点名字看经历':'两次表决的每张票都相同。'}
        ${changes.map(({i})=>action('select',name(i)+'　'+voteName(r.baseline.poll.votes[i])+' → '+voteName(r.result.poll.votes[i]),i,'link')).join('')}</div>`:''}
      <p class="fine">不介入一栏从开播时自动快进。各城包含期间的全部操作。${others.length?'点头像对比个人经历。':'核实人数包括直接收到真相的人。'}</p>
      ${r.avoided.length?`<details data-id="away${r.id}"><summary>谁改了主意？</summary>${r.avoided.map(e=>`<p>${stamp(e.t)}　${name(e.i)}</p>`).join('')}</details>`:''}
      <div class="row spread pad">${action('past','往期节目','','link')+action('back',live()?'回到直播':'下一通来电','','primary')}</div>`
  }
  function aLine(r){
    return `<small>${r.verifiedAt?'已追到':'复盘 · '}首位转述者　${name(r.root)}</small><b>${a.truth(r)}</b>
      <p>${r.result.target?'当事人拿到了核实结果。':'核实结果没有传到当事人手里。'}${r.result.waiting?'仍有 '+r.result.waiting+' 人只听过传言。':'每位听过传闻的人都已收到核实。'}</p>`
  }
  function branchBar(r){
    const book=ui.book,free=book.slots.indexOf(null)
    const links=a.parallels(book,r)
    if(!links.length&&(r.result||free<1))return ''
    return `<div class="waveBranch"><b>${slotNames[book.active]} · 平行播出</b>
      ${!r.result&&free>0?action('copy','复制此刻到'+slotNames[free],'','secondary'):''}
      ${links.map(({index,other})=>action('visit','去'+slotNames[index]+(other.result?'看结果':'继续播出'),index,'link')).join('')}
      <small>${links.length?'两边都收播后可对比结果。':'只用空位。复制后留在这里，另一座城暂停等你。'}</small></div>`
  }
  function pollBanner(w,r){
    if(!r.motion||r.result)return ''
    const m=w.civic.past.find(x=>x.vote===r.motion.vote)
    if(m)return `<div class="radioNote">表决已结束 · ${m.yes} 票赞成，${m.no} 票反对，${m.passed?'通过':'未通过'}。此后的核实不会改票。</div>`
    return `<div class="radioNote">${stamp(r.motion.vote)} 表决 · 相信传言的人会顾虑开支，手头紧的人尤其在意。${action('poll','快进到表决','','link')}</div>`
  }
  function main(r){
    const w=ui.w,remaining=r.end-w.t
    const atEnd=!!r.result
    const left=`${Math.floor(remaining/60)} 时 ${remaining%60} 分`
    return `<div class="onAir"><div class="row spread"><b>${title(r)}</b><span>${atEnd?'已归档 · '+stamp(r.end):stamp(w.t)+'　还剩 '+left}</span></div>
      <div class="row spread"><span>${a.claim(r)}</span>${action('help','玩法说明','','link')}</div></div>
      <div class="switchboard">
        <section class="waveBody" id="waveGraph">${view(r)}</section>
        <section class="airControls">
          ${pollBanner(w,r)}
          ${notice?`<div role="status" class="radioNote">${notice}</div>`:''}
          ${atEnd?result(r):r.verifiedAt===null?trace(r):send(r)}
        </section>
      </div>
      ${atEnd?'':`<div class="airSpeed"><span>推进全城时间</span>
        ${[60,360,1440].map(m=>action('jump','+'+m/60+' 时',m,'secondary',m>=remaining)).join('')}
        ${action('jump','到收播',2880,'primary')}</div>`}${branchBar(r)}`
  }
  function refresh(keep=false){
    const content=$('content'),pos=content.scrollTop
    const html=panel==='home'?welcome():panel==='help'?explain():panel==='past'?history():panel==='forecast'?forecast():main(slot())
    open('河湾电台 · 街坊热线',`<div class="radio">${html}</div>`,true)
    if($('studioArt'))g.studio($('studioArt'),ui.w.t)
    if($('posterSite'))$('posterSite').onchange=ev=>{marked=+ev.target.value}
    listen()
    if(keep)content.scrollTop=pos
  }
  function listen(){
    if(!$('airScrub'))return
    // Keep the slider element during a drag so it never loses pointer capture.
    $('airScrub').oninput=e=>{
      cut=+e.target.value
      const next=document.createElement('div')
      paint(next,view(slot()))
      const existing=$('waveGraph')
      existing.querySelector('.signalMap').replaceWith(next.querySelector('.signalMap'))
      existing.querySelector('.listener').replaceWith(next.querySelector('.listener'))
      existing.querySelector('.waveHead').replaceWith(next.querySelector('.waveHead'))
      existing.querySelector('.recording b').textContent=next.querySelector('.recording b').textContent
      existing._last=null
      $('content')._last=null
    }
  }
  function goCurrent(){
    panel=live()?'current':'home'
    if(live()){
      cut=live().log.length;selected=live().target
      marked=a.venues.includes(live().origin)?live().origin:5
    }
  }
  function begin(file){
    const w=ui.w
    const next=file>0?null:a.opening(w,file===-1)
    if(next&&next.time>w.t&&!confirm('推进全城到'+stamp(next.time)+'，接听街坊来电？期间的借款、开庭和约定将自行发展。'))return
    if(!a.launch(w,file))return
    goCurrent()
    ui.persist();ui.render();ui.sound.bell(392)
  }
  function start(file=0){
    notice=''
    goCurrent()
    if(file&&!live())begin(file)
    refresh()
  }
  function act(key,v){
    const w=ui.w,k=+v,r=slot(),old=panel
    notice=''
    switch(key){
      case 'copy':{
        const dest=a.split(ui.book)
        if(dest<0)return
        notice='已在'+slotNames[dest]+'保留了'+stamp(w.t)+'的城市。当前仍在'+slotNames[ui.book.active]+'。'
        ui.persist()
        break
      }
      case 'visit':{
        const copy=a.parallels(ui.book,r).find(o=>o.index===k)
        if(!copy)return
        ui.dispatch('activate',k)
        goCurrent()
        if(copy.other.result){
          panel='issue';viewIndex=ui.w.air.past.indexOf(copy.other)
          cut=copy.other.log.length;selected=copy.other.target
        }
        break
      }
      case 'start':begin(k);break
      case 'forecast':panel='forecast';break
      case 'venue':marked=k;panel='current';break
      case 'back':goCurrent();break
      case 'help':case 'past':panel=key;break
      case 'issue':
        panel='issue';viewIndex=k;cut=slot().log.length;selected=slot().target;break
      case 'select':selected=k;break
      case 'latest':cut=r.log.length;break
      case 'ask':
        if(!a.interview(w,k))notice='这位不是上一位提到的人。再核对一下职业和住处。'
        else if(r.verifiedAt!==null){notice='核实完成。可以发出更正或确认。';selected=r.target}
        else selected=k
        break
      case 'post':notice=a.post(w,marked)?'公告已经贴出。':'没有可用的公告额度。';break
      case 'call':
        notice=a.call(w,k)?name(k)+'收到了电台的电话。':'这通电话没有消耗额度，对方已经知情或时间不足。';break
      case 'poll':
        if(!r.motion||r.motion.vote<=w.t||!confirm('推进全城到表决时刻？选票将当场确定。'))return
        g.advance(w,r.motion.vote-w.t);break
      case 'jump':
        if(k>=1440&&!confirm('推进整座城市，期间的开庭、约定等会自行发展。确定继续？'))return
        a.jump(w,k);break
    }
    if(['ask','post','call','jump','poll'].includes(key)){
      if(!live()){panel='issue';viewIndex=0;selected=r.target;notice=''}
      cut=r.log.length
      ui.persist();ui.render()
    }
    refresh(panel===old&&['select','latest','ask','post','call'].includes(key))
  }
  ui.radio={start,act}
})(Bay)
