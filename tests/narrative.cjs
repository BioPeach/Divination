const assert=require('node:assert/strict');
global.window=global;
for(const file of ['vendor/names','vendor/lenormand','cards','spreads','lenormand','core','questions','read','lens','long','vendor/elements','relations','vendor/reading-index','support','context','season','story'])require('../web/'+file+'.js');

const read=(id,values,q='',mode='m')=>{
 const deck=id.startsWith('l-')?'l':'t',r=W.fresh(deck,mode,W.all[deck].find(x=>x.id===id),{q});
 r.values=values;return W.interpret(r);
};
const essay=out=>out.paragraphs.join('\n\n');
for(const c of DECK){
 for(const suffix of ['','-']){
   const v=c.id+suffix,x=read('single-card',[v],'','a'),p=essay(x);
   assert(p.includes(c.name)&&p.includes(W.orient(v))&&p.includes(W.element(v)),v);
   assert.equal(x.near.length+x.across.length,0);
   assert(!/前一张|后一张|这两张|邻牌|两端|中心牌|横向看/.test(p),v+p);
   assert(p.length>100,v);
 }
}
for(const c of LEN){
 const x=read('l-1',[c.id],'','a');
 assert(essay(x).includes(c.name));assert(!/逆位|火元素|元素的流动|风势|邻牌|下一张牌/.test(essay(x)),c.id);
}
const v=['c05','c02','w03'];
const x=read('three-card-ppf',v,'会和好吗');
assert(essay(x).includes('两只杯子')&&essay(x).includes('水转向火'));
assert.equal(x.near.length,2);assert.deepEqual(x.across.map(a=>[a.from,a.via,a.to]),[[0,1,2]]);
assert.notEqual(essay(x),essay(read('three-card-ppf',v,'跳槽')));
assert.notEqual(essay(x),essay(read('three-card-sao',v,'会和好吗')));
assert.notEqual(x.across[0].text,read('three-card-ppf',['c05','s03','w03']).across[0].text);
assert.notEqual(x.detail[1],read('three-card-ppf',['c05','c02-','w03']).detail[1]);
assert.notEqual(essay(x),essay(read('three-card-ppf',[...v].reverse())));
const five=read('five-card-week',['c05','c02','w03','s01','p05-']);
assert.equal(five.near.length,4);assert.equal(five.across.length,3);
for(const [id,list] of [['choice',['m01','m02','m03','m04','m05']],['l-choice',['l01','l02','l03','l04','l05']]]){
 const y=read(id,list);
 assert.deepEqual(y.near.map(a=>[a.from,a.to]),[[0,1],[1,3],[0,2],[2,4]]);
 assert.deepEqual(y.across.map(a=>[a.from,a.to]),[[0,3],[0,4]]);
}
const alt=read('l-3',['l24','l25','l27']);
assert.match(essay(alt),/承诺/);assert.equal(alt.near.length,2);assert.equal(alt.across.length,1);
assert(!essay(alt).includes('逆位'));
const square=read('l-9',LEN.slice(0,9).map(c=>c.id));assert(essay(square).includes('对角线'));assert(!square.near.some(e=>e.from===2&&e.to===3));
const pick=W.validSpread({name:'测试',slots:[{label:'过去'},{label:'愿望',desc:'我需要改掉的习惯'},{label:'结果'}]},'t');
const custom={...W.fresh('t','m',pick),values:v};assert(essay(W.interpret(custom)).includes('我需要改掉的习惯'));
for(const d of ['t','l'])for(const s of W.all[d]){
 const r=W.fresh(d,'d',s,{q:'测试当前一件事'});s.slots.forEach((p,i)=>W.draw(r,i));
 const out=W.interpret(r),prose=essay(out);
 assert.deepEqual(out,W.interpret(r));
 for(const pos of r.values)assert(prose.includes(W.card(pos).name),s.id+' '+pos);
 assert(out.paragraphs.every(t=>t.trim()===t&&t.length>0&&/[。？！]$/.test(t)),s.name);
 assert(!/^(?:\d+[.)、]|[-*•]|第\d+点|###)|逐位解读|联系牌位　|正位展开|\bundefined\b|NaN|，，|。。/m.test(prose),s.name);
}
console.log('PASS 156 tarot orientations, 36 Lenormand singles, branching and custom routes, all spreads as prose');
const asked=id=>W.all.t.find(s=>s.id===id);
for(const id of ['three-card-ppf','time-duo','waite-cross','choice']){
 const r=W.fresh('t','d',asked(id));assert.equal(W.policy(r.spread).mode,'required');
 assert.throws(()=>W.draw(r,0),/填写问题/);assert.ok(r.values.every(v=>v===null));r.q='一件事的变化';W.draw(r,0);
}
for(const id of ['daily-draw','t-四季牌阵','year','waite42']){
 const r=W.fresh('t','d',asked(id),{q:'旧问题'});assert.equal(r.q,'');assert.equal(W.policy(r.spread).mode,'open');W.draw(r,0);
}
assert.equal(W.policy(asked('single-card')).mode,'optional');
const original=W.parseCards('过去：正义逆位\n现在：宝剑王后正位\n未来：教皇正位\n当事人指示牌：星币王后逆位\n对方指示牌：圣杯五逆位','t');
assert.deepEqual(original,['m11-','s13','m05','p13-','c05-']);
assert.deepEqual(W.parseCards('正义 星星正位 太阳逆位','t'),['m11','m17','m19-']);
const story={...W.fresh('t','m',asked('time-duo'),{q:'我们的关系接下来会怎样？',background:'最近准备音乐会，我们见面少了。'}),values:original};
const body=essay(W.interpret(story));assert(body.includes('当事人')&&body.includes('对方')&&body.includes('星币王后')&&body.includes('主动')&&body.includes('天秤座')&&body.includes('金牛座'));
assert.equal(W.interpret(story).near.length,2);assert.equal(W.interpret(story).detail.length,5);assert(body.length>=1300);
assert.notEqual(body,essay(W.interpret({...story,background:'我们在冷战。'})));
assert.notEqual(body,essay(W.interpret({...story,values:original.slice(0,3).concat('c05-','p13-')})));
console.log('PASS specific/open modes, duo positions, relationship example',body.length,'characters');

assert.equal(Object.keys(W.readIndex).length,78);
assert.equal(Object.keys(W.readLinks).length,663);
assert.equal(W.parseCards('愚者 正义逆位','t')[0],'m00');
assert(!body.includes('带来的结盟带来的'));
assert(!/已经不爱|一定会|必然会|肯定会|吃醋/.test(body));
const proof=Object.entries(W.readLinks).find(([k,tag])=>tag==='明'&&k[0]!==k[3]);
assert(proof);
const two=read('t-双牌对照',[proof[0].slice(0,3),proof[0].slice(3)],'这份工作适合我吗？');
assert(essay(two).includes('来辨清'));
assert(!essay(read('t-双牌对照',[proof[0].slice(0,3)+'-',proof[0].slice(3)],'工作')).includes('来辨清'));
console.log('PASS licensed reading index, source direction, reversed card safeguards');
const candidates=Object.keys(W.readLinks).filter(k=>W.support.relation(k));
assert.equal(candidates.length,280);
assert.equal(W.support.relation('m01m09'),undefined);
assert.equal(W.support.relation('m02c01'),undefined);
assert(essay(read('t-双牌对照',['c01','m02'],'感情')).includes('借圣杯王牌来辨清女祭司'));
assert(!essay(read('t-双牌对照',['m02','c01'],'感情')).includes('来辨清'));
assert.notEqual(W.pair('l06','l33'),W.pair('l33','l06'));
assert.equal(W.repetitions({values:['s13','p13-']}).length,0);
assert(!W.repetitions({values:['w13','s13','p13']}).join().includes('女性带来的欺瞒'));
assert(!W.repetitions({values:['w11','c11','s11','p11']}).join().includes('疾病'));
console.log('PASS 280 aligned links, direction, exclusions and repetition safeguards');
