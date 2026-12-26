const test = require('node:test')
const assert = require('node:assert/strict')
for(const f of ['people','memory','election','council','justice','market','wishes','house','inquiry','rumor','model','book','dialogue'])require('../cafe/'+f+'.js')
const g = globalThis.Bay
test('all 20 people have a response on each topic, with no changes to the simulation',()=>{
  const w = g.create()
  for(const when of [500,g.at(2,9,5),g.at(4,15),g.at(14,10)]){
    g.advance(w,when-w.t)
    const a=structuredClone(w)
    for(const p of g.people)for(const [key,q] of g.topics){
      const r = g.reply(w,p.i,key,q)
      assert.ok(r.line.length && r.source && !r.line.includes('undefined'))
    }
    assert.deepEqual(w,a)
  }
})
test('witnesses remember their own rain observation; the other resident cannot leak it',()=>{
  const w=g.create()
  g.advance(w,g.at(2,20,40)-w.t)
  g.setRain(w,1)
  g.advance(w,20)
  assert.match(g.reply(w,g.C,'sky','第二天呢').line,/蓝伞/)
  assert.match(g.reply(w,g.A,'sky','第二天呢').line,/蓝伞/)
  assert.doesNotMatch(g.reply(w,g.L,'sky','第二天呢').line,/蓝伞|红伞/)
  assert.match(g.reply(w,g.A,'sky','第一晚呢').line,/没看到/)
  assert.match(g.reply(w,g.A,'sky','第三晚呢').line,/还没到/)
})
test('a private loan cannot be exposed by outsiders; own vote always matches the ledger',()=>{
  const w=g.create()
  assert.equal(g.topic('帮林夏垫的钱还了吗'),'loan')
  assert.match(g.reply(w,g.C,'loan').line,/12/)
  assert.doesNotMatch(g.reply(w,13,'loan').line,/12|林夏/)
  assert.equal(g.topic('你投票了吗'),'council')
  g.advance(w,g.at(4,20)-w.t)
  const m=w.civic.past[0]
  for(const p of g.people){
    assert.ok(g.reply(w,p.i,'council').line.includes(m.votes[p.i].reason))
  }
})
