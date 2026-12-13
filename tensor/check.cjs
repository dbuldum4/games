const fs=require('fs'),vm=require('vm'),assert=require('assert')
const script=fs.readFileSync(__dirname+'/index.html','utf8')
const parts=[...script.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1])
assert.equal(parts.length,6)
for(const code of parts)new vm.Script(code)
for(const code of parts.slice(1,4))vm.runInThisContext(code)
let aliases=0
for(const q of bank)for(const [name,val] of q.dict){assert.deepEqual(match(q,name),val);aliases++}
for(const k of ['Bob','IBM Bob','Genie','Databricks Genie','Genie Code','Databricks Genie Code']){
 const val=match(bank[2],k)
 assert.equal(points[val[1]],85)
 console.log(k,val)
}
let last=new Map(),seen=new Set(),min=Infinity
for(let c=0;c<100;c++){
 const topics=new Set()
 for(let n=0;n<20;n++){
  const d=c*20+n,date=new Date(Date.UTC(2026,11,14+d)).toISOString().slice(0,10)
  const deck=rounds(date),key=deck.slice().sort().join(',')
  assert(!seen.has(key));seen.add(key)
  for(const id of deck){
   if(last.has(id))min=Math.min(min,d-last.get(id))
   last.set(id,d)
   topics.add(id)
  }
 }
 assert.equal(topics.size,140)
}
assert(min>=15)
assert.deepEqual(rounds('2026-12-12'),[1,17,14,54,2,42,28])
for(let sub=-1;sub<4;sub++){
 let prev=[]
 for(let i=0;i<300;i++){
  const deck=rounds(null,sub,prev)
  assert.equal(new Set(deck).size,7)
  assert(deck.every(id=>bank[id]&&!prev.slice(0,14).includes(id)));assert(deck.every(id=>id>=dailyCount&&(sub<0||bank[id].sub===sub)))
  prev=[...deck,...prev].slice(0,21)
 }
}
console.log({aliases,min,days:seen.size})

