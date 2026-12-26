// A studio window on the quay, with a mixing desk, warm dial lamps and a ribbon mic.
(function(g){
  'use strict'
  function studio(canvas,t){
    const b=g.brush(canvas.getContext('2d'))
    const {box,ellipse,line,poly,glow}=b,r=g.rng(1968)
    const dark=g.sky(t).dark,ink='#221f32',brass='#ce834e',warm='#ffbf61',cream='#ffeaae',pine='#244849'
    box(0,0,408,205,ink)
    for(let y=0;y<110;y+=2)box(0,y,408,2,g.mix(dark?'#1c2340':'#3d7492',dark?'#a16461':'#ffc679',y/110))
    const x=288
    ellipse(x,42,16,16,cream);glow(x,42,55,'#ffe79088')
    if(dark)ellipse(x+6,38,15,15,'#483d52')
    for(let i=0;i<18;i++){
      const a=40+r(318),y=15+r(45)
      for(let k=0;k<3;k++)box(a+r(8),y+r(4),r(22),2,'#fff1bf5e')
    }
    for(let layer=0;layer<2;layer++)for(let j=0;j<408;){
      const width=r(20)+10,y=48+layer*19+r(30)
      const c=layer?'#284855':'#636178'
      box(j,y,width,108-y,c);box(j+2,y-4,width-8,5,c)
      if(r(3)===0)box(j+6,y-16,1,15,c)
      for(let k=0;k<width-5;k+=5)for(let n=y+1;n<100;n+=6){
        box(j+k+2,n,2,3,r(4)?'#e7b778':'#427480')
      }
      j+=width
    }
    box(50,100,332,34,'#305c70')
    for(let j=0;j<168;j++)box(55+r(300),101+r(27),r(11),1,r(4)?'#58939b':'#fac277')
    // Radio tower reflected against the evening sky.
    for(const s of [-1,1]){
      line(233,18,233+15*s,102,ink,2)
      for(let i=0;i<6;i++){
        line(233+2*i*s,24+i*12,233-(i+1)*2*s,36+i*12,ink)
        line(233+2*i*s,24+i*12,233-2*i*s,24+i*12,ink)
      }
    }
    box(233,9,2,34,ink);ellipse(233,13,2,2,'#ff5d39');glow(233,13,9,'#ff7039bd')
    for(let a of [48,130,321,363]){box(a,0,8,140,ink);box(a,8,2,113,'#725044')}
    box(40,115,330,14,ink);box(40,115,330,2,brass)
    // Curtains and wooden acoustic panels.
    for(let k=0;k<6;k++)for(let j=0;j<2;j++){
      const u=j?359+8*k:k*8
      box(u,0,7,130,k%2?'#633638':'#884335');box(u,0,1,120,'#b86641')
    }
    for(let k=0;k<6;k++)box(0,5*k,408,4,k%2?'#593039':'#81433c')
    box(0,0,408,7,ink)
    for(const k of [26,365]){
      box(k,0,2,26,ink)
      poly([[k-11,32],[k-4,22],[k+4,22],[k+12,32]],pine)
      box(k-11,32,24,3,warm);ellipse(k,35,4,3,cream);glow(k,36,33,'#ffad4f92')
    }
    // Stacks of records, tape reels and an on-air indicator.
    for(let y=0;y<2;y++){
      box(14,63+32*y,75,36,ink)
      for(let i=0;i<13;i++){
        const top=63+32*y+r(6)+2
        box(18+i*5,top,4,93+32*y-top,[brass,'#52817c','#e3b271','#b54934','#945f45'][r(5)])
        box(19+i*5,top+5,2,5,'#fee0a4')
      }
    }
    box(10,60,87,4,brass);box(10,92,87,4,brass)
    box(22,39,61,21,ink);box(24,41,57,16,'#a5332a');box(25,42,55,14,'#ef5633')
    const chars=['111101101101111','101111111111101','000000000000000','010101111101101','111010010010111','110101110101101']
    for(let j=0;j<6;j++)for(let i=0;i<15;i++)if(chars[j][i]==='1')box(30+j*8+i%3*2,44+Math.floor(i/3)*2,2,2,cream)
    glow(50,50,28,'#ff592954')
    box(311,80,78,49,ink);box(314,82,72,40,'#ad6647')
    box(316,84,68,35,pine)
    for(let x of [334,366]){
      ellipse(x,99,14,14,ink);ellipse(x,99,12,12,'#d69462')
      for(let j=0;j<3;j++)ellipse(x+7*Math.sin(2.1*j),99+7*Math.cos(2.1*j),4,4,ink)
      ellipse(x,99,3,3,cream)
    }
    box(0,128,408,76,'#874336')
    for(let i=0;i<8;i++){
      box(0,128+i*10,408,2,'#653039')
      for(let j=0;j<12;j++)box(r(390),131+i*10+r(6),2+r(36),1,'#c36844')
    }
    // Mixing console.
    poly([[20,133],[152,133],[176,192],[3,192]],ink)
    poly([[22,134],[150,134],[169,187],[9,187]],'#31505a')
    for(let i=0;i<11;i++){
      const x=27+i*11,y=153+r(24)
      box(x,151,3,32,ink)
      box(x-2,y,8,8,ink);box(x-2,y,8,5,i%4===1?'#eb6943':cream)
      box(x-2,139,7,8,ink)
      for(let k=0;k<3;k++)box(x,144-2*k,3,1,r(3)?'#a7dc81':warm)
    }
    // Suspended microphone with brass grille.
    line(28,117,112,29,ink,5);line(110,29,189,49,ink,5)
    line(28,118,110,35,brass);line(113,32,189,53,brass)
    ellipse(113,32,6,6,ink);ellipse(113,32,3,3,gold)
    line(190,50,190,65,ink,3)
    ellipse(190,73,15,12,ink);box(175,72,31,33,ink);ellipse(190,103,15,10,ink)
    ellipse(190,73,12,10,brass);box(178,72,25,29,brass)
    for(let k=0;k<7;k++)box(181,70+k*4,19,2,ink)
    box(189,64,3,36,warm);box(180,102,21,4,'#a94d39')
    box(169,89,3,28,'#27212f');box(210,89,3,28,'#27212f')
    box(169,114,44,4,ink);box(185,118,11,7,ink)
    glow(190,82,41,'#ffc62921')
    // Receiver and its luminous frequency scale.
    box(218,132,116,54,ink);box(221,135,110,47,brass)
    box(225,139,102,39,'#572c2d')
    box(251,144,69,17,ink);box(254,147,63,11,warm)
    for(let i=0;i<20;i++)box(255+i*3,148,1,i%4?4:7,ink)
    box(287,146,2,13,'#cf462f')
    for(let i=0;i<7;i++)box(230,143+i*5,15,2,ink)
    for(let x of [260,281,309]){
      ellipse(x,170,8,8,ink);ellipse(x,170,6,6,'#c38457');line(x,170,x+3,166,cream,2)
    }
    glow(285,152,31,'#ff983336')
    ellipse(370,169,23,7,'#602f2a');box(355,140,29,26,cream)
    box(383,145,9,13,cream);box(384,148,5,7,wood)
    ellipse(369,140,14,4,cream);ellipse(369,140,11,3,wood)
    box(360,151,18,5,'#317170')
  }
  const gold='#e39a4b',wood='#70332a'
  g.studio=studio
})(Bay)
