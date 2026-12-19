// Hand-built isometric lots. One tile is 48 × 24 pixels.
(function (game) {
  'use strict'
  const {rng,mix,places}=game
  const iso=(u,v,z=0)=>[(u-v)*24,(u+v)*12-z]
  const edge='#393446',birch='#ffde9b',chalk='#fff0be',shadow='#35325446'
  function painter(b,night) {
    const {ctx,box,line,poly,ellipse,glow}=b
    const rand=rng(2027)
    function tile(u,v,a,d,z,c){
      let [x,y]=iso(u,v,z),w=a*12,h=d*12
      poly([[x-w+h,y-w/2-h/2],[x+w+h,y+w/2-h/2],[x+w-h,y+w/2+h/2],[x-w-h,y-w/2+h/2]],c)
    }
    function block(u,v,a,d,z,h,top,l,r){
      const [x,y]=iso(u,v,z),w=a*12,t=d*12
      const l1=[x-w-t,y-w/2+t/2],bottom=[x+w-t,y+w/2+t/2],r1=[x+w+t,y+w/2-t/2]
      const up=([x,y])=>[x,y-h]
      poly([l1,bottom,up(bottom),up(l1)],l)
      poly([r1,bottom,up(bottom),up(r1)],r)
      tile(u,v,a,d,z+h,top)
    }
    function foliage(x,y,r,hue){
      const colors=[
        ['#2d5e49','#3b7950','#6c9e45','#a5c94e','#d6de67'],
        ['#29554c','#377461','#469462','#76b25b','#aecd61'],
        ['#71413d','#a35235','#dc732e','#ee9c44','#ffcc55'],
        ['#3d5745','#5e7844','#8aa047','#b6bc4a','#edd861']
      ][hue]
      ellipse(x,y,r,r-1,colors[0])
      ellipse(x-1,y-2,r-1,r-1,colors[1])
      for(let i=0;i<16;i++){
        const a=rand(100)*Math.PI/50,d=r*rand(85)/100
        const u=x+Math.cos(a)*d,v=y+Math.sin(a)*d
        const k=Math.max(0,Math.min(3,Math.floor(1.5-(u-x+v-y)/r*1.8)))
        const size=2+rand(Math.max(1,Math.floor(r/2)))
        ellipse(u,v,size,size-1,colors[k])
        box(u-2,v-size+1,3,1,colors[k+1])
        box(u-3,v-size+2,2,1,colors[k+1])
      }
      for(let i=0;i<r*1.5;i++)box(x-r+rand(r*1.4),y-r+rand(r),2,1,colors[rand(2)+3])
    }
    function tree(x,y,s=1,hue=rand(2)){
      const [u,v]=iso(x,y)
      ellipse(u+4,v,Math.round(11*s),4,shadow)
      box(u-2,v-s*18,4,18*s,'#624332');box(u-2,v-s*15,1,15*s,'#c17a40')
      line(u,v-s*7,u+7,v-s*14,'#553c34',2)
      line(u,v-s*7,u-5,v-s*13,'#7a563b',2)
      foliage(u,v-17*s,Math.round(10*s),hue)
      if(s>1)foliage(u-1,v-23*s,Math.round(7*s),hue)
    }
    function flowers(u,v,count=12){
      for(let i=0;i<count;i++){
        const [x,y]=iso(u+rand(74)*.01-.37,v+rand(48)*.01-.24)
        box(x,y-3,1,4,'#507641')
        box(x,y-3,2,2,['#fff2b1','#f47057','#ffd650','#f6d1b5'][rand(4)])
      }
    }
    function lamp(u,v){
      const [x,y]=iso(u,v)
      ellipse(x,y,4,2,shadow)
      box(x-1,y-17,2,18,'#414653');box(x-2,y-3,4,4,'#303644')
      box(x-3,y-22,6,7,edge);box(x-4,y-22,8,2,'#51423c')
      box(x-2,y-24,4,2,'#353442');box(x-2,y-20,4,4,night?'#ffdf67':'#ffebb3')
      box(x-1,y-20,2,3,'#fffcd5')
    }
    function base(){
      // Seawall, cut stone and cap.
      block(8,8,17.6,17.6,-15,13,'#aba793','#776c62','#62565e')
      for(let i=-.6;i<16.8;i+=.5){
        for(const side of [0,1]){
          const [x,y]=side?iso(16.8,i,-2):iso(i,16.8,-2)
          const s=side?-1:1
          for(let j=0;j<3;j++){
            const offset=(j%2)*4
            const c=side?['#6a6566','#80716a','#544e57']:['#8a796a','#a99479','#817063']
            line(x+offset,y+offset*.5*s+j*4,x+offset+8,y+offset*.5*s+j*4+s*4,c[rand(3)],2)
          }
          if(rand(5)===0){
            line(x,y,x+2,y+10,'#456946',2);box(x-1,y+4,3,4,'#729046')
          }
        }
      }
      block(8,8,17.55,17.55,-3,3,'#e3c698','#d5ae84','#ab8a78')
      tile(8,8,16.94,16.94,0,'#8b8375')
      tile(8,8,16.84,16.84,0,'#9da1a0')
      for(let i=0;i<5000;i++){
        const x=rand(1680)/100-.4,y=rand(1680)/100-.4
        tile(x,y,.07+rand(10)/100,.08,0,['#b4aca4','#899593','#a9a598','#8b9293'][rand(4)])
      }
      for(let j=0;j<=16;j+=4){
        for(let i=0;i<16;i+=.75){
          tile(j,i,.055,.32,0,'#e6d6b3')
          tile(i,j,.32,.055,0,'#e6d6b3')
        }
        for(let k=0;k<=16;k+=4){
          tile(j,k,.78,.78,0,'#9da1a0')
          if(j<16)for(let i=-.3;i<=.31;i+=.15)tile(j+.58,k+i,.27,.074,0,'#f5e7c4')
          if(k<16)for(let i=-.3;i<=.31;i+=.15)tile(j+i,k+.58,.074,.27,0,'#f5e7c4')
        }
      }
      for(const {x,y,id} of places){
        block(x,y,3.27,3.27,0,2,'#e4c79f','#9f8b74','#716d6b')
        tile(x,y,3.15,3.15,2,'#f0d5ab')
        tile(x,y,2.84,2.84,2,id===game.PARK?'#8dc25e':'#a7c76e')
        for(let i=0;i<95;i++){
          const [a,b]=iso(x-1.35+rand(270)*.01,y-1.35+rand(270)*.01,2)
          box(a,b,2+rand(2),1,rand(3)===0?'#d8db75':'#85ad53')
        }
        tile(x-.45,y+.8,.63,1.43,2,'#e9c397')
        tile(x+.84,y+.24,1.36,.59,2,'#d6b88b')
        for(let i=0;i<3;i++)tile(x-.45,y+.97+i*.215,.56,.16,2,'#fce4ba')
      }
      for(let i=0;i<16;i+=.5){
        for(const [a,b] of [[i,16.65],[16.65,i]]){
          const [x,y]=iso(a,b,1),sign=a===i?1:-1
          if(i>0)line(x-12*sign,y-12,x,y-6,'#604a44')
          box(x-1,y-7,3,8,'#665047');box(x-1,y-7,3,1,birch)
        }
      }
      for(const origin of [3,11]){
        block(origin,17.9,1.2,2.65,-7,4,'#c18b5b','#88584a','#66443c')
        for(let j=0;j<14;j++)tile(origin,16.74+j*.18,1.2,.14,-3,j%3?'#e5aa62':'#cf8e52')
        for(const dx of [-.52,.52])for(const dy of [17.15,19]){
          const [u,v]=iso(origin+dx,dy,-3)
          box(u-2,v-8,4,15,'#664336');box(u-2,v-8,4,2,birch)
        }
      }
    }
    function panel(x,y,dir) {
      return function stripe(offset,z,w,h,c) {
        const a=x+offset,b=y+dir*offset*.5-z
        poly([[a,b],[a+w,b+dir*w*.5],[a+w,b+dir*w*.5-h],[a,b-h]],c)
      }
    }
    function pane(stripe,x,z,w,h,trim,lit){
      stripe(x-1,z-1,w+2,h+3,trim)
      stripe(x,z,w,h,edge)
      stripe(x+1,z+1,w-2,h-2,lit?'#ffae48':'#326272')
      stripe(x+1,z+2,w-2,h-5,lit?'#ffe489':'#659da5')
      stripe(x+2,z+3,2,h-6,lit?'#fff2b0':'#a2c7bb')
      stripe(x+Math.floor(w/2),z,1,h,trim)
      stripe(x,z+h-4,w,1,trim)
      stripe(x-1,z-2,w+2,2,'#f9dc9f')
    }
    function awning(x,y,w,color){
      for(let i=0;i<w;i+=4){
        const a=x+i,b=y+i*.5,c=(i/4)%2?color:'#fff0bf'
        const u=Math.min(4,w-i)
        poly([[a,b],[a+u,b+u/2],[a+u-6,b+u/2+8],[a-6,b+8]],c)
        line(a-6,b+8,a+u-7,b+u/2+8,mix(c,edge,.18),2)
        box(a-5,b+11,2,1,mix(c,edge,.35))
      }
    }
    function gable(u,v,w,d,z,h,c){
      const [x,y]=iso(u,v,z),a=w*12,e=d*12
      const roof=mix(c,'#f8ce82',.2),shade=mix(c,edge,.36)
      const A=[x-e,y+e*.5-h],B=[x+e,y-e*.5-h],F=[x-e+a,y+e*.5+a*.5],G=[x+e+a,y-e*.5+a*.5],H=[x-e-a,y+e*.5-a*.5]
      poly([A,F,[F[0],F[1]+3],[H[0],H[1]+3],H],'#ffdfa2')
      poly([A,B,G,F],shade)
      poly([A,B,[G[0],G[1]-2],[F[0],F[1]-2]],c)
      if(h<a*.5)poly([H,[x+e-a,y-e*.5-a*.5],B,A],roof)
      const steps=Math.round((a*.5+h)/4)
      for(let j=0;j<steps;j++){
        const t=j/steps,dx=a*t,dy=(a*.5+h)*t
        line(A[0]+dx,A[1]+dy,B[0]+dx,B[1]+dy,shade)
        for(let k=0;k<e*2-3;k+=6){
          const u=A[0]+dx+k,v=A[1]+dy-k*.5
          line(u,v,u+3,v-1.5,rand(4)?roof:c)
        }
      }
      line(...F,...G,edge,2);line(...H,...A,edge,3);line(...A,...F,edge,3)
      line(...A,...B,shade,3);line(A[0],A[1]-1,B[0],B[1]-1,roof,2)
      line(H[0],H[1]-1,A[0],A[1]-1,roof,2)
      line(A[0],A[1]-1,F[0],F[1]-1,roof,2)
      if(h>12){
        const [m,n]=[A[0]+1,A[1]+h-5]
        ellipse(m,n,3,4,edge);box(m-1,n-2,3,5,night?birch:'#608895')
      }
    }
    function flat(u,v,a,d,z,c){
      block(u,v,a+.16,d+.16,z,4,c,'#79645d','#454155')
      tile(u,v,a-.1,d-.1,z+4,mix(c,edge,.24))
      block(u-.32,v+.12,.56,.45,z+4,6,'#d1cfad','#a09884','#716775')
      block(u+.3,v-.4,.34,.34,z+4,12,'#e3b46e','#a47453','#775049')
      block(u+.3,v-.4,.45,.45,z+16,2,'#77473d','#4c393c','#433643')
    }
    function sign(x,y,kind){
      if(kind==='hospital'){
        box(x-7,y-7,15,15,'#eee3c4')
        box(x-2,y-5,5,11,'#e25345');box(x-5,y-2,11,5,'#e25345')
      }
      if(kind==='post'){
        box(x-7,y-4,15,10,'#743d3b');box(x-6,y-3,13,8,cream)
        line(x-6,y-3,x,y+2,'#a5543b');line(x,y+2,x+6,y-3,'#a5543b')
      }
      if(kind==='cafe'){
        box(x,y-10,1,14,'#4e3436')
        ellipse(x,y+1,10,10,'#43323a');ellipse(x,y,9,9,'#f4b85a')
        ellipse(x,y,8,8,'#225552');box(x-5,y-2,8,5,chalk);box(x-4,y+3,6,1,chalk)
        box(x+3,y-1,3,3,chalk);box(x+3,y,2,1,'#235353')
        box(x-6,y+5,11,1,chalk);box(x-3,y-5,1,2,birch);box(x,y-6,1,3,birch)
      }
      if(kind==='books'){
        box(x-7,y-4,15,9,'#744039')
        for(let j=0;j<4;j++)box(x-5+3*j,y-2-(j%2),2,6+j%2,['#f99c4b','#7dbdc2','#eedd9e','#f6c278'][j])
      }
    }
    const cream='#fff2cf'
    function fountain(x,y) {
      const [a,b]=iso(x,y,2)
      ellipse(a,b+2,23,12,'#776356')
      ellipse(a,b,23,12,'#f9dcab')
      ellipse(a,b-1,19,9,'#4c9bb1');ellipse(a,b-2,16,7,'#71d0cc')
      box(a-3,b-12,7,12,'#bf906f');ellipse(a,b-11,10,4,'#947665')
      ellipse(a,b-14,11,4,'#f8dfb9');ellipse(a,b-15,9,3,'#74c3d0')
      for(let i of [-1,1]){
        line(a,b-21,a+4*i,b-23,cream);line(a+4*i,b-23,a+7*i,b-19,cream)
        box(a+7*i,b-19,1,4,cream);box(a+10*i,b-11,2,9,cream)
      }
    }
    function bench(u,v){
      const [x,y]=iso(u,v,2)
      for(let i=0;i<2;i++)box(x+i*11,y-7+i*5,2,9,edge)
      line(x,y-8,x+12,y-2,'#a56639',3);line(x-2,y-3,x+10,y+3,'#d88d54',3)
    }
    function house(p){
      const {x,y,id,type}=p
      const u=x-.08,v=y-.18
      const tall=[42,56,34,54,33,30,42,32,36,29,28,46,0,52,38,31][id]
      const roof=['#497884','#51778b','#357167','#bd6039','#c85133','#bd4831','#43737a','#53856d',
        '#53677f','#53747a','#468577','#b15b37','','#ae593a','#428484','#466882'][id]
      const wall=['#e8bc7e','#f6ebcb','#ffd996','#edb579','#e37c48','#ffca75','#e2aa64','#f5d495',
        '#e6c69b','#c88657','#f9ce8a','#f3ca87','','#ffda9d','#f1c18c','#e2cf9b'][id]
      const awn=[null,null,'#418067',null,null,'#d74734',null,null,null,null,'#308066',null,null,null,null,null][id]
      const width=[1.8,2.3,2,1.7,1.9,2.26,2,1.76,1.86,2,2.14,1.8,0,1.84,1.76,1.96][id]
      const depth=type==='cafe'?1.78:1.7
      const z=tall+2
      tree(x-1.12,y-1.06,1+rand(6)/10)
      if(type==='park'){
        tree(x-.5,y-1,1.3,2);tree(x+.5,y-1,1.1,1)
        tree(x+1.25,y-.85,1.32);tree(x-1.15,y+.06,.9)
        tile(x,y,3,.54,2,'#f1d69f')
        tile(x,y,1.25,1.25,2,'#fae6bd')
        fountain(x,y);bench(x+.2,y+1.15);bench(x-1.12,y+.66);flowers(x-.74,y+1.1)
        lamp(x+1.4,y+.96)
        return
      }
      if(id%2===0)tree(x+1.14,y-1.04,.89,id%4?2:0)
      tile(u+.34,v+.12,width+.5,depth+.22,2,shadow)
      block(u,v,width,depth,2,tall,wall,wall,mix(wall,'#49394d',.32))
      const [a,b]=iso(u,v+depth/2,2),[rx,ry]=iso(u+width/2,v,2)
      const F=panel(a,b,1),R=panel(rx,ry,-1)
      const k=Math.round(width*12),l=Math.round(depth*12)
      for(const [stripe,n] of [[F,k],[R,l]]){
        stripe(-n,0,2*n,4,'#9e6951')
        stripe(-n,4,2*n,1,cream)
        for(let j=6;j<tall-1;j+=6){
          stripe(-n,j,3,2,'#b47858');stripe(n-3,j,3,2,'#c38c69')
        }
        stripe(-n,tall-4,2*n,2,'#ac734f')
        stripe(-n,tall-3,2*n,2,'#ffde9a')
      }
      for(let j=6;j<tall-9;j+=17){
        if(j>=20){
          F(-k,j-4,k*2,1,'#bf855e');R(-l,j-4,l*2,1,'#9a6658')
          for(let n=-k+6;n<k-6;n+=14)pane(F,n,j,8,11,'#724936',night&&rand(3))
        }
        for(let n=-l+5;n<l-6;n+=13)pane(R,n,j,7,10,'#62423f',night&&rand(4))
      }
      const dx=-14
      F(dx-2,0,14,19,'#74473a');F(dx,0,10,17,roof)
      F(dx+2,8,6,7,night?'#ffdf80':'#6a9f9e')
      F(dx+7,6,2,2,'#f9d776')
      block(x-.5,v+depth/2+.09,.61,.22,2,2,'#fff2cd','#a97353','#915d4a')
      pane(F,3,5,k-9,13,'#6d4133',night||type==='cafe')
      if(awn)awning(a-k+1,b-k/2-21,k*2-2,awn)
      if(['hospital','works','store'].includes(type)||id===3){
        flat(u,v,width,depth,z,roof)
      }else gable(u,v,width+.2,depth+.2,z,id===6?11:17,roof)
      if(id%3===2||id===5){
        block(u+.25,v-.35,.25,.23,z+7,12,'#de946b','#a14f34','#663c3b')
        block(u+.25,v-.35,.35,.32,z+19,3,'#f3b47d','#794539','#56313c')
      }
      if(type==='hall'){
        block(u,v,.82,.82,z+5,25,'#c48352','#ffe1a0','#d29360')
        const [tx,ty]=iso(u,v,z+30)
        const corners=[[tx-14,ty],[tx,ty+7],[tx+14,ty],[tx,ty-7]]
        poly([corners[0],corners[1],[tx,ty-24]],'#5c9b92')
        poly([corners[1],corners[2],[tx,ty-24]],'#305461')
        box(tx,ty-34,1,12,edge);box(tx+1,ty-34,8,4,'#c8442e')
        ellipse(tx-5,ty+15,7,8,edge);ellipse(tx-5,ty+15,6,7,chalk)
        box(tx-5,ty+10,1,6,edge);line(tx-5,ty+15,tx-2,ty+17,edge)
      }
      if(type==='hospital')sign(a,b-42,type)
      else if(type==='cafe')sign(a+k-1,b-27,type)
      else if(type==='post'||type==='books')sign(a+2,b-26,type)
      if(type==='works'){
        for(let j=0;j<2;j++){
          const [x,y]=iso(u+.33+j*.5,v-.36,z+4)
          box(x-3,y-20,7,20,'#934a38')
          box(x-3,y-16,3,15,'#c66843')
          box(x-3,y-14,7,4,'#ffe1a2');box(x-4,y-21,9,3,edge)
        }
      }
      if(type==='post'){
        const [x,y]=iso(u+.95,v+1.45)
        box(x-4,y-15,8,13,'#ad3829');box(x-5,y-16,10,3,'#ef6536');box(x-2,y-12,4,2,edge)
      }
      if(type==='cafe'){
        for(let i=0;i<2;i++){
          const [x,y]=iso(u+1.33,v-.42+i*.91,3)
          ellipse(x,y,9,4,shadow);box(x,y-16,2,16,edge);ellipse(x,y-5,7,3,birch)
          ellipse(x,y-17,11,5,'#db5532');ellipse(x,y-19,9,4,'#ffca6b')
          poly([[x,y-24],[x-4,y-15],[x+2,y-15]],'#d95833')
          box(x,y-24,1,3,'#703c31')
        }
      }else tree(x+1.32,y+.74,id%2?.78:.98,id%3===0?3:1)
      if(id%2)flowers(x+.54,y+1.26)
      else bench(x+.06,y+1.14)
      if(id!==5)tree(x-1.28,y+.57,.82,id%5===0?2:1)
      else flowers(x-1.2,y+.72,17)
      lamp(x-1.35,y+1.36)
    }
    return {house,base,tree,tile,block}
  }
  Object.assign(game,{iso,painter})
})(Bay)
