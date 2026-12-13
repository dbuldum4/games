const fs=require('fs'),vm=require('vm'),assert=require('assert')
const html=fs.readFileSync(__dirname+'/index.html','utf8')
const parts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1])
assert.equal(parts.length,6)
for(const code of parts)new vm.Script(code)
for(const code of parts.slice(1,4))vm.runInThisContext(code)
global.escapeText=String
const activeIds=dailyPool.flat().concat(unlimitedPool.flat())
assert.equal(new Set(activeIds).size,112)
assert.equal(new Set(activeIds.map(i=>bank[i].title)).size,112)
assert.deepEqual(rounds('2026-12-12'),[68,93,7,106,95,84,107])
for(const pool of [unlimitedPool,dailyPool])pool.forEach((list,i)=>{
 assert.equal(list.length,14)
 for(const id of list)assert.equal(bank[id].sub,i)
})
const rosters={1:13,3:20,17:29,18:24,20:25,22:20,24:24,38:14,64:13}
let count=0
for(const id of activeIds){
 const q=bank[id],names=q.tiers.flat()
 assert.equal(q.tiers.length,6)
 assert(q.tiers.every(g=>g.length))
 assert.equal(q.tiers[5].length,1)
 if(rosters[id])assert.equal(new Set(names.map(clean)).size,rosters[id])
 else assert(new Set(names.map(clean)).size>=30,id+' '+q.title)
 for(const [tier,group] of q.tiers.entries())for(const name of group){
  count++
  const hit=match(q,name)
  assert.deepEqual(hit,[name,tier],id+' '+name)
  const fact=answerFact(q,{name,tier})
  if(tier!==5)assert(!fact.includes(q.fact))
 }
 assert.equal(answerFact(q,{name:'',tier:-1}),'')
}
let previous=[],cycle=new Set()
for(let n=0;n<1600;n++){
 const day=new Date(Date.UTC(2026,11,12+n)).toISOString().slice(0,10)
 const r=rounds(day)
 assert.deepEqual(r,rounds(day))
 assert.equal(new Set(r).size,7)
 assert(r.every(id=>dailyPool.flat().includes(id)&&!previous.includes(id)))
 previous=r
 r.forEach(id=>cycle.add(id))
 if(n%8===7){assert.equal(cycle.size,56);cycle.clear()}
}
for(let s=-1;s<4;s++){
 let last=[]
 for(let i=0;i<300;i++){
  const r=rounds(null,s,last)
  assert.equal(new Set(r).size,7)
  assert(r.every(id=>unlimitedPool.flat().includes(id)&&!last.includes(id)&&(s===-1||bank[id].sub===s)))
  last=r
 }
}
for(const [id,name] of [[3,'W'],[3,'gly'],[24,'π'],[7,'Bend'],[121,'Einstein'],[122,'Armstrong'],[124,'CO₂'],[125,'JWST'],[130,'Hinton'],[131,'ICML'],[132,'Llama'],[133,'.uk'],[134,'Arch'],[139,'747'],[150,'Quicksort']])assert(match(bank[id],name),name)
console.log(count,'answers, 1,600 daily and 1,500 Unlimited flights passed.')

