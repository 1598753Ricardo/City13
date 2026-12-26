const test=require('node:test')
const assert=require('node:assert/strict')
for(const module of ['people','memory','election','council','justice','market','wishes','house','inquiry','rumor','model','book'])require('../cafe/'+module+'.js')
const g=globalThis.Bay
const until=(w,t)=>g.advance(w,t-w.t)
function town(policy={}){
  return g.predict(g.create(),g.at(4,8)-500,policy)
}
test('a missed shift causes a petition; reopening precedes restored demand and shifts',()=>{
  const w=town({close:16})
  assert.equal(w.civic.session.author,g.HELPER)
  assert.equal(w.civic.session.kind,'late')
  const proposal=g.tally(w,w.civic.session)
  assert.equal(proposal.votes.length,20)
  assert.equal(w.p[g.HELPER].pay,0)
  until(w,g.at(4,19,25))
  assert.equal(w.civic.past.length,0)
  const before=w.treasury
  g.advance(w,5)
  const m=w.civic.past[0]
  assert.equal(m.passed,true)
  assert.equal(m.yes,16)
  assert.equal(w.treasury,before-54)
  assert.equal(g.closing(w),16)
  until(w,g.at(5,22))
  assert.equal(g.closing(w),21)
  assert.equal(g.today(w).meals,18)
  assert.equal(g.today(w).shift,0)
  until(w,g.at(6,20))
  assert.equal(w.p[g.HELPER].pay,42)
  assert.equal(g.today(w).shift,6)
  assert.equal(w.policy.close,16)
  assert.ok(g.validWorld(w))
})
test('amending a proposal is local to the chosen timeline; temporary hours expire',()=>{
  const w=town({close:16}),a=structuredClone(w)
  assert.equal(g.selectPlan(a,1),true)
  assert.equal(g.selectPlan(a,1),false)
  assert.equal(g.selectPlan(a,2),false)
  until(a,g.at(6,8))
  until(w,g.at(6,8))
  assert.equal(a.civic.spent,18)
  assert.equal(w.civic.spent,54)
  assert.equal(g.closing(a),16)
  assert.equal(g.closing(w),21)
  assert.ok(g.validWorld(a))
})
test('a recorded aid list is paid precisely once and accounts reconcile',()=>{
  const w=town()
  assert.equal(w.civic.session.kind,'relief')
  until(w,g.at(4,19,25))
  const before=structuredClone(w)
  g.advance(w,5)
  const m=w.civic.past[0]
  assert.ok(m.passed)
  const transfers=w.log.filter(e=>e.t===w.t&&e.kind==='aid')
  assert.equal(transfers.length,m.names.length)
  assert.equal(transfers.reduce((s,e)=>s+e.change,0),m.cost)
  assert.equal(before.treasury-w.treasury,m.cost)
  assert.equal(g.today(w).aid,m.cost)
  until(w,g.at(4,23,0))
  assert.equal(w.treasury,before.treasury-m.cost+Math.floor(g.today(w).rent/12))
  assert.equal(w.log.filter(e=>e.kind==='aid').length,m.names.length)
})
test('on an empty treasury, no approved spending and no free services',()=>{
  const w=town({voucher:8})
  assert.equal(w.treasury,0)
  until(w,g.at(4,20))
  const m=w.civic.past[0]
  assert.ok(!m.passed)
  assert.equal(m.yes,0)
  assert.equal(w.civic.spent,0)
  assert.equal(w.treasury,0)
})
test('the park event moves residents physically, adds ties and sends everyone home',()=>{
  const w=town({rent:18})
  assert.equal(w.civic.session.kind,'fair')
  until(w,g.at(5,21,15))
  const event=w.log.findLast(e=>e.kind==='meeting')
  assert.ok(event.ids.length>=2)
  assert.equal(g.today(w).readers,event.ids.length)
  assert.ok(event.ids.every(id=>w.p[id].at===g.PARK&&!w.p[id].trip))
  assert.ok(w.p[event.ids[0]].ties[event.ids[1]]>0)
  until(w,g.at(5,23,30))
  assert.ok(w.p.every(p=>!p.trip&&p.at===g.people[p.i].home))
})
test('legacy timelines and marks import independently without inventing past votes',()=>{
  const old=g.newBook()
  old.version=2
  old.slots[1]=g.slot(g.predict(old.slots[0].world,9*1440),'分支 A')
  old.slots[2]=g.slot(g.predict(old.slots[0].world,10*1440),'分支 B')
  for(const s of old.slots)for(const w of [s.world,s.mark]){
    w.version=2;delete w.civic
    for(const d of w.days)for(const k of ['levy','aid','civicCost','readers'])delete d[k]
  }
  const raw=JSON.stringify(old),next=g.decode(raw)
  assert.ok(g.validBook(next))
  for(const [i,s] of next.slots.entries())for(const key of ['world','mark']){
    assert.deepEqual(s[key].story,old.slots[i][key].story)
    assert.deepEqual(s[key].p,old.slots[i][key].p)
    assert.equal(s[key].civic.past.length,0)
    assert.ok(s[key].civic.next>s[key].t)
  }
  assert.equal(JSON.stringify(old),raw)
  assert.equal(g.load(()=>({getItem:k=>k===g.storageKey?null:raw})).book.version,10)
  next.slots[1].world.civic.next=-1
  assert.ok(!g.validBook(next))
})
test('restrict invalid ballots and corrupted record fields on import',()=>{
  const w=town()
  until(w,g.at(4,20))
  for(const alter of [m=>m.yes=0,m=>m.names.push(400),m=>m.kind='__proto__',m=>m.votes[8].reason='<img>',m=>m.votes[3].i=8]){
    const copy=structuredClone(w)
    alter(copy.civic.past[0])
    assert.equal(g.validWorld(copy),false)
  }
})
test('thirty days, multiple policies, all clocks agree with the original and no duplicate ballots',()=>{
  for(const rent of [18,26,34])for(const close of [16,20,22]){
    const w=town({rent,close})
    const a=g.predict(w,30*1440)
    for(let i=0;i<30;i++)g.advance(w,1440)
    assert.deepEqual(a,w)
    assert.ok(g.validWorld(w))
    const posts=w.civic.past.map(m=>m.posted)
    assert.equal(posts.length,8)
    assert.equal(new Set(posts).size,posts.length)
    assert.ok(w.p.every(p=>p.cash>=0))
  }
})
