const test=require('node:test')
const assert=require('node:assert/strict')
for(const f of ['people','memory','election','council','justice','market','wishes','house','inquiry','rumor','model','book','dialogue'])require('../cafe/'+f+'.js')
const g=globalThis.Bay,l=g.life,h=g.housing
const ok=x=>assert.equal(x,'')
function resident(id=4,origin=2){
  const w=g.create()
  l.join(w,origin)
  for(let i=0;i<6&&!l.here(w,id);i++){
    const p=w.p[id],dest=p.trip?.to??p.at
    if(dest!==w.life.place)ok(l.move(w,dest))
    if(p.trip)g.advance(w,p.trip.finish-w.t)
  }
  ok(l.greet(w,id))
  return w
}
function share(i=4){
  const w=resident(i)
  ok(h.sign(w,i))
  const k=g.people[i].home
  if(k!==w.life.place)ok(l.move(w,k))
  return w
}
function till(w,t){return g.advance(w,t-w.t)}

test('signing requires contact, mutual arrangements need trust, and previews have no effects',()=>{
  const w=g.create()
  l.join(w,1)
  assert.ok(h.sign(w,4))
  ok(l.greet(w,4))
  assert.ok(h.sign(w,4,2))
  assert.ok(h.sign(w,4,1,2))
  const old=structuredClone(w)
  const trial=h.simulate(w,4,0,0)
  assert.deepEqual(w,old)
  ok(h.sign(w,4))
  assert.equal(w.life.cash,26)
  assert.equal(h.active(w).deposit,12)
  assert.ok(h.sign(w,8))
  till(w,g.at(4,6))
  assert.equal(h.active(w),null)
  assert.equal(w.life.house.debt,13)
  assert.equal(trial.owe,w.life.house.debt)
  assert.equal(trial.theirs,w.p[4].cash)
  assert.equal(trial.cash,w.life.cash)
  assert.equal(trial.spent,38)
  assert.equal(trial.beforeCash,till(old,g.at(4,6)).p[4].cash)
  assert.ok(h.payDebt(w))
  till(w,g.at(4,7))
  ok(l.move(w,4)); ok(l.trade(w,2,true));ok(h.payDebt(w))
  assert.equal(w.life.cash,7)
  assert.equal(w.life.house.debt,0)
  assert.ok(g.validWorld(w))
})

