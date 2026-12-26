(function(g){
  'use strict'
  const {ui,people,places,inquiry:d,stamp,clock}=g
  const {$,ico,face,button,open}=ui
  const action=(key,label,v='',style='secondary',extra='')=>button('case-'+key,label,v,style,extra)
  const names=i=>people[i].name
  const resident=(c,j)=>names(c.group[j])
  const seal=(c,j)=>d.stickers[c.seals[j]]+'印'
  const sticker=(c,j)=>`<canvas width="32" height="32" aria-hidden="true" data-seal="${c.seals[j]}"></canvas>`
  const caseName=c=>names(c.owner)+'的'+d.belongings[c.owner][0]
  const serial=c=>String(c.serial).padStart(3,'0')
  const rumor=c=>`“我听说带${seal(c,c.target)}的袋子是${resident(c,c.claim)}经手的。”`
  const range=n=>Array.from({length:n},(_,i)=>i)
  const stars=c=>'★'.repeat(c.stars)+'☆'.repeat(3-c.stars)
  const validTime=(c,i)=>ui.w.t+d.timeCost(c,i)<c.deadline
  let page='hall',size=3,folder=0,cross=false,verdict=0,info='',lastCard=-1,personal=false,disputed=false
  function illustration(c,spots=false){
    return `<div class="counterScene">
        <canvas class="caseArt" aria-label="${places[c.place].name}的寄存处，共有 ${c.n} 个柜子" width="440" height="216"></canvas>
        ${spots?g.caseArt.spots.slice(0,c.n).map(([x,y],i)=>{
          const has=!!(c.found&(1<<i))
          const label=has?ico('check'):ico('lens')
          return action('inspect',label+'<span>'+d.objects[i][0]+'</span>',i,'searchPin'+(has?' verified':''),
            `style="left:${x/4.4}%;top:${y/2.16}%" aria-label="${has?'回看':'检查'}${d.objects[i][0]}"`)
        }).join(''):''}
      </div>`
  }
  function rank(b){
    return b.stars>=24?'首席调查员':b.stars>=12?'河湾侦探':b.stars>=5?'街区探员':'见习调查员'
  }
  function banner(b){
    return `<div class="caseStrip"><span>${rank(b)}　<b>★ ${b.stars}</b></span>
      <span>寻回 ${b.solved} 件 · 三星 ${b.perfect} 次</span></div>`
  }
  function home(b){
    const prospect=d.available(ui.w,size)
    const future=prospect&&prospect.t>ui.w.t
    const next=prospect?prospect.places:[]
    const live=b.current
    const display=live||{place:next[0]?.id??4,started:prospect?.t??ui.w.t,n:size,found:0}
    const launch=live?`<section class="paper"><h3>调查中　${caseName(live)}</h3>
      <p>还剩 ${live.deadline-ui.w.t} 分钟，已收集 ${d.count(live.found)} 条线索。</p>
      ${action('continue','继续调查 '+ico('next'),'','primary wide')}</section>`:
      `<div class="caseDifficulty">
        ${action('size','三人案',3,'',`aria-pressed="${size===3&&!disputed}"`)}
        ${action('size','四人案',4,'',`aria-pressed="${size===4}"`)}
        ${action('size','错记案','fault','',`aria-pressed="${disputed}"`)}</div>
       <p class="fine">${disputed?'物证准确，三人中恰好有一个人记错了。找回袋子，还要指出哪条证词不成立。':size===3?'三枚印章、三个寄存柜。比对签字与柜号，找出对应的一组。':'四个寄存柜，加入大小、相邻等线索。要分清“编号小于”和“相差一格”。'}</p>
       <h3>${future?'下一次交接 · '+stamp(prospect.t):'选择接案地点'}</h3>
       ${next.map(row=>action('take',`<span><b>${places[row.id].name}</b><small>${row.people.length} 位居民在场</small></span><span>${future?'快进接案':'接案'} ${ico('next')}</span>`,row.id,'caseStart')).join('')||'<p>附近还没有足够多的人。让城市再走一会儿。</p>'}`
    return `<div class="caseGrid"><div class="caseMain caseHome">
      <div class="eyebrow">河湾区　/　失物档案</div>
      <h2>寄存柜里的秘密</h2>
      <p>一阵风把雨水吹进了寄存处。登记簿上的字晕开了，只剩几张零散的单据。哪位街坊经手了失物，袋子又进了几号柜？</p>
      ${illustration(display)}
      <div class="row spread">${action('rules',ico('help')+' 第一次调查','','link')}
        ${action('archive',ico('history')+' 旧案 · '+b.archive.length,'','link')}</div></div>
      <div class="caseSide">${banner(b)}${launch}
        <p class="fine">思考不走时。查物证用 10 分钟，询问用 15 分钟。调查推进整座城市的时钟。</p>
      </div></div>`
  }
  function target(c){
    return `<div class="caseTarget">${face(c.owner,true)}
      <div><b>${caseName(c)}</b><small>${places[c.place].name} · ${stamp(c.started)}</small></div>
      <strong>${sticker(c,c.target)}${seal(c,c.target)}</strong>
      <div class="caseClock ${c.deadline-ui.w.t<=25?'urgent':''}"><b>余 ${c.deadline-ui.w.t} 分</b><small>${clock(c.deadline)} 截止</small></div></div>`
  }
  function recent(c){
    const k=lastCard>=0?lastCard:c.notes.at(-1)?.i
    if(k===undefined)return `<div class="caseToast">失主留言　“${d.belongings[c.owner][1]}请帮我找带${seal(c,c.target)}的那一袋。”</div>`
    if(k===2*c.n)return `<div class="caseToast">${names(c.source)}当时在${places[c.heardAt].name}，没有亲眼看到交接。转述不能当作证据。</div>`
    return `<div class="caseToast"><b>${d.sourceName(c,k)}</b>　${d.clue(c,k)}</div>`
  }
  function scene(c){
    return `${illustration(c,true)}
      <p>点击放大镜，检查一处用 10 分钟。带勾的位置可以免费回看。</p>
      <div class="inspectorNames">${c.group.map((i,j)=>action('witness',face(i,true)+names(i),j,'nameCard')).join('')}</div>`
  }
  function question(c){
    return `<div class="witnessGrid">${c.group.map((id,j)=>{
      const k=j+c.n,seen=c.found&(1<<k)
      return `<section class="witness"><div class="row">${face(id,true)}<div><b>${names(id)}</b><small>${people[id].job} · 交接时在场</small></div></div>
        <p>${seen?'“'+d.clue(c,k)+'”':'还没询问这位经手人。'}</p>
        ${action('inspect',seen?'回看笔录':'询问 · 15 分钟',k,seen?'link':'secondary',!seen&&!validTime(c,k)?'disabled':'')}</section>`
    }).join('')}</div>${rumorPanel(c)}`
  }
  function rumorPanel(c){
    return `<div class="tipoff">
      <div class="row spread"><b>${names(c.source)}的转述</b>
      ${c.heard?'<span class="tag">并非目击</span>':action('inspect','核对来源 · 10 分钟',2*c.n,'link',validTime(c,2*c.n)?'':'disabled')}</div>
      <p>${rumor(c)}</p>
      <small>${c.heard?`交接时对方在${places[c.heardAt].name}。这句话是否属实，仍要靠你查证。`:'这条传闻可能出错，不能用来排除人选。'}</small></div>`
  }
  function desk(c){
    const count=d.count(d.options(c))
    const picked=c.pick===null?'还未选择':`${resident(c,Math.floor(c.pick/c.n))} · ${c.pick%c.n+1} 号柜`
    const choiceSet=['暂不评价','传言属实','转述有误']
    return `<div class="caseBoard">
      <div class="row spread"><b>找出${seal(c,c.target)}的经手人和柜号</b>
        <div class="compactTabs">${action('ink','选答案',0,'',`aria-pressed="${!cross}"`)+action('ink','画叉排除',1,'',`aria-pressed="${cross}"`)}</div>
      </div>
      <table class="logic"><thead><tr><th>${sticker(c,c.target)}</th>${range(c.n).map(j=>`<th>${j+1} 号柜</th>`).join('')}</tr></thead>
      <tbody>${c.group.map((id,i)=>`<tr><th><span>${face(id,true)}${names(id)}</span></th>
        ${range(c.n).map(j=>{
          const cell=d.code(i,j,c.n),chosen=c.pick===cell,excluded=!!(c.marks&(1<<cell))
          return `<td>${action('cell',chosen?'✓':excluded?'×':'·',cell,'square '+(chosen?'answer':excluded?'strike':''),
            `aria-label="${names(id)} · ${j+1} 号柜${excluded?' · 已划去':''}" aria-pressed="${chosen}"`)}</td>`
        }).join('')}</tr>`).join('')}</tbody></table>
      <div class="row spread"><small>${cross?'点格子划掉或恢复。手写叉号不会改变物证。':'点击姓名与柜号的交叉格作为答案。'}</small>
        ${action('hint',ico('help')+' 辅助排除','','link',c.found?'':'disabled')}</div>
      ${c.fault!=null?`<div class="reportLine"><b>谁记错了？</b>　<small>三份证词都要勾选，场外转述另算。</small>
        <div class="verdict">${c.group.map((id,i)=>action('flag',names(id),i,'',`aria-pressed="${c.flag===i}"`)).join('')}</div></div>`:''}
      <div class="reportLine"><b>${names(c.source)}的说法</b>　${rumor(c)}
         ${c.heard?`<div class="verdict">${choiceSet.map((s,i)=>action('verdict',s,i,'',`aria-pressed="${verdict===i}"`)).join('')}</div>`:
          action('inspect','核对来源 · 10 分钟',c.n*2,'link',validTime(c,2*c.n)?'':'disabled')}</div>
      <label class="handDeliver"><input type="checkbox" id="byHand" ${personal?'checked':''}>亲自送还失物（可选）</label>
      <small>不勾选由邮局直接送回。亲送需用住客身份取件，次日 20:00 截止。</small>
      <div class="row spread caseSend"><div><b>${picked}</b><small>${d.sufficient(c)?'现有举证足以定案':count===1?'还要核对三份证词':'证据仍允许 '+count+' 种组合'}</small></div>
        ${action('send','确认取件 '+ico('next'),'','primary',c.pick===null?'disabled':'')}</div>
    </div>`
  }
  function evidence(c){
    const rows=c.notes.filter(row=>row.i<c.n*2).slice().reverse()
    return `<div class="caseSide">
      <div class="row spread"><h3>随案证据 · ${d.count(c.pinned)}/${d.count(c.found)}</h3>${action('rules',ico('help')+' 规则','','link')}</div>
      <p class="fine">每人只经手一个袋子，每袋一枚不同的印章，分别进了不同柜子。印章有</p>
      <div class="seals">${c.seals.map((id,j)=>`<span class="${c.target===j?'wanted':''}">${sticker(c,j)}${d.stickers[id]}</span>`).join('')}</div>
      <div class="caseFacts">${rows.map(({i,t})=>{
        const pinned=!!(c.pinned&(1<<i))
        return action('pin',`<span class="paperCheck">${pinned?'✓':'＋'}</span><span><small>${clock(t)} · ${d.sourceName(c,i)}</small><b>${d.clue(c,i)}</b></span>`,i,
          'proofCard',`aria-pressed="${pinned}"`)
      }).join('')||'<div class="unfiled">先查值班本或询问经手人。新证据自动勾选，点证据可以暂时不采用。</div>'}</div>
      <div class="row spread"><span class="fine">尚余 <b>${d.count(d.options(c))}</b> 种组合</span>
       ${d.count(c.found)!==d.count(c.pinned)?action('all','全部采用','','link'):action('page','去推理桌','desk','link')}</div>
      <div class="row spread">${action('archive','旧案','','link')+action('return','交还值班员','','link')}</div>
    </div>`
  }
  function active(c){
    const tabs=[['scene','搜现场'],['people','问街坊'],['desk','推理桌']]
    return `${target(c)}
    <div class="caseGrid"><div class="caseMain">
      <div class="caseTabs">${tabs.map(([k,s],i)=>action('page',s,k,'',`aria-pressed="${page===k}"`)).join('')}</div>
      ${c.fault!=null?'<p class="dispute">错记案 · 物证可靠，三位经手人中有一人记错。请找出这份笔录。</p>':''}
      <div aria-live="polite">${info?`<div class="caseToast alert">${info}</div>`:page==='desk'?'':recent(c)}</div>
      ${page==='desk'?desk(c):page==='people'?question(c):scene(c)}
      </div>${evidence(c)}</div>`
  }
  function archive(b){
    return `<div class="casePage"><div class="row spread"><h2>寄存处档案</h2>${action('back','返回')}</div>
      ${banner(b)}<p class="fine">保留最近 10 起案件，累计成绩随这条时间线保存。</p>
      ${b.archive.map((c,i)=>action('report',face(c.owner,true)+`<span><b>${serial(c)} · ${caseName(c)}</b>
        <small>${stamp(c.started)} · ${places[c.place].name}</small></span>
        <span class="end">${c.stars?stars(c):'代办'}</span>`,i,'listing')).join('')||'<p>档案夹还是空的。办完第一起委托再回来吧。</p>'}</div>`
  }
  function explain(c){
    const bits=c.stars?c.pinned:(1<<(c.n*2))-1
    const shortest=d.proof(c,bits)
    let used=0
    const line=[]
    while(used!==shortest){
      const left=range(2*c.n).filter(k=>shortest&(1<<k)&&!(used&(1<<k)))
      const remain=k=>d.count(d.options(c,used|(1<<k)))
      left.sort((a,b)=>remain(a)-remain(b))
      const k=left[0]
      used|=1<<k
      line.push(`<li><b>${d.sourceName(c,k)}</b> · ${d.clue(c,k)}
        <small>目标剩 ${d.count(d.options(c,used))} 种组合。${c.fault==null?'':'可能记错的还剩 '+d.count(d.mistakes(c,used))+' 人。'}</small></li>`)
    }
    return line.join('')
  }
  function report(b){
    const c=b.archive[folder],solved=c.outcome==='solved'
    const actual=c.tags.indexOf(c.target),truth=d.claimTrue(c),verified=c.heard&&c.verdict===(truth?1:2)
    const waiting=c===d.pending(ui.w)
    const line=waiting?`找到${caseName(c)}了，等你送还。`:solved?`${names(c.owner)}拿回了${d.belongings[c.owner][0]}。`:c.outcome==='timeout'?'已过时限，值班员调取了备份。':'值班员接手了这份委托。'
    return `<div class="caseGrid"><div class="caseMain">
      <div class="row spread"><span class="eyebrow">案卷 ${serial(c)} · ${places[c.place].name}</span><span class="caseStars">${stars(c)}</span></div>
      <h2>${line}</h2>
      ${illustration(c,false)}
      <p class="reveal">${sticker(c,c.target)}${seal(c,c.target)}　${resident(c,actual)} 经手　→　${c.bins[actual]+1} 号柜</p>
      ${c.fault!=null?`<p class="dispute">${resident(c,c.fault)}记错了。核对底联后，实际经手的是${seal(c,c.tags[c.fault])}，登记在 ${c.bins[c.fault]+1} 号柜。</p>`:''}
      <p>${names(c.source)}当时在${places[c.heardAt].name}。关于${resident(c,c.claim)}的转述${truth?'属实':'有误'}。${verified?'你核对了来源，街坊已收到核查结果。':''}</p>
      ${solved&&g.airwaves.eligibleCase(ui.w,c)&&!ui.w.air.current?button('radio',ico('radio')+' 去电台追踪这条转述',c.serial,'secondary wide'):''}
      ${waiting?`<div class="statement"><b>亲送委托 · ${stamp(c.delivery.due)} 前</b>
      <p>${c.delivery.taken===null?'先到'+places[c.place].name+'取件，再':'已经取件，'}找到${names(c.owner)}。当面送还可选领取谢礼或多一点交情。完成这一单后可以再接案。</p>
      <div class="row spread">${action('post','改由邮局送回','','link')}${action('walk',ui.w.life?'去街区送件':'领房卡去送件','','primary')}</div></div>`:
       `<div class="row spread">${action('archive','旧案')+action('back',b.current?'继续调查':d.pending(ui.w)?'待送失物':'下一份委托','','primary')}</div>`}
      </div>
      <div class="caseSide"><h3>怎样推到这一步</h3><p class="fine">${solved?'从你提交的证据中选出的最短证明。':'结案后公开的完整记录，可用来复盘。'}</p>
        <ol class="chain">${explain(c)}</ol>
        <p class="fine">${solved?'寻回物品 +1。'+(!c.assisted&&!c.errors?'独立且一次答对 +1。':'使用辅助或答错过，未获独立星。')+(verified?'核实转述 +1。':'未正确核实转述。'):'代办不计星。'}本案用时 ${c.ended-c.started} 分钟。</p>
      </div></div>`
  }
  function rules(){
    return `<div class="casePage"><h2>先查凭据，再开柜</h2>
      <ol class="guideList">
      <li><b>读失主的留言。</b> 只需查出目标印章对应的经手人和柜号。每个人经手一袋，每枚印章只出现一次，每个柜子只装一袋。</li>
      <li><b>搜现场、问街坊。</b> 每份物证用 10 分钟，询问一人用 15 分钟。三人案与四人案的直接证词可信，传闻要另行核实。</li>
      <li><b>错记案。</b> 三份笔录中恰有一份不符合事实，物证都可信。三份都要勾选。依次假设某个人记错，把他的话反过来读，看看能否与其他线索同时成立。场外传言不算在三人里。</li>
      <li><b>交叉排除。</b> 去推理桌，在目标不可能对应的位置画叉。假如甲登记在 1 号柜，甲就不能同时登记在 2 号柜。柜号从左至右递增，相邻只表示相差 1。</li>
      <li><b>选出唯一组合。</b> 切换到「选答案」，点经手人与柜号的交叉格。只有已勾选的证据能唯一确定答案时才能开柜，错一次用 15 分钟。手写的叉号不会被当成证据。</li>
      <li><b>争取三颗星。</b> 寻回一星。不使用辅助且首次答对再得一星。花 10 分钟核对消息来源并正确判断传言，再得一星。调查期间没有现实倒计时。离开后若继续播放城市，过期会自动转给值班员。</li>
      </ol>${action('back','知道了','','primary')}</div>`
  }
  function refresh(keep=false){
    const b=ui.w.cases,c=b.current,holder=$('content')
    if(!c&&['desk','scene','people'].includes(page)){page='report';folder=0}
    const pos=holder.scrollTop
    const inner=page==='hall'?home(b):page==='rules'?rules():page==='archive'?archive(b):page==='report'?report(b):active(c)
    open(c?`河湾调查局　·　${serial(c)}`:'河湾调查局',`<div class="bureau">${inner}</div>`,true)
    const canvas=holder.querySelector('.caseArt')
    if(canvas){
      const sceneCase=page==='report'?b.archive[folder]:c||{place:d.available(ui.w,size)?.places[0]?.id??4,n:size,started:ui.w.t,found:0}
      g.caseArt.draw(canvas,sceneCase,page==='report')
    }
    if($('byHand'))$('byHand').onchange=e=>{personal=e.target.checked}
    for(const el of holder.querySelectorAll('[data-seal]'))g.caseArt.seal(el,+el.dataset.seal)
    if(keep)holder.scrollTop=pos
  }
  function start(){
    const c=ui.w.cases.current
    page=c?(c.pick===null?'scene':'desk'):d.pending(ui.w)?'report':'hall'
    verdict=0;lastCard=-1;info='';cross=false;folder=0;personal=false
    refresh()
  }
  function act(key,v){
    const w=ui.w,b=w.cases,c=b.current,k=+v
    const prev=page
    info=''
    switch(key){
      case 'back':page=c?'scene':d.pending(w)?'report':'hall';folder=0;break
      case 'walk':ui.dispatch('life-start');return
      case 'post':
        if(!confirm('将失物交给邮局代送？将无法再亲手送还这一件。'))return
        d.deliver(w,'post');page='report';folder=0;break
      case 'size':disputed=v==='fault';size=disputed?3:k;break
      case 'rules':case 'archive':page=key;break
      case 'report':folder=k;page='report';break
      case 'continue':page='scene';break
      case 'take':{
        const p=d.available(w,size)
        if(!p)return
        if(p.t>w.t&&!confirm('推进全城至'+stamp(p.t)+'接案？沿途未处理的约定和事务会自行发展。'))return
        if(!d.take(w,size,k,disputed))return
        lastCard=-1;cross=false;verdict=0;personal=false;page='scene';ui.sound.bell(493)
        break
      }
      case 'witness':page='people';break
      case 'page':page=v;break
      case 'inspect':{
        const known=k===c.n*2?c.heard:c.found&(1<<k)
        if(!known&&!d.inspect(w,k))info='时间不足，先核对已有线索。'
        else{
          lastCard=k
          if(page==='desk')info='对方没有亲眼看到交接。请结合其他证据判断传言。'
          ui.sound.bell(620)
        }
        break
      }
      case 'pin':d.pin(w,k);break
      case 'all':c.pinned=c.found;break
      case 'cell':
        if(cross)d.mark(w,k)
        else d.choose(w,k)
        break
      case 'ink':cross=!!k;break
      case 'verdict':verdict=k;break
      case 'flag':if(c.fault!=null&&g.integer(k,0,c.n-1))c.flag=k;break
      case 'hint':
        if(!c.assisted&&!confirm('根据已有线索标出不可能的组合，并覆盖手写叉号。使用后本案不再获得独立推理星。继续吗？'))return
        if(d.hint(w))info='已用掌握的证据排除不可能的组合。拿到新证据后可以再次排除。'
        cross=false
        break
      case 'send':{
        const result=d.submit(w,verdict,personal)
        if(result==='empty')info='还需要指出哪位经手人的记忆有误。'
        else if(result==='short')info='还不能唯一确定。查找更多线索，或勾选遗漏的证据。'
        else if(result==='wrong')info='这个组合与证据矛盾。复核耗时 15 分钟，请再查一次。'
        else if(result==='solved'||result==='timeout'){
          page='report';folder=0;ui.sound.bell(result==='solved'?760:180)
        }
        break
      }
      case 'return':
        if(!confirm('结束本案并让值班员代办？会公开答案，本案不计星。'))return
        d.close(w,'returned');page='report';folder=0;break
      default:return
    }
    ui.persist();ui.render()
    refresh(prev===page)
  }
  ui.bureau={start,act}
})(Bay)
