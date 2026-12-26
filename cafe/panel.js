(function(game){
  'use strict'
  const {people,places,day,stamp,clock,today,SHOP,STORE,HELPER}=game
  const {ui}=game
  const {$,ico,face,button,cash,paint,status,tabs}=ui
  const whoLink=i=>button('resident',people[i].name,i,'link')
  const locationLink=k=>button('site',places[k].name,k,'link')
  const types={home:'住宅',park:'公共空间',hospital:'医疗',post:'邮政',books:'书店',works:'工坊',store:'商店',cafe:'餐饮',hall:'市政'}
  function personRow(i,tag='',select=false){
    const w=ui.w
    return button('resident',face(i,true)+`<span><b>${people[i].name}　<small style="display:inline">${people[i].job}</small></b>
      <small>${status(w,i)}</small></span><span class="end">${tag||ico('chevron')}</span>`,i,'listing'+(select?' selected':''))
  }
  function entry(e,id,showLinks=false){
    const value=e.ids[0]===id?e.change:e.ids[1]===id?e.other:undefined
    const links=showLinks?e.ids.slice(0,3).map(whoLink).join(''):''
    const extra=['loan','promise','wish','rain'].includes(e.kind)?button('readEvent','看现场'+ico('chevron'),e.id,'link'):
      ['caseStart','caseEnd'].includes(e.kind)?button('bureau','调查局','','link'):
      ['radio','broadcast'].includes(e.kind)?button('radio','去电台','','link'):
      ['elected','pledge'].includes(e.kind)?button('press','查看周报','','link'):
      e.kind==='repay'?button('slips','查欠条','','link'):['ballot','petition'].includes(e.kind)?button('council','到议事厅','','link'):
      ['claim','case','judgment'].includes(e.kind)?button('court','查阅卷宗','','link'):''
    return `<article class="entry ${extra?'accent':''}">
      <div class="row spread"><time>${stamp(e.t)}</time>
      ${value!==undefined?`<b class="num ${value<0?'minus':'plus'}">${value>=0?'+':''}${value}</b>`:''}</div>
      <p>${e.text}</p><small>${e.why}</small>
      ${links||extra?`<div class="row">${links}${extra}</div>`:''}
      </article>`
  }
  function events(w,filter,id,limit=20,links=false){
    const list=w.log.filter(filter).slice(-limit).reverse()
    return list.map(e=>entry(e,id,links)).join('')||'<p class="empty">此处暂时没有记录。让时间走一会儿吧。</p>'
  }
  function metrics(items){
    return `<div class="stats">${items.map(([label,value,icon,meter])=>
      `<div><small>${icon?ico(icon):''}${label}</small><b>${value}</b>${meter?`<span class="meter ${icon==='food'?'hunger':''}"><i style="width:${value}%"></i></span>`:''}</div>`).join('')}</div>`
  }
  function resident(w,i){
    const d=people[i],p=w.p[i]
    const salary=p.shift?`${clock(p.start)} – ${clock(p.end)}　底薪 ${cash(p.pay)}`:'今天休班'
    const completed=game.life.done(w,i)
    const rows=[['心愿',completed?'✓ '+game.life.result(i,completed.choice).label:d.goal],['班次',salary],['住处',locationLink(d.home)+'　'+(p.rentDue?`欠租 ${cash(p.rentDue)}`:`日租 ${cash(game.housing.rent(w,i))}`)]]
    const title=`<div class="profile row">${face(i)}
      <div><h2>${d.name}</h2><small>${d.job} · ${d.trait}</small></div>
      ${button('talk','聊聊',i,'link talk')}
      ${button('roster',ico('swap'),'','icon-action','aria-label="切换居民" title="切换居民"')}</div>
      ${button('focus',ico('pin')+status(w,i)+ico('focus'),i,'where','title="在地图上跟随"')}
      ${metrics([['余额',cash(p.cash),'wallet'],['心情',p.mood,'happy',true],['饥饿',p.hunger,'food',true]])}
      <dl class="goals">${rows.map(([key,v])=>`<div><dt>${key}</dt><dd>${v}</dd></div>`).join('')}</dl>
      ${button('life-start',ico('person')+ui.walk.tip(w)+' '+ico('next'),'','moveIn wide','title="住进河湾（L）"')}
      ${game.housing.active(w)?.id===i?button('flat-open','回合租屋 · 第 '+game.housing.night(game.housing.active(w))+' 晚','','secondary wide pad'):''}
      ${completed?`<p class="walkNote">${game.life.benefits[game.life.effect(w,i)]}</p>`:''}
      <div class="tabset">${tabs('detail',[['diary','生活手记'],['ties','关系'],['ledger','收支']],ui.detail)}</div>`
    if(ui.detail==='ties'){
      const links=Object.entries(p.ties).sort((a,b)=>b[1]-a[1])
      const body=links.map(([j,points])=>{
        const e=w.log.findLast(e=>e.ids.includes(i)&&e.ids.includes(+j)&&['loan','repay','talk'].includes(e.kind))
        return `<div>${personRow(+j,points>=4?'亲近':points>=1?'熟悉':'生疏')}
          <small>${e?e.text:'住在附近，常来往。'}</small></div>`
      }).join('')
      return title+`<div class="stack pad">${body||'<div class="empty">还没有熟人。散步和吃饭时会遇到其他居民。</div>'}</div>`
    }
    const isLedger=ui.detail==='ledger'
    const learned=p.known&&w.t-p.known.time<2880?`<div class="note pad">记得晨光 ${p.known.close}:00 打烊。<br>${stamp(p.known.time)} 在店里看到。</div>`:''
    return title+(isLedger?'':learned)+events(w,e=>e.ids.includes(i)&&(!isLedger||
      (e.ids[0]===i&&e.change!==undefined||e.ids[1]===i&&e.other!==undefined)),i)
  }
  function site(w,k){
    if(k===null)return `<h2>街区地点</h2><p class="fine pad">16 处地点 · 显示当前在场人数</p>${places.map(loc=>
      button('site',ico(loc.type==='cafe'?'cup':'place')+loc.name+
        `<span class="end">${w.p.filter(p=>p.at===loc.id&&!p.trip).length} 人</span>`,loc.id,'listing')).join('')}`
    const p=places[k],inside=w.p.filter(a=>a.at===k&&!a.trip),d=today(w)
    const jobs=people.filter(a=>a.work===k||a.home===k)
    const here=inside.map(a=>personRow(a.i)).join('')||'<p class="fine">此刻没有人在这里。</p>'
    let action=''
    const lease=game.housing.active(w)
    if(lease&&game.housing.address(lease)===k)action=button('flat-open','与'+people[lease.id].name+'的合租屋','','primary pad wide')
    if(w.market.live?.site===k)action=button('market','回晚风小摊接单','','primary pad wide')
    if(k===SHOP)action=`<div class="paper pad"><h3>07:00 – ${game.closing(w)}:00</h3>
      ${game.active(w,'late')?'<p>市政延时营业计划执行中</p>':''}
      <p>今日收入 ${cash(d.cafe)} · 晚餐 ${d.meals} 份</p>
      ${button('enter','走进咖啡馆 '+ico('next'),'','primary wide pad')}</div>`
    if(k===STORE)action=`<div class="paper pad">全天营业 · 饭团 8 元<br>今天收入 ${cash(d.store)}</div>`
    if(k===game.HALL)action=button('council','进入议事厅','','primary pad wide')+
      button('press','河湾周报与选举','','secondary pad wide')+
      button('court','查阅法庭案件','','secondary pad wide')+
      button('finance','查看市政账本','','secondary pad wide')
    const project=k===SHOP?game.active(w,'late'):k===game.PARK?game.active(w,'fair'):null
    if(project){
      const end=day(project.vote)+project.duration
      const description=k===SHOP?'营业时间延长到至少 21:00。':'夜读会 18:00 亮灯，20:30 出门，21:15 到场的邻居交换图书。'
      action+=`<div class="note pad"><b>${game.issues[project.kind].title}</b>
        <p>${description}执行至第 ${end} 天。共拨款 ${cash(project.cost)}。</p>
        ${button('past','查看表决与执行记录 '+ico('next'),w.civic.past.indexOf(project),'link')}</div>`
    }
    if(w.cases.current?.place===k||k===4)action+=button('bureau',w.cases.current?'继续调查':'河湾调查局','','secondary wide pad')
    return `<div class="row spread"><h2>${p.name}</h2>${button('allPlaces','全部地点','','link')}</div>
      <p class="fine pad">${types[p.type]} · ${p.about}</p>${action}
      <h3 class="pad">在这里 · ${inside.length}</h3>${here}
      ${jobs.length?`<div class="row pad"><small>${p.type==='home'?'住户':'员工'}</small>${jobs.map(q=>whoLink(q.i)).join('')}</div>`:''}
      <hr><h3>发生在这里</h3>${events(w,e=>e.place===k,null,12,true)}`
  }
  function news(w){
    const d=today(w)
    return `<div class="row spread"><h2>河湾快讯</h2><span class="tag">第 ${day(w.t)} 天</span></div>
      <div class="pad">${metrics([['居民',20],['在岗',w.p.filter(p=>p.action==='上班').length],['晚餐销量',d.meals]])}</div>
      <div class="row pad">${button('finance','账本 '+ico('next'),'','link')+button('council','议事 '+ico('next'),'','link')+button('press','周报 '+ico('next'),'','link')}</div><hr>
      ${events(w,e=>['policy','shift','loan','repay','promise','wish','rain','talk','miss','player','ballot','petition','meeting','aid','levy','claim','case','judgment','elected','pledge','stall','wishStart','wishDone','wishMiss','visit','caseStart','caseEnd','caseDelivery','radio','broadcast'].includes(e.kind),null,32,true)}`
  }
  function renderPanel(reset=false){
    if(ui.book.playing)return ui.walk.render(reset)
    const w=ui.w
    const top=ui.indoor?[['counter','柜台','cup'],['slips','欠条','paper'],['sky','雨伞','rain'],['diary','手记','history']]:
      [['person','居民','person'],['location','地点','place'],['news','动态','news']]
    paint($('tabs'),tabs('tab',top,ui.indoor?ui.cafeTab:ui.tab))
    const panel=ui.indoor?ui.notebook():ui.tab==='news'?news(w):
      ui.tab==='location'?site(w,ui.place):resident(w,ui.book.who)
    paint($('panel'),panel)
    if(reset)$('panel').scrollTop=0
  }
  Object.assign(ui,{personRow,renderPanel,metrics,events,whoLink})
})(Bay)
