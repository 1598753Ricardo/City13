// Small integer raster primitives keep the illustration sharp on a scaled canvas.
(function(game){
  'use strict'
  function rng(seed){
    let n=seed
    return limit=>{n=n*16807%2147483647;return Math.floor(n/2147483647*limit)}
  }
  function surface(w,h){
    const el=document.createElement('canvas')
    el.width=w;el.height=h
    return el
  }
  function mix(a,b,n){
    let out='#'
    for(let i=1;i<7;i+=2){
      const x=parseInt(a.slice(i,i+2),16),y=parseInt(b.slice(i,i+2),16)
      out+=Math.round(x+(y-x)*n).toString(16).padStart(2,'0')
    }
    return out
  }
  function brush(ctx){
    ctx.imageSmoothingEnabled=false
    const R=Math.round
    function box(x,y,w,h,c){
      ctx.fillStyle=c;ctx.fillRect(R(x),R(y),R(w),R(h))
    }
    function line(x0,y0,x1,y1,c,w=1){
      let x=R(x0),y=R(y0)
      x1=R(x1);y1=R(y1)
      let dx=Math.abs(x1-x),sx=x<x1?1:-1,dy=-Math.abs(y1-y),sy=y<y1?1:-1,err=dx+dy
      ctx.fillStyle=c
      for(;;){
        ctx.fillRect(x,y,w,w)
        if(x===x1&&y===y1)break
        const e=err*2
        if(e>=dy){err+=dy;x+=sx}
        if(e<=dx){err+=dx;y+=sy}
      }
    }
    function poly(pts,c){
      const ys=pts.map(p=>p[1])
      const end=R(Math.max(...ys))
      ctx.fillStyle=c
      for(let y=R(Math.min(...ys));y<end;y++){
        const xs=[],h=y+.5
        for(let i=0,j=pts.length-1;i<pts.length;j=i++){
          const [u,v]=pts[i],[x,b]=pts[j]
          if((v<=h&&b>h)||(v>h&&b<=h))xs.push(R(u+(h-v)*(x-u)/(b-v)))
        }
        xs.sort((a,b)=>a-b)
        for(let k=1;k<xs.length;k+=2)ctx.fillRect(xs[k-1],y,xs[k]-xs[k-1],1)
      }
    }
    function ellipse(x,y,a,b,c){
      ctx.fillStyle=c
      for(let i=-b;i<=b;i++){
        const w=Math.round(a*Math.sqrt(1-i*i/b/b))
        ctx.fillRect(R(x)-w,R(y)+i,2*w+1,1)
      }
    }
    function glow(x,y,r,color){
      const g=ctx.createRadialGradient(x,y,0,x,y,r)
      g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
      ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)
    }
    return {ctx,box,line,ellipse,poly,glow}
  }
  const palette={ink:'#272539',skin:'#ffca92',cheek:'#e48766',shade:'#c17056',cream:'#fff0bd'}
  function person(b,i,x,y,pose={}){
    const {ctx,box,line,ellipse}=b,{ink,skin,cheek,shade,cream}=palette
    const {hair,coat,cut}=pose.style||game.people[i],{scale=1,flip=false,walk=0,blink=false,offer=false}=pose
    const dark=mix(coat,'#1e1733',.37),light=mix(coat,'#fff6af',.27)
    ctx.save()
    ctx.translate(Math.round(x),Math.round(y))
    ctx.scale(flip?-scale:scale,scale)
    const boot='#302537'
    const step=Math.round(walk*2)
    box(-4-step,-6,3,5,ink);box(1+step,-6,3,5,ink)
    box(-4-step,-2,4,2,boot);box(1+step,-2,4,2,boot)
    box(-4-step,-2,2,1,'#ad7555');box(1+step,-2,2,1,'#ad7555')
    if(step)ctx.translate(0,-1)
    if(cut===1)box(-6,-17,11,8,hair)
    box(-4,-12,8,9,ink);box(-5,-11,10,6,ink)
    box(-3,-12,6,8,coat);box(-4,-11,2,4,light);box(3,-11,1,5,dark)
    box(-2,-11,4,1,light);box(-1,-12,3,2,skin)
    box(-2,-5,5,1,dark)
    if(i===game.C||i===game.HELPER){
      box(-2,-11,1,3,'#f8cf95');box(2,-11,1,3,'#f8cf95')
      box(-2,-9,5,5,'#eeb877');box(-1,-8,3,2,'#a96343')
    }else if(i===game.A){
      box(0,-10,1,5,cream);box(1,-9,2,1,cream)
    }else if(i%2===0)line(-3,-11,3,-6,'#e8b36f')
    box(-4,-7,2,2,skin)
    if(offer){
      box(3,-10,6,3,ink);box(3,-10,4,2,light);box(7,-10,2,2,skin)
      box(8,-12,3,2,cream)
    }else box(3,-7,2,2,skin)
    box(-4,-23,8,12,ink);box(-6,-21,12,8,ink)
    box(-7,-19,14,5,ink);box(-5,-22,10,9,hair)
    if(cut===2){ellipse(-5,-22,3,3,ink);ellipse(-5,-22,2,2,hair);box(-6,-20,4,1,coat)}
    if(cut===1){box(-5,-14,2,4,hair);box(5,-15,1,4,hair)}
    box(-3,-18,9,5,shade);box(-2,-17,7,5,skin)
    box(-3,-19,8,5,skin);box(-5,-16,2,2,cheek);box(-3,-13,2,1,cheek)
    box(-5,-20,9,2,hair)
    box(-4,-18,2,3,hair);box(-4,-19,3,2,hair);box(0,-19,2,1,hair)
    const shine=mix(hair,'#f0b172',.28)
    box(-4,-21,4,1,shine);box(1,-21,2,1,shine)
    if(cut===0){box(-4,-23,3,2,hair);box(1,-24,2,2,hair);box(4,-21,2,2,hair)}
    if(cut===3){box(-3,-17,9,1,ink);box(-2,-16,4,2,'#8babac');box(3,-16,3,2,'#8babac')}
    if(cut===1){box(-5,-18,2,2,coat);box(-5,-18,1,1,cream)}
    box(0,blink?-15:-16,1,blink?1:2,ink);box(4,blink?-15:-16,1,blink?1:2,ink)
    box(-2,-14,2,1,cheek);box(2,-13,1,1,shade)
    if(i===game.A){
      box(-4,-24,8,3,'#ffffff');box(0,-24,1,3,'#c34446');box(-1,-23,3,1,'#c34446')
    }
    ctx.restore()
  }
  function portrait(canvas,id){
    const b=brush(canvas.getContext('2d')),s=game.people[id]
    canvas.width=40;canvas.height=40
    b.box(0,0,40,40,mix(s.coat,'#ffe8ad',.65))
    b.ellipse(20,26,18,18,'#ffeba3')
    b.box(0,32,40,8,mix(s.coat,'#f5deab',.3))
    person(b,id,19,54,{scale:2})
  }
  const phases=[
    [0,'深夜','#15415d','#27647e','#152255',.51],
    [5,'黎明','#537e99','#91acaf','#5a528d',.32],
    [7,'清晨','#64b7bc','#a8e0d3','#ffbc70',.065],
    [10,'日间','#4ea5b7','#90d8d5','#fdf59c',.015],
    [16,'午后','#569da7','#aed5b8','#ffc554',.12],
    [18,'黄昏','#796d94','#eda070','#d65437',.24],
    [19,'暮色','#395781','#946d86','#5f3769',.35],
    [20,'夜晚','#173856','#35718a','#131d57',.51],
    [24,'深夜','#15415d','#27647e','#152255',.51]
  ]
  function sky(t){
    const hour=(t%1440)/60
    let i=0
    while(hour>=phases[i+1][0])i++
    const p=phases[i],q=phases[i+1],u=(hour-p[0])/(q[0]-p[0])
    return {name:p[1],water:mix(p[2],q[2],u),haze:mix(p[3],q[3],u),
      filter:mix(p[4],q[4],u),alpha:p[5]+(q[5]-p[5])*u,dark:hour>=18.5||hour<6}
  }
  Object.assign(game,{brush,rng,mix,surface,person,portrait,sky})
})(Bay)
