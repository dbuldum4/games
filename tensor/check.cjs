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
// Catalog feeds are read at build time by tensor/import.cjs, never by the page.
assert(!/fetch\(|XMLHttpRequest|raw\.githubusercontent|api\.datacite|api\.github/.test(parts.join('\n')))
const importer=require('./import.cjs')
console.log('No network requests from the page.')

// Every open-ended prompt needs a deep enough list. Aliases never count.
// A compact, closed set is permitted only when all members are accounted for.
const closedRoster=new Map([[210,['Vaswani','Shazeer','Parmar','Uszkoreit','Jones','Gomez','Kaiser','Polosukhin']]])
function coverageIssues(questions){
 const issues=[]
 for(const q of questions){
  const names=q.tiers.flat(),count=new Set(names.map(clean)).size
  const roster=closedRoster.get(q.id)
  if(roster){
   const hits=new Set(roster.map(n=>q.dict.get(clean(n))?.[0]))
   if(count!==roster.length||hits.size!==count||hits.has(undefined))issues.push(q.title+' incomplete roster')
   continue
  }
  const floor=/benchmark/i.test(q.title)?(q.title.includes('AI agents')?200:60):30
  if(count<floor)issues.push(q.title+' '+count+' of '+floor+' required names')
 }
 return issues
}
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
for(const feed of Object.keys(importer.indexes))assert.deepEqual(importer.parseCatalog(feed,'# No items\n\n| A |'),[])
const fixture=importer.parseCatalog('rdi','## Coding\n- **TestCodeAgentBench** *(Feb 2026)*')
assert(fixture.length===1&&fixture[0][1].includes('codeEval')&&fixture[0][1].includes('agentEval'))
assert.deepEqual(importer.parseCatalog('rdi','## Coding\n- **<bad>** *(Feb 2026)*'),[])
const models=importer.parseCatalog('models',JSON.stringify({'gpt-42-labtest':{mode:'chat',supports_video_input:true,supports_vision:true},'azure_ai/MAI-Code-99.8':{mode:'chat'}}))
assert(models.some(([n,t])=>n==='gpt-42-labtest'&&t.includes('videoInput')))
assert(models.some(([n,t])=>n==='MAI-Code-99.8'&&t.includes('codingModel')))
const agents=importer.parseCatalog('agents','## Core Frameworks\n| [NewTestName](https://example.org) | a framework for agents |\n| [<bad>](https://example.org) | agent framework |')
assert.deepEqual(agents,[['NewTestName',['agent']]])
console.log('Coverage audit passed for',bank.length,'prompts,',bank[218].tiers.flat().length,'agent benchmarks')

// Keep the game about AI trivia. Catalog imports must not silently repopulate
// a retired product category when its numeric slot is reused.
for(const q of bank)assert(!/improving prompts|generating software documentation|retrieval-augmented generation|AI tool (for|that) (generat.*logo|creat.*slide)|meeting assistant|writing advertising copy|drafting emails|^Name a function in /i.test(q.title), q.title)
for(const ids of Object.values(importer.catalogTags))assert(ids.every(i=>!importer.triviaIds.has(i)))
same([51],['NIPS','NeurIPS','Neural Information Processing Systems'])
same([51],['ICML','International Conference on Machine Learning'])
same([140],['ResNet','Deep Residual Learning for Image Recognition'])
same([142],['Llama','Meta Llama'])
same([154],['Hinton','Geoffrey Hinton'])
same([152],['Vaswani','Ashish Vaswani'])
for(const [i,guess] of [[141,'Colab'],[144,'Vancouver'],[145,'GLaDOS'],[154,'Barto'],[203,'Gym'],[206,'SVD'],[151,'GGUF']])assert(match(bank[i],guess),guess)
for(const k of ['docs','slides','prompt','mail','tutoring','agentMemory','logo','editing'])assert.deepEqual(importer.catalogTags[k],[])
console.log('Trivia examples, conference names and catalog boundaries passed.')

same([159],['DeepSeek'])
same([144],['Mexico City','CDMX'])
same([154],['Tim Berners-Lee','Berners Lee'])
