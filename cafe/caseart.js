// Illustration for the ward's unattended parcel counter and its evidence markers.
(function(g){
  'use strict'
  const ink='#352433',wood='#683739',copper='#a95837',gold='#e59b4f',lamp='#ffce77',paper='#ffe3aa',white='#fff2c9',petrol='#19433f'
  const spots=[[108,161],[329,74],[246,164],[390,166]]
  const colors=['#ab5726','#286780','#9e5836','#245e54','#ab4344','#704386','#875f23','#4a5f88']
  function seal(canvas,id){
    const b=g.brush(canvas.getContext('2d')),{box,line,ellipse,poly}=b
    const c=colors[id]
    ellipse(16,16,15,15,c)
    ellipse(16,16,13,13,white)
    ellipse(16,16,12,12,c)
    if(id===0){
      poly([[6,11],[11,7],[15,7],[16,12],[18,7],[23,8],[26,12],[17,20],[15,20]],white)
      line(15,18,16,24,white,2);line(9,11,15,18,c);line(22,10,16,18,c)
    }
    if(id===1){
      poly([[6,21],[11,19],[14,16],[17,11],[22,10],[25,15],[20,13],[18,15],[19,19],[24,21],[17,23],[12,21]],white)
      box(9,13,2,2,white);box(12,9,3,2,white)
    }
    if(id===2){ellipse(15,16,8,8,white);ellipse(19,13,7,7,c);box(20,11,3,1,white);box(21,10,1,3,white)}
    if(id===3)poly([[6,12],[13,13],[18,10],[16,14],[26,13],[20,17],[22,24],[16,20],[11,23],[12,17]],white)
    if(id===4){
      for(const [x,y] of [[16,11],[10,15],[22,15],[12,21],[20,21]])ellipse(x,y,4,4,white)
      ellipse(16,16,3,3,c);ellipse(16,16,1,1,white)
    }
    if(id===5)for(let i=0;i<4;i++){
      poly([[15,16],[11,7],[18,7],[18,12]],white)
      b.ctx.translate(32,0);b.ctx.rotate(Math.PI/2)
    }
    if(id===6)poly([[16,6],[19,13],[26,13],[20,18],[22,25],[16,21],[10,25],[12,18],[6,13],[13,13]],white)
    if(id===7){
      ellipse(16,14,9,6,white);poly([[7,14],[25,14],[19,23],[13,23]],white)
      for(let n=-2;n<=2;n++)line(16+n,22,16+n*3,11,c)
    }
  }
  function number(b,n,x,y,color){
    const digits=['010110010010111','110001010100111','110001010001110','101101111001001']
    for(const [i,s] of [...digits[n-1]].entries())if(s==='1')b.box(x+(i%3)*2,y+Math.floor(i/3)*2,2,2,color)
  }
  function draw(canvas,c,finished=false){
    const b=g.brush(canvas.getContext('2d'))
    const {box,line,ellipse,poly,glow,ctx}=b
    const p=c.place,t=c.started,dark=g.sky(t).dark
    const r=g.rng(330+p*53)
    const wall=['#437974','#526675','#916043','#716043'][p%4]
    const shadow='#35203170'
    function note(x,y,w,h,tint){
      box(x+3,y+2,w,h,shadow);box(x,y,w,h,tint)
      box(x+3,y+3,w-6,2,copper)
      for(let j=8;j<h-3;j+=4)box(x+3,y+j,Math.max(3,w-7-r(6)),1,'#9e693f')
      box(x+w/2-1,y-1,3,4,ink)
    }
    box(0,0,440,216,wall)
    for(let i=0;i<28;i++){
      box(i*16,0,2,132,'#4027384d')
      for(let j=0;j<20;j++)box(i*16+r(15),r(126),1,r(12)+1,'#ffe8a315')
    }
    // Window onto the canal.
    box(10,4,99,110,ink);box(13,6,93,103,copper)
    const sky=dark?['#182646','#b17165']:['#55a6ba','#ffce89']
    for(let j=0;j<34;j++)box(18,12+j*2,83,2,g.mix(...sky,j/34))
    ellipse(74,36,10,10,white)
    if(dark)ellipse(70,33,9,9,'#44435e')
    glow(75,36,26,'#fff7bb69')
    for(let x=18;x<98;x+=10){
      const h=r(19)+12
      box(x,77-h,10,h,dark?'#313455':'#41707b')
      for(let k=0;k<6;k++)box(x+2+k%2*4,79-h+Math.floor(k/2)*5,2,3,seedLamp())
    }
    function seedLamp(){return r(3)?lamp:'#426069'}
    box(16,76,87,30,dark?'#24445d':'#438996')
    for(let i=0;i<40;i++)box(20+r(74),77+r(28),r(10)+1,1,i%3===0?'#fdbb66':'#99dac18f')
    for(let x=19;x<98;x+=27)box(x,12,4,96,wood)
    box(14,41,92,4,wood);box(8,105,105,6,ink);box(9,105,103,2,gold)
    for(let i=0;i<24;i++){
      const x=17+r(84),y=11+r(82)
      line(x,y,x-1,y+5,'#effafa8f')
    }
    // Lockers are indexed from left to right. Only a solved archive has an open door.
    const cabin=finished?g.inquiry.pair(c)%c.n:-1
    box(121,39,166,93,shadow);box(117,36,164,96,ink);box(119,38,160,89,wood)
    box(113,33,172,7,copper);box(114,33,171,2,lamp)
    const size=Math.floor(156/c.n)
    for(let i=0;i<c.n;i++){
      const x=121+i*size,open=i===cabin
      box(x,42,size-2,68,ink)
      box(x+1,43,size-4,65,open?'#37232a':'#2d554c')
      if(open){
        glow(x+size/2,83,35,'#ffa32490')
        box(x+8,77,size-18,28,gold);box(x+9,78,size-21,22,paper)
        box(x+size/2-1,77,2,28,red)
        box(x+6,85,size-14,2,red)
        ellipse(x+size/2,86,4,4,'#cb4830')
      }else{
        box(x+3,44,size-8,61,'#39847a')
        box(x+4,44,3,60,'#4b9282')
        box(x+4,45,size-9,2,'#8eb59d')
        box(x+8,50,size-18,2,petrol)
        box(x+8,54,size-18,2,petrol)
        box(x+size-11,82,5,11,petrol)
        box(x+size-10,82,3,9,lamp)
        box(x+7,92,5,5,'#24524c')
      }
      box(x+size/2-10,59,18,17,ink)
      box(x+size/2-9,60,16,14,gold)
      box(x+size/2-8,61,14,12,paper)
      number(b,i+1,x+size/2-4,62,wood)
    }
    box(118,112,162,7,'#7d4331');box(118,112,162,1,gold)
    for(let x=121;x<280;x+=26){box(x,120,24,11,copper);box(x+9,123,6,2,lamp)}
    // Red thread and fragments on a cork board.
    box(294,24,105,83,ink);box(296,26,101,79,'#804535')
    box(300,30,93,69,'#b3804e')
    for(let j=0;j<145;j++)box(301+r(90),31+r(66),2,1,'#55332944')
    note(305,36,19,20,white);note(348,34,31,22,'#fdc06a')
    note(363,64,22,28,'#ffe5a5')
    line(314,36,374,65,'#a93530',2)
    line(374,65,332,76,'#ac3828',2)
    ellipse(314,36,2,2,'#883b25');ellipse(374,65,2,2,'#883b25')
    box(311,58,36,35,petrol);box(314,61,30,29,paper)
    for(let i=0;i<5;i++)box(319,66+i*4,21-r(10),2,'#a17c53')
    box(321,56,15,6,ink);box(322,56,13,3,glint)
    // Vines and old woodwork.
    for(const x of [10,410,431]){
      for(let i=0;i<12;i++){
        const u=x+r(12)-6,y=16+i*5
        ellipse(u,y,6,4,'#224e40');box(u-4,y-3,5,3,'#659148')
      }
    }
    box(0,0,440,9,ink);box(0,8,440,4,wood)
    for(let x=5;x<440;x+=23){
      const y=17+Math.round(5*Math.sin(x*.032))
      line(x-22,17+Math.round(5*Math.sin((x-22)*.032)),x,y,'#332631')
      ellipse(x,y+4,2,3,lamp);glow(x,y+4,9,'#ffcf679e')
    }
    // Clock hands follow the moment of the hand-off.
    ellipse(198,27,18,18,ink);ellipse(198,27,16,16,gold);ellipse(198,27,14,14,paper)
    for(let i=0;i<12;i++)box(198+11*Math.sin(i*Math.PI/6),27-11*Math.cos(i*Math.PI/6),1,2,wood)
    for(const [period,len] of [[720,7],[60,10]])line(198,27,198+len*Math.sin(2*Math.PI*t/period),27-len*Math.cos(2*Math.PI*t/period),ink,2)
    // Long counter and the lamp's light cone.
    box(0,128,440,88,ink)
    for(let i=0;i<8;i++){
      const y=130+11*i
      box(0,y,440,10,i%2?'#995133':'#ae6140')
      for(let k=0;k<40;k++)box(r(440),y+r(8),7+r(16),1,k%2?'#63294044':'#ffce6c44')
    }
    box(0,127,440,3,lamp);box(0,206,440,10,wood);box(0,205,440,2,gold)
    ellipse(57,144,27,6,shadow);ellipse(54,142,19,5,petrol)
    line(54,139,28,103,ink,5);line(29,103,70,82,ink,5)
    line(55,137,29,104,gold,1);line(29,103,70,82,gold)
    ellipse(30,104,5,5,ink);ellipse(30,104,3,3,gold)
    poly([[60,90],[105,90],[185,184],[45,182]],'#ffd97830')
    poly([[55,87],[69,72],[88,73],[108,91],[54,91]],petrol)
    box(52,89,59,4,ink);box(54,92,55,2,gold)
    ellipse(80,94,9,4,white);glow(81,97,51,'#ffbf428a')
    // Open duty book and splashes of ink.
    poly([[68,143],[158,143],[177,192],[45,192]],ink)
    poly([[70,140],[154,140],[171,187],[50,187]],'#b94931')
    for(let i=0;i<2;i++){
      const s=i?1:-1
      poly([[110,142],[110+39*s,138],[110+55*s,181],[110,185]],paper)
      for(let j=0;j<8;j++)line(110+s*5,149+j*4,110+s*(33+j*2-r(7)),146+j*4,'#a67b50')
      line(110+s*3,144,110+s*3,182,'#b48858')
    }
    box(105,167,4,24,red)
    ellipse(143,172,9,5,'#4d514e')
    for(let i=0;i<6;i++)ellipse(137+r(18),165+r(12),2,1,'#464555')
    ellipse(245,181,24,7,shadow);box(230,158,30,22,ink);box(232,160,26,16,petrol)
    box(236,152,18,10,copper);box(234,151,22,4,gold)
    ellipse(245,143,10,10,wood);ellipse(243,140,8,7,red);box(239,135,8,2,lamp)
    box(270,166,30,14,ink);box(272,167,25,10,'#a23329')
    // Steel magnifying glass.
    ellipse(196,156,18,18,ink);ellipse(196,156,16,16,gold);ellipse(196,156,14,14,'#3c777e')
    ellipse(194,154,12,12,'#8fc5c2');line(188,153,194,147,white,2)
    line(205,169,223,191,ink,6);line(207,170,224,190,copper,3)
    // Distinctive site prop.
    if(p===5){
      ellipse(331,135,22,6,petrol)
      box(318,111,24,23,cream);box(341,116,7,7,cream)
      ellipse(330,111,12,4,white);ellipse(330,111,10,3,'#734432')
    }else if(p===9){
      line(301,146,336,122,'#34303c',6)
      line(302,146,336,122,'#acaf98',3)
      ellipse(339,121,8,7,'#39464a');ellipse(339,120,4,4,'#91a9a0')
    }else{
      for(let j=0;j<3;j++){
        const x=305+j*3,y=137-j*10
        box(x,y,42,12,ink)
        box(x+1,y+1,40,8,j%2?'#d78b52':'#f5d48d')
        line(x+1,y,x+20,y+7,wood);line(x+20,y+7,x+41,y,wood)
      }
    }
    if(c.n===4){
      ellipse(389,195,23,4,shadow)
      for(let i=0;i<14;i++)ellipse(377+r(26),148+r(13),6,7,i%2?white:gold)
      poly([[364,153],[414,153],[406,195],[372,195]],ink)
      poly([[367,157],[411,157],[404,193],[374,193]],'#406864')
      for(let i=0;i<6;i++)line(369+i*7,159,375+i*5,189,'#709181',2)
      box(364,153,51,4,'#a3afa0')
    }else{
      // A sleeping shop cat.
      ellipse(384,176,27,9,shadow)
      ellipse(388,164,22,13,'#ac582d');ellipse(384,161,18,12,'#d78544')
      ellipse(371,162,13,11,'#f0a354')
      for(let k=0;k<2;k++){
        const x=359+k*15
        poly([[x,157],[x+1,144],[x+12,156]],'#ee9852')
        box(x+4,162,5,2,ink)
      }
      box(370,166,3,2,'#82413a')
      line(383,175,406,170,'#fcc26e',4)
    }
    if(dark)box(0,0,440,216,'#35254924')
    if(!finished)for(let i=0;i<c.n;i++)if(c.found&(1<<i)){
      const [x,y]=spots[i]
      glow(x,y,29,'#ffe79877')
    }
  }
  const glint='#fde6a2',red='#bc3d2a',cream='#ffecb5'
  g.caseArt={seal,draw,spots}
})(Bay)
