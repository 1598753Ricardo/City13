// The visitor is outside the twenty-person electorate. Progress belongs to the individual timeline.
(function(g){
  'use strict'
  const {people,places,SHOP,STORE,PARK,C,HELPER,L,A,day,clock,at,stamp,integer}=g
  const home=15
  const origins=[
    {name:'骑行客',line:'带来一辆单车，走路用时约减半。',coat:'#277289',hair:'#493340',cut:0},
    {name:'手作人',line:'打工省 1 点体力，每次采购材料省 4 元。',coat:'#b55635',hair:'#482730',cut:2},
    {name:'老街坊',line:'打招呼不耗体力，每次交谈多得 1 点交情。',coat:'#688743',hair:'#332841',cut:1}
  ]
  const supplies=[
    {name:'旧零件',place:9,cost:14,work:'整理工具',wage:22},
    {name:'纸样',place:2,cost:10,work:'给新书包书皮',wage:18},
    {name:'包裹',place:4,cost:12,work:'分拣信件',wage:20},
    {name:'布料',place:10,cost:10,work:'整理货架',wage:18},
    {name:'点心盒',place:5,cost:12,work:'帮忙备餐',wage:20}
  ]
  // Partner, item, finished cost, title, request, last line, actual consequence.
  const wishes=[
    [16,0,56,'旧相机','每天送信都经过那面墙。再不拍，爬山虎就要遮住旧门牌了。','照片里还看得清那串号码。明年我再来拍一张。','craft'],
    [16,1,48,'第一本小刊','藏在抽屉里三年的稿子，总得有个读者。','样刊有了，头一本留给你。','circle'],
    [7,0,52,'临河长椅','河边的老人看落日，总得自带小板凳。','往左坐一点。正好能看到桥。','bench'],
    [15,2,54,'远行车票','我认得这座城所有的路，想看看桥那边。','票根我会好好留着。回来时，给你讲一路的事。','rest'],
    [13,0,54,'第一台咖啡机','以前只敢在橱窗外看。要是能有一台自己的机器，我想试试新的烘法。','听，第一壶在响了。头一杯我请。','coffee'],
    [14,3,42,'薄荷小园','药房朝南的窗台正好放得下两排花盆。','掐两片叶子，放进杯子里试试。','rest'],
    [1,1,58,'夜校报名表','上周只排了半个班。想学门手艺，不再每天等排班表。','课表在手。就算歇班，也能接些排版活了。','class'],
    [18,0,50,'工具箱','那把扳手已经跟了我十年，终于拧不动了。','新工具好使，旧扳手我也留下了。','craft'],
    [17,1,46,'河边读书会','不想只在店里摆书。要是有人愿意，去河边念两页吧。','先坐，不用买书。读到喜欢的地方再叫我。','books'],
    [2,3,54,'外婆的躺椅','外婆总爱在门口打盹，想让她睡得舒服点。','她坐下的时候，说正好能看到我下班。','rest'],
    [7,0,48,'修好旧单车','车铃还会响，可链子已经锈住了。','修好了。下回你也骑骑看。','bike'],
    [0,2,42,'十二张邮票','差最后一张灯塔邮票。集齐了，我就把这本册子带去邮局展出。','原来灯塔那张要倒过来，才能对齐水里的影子。','circle'],
    [11,2,52,'寄回家的一份心意','家里来信说一切都好，我想把攒下的钱和照片一起寄回去。','看，回信里画了一颗小小的心。','rest'],
    [2,0,58,'报时木屋','许多人路过工坊时问我几点了。我想让一座木屋告诉他们。','整点时，木窗里会飞出一只小鸟。','craft'],
    [9,3,42,'纸箱里的家','便利店门外那只猫又淋了雨，得给它做个干燥的窝。','它试了三次，终于肯在里面趴下了。','rest'],
    [0,2,50,'山外的回信','最后一封信要翻过山去送，我还缺一套远行邮具。','收信的人等了好久。我带了回信回来。','circle'],
    [1,1,46,'十六栋房子','我画了十六幅街景，想装订成书送给大家。','最后一页是空白的。留给这座城下一栋新房。','craft'],
    [3,2,56,'教育储蓄册','女儿最近总说想上美术课，想先给她留一份学费。','第一笔已经存好了，画架也挪到了窗边。','rest'],
    [15,0,58,'和老友出海','我们约好一起出海，那条旧船还差一块舵板。','水面风平浪静。老朋友又坐到了身边。','circle'],
    [4,4,44,'交班的早餐','交班最忙的时候，同事常常顾不上吃早饭。','饭盒上都写了名字。今天谁都别空着肚子。','breakfast']
  ].map(([partner,item,price,title,request,letter,effect],i)=>({i,partner,item,price,title,request,letter,effect}))
  // Each beneficiary chooses between two uses for the same item. Keep past choices in the save.
  const endings=[
    ['接拍证件照','替街坊拍合照','circle','洗出来的第一张照片里，邮局门口挤了九个人。'],
    ['送到公园传阅','接受书店寄售','craft','第一笔稿费，我拿去买了下一期的纸。'],
    ['摆在公园树下','接下订做长椅的活','craft','邻居看到了手艺，接连来了三张订单。'],
    ['一个人去旅行','办旅行分享会','circle','地图上又多了几道铅笔线，是街坊推荐的新路线。'],
    ['做招牌手冲，按单提成','给街坊做平价套餐','locals','店主答应了，省下的成本留在菜单上。以后晚饭十六元。'],
    ['留一盆在窗前','做薄荷香包寄售','craft','小布包挂在店门口，有人问能不能再做十个。'],
    ['学排版，补贴歇班','把课堂笔记借给街坊','circle','下课后我们围着一张桌子，谁会什么就教什么。'],
    ['接维修单','成立工具借用角','circle','工具箱旁边多了本登记册。借出去的第一把是钳子。'],
    ['办河边夜读会','在书社做付费导读','craft','周末的导读课坐满了。下期想讲河湾的旧事。'],
    ['送到外婆房间','放在院门口纳凉','circle','奶奶每天傍晚坐在那儿，跟每个路过的人打招呼。'],
    ['把车借给新邻居','骑车接同城配送','craft','第一单只送到街对面，车铃还是响了一路。'],
    ['办小型邮展','留作私人收藏','rest','每到傍晚，我都把邮册摊开看上一阵。'],
    ['随信寄一张合照','组织家书交换','circle','大家都带来一封信，读自己最舍不得的那一句。'],
    ['接下修钟订单','办钟表小课堂','circle','拆开摆钟的那一刻，孩子们都凑了过来。'],
    ['给店门口的猫做窝','和街坊轮流照料','circle','每个路过的人都给它起了个名字。'],
    ['带回山外的消息','开辟付费远途邮路','craft','收到了第一笔远途邮费。山路很长，但值得。'],
    ['印成画册出售','在巷子里办展','circle','画展没有围墙，来往的人都能在画里找到自己的窗户。'],
    ['为孩子存学费','发起邻里画材互换','circle','她第一次带着画笔去交换，带回了半盒蓝色的粉笔。'],
    ['和老友同船','接一单摆渡活','craft','头一趟载了三位客人，大家都赶上了早班。'],
    ['给医院同事留早饭','和病房邻居分享','circle','饭盒传了一圈，连平常沉默的人也愿意开口了。']
  ]
  const benefits={
    locals:'晨光咖啡的晚餐定价从 18 元降到 16 元，市政补贴照常另减。',
    craft:'有班的日子，下班后另得 4 元手艺收入。',rest:'每天早晨心情额外恢复 6 点。',
    circle:'和街坊相遇聊天时，两人的交情额外增加 1 点。',
    coffee:'晨光每卖满 4 份晚餐，陈远多领 4 元提成。',
    class:'温言晚班不足六小时的日子，下午能接一份 12 元的排版活。',
    bench:'临水公园的长椅开放，你在公园休息多恢复 2 点体力，散步居民心情也会变好。',
    books:'林夏在每第三天晚间自发办夜读会，居民可以相约换书，不动用金库。',
    bike:'何川把单车借给你，以后的步行时间约减半。',
    breakfast:'医院员工每天早晨获得早餐，心情提升 4 点，饥饿降到 0。'
  }
  const name=i=>people[i].name
  const here=(w,i)=>!!w.life&&!w.p[i].trip&&w.p[i].at===w.life.place
  const done=(w,i)=>w.life?.completed.find(row=>row.id===i)
  function result(i,choice=0){
    const pair=endings[i],wish=wishes[i]
    return {label:pair[choice],benefit:choice?pair[2]:wish.effect,letter:choice?pair[3]:wish.letter}
  }
  const effect=(w,i)=>done(w,i)?result(i,done(w,i).choice).benefit:null
  const mealPrice=w=>effect(w,C)==='locals'?16:18
  const time=w=>w.t%1440
  const restore=(p,v)=>p.mood=Math.max(0,Math.min(100,p.mood+v))
  function note(w,msg){
    w.life.diary.unshift({t:w.t,msg})
    w.life.diary.length=Math.min(w.life.diary.length,42)
  }
  function gain(w,i,n){
    w.life.friends[i]=Math.max(-5,Math.min(20,w.life.friends[i]+n))
  }
  function join(w,origin) {
    if(w.life||!integer(origin,0,2))return false
    w.life={origin,place:SHOP,cash:38,energy:10,joined:w.t,completed:[],promise:null,house:g.housing.fresh(),
      friends:people.map(()=>0),greeted:people.map(()=>0),items:supplies.map(()=>0),
      worked:[],picnic:false,meals:0,diary:[],missed:0,loan:null,credit:people.map(()=>0),settled:people.map(()=>0)}
    note(w,'拿到白帆宿舍的房卡。在晨光咖啡起步，口袋里有 38 元。')
    return true
  }
  function duration(w,dest){
    const a=w.life
    const bike=a.origin===0||effect(w,10)==='bike'
    return 5*Math.ceil(g.length(g.route(a.place,dest))/(bike?4:2))
  }
  function cost(w,id){return supplies[id].cost-(w.life.origin===1?4:0)}
  function room(w){return Math.max(8,w.policy.rent-(w.life.completed.length>=6?8:0))}
  function advance(w,minutes){
    if(minutes>0)g.advance(w,minutes)
  }
  function move(w,dest){
    const a=w.life
    if(!integer(dest,0,15)||a.place===dest)return '你已经在这里了。'
    const minutes=duration(w,dest)
    if(time(w)+minutes>=1440)return '到家太晚了，先在宿舍过夜吧。'
    advance(w,minutes)
    a.place=dest
    return ''
  }
  function openHours(w){
    const m=time(w)
    return m>=420&&m<1380
  }
  function accept(w,i){
    const a=w.life
    if(!integer(i,0,19)||!here(w,i))return '先找到本人，听听这件事。'
    if(!openHours(w))return '街坊都歇下了，早上七点再来。'
    if(a.promise)return '先完成手上的约定。'
    if(done(w,i))return '这个心愿已经实现了。'
    const until=at(day(w.t)+2,22,35)
    a.promise={id:i,opened:w.t,until,stage:'seek',meet:0}
    note(w,`答应${name(i)}，在${stamp(until)} 前完成「${wishes[i].title}」。`)
    g.record(w,'wishStart',[i],`${name(i)}把心愿交给了新邻居。`,wishes[i].request,{place:a.place})
    return ''
  }
  function greet(w,i) {
    const a=w.life
    if(!integer(i,0,19)||!here(w,i))return '对方不在这里。'
    if(!openHours(w))return '现在太晚或太早，先让街坊休息。'
    if(a.greeted[i]===day(w.t))return '今天已经聊过了，明天再聚。'
    const energy=a.origin===2?0:1
    if(a.energy<energy)return '需要一点体力，吃饭或去公园歇歇。'
    a.energy-=energy
    a.greeted[i]=day(w.t)
    gain(w,i,a.origin===2?2:1)
    restore(w.p[i],2)
    const line=done(w,i)?result(i,done(w,i).choice).letter:wishes[i].request
    note(w,`${name(i)}说：“${line}”`)
    g.record(w,'visit',[i],`${name(i)}和新邻居聊了聊。`,line,{place:a.place})
    advance(w,10)
    return ''
  }
  function trade(w,id,work){
    const a=w.life,item=supplies[id]
    if(!item||item.place!==a.place)return '请到对应的店铺。'
    const minutes=work?120:10,close=item.place===SHOP?g.closing(w)*60:item.place===STORE?1440:1200
    if(time(w)<420||time(w)+minutes>close)return '店里现在接不了这单，明天 07:00 再来。'
    if(work){
      if(a.worked.length>=2||a.worked.includes(id))return '每家店每天一班，每天最多两班。'
      const effort=g.housing.effort(w)
      if(a.energy<effort)return '体力不够，先去吃饭或休息。'
      a.energy-=effort
      a.worked.push(id)
      a.cash+=item.wage
      a.items[id]++
      note(w,`在${places[a.place].name}${item.work}，挣了 ${item.wage} 元，带走一份${item.name}。`)
    }else{
      const price=cost(w,id)
      if(a.cash<price)return '钱不够，可以通过帮工获得材料。'
      a.cash-=price;a.items[id]++
      note(w,`花 ${price} 元买了一份${item.name}。`)
    }
    advance(w,minutes)
    return ''
  }
  function buy(w){
    const a=w.life,q=a.promise
    if(!q||q.stage!=='seek')return '现在没有需要订制的东西。'
    const wish=wishes[q.id],place=supplies[wish.item].place
    if(a.place!==place)return '需要先到'+places[place].name+'。'
    const close=place===SHOP?g.closing(w)*60:place===STORE?1440:1200
    if(time(w)<420||time(w)+30>close)return '订制要半个小时，请在营业时间内来。'
    if(w.t+30>=q.until)return '来不及订制了。'
    if(a.cash<wish.price)return '钱不够。试试找伙伴合作，或者先打工。'
    a.cash-=wish.price
    q.stage='ready'
    note(w,`花 ${wish.price} 元备好「${wish.title}」，现在去找${name(q.id)}。`)
    advance(w,30)
    return ''
  }
  function meetTime(w){
    return at(day(w.t)+(time(w)>1275?1:0),22,15)
  }
  function invite(w){
    const a=w.life,q=a.promise
    if(!q||q.stage!=='seek')return '还没有可发出的邀约。'
    const wish=wishes[q.id],i=wish.partner
    if(!here(w,i))return '要当面和'+name(i)+'商量。'
    if(!openHours(w))return '七点后再来商量吧。'
    if(!a.items[wish.item])return '先带一份'+supplies[wish.item].name+'。'
    if(a.friends[i]<1)return '先和'+name(i)+'聊聊，认识一下。'
    if(meetTime(w)>=q.until)return '来不及约到下一场了。'
    q.meet=meetTime(w)
    q.stage='meet'
    a.items[wish.item]--
    const text=`约好${stamp(q.meet)}，和${name(q.id)}、${name(i)}在临水公园碰面。`
    note(w,text)
    g.record(w,'visit',[q.id,i],text,`${name(i)}收到了${supplies[wish.item].name}。`,{place:a.place})
    advance(w,5)
    return ''
  }
  function finish(w,choice=0){
    const a=w.life,q=a.promise
    if(!integer(choice,0,1))return '请选择一个方案。'
    if(!q||q.stage==='seek')return '还缺少心愿物品。'
    const joined=q.stage==='meet',i=q.id,wish=wishes[i],j=wish.partner
    if(joined){
      if(a.place!==PARK||w.t<q.meet||w.t>=q.meet+20)return '请在约定时间到临水公园。'
      if(!here(w,i)||!here(w,j))return '街坊还没到齐。'
    }else if(!here(w,i)||!openHours(w))return '请在白天找到本人，亲手交付。'
    const outcome=result(i,choice)
    a.completed.push({id:i,when:w.t,joined,claimed:false,choice})
    gain(w,i,3)
    restore(w.p[i],10)
    if(joined){
      gain(w,j,2)
      restore(w.p[j],6)
      g.bond(w,i,j,3)
      g.record(w,'talk',[i,j],`${name(j)}帮${name(i)}实现了「${wish.title}」。`,'在临水公园，三个人把约定变成了现实。',{place:PARK})
    }
    a.promise=null
    const text=`${name(i)}的心愿「${wish.title}」实现了。${outcome.label}。`
    note(w,text)
    g.record(w,'wishDone',[i],text,outcome.letter,{place:a.place})
    if(joined)goHome(w,q)
    return ''
  }
  function goHome(w,q){
    for(const id of [q.id,wishes[q.id].partner]){
      const p=w.p[id]
      if(p.action==='守约等候'&&!p.trip){
        p.walked=true;p.rest=0;g.travel(w,p,people[id].home,'在家休息')
      }
    }
  }
  function miss(w,declined=false){
    const a=w.life,q=a.promise
    if(!q)return '没有进行中的心愿。'
    const wish=wishes[q.id],joined=q.stage==='meet'
    const noShow=joined&&(!hereAtPark(w,q.id)||!hereAtPark(w,wish.partner))&&!declined
    if(!noShow){
      gain(w,q.id,-1);restore(w.p[q.id],-3);a.missed++
      if(joined)gain(w,wish.partner,-1)
    }else a.items[wish.item]++
    if(joined)goHome(w,q)
    const line=noShow?'街坊没到齐，材料退回，交情不变。':declined?'你放下了这个约定。':'没能按时完成，交情下降。'
    note(w,`「${wish.title}」${line}`)
    g.record(w,'wishMiss',[q.id],`${name(q.id)}的心愿暂时搁置了。`,line)
    a.promise=null
    return ''
  }
  function hereAtPark(w,i){return w.p[i].at===PARK&&!w.p[i].trip}
  function rest(w){
    const a=w.life
    if(a.place!==PARK)return '到公园再休息。'
    if(a.picnic)return '今天已经休息过。'
    if(!openHours(w))return '先去宿舍过夜。'
    if(a.energy===12)return '体力已经满了。'
    a.picnic=true
    const old=a.energy
    a.energy=Math.min(12,a.energy+(effect(w,2)==='bench'?5:3))
    note(w,`在公园坐了一会儿，恢复 ${a.energy-old} 点体力。`)
    advance(w,30)
    return ''
  }
  function dine(w){
    const a=w.life,shop=a.place===SHOP
    if(!shop&&a.place!==STORE)return '请到晨光或便利店用餐。'
    if(a.meals>=2)return '今天已经用过两次餐。'
    if(shop&&(time(w)<420||time(w)>=g.closing(w)*60))return '晨光已经关门。'
    const price=shop?mealPrice(w):8
    if(a.cash<price)return '余额不足。临水公园可以免费恢复体力。'
    if(time(w)>=1380)return '太晚了，先过夜吧。'
    const dinner=time(w)>=960
    a.cash-=price
    a.energy=Math.min(12,a.energy+(shop?6:3))
    a.meals++
    g.sale(w,a.place,price,0,dinner?'dinner':'breakfast')
    note(w,`在${places[a.place].name}花了 ${price} 元吃饭。`)
    g.record(w,'visit',[],`新邻居在${places[a.place].name}用餐。`,shop&&dinner?'这份晚餐计入温言明日的排班。':'实收 '+price+' 元。',{place:a.place})
    advance(w,20)
    return ''
  }
  function sleep(w,paid){
    if(g.housing.active(w))return g.housing.sleep(w)
    const a=w.life,fee=paid?room(w):0
    if(a.cash<fee)return '钱不够，今晚可以值班换宿。'
    const target=at(day(w.t)+(time(w)<360?0:1),paid?7:10,paid?30:0)
    a.cash-=fee
    a.place=home
    note(w,paid?`花 ${fee} 元住白帆宿舍。`:'帮宿舍值夜，免去房费。')
    advance(w,target-w.t)
    a.energy=paid?12:7
    return ''
  }
  function letters(w){
    return w.life.completed.filter(row=>!row.claimed&&w.t>=at(day(row.when)+1,8))
  }
  function collect(w){
    const a=w.life,list=letters(w)
    if(a.place!==4||!list.length)return '邮局还没有能领的回信。'
    for(const row of list){
      const item=(wishes[row.id].item+1)%supplies.length
      row.claimed=true;a.items[item]++
      note(w,`${name(row.id)}寄来了${supplies[item].name}：“${result(row.id,row.choice).letter}”`)
    }
    return ''
  }
  const amount=16
  function terms(w,i,direction) {
    const a=w.life,p=w.p[i]
    if(!p||!here(w,i))return '需要当面商量。'
    if(!openHours(w))return '明早七点再商量吧。'
    if(a.loan)return '先把现有的借条处理完。'
    if(a.settled[i]===day(w.t))return '今天刚结过账，改天再说吧。'
    if(direction==='borrow'){
      if(a.friends[i]<(a.credit[i]===-1?4:2))return a.credit[i]===-1?'上次晚还了，交情要到 4 点才肯再借。':'交情达到 2 点才好开口。'
      if(p.cash-amount<g.housing.rent(w,i)+p.rentDue+p.reserve+(p.ate?0:8))return '留够房租、饭钱和备用金后，对方拿不出 16 元。'
    }else if(direction==='lend'){
      if(a.friends[i]<1)return '先打个招呼，互相认识一下。'
      if(p.cash>=g.housing.rent(w,i)+p.rentDue+p.reserve+8)return '对方目前不缺钱。'
      if(a.cash<amount)return '你的现金不够。'
    }else return '没有这个选项。'
    return ''
  }
  function issue(w,i,direction){
    const reason=terms(w,i,direction)
    if(reason)return reason
    const a=w.life,borrow=direction==='borrow',delta=borrow?amount:-amount
    const due=at(day(w.t)+1,20)
    a.loan={i,direction,due,opened:w.t}
    a.cash+=delta;w.p[i].cash-=delta
    const msg=borrow?`你向${name(i)}借了 16 元。`:`你借给${name(i)} 16 元。`
    note(w,msg+'约好'+stamp(due)+'前还清。')
    g.record(w,'neighborLoan',[i],borrow?`${name(i)}借给新邻居 16 元。`:`${name(i)}向新邻居借了 16 元。`,'约好'+stamp(due)+'前归还。',{place:a.place,change:-delta})
    return ''
  }
  function repay(w,kind='pay'){
    const a=w.life,n=a.loan
    if(!n)return '目前没有欠条。'
    const id=n.i,p=w.p[id],mine=n.direction==='borrow'
    if(mine&&(kind!=='pay'||!here(w,id)&&a.place!==4))return '当面归还或去河湾邮局转账。'
    if(mine&&a.cash<amount)return '还差 '+(amount-a.cash)+' 元，先去打工吧。'
    if(!mine&&!['forgive','auto'].includes(kind))return '等对方还款，或把它当作礼物。'
    if(kind==='auto'&&(w.t<n.due||p.cash<amount+g.housing.rent(w,id)+p.rentDue))return '还要等一等。'
    const gift=kind==='forgive',late=w.t>n.due
    const delta=gift?0:mine?amount:-amount
    a.cash-=delta;p.cash+=delta
    if(gift){gain(w,id,2);restore(p,6)}
    else if(!late){gain(w,id,1);restore(p,2)}
    if(mine)a.credit[id]=late?-1:1
    a.settled[id]=day(w.t)
    const text=gift?`你把 16 元留给了${name(id)}，欠条作废。`:mine?
      `你把 16 元还给了${name(id)}。`:`${name(id)}还给你 16 元。`
    const why=gift?'不再催还，交情增加了 2 点。':late?'虽已迟还，钱款已经结清。':'按约还清，交情增加了 1 点。'
    note(w,text+why)
    g.record(w,'neighborLoan',[id],text,why,{place:kind==='auto'?4:a.place,change:delta})
    a.loan=null
    return ''
  }
  function income(w,i,amount,why){
    w.p[i].cash+=amount
    g.today(w).wages+=amount
    g.record(w,'income',[i],`${name(i)}另得 ${amount} 元。`,why,{change:amount,place:people[i].work})
  }
  function tick(w){
    const a=w.life,m=time(w)
    const loan=a.loan
    if(loan){
      if(loan.direction==='lend'&&m===1200&&w.t>=loan.due)repay(w,'auto')
      if(a.loan&&w.t===loan.due+5){
        const i=loan.i,late=loan.direction==='borrow'
        if(late){gain(w,i,-2);restore(w.p[i],-4)}
        const text=late?`没按时还给${name(i)}，交情下降 2 点。`:`${name(i)}的手头还不宽裕。明晚再试，或把钱留给对方。`
        note(w,text);g.record(w,'neighborLoan',[i],text,'欠条仍然有效。')
      }
    }
    if(m===0){
      a.energy=7;a.meals=0;a.picnic=false;a.worked=[];a.place=home
    }
    if(m===480)for(const r of letters(w))if(day(w.t)===day(r.when)+1)note(w,`${name(r.id)}的回信到了，去河湾邮局取件。`)
    const q=a.promise
    if(q?.stage==='meet'){
      // At 21:30 a reader can stay at the park instead of setting off home at 21:35.
      if(w.t>=q.meet-45&&w.t<q.meet){
        for(const id of [q.id,wishes[q.id].partner]){
          const p=w.p[id]
          if(p.trip||p.action==='守约等候')continue
          p.walked=true;p.rest=0
          g.travel(w,p,PARK,'守约等候')
        }
      }
      if(w.t>=q.meet+20)miss(w)
    }else if(q&&w.t>=q.until)miss(w)
    if(!a.completed.length)return
    if(m===360){
      for(const p of w.p){
        if(effect(w,p.i)==='rest')restore(p,6)
        if(effect(w,A)==='breakfast'&&people[p.i].work===1){restore(p,4);p.hunger=0}
      }
    }
    if(m===840&&effect(w,HELPER)==='class'&&w.p[HELPER].pay<42)income(w,HELPER,12,'夜校学到的手艺派上了用场，今天接到了排版活。')
    if(m===1080&&effect(w,2)==='bench')for(const p of w.p)if(hereAtPark(w,p.i))restore(p,5)
    if(m===1360)for(const p of w.p){
      if(p.action==='守约等候'&&!p.trip)g.travel(w,p,people[p.i].home,'在家休息')
    }
  }
  function reading(w){return effect(w,L)==='books'&&day(w.t)%3===0&&!g.active(w,'fair')}
  function compare(w){
    const q=w.life.promise
    if(!q)return null
    const baseline=g.today(w)
    const run=choice=>{
      const city=structuredClone(w)
      if(finish(city,choice))return null
      advance(city,4320)
      const p=city.p[q.id],first=day(w.t)
      const sum=k=>city.days.filter(d=>d.day>=first).reduce((n,d)=>n+d[k],0)-baseline[k]
      return {money:p.cash,mood:p.mood,ties:Object.values(p.ties).reduce((s,n)=>s+n,0),
        cafe:sum('meals'),shift:sum('shift'),readers:sum('readers'),treasury:city.treasury}
    }
    const rows=[run(0),run(1)]
    return rows.every(Boolean)?rows:null
  }
  Object.assign(g,{life:{home,origins,supplies,wishes,benefits,done,effect,result,compare,mealPrice,here,duration,cost,room,openHours,reading,terms,issue,repay,note,gain,
    join,move,accept,greet,trade,buy,invite,finish,miss,rest,dine,sleep,collect,letters,meetTime,tick,income}})
})(Bay)
