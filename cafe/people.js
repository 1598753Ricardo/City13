// Only the model depends on these IDs. The street, interiors and notebooks share them.
(function (game) {
  'use strict'
  const places = [
    ['榆树里','home','树下有一张长椅，清早总有人坐在这里读信。'],
    ['朝阳医院','hospital','交班铃响，天台的白鸽便飞过晨光咖啡。'],
    ['北岸书社','books','临河的独立书店。林夏每天从这里带一本书去上班。'],
    ['松果公寓','home','在坡顶就能看见那两扇阁楼窗。'],
    ['河湾邮局','post','每天收两轮信，门口的邮筒刚刷过漆。'],
    ['晨光咖啡','cafe','黄铜铃响过，陈远就会记住推门的人。'],
    ['市政厅','hall','广场上的钟负责给整个河湾区报时。'],
    ['花园小筑','home','每到下午，阳台上的牵牛花就合上了。'],
    ['青石巷','home','阿敏下夜班，总爱在这条巷里绕一圈。'],
    ['海风工坊','works','修钟表、自行车，也修河上的小船。'],
    ['夜灯便利店','store','二十四小时亮灯，晚归的人能买到热饭团。'],
    ['南街小院','home','巷口有两个花箱，谁路过都可以浇水。'],
    ['临水公园','park','看落日的好地方。下班后的散步有时会变成一场长谈。'],
    ['灯塔公寓','home','渔船回港时，楼顶也亮起小灯。'],
    ['云雀里','home','楼道里时常传出练琴声。'],
    ['白帆宿舍','home','海风把晒在楼顶的衬衫吹得鼓鼓的。']
  ].map(([name,type,about],id)=>({id,name,type,about,x:2+4*(id%4),y:2+4*Math.floor(id/4)}))

  const C = 4, L = 8, A = 19, HELPER = 6, SHOP = 5, STORE = 10, PARK = 12
  // name, home, work, occupation, disposition, aspiration, jacket, hair, cut, start, basic wage
  const people = [
    ['沈青',0,4,'邮差','好奇','买台二手相机','#478598','#492f31',1,480,42],
    ['苏禾',3,2,'编辑','节俭','印一本自己的小刊物','#ad574a','#353040',2,540,45],
    ['周宁',7,9,'木匠','热心','给公园添张长椅','#cb7e32','#613f35',0,490,44],
    ['许舟',11,6,'办事员','随和','攒够一次远行的路费','#417779','#303043',3,535,45],
    ['陈远',0,5,'咖啡师','谨慎','攒一台自己的咖啡机','#286253','#332536',0,450,48],
    ['唐果',13,1,'药师','好奇','种一小片薄荷','#5a8d71','#9b4b36',2,610,46],
    ['温言',14,5,'晚班店员','热心','把晚班的收入存作学费','#a95659','#393142',1,840,42],
    ['郑林',15,9,'钳工','节俭','换一套顺手的工具','#567191','#26273a',3,515,40],
    ['林夏',3,2,'书店店员','随和','在河边办场读书会','#cf7543','#69383b',1,610,40],
    ['吴桐',11,6,'文员','谨慎','给外婆换张躺椅','#926389','#40293d',2,520,43],
    ['何川',8,10,'理货员','热心','修好旧自行车','#448680','#382939',0,485,41],
    ['罗森',13,4,'分拣员','随和','收齐十二张风景邮票','#b37045','#844535',3,480,40],
    ['林晴',14,1,'医生','谨慎','给家人寄笔钱','#538a9e','#38293b',1,560,54],
    ['方圆',15,9,'修表师','好奇','做座会报时的小木屋','#9a5a48','#402a31',0,580,45],
    ['叶岚',7,10,'收银员','节俭','给猫做个新窝','#748843','#5a3230',2,640,40],
    ['李航',8,4,'邮差','随和','去山那边送一次信','#376287','#353247',0,510,41],
    ['张悦',3,2,'插画师','好奇','画完河湾区的每栋楼','#ca5551','#593642',2,535,44],
    ['赵琪',11,6,'会计','节俭','开一个女儿的教育账户','#537c63','#272638',1,540,44],
    ['高明',13,9,'船工','热心','和老友一起出海','#b16336','#604032',3,555,44],
    ['阿敏',8,1,'护士','热心','休班时请同事吃早餐','#4c889e','#27273b',2,605,47]
  ].map(([name,home,work,job,trait,goal,coat,hair,cut,start,wage],i)=>
    ({i,name,home,work,job,trait,goal,coat,hair,cut,start,wage}))

  function day(t) {return 1+Math.floor(t/1440)}
  function clock(t) {
    return String(Math.floor(t/60)%24).padStart(2,'0')+':'+String(t%60).padStart(2,'0')
  }
  function stamp(t) {return `第${day(t)}天 ${clock(t)}`}
  function at(d,h,m=0) {return (d-1)*1440+h*60+m}
  function integer(x,min=0,max=Number.MAX_SAFE_INTEGER) {return Number.isSafeInteger(x)&&x>=min&&x<=max}
  function door(k) {return [places[k].x,places[k].y+2]}
  function route(a,b) {
    const [x,y]=door(a), [tx,ty]=door(b)
    if(y===ty) return [[x,y],[tx,ty]]
    const lane=x+(tx<x||tx===x&&x>8?-2:2)
    return [[x,y],[lane,y],[lane,ty],[tx,ty]]
  }
  function length(path) {
    let n=0
    for(let i=1;i<path.length;i++) n+=Math.abs(path[i][0]-path[i-1][0])+Math.abs(path[i][1]-path[i-1][1])
    return n
  }
  function point(p,t) {
    if(!p.trip)return door(p.at)
    const {path,begin,finish}=p.trip
    let n=length(path)*Math.max(0,Math.min(1,(t-begin)/(finish-begin)))
    for(let i=1;i<path.length;i++){
      const [x,y]=path[i-1],dx=path[i][0]-x,dy=path[i][1]-y,d=Math.abs(dx)+Math.abs(dy)
      if(d>n)return [x+dx*n/d,y+dy*n/d]
      n-=d
    }
    return path[path.length-1]
  }
  Object.assign(game,{places,people,C,L,A,HELPER,SHOP,STORE,PARK,day,clock,stamp,at,integer,door,route,length,point})
})(globalThis.Bay={})
