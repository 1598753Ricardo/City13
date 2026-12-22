// River Bay votes on the next council's agenda. All evidence is collected in world time.
(function(g){
  'use strict'
  const {at,day,people,integer,HELPER,L,A,SHOP}=g
  const candidates=[
    {id:HELPER,kind:'late',agenda:'延长营业',quote:'让晚下班的人吃上热饭，也让小店多留一份工。'},
    {id:A,kind:'relief',agenda:'房租援助',quote:'先帮付不起房租的邻居，把眼前这一关过了。'},
    {id:L,kind:'fair',agenda:'河边夜读',quote:'给大家留一个不用买东西，也可以碰面的地方。'}
  ]
  const name=k=>people[candidates[k].id].name
  const freshFacts=()=>people.map(()=>({closed:0,detour:0,short:0,unpaid:0,meet:0,cut:0,
    lastClosed:0,lastRent:0,lastMeet:0,lastCut:0}))
  function newWeek(t) {
    // Old saves start a new seven-day reporting period rather than inventing a past.
    return {start:t,next:at(day(t)+6,23,55),count:0,facts:freshFacts(),archive:[]}
  }
  function note(w,e) {
    const i=e.ids[0]
    if(i===undefined)return
    const r=w.week.facts[i]
    switch(e.kind){
      case 'miss':
        if(e.closed){r.closed++;r.lastClosed=e.t}
        break
      case 'plan':
        if(e.detour){r.detour++;r.lastClosed=e.t}
        break
      case 'rent':
        if(w.p[i].rentDue)r.unpaid++
        if(w.p[i].cash<g.housing.rent(w,i)||w.p[i].rentDue){r.short++;r.lastRent=e.t}
        break
      case 'shift':
        if(i===HELPER&&w.p[i].pay<42){r.cut++;r.lastCut=e.t}
        break
      case 'talk':
        for(const who of e.ids){
          const f=w.week.facts[who]
          f.meet++;f.lastMeet=e.t
        }
        break
    }
  }
  function scores(i,f) {
    // Distinguish seeing a closed door from avoiding one because of a memory.
    const d=people[i]
    const urgency=[
      Math.min(8,3*f.closed+f.detour+3*f.cut)+(d.work===SHOP?2:0)+(f.late?2:0),
      Math.min(8,f.short+3*f.unpaid)+(['谨慎','节俭'].includes(d.trait)?1:0),
      (f.meet?Math.min(3,f.meet):2)+(d.trait==='好奇'||d.work===2?2:0)
    ]
    return urgency.map((v,k)=>v+f.ties[k]+(i===candidates[k].id?2:0))
  }
  function rank(points,bias){
    let winner=bias%points.length
    for(let j=1;j<points.length;j++){
      const k=(bias+j)%points.length
      if(points[k]>points[winner])winner=k
    }
    return winner
  }
  function vote(w,i){
    const p=w.p[i]
    const f={...w.week.facts[i],late:p.shift&&p.end>=1080,
      ties:candidates.map(c=>Math.max(0,Math.min(2,p.ties[c.id]||0)))}
    f.choice=rank(scores(i,f),i)
    return f
  }
  function describe(i,f){
    // Reconstruct the explanation from the saved polling-day facts, never today's wallet.
    const k=f.choice,d=people[i],why=[]
    if(k===0){
      if(f.closed)why.push(`有 ${f.closed} 次赶到晨光时已经打烊`)
      if(f.detour)why.push(`有 ${f.detour} 次记得关门时间，绕去买了饭团`)
      if(f.cut)why.push(`有 ${f.cut} 天晚班没排满`)
      if(f.late)why.push('投票这天我也要晚下班')
      if(d.work===SHOP)why.push('我就在晨光工作')
    }else if(k===1){
      if(f.short)why.push(`有 ${f.short} 天交租后没能留够下一天的房租`)
      if(f.unpaid)why.push(`其中 ${f.unpaid} 天还有欠租`)
      if(['谨慎','节俭'].includes(d.trait))why.push('我希望手头能留笔应急钱')
    }else{
      why.push(f.meet?`这段时间我和街坊聊过 ${f.meet} 次，还想再见见他们`:'这一周都没和街坊搭上话')
      if(d.work===2)why.push('在书社工作，我想把好书带去公园')
    }
    if(f.ties[k]>0)why.push('我也熟悉'+name(k))
    if(candidates[k].id===i)why.push('这是我自己提出的主张')
    return (why.join('，')||'我更想先试试'+candidates[k].agenda)+'。'
  }
  function summarize(w){
    const b=w.week
    const votes=people.map(d=>vote(w,d.i))
    const tally=[0,0,0]
    for(const f of votes)tally[f.choice]++
    const winner=rank(tally,b.count)
    const rows=w.days.filter(d=>d.day>=day(b.next)-6&&d.day<=day(b.next))
    const series=rows.map(d=>[d.meals,d.shift,d.cafe,d.subsidy,d.aid,d.readers])
    return {issue:b.count+1,start:b.start,t:b.next,tally,winner,votes,series,
      cash:w.treasury,arrears:w.p.reduce((a,p)=>a+p.rentDue,0),
      status:'waiting',posted:0,decided:0,yes:0,spent:0,option:0}
  }
  function closePoll(w) {
    const b=w.week
    if(w.t!==b.next)return
    const report=summarize(w)
    b.archive.unshift(report)
    if(b.archive.length>6)b.archive.pop()
    b.count++;b.start=w.t+5;b.next+=7*1440;b.facts=freshFacts()
    const k=report.winner
    g.record(w,'elected',[candidates[k].id],`${name(k)}以 ${report.tally[k]} 票当选街区代表。`,
      `下一次议事将优先讨论「${candidates[k].agenda}」。开支仍需过半票同意。`,{place:g.HALL})
  }
  function priority(w,need){
    const issue=w.week.archive[0]
    if(!issue||issue.status!=='waiting')return null
    const c=candidates[issue.winner]
    if(c.kind==='late'&&w.policy.close>=21||c.kind==='relief'&&!need.length){
      issue.status='unneeded';issue.decided=w.t
      const why=c.kind==='late'?'现行营业时间已到 21 点或更晚。':'今天没有符合房租援助条件的居民。'
      g.record(w,'pledge',[c.id],'提案条件已经满足，本次不重复拨款。',why,{place:g.HALL})
      return null
    }
    issue.status='proposed';issue.posted=w.t
    return c
  }
  function settle(w,m){
    const report=w.week.archive[0]
    if(!report||report.status!=='proposed'||report.posted!==m.posted)return
    report.status=m.passed?'passed':'rejected'
    report.yes=m.yes;report.spent=m.passed?m.cost:0;report.decided=w.t;report.option=m.option
    g.record(w,'pledge',[m.author],`${name(report.winner)}的竞选提案${m.passed?'获得拨款':'未能通过'}。`,
      `赞成 ${m.yes} 票，金库支出 ${report.spent} 元。`,{place:g.HALL})
  }
  function changedVotes(a,b){
    if(!a||!b||a.t!==b.t)return []
    return people.filter(({i})=>a.votes[i].choice!==b.votes[i].choice).map(d=>d.i)
  }
  function valid(w){
    const b=w.week
    const nums=(a,len,limit)=>Array.isArray(a)&&a.length===len&&a.every(n=>integer(n,0,limit))
    const facts=(f,end)=>f&&['closed','detour','short','unpaid','meet','cut'].every(k=>integer(f[k],0,100))&&
      ['lastClosed','lastRent','lastMeet','lastCut'].every(k=>integer(f[k],0,end))
    if(!b||!integer(b.start,0,w.t+5)||!integer(b.next,w.t+5,w.t+10080)||b.next%1440!==1435||
       !integer(b.count)||!Array.isArray(b.archive)||b.archive.length!==Math.min(6,b.count)||
       !Array.isArray(b.facts)||b.facts.length!==20||!b.facts.every(f=>facts(f,w.t)))return false
    return b.archive.every((m,index)=>{
      if(!m||m.issue!==b.count-index||m.t!==b.next-10080*(index+1)||
        !integer(m.start,0,m.t)||!nums(m.tally,3,20)||!integer(m.winner,0,2)||
        !Array.isArray(m.series)||m.series.length!==7||!m.series.every(row=>nums(row,6,1e8))||
        !integer(m.cash)||!integer(m.arrears)||!integer(m.yes,0,20)||!integer(m.spent)||
        !integer(m.posted,0,w.t)||!integer(m.decided,0,w.t)||!integer(m.option,0,1)||
        !['waiting','proposed','passed','rejected','unneeded'].includes(m.status)||
        !Array.isArray(m.votes)||m.votes.length!==20)return false
      const tally=[0,0,0]
      for(const v of m.votes){
        if(!facts(v,m.t)||!nums(v.ties,3,2)||typeof v.late!=='boolean'||!integer(v.choice,0,2))return false
        tally[v.choice]++
      }
      return tally.every((n,k)=>m.tally[k]===n)&&rank(tally,m.issue-1)===m.winner
    })
  }
  g.election={candidates,name,newWeek,note,scores,rank,vote,describe,closePoll,priority,settle,changedVotes,valid}
})(Bay)