// Run with node tensor/check.cjs. Exercise the actual deployed scripts, offline.
const daily=new Set(tracks.flat())
assert.equal(daily.size,dailyCount)
assert.equal(dailyCount,140)
assert.equal(rotation.flat().length,84)
assert.equal(new Set(bank.map(q=>clean(q.title))).size,bank.length)
assert.equal(new Set(bank.map(q=>q.tiers.flat().map(clean).sort().join('|'))).size,bank.length)
assert.equal(bank.filter(q=>/start(?:s|ing) with/i.test(q.title)).length,2)
for(const q of bank){
 assert(!/camera angle|image class from|activity in the|food.101|kinetics.700|cifar.100|dataset catalog|a way to split data/i.test(q.title))
 assert(q.tiers.every(g=>g.length))
 assert.equal(q.tiers[5].length,1)
 assert(q.tiers.flat().every(name=>name.length<=70))
}
function same(ids,guesses){
 for(const id of ids){
  const canonical=match(bank[id],guesses[0])
  assert(canonical,guesses[0]+' missing from '+id)
  for(const guess of guesses)assert.deepEqual(match(bank[id],guess),canonical,guess+' in '+id)
 }
}
same([121],['eve','Eve.js','Vercel Eve'])
same([68],['least squares','least-squares regression','OLS','Ordinary Least Squares','ordinary least squares regression'])
same([68],['Ridge Regression','ridge'])
same([68],['SVR','support vector regression'])
same([2,25,130,14],['MAI-Code-2.1','Microsoft MAI Code 2.1','mai code 2.1!'])
same([2,14,16,24,62,90,134,161],['GPT-6.3 Astra','gpt 6.3 astra','GPT‑6.3-Astra','OpenAI GPT-6.3 Astra','Astra'])
same([117],['Claude 3.5 Sonnet','Sonnet 3.5','Claude Sonnet 3.5'])
same([121],['Google ADK','Google Agent Development Kit','ADK'])
same([2,111,156],['Bob','IBM Bob'])
same([2,102],['Genie','Databricks Genie','Genie Code'])
for(const [i,s] of [[121,'Siri'],[130,'MAI-Code-99.8'],[134,'GPT-6.99 Astra'],[68,'evaluation'],[117,'GPT-4'],[73,'eval'],[2,'unknown xyz 13']])assert(!match(bank[i],s),s)
for(const q of bank)for(const name of q.tiers.flat()){
 const fact=answerFact(q,{name})
 if(name!==q.tiers[5][0]&&!answerFacts.has(clean(name)))assert(!fact)
}
assert(answerFact(bank[2],{name:'IBM Bob'}).includes('Bob Shell'))
assert(!answerFact(bank[2],{name:'IBM Bob'}).includes('Aider'))
assert.equal(answerFact(bank[2],{name:'No such product'}),'')
console.log('Mode boundaries, question quality, aliases, model versions and answer-specific facts passed.')
// Daily model round. Test the offline bank before any background refresh.
const weights=bank[19]
assert.match(weights.title,/weights you can download/)
const weightCount=weights.tiers.flat().length
assert(weightCount>=600)
same([19],['Llama','Meta Llama 3.1','Llama 3.1 8B','meta-llama/Meta-Llama-3.1-8B-Instruct','Llama 4 Scout'])
same([19],['Qwen','Qwen2.5','Qwen/Qwen2.5-7B-Instruct','Qwen3.5-35B-A3B'])
same([19],['Kimi','Kimi K2','moonshotai/Kimi-K2-Instruct'])
same([19],['DeepSeek','DeepSeek V3.2','deepseek-ai/DeepSeek-R1'])
same([19],['Gemma','Google Gemma 3','google/gemma-3-4b-it'])
same([19],['GPT-OSS','OpenAI gpt-oss-120b'])
same([19],['Stable Diffusion','SDXL','Stable Diffusion XL','Stable Diffusion 3.5'])
same([19],['Whisper large v3','openai/whisper-large-v3'])
same([19],['OLMo 2','allenai/OLMo-2-1124-7B'])
assert.equal(match(weights,'OLMo 2')[1],5)
for(const guess of ['GLM 4.5','MiniMax M2.5','Mistral Small','Mixtral 8x7B','Qwen3 Coder','Phi 3.5 Mini','Grok 1','BGE-M3','ResNet50','YOLOv8','SAM 2','FLUX.1 schnell','Kokoro 82M','BERT base uncased'])assert(match(weights,guess),guess)
for(const guess of ['GPT-4o','ChatGPT','Claude','Gemini','Midjourney','FLUX.1 pro','Llama 99','Llama 3.1 999B','Gemma 39','Qwen 99.8','DeepSeek V99','GPT OSS 900B','net'])assert(!match(weights,guess),guess)
for(const line of checkpointSnapshot.trim().split('\n')){
 const [owner,...slugs]=line.split(' ')
 for(const slug of slugs)same([19],[slug,owner+'/'+slug])
}
assert.deepEqual(parseCatalog('llamafactory','DownloadSource.DEFAULT: "bad/<html>",'),[])
assert.deepEqual(parseCatalog('vllm','See `owner/Unlisted` in prose.'),[])
console.log('Downloadable models:',weightCount,'listed,',weights.dict.size,'normalized names')

// A new release should reach every applicable prompt, even without a new build.
const storage=new Map()
global.localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}
global.document={querySelector:()=>null}
const mockCalls=[]
global.fetch=async url=>{
 mockCalls.push(url)
 assert(url.startsWith('https://raw.githubusercontent.com/'))
 if(url.includes('LlamaFactory'))return {ok:true,text:async()=>' DownloadSource.DEFAULT: "lab/TestModel-1.2-7B-Instruct",'}
 if(url.includes('vllm'))return {ok:true,text:async()=>'| `SampleForCausalLM` | Sample | `lab/Sample-9B`, `lab/TestModel-1.2-7B`, `meta-llama/Llama-3.1-8B` |'}
 if(url.includes('litellm'))return {ok:true,text:async()=>JSON.stringify({'gpt-42-labtest':{mode:'chat',supports_video_input:true,supports_vision:true},'azure_ai/MAI-Code-99.8':{mode:'chat'}})}
 if(url.includes('awesome-llm-agents'))return {ok:true,text:async()=>'## Core Frameworks\n| [NewTestName](https://example.org) | a framework for agents |\n| [<bad>](https://example.org) | agent framework |'}
 throw Error('unavailable')
}
async function checkRefresh(){
 const prev=match(bank[2],'Bob')
 await updateCatalog()
 same([19],['TestModel 1.2','lab/TestModel-1.2-7B-Instruct','TestModel-1.2-7B'])
 same([19],['Sample','Sample 9B'])
 assert.equal(weights.tiers.flat().length,weightCount+2)
 assert.equal(match(weights,'Meta Llama 3.1')[1],0)
 assert(!match(weights,'gpt-42-labtest'))
 assert(!match(bank[14],'TestModel 1.2'))
 same([14,16,24,134,161],['gpt-42-labtest'])
 same([2,25,130],['MAI-Code-99.8'])
 same([121],['NewTestName'])
 assert(!match(bank[121],'bad'))
 assert(!match(bank[117],'gpt-42-labtest'))
 assert.deepEqual(match(bank[2],'Bob'),prev)
 const size=bank[121].tiers.flat().length
 await updateCatalog()
 for(const source of ['litellm','LlamaFactory','vllm'])assert.equal(mockCalls.filter(x=>x.includes(source)).length,1)
 assert.equal(weights.tiers.flat().length,weightCount+2)
 assert.equal(bank[121].tiers.flat().length,size)
 console.log('Refresh, partial outages and cache passed.')
}
checkRefresh().catch(e=>{console.error(e);process.exitCode=1})

