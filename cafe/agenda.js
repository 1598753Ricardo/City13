// Future rows only use the posted calendar. Nothing here predicts a vote or a judgment.
(function(g){
  'use strict'
  const {at,day,stamp,people}=g
  function calendar(w) {
    const d=day(w.t),b=w.bench,c=w.civic
    const entries=[]
    function add(key,t,end,title,why,action){
      if(end>w.t)entries.push({key,t,end,title,why,action})
    }
    const a=w.life,q=a?.promise,n=a?.loan
    const item=w.cases.current
    const wave=w.air.current
    if(wave)add('radio',wave.at,wave.end,'河湾电台 · '+g.airwaves.subject(wave),'追溯口信、联系街坊，或在公共场所贴出核实结果。','radio')
    const delivery=g.inquiry.pending(w)
    if(delivery)add('delivery',delivery.ended,delivery.delivery.due,'亲送失物','找到'+people[delivery.owner].name+'，到期由邮局接手。','bureau')
    if(item)add('bureau',item.started,item.deadline,'调查 · '+g.inquiry.belongings[item.owner][0],
      '登记簿结转前找出经手人和柜号，超时会转给值班员。','bureau')
    const lease=g.housing.active(w)
    if(lease){
      const deadline=g.housing.nextDue(lease)
      const person=people[lease.id].name
      add('flat',lease.signed,deadline,'合租第 '+g.housing.night(lease)+' 晚',
        `和${person}合住，下次应付 ${g.housing.split(w,lease.plan).mine+a.house.debt} 元。${lease.ready?'晚餐已备好。':'可以在收租前调整补缺安排。'}`,'flat-open')
    }
    if(q){
      const wish=g.life.wishes[q.id]
      if(q.stage==='meet'){
        add('walkMeet',q.meet-60,q.meet+20,'赴约 · '+wish.title,
          `${people[q.id].name}和${people[wish.partner].name}约你 ${stamp(q.meet)} 在临水公园碰面。提前一小时提醒，仍要亲自到场。`,'life-start')
      }else add('walkWish',q.opened,q.until,'交付 · '+wish.title,'你答应了'+people[q.id].name+'。回到生活模式继续。','life-start')
    }
    if(n&&n.direction==='borrow')add('walkDebt',n.opened,n.due+5,'归还 16 元',
      `欠${people[n.i].name}的周转金，${stamp(n.due)} 到期，可当面归还或去河湾邮局。`,'life-start')
    if(w.story.slips[0]&&!w.story.reminder){
      add('loan',at(1,8,15),at(2,9),'还款便签','九点之前，林夏还有机会收到提醒。','enter')
    }
    for(let n=1;n<=3;n++){
      if(at(n,21)>w.t){
        add('rain',at(n,20,40),at(n,21),`第 ${n} 夜 · 晨光咖啡`,'陈远会把两把伞放在门前。','enter')
        break
      }
    }
    const council=c.session?.posted??c.next
    add('council',council,council+690,'议事厅 · 递交提案',c.session?
      g.issues[c.session.kind].title+'，表决前可以修订。':'表决前可以查看居民的意见，调整提交的方案。','council')
    const file=b.live?.posted??at(b.pending||b.split!==null&&w.t%1440<1260?d:b.next,21)
    add('court',file,file+1260,'巡回法庭 · 核对申请',b.live?
      `${people[b.live.worker].name}正在等候审理。逾期由代理审理员接手。`:
      '试行分账的单位若有延时工作，当晚会有新卷宗。','court')
    add('press',w.week.next,w.week.next+5,'街区代表开票','河湾周报将刊出选票与居民的经历。','press')
    return entries.sort((a,b)=>a.t-b.t)
  }
  function displayVisit(v){
    if(!v)return ''
    const {button,face}=g.ui
    const positive=v.closing-v.opening
    return `<section class="paper visit"><div class="row spread"><h3>离开期间</h3><small>${stamp(v.start)} → ${stamp(v.end)}</small></div>
      <div class="row"><div>${face(v.who,true)}</div>
      <div><b>${people[v.who].name}　¥${v.opening} → ¥${v.closing}</b>
      <div class="fine">收入 ${v.received} 元，支出 ${v.spent} 元，净变化 ${positive>=0?'+':''}${positive} 元。</div></div></div>
      <p>上班 ${v.shifts} 次，买了 ${v.meals} 份晚餐，遇到 ${v.misses} 次打烊，和街坊聊了 ${v.chats} 次。</p>
      <p class="fine">全城完成 ${v.votes} 次议事表决、${v.cases} 起审理，出版 ${v.elections} 期周报。</p>
      ${button('resident','跟随'+people[v.who].name,v.who,'link')}</section>`
  }
  function agenda(){
    const {w,open,button,ico,slot}=g.ui
    const rows=calendar(w)
    const current=rows.filter(r=>r.t<=w.t)
    const todo=rows.filter(r=>r.t>w.t)
    function row(r,ready){
      const when=r.key==='press'?stamp(r.t):ready?'截止 · '+stamp(r.end-(r.key==='walkDebt'?5:0)):stamp(r.t)
      return `<div class="itinerary"><div><small>${when}</small><h4>${r.title}</h4>
        <small>${r.why}</small></div>
        ${button('attend',ready?'前往':'快进',r.key,ready?'primary':'secondary')}</div>`
    }
    open('河湾日历',`<div class="row spread"><b>${stamp(w.t)} · ${g.slotNames[g.ui.book.active]}</b>
      ${button('dayAhead','前进一天 '+ico('skip'),'','secondary')}</div>
      ${displayVisit(slot.visit)}
      ${current.length?'<h3>现在可以参与</h3>'+current.map(r=>row(r,true)).join(''):''}
      <h3>接下来的事</h3>${todo.map(r=>row(r,false)).join('')}
      <p class="fine">快进会推进整座城市。错过的议案、开庭和还款由居民自己处理。回城记录保留本时间线上最近一次至少 15 个城内分钟的离开。</p>`)
  }
  Object.assign(g,{calendar,agenda})
})(Bay)
