const assert=require('node:assert/strict'),fs=require('node:fs');
global.window=global;
for(const file of ['vendor/names','vendor/lenormand','cards','spreads','lenormand','core','questions','read','lens','long','vendor/elements','relations','vendor/reading-index','support','context','season','story'])require('../web/'+file+'.js');
const results={};
for(const key of ['t','l']){
 const n=key==='t'?78:36,deck=W.cards[key];
 assert.equal(deck.length,n);
 assert.equal(new Set(deck.map(c=>c.id)).size,n);
 assert.equal(new Set(W.all[key].map(s=>s.id)).size,W.all[key].length);
 for(const c of deck){
  assert(c.name&&c.en&&c.up);
  assert.ok(fs.statSync('web/'+W.face(c.id)).size>20000);
  if(key==='t')assert(c.down);
 }
 for(const s of W.all[key]){
   const g=W.geometry(s.slots);assert(g.w>=1&&g.h>0);
   for(const p of g.points)assert(p.x>0&&p.x<100&&p.y>0&&p.y<100);
   for(let j=0;j<3;j++){
    let r=W.fresh(key,'d',s,{allow:j!==0,q:'测试当前一件事'});
    const order=W.shuffle(s.slots.map((_,i)=>i));
    for(const i of order)W.draw(r,i);
    assert.equal(new Set(r.values.map(x=>W.card(x).id)).size,s.slots.length);
    if(key==='l'||j===0)assert.ok(!r.values.some(W.rev));
    r.ready=true;r.time=Date.now();W.validateReading(r);
    let z=W.interpret(r);
    assert.equal(z.detail.length,s.slots.length);
    const brief=z.basic.rows, values=r.sign?[r.sign,...r.values]:r.values;
    assert.equal(brief.length,values.length);
    values.forEach((v,i)=>{
      const item=brief[i];
      assert.equal(item.name,W.card(v).name);
      assert.equal(item.orientation,W.orient(v));
      assert.equal(item.text,W.topic(v));
      assert.equal(item.label,r.sign&&i===0?'指示牌':s.slots[i-Number(Boolean(r.sign))].label);
      assert(!/解法有别|另有|另一说|异解|另一解/.test(item.text));
    });
    if(s.id==='horse')assert.deepEqual(z.near.map(e=>[e.from,e.to]),[[5,3],[3,1],[1,2],[2,4],[4,6],[6,0]]);
    if(s.id==='t-生命之树')assert.deepEqual(z.near.slice(0,6).map(e=>[e.from,e.to]),[[0,1],[1,3],[3,5],[0,2],[2,4],[4,5]]);
    if(s.id==='t-七脉轮')assert(s.slots[0].y>s.slots[6].y);
    assert(!JSON.stringify(z).includes('undefined'),s.name);
    if(s.id==='waite42')assert.equal(r.pool.length,35);
   }
 }
 results[key]={cards:n,spreads:W.all[key].length};
}
assert.throws(()=>W.parseCards('太阳 太阳逆位','t'));
assert.throws(()=>W.parseCards('信逆位','l'));
assert.deepEqual(W.parseCards('愚人正位， 太阳逆位、星币一','t'),['m00','m19-','p01']);
assert.deepEqual(W.parseCards('骑士，信，云','l'),['l01','l27','l06']);
const r=W.fresh('t','m');
assert.equal(r.pool.length,0);
r.values=W.parseCards('星星 太阳 月亮','t');
const a=W.interpret(r);
r.values.reverse();
assert.notDeepEqual(a.summary,W.interpret(r).summary);
r.values.reverse();r.spread=W.all.t.find(s=>s.id==='three-card-sao');
assert.notDeepEqual(a.summary,W.interpret(r).summary);
r.values[1]='m19-';assert.match(W.interpret(r).summary.join(''),/程度较轻/);
r.values=['w01','s01','p01'];assert.match(W.interpret(r).extra.join(''),/小成就/);
assert.match(W.meaning('m10-'),/增长/);
assert.match(W.meaning('c02-'),/激情/);
assert.equal(W.imported({name:'custom',positions:[{label:'过去'},{label:'现在'}]},'t')[0].slots.length,2);
assert.equal(W.imported({test:{cards_num:3,represent:[['过去','现在','未来']]}},'t')[0].slots.length,3);
assert.throws(()=>W.validSpread({name:'test',slots:Array(79).fill('X')},'t'));
assert.throws(()=>W.validSpread({name:'test',slots:[{x:1e9,label:'xx'}]},'l'));
assert.throws(()=>W.repoName('bad/../.git'));
assert.equal(W.repoName('https://github.com/org/repo.git'),'org/repo');
(async()=>{
 const fake=(release,v)=>async url=>({ok:true,json:async()=>url.endsWith('latest')?{tag_name:release}:{version:v}});
 const get=(rel,v)=>W.updates('name/project','1.9.0',fake(rel,v));
 assert.equal((await get('v1.10.0','1.9.1')).source,'正式发布');
 assert.equal((await get('v1.2.3','2.0.0')).source,'默认分支');
 assert.ok(!(await get('v1.9.0','1.8.0')).newer);
 assert.equal((await get('v1.10.0','1.10.0')).source,'正式发布');
 await assert.rejects(()=>get('invalid','v1.0.1-beta'));
 console.log('PASS',JSON.stringify(results),'all spreads × 3, import, interpretation, version comparison');
})();
