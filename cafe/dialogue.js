// Bounded conversations. Only facts the speaker can observe may become a reply.
(function(g){
  'use strict'
  const {people,places,C,L,A,HELPER,SHOP,day,stamp,clock}=g
  const topics=[
    ['radio','听到街坊的消息了吗？',/风声|传闻|转述|电台|涨价|澄清/],
    ['parcel','听说有失物？',/寄存|失物|调查局|经手人|柜号/],
    ['home','你想找室友吗？',/室友|合租|搭伙|同居|合住/],
    ['cart','你去过晚风小摊吗？',/晚风|小摊|老样子|常点|摊主|暖心餐/],
    ['election','你选谁当代表？',/周报|选举|代表|改票|选谁|投给|当选|竞选/],
    ['hearing','津贴结清了吗？',/津贴|打卡|核对申请|法庭|判决|案件|裁决|补款/],
    ['today','今天过得怎样？',/今天|近况|还好吗|心情|开心|累|你好|在干嘛|最近/],
    ['work','工作还顺利吗？',/工作|上班|下班|晚班|排班|工资|收入|职业|请假|加班|薪水|上岗/],
    ['rent','房租够交吗？',/房租|租金|房东|补助|欠租|住哪|余额|存款|多少[钱块]/],
    ['dinner','晚上吃什么？',/晚餐|晚饭|套餐|饭团|打烊|咖啡馆|闭门|肚子|饿|吃饭|吃什么|吃了/],
    ['loan','早餐的账结了吗？',/欠条|欠钱|还钱|垫|借|早餐|旧账|还了|赊|欠款|贷款|还款|九点|9点/],
    ['sky','你见过门口的伞吗？',/下雨|雨|伞|淋|目击/],
    ['ties','常和谁来往？',/朋友|邻居|熟人|认识|关系|街坊|见面|聊天|来往/],
    ['council','你怎么投的票？',/表决|夜读|议事|援助|市政|投票|赞成|提案|申请|反对|选票|意向|议案/],
    ['dream','有什么心愿？',/心愿|愿望|想做|理想|梦想|以后|想要|为什么攒|计划|愿意做/]
  ]
  const starts=[
    '今天又认出一封没写全地址的信。','排版时，标点也占一个人的位置。','你听这把椅子，已经不响了。',
    '我每天进市政厅都要先看一眼钟。','新磨的豆子，闻闻？','薄荷要常掐尖，才能长出新叶子。',
    '等排班的时候，时间过得特别慢。','我习惯把扳手按大小排好。','这页读到一半，先折个角。',
    '我喜欢听楼下广场报时。','我把快到期的饭团摆在前排。','分完信，手指上总有一层纸灰。',
    '坐吧，听听窗外那些鸟叫。','表慢半分钟，也可能错过一班船。','零钱我都按面额分开。',
    '哪条巷子有小狗，我闭着眼都知道。','这座岛的屋顶有七八种红。','对完账，我就能松口气。',
    '河里有风的时候，绳结要多打一个。','别站着，坐下说吧。']
  const faceName=i=>people[i].name
  function reply(w,i,k,q=''){
    const p=w.p[i],d=people[i]
    const last=kind=>w.log.findLast(e=>e.ids.includes(i)&&e.kind===kind)
    const answer=(line,source,e)=>({line,source:(e?stamp(e.t)+' · ':'')+source})
    if(k==='radio')return g.airwaves.recall(w,i)
    if(k==='parcel'){
      const delivery=g.inquiry.pending(w)
      if(delivery?.owner===i)return answer('听说找到了，我在等人送回来。','亲送委托')
      const c=w.cases.current
      if(!c){
        const r=w.cases.archive.find(row=>row.owner===i||row.group.includes(i))
        return r?answer('那次的失物已经交还，经过都在调查局的旧案里。','结案回忆'):answer('没听说最近有谁在找东西。','街坊消息')
      }
      if(c.owner===i)return answer('我在找'+g.inquiry.belongings[i][0]+'。袋子上印的是'+g.inquiry.stickers[c.seals[c.target]]+'。','失主留言')
      if(c.source===i)return answer('我是听人说的，没亲眼看见。','转述')
      const j=c.group.indexOf(i)
      if(j<0)return answer('我没有经手这批袋子。','没有经手')
      return c.found&(1<<(c.n+j))?answer(g.inquiry.clue(c,c.n+j),'我的笔录'):answer('我在交接现场。来调查局找我录笔录吧。','亲历交接')
    }
    if(k==='home'){
      const l=g.housing.active(w)
      if(l?.id===i){
        const meal=l.ready?'家里已经备好晚饭了。':''
        const balance=p.cash<g.housing.rent(w,i)+p.rentDue?'这次手头有点紧，咱们能商量一下吗？':'这笔钱我已经留出来了。'
        return answer(`我们合住第 ${g.housing.night(l)} 晚，我明早分摊 ${g.housing.rent(w,i)} 元。${balance}${meal}`,'合租约定')
      }
      if(w.life?.house.albums.some(pic=>pic.id===i))return answer('我还留着咱们的合影。要再一起住几晚吗？','合租相册')
      if(!w.life||w.life.friends[i]<1)return answer('咱俩还不太熟。先来我这儿打个招呼吧。','街坊交情')
      return answer(`可以来${places[d.home].name}住三晚。先当面说好，每天的租金怎么分。`,'住处')
    }
    if(k==='cart'){
      const s=w.market,visits=s.visits[i]
      const receipt=w.log.findLast(e=>e.cart&&e.ids[0]===i)
      if(!visits)return answer('这轮我还没在那儿吃过饭。','本轮用餐记录')
      const dish=g.cart.recipes[g.cart.preferred(i)].name
      return answer(`这轮我去过 ${visits} 次。下回想吃${dish}。`+(receipt?receipt.text.replace(d.name,'我'):''),'自己的晚风小票',receipt)
    }
    if(k==='election'){
      const report=w.week.archive.at(0)
      const vote=report?report.votes[i]:g.election.vote(w,i)
      const verb=report?'我投给了':'我现在倾向选'
      return answer(verb+g.election.name(vote.choice)+'。'+g.election.describe(i,vote),
        report?'第 '+report.issue+' 期选举 · 当时的记录':'当前意向 · 还没有开票')
    }
    if(k==='hearing'){
      const own=[w.bench.pending,w.bench.live,...w.bench.closed].find(n=>n&&n.worker===i)
      if(own?.by)return answer(`第 ${day(own.in)} 天的申请已经结了。${own.award?'补了 '+own.award+' 元。':'两笔加起来正好，没少发。'}`,'本人的结案记录')
      if(own)return answer(`我今天来核对第 ${day(own.in)} 天的津贴，还不清楚最后要补多少。`,'本人的申请')
      return answer('我手上没有要核对的申请。别人的账，得看当事人的凭据。','个人记录')
    }
    if(k==='work'){
      const reason=i===HELPER?last('shift'):null
      const work=p.shift?`今天我在${places[d.work].name}，${clock(p.start)} 到 ${clock(p.end)}，底薪 ${p.pay} 元。`:
        '今天没我的班，也没有这份工钱。'
      return answer(work+(reason?reason.why:''),'当日班表',reason)
    }
    if(k==='rent'){
      const aid=last('aid')
      const due=p.rentDue?`还欠 ${p.rentDue} 元。`:p.cash<g.housing.rent(w,i)?'手里的钱还不够再交一天。':'下一笔房租已经留够。'
      return answer(`我住在${places[d.home].name}，每天 ${g.housing.rent(w,i)} 元，身上还剩 ${p.cash} 元。${due}`+
        (aid?`第 ${day(aid.t)} 天领过 ${aid.change} 元补助。`:''),'个人账本',last('rent'))
    }
    if(k==='loan'){
      const a=w.life
      if(a?.loan?.i===i){
        const n=a.loan
        return answer((n.direction==='borrow'?'你借了我的 16 元，':'我还欠你 16 元，')+'约好'+g.stamp(n.due)+'还。'+(w.t>n.due?'已经过期了。':''),'我们之间的欠条')
      }
      if(a?.credit[i]===-1)return answer('钱我收到了。你上回还得晚，下次我得多想想。','我们之间的旧账')
      if(a?.credit[i]===1)return answer('上回那 16 元你按时还了，我记得。','我们之间的旧账')
      if(i===C){
        const s=w.story
        const person=/阿敏|护士/.test(q)?A:L
        const entries=s.slips.filter(x=>x.who===person)
        if(!entries.length)return answer('阿敏之前借的八元，在第一天早上七点二十就还了。','陈远的旧账')
        const open=entries.filter(x=>x.paid===null)
        const decision=person===L?s.decision:s.neighbor
        const evidence=decision?'第二天再来借时，'+decision.reason:''
        if(!open.length)return answer(`${faceName(person)}的 ${entries.length} 笔都已经还了。${evidence}`,'陈远的欠条')
        if(person===L&&s.hideNote&&decision&&open.length>1)return answer('第二次垫钱那会儿，我没想起第一张欠条。现在翻开账本，原来还有两笔没还。','实际借款记录')
        return answer(`${faceName(person)}还有 ${open.length} 笔没结，最早一笔 ${open[0].amount} 元，约好${stamp(open[0].due)} 还。${evidence}`,'陈远的欠条')
      }
      if(i===A||i===L){
        const rows=w.story.slips.filter(x=>x.who===i)
        const debt=rows.filter(x=>x.paid===null).reduce((s,n)=>s+n.amount,0)
        return answer(!rows.length?'我以前借过八元，已经还给陈远了。':debt?
          `我还欠陈远 ${debt} 元。${i===L&&w.story.reminder?'那张提醒还钱的便签还在我书里。':''}`:'我欠陈远的都还清了。','自己的借款')
      }
      return answer('我没经手这笔钱。去问陈远吧，欠条在他手里。','没有亲历')
    }
    if(k==='dinner'){
      const e=last('meal'),plan=last('plan'),miss=last('miss')
      if(miss&&(!e||miss.t>e.t))return answer(miss.text.replace(d.name,'我')+miss.why,'生活手记',miss)
      if(e){
        const reason=miss&&plan&&miss.t>=plan.t&&miss.t<=e.t?miss.why:plan&&plan.t<=e.t?plan.why:''
        return answer('上次'+e.text.replace(d.name,'我')+reason,'最近一笔晚餐',e)
      }
      if(plan)return answer(plan.text.replace(d.name,'我')+plan.why,'晚餐打算',plan)
      const f=g.wishForDinner(w,p)
      return answer(f.affordable?'我还没吃晚饭。照眼下的价钱，可以去晨光吃套餐。':'我还没吃晚饭。扣掉房租和备用金，买饭团更稳妥。','个人预算')
    }
    if(k==='sky'){
      const nights=w.story.nights.filter(n=>n.done)
      if(!nights.length)return answer('还没到第一晚的观察时间。','当前时间')
      const match=q.match(/第?([123一二三])[天夜晚]/)
      const n=match?'123一二三'.indexOf(match[1])%3+1:nights.at(-1).day
      if(n>nights.length)return answer('那一晚还没到。','当前时间')
      return answer(`第 ${n} 夜？${g.recall(w,i,n)}`,'自己的目击记忆')
    }
    if(k==='ties'){
      const named=people.find(other=>other.i!==i&&q.includes(other.name))
      const partner=Object.entries(p.ties).sort((a,b)=>b[1]-a[1])[0]
      if(!partner||named&&!(named.i in p.ties))return answer('我们没怎么说过话，暂时还不太熟。','自己的交往记录')
      const j=named?named.i:+partner[0]
      const e=w.log.findLast(e=>e.ids.includes(i)&&e.ids.includes(j)&&['talk','loan','repay'].includes(e.kind))
      return answer(`${faceName(j)}啊，${p.ties[j]>=4?'我们常来往。':p.ties[j]>0?'我们打过交道。':'现在有些生分。'}`+(e?e.text.replace(d.name,'我'):''),'往来记录',e)
    }
    if(k==='council'){
      const m=w.civic.session??w.civic.past[0]
      if(!m)return answer(`下一次提案在第 ${day(w.civic.next)} 天。我还不知道要投什么。`,'市政日历')
      const vote=m.votes?m.votes[i]:g.vote(w,m,p)
      return answer(`「${g.issues[m.kind].title}」这件事，${m.votes?'我投的是':'我现在倾向于'}${vote.value>0?'赞成':vote.value<0?'反对':'弃权'}。${vote.reason}`,
        m.votes?'我的表决记录':'当前意向')
    }
    if(k==='dream'){
      const completed=g.life.done(w,i)
      if(completed)return answer(g.life.result(i,completed.choice).letter,'已完成 · '+g.life.wishes[i].title)
      if(w.life?.promise?.id===i)return answer('你已经答应我了。'+g.life.wishes[i].request,'和你的约定')
      return answer(`${starts[i]}我想${d.goal}。`,'个人心愿')
    }
    if(k==='today'){
      const place=p.trip?p.action:'在'+places[p.at].name+p.action
      return answer(`${starts[i]}我现在${place}。${p.mood>=75?'心情挺好。':p.mood<40?'心里有点堵。':'今天还过得去。'}`,'此刻的状态')
    }
    return answer('这件事我说不准。要不问问我的班次、晚饭、朋友或最近的表决？','没有匹配的经历')
  }
  function topic(q){
    return topics.find(t=>t[0]!=='today'&&t[2].test(q))?.[0]||(topics.find(t=>t[0]==='today')[2].test(q)?'today':'unknown')
  }
  Object.assign(g,{reply,topic,topics})
})(Bay)
