// No browser or package installation required: node --test tests/city.test.cjs
const {test}=require('node:test')
const assert=require('node:assert/strict')
for(const module of ['people','memory','election','council','justice','market','wishes','house','inquiry','rumor','model','book'])require('../cafe/'+module+'.js')
const g=globalThis.Bay
const {at,C,L,A,HELPER}=g
const until=(w,t)=>g.advance(w,t-w.t)
const fresh=()=>g.create()
test('20 deterministic people, routes along real streets and repeatable state',()=>{
  const w=fresh()
  assert.equal(w.p.length,20)
  assert.deepEqual(w,fresh())
  for(const a of g.places)for(const b of g.places){
    const path=g.route(a.id,b.id)
    assert.deepEqual(path[0],g.door(a.id))
    assert.deepEqual(path.at(-1),g.door(b.id))
    for(let n=1;n<path.length;n++){
      const [x,y]=path[n-1],[u,v]=path[n]
      assert.ok((x===u&&x%4===0)||(v===y&&y%4===0))
    }
    assert.ok(g.length(path)<=32)
  }
  const a=g.predict(w,10080),b=g.predict(w,10080)
  assert.deepEqual(a,b)
  assert.deepEqual(w,fresh())
  assert.throws(()=>g.advance(w,6),RangeError)
})
test('a live loan has a separate wallet entry, a due time, and a per-person memory',()=>{
  const w=fresh(),s=w.story
  assert.equal(w.p[C].cash,86-26-12)
  assert.equal(s.slips[0].amount,12)
  assert.equal(g.today(w).cafe,12)
  until(w,at(2,8,30))
  assert.equal(w.log.at(-1).choice,'ask')
  assert.equal(s.slips.length,1)
  const p=w.p[C]
  until(w,at(2,9))
  const still=p.cash
  until(w,at(2,9,5))
  assert.equal(s.decision.choice,'collect')
  assert.equal(p.cash,still)
  const original=structuredClone(w)
  const comparison=g.compare(s.evidence)
  assert.deepEqual(comparison.map(t=>t.choice),['collect','lend','lend'])
  assert.ok(comparison.every(t=>t.cash===still&&t.t===w.t))
  assert.deepEqual(w,original)
  until(w,at(2,9,10))
  assert.equal(s.neighbor.choice,'lend')
  assert.equal(p.cash,still-12)
  assert.equal(s.slips[1].who,A)
  assert.equal(s.slips[0].paid,null)
  until(w,at(3,8,30))
  assert.equal(s.slips[0].paid,at(3,8,30))
  assert.equal(g.repay(w,1),false)
})
test('reminding Lin changes her behaviour; loan decisions also respect the rent floor',()=>{
  const w=fresh()
  assert.equal(g.remind(w),true)
  assert.equal(g.remind(w),false)
  until(w,at(2,9,5))
  assert.equal(w.story.slips[0].paid,at(2,9))
  assert.equal(w.story.decision.choice,'lend')
  assert.equal(w.story.slips[1].who,L)
  assert.equal(g.remind(w),false)
  const input={...w.story.evidence,cash:37,rent:26}
  assert.equal(g.grant(input).choice,'protect')
  assert.equal(g.grant({...input,cash:38}).choice,'lend')
})
test('memory branch changes no objective data until the decision, then cash and real receipts diverge',()=>{
  const w=fresh(),delta=at(2,9)-w.t
  const a=g.experiment(w,delta),b=g.experiment(w,delta,'memory',1)
  const test=structuredClone(b.world)
  test.story.hideNote=false
  assert.deepEqual(test,a.world)
  g.advance(a.world,5);g.advance(b.world,5)
  assert.equal(a.world.story.decision.choice,'collect')
  assert.equal(b.world.story.decision.choice,'lend')
  assert.deepEqual(a.world.story.evidence,b.world.story.evidence)
  assert.equal(a.world.p[C].cash-b.world.p[C].cash,12)
  assert.equal(b.world.story.slips[0].paid,null)
  assert.equal(g.today(b.world).cafe-g.today(a.world).cafe,12)
  assert.throws(()=>g.experiment(a.world,1440,'memory',1))
})
test('64 rain histories: precommitted target, swapped positions, witness and absent resident',()=>{
  for(let pattern=0;pattern<64;pattern++){
    const w=fresh()
    assert.equal(g.setRain(w,2),false)
    for(let d=1;d<=3;d++){
      until(w,at(d,20,40))
      const n=w.story.nights[d-1],mode=pattern>>(2*(d-1))&3
      assert.equal(n.left,d===2?1:0)
      const target=d===3?1:0
      assert.equal(n.target,target)
      assert.equal(g.setRain(w,mode),true)
      assert.equal(g.recall(w,C,d).includes('没看到'),true)
      until(w,at(d,21))
      assert.equal(g.setRain(w,0),false)
      const wet=mode===0?[]:mode===3?[0,1]:[mode===1?n.left:1-n.left]
      assert.deepEqual(n.wet,wet)
      assert.equal(n.verdict,!wet.length?'没有下雨':wet.length===2?'无法判断':wet[0]===target?'符合预期':'与约定不符')
      assert.ok(n.present.includes(C))
      if(wet.length===1)assert.match(g.recall(w,C,d),wet[0]===0?/红伞/:/蓝伞/)
      assert.doesNotMatch(g.recall(w,L,d),/红|蓝/)
      assert.equal(g.recall(w,A,d).includes('没看到'),d!==2)
    }
    assert.ok(w.story.done&&g.validWorld(w))
  }
})
test('trade affects tomorrow’s flexible shift and later income; subsidies run out without overspending',()=>{
  const w=fresh(),a=g.predict(w,1440),b=g.predict(w,1440,{close:16})
  assert.equal(a.days[0].meals,14)
  assert.equal(b.days[0].meals,0)
  assert.equal(a.p[HELPER].pay,42)
  assert.equal(b.p[HELPER].pay,0)
  const grant=g.predict(w,7*1440,{voucher:8})
  assert.ok(grant.treasury>=0)
  assert.equal(grant.treasury,360+grant.civic.received-grant.civic.spent-grant.days.reduce((sum,x)=>sum+x.subsidy,0))
  assert.deepEqual(g.predict(w,1440,{close:20}),a)
  assert.equal(g.changePolicy(w,'close',-1),false)
  assert.equal(g.changePolicy(w,'rent',26),false)
  assert.ok(g.predict(w,7*1440,{close:16}).p[HELPER].rentDue>0)
})
test('business and resident ledgers balance to the yuan over seven days',()=>{
  const w=fresh()
  g.changePolicy(w,'voucher',8)
  g.remind(w)
  for(let n=0;n<28;n++){
    const before=structuredClone(w),net=x=>x.p.reduce((s,p)=>s+p.cash,0)
    g.advance(w,360)
    const delta=k=>w.days.reduce((s,d)=>s+d[k],0)-before.days.reduce((s,d)=>s+d[k],0)
    assert.equal(net(w)-net(before),delta('wages')-delta('rent')-delta('store')-delta('cafe')+delta('subsidy')+delta('aid'))
    assert.equal(before.treasury-w.treasury,delta('subsidy')+delta('civicCost')-delta('levy'))
    for(const p of w.p){
      const amount=w.log.filter(e=>e.id>before.seq).reduce((n,e)=>n+(e.ids[0]===p.i?e.change||0:e.ids[1]===p.i?e.other||0:0),0)
      assert.equal(p.cash-before.p[p.i].cash,amount)
    }
  }
})
test('offline cap, pause, independent branch snapshots, restored memory and bad-save guard',()=>{
  const b=g.newBook(),base=b.slots[0],initial=structuredClone(base.world)
  b.slots[1]=g.slot(g.predict(initial,5,{close:16}),'分支 A')
  b.active=1
  b.paused=true
  assert.equal(g.resume(b,b.savedAt+86400000),0)
  b.paused=false
  assert.equal(g.resume(b,b.savedAt+3600000),15)
  b.away=4
  assert.equal(g.resume(b,b.savedAt+864000000),10080)
  assert.deepEqual(base.world,initial)
  assert.deepEqual(b.slots[1].world,g.predict(b.slots[1].mark,10095))
  assert.ok(g.validBook(b))
  assert.equal(b.slots[1].visit.elections,1)
  g.rewind(b.slots[1])
  assert.ok(!Object.hasOwn(b.slots[1],'visit'))
  assert.equal(b.slots[1].world.story.nights.length,0)
  assert.equal(g.validBook(JSON.parse(JSON.stringify(b))),true)
  for(const corrupt of [null,{},'bad',[],{...b,slots:[]},{...b,who:20}]){
    assert.equal(g.validBook(corrupt),false)
  }
  for(const mutate of [
    w=>w.p[0].cash=-1, w=>w.log[0].text='<img>', w=>w.story.slips[0].paid=-5,
    w=>w.story.memory=[],w=>w.story.notes=[],w=>w.p[0].trip={to:20},
    w=>w.policy.rent=-1,w=>w.days=[],w=>w.t=1
  ]){
    const copy=structuredClone(b)
    mutate(copy.slots[0].mark)
    assert.ok(!g.validBook(copy))
    const raw=JSON.stringify(copy)
    const load=g.load(()=>({getItem:()=>raw}))
    assert.ok(load.warning&&load.book.paused)
  }
})
test('long-run simulation stays bounded and every resident keeps a valid home and route',()=>{
  const w=fresh()
  for(let i=0;i<365;i++){
    if(i%30===0)g.changePolicy(w,'close',i%60?16:20)
    g.advance(w,1440)
    assert.ok(g.validWorld(w),'day '+i)
    assert.ok(w.log.length<=560)
    assert.ok(w.days.length<=14)
    for(const p of w.p)if(p.trip)assert.ok(p.trip.finish>w.t)
  }
  assert.ok(JSON.stringify(w).length<200000)
})
