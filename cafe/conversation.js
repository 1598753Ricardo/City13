(function(g){
  'use strict'
  const {ui,topics,people}=g
  const {$,paint,ico,button,open,face}=ui
  const local=!!document.querySelector('meta[name="river-local"]')
  let selected=0,controller=null,record=null
  function cancel(){
    controller?.abort()
    controller=null
  }
  function talk(i){
    cancel()
    selected=i
    const d=people[i]
    open('和'+d.name+'聊聊',`<div class="row profile">${face(i)}
      <div><h2>${d.name}</h2><small>${d.job} · ${ui.status(ui.w,i)}</small></div></div>
      <div class="bubble pad"><p id="phrase" aria-live="polite"></p><small id="source"></small></div>
      <div class="row pad" id="subjects">${topics.map(([k,line])=>button('ask',line,k,'topic')).join('')}</div>
      <form id="query" class="row pad">
        <input id="question" autocomplete="off" placeholder="比如，昨晚吃了什么？" aria-label="问一句" maxlength="90">
        <button class="primary" type="submit">问问${d.name}</button>
      </form>
      <p class="fine">问题只在本机匹配话题，回答来自居民自己的经历。对话期间时间暂停。</p>
      ${local?`<hr><div class="row">${button('polish','用本机 Qwen 换个说法')}<small id="modelStatus" role="status"></small></div>
        <p id="modelText"></p><small>只发送当前角色、问题和上面的回答到本机进程。模型措辞可能有误，以上方记录为准。</small>`:
        '<details><summary>可选的本机模型对话</summary><p>双击 PLAY.cmd 打开本机版后，可请 Qwen 根据当事人记录重述对白。若要接着此进度玩，请先到存档页导出，再在本机版导入。</p></details>'}`)
    $('query').onsubmit=e=>{
      e.preventDefault()
      const q=$('question').value.trim()
      if(q)ask(g.topic(q),q)
    }
    ask('today')
  }
  function ask(key,q=''){
    cancel()
    const a=g.reply(ui.w,selected,key,q)
    const subject=topics.find(t=>t[0]===key)
    record={id:selected,question:q||subject?.[1]||'',fact:a.line}
    $('phrase').textContent=a.line
    $('source').textContent=a.source
    for(const t of $('subjects').children)t.setAttribute('aria-pressed',String(t.dataset.v===key))
    if(!q)$('question').value=''
    if(local){
      $('modelStatus').textContent=''
      $('modelText').textContent=''
      document.querySelector('[data-do="polish"]').disabled=key==='unknown'
    }
  }
  async function polish(){
    if(!local||!record||controller)return
    const ctl=new AbortController()
    controller=ctl
    const status=$('modelStatus'),result=$('modelText'),button=document.querySelector('[data-do="polish"]')
    const timer=setTimeout(()=>ctl.abort(),45000)
    status.textContent='本机正在组织语言，首次载入可能需要半分钟。'
    button.disabled=true
    result.textContent=''
    try{
      const response=await fetch('/dialogue',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify(record),signal:ctl.signal})
      const data=await response.json()
      if(!response.ok||!data.line)throw Error(data.error||'本机模型暂不可用。')
      result.textContent=data.line
      status.textContent='Qwen · 仅用于游戏对白'
    }catch(e){
      status.textContent=ctl.signal.aborted?'本次生成已停止。':e.message
    }finally{
      clearTimeout(timer)
      if(controller===ctl){
        controller=null
        button.disabled=false
      }
    }
  }
  $('modal').addEventListener('close',cancel)
  Object.assign(ui,{talk,ask,polish})
})(Bay)
