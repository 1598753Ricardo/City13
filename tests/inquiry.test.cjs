const test=require('node:test')
const assert=require('node:assert/strict')
for (const f of ['people','memory','election','council','justice','market','wishes','house','inquiry','rumor','model','book','dialogue'])require('../cafe/'+f+'.js')
const g=Bay,d=g.inquiry,l=g.life

function start(w,n=3){
  const preview=structuredClone(w)
  const plan=d.available(w,n)
  assert.deepEqual(w,preview)
  assert.ok(plan)
  assert.ok(d.take(w,n,plan.places[0].id))
  const c=w.cases.current
  assert.ok(g.validWorld(w))
  return c
}
function collect(w,c,hear=true){
  for(let i=0;i<2*c.n+Number(hear);i++)assert.ok(d.inspect(w,i))
  assert.ok(g.validWorld(w))
}
function solve(w,c,walk=false){
  collect(w,c)
  d.choose(w,d.pair(c))
  assert.equal(d.submit(w,d.claimTrue(c)?1:2,walk),'solved')
  assert.ok(g.validWorld(w))
}
function travel(w,site){
  if(w.life.place!==site)assert.equal(l.move(w,site),'')
}
function meet(w,i){
  for(let k=0;k<8&&!l.here(w,i);k++){
    const p=w.p[i]
    travel(w,p.trip?.to??p.at)
    if(p.trip)g.advance(w,p.trip.finish-w.t)
  }
  assert.ok(l.here(w,i))
}

test('each case uses real occupants of a public site, with outsider testimony kept separate',()=>{
  for(const n of [3,4]){
    const w=g.create(),before=structuredClone(w)
    assert.equal(d.take(w,n,0),false)
    assert.deepEqual(w,before)
    const c=start(w,n),frozen=structuredClone(c)
    for(const i of c.group)assert.ok(w.p[i].at===c.place&&!w.p[i].trip)
    assert.ok(!c.group.includes(c.source))
    assert.notEqual(c.heardAt,c.place)
    assert.match(g.reply(w,c.source,'parcel').line,/没亲眼/)
    assert.match(g.reply(w,c.group[0],'parcel').line,/笔录/)
    assert.equal(d.take(w,n,c.place),false)
    const beforeMask=d.options(c)
    assert.ok(d.inspect(w,n*2))
    assert.equal(d.options(c),beforeMask)
    d.inspect(w,n)
    assert.equal(g.reply(w,c.group[0],'parcel').line,d.clue(c,n))
    const checkpoint=structuredClone(w)
    assert.equal(d.inspect(w,n),false)
    assert.deepEqual(w,checkpoint)
    assert.deepEqual(c.facts,frozen.facts)
    assert.deepEqual(c.group,frozen.group)
  }
})

// Independent brute-force check of the displayed facts, without reading the generated solution.
function agrees([kind,a,b,positive],s){
  switch(kind){
    case 0:return (s.tags[a]===b)===positive
    case 1:return (s.bins[a]===b)===positive
    case 2:return (s.tags[s.bins.indexOf(b)]===a)===positive
    case 3:return s.bins[a]<s.bins[b]
    case 4:return s.bins[s.tags.indexOf(a)]<s.bins[s.tags.indexOf(b)]
    case 5:return Math.abs(s.bins[b]-s.bins[a])===1
  }
  return false
}
test('1,000 three/four-person puzzles: unique answer, different layouts and no shortcut through a single source',()=>{
  const w=g.create()
  g.advance(w,60)
  for(const n of [3,4]){
    const unique=new Set(),rumors=new Set()
    assert.equal(d.universe(n).length,n===3?36:576)
    for(let i=1;i<=500;i++){
      w.seed=i*665983
      const c=d.build(w,n,n===3?4:9)
      unique.add(JSON.stringify([c.facts,c.target,c.seals]))
      rumors.add(d.claimTrue(c))
      assert.ok(d.validSet(c))
      const candidates=d.universe(n).filter(s=>c.facts.every(row=>agrees(row,s)))
      const possible=new Set(candidates.map(s=>{
        const person=s.tags.indexOf(c.target)
        return person*n+s.bins[person]
      }))
      assert.deepEqual([...possible],[d.pair(c)])
      const mask=(1<<(2*n))-1
      const proof=d.proof(c,mask)
      assert.ok(d.count(proof)>=n)
      assert.ok(d.count(d.options(c,(1<<n)-1))>1)
      assert.ok(d.count(d.options(c,mask^((1<<n)-1)))>1)
      for(let k=0;k<c.facts.length;k++){
        assert.doesNotMatch(d.clue(c,k),/undefined/)
        if(proof&(1<<k))assert.ok(d.count(d.options(c,proof^(1<<k)))>1)
        if(k>=n)assert.equal(c.facts[k][1],k-n)
      }
    }
    assert.ok(unique.size>490)
    assert.deepEqual([...rumors].sort(),[false,true])
  }
})

