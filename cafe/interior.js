// Counter view, drawn in its own 448 × 236 pixel space. Timestamps come from the same city.
(function(game){
  'use strict'
  const {mix,rng,sky,person,brush}=game
  const ink='#291f2b',oak='#663b37',honey='#e59a51',light='#fff0b6',brass='#d8924b'
  function vista(b,t,time,dark) {
    const {box,line,ellipse,poly,glow}=b
    const r=rng(778),dusk=t%1440>=1020
    const c=dark?['#1b2141','#784a70','#284160','#69a5bf']:dusk?
      ['#dc856d','#ffe39a','#5f8d96','#ffcf86']:['#5eb4d5','#ffe7ac','#4599ae','#a2e5ce']
    for(let i=0;i<32;i++)box(196,i*4,252,4,mix(c[0],c[1],i/32))
    const sx=367,sy=52
    glow(sx,sy,60,dark?'#ffe4b53a':'#ffff9c98')
    ellipse(sx,sy,13,13,dark?'#f6eacf':'#fff5b4')
    if(dark)ellipse(sx-5,sy-4,13,13,mix(c[0],c[1],.37))
    if(dark){
      for(let j=0;j<38;j++)box(225+r(225),8+r(70),1,1,light)
    }else{
      for(let j=0;j<20;j++){
        const x=185+(r(300)+Math.floor(time*.55))%300,y=40+r(42)
        for(let k=0;k<4;k++)ellipse(x+r(28),y+r(3),r(10)+5,r(4)+1,'#fff3d778')
      }
    }
    for(let j=0;j<2;j++){
      const roof=dark?['#524060','#32304c'][j]:['#88a3a7','#568084'][j]
      for(let x=190;x<452;){
        const width=8+r(22),y=62+j*18+r(40)
        box(x,y,width,128-y,roof);box(x+3,y-3,5,4,roof)
        for(let a=x+2;a<x+width-3;a+=4)for(let u=y+3;u<119;u+=6){
          if(r(3))box(a,u,2,3,dark&&r(2)?'#ffc472':j?'#415773':'#aad9d0')
        }
        x+=width
      }
    }
    box(278,66,15,60,dark?'#3e3354':'#ad6664')
    poly([[275,66],[285,41],[296,66]],dark?'#242b4a':'#226271')
    box(285,36,1,12,ink);ellipse(285,74,5,5,light);line(285,70,285,74,ink);box(285,74,4,1,ink)
    box(210,118,245,57,c[2])
    for(let n=0;n<94;n++){
      const x=r(230)+215,y=120+r(50)
      box(x+Math.sin(time+y)*3,y,r(15)+1,1,n%4===1?c[3]:'#e9f6d735')
    }
    for(let i=0;i<3;i++){
      const x=208+i*85
      box(x,102,85,29,dark?'#353147':'#725656')
      ellipse(x+42,131,34,22,c[2])
      box(x,104,86,3,'#b58257')
      for(let j=0;j<85;j+=6)box(x+j,96,2,8,'#513849')
      box(x,96,85,2,'#513849')
      box(x+4,85,2,12,ink);box(x+3,83,4,6,light)
      if(dark)glow(x+5,86,13,'#ffb94482')
    }
    box(208,154,241,44,dark?'#423c53':'#b48a74')
    for(let j=0;j<90;j++)box(218+r(230),154+r(38),r(16),1,dark?'#6a5267':'#e9b177')
    box(215,144,234,3,'#423743')
    for(let i=230;i<=450;i+=32)box(i,145,3,11,'#523836')
  }
  function pot(b,x,y,s,seed){
    const {line,box,ellipse}=b,r=rng(seed)
    for(let i=0;i<14;i++){
      const a=x+r(28*s)-14*s,c=y-6-r(23*s)
      line(x,y,a,c,'#284638',2)
      ellipse(a,c,Math.ceil(4*s),Math.ceil(3*s),['#447043','#296354','#73a452','#7c923e'][i%4])
      box(a-2,c-1,3,1,'#b3bf56')
    }
    box(x-7*s,y,14*s,12*s,'#ac5837');box(x-8*s,y,16*s,4*s,'#ed964b');box(x-4*s,y+4*s,3*s,7*s,'#de7937')
  }
  function shelf(b,t) {
    const {box,line,poly,ellipse,glow}=b,r=rng(177)
    box(0,0,219,183,'#9c593d')
    for(let k=0;k<15;k++){
      box(15*k,0,14,176,mix('#8b4b3a','#c9824a',r(10)/12))
      for(let i=0;i<12;i++)box(15*k+r(14),r(157),1,9,'#69343440')
    }
    // Brass wall clock
    ellipse(173,60,19,19,ink);ellipse(173,60,17,17,brass);ellipse(173,60,15,15,light)
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6
      box(173+Math.sin(a)*12,60-Math.cos(a)*12,1,2,oak)
    }
    for(const [angle,len] of [[t/720*2*Math.PI,8],[t/60*2*Math.PI,12]])
      line(173,60,173+Math.sin(angle)*len,60-Math.cos(angle)*len,ink)
    box(15,40,68,54,ink);box(17,42,64,50,'#edaf6a');box(19,44,60,46,'#204641')
    // Chalk drawing of coffee, menu lines and prices.
    box(42,53,13,8,light);box(44,61,9,1,light);box(39,64,19,1,light)
    box(55,54,4,5,light);box(55,55,3,3,'#204641')
    for(let i=0;i<3;i++)box(44+i*4,48,1,3,light)
    for(let j=0;j<3;j++){
      for(let i=0;i<7;i++)box(25+i*4,70+6*j,1+r(3),1+r(2),'#d2c596')
      box(66,70+6*j,7,2,'#e7a563')
    }
    for(let k=0;k<2;k++){
      for(let i=0;i<5;i++){
        const x=95+i*10,y=61+k*25,h=8+r(9)
        box(x,y-h,8,h,ink);box(x+1,y-h+1,6,h-2,['#bc6242','#5a8377','#823933'][r(3)])
        box(x+2,y-h+2,1,3,light);box(x,y-h,8,2,honey)
        box(x+1,y-7,6,4,'#ffe0a0')
      }
      box(90,62+k*25,58,4,oak);box(90,61+k*25,58,2,'#ffb463')
    }
    box(0,109,211,40,oak);box(0,108,213,4,honey)
    for(let i=0;i<8;i++){box(26*i,113,2,34,ink);box(26*i+16,120,6,2,brass)}
    pot(b,14,98,.78,7);pot(b,198,96,.95,814)
    // Espresso machine
    box(36,80,51,28,ink);box(38,82,47,23,'#663842')
    box(38,82,47,9,'#eb9852');box(38,82,47,2,'#ffdc8e')
    box(40,90,42,2,'#942f28')
    for(let j=0;j<2;j++){
      const x=51+j*21
      ellipse(x,87,3,3,light);box(x-2,93,4,3,'#db9b5c');box(x-7,94,7,2,ink)
      box(x-4,99,9,6,'#fae0ac')
    }
    for(let k=0;k<3;k++)box(40+k*12,76,9,5,'#ffe5b8')
    box(34,106,56,2,brass)
    glow(72,53,58,'#ffb2323d')
  }
  function pendant(b,x,y,time){
    const {line,ellipse,poly,box,glow}=b
    box(x,0,2,y-3,ink)
    box(x-3,y-8,7,7,'#bd7641')
    glow(x,y+10,42,'#ffc4558a');glow(x,y+28,55,'#f59a3d47')
    ellipse(x,y+7,4,6,'#fff0ae')
    poly([[x-12,y+9],[x-5,y-1],[x+5,y-1],[x+13,y+9]],'#193e3c')
    line(x-10,y+7,x-5,y,'#488477',2);box(x-12,y+8,26,2,honey);box(x-10,y+10,22,1,'#fff1aa')
    glow(x,y+11,15,'#ffde8cb0')
  }
  function umbrella(b,x,y,red,wet,t){
    const {box,line,poly,ellipse,glow}=b
    const c=red?['#93353d','#df4540','#ff7954']:['#233f90','#2c76d1','#5cb9f3']
    ellipse(x,y,29,5,'#2518276b')
    if(wet){
      ellipse(x,y,25,4,'#84c1d3a6')
      box(x-18,y-1,15,1,'#e1fcfd')
    }
    box(x-1,y-40,3,40,'#261f2e');box(x,y-32,1,30,honey)
    ellipse(x,y-1,8,2,ink)
    const top=y-51
    box(x-1,top-4,3,6,ink)
    poly([[x-29,top+21],[x-25,top+11],[x-15,top+4],[x,top],[x+17,top+5],[x+26,top+13],[x+30,top+22]],ink)
    poly([[x-28,top+20],[x-24,top+12],[x-14,top+5],[x,top+1],[x+16,top+6],[x+25,top+14],[x+28,top+21]],c[0])
    for(let j=0;j<4;j++){
      const a=x-28+j*14
      poly([[x,top+1],[a+14,top+21],[a,top+21]],c[1+(j%3===0?0:j%2?1:-1)])
      ellipse(a+7,top+21,7,3,c[j===2?0:1])
      if(wet){
        box(a+3,top+15,3,2,'#8ac4e5');box(a+4,top+14,1,1,'#f9ffff')
        box(a+1,top+24+((t*20+j*6)%23),1,3,'#d8f5ff')
      }
    }
    line(x-17,top+6,x-24,top+13,c[2],2)
  }
  function room(ctx,w,scene,time) {
    const b=brush(ctx),{box,poly,line,ellipse,glow}=b
    const t=scene?.t??w.t,d=game.day(t),{dark}=sky(t)
    const n=w.story.nights.find(r=>r.day===d&&t%1440>=1240&&(scene||t%1440<1275))
    const outcome=n?.done&&t%1440>=1260
    const visitors=scene?scene.people:w.p.filter(p=>!p.trip&&p.at===game.SHOP).map(p=>p.i)
    vista(b,t,time,dark)
    const rain=outcome?n.weather:0
    if(rain){
      const r=rng(133)
      for(let i=0;i<(rain===3?110:34);i++){
        const x=rain===3?210+r(240):(rain===1?280:353)+r(50)
        const y=(r(500)+time*(119+r(61)))%140
        line(x,y,x-2,y+6,'#dfecffa8')
      }
    }
    if(n){
      umbrella(b,305,178,n.left===0,outcome&&n.wet.includes(n.left),time)
      umbrella(b,378,178,n.left===1,outcome&&n.wet.includes(1-n.left),time)
    }
    box(0,187,448,56,'#64383b')
    for(let i=0;i<7;i++)box(0,188+i*8,448,7,mix('#a76241','#6d3b3a',i/7))
    for(let j=-8;j<9;j++)line(220+j*44,186,220+j*84,236,'#552d32')
    shelf(b,t)
    for(const a of [214,258,340,423,443]){
      box(a-4,0,9,191,ink);box(a-2,0,5,185,oak);box(a+1,0,2,182,'#b56a42')
    }
    box(205,39,244,7,oak);box(210,46,238,2,'#ffa961')
    box(207,183,241,8,ink);box(207,184,241,3,'#bd7643')
    for(let i=0;i<13;i++){
      const x=208+i*20
      const c=i%2?'#a43636':'#e1aa64'
      box(x,5,20,26,c);ellipse(x+10,30,10,6,c)
      box(x+3,6,2,24,'#ffd48540')
    }
    box(0,0,448,13,ink);box(0,10,448,6,'#653739');box(0,15,448,2,'#ad6a3e')
    box(0,23,214,4,oak)
    pendant(b,39,22,time);pendant(b,119,22,time);pendant(b,235,47,time)
    if(!dark){
      for(let i=0;i<3;i++){
        const x=226+i*83
        poly([[x,49],[x+36,49],[x-35,234],[x-81,234]],'#ffd27d29')
      }
    }
    for(let i=0;i<15;i++){
      const x=180+(i*35+time*4)%253,y=(i*67+time*3)%175
      box(x,y,1,1,'#ffe4a686')
    }
    const staff=scene?game.C:visitors.find(i=>game.people[i].work===game.SHOP&&w.p[i].action==='上班')
    if(staff!==undefined&&visitors.includes(staff))person(b,staff,147,157,{scale:3,blink:time%4.8<.16,offer:true})
    box(0,147,207,63,ink);box(0,154,201,50,'#603437')
    for(let i=0;i<11;i++){
      box(i*18,155,16,48,'#864637');box(i*18,155,2,48,'#a45739')
      box(i*18+4,163,1,34,'#9a5037')
    }
    box(0,161,202,3,oak);box(0,198,203,4,'#482d2a')
    box(0,139,210,14,ink);box(0,140,210,5,'#e09a57');box(0,144,209,3,'#b36334');box(0,140,210,1,'#ffdf81')
    // Display case, croissants and cups
    box(21,109,66,31,ink);box(24,112,60,25,'#48605f');box(25,112,16,25,'#93b4a164')
    for(let j=0;j<2;j++){
      for(let k=0;k<4;k++){
        const x=31+14*k,y=120+13*j
        ellipse(x,y,6,3,'#a95931');ellipse(x,y-1,5,3,'#ed9e42')
        box(x-3,y-3,2,3,birch);box(x,y-3,2,2,birch)
      }
      box(23,124+12*j,61,2,brass)
    }
    for(let j=0;j<2;j++){
      const x=93+j*16
      box(x,132,10,8,light);box(x-2,139,14,1,brass)
      for(let i=0;i<5;i++)box(x+4+Math.sin(i+time*3)*2,130-((time*5+i*4)%18),2,3,'#fff8c499')
    }
    box(160,132,22,7,'#fff0b6');box(162,130,19,7,'#fff6d1')
    box(164,132,11,1,oak);box(164,134,8,1,oak)
    if(sky(t).dark)glow(120,100,114,'#f4a24a15')
    visitors.filter(i=>i!==staff).slice(0,4).forEach((i,j)=>{
      const x=[232,279,102,54][j],y=[196,209,219,212][j]
      ellipse(x,y+1,20,4,'#311f3488')
      person(b,i,x,y,{scale:3,flip:j<2,blink:(time+i*.9)%4<.16,offer:j===0})
    })
    // Foreground table and a sleeping cat under the windowsill
    ellipse(395,222,55,9,'#3223316c')
    box(376,204,10,35,ink);ellipse(381,204,48,12,ink);ellipse(381,201,48,11,'#a85d37')
    ellipse(381,199,46,10,'#e8a65f');pot(b,411,177,1.18,132)
    ellipse(367,199,18,5,'#9e4b2e')
    ellipse(366,194,14,6,'#ce6c31');ellipse(371,194,11,6,'#f19341')
    const bob=Math.round(Math.sin(time*2)*.7)
    ellipse(356,193+bob,7,6,'#f6af5b')
    for(const x of [350,358]){
      poly([[x,190+bob],[x+1,183+bob],[x+6,190+bob]],'#e48b37')
      box(x+1,193+bob,3,1,ink)
    }
    box(355,195+bob,2,1,'#8d4831');box(361,198,19,2,'#ffd787')
    pot(b,10,208,1.85,111)
    if(!scene&&!game.streetScene(w).lit){
      box(0,0,448,236,'#131d446e')
      glow(119,34,60,'#efa44964')
    }
  }
  const birch='#ffda79'
  Object.assign(game,{room})
})(Bay)
