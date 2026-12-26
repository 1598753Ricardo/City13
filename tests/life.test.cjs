const test=require('node:test')
for(const f of ['people','memory','election','council','justice','market','wishes','house','inquiry','rumor','model','book','dialogue'])require('../cafe/'+f+'.js')
const g=Bay,l=g.life
const assert=require('node:assert/strict')
function doRun(w,i,choice,paired=true) {
 const v=w.life,plan=l.wishes[i],helper=plan.partner,source=l.supplies[plan.item]
 function go(dest){if(dest!==v.place)assert.equal(l.move(w,dest),'')}
 function meet(id){
   for(let attempt=0;attempt<5;attempt++){
    const p=w.p[id];go(p.trip?.to??p.at)
    if(l.here(w,id))return
    if(p.trip)g.advance(w,p.trip.finish-w.t)
    if(l.here(w,id))return
   }
   throw Error('person missing '+id)
 }
 meet(i)
 assert.equal(l.accept(w,i),'')
 go(source.place)
 assert.equal(l.trade(w,plan.item,true),'')
 if(paired){
  meet(helper)
  assert.equal(l.greet(w,helper),'')
  assert.equal(l.invite(w),'')
  go(12)
  g.advance(w,v.promise.meet-w.t)
  if(!l.here(w,i)||!l.here(w,helper))g.advance(w,10)
 }else{
  if(v.cash<plan.price){const temp=(plan.item+1)%5;go(l.supplies[temp].place);assert.equal(l.trade(w,temp,true),'');go(source.place)}
  if(v.cash<plan.price){assert.equal(l.sleep(w,false),'');go(source.place);assert.equal(l.trade(w,plan.item,true),'')}
  assert.equal(l.buy(w),'')
  meet(i)
 }
 assert.equal(l.finish(w,choice),'')
 assert.ok(g.validWorld(w))
}
function success(line){assert.equal(line,'')}
function route(){
 const w=g.create()
 l.join(w,1)
 success(l.accept(w,4));success(l.move(w,9))
 success(l.trade(w,0,true))
 success(l.greet(w,13))
 success(l.invite(w))
 return w
}
test('all 20 wishes in sequence for both routes and both endings, without granting items or teleporting',()=>{
 for(const choice of [0,1])for(const paired of [true,false]){
   const w=g.create()
   assert.ok(l.join(w,1))
   for(const p of g.people){
     doRun(w,p.i,choice,paired)
     const r=l.done(w,p.i)
     assert.equal(r.joined,paired)
     assert.equal(r.choice,choice)
     assert.ok(g.reply(w,p.i,'dream').line.includes(l.result(p.i,choice).letter))
     success(l.sleep(w,false))
     assert.ok(l.letters(w).length)
   }
   assert.equal(w.life.completed.length,20)
   assert.equal(w.life.missed,0)
   assert.equal(l.room(w),18)
   success(l.move(w,4))
   assert.equal(l.letters(w).length,20)
   success(l.collect(w))
   assert.equal(l.letters(w).length,0)
   assert.ok(l.collect(w))
   assert.ok(g.validWorld(w))
 }
})
test('the same gathering forks into commission or affordable dinners, with no free rewrites',()=>{
 const w=route(),copy=structuredClone(w)
 assert.ok(l.finish(w))
 assert.equal(l.compare(w),null)
 success(l.move(w,12))
 g.advance(w,w.life.promise.meet-w.t)
 assert.ok([4,13].every(i=>l.here(w,i)))
 const before=structuredClone(w)
 const preview=l.compare(w)
 assert.deepEqual(w,before)
 const other=structuredClone(w)
 success(l.finish(w,0))
 success(l.finish(other,1))
 assert.equal(l.mealPrice(w),18)
 assert.equal(l.mealPrice(other),16)
 assert.ok(l.finish(w))
 assert.equal(w.life.completed.length,1)
 assert.ok(w.p[4].ties[13]>=3)
 g.advance(w,4320);g.advance(other,4320)
 assert.equal(w.p[4].cash,preview[0].money)
 assert.equal(other.p[4].cash,preview[1].money)
 assert.deepEqual(preview.map(p=>p.cafe),[51,53])
 assert.deepEqual(preview.map(p=>p.money),[150,108])
 assert.equal(copy.life.promise.stage,'meet')
})
test('meeting can be missed offline, exactly once, and misses follow the active timeline',()=>{
 const b=g.newBook()
 b.slots[0].world=route()
 const slot=b.slots[0]
 slot.mark=structuredClone(slot.world)
 b.slots[1]=structuredClone(slot)
 b.away=4
 g.resume(b,b.savedAt+24*60*60000)
 assert.equal(slot.world.life.missed,1)
 assert.equal(slot.world.life.promise,null)
 assert.equal(slot.world.life.friends[4],-1)
 assert.equal(b.slots[1].world.life.promise.stage,'meet')
 g.advance(slot.world,1440)
 assert.equal(slot.world.life.missed,1)
 assert.ok(g.validBook(b))
 g.rewind(slot)
 assert.equal(slot.world.life.missed,0)
 assert.equal(slot.world.life.promise.stage,'meet')
})
test('on-time, overdue and forgiven loans conserve both wallets and never credit twice',()=>{
 const w=g.create()
 l.join(w,2)
 assert.ok(l.issue(w,4,'borrow'))
 g.advance(w,g.at(1,16,15)-w.t)
 success(l.greet(w,4))
 const cash=w.p[4].cash
 success(l.issue(w,4,'borrow'))
 assert.equal(w.p[4].cash,cash-16)
 assert.equal(w.life.cash,54)
 assert.ok(l.issue(w,4,'borrow'))
 assert.ok(l.repay(w,'forgive'))
 const late=structuredClone(w)
 success(l.repay(w))
 assert.equal(w.p[4].cash,cash)
 assert.equal(w.life.cash,38)
 assert.ok(l.repay(w))
 assert.ok(l.issue(w,4,'borrow'))
 assert.match(g.reply(w,4,'loan').line,/按时/)
 g.advance(late,late.life.loan.due+5-late.t)
 assert.equal(late.life.friends[4],0)
 success(l.move(late,4))
 success(l.repay(late))
 assert.equal(late.life.credit[4],-1)
 assert.match(g.reply(late,4,'loan').line,/晚/)
 const loan=g.create()
 l.join(loan,2)
 success(l.greet(loan,8))
 success(l.issue(loan,8,'lend'))
 assert.equal(loan.life.cash,22)
 const gift=structuredClone(loan)
 success(l.repay(gift,'forgive'))
 g.advance(gift,2*1440)
 assert.equal(gift.life.cash,22)
 const end=loan.life.loan.due
 g.advance(loan,end-loan.t)
 assert.equal(loan.life.loan,null)
 assert.equal(loan.life.cash,38)
 assert.ok(g.validWorld(loan))
})
test('wallet, daily labour limits, abilities and a zero-cash recovery path',()=>{
 const w=g.create()
 l.join(w,0)
 const b=g.create();l.join(b,1)
 assert.ok(l.duration(w,9)<l.duration(b,9))
 assert.equal(l.cost(b,0),10)
 assert.ok(l.trade(b,0,true))
 success(l.trade(b,4,true))
 assert.ok(l.trade(b,4,true))
 assert.equal(b.life.energy,8)
 success(l.move(b,9))
 success(l.trade(b,0,true))
 success(l.move(b,2))
 assert.ok(l.trade(b,1,true))
 b.life.cash=0
 assert.ok(l.sleep(b,true))
 success(l.sleep(b,false))
 assert.equal(b.life.energy,7)
 assert.equal(b.life.place,15)
 assert.deepEqual(b.life.worked,[])
 assert.ok(g.validWorld(b))
})
test('old saves upgrade cleanly; invalid identities, forged appointments and corrupt bags fail closed',()=>{
 const book=g.newBook()
 book.version=6
 for(const w of [book.slots[0].world,book.slots[0].mark]){w.version=6;delete w.life}
 const upgraded=g.decode(JSON.stringify(book))
 assert.equal(upgraded.version,10)
 assert.equal(upgraded.slots[0].world.life,null)
 const slot=upgraded.slots[0]
 slot.world=route();upgraded.playing=true;upgraded.paused=true
 assert.deepEqual(g.decode(JSON.stringify(upgraded)),upgraded)
 for(const mutate of [
  a=>a.origin=6,a=>a.items[0]=-1,a=>a.friends.pop(),a=>a.diary[0].msg='<img>',
  a=>a.promise.meet=240,a=>a.promise.id=20,a=>a.loan={i:95},a=>a.completed.push({id:0})
 ]){
   const damaged=structuredClone(upgraded)
   mutate(damaged.slots[0].world.life)
   assert.ok(!g.validBook(damaged))
 }
})
