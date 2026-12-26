const test = require('node:test')
const assert = require('node:assert/strict')
for (const f of ['people','memory','election','council','justice','market','wishes','house','inquiry','rumor','model','book','dialogue']) require('../cafe/'+f+'.js')
const g = globalThis.Bay
const {at,day,election} = g
const until=(w,t)=>g.advance(w,t-w.t)
const seven=(policy={})=>g.predict(g.create(),10080,policy)

test('first tally is a snapshot of 20 individual ballots, exactly at 23:55',()=>{
  const w=until(g.create(),at(7,23,50))
  assert.equal(w.week.count,0)
  assert.ok(g.validWorld(w))
  const facts=w.p.map(p=>election.vote(w,p.i))
  g.advance(w,5)
  const r=w.week.archive[0]
  assert.equal(r.t,w.t)
  assert.equal(r.series.length,7)
  assert.deepEqual(r.votes,facts)
  assert.equal(r.tally.reduce((x,y)=>x+y),20)
  assert.equal(w.week.next,at(14,23,55))
  assert.ok(w.week.facts.every(f=>f.meet===0&&f.closed===0))
  assert.ok(g.validWorld(w))
  const copy=structuredClone(facts)
  g.advance(w,4*1440)
  assert.deepEqual(r.votes,copy)
  assert.equal(r.status,'passed')
  assert.ok(r.decided>=r.posted)
  assert.deepEqual(w.civic.past.find(m=>m.posted===r.posted).votes.filter(v=>v.value===1).length,r.yes)
  assert.ok(g.reply(w,0,'election').line.includes(election.describe(0,copy[0])))
})

test('only the closing hour changes in the comparison, city remains unchanged',()=>{
  const w=g.create(),snapshot=structuredClone(w)
  const a=g.experiment(w,10080).world.week.archive[0]
  const same=g.experiment(w,10080,'close',20).world.week.archive[0]
  const b=g.experiment(w,10080,'close',16).world.week.archive[0]
  assert.deepEqual(a,same)
  assert.deepEqual(election.changedVotes(a,same),[])
  assert.deepEqual(a.tally,[1,8,11])
  assert.deepEqual(b.tally,[18,2,0])
  const changed=election.changedVotes(a,b)
  assert.equal(changed.length,17)
  assert.ok(changed.includes(0))
  assert.equal(b.votes[0].closed,2)
  assert.equal(b.votes[0].detour,2)
  assert.equal(election.name(b.votes[0].choice),'温言')
  assert.notEqual(a.votes[0].choice,b.votes[0].choice)
  assert.deepEqual(w,snapshot)
})
test('different lived conditions can elect any candidate, with deterministic tie breaks',()=>{
  assert.equal(election.name(seven().week.archive[0].winner),'林夏')
  assert.equal(election.name(seven({close:16}).week.archive[0].winner),'温言')
  assert.equal(election.name(seven({rent:34}).week.archive[0].winner),'阿敏')
  assert.equal(election.rank([9,9,2],0),0)
  assert.equal(election.rank([9,9,2],1),1)
  assert.equal(election.rank([9,9,2],2),0)
})
test('all 20 return summaries reconcile despite journal pruning and never alter simulation results',()=>{
  for(const who of g.people){
    const b=g.newBook(),slot=b.slots[0]
    b.who=who.i
    b.away=4
    g.changePolicy(slot.world,'close',16+who.i%9)
    g.changePolicy(slot.world,'voucher',who.i%2*4)
    const expected=g.predict(slot.world,10080)
    g.resume(b,b.savedAt+8*86400000)
    assert.deepEqual(slot.world,expected)
    assert.equal(slot.visit.who,who.i)
    assert.equal(slot.visit.closing,slot.world.p[who.i].cash)
    assert.ok(g.validBook(b))
    slot.visit.spent++
    assert.equal(g.validBook(b),false)
  }
})
test('winning does not spend funds, appropriation requires a separate vote',()=>{
  const w=seven({close:16}),r=w.week.archive[0]
  assert.equal(r.status,'waiting')
  assert.equal(r.spent,0)
  until(w,at(10,8))
  assert.equal(r.status,'proposed')
  assert.equal(w.civic.session.author,g.HELPER)
  assert.equal(w.civic.session.kind,'late')
  g.selectPlan(w,1)
  until(w,at(10,19,25))
  const treasury=w.treasury
  g.advance(w,5)
  assert.equal(r.spent,18)
  assert.equal(r.option,1)
  assert.equal(w.treasury,treasury-18)
  assert.equal(r.status,'passed')
  assert.equal(g.closing(w),16)
  until(w,at(11,8))
  assert.equal(g.closing(w),21)
  assert.equal(w.policy.close,16)
  assert.ok(g.validWorld(w))
})
test('unneeded mandates and insufficient budgets never spend the treasury twice',()=>{
  const w=seven({close:16})
  g.changePolicy(w,'close',22)
  until(w,at(10,20))
  assert.equal(w.week.archive[0].status,'unneeded')
  assert.equal(w.week.archive[0].spent,0)
  const other=seven({voucher:8})
  until(other,at(10,20))
  assert.equal(other.week.archive[0].status,'rejected')
  assert.equal(other.week.archive[0].spent,0)
})
test('v0.4 state upgrades without retroactive ballots, including marked worlds and old civic records',()=>{
  const old=g.newBook()
  old.version=4
  for(const w of [old.slots[0].world,old.slots[0].mark]){
    w.version=4
    until(w,at(5,22))
    delete w.week
  }
  const upgraded=g.decode(JSON.stringify(old))
  assert.ok(g.validBook(upgraded))
  for(const field of ['world','mark']){
    const w=upgraded.slots[0][field]
    assert.deepEqual(w.bench,old.slots[0][field].bench)
    assert.deepEqual(w.civic,old.slots[0][field].civic)
    assert.equal(w.week.count,0)
    until(w,w.week.next)
    assert.equal(w.week.count,1)
    assert.ok(g.validWorld(w))
  }
})
test('weeklies survive long sessions with bounded archives and reject damaged data',()=>{
  const w=seven()
  for(let j=0;j<6;j++)g.advance(w,1440*28)
  assert.equal(w.week.archive.length,6)
  assert.equal(day(w.week.archive[0].t),175)
  assert.ok(g.validWorld(w))
  for(const mutate of [r=>r.winner=3,r=>r.votes[0].choice=7,r=>r.votes.pop(),r=>r.tally[0]++,
    r=>r.series[0][0]=-4,r=>r.status='<div>',r=>r.votes[3].ties=[0,1,'hi']]){
    const copy=structuredClone(w)
    mutate(copy.week.archive[0])
    assert.equal(g.validWorld(copy),false)
  }
})
