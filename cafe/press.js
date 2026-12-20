// Public weekly papers and personal voting records share one immutable election snapshot.
(function(g){
  'use strict'
  const {ui,day,clock,stamp,people,election}=g
  const {name,candidates,changedVotes,describe,scores}=election
  const {$,ico,face,open,options,button,paint}=ui
  const label=k=>name(k)+' · '+candidates[k].agenda
  function drawBanner(canvas,report){
    const b=g.brush(canvas.getContext('2d'))
    const {ctx,box,line,poly,ellipse}=b
    const green='#20564b',warm='#efb761',cream='#fff0c7'
    const r=g.rng(113)
    for(let y=0;y<48;y++)box(0,y,384,1,g.mix('#82c6c4','#ffda91',y/48))
    ellipse(300,27,17,17,'#fff8c5')
    for(let j=0;j<14;j++){
      const x=r(374),y=8+r(17)
      box(x,y,12+r(23),2,cream)
      ellipse(x+10,y-1,8,2,cream)
    }
    for(let i=0;i<2;i++)for(let x=0;x<385;){
      const w=9+r(20),y=21+11*i+r(19)
      const c=i?'#397671':'#77a99b'
      box(x,y,w,61-y,c)
      for(let u=3;u<w-2;u+=4)for(let v=y+3;v<57;v+=6)if(r(3))box(x+u,v,2,3,i?'#ffd685':'#bcd8b4')
      x+=w
    }
    box(0,58,384,24,'#4f9c9e')
    for(let i=0;i<60;i++)box(r(380),60+r(20),3+r(18),1,'#ade3c2')
    for(const x of [12,64,116,168,220,272,324,376]){
      box(x-20,48,54,19,green)
      ellipse(x+6,67,20,15,'#76b6a8')
      box(x-20,48,54,2,warm)
      for(let j=0;j<10;j++)box(x-20+j*6,44,1,5,green)
      box(x-20,44,54,1,green)
    }
    // Volunteers' wooden notice board on the quayside.
    box(0,74,384,7,'#b38657')
    box(0,71,384,3,'#f8d88d')
    for(const x of [9,375]){
      box(x-1,13,3,60,green)
      box(x-4,10,9,12,green);box(x-2,11,5,8,cream)
      box(x-6,9,13,2,green);box(x-2,6,5,4,green)
    }
    const order=report?[0,1,2].filter(i=>i!==report.winner):[0,2]
    order.splice(1,0,report?report.winner:1)
    for(let j=0;j<3;j++){
      const x=192+(j-1)*49
      const y=j===1?73:77
      ellipse(x,y,18,3,'#6e5f43')
      g.person(b,candidates[order[j]].id,x,y,{scale:j===1?2.5:2,flip:j===2})
      if(report&&j===1){
        box(x-5,6,11,3,warm)
        for(let k=-1;k<=1;k++)box(x+4*k-1,3,3,4,'#ffdf78')
      }
    }
    for(const x of [20,281]){
      box(x,59,85,16,'#704530');box(x,58,85,4,'#994c33')
      for(let i=0;i<3;i++){
        const u=x+6+26*i
        box(u,48,21,24,'#ecd5a2');box(u,49,20,5,i===0?green:'#bd6542')
        for(let k=0;k<4;k++)box(u+3,56+3*k,7+r(9),1,'#866f58')
      }
    }
    for(const x of [113,264]){
      line(x,24,x,72,green,2)
      poly([[x,24],[x+22,27],[x+15,31],[x+22,35],[x,34]],'#c04730')
      box(x+2,26,4,4,cream)
    }
  }
  function personal(i,f){
    const score=scores(i,f)
    const moments=[
      [f.lastClosed,'关门或改道'],[f.lastRent,'租金吃紧'],[f.lastCut,'班次缩短'],[f.lastMeet,'街坊交谈']
    ].filter(a=>a[0]).sort((a,b)=>b[0]-a[0])
    const ties=score.filter(x=>x===Math.max(...score)).length>1
    return `<div class="row">${face(i,true)}<b>${people[i].name} → ${name(f.choice)}</b></div>
      <p>${describe(i,f)}</p>
      <small>${score.map((n,j)=>name(j)+' '+n).join('　')}${ties?' · 意向分同分，按个人固定顺序选择。':' · 意向分'}</small>
      ${moments.length?`<div class="evidenceStrip">${moments.map(([t,text])=>`<div>${text} · ${stamp(t)}</div>`).join('')}</div>`:''}`
  }
  function records(report){
    const i=ui.paperPerson
    return `<div class="row spread"><h3>这一票从哪里来</h3><label class="fine">选民 <select id="elector">${options(people.map(p=>[p.i,p.name]),i)}</select></label></div>
      <div id="statement" class="statement" aria-live="polite">${personal(i,report.votes[i])}</div>`
  }
  function nomination(report){
    return `<div class="candidateList">${candidates.map((c,k)=>{
      const won=report&&report.winner===k
      return `<section class="runner ${won?'won':''}"><div class="row">${face(c.id,true)}
        <div><b>${name(k)}</b><small>${c.agenda}</small></div>
        ${report?`<strong>${report.tally[k]} 票</strong>`:''}</div>
        <p>${c.quote}</p>${report?`<div class="meter"><i style="width:${report.tally[k]*5}%"></i></div>`:''}</section>`
    }).join('')}</div>`
  }
  function promise(w,r){
    const c=candidates[r.winner],status={
      waiting:'下一次例会将优先审议这份提案，代表不能直接动用金库。',
      proposed:'已经提交议事厅。居民将在当晚 19:30 表决，至少 11 票赞成并有足够预算才能通过。',
      unneeded:c.kind==='late'?'营业时间已到 21 点或更晚，这次无需追加拨款。':'当日没有符合条件的住户，这次没有申请拨款。',
      passed:`${r.yes} 票赞成，议事厅已拨款 ${r.spent} 元。`,
      rejected:`${r.yes} 票赞成，未能满足票数和预算条件，金库没有支出。`
    }
    let link=''
    const index=w.civic.past.findIndex(m=>m.posted===r.posted)
    if(r.status==='proposed')link=button('council','参加审议 '+ico('next'),'','link')
    else if(index>=0)link=button('past','查表决与执行情况 '+ico('next'),index,'link')
    else if(r.status==='waiting')link=button('council','去议事厅 '+ico('next'),'','link')
    return `<div class="mandate"><b>履约追踪 · ${g.issues[c.kind].title}</b>
      <p>${r.decided?stamp(r.decided)+'　':''}${status[r.status]}</p>${link}</div>`
  }
  function economy(r){
    const total=j=>r.series.reduce((s,row)=>s+row[j],0)
    return `<details data-id="series${r.issue}"><summary>七天账本 · ${total(0)} 份套餐，${total(1)} 小时晚班</summary>
      <table class="weekTable"><thead><tr><th>日期</th><th>套餐</th><th>排班</th><th>收款</th><th>餐补</th><th>援助</th></tr></thead>
      <tbody>${r.series.map((a,j)=>`<tr><td>第 ${day(r.t)-6+j} 天</td><td>${a[0]}</td><td>${a[1]}h</td><td>${a[2]}</td><td>${a[3]}</td><td>${a[4]}</td></tr>`).join('')}</tbody></table>
      <p class="fine">收款仅指晨光，排班仅指温言。开票时金库余 ${r.cash} 元，全区欠租 ${r.arrears} 元。</p></details>`
  }
  function press(index=0){
    const w=ui.w,b=w.week,r=b.archive[index]
    ui.paperPerson=ui.book.who
    const when=day(b.next)
    const tied=r&&r.tally.filter(t=>t===Math.max(...r.tally)).length>1
    const issue=r?`第 ${r.issue} 期 · 第 ${day(r.t)} 天`:'创刊预告'
    const lead=r?`${name(r.winner)}以 ${r.tally[r.winner]} 票当选街区代表`:'下一任街区代表，会是谁？'
    const sub=r?`20 人投票，${candidates[r.winner].agenda}成为下次议事的优先事项。${tied?'最高票出现平局，按本期轮值顺序确定代表。':''}`:
      '三个人，三件想办成的事。20 位居民根据自己的生活投票，当选人可以把一项提案送进议事厅。'
    open('河湾周报',`<div class="row spread edition">
        <b>河湾区 · ${g.slotNames[ui.book.active]}</b>
        ${b.archive.length>1?`<select id="edition" aria-label="选择往期周报">${options(b.archive.map((v,k)=>[k,`第 ${v.issue} 期 · 第 ${day(v.t)} 天`]),index)}</select>`:`<span>${issue}</span>`}</div>
      <canvas id="gazette" width="384" height="80" aria-label="街坊在河边的选举公告栏前"></canvas>
      <h2 class="headline">${lead}</h2><p class="deck">${sub}</p>
      ${nomination(r)}
      ${r?promise(w,r)+records(r)+economy(r):
        `<div class="statement pad"><b>${people[ui.book.who].name}此刻关心什么？</b>
          <p>${describe(ui.book.who,election.vote(w,ui.book.who))}</p>
          <small>生活还在变化，开票前的意向随时可能改变。</small></div>`}
      <div class="row spread pad"><small>下次开票 · 第 ${when} 天 23:55</small>
        <div class="row">${button('compareWeek','试两种打烊时间')+button('pollDay','到开票夜 '+ico('next'),'','primary')}</div>
      </div>
      <details data-id="rules"><summary>选举和表决有什么区别？</summary>
        <p>每七天选一次代表，每人一票，得票最高者当选。若平票，首期从温言开始按候选人顺序选出最高票者，此后每期顺延一位。代表能先提案，拨款仍需议事厅逐人表决。</p>
        <p>本周关门扑空、记得打烊而绕路、晚班缩水会提高延时意向。交租后所剩不多或欠租会提高援助意向。往来、职业、性格、与候选人的交情也影响选择。同分时每人按自己固定的顺序选一位。上方的个人记录只列出最近一次相关时间。</p>
        <p>最多保留六期。旧版存档迁入后，选举从升级当天积累经历，不补推以往选票。第一期账本含迁入当日已有流水。</p></details>`,true)
    drawBanner($('gazette'),r)
    if($('edition'))$('edition').onchange=e=>press(+e.target.value)
    if(r)$('elector').onchange=e=>{
      const i=+e.target.value
      ui.paperPerson=i
      paint($('statement'),personal(i,r.votes[i]))
    }
  }
  function side(a,b,i){
    return `<div class="cards ballot-pair">
      <section><h4>原条件</h4>${personal(i,a.votes[i])}</section>
      <section><h4>新条件</h4>${personal(i,b.votes[i])}</section></div>`
  }
  function comparison(a,b,t){
    const x=a.week.archive[0],y=b.week.archive[0]
    ui.voteCompare=null
    if(!x||x.t<=t||x.t!==y?.t)return ''
    const changed=changedVotes(x,y)
    const all=changed.concat(people.map(p=>p.i).filter(i=>!changed.includes(i)))
    ui.voteCompare={x,y}
    return `<div class="week-compare"><h3>第 ${day(x.t)} 天选举 · ${changed.length} 人改票</h3>
      <p class="fine">${name(x.winner)} ${x.tally[x.winner]} 票当选 → ${name(y.winner)} ${y.tally[y.winner]} 票当选</p>
      <table><thead><tr><th>候选人</th><th>原条件</th><th>新条件</th></tr></thead><tbody>
      ${candidates.map((c,k)=>`<tr><td>${label(k)}</td><td>${x.tally[k]} 票</td><td>${y.tally[k]} 票</td></tr>`).join('')}</tbody></table>
      <label class="row pad">查看选民
        <select id="compareVoter">${options(all.map(i=>[i,people[i].name+(changed.includes(i)?' · 改票':' · 未改票')]),all[0])}</select>
      </label>
      <div id="ballotPair" aria-live="polite">${side(x,y,all[0])}</div></div>`
  }
  Object.assign(ui,{press,comparison,side})
})(Bay)