test('all 20 housemates can come home from work, cannot also buy dinner, and still attend earlier appointments',()=>{
  for(const p of g.people){
    const w=share(p.i)
    ok(h.cook(w))
    assert.ok(h.cook(w))
    ok(h.waitDinner(w))
    assert.equal(w.p[p.i].at,p.home,p.name)
    assert.ok(!w.p[p.i].trip)
    assert.equal(w.p[p.i].dinner,'家常饭')
    assert.ok(h.active(w).meals[0].shared)
    assert.equal(w.log.filter(e=>e.kind==='meal'&&e.ids[0]===p.i).length,1)
    assert.equal(g.today(w).groceries,8)
    assert.ok(g.validWorld(w))
    till(w,g.at(1,21))
    assert.ok(w.story.nights[0].present.includes(g.C))
    assert.ok(g.validWorld(w))
  }
})
test('same cooking plan differs when the player is away; only shared meals unlock reciprocal invitations',()=>{
  const w=share()
  ok(h.cook(w))
  const away=structuredClone(w)
  ok(l.move(away,g.PARK))
  ok(h.waitDinner(w))
  assert.ok(h.waitDinner(away))
  till(away,w.t)
  assert.equal(h.active(away).meals[0].shared,false)
  assert.equal(w.life.friends[4]-away.life.friends[4],2)
  ok(h.sleep(w));ok(h.sleep(away))
  assert.ok(h.active(w).ready?.guest)
  assert.equal(h.active(away).ready,null)
  assert.equal(away.p[4].cash-w.p[4].cash,8)
  assert.equal(g.today(w).store-g.today(away).store,8)
})
test('roommate can fund player shortage only when agreed, cash and deposit are never counted twice',()=>{
  for(const plan of [0,1,2])for(const policy of [0,1,2])for(const rent of [18,26,34]){
    const w=resident(),a=w.life,p=w.p[4]
    a.friends[4]=4
    ok(h.sign(w,4,plan,policy))
    g.changePolicy(w,'rent',rent)
    for(let i=1;i<=3;i++){
      till(w,g.at(i+1,5,55))
      a.cash=i===1?2:31
      p.cash=i===2?0:100
      const lease=h.active(w),deposit=lease.deposit
      const b=h.forecast(w),old=a.cash+p.cash+deposit
      const oldEntry=g.today(w).rent
      assert.equal(b.base,rent)
      assert.equal(b.plan,plan)
      assert.ok(b.receive<=12&&b.help<=12)
      if(policy===0)assert.equal(b.receive+b.help,0)
      if(policy===1)assert.equal(b.receive,0)
      g.advance(w,5)
      const paid=b.own+b.paid+b.deposit+b.receive+b.help
      assert.equal(old-(a.cash+p.cash+(h.active(w)?.deposit??0)),paid)
      assert.equal(g.today(w).visitorRent,b.own+b.help+b.deposit)
      assert.equal(g.today(w).rent-oldEntry,w.log.filter(e=>e.t===w.t&&e.kind==='rent').reduce((sum,e)=>sum-e.change,0)+g.today(w).visitorRent)
      assert.equal(a.house.debt,b.playerDebt)
      assert.equal(p.rentDue,b.ownerDebt)
      assert.ok(g.validWorld(w))
    }
    assert.equal(a.house.total,1)
    assert.equal(h.active(w),null)
  }
})
test('one meal, one activity, furnishing choices and souvenirs persist through the third settlement',()=>{
  const w=share()
  w.life.cash=140
  w.life.items[0]=1
  ok(h.furnish(w,'box','build'))
  assert.equal(w.life.items[0],0)
  assert.equal(h.mealCost(w),4)
  ok(h.furnish(w,'table','buy'))
  assert.equal(h.mealCost(w),8)
  const old=w.life.cash
  ok(h.furnish(w,'box','place'))
  assert.equal(w.life.cash,old)
  ok(h.furnish(w,'curtain','buy'))
  for(let i=0;i<3;i++){
    ok(h.tidy(w))
    assert.ok(h.tidy(w))
    if(!h.active(w).ready)ok(h.cook(w))
    ok(h.waitDinner(w))
    ok(h.evening(w,i))
    assert.ok(h.evening(w,i))
    ok(h.sleep(w))
    assert.equal(w.life.energy,12)
    assert.ok(g.validWorld(w))
  }
  const first=w.life.house.past[0]
  assert.deepEqual(h.stampCount(first),[true,true,true])
  assert.equal(first.refund,12)
  assert.equal(w.life.house.albums.length,1)
  assert.deepEqual(first.decor,['box','curtain',null])
  assert.equal(first.meals[2].choice,2)
  assert.ok(w.log.some(e=>e.kind==='neighborHelp'))
})
test('a lost shift can be cushioned by a desk and a paid partnership; freebies do not cut the cart twice',()=>{
  const w=share(g.HELPER)
  const p=w.p[g.HELPER]
  g.changePolicy(w,'close',16)
  w.life.items[1]=1
  ok(h.furnish(w,'desk','build'))
  ok(h.cook(w));ok(h.waitDinner(w))
  ok(h.evening(w,3))
  const a=w.life.house
  till(w,g.at(2,14,55));assert.equal(p.pay,0)
  const before=p.cash
  g.advance(w,5)
  assert.equal(p.cash,before+6)
  const cartFunds=w.market.cash
  assert.ok(g.cart.begin(w,{site:4,price:12,stock:9,gifts:1}))
  assert.equal(w.market.live.partner,6)
  g.cart.auto(w)
  const row=w.market.nights[0]
  assert.equal(a.team.paid,(row.tickets.length-row.free)*2)
  assert.equal(row.cost,9*5+6+a.team.paid)
  assert.equal(w.market.cash,cartFunds+row.income-row.cost)
  assert.ok(g.validWorld(w))
  assert.ok(g.cart.begin(w,{site:4,price:12,stock:6}))
  assert.equal(w.market.live.partner,null)
})
test('copied, migrated, resumed and rewound households stay independent and reject corrupt records',()=>{
  const b=g.newBook()
  b.slots[0].world=share()
  const s=b.slots[0]
  s.mark=structuredClone(s.world)
  b.slots[1]=structuredClone(s)
  ok(h.cook(s.world))
  const a=structuredClone(b)
  assert.deepEqual(g.decode(JSON.stringify(b)),a)
  b.away=4;b.who=4
  g.resume(b,b.savedAt+7*86400000)
  assert.ok(g.validBook(b))
  assert.equal(s.world.life.house.total,1)
  assert.ok(b.slots[1].world.life.house.lease)
  assert.ok(!b.slots[1].world.life.house.lease.ready)
  for(const damage of [row=>row.refund=100,row=>row.bills[1].own++,row=>row.meals[0].cost=900,row=>row.decor[0]='<x>']){
    const fault=structuredClone(b)
    damage(fault.slots[0].world.life.house.past[0])
    assert.ok(!g.validBook(fault))
  }
  g.rewind(s)
  assert.deepEqual(s.world,b.slots[1].world)
  b.version=7
  for(const x of b.slots.filter(Boolean))for(const y of [x.world,x.mark]){
    y.version=7
    delete y.life.house
  }
  const latest=g.decode(JSON.stringify(b))
  assert.equal(latest.version,10)
  assert.equal(latest.slots[0].world.life.cash,b.slots[0].world.life.cash)
  assert.deepEqual(latest.slots[0].world.life.house,h.fresh())
})
