// Decision rules only use the evidence available to the person making the choice.
(function (game) {
  'use strict'
  const {C,L,A,SHOP,people,day,clock,stamp,at}=game
  const breakfast=12
  const names = ['红伞','蓝伞']
  const skyOptions=['不干预','只淋左边','只淋右边','全城降雨']
  const dates=[
    [1,8,15,'第一张欠条'],[1,20,40,'窗台上的纸条'],[1,21,0,'雨落下来了吗'],
    [2,8,30,'还差半小时'],[2,9,0,'九点的约定'],[2,9,5,'再垫一次？'],[2,9,10,'另一位借客'],
    [2,20,40,'把两把伞换个位置'],[2,21,0,'第二次观察'],[3,8,30,'隔日的早餐'],
    [3,20,40,'最后一页'],[3,21,0,'三夜过后']
  ].map(([d,h,m,title])=>({t:at(d,h,m),title}))

  function story() {
    return {
      notes:[], slips:[], reminder:false, hideNote:false, evidence:null,
      // The neighbour previously paid back a loan; the promise belongs to her, not Lin.
      memory:[{id:0,who:A,amount:8,due:at(1,8),paid:at(1,7,20)}],
      nights:[], witnesses:[], done:false
    }
  }
  function scene(w,title,speaker,line,peopleHere,event) {
    w.story.notes.push({t:w.t,title,speaker,line,people:peopleHere,ref:event.id})
  }
  function present(w,i) {return w.p[i].at===SHOP&&!w.p[i].trip}
  function grant({cash,rent,now,who,memory}) {
    const due=memory.find(note=>note.who===who && note.paid===null)
    const past=memory.filter(n=>n.who===who&&n.paid!==null).at(-1)
    if(cash-breakfast<rent)return {choice:'protect',reason:`口袋里只剩 ${cash} 元，垫完就不够交 ${rent} 元房租了。`}
    if(due){
      const ref=`${people[who].name}的 ${due.amount} 元约好${stamp(due.due)} 还`
      if(now<=due.due)return {choice:'ask',slip:due.id,reason:`${ref}，还没过约定的时间。我先问问。`}
      return {choice:'collect',slip:due.id,reason:`${ref}，现在还没到账。这次先结清旧账吧。`}
    }
    const why=past?`${people[who].name}上回的 ${past.amount} 元已经还了。`:'没记着对方还有欠款。'
    return {choice:'lend',slip:past?.id??null,reason:`${why}垫 ${breakfast} 元后还剩 ${cash-breakfast} 元，够交房租。`}
  }
  function facts(w,who) {
    return {cash:w.p[C].cash,rent:game.housing.rent(w,C)+w.p[C].rentDue,now:w.t,who,memory:structuredClone(w.story.memory)}
  }
  function compare(evidence) {
    if(!evidence)return []
    // Counterfactuals change only the remembered note. No money is transferred here.
    const clone=structuredClone(evidence), old=clone.memory.find(n=>n.id===1)
    if(!old)return []
    const test=(title,memory)=>({title,...grant({...clone,memory}),cash:clone.cash,rent:clone.rent,t:clone.now})
    return [
      test('记得旧账未还',clone.memory.map(n=>n.id===1?{...n,paid:null}:n)),
      test('没想起这张欠条',clone.memory.filter(n=>n.id!==1)),
      test('记得已按时还清',clone.memory.map(n=>n.id===1?{...n,paid:n.due}:n))
    ]
  }
  function decision(w,who,title) {
    const input=facts(w,who),s=w.story
    // A controlled recall test, never delete a real receivable or change the other person's wallet.
    if(who===L&&w.t===at(2,9,5)&&s.hideNote)input.memory=input.memory.filter(n=>n.id!==1)
    const res=grant(input)
    const name=people[who].name
    let amount=0
    if(res.choice==='lend'){
      amount=breakfast
      const row={id:s.slips.length+1,who,amount,opened:w.t,due:at(day(w.t)+1,9),paid:null}
      w.p[C].cash-=amount
      w.p[who].hunger=0
      game.sale(w,SHOP,amount,0,'breakfast')
      s.slips.push(row)
      s.memory.push({...row})
      game.bond(w,C,who,1)
    }else if(res.choice==='collect')game.bond(w,C,who,-1)
    const line={lend:`陈远替${name}垫了 ${amount} 元早餐钱。`,collect:`陈远请${name}先还旧账。`,
      protect:`陈远这次没替${name}垫钱。`,ask:`陈远问${name}，昨天那笔还是九点结吗？`}[res.choice]
    const event=game.record(w,'loan',[C,who],line,res.reason,{place:SHOP,change:-amount,before:input.cash,choice:res.choice,slip:res.slip})
    const words=res.choice==='lend'?`${name}，你先吃吧。这 ${amount} 元我替你垫，明早九点前给我就行。`:
      res.choice==='ask'?'林夏，昨天那笔，还是九点还吗？不急，还有半小时。':res.reason
    scene(w,title,C,words,[C,who],event)
    return res
  }
  function repay(w,id) {
    const s=w.story,slip=s.slips.find(n=>n.id===id)
    if(!slip||slip.paid!==null||w.p[slip.who].cash<slip.amount)return false
    const payer=w.p[slip.who]
    payer.cash-=slip.amount
    w.p[C].cash+=slip.amount
    slip.paid=w.t
    s.memory.find(n=>n.id===id).paid=w.t
    game.bond(w,C,slip.who,w.t<=slip.due?2:1)
    game.record(w,'repay',[slip.who,C],`${people[slip.who].name}还给陈远 ${slip.amount} 元。`,
      `第 ${id} 号欠条，在${stamp(slip.opened)} 借出。${w.t<=slip.due?'按时还清。':'这笔还晚了。'}`,
      {place:SHOP,change:-slip.amount,other:slip.amount})
    return true
  }
  function remind(w) {
    if(w.t>=at(2,9)||!w.story.slips.length||w.story.reminder)return false
    w.story.reminder=true
    game.record(w,'player',[L],'林夏把还款便签夹在书里。','你提醒她九点的约定，她会在到期时查看余额。')
    return true
  }
  function setupNight(d) {
    return {day:d,left:d===2?1:0,target:d===3?1:0,weather:0,done:false,wet:[],present:[]}
  }
  function setRain(w,weather) {
    const n=w.story.nights.at(-1)
    if(!n||n.done||![0,1,2,3].includes(weather)||n.day!==day(w.t))return false
    n.weather=weather
    return true
  }
  function observe(n,mode) {
    const wet=mode===3?[0,1]:mode===0?[]:[mode===1?n.left:1-n.left]
    let verdict,detail
    if(!wet.length){verdict='没有下雨';detail='两把都干着。也许只是我想多了。'}
    else if(wet.length===2){verdict='无法判断';detail='整座城都在下雨，两把都湿了。分不清是不是巧合。'}
    else if(wet[0]===n.target){verdict='符合预期';detail=`只有${names[n.target]}湿了。${n.day<3?'明晚换个位置再试。':'这次也对上了，可我还得多看几次。'}`}
    else{verdict='与约定不符';detail=`湿的是${names[wet[0]]}，纸条上写的是${names[n.target]}。`}
    return {wet,verdict,detail}
  }
  function recall(w,who,d) {
    const memo=w.story.witnesses.find(r=>r.who===who&&r.day===d)
    if(!memo)return '那时我不在门口，没看到。'
    if(!memo.wet.length)return '我看了，两把伞都是干的。'
    return memo.wet.length===2?'我看到红伞和蓝伞都湿了。':`我只看见${names[memo.wet[0]]}湿了。`
  }
  function nightStart(w,d) {
    const n=setupNight(d)
    w.story.nights.push(n)
    const line=`今晚九点，请只淋湿${names[n.target]}。${d===2?'我把左右换了。':d===3?'这次换个颜色。':'前两次，我刚收起遮阳棚，雨就停了。'}`
    const e=game.record(w,'wish',[C],'陈远把一张纸条贴在门口。',line,{place:SHOP})
    scene(w,dates.find(r=>r.t===w.t).title,C,line,[C],e)
  }
  function nightEnd(w,d) {
    const n=w.story.nights.at(-1)
    if(!n||n.done)return
    Object.assign(n,observe(n,n.weather),{done:true})
    n.present=w.p.filter(p=>present(w,p.i)).map(p=>p.i)
    for(const who of n.present)w.story.witnesses.push({who,day:d,wet:n.wet.slice()})
    if(n.weather===3)w.shower=w.t+45
    const e=game.record(w,'rain',n.present,`第 ${d} 夜 · ${n.verdict}`,n.detail,{place:SHOP})
    scene(w,dates.find(r=>r.t===w.t).title,C,n.detail,n.present,e)
    if(d===3)w.story.done=true
  }
  function play(w) {
    const s=w.story,d=day(w.t),t=w.t%1440
    if(s.done)return
    if(t===at(1,20,40))nightStart(w,d)
    if(t===at(1,21))nightEnd(w,d)
    if(w.t===at(1,8,15))decision(w,L,'第一张欠条')
    if(w.t===at(2,8,30))decision(w,L,'还差半小时')
    if(w.t===at(2,9)){
      const paid=s.reminder&&repay(w,1)
      const line=paid?'翻书时掉出来一张便签，还好赶上了。十二元，收到了吗？':
        s.reminder?'看到便签了，可我口袋里的钱还不够。':'林夏忙着拆新书的封套。九点的钟声响了，陈远的手机没有亮。'
      const e=game.record(w,'promise',[C,L],paid?'林夏按时归还早餐钱。':'约定时间到了，暂未收款。',line,{place:SHOP})
      scene(w,'九点的约定',paid?L:null,line,[C,L],e)
    }
    if(w.t===at(2,9,5)){
      s.evidence=facts(w,L)
      s.decision=decision(w,L,'再垫一次？')
    }
    if(w.t===at(2,9,10))s.neighbor=decision(w,A,'另一位借客')
    if(w.t===at(2,16))for(const n of s.slips)if(n.who===A)repay(w,n.id)
    if(w.t===at(3,8,30)){
      for(const n of s.slips)repay(w,n.id)
      const open=s.slips.filter(n=>n.paid===null).length
      const line=open?`还有 ${open} 笔没划掉，我把欠条留在抽屉里。`:
        s.slips[0]?.paid>at(2,9)?'林夏带来了昨天没还的十二元。下次借钱，我还是会写下日期。':'一张张都还清了。林夏把那张便签折成了书签。'
      const e=game.record(w,'promise',[C,L],'陈远合上了账本。',line,{place:SHOP})
      scene(w,'隔日的早餐',C,line,[C,L],e)
    }
  }
  Object.assign(game,{story,breakfast,skyOptions,umbrellaNames:names,dates,grant,compare,decision,repay,remind,setupNight,setRain,observe,recall,play})
})(Bay)
