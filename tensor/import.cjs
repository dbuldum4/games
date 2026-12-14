#!/usr/bin/env node
// Refresh Tensor's imported answers from pinned public catalogs. Run from the repo root:
//
//   node tensor/import.cjs              fetch the revisions in tensor/sources.json and merge
//   node tensor/import.cjs --offline D  read each source from D/<key> instead of downloading
//   node tensor/import.cjs --dry-run    report what would change without writing
//
// New names join their prompts at 85 points with the feed as source. Existing answers
// keep their points; new spellings become aliases. Names in tensor/exclude.json are
// never re-added. To pick up newer catalogs, change a revision in sources.json, run
// this, review the diff of tensor/data, then rebuild with node tools/trivia.cjs build.
// The players' browsers never fetch these catalogs.
const fs=require('fs'),path=require('path')
const {ROOT,POINTS,engine,readPrompts,writePrompt}=require('../tools/trivia.cjs')
const args=process.argv.slice(2),offline=args.includes('--offline')?args[args.indexOf('--offline')+1]:null,dryRun=args.includes('--dry-run')
const sources=JSON.parse(fs.readFileSync(path.join(__dirname,'sources.json'),'utf8'))
const excluded=JSON.parse(fs.readFileSync(path.join(__dirname,'exclude.json'),'utf8'))
const {clean:cleanKey,subjects}=engine('tensor')
const spelled=new Map()
function clean(t){const k=cleanKey(t);if(k&&!spelled.has(k))spelled.set(k,String(t).trim());return k}
function describe(){}

// Load the current answers into the same shape the game uses.
const prompts=readPrompts('tensor').sort((a,b)=>a.id-b.id)
const bank=prompts.map(p=>{
 const tiers=[[],[],[],[],[],[]],dict=new Map()
 for(const a of p.answers){
  const hit=[a.name,POINTS.indexOf(a.points)]
  tiers[hit[1]].push(a.name)
  for(const form of [a.name,...(a.aliases||[])])dict.set(clean(form),hit)
 }
 return {id:p.id,title:p.title,sub:subjects.indexOf(p.subject),dict,tiers}
})
const before=bank.map(q=>({names:new Set(q.tiers.flat()),keys:new Set(q.dict.keys())}))
// exclude.json: {"<prompt id>": "Name|Other name"}, as in quark/exclude.json.
const blocked=bank.map(q=>new Set(String(excluded[q.id]||'').split('|').filter(Boolean).map(cleanKey)))

// Feed adapters and category tags. Each row is [name, tags]; tags map to prompt ids.
const catalogTags={
 chat:[0],llm:[14],code:[2],agent:[121],codingModel:[2,25],sql:[102,2],ide:[156,2],terminal:[111,2],
 openai:[16],microsoft:[130],anthropic:[117],meta:[66],google:[18],gpt:[16,161],gemini:[18,172],llama:[129,66],
 mistral:[163],grok:[173],deepseek:[179,162],alibaba:[175,162],amazon:[171],
 vision:[24,90],reason:[131],functionCalling:[174],videoInput:[134],video:[3,134],animate:[104,3,134],
 audio:[62],transcribe:[6,165,62],speech:[5,178,62],image:[1,95],embedding:[128],music:[4,180],
 algorithms:[68],editor:[],captions:[],branding:[],search:[8],slides:[],mail:[],website:[],sheets:[],
 paraphrase:[],summary:[],story:[],copy:[],voice:[84],test:[],docs:[],review:[91],
 character:[0],medical:[],legal:[],agentBuilder:[],agentMemory:[],agentMetrics:[],inference:[208],
 tutoring:[],travel:[],avatars:[],transcript:[6],tts:[5],logo:[],editing:[],presenter:[],portrait:[],
 ocr:[126],assistant:[0],workflow:[],design:[],animation3d:[80],prompt:[],textDetection:[],local:[120],
 browser:[],research:[76,8],testing:[],training:[135],support:[],writing:[],translator:[7],guitar:[4],toolsImage:[1],toolsVideo:[3]
}

