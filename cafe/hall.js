(function (g) {
  'use strict'
  const {ui,people,day,stamp,clock,issues,outline,HELPER,L}=g
  const {$,button,ico,face,open,cash,paint}=ui
  const decision=v=>v>0?'赞成':v<0?'反对':'弃权'
  const style=v=>v>0?'aye':v<0?'nay':'other'
  const name=i=>people[i].name
  function head(m,summary=false) {
    return `<section class="application">
      <div class="row spread"><div class="row">${face(m.author,true)}
        <div><b>${name(m.author)} · ${people[m.author].job}</b><div class="fine">${stamp(m.posted)} 提交</div></div></div>
        <span class="seal ${m.passed?'done':''}">${summary?(m.passed?'通过':'未通过'):'审议中'}</span></div>
      <h2>${issues[m.kind].title}</h2>
      <p>“${m.text}”</p>
      ${m.names.length?`<small>名单　${m.names.map(name).join('、')}</small>`:''}
    </section>`
  }
  function planChoices(w,m) {
    const selected=outline(m)
    return `<div class="row spread pad"><h3>决定提交哪一案</h3><span class="fine">金库余额 ${cash(w.treasury)}</span></div>
      <div class="plans">${issues[m.kind].options.map((label,i)=>
        button('proposal',label+`<b>${cash(outline(m,i).cost)}</b>`,i,'secondary',`aria-pressed="${m.option===i}"`)).join('')}</div>
      <p>${selected.description}</p>
      <p class="fine">${w.treasury<selected.cost?'当前金库余额不足。':''}表决时至少 11 人投赞成票且预算足够才生效。若不修改，居民会自行表决。</p>`
  }
  function seats(w,m,past,pick){
    const ballots=past?m.votes:w.p.map(p=>g.vote(w,m,p))
    const records=ballots.map(v=>button('seat',
      face(v.i,true)+`<b>${name(v.i)}</b><span>${decision(v.value)}</span>`,v.i,'seat '+style(v.value),
      `aria-pressed="${v.i===pick}" aria-label="${name(v.i)} · ${decision(v.value)}，听取理由"`))
    const vote=ballots[pick]
    return `<div class="row spread pad"><h3>${past?'公开票决':'街坊意向'}</h3><small>${past?'点头像查理由':'意见会变，19:30 正式投票'}</small></div>
      <div class="seats">${records.join('')}</div>
      <div id="quote" class="note" aria-live="polite"><b>${name(pick)} · ${decision(vote.value)}</b>　${vote.reason}</div>`
  }
  function tally(m){
    return `<div class="tally row spread"><b>赞成 ${m.yes}</b><b>反对 ${m.no}</b><b>弃权 ${20-m.yes-m.no}</b>
      <span>支出 ${cash(m.passed?m.cost:0)}</span></div>`
  }
  function tail(w,m) {
    if(!m.passed)return '这次提案没有生效，街坊继续照原来的方式生活。'
    if(m.kind==='relief')return `${m.names.length} 位居民每人已收到 ${outline(m).amount} 元。打开他们的收支可以查到这笔钱。`
    const start=day(m.vote)+1
    const days=w.days.filter(d=>d.day>=start&&d.day<start+m.duration)
    if(!days.length)return day(w.t)<start?`第 ${start} 天开始执行，持续 ${m.duration} 晚。`:'这几天的详细流水已归档。'
    return days.map(d=>{
      const tomorrow=w.days.find(x=>x.day===d.day+1)
      return m.kind==='fair'?`第 ${d.day} 天 · ${d.day===day(w.t)&&w.t%1440<1275?'等 21:15 交换图书':d.readers+' 人到场'}`:
        `第 ${d.day} 天 · ${d.meals} 份套餐，${tomorrow?'次日排班 '+tomorrow.shift+' 小时':'等待午夜排班'}`
    }).join('。')
  }
  function banner(){
    const w=ui.w,c=w.civic,next=g.nextHearing(w)
    const current=g.active(w,'late')||g.active(w,'fair')
    return `<div class="row spread"><b>${stamp(w.t)} · ${g.slotNames[ui.book.active]}</b>
      <span class="tag">金库 ${cash(w.treasury)}</span></div>
      ${current?`<p class="note">执行中 · ${issues[current.kind].title}，至第 ${day(current.vote)+current.duration} 天晚。</p>`:''}
      ${c.session?'':`<p class="fine">每三天一次，上午八点递交，晚上七点半表决。下次提案在第 ${day(next.t)} 天。</p>`}`
  }
  function council(index=-1,pick=undefined,stay=false){
    const w=ui.w,c=w.civic
    const historical=index>=0
    const m=historical?c.past[index]:c.session
    ui.councilIndex=index
    const selected=pick??m?.author
    const scroll=$('content').scrollTop
    const next=g.nextHearing(w)
    const action=button('hearing',next.label+ico('next'),'','primary')
    const archive=c.past.map((p,k)=>button('past',
      `<span><small>第 ${day(p.vote)} 天</small><b>${issues[p.kind].title}</b></span>
        <span class="end">${p.yes} 票赞成 · ${p.passed?'通过':'未通过'}</span>`,k,'listing')).join('')
    let body=''
    if(historical){
      body=`${button('council',ico('back')+'返回议事厅','','link')}${head(m,true)}
        <p>${outline(m).description}</p>${tally(m)}<div class="note">${tail(w,m)}</div>
        ${seats(w,m,true,selected)}`
    }else{
      body=banner()
      if(m){
        body+=head(m)+planChoices(w,m)+
          `<div class="row spread pad"><small>将推进整座城市的时间</small>${action}</div>`+
          seats(w,m,false,selected)
      }else{
        if(c.past.length){
          const recent=c.past[0]
          body+=head(recent,true)+tally(recent)+`<div class="note">${tail(w,recent)}</div>
            <div class="row spread pad">${button('past','查看投票理由',0,'secondary')}${action}</div>`
        }else{
          body+=`<div class="application"><h2>第一封联名信会来自谁？</h2>
            <p>温言要是丢了晚班，可能会申请延长营业。有人交不起房租，就有人发起临时援助。日子宽裕些，街坊也会提议在公园办场夜读会。</p>
            <p>你可以调整送交表决的方案，每张选票仍由居民自己投。</p></div>
            <div class="row spread pad">${button('finance','先看看收支','','secondary')}${action}</div>
            <p class="fine">推进时，咖啡馆和街区会一同往前走。事情发生后，仍能在手记里查到经过。</p>`
        }
      }
      if(archive)body+=`<hr><h3>历次表决</h3>${archive}`
      body+=`<p class="fine pad">议事厅启用后，每晚 23:00 房东缴回当日实收租金的十二分之一，取整后进入金库。保留最近八次表决。</p>`
    }
    open('河湾议事厅',body,true)
    if(stay)$('content').scrollTop=scroll
  }
  function seat(i) {
    const k=ui.councilIndex,m=k<0?ui.w.civic.session:ui.w.civic.past[k]
    const v=k<0?g.vote(ui.w,m,ui.w.p[i]):m.votes[i]
    for(const el of document.querySelectorAll('.seat'))el.setAttribute('aria-pressed',String(+el.dataset.v===i))
    $('quote').textContent=`${name(i)} · ${decision(v.value)}　${v.reason}`
  }
  Object.assign(ui,{council,seat})
})(Bay)
