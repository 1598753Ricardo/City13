// The serving window, pantry tiles and outdoor cart share the city's pixel palette.
(function(g){
  'use strict'
  const ink='#2a1d2c',cream='#fff1bc',gold='#f8b653',red='#c34c37',pine='#21554e'
  function bowl(b,x,y,parts,scale=1){
    const {ctx,box,line,ellipse,poly}=b
    ctx.save()
    ctx.translate(x,y);ctx.scale(scale,scale)
    ellipse(0,6,16,3,'#25142746')
    box(-7,4,15,5,ink);box(-5,6,11,2,'#f4b86b')
    poly([[-16,-5],[17,-5],[14,2],[8,7],[-8,7],[-14,2]],ink)
    poly([[-15,-5],[16,-5],[13,1],[8,5],[-7,5],[-13,1]],'#488987')
    box(-10,1,20,2,'#b4dcca')
    box(-8,3,14,2,pine)
    ellipse(0,-5,16,5,ink)
    ellipse(0,-5,15,4,'#ffda87')
    ellipse(0,-5,13,3,'#784038')
    if(parts[0]===0){
      ellipse(0,-7,12,5,'#efc388')
      ellipse(0,-8,11,5,'#fff8d0')
      for(const i of [-9,-4,0,5,8])box(i,-9+i%3,2,1,'#e6c291')
    }
    if(parts[0]===1){
      ellipse(0,-6,13,4,'#ca6333')
      for(let i=0;i<4;i++)for(let j=-9;j<9;j++)box(j,-9+i*2+Math.round(Math.sin((i+j)*.8)),1,1,'#ffdd78')
    }
    if(parts[1]!==undefined)garnish(b,parts[1],0,-10)
    ctx.restore()
  }
  function garnish(b,id,x,y){
    const {box,ellipse,poly,line}=b
    if(id===2){
      for(let i=-1;i<2;i++){
        const a=x+i*6
        poly([[a-5,y-5],[a+1,y-7],[a+4,y+3],[a-2,y+5]],'#193936')
        line(a-3,y-4,a,y+3,'#426947')
        box(a,y-4,2,1,'#8c9952')
      }
    }else if(id===3){
      ellipse(x,y+1,10,5,'#904129')
      ellipse(x,y,10,5,'#fff9db')
      ellipse(x-4,y-3,4,3,'#fff9db')
      ellipse(x+1,y-1,5,4,'#ec8f1e')
      ellipse(x+1,y-2,4,3,'#ffcc2d');box(x-1,y-3,3,1,'#ffec86')
    }else if(id===4){
      for(let k=-1;k<=1;k++){
        ellipse(x+k*6,y-3,4,5,'#295c33')
        ellipse(x+k*6-1,y-4,3,4,'#82b446')
        line(x+k*6,y-4,x+k*3,y+3,'#c5e377',2)
      }
    }
  }
  function icon(canvas,id){
    const b=g.brush(canvas.getContext('2d'))
    b.ctx.clearRect(0,0,42,36)
    if(id<2)bowl(b,21,24,[id])
    else {
      b.ellipse(21,22,16,7,ink)
      b.ellipse(21,20,16,7,'#fff4c7');b.ellipse(21,20,13,5,'#e9bd85')
      garnish(b,id,21,18)
    }
  }
  function tinyCart(b,x,y,t=0){
    const {box,ellipse,line,glow}=b
    ellipse(x,y+3,18,4,'#1b243b52')
    for(const u of [x-10,x+10]){
      ellipse(u,y,4,4,ink);ellipse(u,y,2,2,'#d59956')
      box(u-1,y-23,3,19,'#52343a')
    }
    box(x-14,y-10,29,10,ink)
    box(x-13,y-9,27,8,red)
    box(x-15,y-11,31,3,gold)
    box(x-13,y-6,27,1,cream)
    box(x-15,y-25,30,7,ink)
    for(let i=0;i<7;i++){
      const a=x-14+4*i
      box(a,y-24,4,6,i%2?cream:red)
      box(a+1,y-18,2,1,i%2?cream:red)
    }
    ellipse(x+13,y-15,3,4,'#ffb345')
    glow(x+13,y-15,9,'#ffb43585')
    box(x-6,y-14,7,3,cream)
    box(x-4,y-16-(t%2),2,2,'#fff5dc')
  }
  function mapPreview(canvas,w,site){
    const b=g.brush(canvas.getContext('2d'))
    b.ctx.save()
    b.ctx.translate(460,55)
    g.paintBay(b,{...w,t:g.at(g.day(w.t),16)},2)
    const p=g.places[site]
    const [x,y]=g.iso(p.x,p.y+2)
    b.ellipse(x,y,32,15,'#ffba3ab3')
    b.ellipse(x,y,29,13,'#fff5a5c4')
    b.ctx.translate(x,y+5);b.ctx.scale(1.6,1.6)
    tinyCart(b,0,0)
    b.ctx.restore()
  }
  function backdrop(b,n,dark,t){
    const {box,line,ellipse,poly,glow}=b
    const r=g.rng(441+n.site)
    const sky=dark?['#212547','#774b68','#c08079']:['#729fae','#ffc581','#ffdf96']
    for(let j=0;j<90;j+=2)box(0,j,420,2,g.mix(sky[0],sky[1],j/90))
    ellipse(302,48,12,12,sky[2]);glow(302,48,37,'#ffc36173')
    for(let i=0;i<54;i++)box(r(416),19+r(50),dark?1:3+r(22),1,'#fff7c058')
    for(let x=0;x<416;){
      const w=r(17)+9,y=43+r(39)
      box(x,y,w,64,dark?'#373452':'#856066')
      for(let i=2;i<w-3;i+=5)for(let j=y+4;j<94;j+=7)box(x+i,j,3,4,r(4)?'#f8bc71':'#523d53')
      x+=w+1
    }
    box(0,92,416,26,dark?'#423647':'#976456')
    if(n.site===g.PARK){
      box(0,79,416,31,dark?'#30485b':'#689394')
      for(let j=0;j<64;j++)box(r(416)+Math.sin(t+j)*4,80+r(24),r(22),1,'#f4c38191')
      for(let x=0;x<416;x+=28)box(x,85,3,28,ink)
      box(0,87,416,3,ink)
    }else{
      const color=n.site===1?'#dfb798':n.site===9?'#b35e36':'#7c423c'
      for(const x of [0,108,305]){
        const y=44+r(17)
        box(x,y,100,56,color)
        box(x-3,y,105,5,'#47363b')
        box(x-4,y,105,2,gold)
        for(let k=0;k<6;k++){
          box(x+7+15*k,y+13,10,20,'#543441')
          box(x+8+15*k,y+14,8,16,r(3)?'#edb560':'#7c9d98')
          box(x+8+15*k,y+21,8,2,'#644041')
        }
        if(n.site===1){box(x+43,y-8,17,16,cream);box(x+50,y-6,4,12,red);box(x+46,y-2,12,4,red)}
        if(n.site===9){box(x+67,y-26,10,26,'#794334');box(x+67,y-18,10,5,cream)}
        if(n.site===4){
          box(x+35,y-7,26,16,red)
          box(x+38,y-4,20,10,cream)
          line(x+38,y-4,x+48,y+3,red);line(x+48,y+3,x+57,y-4,red)
        }
      }
    }
    for(const x of [26,121,319,398]){
      box(x-2,54,5,53,ink)
      for(let j=0;j<16;j++){
        const u=x+r(44)-22,v=46+r(29)
        ellipse(u,v,12,9,dark?'#19393b':'#345a44')
        ellipse(u-2,v-4,10,7,dark?'#27504a':'#749347')
      }
    }
    box(0,0,416,115,dark?'#251b3c52':'#ca633926')
  }
  function windowView(canvas,w,id,t){
    const b=g.brush(canvas.getContext('2d'))
    const {box,line,poly,ellipse,glow,ctx}=b
    const n=w.market.live
    if(!n)return
    const dark=w.t%1440>=1110
    backdrop(b,n,dark,t)
    const queue=g.cart.queue(n)
    const others=queue.filter(o=>o.id!==id)
    for(const [j,o] of others.entries()){
      g.person(b,o.id,[308,115,359][j],119,{scale:2,flip:j!==1,blink:(t+j)%3<.12})
    }
    for(let x=0;x<416;x+=26){
      const c=x%52===0?'#ae392f':'#f5c476'
      box(x,0,26,21,c)
      ellipse(x+13,21,12,5,c)
      box(x+2,0,3,19,'#fff5bd42')
      box(x+22,0,4,16,'#32192525')
    }
    box(0,0,416,6,'#54272b')
    for(const x of [19,395]){
      const u=x<40?x+25:x-25
      box(x,0,9,128,'#4a282c');box(x,0,2,128,'#ac5539')
      line(u,2,u,37,ink,2)
      glow(u,43,38,'#ffb431c7')
      ellipse(u,44,10,14,'#d44420')
      box(u-5,28,11,4,ink);box(u-5,56,11,4,ink)
      for(let j=33;j<55;j+=5)box(u-8,j,17,2,'#fa753e')
      box(u-5,34,3,17,'#ffbd64')
      box(u,60,1,7,gold)
    }
    if(id!==null&&id!==undefined){
      ellipse(207,122,37,9,'#25223994')
      g.person(b,id,207,137+Math.round(Math.sin(t*2)),{scale:4,blink:t%4.8<.18,offer:true})
    }
    box(0,110,416,73,'#3f2428')
    for(let i=0;i<6;i++){
      box(0,112+i*12,416,11,i%2?'#985034':'#ac6138')
      box(0,112+i*12,416,1,'#e3964c')
      for(let k=0;k<8;k++)box((i*50+k*64)%416,117+i*12,18+i*3,1,'#7e4533')
    }
    for(const x of [52,358]){
      const left=x===52
      ellipse(x,150,39,10,'#472833')
      box(x-31,132,62,19,'#332b33')
      for(let j=0;j<6;j++)box(x-23+j*8,142,5,5,j%2?'#ffbc41':'#f36c38')
      box(x-25,110,51,26,'#3c4246')
      box(x-24,111,49,20,'#84918a')
      box(x-16,115,5,15,'#bdc6ac')
      box(x+17,115,7,18,'#67555a')
      box(x-32,114,10,5,ink);box(x+23,114,10,5,ink)
      ellipse(x,110,26,7,'#eddbb2');ellipse(x,110,23,5,left?'#f8e6c2':'#a84925')
      for(let j=0;j<12;j++)box(x-18+(j*13%35),108+(j*7%5),4,2,left?'#e2ceac':'#ed9839')
      for(let j=0;j<3;j++)for(let i=0;i<12;i++){
        const phase=(t*8+i*2+j*7)%24
        box(x-12+j*12+Math.sin(phase*.34+t)*3,102-phase,4,2,'#fff5dca1')
      }
      glow(x,129,50,'#fc782427')
    }
    box(130,124,155,44,'#5c2d27')
    box(130,121,155,43,'#eeba78')
    box(133,123,149,37,'#f5cf8d')
    line(253,130,264,154,'#873f2a',2);line(258,130,269,154,'#873f2a',2)
    bowl(b,206,151,n.prepared,2)
    // Sauce bottles and spring onions
    for(let k=0;k<2;k++){
      const x=95+17*k
      box(x,128,14,29,k?'#6c392c':'#ac3327')
      box(x+4,118,6,12,gold)
      box(x+2,138,10,13,cream)
      box(x+3,132,3,6,'#ffdba4')
    }
    for(let i=0;i<6;i++)line(300,140,287+i*5,109+(i%3)*5,i%2?'#b7d466':'#4b8a4e',3)
    box(288,134,24,22,'#415758');box(288,134,24,3,gold)
    box(0,171,416,6,'#432331')
    if(w.market.gear.includes('light')){
      for(let x=72;x<370;x+=30){
        box(x,25,2,6,ink);ellipse(x,32,3,3,cream);glow(x,32,11,'#ffcf3fca')
      }
    }
  }
  g.stallArt={icon,tinyCart,windowView,mapPreview}
})(Bay)