const feeds={
 agents:['kaushikb11/awesome-llm-agents',{'Core Frameworks':'agent','Multi-Agent Orchestration':'agent','Low-Code & Visual Builders':'agentBuilder'}],
 frameworks:['awelist/awesome-ai-agents',{'Frameworks':'agent','Multi-Agent Orchestration':'agent'}],
 sdk:['Awesome-llms-labs/awesome-ai-agents',{'Agent Frameworks & SDKs':'agent','Multi-Agent Orchestration':'agent','Autonomous Coding Agents':'code','Agent Memory':'agentMemory','Agent Observability':'agentMetrics'}],
 runtimes:['ikaijua/Awesome-AITools',{'Agent Frameworks & Runtimes':'agent','Coding Agents':'code','Agent Memory & Context':'agentMemory','LLM Inference & Deployment':'inference','Translation':'translator','Text to Speech (TTS)':'tts','OCR':'ocr','Voice Cloning & Conversion':'voice'}],
 dev:['ai-for-developers/awesome-ai-coding-tools',{'Code Editors and Assistants':'code','Code Completion':'code','Coding Agents':'code','Code Models':'codingModel','Local LLM Tools':'local','UI Generators':'design'}],
 products:['tankvn/awesome-ai-tools',{'AI Chatbots':'chat','Image Generator':'toolsImage','Text To Image':'toolsImage','Video Generators':'toolsVideo','Text To Video':'toolsVideo','Transcriber':'transcript','Text To Speech':'tts','Code Assistant':'code','Image Editing':'editor','Logo Generator':'logo','Presentations':'slides','Spreadsheets':'sheets','Email Assistants':'mail','Website Builders':'website','Paraphrasing':'paraphrase','Summarizer':'summary','Storyteller':'story','Copywriting':'copy','Legal':'legal','Travel':'travel','Video Editing':'editing','SQL':'sql','3D':'animation3d','Prompt Generators':'prompt','Translator':'translator','Writing Generators':'writing','AI Detection':'textDetection'}],
 models:['BerriAI/litellm',{},'model_prices_and_context_window.json']
}
// Require evidence in the description for broad or noisy directory sections.
const evidence={chat:/chatbot|conversation|chat with|chat assistant|conversational|AI chat/i,toolsImage:/generate.*image|image generat|text.to.image|creat.*(?:image|artwork)/i,toolsVideo:/video generat|generat.*video|creat.*video|text.to.video/i,code:/coding|code generation|code completion|coding agent|programming|generate code|code assistant|code editor|software engineer/i,editor:/edit|retouch|enhance|remov.*background/i,sql:/generat.*sql|queries|query|text.to.sql/i,agent:/framework|orchestrat|sdk|library|build.*agent|agent.*develop|agent.*toolkit/i,legal:/law|legal|contract/i,tts:/text.to.speech|generat.*voice|synthesi/i,transcript:/transcri|speech.to.text/i,textDetection:/ai.generated text|detect.*(?:text|writing|content)|authorship/i}
function directoryRows(feed,src){
 const tags=feeds[feed][1],rows=[]
 let tag=null
 for(const line of src.split(/\r?\n/)){
  if(/^#{1,5} /.test(line)){
   const heading=line.replace(/^#+ /,'').trim()
   tag=Object.hasOwn(tags,heading)?tags[heading]:null
   continue
  }
  if(!tag||line.length>3000)continue
  const item=line.match(/^(?:[-*]|\|)\s*\**\[([^\]]{2,70})\]\(https?:\/\//)||line.match(/^\|\s*([^|\[\]]{2,54})\s*\|/)
  if(!item||evidence[tag]&&!evidence[tag].test(line))continue
  const name=item[1].replace(/\*+/g,'').split(' (')[0].trim()
  if(!/^[\p{L}\p{N}][\p{L}\p{N} _.+#&'/-]{1,46}$/u.test(name)||/^(name|project|tool|model|platform|library|product|app|framework|title|tools|repo|link|home|AI|agents?|examples?|documentation)$/i.test(name))continue
  rows.push([name,[tag]])
 }
 return rows
}
function modelRows(src){
 const rows=[]
 for(const [raw,m] of Object.entries(JSON.parse(src))){
  if(!m?.mode)continue
  let name=raw.split('/').at(-1).replace(/^(us\.|eu\.|global\.)?(amazon|anthropic|mistral|meta|openai|deepseek|google)\./i,'').replace(/:0$/,'')
  if(!/^[a-z0-9][\w.-]{2,54}$/i.test(name)||/^(?:\d+$|default|latest|chat|search|auto|model|inference|generate|image|video|tts|audio|speech|fast|pro|text-to-|image-to-|edit|standard|turbo|preview|free|base|embedding|realtime|flash|dev|api|v\d)/i.test(name))continue
  const k=clean(name),tags=[]
  if(/^gpt\d/.test(k))tags.push('gpt')
  if(/^(?:gpt|o[134](?:mini|pro|$)|whisper|dalle|sora|textembedding|chatgpt)/.test(k))tags.push('openai')
  if(/^mai(code|voice|image|thinking|ds|cyber|transcri)|^phi\d/.test(k))tags.push('microsoft')
  if(/^claude/.test(k))tags.push('anthropic')
  if(/^gemini/.test(k))tags.push('gemini')
  if(/^llama/.test(k))tags.push('llama')
  if(/^grok/.test(k))tags.push('grok')
  if(/^(qwen|qwq|wan\d)/.test(k))tags.push('alibaba')
  if(/^deepseek/.test(k))tags.push('deepseek')
  if(/^(?:mistral|mixtral|ministral|devstral|magistral|codestral|voxtral|pixtral)/.test(k))tags.push('mistral')
  if(/^nova(?:pro|lite|micro|sonic|premier|canvas|reel|\d)|^titan/.test(k))tags.push('amazon')
  if(/^(?:maicode|grokcode|codegemma|codellama|codestral|deepseekcoder|starcoder|codex)|^qwen.*coder|^gpt.*codex/.test(k))tags.push('codingModel')
  const type={video_generation:'video',image_generation:'image',audio_transcription:'transcribe',audio_speech:'speech',embedding:'embedding'}[m.mode]
  if(type&&typeof type==='string'&&/^(?:sora|veo|kling|wan|seedance|imagen|imagegen|gpt|mai|flux|dall|stable|nova|qwen|grok|textembedding|embed|whisper|parakeet|eleven|titan|bge|mistral|cohere|gemini|voyage|snowflake|jina|hunyuan|hailuo|recraft|ideogram|seedream|lyria|minimax|runway|chirp|aura|tts\d)/.test(k))tags.push(type)
  if(['chat','responses','completion'].includes(m.mode)&&tags.length){
   tags.push('llm')
   if(m.supports_vision)tags.push('vision')
   if(m.supports_video_input)tags.push('videoInput')
   if(m.supports_audio_input)tags.push('audio')
   if(m.supports_function_calling)tags.push('functionCalling')
   if(m.supports_reasoning)tags.push('reason')
  }
  if(!tags.length)continue
  name=name.replace(/[-_](?:latest|20\d\d[-_]?\d\d[-_]?\d\d)$/i,'').replace(/[-_]+$/,'')
  name=name.replace(/(?:[-_](?:spot|us|eu|global|fast-tier|flex|standard-tier|priority|us-east-\d|us-west-\d|20\d{6}-v1|\d{4}|healthcare|provisioned|regional|batch|instant|cyber-permissive|thinking-high|non-thinking))+$/i,'')
  if(!name||name.length<3||/^(?:gpt|claude|llama|grok|gemini|mai|qwen|deepseek|mistral|nova)$/i.test(name))continue
  rows.push([name,tags])
 }
 return rows
}
function parseCatalog(feed,src){return feed==='models'?modelRows(src):Object.hasOwn(indexes,feed)?indexRows(feed,src):directoryRows(feed,src).concat(['products','dev'].includes(feed)?descriptionRows(src):[])}
function mergeCatalog(rows){
 const merged=new Map()
 for(const [n,ts] of rows){
  const key=clean(n)
  if(!merged.has(key))merged.set(key,[n,new Set()])
  const tags=merged.get(key)[1]
  ts.forEach(t=>tags.add(t))
 }
 return [...merged.values()].map(([n,t])=>[n,[...t]])
}



const indexes={
 guide:'huggingface/evaluation-guidebook',
 impact:'serenakeyitan/awesome-ai-agent-benchmarks',
 frontier:'gray311/awesome-agentic-benchmarks',
 science:'subinium/Awesome-Scientific-LLM-Benchmarks',
 rdi:'RDI-Foundation/awesome-agent-benchmarks',
 evals:'onishimura/awesome-ai-agent-evals',
 tasks:'yichao-liang/awesome-agent-benchmarks',
 overview:'BenchGecko/awesome-llm-benchmarks',
 tracing:'aglio-lab/ai-evaluation-tools'
}
for(const [key,repo] of Object.entries(indexes))feeds[key]=[repo,{}]
feeds.guide[2]='contents/automated-benchmarks/some-evaluation-datasets.md'
feeds.sdk[1]['Evals & Benchmarks']='agentEval'
Object.assign(catalogTags,{agentEval:[218],llmEval:[44],mathEval:[97,44],codeEval:[137,44],board:[204],
 avatar:[],headshot:[],upscale:[],interview:[6],sound:[],denoise:[],separate:[],
 starter:[],agentTools:[],talk:[],human:[11],summaryPaper:[76,8]})
function indexRows(feed,src){
 const rows=[]
 let section='',area=''
 for(const line of src.split(/\r?\n/)){
  if(line.length>8000)continue
  if(line.startsWith('## ')){section=line.slice(3).trim();area='';continue}
  if(line.startsWith('### '))area=line.slice(4).trim()
  let name,tag='agentEval'
  const linked=line.match(/^(?:-|\|)\s*\[([^\]]+)\]\(https?:\/\//)?.[1]
  const bold=line.match(/^(?:-|\|)\s*\*\*([^*]+)\*\*/)?.[1]
  switch(feed){
   case 'guide':
    if(section==='Math specific datasets'&&line.startsWith('| ')&&line.includes('http')){
     name=line.split('|')[1].trim().split(' or ')[0].trim()
     tag='mathEval'
    }
    break
   case 'impact':name=line.match(/^### (.+?) \x60T\d\x60/)?.[1];break
   case 'frontier':if(section==='Papers'&&area)name=bold;break
   case 'rdi':if(section!=='Table of Contents'&&line.includes('20'))name=bold;break
   case 'tasks':if(['Games','Robotics','Computer Use'].includes(section))name=line.match(/^\| <img[^|]*\|\s*\[([^\]]+)\]/)?.[1];break
   case 'evals':
    if(section==='Agent benchmarks')name=linked
    if(section==='Leaderboards'){name=linked;tag='board'}
    if(section==='Tracing & observability'){name=linked;tag='agentTools'}
    break
   case 'overview':
    if(section==='Leaderboards'){name=bold;tag='board'}
    else if(/^(Language Understanding|Math &|Code Generation|Agent & Tool Use|Safety & Alignment|Multilingual|Multimodal|Long Context|Frontier &)/.test(section)){
     name=bold;tag=section==='Agent & Tool Use'?'agentEval':'llmEval'
    }
    break
   case 'science':
    if(!area||section==='Contributing')continue
    name=bold
    tag=area.includes('Agentic Science')?'agentEval':'llmEval'
    break
   case 'tracing':
    if(section==='LLM Observability and Tracing'&&line.startsWith('|')){name=linked;tag='agentTools'}
    break
  }
  if(!name||/rankings|index of|repository|survey of/i.test(name)||/[\[\]{}<>|~]/.test(name))continue
  const tags=[tag]
  if(/Coding|Software Engineering|Code Generation/i.test(section+' '+area))tags.push('codeEval')
  if(/Mathematics|Math &/.test(area+' '+section))tags.push('mathEval')
  if(tag==='llmEval'&&/\b(?:autonomous agents?|ai agents?|agentic|llm agents?)\b/i.test(line))tags.push('agentEval')
  name=name.replace(/\s+\(.+?\)$/,'').replace(/τ[²2]/g,'tau2').replace(/τ/g,'tau').replace(/²/g,'2').trim()
  for(const n of name.split(' / '))if(n.length>=2&&n.length<=60&&clean(n))rows.push([n,tags])
 }
 return rows
}
// Capability evidence in product descriptions can support multiple distinct prompts.
const productSignals={
 avatar:/talking (?:head|avatar|photo)|video avatar|avatar video|speaking avatar|digital presenter|avatars? (?:that |to )?(?:talk|speak)|lip.sync.*avatar/i,
 headshot:/headshot|professional (?:ai )?portraits?|business portraits?/i,
 upscale:/upscal(?:e|ing|er)|super.resolution/i,
 captions:/auto.{0,15}(?:subtitle|caption)|(?:video|generate|burn|create).{0,20}(?:captions|subtitles)|(?:captioning|subtitling).{0,15}video/i,
 interview:/interview.{0,45}transcri|transcri.{0,45}interview|record.{0,20}transcri.{0,25}(?:conversation|interview|audio)/i,
 separate:/stem separat|isolat.{0,12}vocal|vocal (?:remov|separat|isolat)|separat.{0,15}(?:music|vocal|stem)/i,
 denoise:/background noise|audio (?:denois|noise)|noise (?:cancellation|reduction|removal).*(?:audio|speech|calls|meetings)/i,
 sound:/generat.{0,30}sound effects|sound effect.{0,18}generat|text.to.sound effects/i,
 review:/code review|review.{0,18}(?:pull requests|code changes)|pull request review/i,
 test:/(?:generate|write|automat|creat).{0,25}(?:unit tests|test suites|integration tests|test cases)|test generation|unit testing/i,
 terminal:/(?:command.line|\bCLI\b|terminal).{0,70}(?:coding|code assistant|coding agent)|(?:coding|code assistant|code agent).{0,70}(?:command.line|\bCLI\b|terminal)/i,
 docs:/code documentation|document.{0,10}(?:codebase|source code|repositories)|(?:api|developer|software) documentation/i,
 browser:/browser automation|browser.use agent|(?:operate|control|automate|navigate).{0,16}(?:browser|web pages|websites)|web agent/i,
 agent:/agent framework|framework.{0,40}(?:ai agents?|multi.agent|agentic)|(?:build|create|orchestrate).{0,30}agents?.{0,25}(?:sdk|library|framework)/i,
 starter:/(?:no.code|low.code|without cod).{0,58}agents?|agents?.{0,58}(?:no.code|without cod)/i,
 summaryPaper:/(?:search|discov|find|explore).{0,30}(?:academic|scientific|research|papers|literature)|literature search/i,
 tutoring:/\b(?:tutor|tutoring|study assistant|homework help|learning companion)\b/i,
 legal:/legal (?:assistant|research|document)|assistant for lawyers/i,
 workflow:/automat.{0,15}workflows?.{0,40}(?:apps|integrat)|connect.{0,10}apps.{0,25}(?:workflow|automat)/i,
 animate:/image.to.video|(?:animat|bring).{0,18}(?:pictures|photos|still images)/i,
 textDetection:/detect.{0,20}ai.generated (?:text|content|writing)|ai (?:writing|text|content) detect/i,
 design:/generate.{0,18}(?:app interfaces|user interfaces|ui designs)|text.to.ui/i
}
function descriptionRows(src){
 const out=[]
 for(const line of src.split(/\r?\n/)){
  if(line.length>1300)continue
  const entry=line.match(/^[-*] +\**\[([^\]]{2,48})\]\(https?:\/\/[^)]+\)\**\s*[-–—:]+\s*(.*)$/)
  if(!entry)continue
  const name=entry[1].split(' (')[0].trim()
  if(!/^[\p{L}\p{N}][\p{L}\p{N} _.+#&'/-]{1,46}$/u.test(name)||/^(awesome|top \d|list of|tools for)/i.test(name))continue
  const tags=Object.keys(productSignals).filter(k=>productSignals[k].test(entry[2]))
  if(tags.length)out.push([name,tags])
 }
 return out
}
const triviaIds=new Set([13, 56, 57, 58, 59, 60, 61, 85, 89, 94, 96, 98, 100, 101, 103, 105, 106, 107, 108, 109, 124, 125, 140, 141, 142, 143, 144, 145, 146, 147, 148, 149, 150, 151, 152, 153, 154, 155, 157, 158, 159, 160, 203, 205, 206, 213, 214, 215, 217, 220, 221, 223])

function catalogAdd(row){
 const [name,tags,aliases=[],tier=4,fact]=row
 if(typeof name!=='string'||name.length>66||!clean(name)||/[<>|~{}\n]/.test(name)||!Array.isArray(tags))return
 if(fact)describe(name,fact)
 const ids=new Set(tags.flatMap(tag=>Object.hasOwn(catalogTags,tag)?catalogTags[tag]:[]))
 if(ids.has(14)&&/\d/.test(name))ids.add(64)
 if(ids.has(0)&&/^[cgmp]/i.test(name))ids.add(110)
 if(ids.has(95)&&/\d/.test(name))ids.add(112)
 for(const id of ids){
  const q=bank[id]
  if(!q||blocked[id].has(cleanKey(name)))continue
  const k=clean(name)
  let v=q.dict.get(k)
  if(!v){
   const prefix=k.replace(/^(?:google|microsoft|openai|anthropic|meta|vercel|ibm|amazon|nvidia|github|alibaba|adobe|xai)/,'')
   v=prefix!==k&&prefix.length>=3?q.dict.get(prefix):null
   if(!v&&/^claude/.test(k)){
    const reordered=k.replace(/^claude(opus|sonnet|haiku|mythos|fable)([0-9]+)$/,'claude$2$1').replace(/^claude([0-9]+)(opus|sonnet|haiku|mythos|fable)$/,'claude$2$1')
    v=q.dict.get(reordered)
   }
   if(!v){v=[name,tier];q.tiers[tier].push(name)}
   q.dict.set(k,v)
  }
  for(const raw of aliases){
   const a=clean(raw)
   if(a.length>1&&(id!==110||/^[cgmp]/i.test(a))&&!q.dict.has(a)&&(![64,112].includes(id)||/\d/.test(a)))q.dict.set(a,v)
  }
 }
}

function extendAliases(q){
 if(triviaIds.has(q.id))return
 const candidates=new Map()
 function offer(k,v){
  if(k.length<2||q.dict.has(k))return
  if(candidates.has(k)&&candidates.get(k)?.[0]!==v[0])candidates.set(k,null)
  else candidates.set(k,v)
 }
 for(const [k,v] of q.dict){
  if(q.id===110||q.id===116||q.id===114||q.id===115||q.id===119)continue
  if(q.sub===0||q.sub===1||[121,122,130].includes(q.id)){
   const short=k.replace(/^(google|microsoft|openai|anthropic|meta|vercel|ibm|amazon|github|databricks|nvidia|adobe)/,'')
   if(short.length>=3&&short!==k&&!/^(?:code|ai|model|app|agent|sdk|chat|cloud|studio|voice|assistant|pro|video|image|search|api|research|data|team|tools|vision)$/.test(short))offer(short,v)
   const cl=k.match(/^claude(opus|sonnet|haiku|fable|mythos)(\d+)$/)||k.match(/^claude(\d+)(opus|sonnet|haiku|fable|mythos)$/)
   if(cl){
    offer('claude'+cl[2]+cl[1],v)
    offer(cl[1]+cl[2],v);offer(cl[2]+cl[1],v)
   }
  }
  if(q.sub===2){
   const base=k.replace(/(regression|regressor|classifier|optimizer|normalization|initialization|regularization|imputation|encoding|algorithm|activationfunction|function|crossvalidation|learning|loss|distance|similarity|coefficient|score)$/,'')
   if(base!==k&&base.length>=3&&!/^(?:linear|random|training|test|validation|mean|weighted|binary|standard|natural|least|gradient|cross|time|multi|the|deep|machine|one|multihead)$/.test(base))offer(base,v)
  }
 }
 for(const [k,v] of candidates)if(v)q.dict.set(k,v)
}

async function read(feed){
 const [repo,revision,file]=sources[feed]
 if(offline)return fs.readFileSync(path.join(offline,feed),'utf8')
 const res=await fetch('https://raw.githubusercontent.com/'+repo+'/'+revision+'/'+file,{signal:AbortSignal.timeout(60000)})
 if(!res.ok)throw Error(feed+': HTTP '+res.status)
 return res.text()
}

async function main(){
 for(const feed of Object.keys(sources))if(!feeds[feed])throw Error('sources.json lists unknown feed '+feed)
 for(const feed of Object.keys(feeds))if(!sources[feed])throw Error('feed '+feed+' has no pinned revision in sources.json')
 const counts={}
 for(const feed of Object.keys(feeds)){
  const rows=mergeCatalog(parseCatalog(feed,await read(feed)))
  counts[feed]=rows.length
  const names=bank.map(q=>new Set(q.tiers.flat()))
  for(const row of rows)catalogAdd(row)
  bank.forEach((q,i)=>{for(const n of q.tiers.flat())if(!names[i].has(n)&&!origin.has(i+'\t'+n))origin.set(i+'\t'+n,feed)})
 }
 bank.forEach(extendAliases)
 let added=0,aliases=0
 const report=[]
 for(const [i,q] of bank.entries()){
  const p=prompts[i],answers=new Map(p.answers.map(a=>[a.name,a]))
  for(const name of q.tiers.flat())if(!before[i].names.has(name)){
   answers.set(name,{name,points:POINTS[q.tiers.findIndex(g=>g.includes(name))],source:origin.get(i+'\t'+name)||'import'})
   report.push(p.id+' + '+name);added++
  }
  for(const [k,[name]] of q.dict){
   if(before[i].keys.has(k)||k===cleanKey(name))continue
   const a=answers.get(name)
   a.aliases=[...new Set([...(a.aliases||[]),spelled.get(k)||k])]
   aliases++
  }
  if(!dryRun)writePrompt(Object.assign(p,{answers:[...answers.values()]}))
 }
 console.log('Rows per feed',counts)
 console.log(added+' new answers, '+aliases+' new aliases'+(dryRun?' (dry run, nothing written)':''))
 if(report.length)console.log(report.slice(0,200).join('\n')+(report.length>200?'\n…':''))
}
const origin=new Map()
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1})
module.exports={parseCatalog,catalogTags,triviaIds,feeds,indexes}