// Coverage is measured before optional online enrichment. Aliases never count.
assert.deepStrictEqual(coverageIssues(bank),[])
assert.equal(coverageIssues([{...bank[218],tiers:bank[218].tiers.map(g=>g.slice(0,3))}]).length,1)
assert.equal(coverageIssues([{...bank[2],tiers:[Array(50).fill('one name')]}]).length,1)
same([218],['TheoPhysEval','theo phys eval','Theo-Phys-Eval'])
assert.equal(points[match(bank[218],'TheoPhysEval')[1]],85)
for(const s of ['SWE-bench','OSWorld','WebArena','ToolBench','PaperBench','MLE-Bench','GAIA','AppWorld','τ²-bench','Tau-2 Bench','DeepResearch Bench','RE-Bench'])assert(match(bank[218],s),s)
assert(!match(bank[218],'ChatGPT'))
assert(!match(bank[218],'Epoch AI Benchmarking Hub'))
assert(!match(bank[97],'TheoPhysEval'))
assert(catalogProof.get('218-theophyseval').endsWith('2610.16733'))
assert(supported(bank[218],paperRecord('NewTestEval: Assessing autonomous agents at planning','', '10.48550/arXiv.2610.12345')))
assert(!supported(bank[218],paperRecord('NewTestEval: Evaluating image generation quality','', '10.48550/arXiv.2610.12345')))
assert(!queryAllowed(bank[218],'a@b.com'))
assert(!queryAllowed(bank[218],'sk-secret-value'))
assert(!queryAllowed(bank[210],'Someone else'))
for(const feed of Object.keys(indexes))assert.deepEqual(parseCatalog(feed,'# No items\n\n| A |'),[])
const fixture=parseCatalog('rdi','## Coding\n- **TestCodeAgentBench** *(Feb 2026)*')
assert(fixture.length===1&&fixture[0][1].includes('codeEval')&&fixture[0][1].includes('agentEval'))
assert.deepEqual(parseCatalog('rdi','## Coding\n- **<bad>** *(Feb 2026)*'),[])
console.log('Coverage audit passed for',bank.length,'prompts,',bank[218].tiers.flat().length,'agent benchmarks')

// Keep the game about AI trivia. Catalog imports must not silently repopulate
// a retired product category when its numeric slot is reused.
for(const q of bank)assert(!/improving prompts|generating software documentation|retrieval-augmented generation|AI tool (for|that) (generat.*logo|creat.*slide)|meeting assistant|writing advertising copy|drafting emails|^Name a function in /i.test(q.title), q.title)
for(const ids of Object.values(catalogTags))assert(ids.every(i=>!triviaIds.has(i)))
same([51],['NIPS','NeurIPS','Neural Information Processing Systems'])
same([51],['ICML','International Conference on Machine Learning'])
same([140],['ResNet','Deep Residual Learning for Image Recognition'])
same([142],['Llama','Meta Llama'])
same([154],['Hinton','Geoffrey Hinton'])
same([152],['Vaswani','Ashish Vaswani'])
for(const [i,guess] of [[141,'Colab'],[144,'Vancouver'],[145,'GLaDOS'],[154,'Barto'],[203,'Gym'],[206,'SVD'],[151,'GGUF']])assert(match(bank[i],guess),guess)
for(const k of ['docs','slides','prompt','mail','tutoring','agentMemory','logo','editing'])assert.deepEqual(catalogTags[k],[])
console.log('Trivia examples, conference names and catalog boundaries passed.')

same([159],['DeepSeek'])
same([144],['Mexico City','CDMX'])
same([154],['Tim Berners-Lee','Berners Lee'])
