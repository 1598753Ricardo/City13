// Cutaway of the shared flat. Every piece of furniture comes from the chosen timeline.
(function(g){
  'use strict'
  const h=g.housing
  function roomView(canvas,w,options={}){
    const b=g.brush(canvas.getContext('2d'))
    const {box,ellipse,poly,line,glow}=b
    const {photo=null,id=h.active(w)?.id??4}=options
    const l=h.active(w),actor=w.life,decor=photo?.decor??actor.house.installed
    const home=g.people[id].home,me=photo||actor.place===home
    const mate=photo||(!w.p[id].trip&&w.p[id].at===home)
    const dinner=photo||l&&l.id===id&&(l.ready||l.meals.at(-1)?.day===g.day(w.t)&&w.t-l.meals.at(-1).t<80)
    const t=photo?g.at(photo.start,18,15):w.t
    const dark=g.sky(t).dark,evening=t%1440>970
    const seed=g.rng(920+home*13)
    const plum='#462c32',wood='#9b5338',amber='#d18145',glint='#ffd790',cream='#fff0be',pine='#244841'
    const wallpaper=['#649986','#789f96','#ad7358','#ad8151'][home%4]
    const shade=g.mix(wallpaper,'#281832',.25)
    box(0,0,400,152,wallpaper)
    for(let i=0;i<25;i++){
      box(i*16,0,1,94,shade)
      for(let j=0;j<6;j++){
        const x=i*16+8,y=j*17+8
        box(x,y-2,1,5,'#f4e9a947');box(x-1,y-1,3,2,'#f4e9a947')
      }
    }
    box(0,75,400,31,plum)
    for(let i=0;i<50;i++)box(i*8,80,7,22,wood)
    box(0,75,400,4,amber);box(0,75,400,1,glint)
    box(0,104,400,48,plum)
    for(let j=0;j<6;j++){
      box(0,104+j*8,400,7,j%2?'#b76743':'#ad5e40')
      for(let i=0;i<8;i++){
        box(i*69+j%2*33,104+j*8,1,7,'#733c34')
        box(i*56+seed(46),105+j*8+seed(4),15,1,'#e795505c')
      }
    }
    // The river and lit windows are visible behind the home.
    box(144,12,114,65,plum);box(147,15,108,59,amber)
    const a=dark?'#242848':evening?'#ac606b':'#65b3cc'
    const c=dark?'#947194':evening?'#ffb268':'#f7e2b3'
    for(let j=0;j<13;j++)box(150,17+j*4,102,4,g.mix(a,c,j/13))
    ellipse(228,31,7,7,cream)
    if(dark)ellipse(225,29,6,6,'#494263')
    for(let x=150;x<249;x+=10){
      const y=36+seed(14)
      box(x,y,10,60-y,dark?'#3f3552':'#628783')
      for(let i=y+2;i<56;i+=4)box(x+2+seed(3),i,3,2,seed(3)?glint:'#8ac3c4')
    }
    box(150,55,102,17,dark?'#45517a':'#5eaaa9')
    for(let i=0;i<40;i++)box(150+seed(93),55+seed(15),seed(7)+2,1,seed(2)?'#f9c97e':'#a3cebd')
    for(const x of [177,220])box(x,16,3,58,plum)
    box(148,37,103,3,plum);box(141,72,120,5,'#79412d');box(141,71,120,2,glint)
    if(decor[1]==='curtain'){
      for(let k=0;k<2;k++){
        const x=k?247:151,s=k?-1:1
        poly([[x-s*7,11],[x+s*27,11],[x+s*8,47],[x+s*20,82],[x-s*8,82]],'#943447')
        for(let i=1;i<=4;i++){
          line(x+s*i*4,13,x+s*i,47,'#ef7055',2)
          line(x+s*i,47,x+s*i*3,81,'#db5545',2)
        }
        box(x-6,45,14,4,glint)
      }
    }
    function plant(x,y,r){
      for(let i=0;i<19;i++){
        const a=x+seed(r*2)-r,v=y-3-seed(r*2)
        line(x,y,a,v,'#255647',2)
        ellipse(a,v,3,3,['#315f3d','#52834d','#a9bf4a'][i%3])
        if(i%4===0)box(a,v-1,2,2,'#ffba5f')
      }
      box(x-6,y,13,10,'#a84e33');box(x-7,y,15,3,'#eb9352');box(x-2,y+4,4,4,'#e77547')
    }
    if(decor[1]==='plant'){
      plant(166,62,7);plant(200,62,10);plant(242,62,6)
    }
    // Twin sleeping alcove, striped duvet, pinned photograph.
    box(7,35,79,79,plum)
    for(let x=10;x<83;x+=9)box(x,38,8,72,'#8d4936')
    for(const j of [0,1]){
      const y=61+j*40
      box(11,y-10,69,14,cream)
      box(13,y-14,20,6,'#ffe3a1');box(16,y-15,14,4,'#fff4d0')
      box(32,y-12,45,17,j?'#497989':'#c05344')
      for(let k=0;k<3;k++)box(41+k*13,y-12,3,16,j?'#80b59c':'#f59762')
      box(10,y+4,72,4,amber);box(10,y+4,72,1,glint)
    }
    for(let x of [6,78,62]){
      box(x,31,4,84,plum);box(x,31,1,83,amber)
    }
    for(let y=42;y<110;y+=10)box(65,y,13,2,glint)
    box(5,32,79,5,wood);box(5,32,79,1,glint)
    box(101,21,28,32,plum);box(103,23,24,28,cream)
    box(105,25,20,21,'#66918c');ellipse(119,30,3,3,glint)
    poly([[105,45],[113,33],[124,45]],'#3b634c')
    plant(98,96,12)
    // Work corner on the right.
    box(313,76,80,34,plum);box(315,78,76,28,wood)
    for(let i=0;i<3;i++){
      box(317+i*24,82,22,20,'#b56844')
      box(326+i*24,87,5,3,glint)
    }
    box(310,74,86,6,amber);box(310,74,86,1,glint)
    for(const y of [38,57]){
      box(319,y,70,3,wood);box(319,y,70,1,glint)
      for(let k=0;k<12;k++){
        const height=7+seed(9)
        box(322+k*5,y-height,4,height,['#934149','#e19c42','#204947','#dca777'][seed(4)])
        box(322+k*5,y-4,4,1,cream)
      }
    }
    if(decor[2]==='desk'){
      box(307,88,62,30,'#5a3630');box(310,91,56,26,wood)
      box(305,86,65,7,'#d6894d');box(306,86,64,2,glint)
      box(309,95,6,19,amber);box(343,94,21,15,'#6e4532')
      box(324,83,17,5,cream);line(314,85,323,63,plum,2)
      poly([[317,72],[322,61],[335,66],[332,74]],'#254948')
      glow(327,77,21,'#ffe56f8f')
      box(343,66,18,17,plum);box(345,68,14,12,'#9ed8ba')
      box(350,81,4,5,plum)
    }else if(decor[2]==='bench'){
      box(302,73,75,40,'#59392e');box(306,74,67,40,'#7c4731')
      box(298,71,82,6,'#efa84d')
      for(let j=0;j<3;j++)box(306,81+j*9,63,7,'#cb7346')
      for(let j=0;j<3;j++)box(334,82+j*9,7,3,glint)
      for(const k of [307,323,339]){
        box(k,53,3,18,'#b89660');box(k-4,54,13,6,'#2c3a41')
        box(k-4,54,13,2,'#94aba6')
      }
      ellipse(359,64,8,8,'#333940');ellipse(359,64,4,4,'#cbb88f')
    }else plant(375,64,7)
    if(decor[0]==='box'){
      box(107,57,29,56,plum);box(109,59,25,50,'#b6d8bb')
      box(110,59,6,50,'#daf1cc');box(108,80,27,2,'#548887')
      box(129,66,2,9,'#534546');box(129,85,2,12,'#534546')
      box(113,64,9,7,'#f8aa42')
    }
    ellipse(215,129,80,18,'#723839');ellipse(215,127,77,17,'#e49255')
    ellipse(215,127,69,14,'#893f3b')
    for(let i=-1;i<=1;i++)box(207+i*28,127,14,2,'#ffbf75')
    const table=decor[0]==='table'
    for(let x of [146,258]){
      box(x,103,23,19,plum);box(x+2,102,19,12,amber)
      box(x,111,24,6,'#eba963')
    }
    if(me)g.person(b,-1,159,119,{scale:2,style:g.life.origins[photo?.origin??actor.origin]})
    if(mate)g.person(b,id,269,119,{scale:2,flip:true})
    const y=table?93:103,x=table?177:185,width=table?74:58
    for(const col of [x+3,x+width-10])box(col,y+6,7,125-y,plum)
    box(x-1,y,width+2,10,plum);box(x,y,width,7,amber);box(x,y,width,2,glint)
    if(dinner)for(const u of [192,232]){
      box(u-7,y-7,15,8,cream);box(u-9,y-6,19,3,'#fff8ca')
      box(u-6,y-9,13,3,'#e49442');box(u-3,y-10,4,3,'#548139')
      line(u+5,y-7,u+10,y-15,plum)
    }
    box(205,y-8,12,8,pine);box(214,y-6,6,4,pine);box(209,y-10,5,2,plum)
    if(dark)box(0,0,400,152,'#24174249')
    else if(!evening)poly([[150,76],[226,76],[275,152],[185,152]],'#fff4ad28')
    box(0,0,400,6,plum);box(0,6,400,2,wood)
    for(let col of [54,200,351]){
      const h=col===200?18:9
      box(col,0,2,h+6,plum)
      poly([[col-11,h+12],[col-4,h+2],[col+4,h+2],[col+12,h+12]],pine)
      box(col-11,h+12,24,2,glint)
      if(dark||evening){
        ellipse(col,h+15,4,3,cream);glow(col,h+15,36,'#ffae3a98')
      }
    }
  }
  g.roomView=roomView
})(Bay)
