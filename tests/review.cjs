const assert=require('node:assert/strict');
global.window=global;
for(const file of ['vendor/names','vendor/lenormand','cards','spreads','lenormand','core','questions','read','lens','long','vendor/elements','relations','vendor/reading-index','support','context','season','story'])require('../web/'+file+'.js');

const read=(id,values,q='',mode='m')=>{
 const deck=id.startsWith('l-')?'l':'t',r=W.fresh(deck,mode,W.all[deck].find(x=>x.id===id),{q});
 r.values=values;return W.interpret(r);
};
const essay=out=>out.paragraphs.join('\n\n');

const bad=/\b(?:undefined|NaN|null|Infinity)\b|\[object Object\]|[，。，、]{2}|。。|？？|的的|了了|([。！？])。/;
let total=0;
function checkArticle(result,ids){
 const text=essay(result);
 assert.equal(result.detail.length,ids.length);
 const invalid=text.match(bad);
 if(invalid)throw Error(ids.join(',')+' '+text.slice(Math.max(0,invalid.index-40),invalid.index+48));
 assert(!result.paragraphs.some(p=>/^(?:\d+[.)、]|[•*#-])/.test(p)));
 for(const v of ids)assert(text.includes(W.card(v).name),v+': '+text);
 assert(result.paragraphs.every(p=>p.length>0));
 total++;return text;
}
for(const a of DECK)for(const b of DECK){
 if(a===b)continue;
 for(const left of ['', '-'])for(const right of ['', '-']){
   const ids=[a.id+left,b.id+right];
   const r=read('t-双牌对照',ids,'项目怎么推进？');
   const prose=checkArticle(r,ids);
   assert.equal(r.near.length,1);assert.equal(r.across.length,0);
   if(left||right)assert(!prose.includes('来辨清'));
 }
}
console.log('PASS',total,'ordered tarot pairs with both orientations');
for(const a of LEN)for(const b of LEN){
 if(a===b)continue;
 const ids=[a.id,b.id,LEN.find(x=>x!==a&&x!==b).id];
 const prose=checkArticle(read('l-3',ids),ids);
 assert(!/逆位|火元素|风元素|土元素|水元素/.test(prose));
}
console.log('PASS 1260 ordered Lenormand pairs in lines of three');
const hand=['m11-','s13','m05','p13-','c05-'];
const question='两人相处会如何发展？';
for(let i=0;i<hand.length;i++){
 for(const c of DECK){
  if(hand.some((x,j)=>i!==j&&W.card(x).id===c.id))continue;
  const test=v=>{let a=hand.slice();a[i]=v;const r=read('time-duo',a,question);
    assert.deepEqual(r.near.map(x=>[x.from,x.to]),[[0,1],[1,2]]);
    assert.deepEqual(r.across.map(x=>[x.from,x.via,x.to]),[[0,1,2]]);
    const p=checkArticle(r,a);assert(p.includes(W.orient(v)+W.card(v).name));
    if(!a.some(v=>v.startsWith('s13')))assert(!p.includes('宝剑王后'));
    if(!a.includes('c05-'))assert(!p.includes('归来、消息和重新接上联系'));
    return p;};
  const up=test(c.id),down=test(c.id+'-');
  assert.notEqual(up.replace(/正位/g,''),down.replace(/逆位/g,''),c.id);
 }
}
console.log('PASS 740 substitutions in timeline + 2 significators');
for(const d of ['t','l'])for(const s of W.all[d]){
 const names=W.policy(s).choices.map((_,i)=>['甲公司','乙公司','丙公司'][i]);
 const r=W.fresh(d,'m',s,{q:'对方的工作如何？',choices:names});
 const deck=W.cards[d];
 // Pick distinct cards, preserving any suit constraints.
 for(let i=0;i<s.slots.length;i++)r.values[i]=deck.find(c=>!r.values.includes(c.id)&&(!W.allowed(r,i)||W.allowed(r,i)===c.id[0])).id;
 const txt=checkArticle(W.interpret(r),r.values);
 names.forEach(n=>assert(txt.includes(n),s.name+' '+n));
}
console.log('PASS 134 layouts, choices and suit constraints;',total,'articles inspected by rules');

const work=essay(read('time-duo',hand,'我和同事这次项目合作会如何发展？'));
assert(!/我挺想你的|恢复往日|以自己的方式在意|约时间|感情已经/.test(work));
assert(work.includes('交接')&&work.includes('项目'));
const season=essay(read('t-四季牌阵',['m03','c05-','w05','s14','p08']));
assert((season.match(/还有谁愿意迈出下一步/g)||[]).length<=1);
assert(season.includes('花色齐全是排法本身的安排'));
const limit=essay(read('time-duo',hand,'对方已经说了不想联系，即使工作忙我也想复合怎么办？'));
assert(!limit.includes('都腾得出来的晚上')&&limit.includes('不必发出去'));
const custom=W.validSpread({name:'时间流',slots:[{label:'过去',desc:'为何当初会形影不离'},{label:'现在'},{label:'未来'}]},'t');
const t=W.fresh('t','m',custom,{q:'我们相处会怎样'});t.values=hand.slice(0,3);
assert(essay(W.interpret(t)).includes('为何当初会形影不离'));
console.log('PASS career and relationship cross-checks, custom slot notes, seasonal synthesis');

// Each fixed set of four suits must respond to all 44 possible central themes.
const seasonal=W.all.t.find(s=>s.id==='t-四季牌阵');
assert.deepEqual(seasonal.slots.map(({x,y})=>[x,y]),[[0,0],[0,1],[-1,0],[1,0],[0,-1]]);
const oldSlots=seasonal.slots.map(s=>({...s,x:1,y:1}));
assert.deepEqual(W.validSpread({...seasonal,slots:oldSlots},'t').slots,seasonal.slots);
assert.throws(()=>W.orderSeason(['m05','w01','s10','s08','c02']),/各一张/);
let countSeason=0;
for(let suitSet=0;suitSet<28;suitSet++){
 const outer=['c','w','s','p'].map((s,i)=>s+String(1+(suitSet+3*i)%14).padStart(2,'0')+(suitSet>=14?'-':''));
 const links=outer.map(()=>new Set());
 for(const m of DECK.filter(c=>c.suit==='m'))for(const sign of ['','-']){
  const ids=[m.id+sign,...outer],out=read('t-四季牌阵',ids),text=checkArticle(out,ids);
  assert.deepEqual(W.orderSeason([ids[2],ids[4],ids[1],ids[3],ids[0]]),ids);
  assert.deepEqual(out.near.map(a=>[a.from,a.to]),[[0,1],[0,2],[0,3],[0,4]]);
  assert.deepEqual(out.across.map(a=>[a.from,a.via,a.to]),[[2,0,3],[1,0,4]]);
  assert(!/隔了一张|夹在中间|履行职责|有些话没有说全|偏执或隐瞒/.test(text));
  for(const [i,v] of ids.entries()){
   assert(out.detail[i].includes(W.orient(v)+W.card(v).name));
   assert(out.detail[i].includes(m.name));
   if(i)links[i-1].add(out.near[i-1].text.replaceAll(m.name,''));
  }
  if(ids.includes('s13-'))assert(/偏见/.test(text)&&/冷淡/.test(text)&&/尖锐/.test(text));
  countSeason++;
 }
 for(const variants of links)assert.equal(variants.size,44);
}
console.log('PASS',countSeason,'seasonal readings with 4 direct links and 2 cross-axis readings');

// Reading summaries must agree with the chosen sense, even when the catalogue lists alternatives.
for(const c of DECK)for(const dir of ['','-']){
 const v=c.id+dir,article=read('single-card',[v]),plain=essay(article);
 const word=article.basic.rows[0].text;
 assert(word&&plain.includes(word),v);
 assert(!/异解|另一解|两种很不一样的占义|解法有别|也有禁锢|另有摇摆|意义分歧很大/.test(plain),v);
}
const latest=read('t-四季牌阵',['m12','c07-','w10-','s13-','p05-']);
assert.match(latest.basic.rows[3].text,/偏见/);
assert.match(latest.detail[3],/尖锐/);
const oldHorse=W.fresh('t','m',W.all.t.find(s=>s.id==='horse'));
oldHorse.spread.slots=['过去','现在','隐藏影响','阻碍','外界态度','建议','结果'].map((label,i)=>({label,x:i,y:0}));
oldHorse.values=['c04','p05','s02','s01','m06','c09','m16'];
const earlier=W.interpret(oldHorse);
assert.equal(earlier.basic.basis,'');
assert.deepEqual(earlier.near.map(x=>x.from),[0,1,2,3,4,5]);
console.log('PASS one main meaning in brief and prose, preserved positions for previously saved readings');

const positions=(out)=>out.near.map(x=>[x.from+1,x.to+1]);
const fifteen=DECK.slice(0,15).map(c=>c.id);
const golden=read('t-黄金黎明十五张',fifteen,'要怎样安排下一轮展览？');
assert.deepEqual(positions(golden),[[2,1],[1,3],[4,8],[8,12],[13,9],[9,5],[14,10],[10,6],[7,11],[11,15]]);
assert(essay(golden).includes(DECK[7].name+'把重点放在'));
assert(essay(golden).includes('围绕'+DECK[8].name+'展开'));
const positions15=W.all.t.find(s=>s.id==='t-黄金黎明十五张').slots;
assert.deepEqual([0,1,2].map(y=>positions15.map((p,i)=>({...p,no:i+1})).filter(p=>p.y===y).sort((a,b)=>a.x-b.x).map(p=>p.no)),[[13,9,5,4,8,12],[2,1,3],[14,10,6,7,11,15]]);
const venus=read('venus',fifteen.slice(0,8),'我们该怎样安排相处的时间？');
assert.deepEqual(positions(venus),[[1,2],[3,4],[7,8],[5,6]]);
assert.deepEqual(venus.basic.rows.slice(4).map(v=>v.label),['关系阻碍','可能结果','我的回望','对方的回望']);
assert(essay(venus).includes(DECK[5].name+'指向的'));
for(const [id,labels,expected] of [
 ['venus','我的想法 对方的想法 我的影响 对方的影响 关系阻碍 共同期待 发展方向 关系走向',[[1,3],[2,4],[5,7],[7,6],[7,8]]],
 ['t-黄金黎明十五张','核心 个人 处境 发展一 发展二 发展三 另路一 另路二 另路三 心理一 心理二 心理三 外力一 外力二 外力三',[[2,1],[1,3],[5,4],[4,6],[8,7],[7,9],[11,10],[10,12],[14,13],[13,15]]]
]){
 const hand=W.fresh('t','m',W.all.t.find(s=>s.id===id),{q:'示例'});
 hand.spread.slots=labels.split(' ').map((label,i)=>({label,x:i,y:0}));
 hand.values=fifteen.slice(0,hand.spread.slots.length);
 const old=W.interpret(hand);assert.deepEqual(positions(old),expected);assert.equal(old.basic.basis,'');
}
for(const [id,count,phrase] of [['l-9',9,'四个角'],['l-square',16,'中心由四张牌'],['l-monthly',12,'每行开头']]){
 const out=read(id,LEN.slice(0,count).map(c=>c.id));
 assert(essay(out).includes(phrase));
}
console.log('PASS Venus, fifteen-card deal, saved layouts, Lenormand corners and four-week rows');
