const test=require('node:test')
const assert=require('node:assert/strict')
for(const f of ['people','memory','election','council','justice','market','wishes','house','inquiry','rumor','model','book','dialogue'])require('../cafe/'+f+'.js')
const g=Bay,d=g.inquiry,a=g.airwaves
function launch(w,file=0){
  assert.equal(a.launch(w,file),true)
  assert.equal(g.validWorld(w),true)
  return w.air.current
}
function trace(w){
  const r=w.air.current
  while(r.verifiedAt===null){
    assert.ok(a.interview(w,a.currentSpeaker(r)))
    assert.ok(g.validWorld(w))
  }
}
function finish(w){
  const r=w.air.current
  assert.ok(a.jump(w,2880))
  assert.equal(w.t,r.end)
  assert.equal(w.air.current,null)
  assert.equal(w.air.past[0],r)
  assert.ok(g.validWorld(w))
  return r.result
}
test('opening and control group leave the clock, daily spending and RNG alone',()=>{
  const w=g.create(),before=structuredClone(w)
  assert.deepEqual(a.opening(w),{time:500,place:4})
  assert.equal(a.opening(w,true).time,w.civic.next)
  assert.deepEqual(w,before)
  const r=launch(w)
  assert.equal(w.t,500)
  assert.equal(w.seed,before.seed)
  assert.deepEqual(w.days,before.days)
  assert.deepEqual(r.log.map(e=>e.to),[15,0,11])
  for(const e of r.log)assert.equal(w.p[e.to].at,4)
  assert.match(g.reply(w,11,'radio').source,/沈青/)
  assert.match(g.reply(w,6,'radio').line,/没听说/)
  assert.equal(a.launch(w),false)
  assert.equal(a.call(w,6),false)
  assert.equal(a.post(w,4),false)
  assert.deepEqual(finish(w),r.baseline)
  assert.equal(r.result.avoided,12)
  assert.equal(r.result.meals,20)
})
test('wrong lead costs time, proof and calls are limited, targeted notices change real meals',()=>{
  const w=g.create(),r=launch(w)
  assert.equal(a.interview(w,11),true)
  const wrong=a.choices(r).find(i=>i!==0)
  assert.equal(a.interview(w,wrong),false)
  assert.equal(w.t,530)
  assert.deepEqual(r.traced,[11])
  assert.equal(a.currentSpeaker(r),0)
  trace(w)
  assert.equal(a.post(w,0),false)
  assert.ok(a.post(w,4))
  assert.equal(r.posters[0].until,w.t+360)
  assert.equal(a.post(w,4),false)
  assert.equal(a.call(w,11),false)
  assert.ok(a.call(w,6))
  assert.equal(a.call(w,1),false)
  assert.equal(r.contacts,0)
  assert.match(g.reply(w,6,'radio').line,/没有涨/)
  assert.match(g.reply(w,0,'radio').source,/公告栏/)
  const result=finish(w)
  assert.equal(result.avoided,0)
  assert.equal(result.meals,31)
  assert.equal(result.stars,3)
  assert.equal(w.air.stars,3)
  assert.equal(a.jump(w,60),false)
  assert.equal(w.days.reduce((sum,d)=>sum+d.meals,0),31)
})
test('same broadcast forks safely, preserves marks and compares two different strategies',()=>{
  const b=g.newBook(),w=b.slots[0].world
  assert.equal(a.split(b),-1)
  const r=launch(w)
  trace(w)
  const before=structuredClone(b.slots[0].mark)
  assert.equal(a.split(b),1)
  const other=b.slots[1].world
  assert.deepEqual(w,other)
  assert.deepEqual(before,b.slots[0].mark)
  assert.equal(a.split(b),2)
  assert.equal(a.split(b),-1)
  assert.equal(b.active,0)
  a.post(w,4);a.call(w,6)
  assert.equal(finish(w).meals,31)
  assert.equal(other.t,545)
  assert.equal(other.air.current.contacts,3)
  a.post(other,5);a.call(other,6)
  assert.equal(finish(other).meals,22)
  assert.equal(a.parallels(b,r)[0].other.result.avoided,9)
  const loaded=g.decode(JSON.stringify(b))
  assert.deepEqual(loaded,JSON.parse(JSON.stringify(b)))
  g.rewind(loaded.slots[1])
  assert.equal(loaded.slots[1].world.air.current.verifiedAt,545)
  assert.ok(g.validBook(loaded))
})
test('a lost item connects the actual witness, claim and receipt to a single follow-up even after archive rollover',()=>{
  const w=g.create()
  assert.equal(a.launch(w,1),false)
  assert.ok(d.take(w,3,4))
  const c=w.cases.current
  for(let i=0;i<=6;i++)d.inspect(w,i)
  d.choose(w,d.pair(c))
  assert.equal(d.submit(w,d.claimTrue(c)?1:2),'solved')
  const r=launch(w,c.serial)
  assert.equal(r.caller,c.source)
  assert.equal(r.actual,c.group[c.tags.indexOf(c.target)])
  assert.equal(r.target,c.group[c.claim])
  assert.notEqual(r.target,r.actual)
  trace(w);a.call(w,r.target)
  assert.equal(finish(w).stars,3)
  assert.equal(r.result.avoided,0)
  for(let i=0;i<5;i++){launch(w);finish(w)}
  assert.equal(w.air.past.length,5)
  assert.equal(a.launch(w,c.serial),false)
})
test('civic rumours affect individual ballots only before the vote and never levy an extra fee',()=>{
  const w=g.create(),r=launch(w,-1)
  assert.equal(w.t,g.at(4,8))
  assert.equal(r.target,w.civic.session.author)
  assert.equal(r.motion.kind,w.civic.session.kind)
  const late=structuredClone(w)
  trace(w);a.post(w,4)
  g.advance(w,r.motion.vote-w.t)
  const actual=w.civic.past[0]
  assert.equal(actual.yes,14)
  assert.equal(r.baseline.poll.yes,12)
  assert.equal(w.civic.spent,actual.cost)
  assert.equal(actual.votes[8].value,1)
  assert.equal(finish(w).poll.votes[8],1)
  g.advance(late,r.motion.vote-late.t)
  assert.equal(late.civic.past[0].votes[8].value,-1)
  assert.match(late.civic.past[0].votes[8].reason,/8 元/)
  trace(late);a.call(late,8)
  assert.deepEqual(finish(late).poll,r.baseline.poll)
})
test('day seven: a timely correction changes whether the reading night is funded and attended',()=>{
  const w=g.create()
  g.advance(w,g.at(7,8)-w.t)
  const r=launch(w,-1)
  assert.equal(r.motion.kind,'fair')
  trace(w)
  const current=structuredClone(w),visits=a.forecast(w)
  assert.deepEqual(w,current)
  assert.ok(visits[4].length>=3)
  for(const guests of Object.values(visits))assert.equal(new Set(guests.map(x=>x.i)).size,guests.length)
  a.post(w,r.origin)
  a.call(w,r.target)
  const poll=finish(w).poll
  assert.equal(r.baseline.poll.yes,3)
  assert.equal(r.baseline.poll.impact,0)
  assert.equal(r.baseline.poll.spent,0)
  assert.equal(poll.yes,11)
  assert.equal(poll.spent,64)
  assert.equal(poll.impact,10)
  assert.equal(poll.impact,w.days.find(d=>d.day===8).readers)
})
test('all contacts happen between co-located awake residents and proof has limited reach',()=>{
  for(let i=1;i<=10;i++){
    const w=g.create(1313*i)
    g.advance(w,i*60)
    const r=launch(w,i%3===0?-1:0)
    if(i%2){trace(w);a.call(w,6)}
    const shown=new Set()
    while(w.air.current){
      const n=r.log.length
      g.advance(w,5)
      if(n===r.log.length)continue
      assert.ok(a.valid(w))
      for(const e of r.log.slice(n)){
        if(e.via!==1)continue
        for(const k of [e.from,e.to]){
          assert.equal(w.p[k].at,e.place)
          assert.equal(w.p[k].trip,null)
          assert.notEqual(w.p[k].action,'睡觉')
        }
        if(e.verified){
          const key=g.day(e.t)+'-'+e.from
          assert.notEqual(r.checked[e.from].via,1)
          assert.ok(!shown.has(key))
          shown.add(key)
        }
      }
    }
    assert.ok(g.validWorld(w))
  }
})
test('v9 timelines migrate independently and inconsistent broadcast records fail closed',()=>{
  const b=g.newBook()
  b.version=9
  b.slots[1]=g.slot(g.create(109),'另一座城')
  for(const s of b.slots.filter(Boolean))for(const w of [s.world,s.mark]){
    delete w.air;w.version=9
  }
  const book=g.decode(JSON.stringify(b))
  const w=book.slots[0].world
  launch(w);trace(w);a.post(w,4)
  assert.equal(book.slots[1].world.air.serial,0)
  assert.deepEqual(g.decode(JSON.stringify(book)),book)
  for(const corrupt of [r=>r.log[0].to=50,r=>r.contacts=3,r=>r.heard[0].from=1,r=>r.checked[0]=null,
    r=>r.log.reverse(),r=>r.traced.pop(),r=>r.baseline.meals=-3,r=>r.posters[0].until+=5]){
    const copy=structuredClone(book)
    corrupt(copy.slots[0].world.air.current)
    assert.throws(()=>g.decode(JSON.stringify(copy)))
  }
})
