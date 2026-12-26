const {test}=require('node:test')
const assert=require('node:assert/strict')
for(const f of ['people','memory','election','council','justice','market','wishes','house','inquiry','rumor','model','book','dialogue'])require('../cafe/'+f+'.js')
const g=Bay,c=g.cart,base={site:4,price:12,stock:6,gifts:0}
const balance=w=>w.p.reduce((sum,p)=>sum+p.cash,0)
function serve(w,wrong=false){
  const o=c.queue(w.market.live)[0]
  const dish=c.recipes[(o.dish+Number(wrong))%c.recipes.length]
  for(const j of dish.parts)assert.ok(c.prepare(w,j))
  assert.equal(c.serve(w,o.id),wrong?'wrong':'served')
}
function night(w,changes={},auto=false){
  assert.ok(c.begin(w,{...base,...changes}))
  if(auto)c.auto(w)
  else{
    c.next(w)
    for(let j=0;w.market.live&&j<20;j++)serve(w)
  }
  assert.ok(!w.market.live)
  assert.ok(g.validWorld(w))
  return w.market.nights.at(-1)
}
function fullWeek(w){
  for(let i=0;i<7;i++)night(w,{stock:i===0?6:i===6?12:8,price:i===6?8:12,gifts:i===2?1:0})
  return w.market
}
test('first night uses actual residents, every transfer matches customer and shop ledgers',()=>{
  const w=g.create(),start=balance(w),dawn=g.today(w),previous=dawn.wages-dawn.cafe-dawn.store
  const n=night(w)
  assert.equal(n.income-n.cost,52)
  assert.equal(n.met,true)
  assert.equal(n.manual,6)
  assert.equal(n.baseline,14)
  assert.equal(n.meals,8)
  assert.equal(w.market.cash,124)
  assert.equal(w.t,g.at(1,20,35))
  const d=g.today(w)
  assert.equal(start+d.wages-d.cafe-d.store-previous-n.income,balance(w))
  const payments=w.log.filter(e=>e.cart)
  assert.equal(payments.length,n.tickets.length)
  assert.equal(payments.reduce((a,e)=>a-e.change,0),n.income)
  for(const o of n.tickets)assert.equal(w.log.filter(e=>e.kind==='meal'&&e.ids[0]===o.id).length,1)
})
test('larger stock takes a real shift from the café; forecast agrees with tomorrow',()=>{
  const a=g.create(),b=g.create()
  const x=night(a),y=night(b,{stock:8})
  assert.equal(y.meals,6)
  assert.equal(y.met,false)
  assert.equal(y.income-y.cost-(x.income-x.cost),16)
  g.advance(a,240);g.advance(b,240)
  assert.equal(a.p[g.HELPER].pay,42)
  assert.equal(b.p[g.HELPER].pay,21)
  assert.equal(g.shiftHours(y.meals),g.today(b).shift)
})
test('wrong ingredients, refunds, impatient guests and referrals do not double bill',()=>{
  const w=g.create()
  c.begin(w,base);c.next(w)
  const id=c.queue(w.market.live)[0].id
  const cash=w.p[id].cash
  assert.equal(c.prepare(w,3),false)
  assert.equal(c.serve(w,id),false)
  serve(w,true)
  assert.equal(w.market.live.waste,1)
  assert.equal(w.p[id].cash,cash)
  assert.ok(c.refer(w,id))
  assert.equal(c.refer(w,id),false)
  assert.equal(w.p[id].cash,cash-18)
  assert.equal(w.p[id].dinner,'套餐')
  g.advance(w,55)
  assert.ok(w.market.live.missed>0)
  c.auto(w)
  assert.ok(g.validWorld(w))
  assert.equal(w.log.filter(e=>e.kind==='meal'&&e.ids[0]===id).length,1)
  const closed=g.create()
  g.changePolicy(closed,'close',16)
  c.begin(closed,base);c.next(closed)
  assert.equal(c.refer(closed,c.queue(closed.market.live)[0].id),false)
})
test('live save restores prepared food, customers, and exact outcomes',()=>{
  const b=g.newBook(),w=b.slots[0].world
  c.begin(w,base);c.next(w);c.prepare(w,1)
  const b2=g.decode(JSON.stringify(b))
  assert.deepEqual(b2,b)
  const other=b2.slots[0].world
  c.auto(w);c.auto(other)
  assert.deepEqual(w,other)
  assert.equal(w.market.nights[0].tips,0)
  g.rewind(b.slots[0])
  assert.equal(b.slots[0].world.market.nights.length,0)
  for(const mutate of [n=>n.price=100,n=>n.income++,n=>n.site=27,n=>n.tickets[0].id=300]){
    const broken=structuredClone(b2)
    mutate(broken.slots[0].world.market.nights[0])
    assert.equal(g.validBook(broken),false)
  }
})
test('a regular asks for a previous real meal; remembering it saves a five-minute lookup',()=>{
  const w=g.create()
  night(w);night(w)
  c.begin(w,{...base,stock:8})
  c.next(w)
  const customer=c.queue(w.market.live)[0],i=customer.id
  assert.equal(customer.usual,true)
  assert.equal(w.market.nights.at(-1).tickets.find(t=>t.id===i).dish,customer.dish)
  assert.ok(g.reply(w,i,'cart').line.includes('2 次'))
  const copy=structuredClone(w)
  assert.ok(c.recall(copy,i))
  assert.equal(copy.t,w.t+5)
  assert.equal(c.recall(copy,i),false)
  serve(copy)
  serve(w)
  assert.equal(w.market.live.tickets[0].remembered,true)
  assert.equal(copy.market.live.tickets[0].remembered,false)
  assert.ok(g.validWorld(w)&&g.validWorld(copy))
})
test('equipment and retained ingredients, closed nights and low capital',()=>{
  const w=g.create()
  assert.ok(c.buy(w,'ice'))
  assert.equal(c.buy(w,'ice'),false)
  assert.equal(c.buy(w,'stove'),true)
  assert.equal(c.buy(w,'light'),false)
  assert.equal(c.begin(w,base),false)
  const a=g.create()
  c.buy(a,'ice')
  const n=night(a,{site:12,price:16,stock:6})
  assert.equal(n.tickets.length,0)
  assert.equal(n.carry,3)
  assert.equal(c.estimate(a,4,3).cost,6)
  night(a,{stock:3})
  assert.equal(a.market.nights[1].cost,6)
  const bad=g.create()
  night(bad,{site:12,price:16,stock:12})
  assert.equal(c.finish(bad.market),'broke')
  assert.ok(c.newSeason(bad))
  assert.equal(bad.market.cash,72)
})
test('seven-night goals unlock a lasting stall; public time, pauses and offline operation agree',()=>{
  const b=g.newBook(),w=b.slots[0].world
  assert.equal(c.contract(w,base),false)
  const s=fullWeek(w)
  assert.equal(s.wins,1)
  assert.ok(s.nights[2].free>0)
  assert.equal(c.finish(s),'complete')
  assert.ok(c.goals(s).every(q=>q.value>=q.target))
  assert.ok(c.contract(w,base))
  const end=g.predict(w,10080)
  b.away=4
  g.resume(b,b.savedAt+7*86400000)
  assert.deepEqual(end,w)
  assert.equal(s.permit.days,7)
  assert.equal(s.permit.recent.length,7)
  assert.ok(g.validBook(b))
  assert.ok(c.suspend(w))
  const cash=s.cash
  g.advance(w,1440)
  assert.equal(s.cash,cash)
  assert.equal(s.permit.days,7)
  assert.ok(c.contract(w,{...base,site:9}))
  g.advance(w,1440)
  assert.equal(s.permit.days,8)
  assert.equal(s.permit.recent[0].site,9)
  assert.equal(s.permit.recent.length,7)
  assert.ok(g.validBook(b))
})
test('varying prices, subsidies, rent and street locations conserve stock and leave nobody stranded',()=>{
  for(let i=0;i<32;i++){
    const w=g.create(1+i*139)
    g.changePolicy(w,'voucher',i%2*8)
    g.changePolicy(w,'rent',[18,26,34][i%3])
    g.changePolicy(w,'close',16+i%9)
    const n=night(w,{site:c.sites[i%4].id,stock:9,price:[8,12,16][i%3],gifts:i%3},i%2===1)
    assert.equal(n.stock,n.tickets.length+n.unsold+n.carry+n.waste)
    assert.equal(n.tickets.length,new Set(n.tickets.map(t=>t.id)).size)
    assert.ok(w.p.every(p=>p.cash>=0&&p.action!=='等小摊出餐'))
    assert.equal(n.income,n.tickets.reduce((v,t)=>v+t.price,0))
  }
})
test('v0.5 saves get empty stalls without spending a single city minute',()=>{
  const b=g.newBook()
  b.version=5
  for(const x of [b.slots[0].world,b.slots[0].mark]){
    g.advance(x,10080)
    delete x.market
    x.version=5
  }
  const next=g.decode(JSON.stringify(b))
  assert.equal(next.version,10)
  assert.deepEqual(next.slots[0].world.week,b.slots[0].world.week)
  assert.deepEqual(next.slots[0].world.market,c.fresh())
  assert.equal(next.slots[0].world.t,b.slots[0].world.t)
})
