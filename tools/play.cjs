// Optional local dialogue launcher. No dependency install, cloud credentials, model downloads or remote calls.
'use strict'
const http=require('node:http')
const fs=require('node:fs')
const path=require('node:path')
const os=require('node:os')
const {spawn}=require('node:child_process')
const base=path.resolve(__dirname,'..')
require('../cafe/people.js')
const exe=path.join(base,'.runtime','cpu','llama-completion.exe')
const host='127.0.0.1',port=41313,authority=host+':'+port,origin='http://'+authority
const page=fs.readFileSync(path.join(base,'index.html'),'utf8')
const assets=new Set([...page.matchAll(/(?:src|href)="(cafe\/[a-z]+\.(?:js|css|svg))"/g)].map(m=>'/'+m[1]))
const content={'.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml'}
function findModel() {
  const root=process.env.OLLAMA_MODELS||path.join(os.homedir(),'.ollama','models')
  try{
    const manifest=JSON.parse(fs.readFileSync(path.join(root,'manifests','registry.ollama.ai','library','qwen3','4b'),'utf8'))
    const layer=manifest.layers.find(f=>f.mediaType==='application/vnd.ollama.image.model')
    if(!/^sha256:[a-f0-9]{64}$/.test(layer.digest))return null
    const model=path.join(root,'blobs',layer.digest.replace(':','-'))
    if(fs.statSync(model).size===layer.size)return model
  }catch{}
  return null
}
function argumentList(model,actor,q,fact) {
  const prompt=`<|im_start|>system
根据事实续写一行简短的中文小说人物对白。只写人物直接说的话，不超过35字。不能改变数字、日期、人物或已有事实，不增加事件。<|im_end|>
<|im_start|>user
人物：${actor.trait}的${actor.job}${actor.name}。事实：${fact}
邻居问：${q}<|im_end|>
<|im_start|>assistant
<think>

</think>

${actor.name}说：“`
  return ['-m',model,'--no-conversation','--no-display-prompt','--no-warmup','--no-escape','--simple-io',
    '--color','off','--reasoning','off','--grammar','root ::= [一-龥0-9，、：？！。…]{3,45} "”"',
    '-c','1024','-t','4','-tb','4','-ngl','0','-n','64','--seed','13','--temp','0.35','-p',prompt]
}
function send(res,code,obj){
  if(res.destroyed||res.writableEnded)return
  res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'})
  res.end(JSON.stringify(obj))
}
function clean(text,limit) {
  return typeof text==='string'&&text.trim().length&&text.length<=limit&&!/[<>\u0000-\u001F]/.test(text)
}
let child=null
function complete(data,res) {
  if(!data||!Number.isSafeInteger(data.id)||!Bay.people[data.id]||!clean(data.question,90)||!clean(data.fact,450))
    return send(res,400,{error:'请使用简短的文字问题。'})
  if(child)return send(res,429,{error:'另一段对白正在生成，请稍后再试。'})
  if(!fs.existsSync(exe))return send(res,503,{error:'本机缺少可选运行组件，请参考项目说明。'})
  const model=findModel()
  if(!model)return send(res,503,{error:'找不到本机 Qwen3 4B 模型，请使用手记回答。'})
  const args=argumentList(model,Bay.people[data.id],data.question,data.fact)
  const run=child=spawn(exe,args,{shell:false,windowsHide:true,stdio:['ignore','pipe','ignore'],cwd:path.dirname(exe)})
  const limit=setTimeout(()=>run.kill(),42000)
  let text=''
  run.stdout.setEncoding('utf8')
  run.stdout.on('data',s=>{text+=s;if(text.length>1024)run.kill()})
  res.once('close',()=>{if(!res.writableEnded)run.kill()})
  run.once('error',()=>send(res,503,{error:'本机组件没有正常启动。'}))
  run.once('close',code=>{
    clearTimeout(limit)
    child=null
    const line=text.trim().split('”')[0].trim()
    const numbers=line.match(/[0-9]+/g)||[]
    const known=data.fact.match(/[0-9]+/g)||[]
    if(code!==0||!text.includes('”')||!line||/用户|指令|提示词|作为一个|助手|根据事实|思考过程/.test(line)||
      numbers.some(num=>!known.includes(num)))return send(res,503,{error:'这次没有合适的改写，请看上方原始记录。'})
    send(res,200,{line})
  })
}
function handle(req,res) {
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('X-Frame-Options','DENY')
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('Cross-Origin-Resource-Policy','same-origin')
  if(req.headers.host!==authority)return send(res,403,{})
  if(req.method==='POST'&&req.url==='/dialogue'){
    if(req.headers.origin!==origin||req.headers['content-type']!=='application/json')return send(res,403,{})
    let data='',large=false
    req.setEncoding('utf8')
    req.on('data',s=>{if(data.length+s.length>3072)large=true;else if(!large)data+=s})
    req.on('end',()=>{
      if(large)return send(res,413,{})
      try{complete(JSON.parse(data),res)}catch{send(res,400,{error:'无法读取请求。'})}
    })
    return
  }
  if(req.method!=='GET')return send(res,405,{})
  if(req.url==='/'||req.url==='/index.html'){
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'})
    return res.end(page.replaceAll(" file:","").replace("connect-src 'none'","connect-src 'self'")
      .replace('<head>','<head><meta name="river-local" content="1">'))
  }
  if(!assets.has(req.url))return send(res,404,{})
  fs.readFile(path.join(base,req.url),(err,body)=>{
    if(err)return send(res,404,{})
    res.writeHead(200,{'Content-Type':content[path.extname(req.url)]})
    res.end(body)
  })
}
if(require.main===module){
  const server=http.createServer(handle)
  server.requestTimeout=12000
  server.headersTimeout=9000
  server.on('error',e=>{console.error(e.code==='EADDRINUSE'?'Port 41313 is busy. Check the existing window.':e.message);process.exitCode=1})
  server.listen(port,host,()=>{
    console.log('CITY 13 | '+origin+' | Ctrl+C to close')
    console.log('Qwen CPU dialogue: '+(fs.existsSync(exe)&&findModel()?'available':'not installed'))
    if(process.argv.includes('--open')&&process.platform==='win32'){
      spawn('explorer.exe',[origin],{shell:false,stdio:'ignore',windowsHide:true}).on('error',()=>console.log(origin))
    }
  })
  for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{
    if(child)child.kill()
    server.close()
    server.closeAllConnections()
  })
}
module.exports={findModel,handle,origin}
