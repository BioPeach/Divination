'use strict';
const assert=require('node:assert/strict');
global.window=global;
for(const file of ['vendor/names','vendor/lenormand','cards','spreads','lenormand','core','methods','symbols'])require('../web/'+file+'.js');

for(const [method,n] of Object.entries({oracle:24,rune:24,kipper:36})){
 const m=METHODS[method],seen=new Set();
 for(const count of method==='kipper'?[1,3,5]:[1,3]){
  for(let i=0;i<n;i++){
   const input={manual:true,ids:Array.from({length:count},(_,j)=>(i+j)%n)};
   const r={method,input,uid:'case-'+i,time:Date.now(),q:'有什么值得注意的地方？'};
   const x=m.result({...input,question:r.q});
   assert.equal(x.facts.length,count);
   assert(x.paragraphs.length>=3);
   assert.equal(x.visual.match(/<svg /g).length,count);
   assert.doesNotMatch(JSON.stringify(x),/undefined|NaN|Infinity/);
   if(count===1)seen.add(x.facts[0]);
   const restored=W.validateReading(JSON.parse(JSON.stringify(r)),true);
   assert.deepEqual(restored.input,input);
   assert(restored.spread.name.includes(x.title));
  }
  const sample=m.read({elements:{count:{value:String(count)},source:{value:'random'}}});
  assert.equal(new Set(sample.ids).size,count);
  assert.equal(sample.manual,false);
  m.result(sample);
 }
 assert.equal(seen.size,n);
 for(const ids of [[n],[-1],[1,2],[1,1,2],[0.5],['0'],[]]){
  assert.throws(()=>m.result({manual:true,ids}));
 }
 console.log('PASS',method,n,'symbols, combinations, history, invalid inputs');
}
