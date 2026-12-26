(function(game){
  'use strict'
  const {ui,iso,places,people,point,person,paintBay,brush}=game
  const {$,ico}=ui
  const canvas=$('map'),ctx=canvas.getContext('2d'),room=$('room').getContext('2d')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let zoom=1,dx=0,dy=0,ratio=1,px=0,py=0,labels=true,follow=false
  let width=0,height=0,spots=[],drag=null,prev=0,elapsed=0
  let visibleAt=()=>true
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
    if(p.at===game.PARK&&group.length>=4){
      const j=group.indexOf(p)
      const ring=j<10?0:1
      const count=ring?group.length-10:10
      const a=(j%10+.5*ring)/count*2*Math.PI
      const [u,v]=iso(2,14)
      return [u+Math.cos(a)*(47-15*ring),v+Math.sin(a)*(24-10*ring)+4]
    }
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
    const live=game.streetScene(ui.w)
    const title=k=>{
      if(k===ui.w.cases.current?.place)return '调查现场'
      if(ui.w.life?.house.lease&&game.housing.address(ui.w.life.house.lease)===k)return '合租屋'
      if(k===ui.w.market.live?.site)return '晚风小摊'
      if(k===game.PARK&&live.reading)return '公园夜读'
      if(k===game.SHOP&&live.extra)return '延时营业'
      if(k===game.HALL&&live.meeting)return '居民议事中'
      if(k===game.HALL&&live.inCourt)return '法庭待审'
      return places[k].name
    }
    const lease=game.housing.active(ui.w)
    const base=(lease?[game.housing.address(lease),...important]:important).filter(id=>id!==landmark)
    const custom=landmark>=0?places[landmark]:null
    if(ui.book.playing){
      const k=ui.w.life.place,target=ui.walk.target()
      const [x,y]=iso(...game.door(k))
      list.push([x-17,y-43,'我','life-go',k,true])
      if(target!==null&&target!==k){
        const [tx,ty]=iso(places[target].x,places[target].y,45)
        list.push([tx,ty,'去'+places[target].name,'life-go',target,true])
      }
      if(labels)for(const lot of places){
        if(lot.id===k||lot.id===target||width<650&&lot.type==='home')continue
        const [tx,ty]=iso(lot.x,lot.y,40)
        list.push([tx,ty,title(lot.id),'site',lot.id,false])
      }
    }else if(custom){
      const [x,y]=iso(custom.x,custom.y,61)
      list.push([x,y,title(custom.id),'site',custom.id,true])
    }else list.push([selected.x,selected.y-32,people[selected.id].name,'resident',selected.id,true])
    if(labels&&!ui.book.playing){
      for(const k of base){
        const {x,y,name}=places[k]
        if(width<620&&zoom<1.4&&![5,6,12].includes(k))continue
        if(!custom&&!ui.w.p[selected.id].trip&&ui.w.p[selected.id].at===k)continue
        const [a,b]=iso(x,y,[0,68,51,0,53,52,90,0,0,56,48,0,34][k])
        list.push([a,b,title(k),'site',k,false])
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
  function drawResident(b,s,selected){
    const {x,y,id,p}=s,tx=Math.round(x),ty=Math.round(y)
    // Clip the small actor rectangle along the exact eaves and branches in front of it.
    const mask=new Path2D()
    let clear=0
    for(let v=ty-27;v<=ty+6;v++){
      let start=tx-12
      for(let u=tx-12;u<=tx+13;u++){
        if(u<=tx+12&&visibleAt(u,v,y))continue
        if(u>start){mask.rect(start,v,u-start,1);clear+=u-start}
        start=u+1
      }
    }
    const highlight=selected&&ui.tab!=='location'
    if(!clear&&!highlight)return
    buffer.save()
    if(clear<850)buffer.clip(mask)
    if(highlight){
      b.ellipse(x,y,11,5,'#7c4528')
      b.ellipse(x,y-1,10,4,'#ffce60')
      b.ellipse(x,y-1,7,3,'#de972c')
    }else b.ellipse(x,y,6,3,'#23344377')
    const flip=p.trip?game.iso(...game.door(p.trip.to))[0]<x:id%2===1
    person(b,id,x,y,{flip,walk:p.trip?Math.sin(elapsed*12):0,blink:(elapsed+id)%5<.14})
    buffer.restore()
    if(highlight&&!visibleAt(x,y-13,y)){
      // The marker indicates a tracked person behind a facade, not a sprite on the roof.
      b.ellipse(x,y-11,5,5,'#653716')
      b.ellipse(x,y-11,3,3,'#ffdb76')
    }
  }
  function draw(){
    const w=ui.w
    if(ui.indoor){
      game.room(room,w,ui.cafeTab==='counter'?null:ui.current,elapsed)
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
    visibleAt=paintBay(b,w,elapsed)
    if(w.market.live){
      const [x,y]=iso(...game.door(w.market.live.site))
      game.stallArt.tinyCart(b,x-20,y-12,elapsed)
    }
    for(const s of [...spots].sort((a,b)=>a.id===selected.id?1:b.id===selected.id?-1:a.y-b.y))
      drawResident(b,s,!ui.book.playing&&s.id===selected.id)
    if(ui.book.playing)ui.walk.draw(b,elapsed)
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
      if(s.id!==ui.book.who&&!visibleAt(u,v,s.y))continue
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
    if(ui.book.playing)return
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
