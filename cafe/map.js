(function(game){
  'use strict'
  const {ui,iso,places,people,point,person,paintBay,brush}=game
  const {$,ico}=ui
  const canvas=$('map'),ctx=canvas.getContext('2d'),room=$('room').getContext('2d')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let zoom=1,dx=0,dy=0,ratio=1,px=0,py=0,labels=true,follow=false
  let width=0,height=0,spots=[],drag=null,prev=0,elapsed=0
  const scene=game.surface(1,1),buffer=scene.getContext('2d')
  const important=[1,2,4,5,6,9,10,12]
  function resize(){
    if(ui.indoor)return
    width=canvas.clientWidth;height=canvas.clientHeight
    if(!width||!height)return
    const dpr=Math.min(2,devicePixelRatio||1)
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr)
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.imageSmoothingEnabled=false
    configure()
  }
  function configure(){
    const frame=Math.min((width-12)/890,(height-118)/465)
    ratio=Math.max(.32,frame)*zoom
    scene.width=Math.ceil(width/ratio)+2;scene.height=Math.ceil(height/ratio)+2
    constrain()
    draw()
  }
  function constrain(){
    const mx=Math.max(0,436*ratio-width/3.1),my=Math.max(0,256*ratio-height/4)
    dx=Math.max(-mx,Math.min(mx,dx));dy=Math.max(-my,Math.min(my,dy))
    px=width/2+dx;py=height/2-184*ratio+dy-3
  }
  function position(p,t){
    const [u,v]=point(p,t),[x,y]=iso(u,v)
    if(p.trip)return [x+(p.i%3-1)*3,y-2]
    const group=ui.w.p.filter(q=>!q.trip&&q.at===p.at)
    const n=group.indexOf(p)-(group.length-1)/2
    const space=Math.min(16,59/group.length)
    return [x+n*space,y+n*space*.5-2]
  }
  function setZoom(newZoom,x=width/2,y=height/2){
    if(!width)return
    const u=(x-px)/ratio,v=(y-py)/ratio
    const old=zoom
    zoom=Math.max(1,Math.min(3.25,newZoom))
    follow=false
    dx-=u*ratio*(zoom/old-1)
    dy-=(v-184)*ratio*(zoom/old-1)
    configure()
  }
  function focus(i) {
    if(ui.indoor)return
    const [x,y]=position(ui.w.p[i],ui.w.t)
    zoom=Math.max(1.55,zoom)
    configure()
    dx=-x*ratio;dy=(202-y)*ratio;follow=true;constrain()
    draw()
  }
  function overview(){dx=dy=0;zoom=1;follow=false;configure()}
  function markers(selected){
    const list=[],layer=$('pins'),landmark=ui.tab==='location'?ui.place:-1
    const base=important.filter(id=>id!==landmark)
    const custom=landmark>=0?places[landmark]:null
    if(custom){
      const [x,y]=iso(custom.x,custom.y,61)
      list.push([x,y,custom.name,'site',custom.id,true])
    }else list.push([selected.x,selected.y-32,people[selected.id].name,'resident',selected.id,true])
    if(labels){
      for(const k of base){
        const {x,y,name}=places[k]
        if(width<620&&zoom<1.4&&![5,6,12].includes(k))continue
        if(!custom&&!ui.w.p[selected.id].trip&&ui.w.p[selected.id].at===k)continue
        const [a,b]=iso(x,y,[0,68,51,0,53,52,90,0,0,56,48,0,34][k])
        list.push([a,b,name,'site',k,false])
      }
    }
    const taken=[],bounds=$('invite').getBoundingClientRect()
    let index=0
    for(const [u,v,label,act,k,active] of list){
      const x=Math.round(px+u*ratio),y=Math.round(py+v*ratio)
      if(x<25||x>width-24||y<14||y>height-24)continue
      if(!active&&(taken.some(([a,b])=>Math.abs(a-x)<85&&Math.abs(b-y)<33)||
        x<bounds.width+52&&y<bounds.height+50||y>height-68))continue
      taken.push([x,y])
      let el=layer.children[index++]
      if(!el){el=document.createElement('button');layer.append(el)}
      if(el.textContent!==label)el.textContent=label
      el.className='pin'+(active?' active':'')
      el.dataset.do=act;el.dataset.v=k
      el.style.left=x+'px';el.style.top=y+'px'
      el.tabIndex=-1
    }
    while(layer.children.length>index)layer.lastElementChild.remove()
  }
  function draw(){
    const w=ui.w
    if(ui.indoor){
      game.room(room,w,ui.current,elapsed)
      return
    }
    if(!width||!height)return
    const fraction=ui.book.paused||reduced.matches?0:ui.fraction||0
    spots=w.p.map(p=>{
      const [x,y]=position(p,w.t+fraction*5)
      return {x,y,id:p.i,p}
    })
    const selected=spots[ui.book.who]
    if(follow){
      dx=-selected.x*ratio;dy=(202-selected.y)*ratio;constrain()
    }
    const ox=Math.round(px/ratio),oy=Math.round(py/ratio)
    buffer.setTransform(1,0,0,1,ox,oy)
    const b=brush(buffer)
    paintBay(b,w,elapsed)
    for(const {x,y,id,p} of [...spots].sort((a,b)=>a.id===selected.id?1:b.id===selected.id?-1:a.y-b.y)){
      const isActive=id===selected.id
      if(isActive&&ui.tab!=='location'){
        b.ellipse(x,y,11,5,'#7c4528')
        b.ellipse(x,y-1,10,4,'#ffce60')
        b.ellipse(x,y-1,7,3,'#de972c')
      }else b.ellipse(x,y,6,3,'#23344377')
      const flip=p.trip?game.iso(...game.door(p.trip.to))[0]<x:id%2===1
      person(b,id,x,y,{flip,walk:p.trip?Math.sin(elapsed*12):0,blink:(elapsed+id)%5<.14})
    }
    if(w.shower>w.t){
      b.box(-ox,-oy,scene.width,scene.height,'#25355232')
      const r=game.rng(134)
      for(let i=0;i<scene.width*.55;i++){
        const x=r(scene.width),y=(r(scene.height)+elapsed*(145+r(81)))%scene.height
        b.line(x-ox,y-oy,x-ox-2,y-oy+7,'#d2efff99')
      }
    }
    ctx.drawImage(scene,px-ox*ratio,py-oy*ratio,scene.width*ratio,scene.height*ratio)
    markers(selected)
  }
  function hit(x,y){
    const u=(x-px)/ratio,v=(y-py)/ratio
    let target,dist=14
    for(const s of spots){
      const d=Math.hypot(u-s.x,(v-s.y+11)*.75)
      if(d<dist){dist=d;target=['resident',s.id,people[s.id].name]}
    }
    if(target)return target
    for(const lot of [...places].sort((a,b)=>b.x+b.y-a.x-a.y)){
      const [a,b]=iso(lot.x,lot.y,20)
      if(Math.abs(a-u)/53+Math.abs(b-v)/46<1)return ['site',lot.id,lot.name]
    }
    return null
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,dx,dy,moved:false}
    $('tip').hidden=true
  })
  canvas.addEventListener('pointermove',e=>{
    if(drag){
      if(e.pointerId!==drag.id)return
      const x=e.clientX-drag.x,y=e.clientY-drag.y
      if(Math.hypot(x,y)>5)drag.moved=true
      if(!drag.moved)return
      dx=drag.dx+x;dy=drag.dy+y;follow=false;constrain();draw()
      return
    }
    if(e.pointerType!=='mouse')return
    const r=hit(e.offsetX,e.offsetY),tip=$('tip')
    canvas.style.cursor=r?'pointer':'grab'
    tip.hidden=!r
    if(!r)return
    tip.textContent=r[2]
    tip.style.left=Math.min(width-92,e.offsetX+14)+'px';tip.style.top=Math.max(5,e.offsetY-29)+'px'
  })
  canvas.addEventListener('pointerleave',()=>$('tip').hidden=true)
  canvas.addEventListener('pointerup',e=>{
    if(!drag||drag.id!==e.pointerId)return
    if(!drag.moved){
      const r=hit(e.offsetX,e.offsetY)
      if(r)ui.dispatch(r[0],String(r[1]))
    }
    drag=null
  })
  canvas.addEventListener('pointercancel',()=>{drag=null})
  canvas.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey)return
    e.preventDefault();setZoom(zoom*Math.exp(-e.deltaY*.001),e.offsetX,e.offsetY)
  },{passive:false})
  canvas.addEventListener('keydown',e=>{
    const arrow={ArrowLeft:[35,0],ArrowRight:[-35,0],ArrowUp:[0,35],ArrowDown:[0,-35]}[e.key]
    if(arrow){e.preventDefault();follow=false;dx+=arrow[0];dy+=arrow[1];constrain();draw()}
  })
  ui.map={
    init(){new ResizeObserver(resize).observe(canvas);resize()},
    tick(t){
      if(t-prev<(reduced.matches?450:52))return
      prev=t;elapsed=reduced.matches?0:t/1000;draw()
    },
    zoom:n=>setZoom(zoom*(n>0?1.34:1/1.34)),focus,overview,draw,resize,
    stop(){follow=false},
    labels(){labels=!labels;$('labels').setAttribute('aria-pressed',String(labels));draw()}
  }
})(Bay)
