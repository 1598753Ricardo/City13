const test=require('node:test')
const assert=require('node:assert/strict')
for(const f of ['people','memory','election','council','justice','market','wishes','house','inquiry','rumor','model','book','dialogue'])require('../cafe/'+f+'.js')
const g=globalThis.Bay,at=g.at
function until(w,t){return g.advance(w,t-w.t)}
function disclose(w){for(const key of ['contract','bank','punch'])g.submit(w,key)}
test('real punch to disbursement, no evidence means no signature; one settlement only',()=>{
  const w=until(g.create(),at(5,17))
  const n=w.bench.pending
  assert.equal(n.worker,0)
  assert.equal(n.requested,6)
  assert.ok(g.validWorld(w))
  assert.equal(w.log.find(e=>e.id===n.clockId).t,n.in)
  assert.equal(w.log.find(e=>e.id===n.payId).t,n.out)
  until(w,at(5,21))
  const live=w.bench.live
  const saved=structuredClone(w)
  assert.equal(live.bonus,4)
  assert.equal(w.log.find(e=>e.id===live.bonusId).change,4)
  assert.equal(g.due(live),2)
  assert.ok(g.judge(w,2).length)
  assert.deepEqual(w,saved)
  disclose(w)
  const old=w.p[n.worker].cash
  assert.ok(g.judge(w,6))
  assert.equal(w.p[n.worker].cash,old)
  assert.equal(g.judge(w,2),'')
  assert.equal(w.p[n.worker].cash,old+2)
  assert.equal(w.bench.closed[0].by,'player')
  assert.ok(g.judge(w,2))
  assert.equal(w.p[n.worker].cash,old+2)
  assert.ok(g.validWorld(w))
  assert.match(g.reply(w,n.worker,'hearing').line,/补了 2 元/)
})
test('legal terms are fixed at start of day, not the time of adjudication',()=>{
  const w=until(g.create(),at(5,8))
  assert.equal(g.setRate(w,4),true)
  assert.equal(g.setRate(w,-1),false)
  assert.equal(w.bench.todayRate,2)
  until(w,at(6,17,55))
  assert.equal(w.bench.todayRate,4)
  assert.equal(w.bench.live.rate,2)
  assert.equal(g.due(w.bench.live),2)
  g.advance(w,5)
  assert.equal(w.bench.closed[0].award,2)
  assert.equal(w.bench.closed[0].by,'auto')
  until(w,at(8,21))
  assert.equal(w.bench.live.rate,4)
  assert.equal(w.bench.live.requested,16)
  assert.equal(g.due(w.bench.live),0)
  disclose(w)
  const i=w.bench.live.worker,old=w.p[i].cash
  assert.equal(g.judge(w,0),'')
  assert.equal(w.p[i].cash,old)
})
test('differing overtime rates preserve case identities but change transfers',()=>{
  const w=g.create()
  const a=g.experiment(w,at(5,21)-w.t,'rate',1)
  const b=g.experiment(w,at(5,21)-w.t,'rate',4)
  assert.equal(a.world.bench.live.worker,b.world.bench.live.worker)
  assert.equal(g.due(a.world.bench.live),1)
  assert.equal(g.due(b.world.bench.live),4)
  assert.equal(w.bench.rate,2)
  assert.equal(w.bench.live,null)
})
test('new evidence archived for eight hearings only; reject malformed amounts and identities',()=>{
  const w=g.create()
  g.advance(w,1440*30)
  assert.equal(w.bench.closed.length,8)
  assert.ok(g.validWorld(w))
  for(const mutate of [n=>n.award=-1,n=>n.seen=['x'],n=>n.peer=99,n=>n.by='unknown',n=>n.requested=999]){
    const x=structuredClone(w)
    mutate(x.bench.closed[0])
    assert.equal(g.validWorld(x),false)
  }
})
test('old council session is not rewritten when enabling hearings',()=>{
  const b=g.newBook()
  b.version=3
  for(const w of [b.slots[0].world,b.slots[0].mark]){
    until(w,at(4,11))
    w.version=3;delete w.bench
  }
  const latest=g.decode(JSON.stringify(b))
  const a=latest.slots[0].world
  assert.deepEqual(a.civic,b.slots[0].world.civic)
  assert.equal(a.bench.start,5)
  until(a,at(5,21))
  assert.ok(a.bench.live)
  assert.ok(g.validWorld(a))
})