test('unverified guesses and pencil marks never replace evidence; errors cost time, not a second payout',()=>{
  const w=g.create()
  l.join(w,1)
  const c=start(w)
  assert.equal(d.submit(w),'empty')
  for(let i=0;i<9;i++)if(i!==d.pair(c))d.mark(w,i)
  d.choose(w,d.pair(c))
  assert.equal(d.submit(w),'short')
  collect(w,c)
  const original=w.t
  const bad=(d.pair(c)+1)%9
  d.choose(w,bad)
  assert.equal(d.submit(w),'wrong')
  assert.equal(w.t,original+15)
  for(let i=0;i<6;i++)if(c.pinned&(1<<i))d.pin(w,i)
  assert.equal(d.submit(w),'short')
  d.hint(w)
  d.choose(w,d.pair(c))
  assert.equal(d.submit(w,d.claimTrue(c)?1:2),'solved')
  assert.equal(w.cases.archive[0].stars,2)
  assert.equal(w.life.friends[c.owner],1)
  const done=structuredClone(w)
  assert.equal(d.submit(w),'invalid')
  assert.deepEqual(w,done)
})
test('catch-up delegates exactly once; restored marks and independent forks restore the investigation',()=>{
  const b=g.newBook(),s=b.slots[0],w=s.world,c=start(w,4)
  d.inspect(w,1);d.choose(w,1);d.mark(w,2)
  s.mark=structuredClone(w)
  b.slots[1]=g.slot(structuredClone(w),'平行调查')
  const original=structuredClone(b)
  const roundtrip=g.decode(JSON.stringify(b))
  assert.deepEqual(roundtrip,original)
  b.away=4
  g.resume(b,b.savedAt+10*86400000)
  assert.equal(w.cases.archive.length,1)
  assert.equal(w.cases.archive[0].ended,c.deadline)
  assert.equal(w.cases.archive[0].outcome,'timeout')
  assert.deepEqual(b.slots[1].world,original.slots[1].world)
  assert.equal(w.cases.current,null)
  g.rewind(s)
  assert.deepEqual(s.world,original.slots[0].world)
  assert.ok(g.validBook(b))
})
test('personal return checks pickup, presence, affordability and never duplicates cash',()=>{
  const w=g.create(),c=start(w)
  solve(w,c,true)
  const archived=w.cases.archive[0]
  assert.equal(d.pending(w),archived)
  assert.equal(d.available(w,3),null)
  assert.equal(d.pickup(w),false)
  l.join(w,0)
  assert.equal(d.pickup(w),false)
  travel(w,c.place)
  assert.equal(d.pickup(w),true)
  assert.equal(d.pickup(w),false)
  assert.equal(d.deliver(w,'gift'),false)
  meet(w,c.owner)
  const p=w.p[c.owner]
  p.cash=0
  assert.equal(d.deliver(w,'tip'),false)
  p.cash=100
  const gift=structuredClone(w)
  assert.ok(d.deliver(gift,'gift'))
  assert.equal(gift.life.friends[c.owner],3)
  assert.equal(gift.life.cash,38)
  const total=p.cash+w.life.cash
  assert.ok(d.deliver(w,'tip'))
  assert.equal(p.cash+w.life.cash,total)
  assert.equal(w.life.cash,50)
  assert.equal(d.deliver(w,'tip'),false)
  assert.equal(d.pending(w),null)
  assert.ok(g.validWorld(w))
})
test('500 disputed cases: independently enumerate all 108 hypotheses including the mistaken witness',()=>{
  const w=g.create()
  for(let i=1;i<=500;i++){
    w.seed=731*i
    const c=d.build(w,3,4,true)
    const valid=new Set()
    for(const s of d.universe(3))for(let j=0;j<3;j++){
      if(c.facts.every((row,k)=>agrees(row,s)===(k!==j+3))){
        const p=s.tags.indexOf(c.target)
        valid.add([p,s.bins[p],j].join('/'))
      }
    }
    assert.deepEqual([...valid],[[c.tags.indexOf(c.target),d.pair(c)%3,c.fault].join('/')])
    assert.ok(d.validSet(c))
  }
})
test('a disputed file needs all witness statements and the correct mistaken witness',()=>{
  const w=g.create()
  assert.ok(d.take(w,3,4,true))
  const c=w.cases.current
  collect(w,c)
  d.choose(w,d.pair(c))
  assert.equal(d.submit(w),'empty')
  c.flag=(c.fault+1)%3
  d.pin(w,4)
  assert.equal(d.submit(w),'short')
  d.pin(w,4)
  assert.equal(d.submit(w),'wrong')
  assert.ok(g.validWorld(w))
  c.flag=c.fault
  assert.equal(d.submit(w,d.claimTrue(c)?1:2),'solved')
  assert.equal(w.cases.archive[0].stars,2)
  assert.ok(g.validWorld(w))
})
test('automated courier, history limit and new cases stay reproducible',()=>{
  const w=g.create(),c=start(w)
  solve(w,c,true)
  const x=structuredClone(w)
  g.advance(w,d.pending(w).delivery.due-w.t)
  assert.equal(d.pending(w),null)
  assert.equal(w.cases.archive[0].delivery.method,'post')
  assert.equal(g.predict(x,w.t-x.t).cases.archive[0].delivery.method,'post')
  for(let k=0;k<14;k++){
    const item=start(w,k%2?4:3)
    solve(w,item)
  }
  assert.equal(w.cases.archive.length,10)
  assert.equal(w.cases.perfect,15)
  assert.equal(w.cases.stars,45)
  assert.ok(g.validWorld(w))
})
test('tampered seals, lockers, witnesses, saved costs and impossible proof are rejected',()=>{
  const b=g.newBook(),c=start(b.slots[0].world)
  d.inspect(b.slots[0].world,0)
  for(const mutate of [r=>r.tags=[0,0,0],r=>r.bins[1]=-1,r=>r.facts[0][3]=!r.facts[0][3],
    r=>r.group[0]=r.source,r=>r.pinned=3,r=>r.notes[0].t=r.started,r=>r.pick=900,r=>r.place=400]){
    const x=structuredClone(b)
    mutate(x.slots[0].world.cases.current)
    assert.ok(!g.validBook(x))
  }
  assert.ok(d.close(b.slots[0].world,'returned'))
  assert.ok(g.validBook(b))
  const old=g.newBook()
  old.version=8
  for(const w of [old.slots[0].world,old.slots[0].mark]){
    w.version=8;delete w.cases
  }
  assert.ok(g.validBook(g.decode(JSON.stringify(old))))
})
