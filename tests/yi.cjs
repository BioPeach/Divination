'use strict';
const assert = require('node:assert/strict');
const { webcrypto } = require('node:crypto');
global.window = { crypto: webcrypto };
require('../web/yiData.js');
require('../web/yi.js');
const { yi, lots } = window.METHODS;
const { rows, lots: poems } = window.YI_DATA;
const mock = fields => ({ elements: { namedItem: name => ({ value: fields[name] || '' }) } });
assert.equal(new Set(rows.map(row => row[1])).size,64);
assert.equal(new Set(poems.map(row => row[0])).size,60);
assert.equal(new Set(rows.flatMap(row => row.at(-1))).size,384);
assert.equal(new Set(poems.map(row => row[5][1])).size,60);
const title = mask => rows.find(row => row[1] === mask)[0] + '卦';
for (const [name, mask, judgment, ...rest] of rows) {
  assert.ok(judgment.length > 2 && name.length > 0);
  assert.equal(rest.length,[0,63].includes(mask) ? 9 : 8);
  for (let i=0; i<6; i++) {
    const prefix = (mask >> i) & 1 ? '九' : '六';
    const id = i === 0 ? '初'+prefix : i === 5 ? '上'+prefix : prefix+'一二三四五六'[i];
    assert.ok(rest[i].startsWith(id + '，'));
    assert.ok(rest.at(-1)[i].length > 8);
  }
}
const names = new Set();
for (let n=0; n<4096; n++) {
  const lines = n.toString(4).padStart(6,'0').replace(/[0-3]/g,c=>String(6+Number(c)));
  const initial = parseInt([...lines].reverse().map(c=>'79'.includes(c)?'1':'0').join(''),2);
  const changed = parseInt([...lines].reverse().map(c=>'67'.includes(c)?'1':'0').join(''),2);
  const x = yi.result({lines,question:'<img src=x>'});
  names.add(x.title);
  assert.equal(x.title,initial === changed ? title(initial)+' · 六爻皆静' : title(initial)+' 之 '+title(changed));
  assert.ok(x.visual.includes('<svg'));
  assert.ok(x.paragraphs.length >= 3);
  assert.ok(!/undefined|NaN|<img|<script|。。|。？/.test(JSON.stringify(x)), lines);
}
assert.equal(names.size,4096);
assert.match(yi.result({lines:'999999'}).paragraphs.join(''),/用九，見群龍无首/);
assert.match(yi.result({lines:'666666'}).paragraphs.join(''),/用六，利永貞/);
assert.equal(yi.result({lines:'789678'}).title,'既济卦 之 随卦');
assert.match(yi.result({lines:'998888'}).facts.join(''),/临卦九二、初九/);
assert.match(yi.result({lines:'999977'}).facts.join(''),/观卦九五、上九/);
assert.match(yi.result({lines:'999997'}).facts.join(''),/剥卦上九/);
assert.throws(()=>yi.result({lines:'88888'}));
assert.throws(()=>yi.read(mock({question:'   ',yiMode:'auto'})));
assert.throws(()=>yi.read(mock({question:'示例',yiMode:'step',yiStep:'798'})));
assert.deepEqual(yi.read(mock({question:'示例',yiMode:'manual',yiLines:'7 8 9，6,7、8'})),{lines:'789678'});
assert.deepEqual(yi.read(mock({question:'示例',yiMode:'step',yiStep:'798678'})),{lines:'798678'});
for (const lines of [null,789678,[7,8,9,6,7,8],'77777"','777777\n','<img>']) {
  assert.throws(()=>yi.result({lines}));
  assert.ok(!yi.form({lines}).includes('<img>'));
}
for (let i=1; i<=60; i++) {
  const l = lots.read(mock({lotNumber:String(i),lotMode:'manual'}));
  assert.deepEqual(l, {number:i});
  const item = lots.result(l);
  assert.equal(item.facts[1].replace(/[，。]/g,'').length,28);
  assert.ok(!/undefined|<img|<script|。。|。？/.test(JSON.stringify(item)));
  assert.ok(item.paragraphs.join('').length>100);
}
assert.match(lots.result({number:14}).title,/丙寅/);
assert.match(lots.result({number:32}).title,/己卯/);
for (const number of [null,0,61,22.5,'3',NaN,'"><script>']) {
  assert.throws(()=>lots.result({number}));
  assert.ok(!lots.form({number}).includes('<script>'));
}
assert.throws(()=>lots.read(mock({lotMode:'manual',lotNumber:'4e1'})));
const random = [240,255,239,0,1,3,7,0,0];
window.crypto={getRandomValues:()=>[random.shift()]};
assert.equal(lots.read(mock({lotMode:'auto'})).number,60);
assert.equal(yi.read(mock({yiMode:'auto',question:'示例'})).lines,'678966');
console.log('OK · 4096 six-coin readings, 384 line glosses, 60 poems, input validation and random sampling');
