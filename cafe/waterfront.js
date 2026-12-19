(function(game){
  'use strict'
  const {places,iso,painter,rng,brush,surface,mix}=game
  const order=[...places].sort((a,b)=>a.x+a.y-b.x-b.y)
  function quay(b,night){
    const {box,ellipse,line,poly}=b
    const {tree,block,tile}=painter(b,night)
    const r=rng(819)
    for(const [i,j] of [[-5,9],[9,-5]]){
      const flip=i>0
      const pos=(x,y)=>flip?[y,x]:[x,y]
      const size=(a,b)=>flip?[b,a]:[a,b]
      block(...pos(-8,9),...size(8,27),-15,13,'#b3b08c','#967e60','#756768')
      tile(...pos(-8,9),...size(7.8,26.8),-2,'#9fb959')
      tile(...pos(-9.2,9),...size(.75,26.8),-2,'#849791')
      tile(...pos(-8,8),...size(7.9,.9),-2,'#849791')
      for(let k=-2;k<=19;k+=.7){
        const [x,y]=pos(-4.1,k)
        const [u,v]=iso(x,y,0)
        box(u,v,2,8,'#9c8c70')
        if(Math.abs(k-8)<.99)continue
        tree(...pos(-4.7-r(8)/10,k),.6+r(8)/10,r(12)<2?2:r(2))
      }
      for(let k=1;k<19;k+=1.75){
        if(Math.abs(k-8)<2)continue
        block(...pos(-6.56,k),...size(3.3,1.45),1,8,'#737f72','#b1bc9a','#738784')
        for(let a=0;a<2;a++){
          const x=-6.5-a*.98,z=16+r(40)
          block(...pos(x,k),1.4,1.2,9,z,'#ecd8af','#d2b189','#869c9d')
          for(let s=12;s<z+3;s+=6)for(let n=0;n<4;n++){
            const [u,v]=iso(...pos(x+.59,k-.38+n*.24),s)
            box(u,v,3,3,night&&r(2)?'#f5b96a':'#52787c')
          }
          if(r(5)===1){
            const [u,v]=iso(...pos(x,k),z+8)
            box(u,v-28,1,28,'#4f6467');box(u-1,v-29,3,3,'#dc5040')
          }
        }
      }
      const cross=(a,t,h)=>iso(...pos(a,t),h)
      for(let k=0;k<26;k++){
        const x=-4.55+k*.154,z=Math.floor(Math.sin(k*Math.PI/25)*7)
        block(...pos(x,8),...size(.163,1.16),z-4,4,k%2?'#bb976d':'#d8af78','#835c51','#65494b')
        if(k%5===0)block(...pos(x,8),...size(.13,1.22),-15,z+13,'#93836b','#88664c','#5d504a')
        for(const s of [-.56,.56]){
          const [a,c]=cross(x,8+s,z)
          if(k%5===0)box(a-1,c-8,3,10,'#923628')
          box(a-2,c-8,5,2,'#db6540')
        }
      }
    }
    // Reeds, rocks and foam break up the foreground, leaving the routes for boats clear.
    for(let j=0;j<2;j++){
      for(let k=0;k<9;k++){
        const u=23+r(55)/10,v=k*2.5+r(3)
        const [x,y]=j?iso(u,v,-13):iso(v,u,-13)
        for(let t=0;t<6;t++){
          const a=x+r(40)-16,b=y+r(17)-8,l=r(10)+3
          ellipse(a,b,l+5,3,'#d6ffdf')
          ellipse(a,b,l+3,2,'#53a29b')
          poly([[a-l,b],[a-l+3,b-l*.55],[a,b-l*.7],[a+l,b],[a+1,b+2]],'#487878')
          line(a-l+3,b-l*.55,a,b-l*.7,'#dbd6a1',2)
          if(k%2===0)for(let t=0;t<5;t++)line(a,b-3,a+r(9)-4,b-6-r(9),'#51734b')
        }
      }
    }
  }
  function boat(b,x,y,k){
    const {poly,box,line,ellipse}=b
    ellipse(x,y+2,19,4,'#21445c55')
    for(let i=0;i<4;i++)box(x-19-4*i,y+i%2*3,9,1,'#e3f8e8bb')
    poly([[x-15,y-7],[x+19,y-7],[x+13,y],[x-10,y]],'#58413a')
    box(x-14,y-6,29,2,'#f3b456')
    if(k){
      box(x-7,y-16,17,9,'#ffecbb')
      for(let j=0;j<3;j++)box(x-5+j*5,y-14,3,5,'#3d6370')
      box(x-9,y-17,21,2,'#c14c30');box(x-1,y-25,3,8,'#314e5e')
      box(x-3,y-26,7,2,'#e97244')
    }else{
      box(x,y-34,1,28,'#553944')
      poly([[x+2,y-30],[x+14,y-10],[x+2,y-9]],'#ffedbd')
      poly([[x-1,y-25],[x-12,y-11],[x-1,y-10]],'#f5e3ba')
      poly([[x,y-34],[x,y-30],[x-9,y-31]],'#dd5836')
    }
    line(x-6,y+3,x+12,y+3,'#d2f0cd88')
  }
  function shore(dark) {
    const c=surface(1660,1320),ctx=c.getContext('2d')
    ctx.translate(830,470)
    const b=brush(ctx)
    quay(b,dark)
    ctx.globalCompositeOperation='source-atop'
    b.box(-830,-470,1660,1320,dark?'#1434608e':'#b7e6e483')
    return c
  }
  function island(dark) {
    const c=surface(968,612),ctx=c.getContext('2d')
    ctx.translate(484,112)
    const b=brush(ctx),{base,house,tree,block}=painter(b,dark)
    for(let j=4;j>0;j--){
      const size=17.55+j*.31
      block(8,8,size,size,-16,1,['','#2e75738a','#3a969989','#6fccbd66','#ace1c969'][j],'#36888c44','#34868c44')
    }
    base()
    for(let k=0;k<16;k+=1){
      if(k!==8&&k!==7){
        tree(-.59,k,.55+(k%4)*.08,k%2);tree(k,-.59,.66+(k%3)*.08,k%2)
      }
    }
    for(const lot of order)house(lot)
    for(let k=0;k<16;k+=1){
      if(Math.abs(k-3)>1&&Math.abs(k-11)>1&&k%4!==0)tree(k,16.6,.65,k%3===0?2:1)
      if(k%4)tree(16.57,k,.57,k%2)
    }
    return c
  }
  const cache={}
  function paintBay(b,w,time) {
    const {ctx,box,ellipse,glow}=b
    const {alpha,filter,water,haze,dark}=game.sky(w.t)
    const key=dark?'night':'day'
    if(!cache[key])cache[key]={shore:shore(dark),island:island(dark)}
    const sprites=cache[key]
    const g=ctx.createLinearGradient(0,-130,0,520)
    g.addColorStop(0,haze);g.addColorStop(1,water)
    box(-1600,-1200,3200,2600,g)
    const r=rng(1173)
    for(let i=0;i<1900;i++){
      const x=r(1600)-800,y=r(1100)-400,span=r(17)
      if(y>Math.abs(x)/2&&y<394-Math.abs(x)/2)continue
      const phase=Math.sin(time*.9+i*11)
      const c=dark?'#abc9f447':i%3?'#edffde91':'#1f899777'
      if(phase>-.3)box(x+phase*5,y,2+span,1,c)
      if(i%13===0&&phase>.64){box(x+2,y-2,1,4,c);box(x,y,5,1,c)}
    }
    ctx.drawImage(sprites.shore,-830,-470)
    boat(b,-258+Math.sin(time*.044)*37,366+Math.sin(time*1.5)*2,0)
    boat(b,293+Math.sin(time*.035)*48,346+Math.cos(time*1.7)*2,1)
    ctx.drawImage(sprites.island,-484,-112)
    const mist=ctx.createLinearGradient(0,-158,0,24)
    mist.addColorStop(0,dark?'#1e385ffe':'#b9e1dafe')
    mist.addColorStop(1,'#cfebd700')
    box(-980,-950,1960,980,mist)
    for(const id of [5,9,10,3]){
      const h=id===9?62:id===3?68:51
      const [x,y]=iso(places[id].x+.18,places[id].y-.55,h)
      for(let i=0;i<5;i++){
        const u=(i*2.4+time*2)%12
        ellipse(x+Math.sin(time*.6+i)*2+u*.45,y-u*2,2+(i%2),2,'#fcf9e083')
      }
    }
    ctx.globalAlpha=alpha
    box(-1600,-1200,3200,2600,filter)
    ctx.globalAlpha=1
    if(dark){
      ctx.save();ctx.globalCompositeOperation='lighter'
      for(const lot of places){
        const [x,y]=iso(lot.x-1.35,lot.y+1.36,18)
        glow(x,y,24,'#ff9a315e');box(x-2,y-2,4,4,'#ffdb7a')
        const [a,c]=iso(lot.x,lot.y,22)
        if(lot.type!=='park')glow(a,c,37,'#ff983c61')
      }
      for(let i=1;i<16;i+=2){
        const [x,y]=iso(i,16.9,-16)
        for(let j=0;j<6;j++)box(x+Math.sin(time*1.7+i*j)*5,y+j*3,r(11)+2,1,'#ffab5148')
      }
      ctx.restore()
    }
  }
  Object.assign(game,{paintBay})
})(Bay)
