'use strict';
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const ctx=vm.createContext({});
vm.runInContext('globalThis.window=globalThis;globalThis.self=globalThis',ctx);
for(const file of ['vendorEast.js','east.js']){
  const src=fs.readFileSync(path.join(__dirname,'../web',file),'utf8');
  vm.runInContext(src,ctx,{filename:file});
}
const {bazi,ziwei}=ctx.METHODS;
const demo={birth:'2000-08-16',clock:'12:00',sex:'男'};
const copy=x=>JSON.parse(JSON.stringify(x));
const full=out=>[out.title,...out.facts,out.visual,...out.paragraphs,out.footer].join('\n');
const four=(birth,clock,sex='男')=>bazi.result({birth,clock,sex}).facts[0].split(' · ')[0].replace(/\s/g,'');
for(const api of [bazi,ziwei]){
  const v=copy(api.read({elements:{namedItem:key=>({value:demo[key]})}}));
  assert.deepEqual(v,demo);
  const first=api.result(v);
  assert.deepEqual(copy(first),copy(api.result({...v})));
  assert(first.paragraphs.length>=5 && first.paragraphs.join('').length>360);
  assert.notDeepEqual(first.paragraphs,api.result({...demo,question:'这份工作适合我吗'}).paragraphs);
  assert.match(api.form(demo),/value="2000-08-16"/);
  assert(!api.form({birth:'" autofocus onfocus="alert(1)',clock:'<bad>',sex:'<bad>'}).includes('autofocus'));
  assert(!full(api.result({...demo,question:'<script>alert(1)</script>'})).includes('<script>'));
  for(const bad of [null,{},...['1900-02-28','2100-01-01','2019-02-29','2000-13-01','2024-04-31','2024-02-00','"><img>',['2000-08-16']].map(birth=>({...v,birth})),
    ...['24:00','23:60','12:30:61','','1:1',[]].map(clock=>({...v,clock})),{...v,sex:'未知'},{...v,sex:['男']}]){
    assert.throws(()=>api.result(bad),/日期|时间|性别/);
  }
  for(const birth of ['1901-01-01','2000-02-29','2099-12-31']){
    for(const clock of ['00:00','23:59:59']) assert.doesNotMatch(full(api.result({...v,birth,clock})),/undefined|NaN|null/);
  }
}
// 6tail EightChar fixtures. Day stems change at 23:00 under sect 1.
assert.equal(four('2005-12-23','08:37'),'乙酉戊子辛巳壬辰');
assert.equal(four('1988-02-15','22:30'),'戊辰甲寅庚子丁亥');
assert.equal(four('1988-02-15','23:30'),'戊辰甲寅辛丑戊子');
assert.equal(four('1988-02-15','23:00'),four('1988-02-16','00:00'));
// HKO 2024 almanac, February. 16:27 is the published minute. Seconds below lock the local model.
assert.equal(four('2024-02-04','16:26'),'癸卯乙丑戊戌庚申');
assert.equal(four('2024-02-04','16:28'),'甲辰丙寅戊戌庚申');
assert.equal(four('2024-02-04','16:27:06').slice(0,4),'癸卯乙丑');
assert.equal(four('2024-02-04','16:27:07').slice(0,4),'甲辰丙寅');
assert.equal(four('2000-08-16','12:00'),'庚辰甲申丙午甲午');
assert.match(full(bazi.result(demo)),/大运顺排.*2008-01-05.*乙酉/);
assert.match(full(bazi.result({...demo,sex:'女'})),/大运逆排.*2003-08-10.*癸未/);
assert.match(full(bazi.result(demo)),/辰中藏癸水/);
assert.match(full(bazi.result(demo)),/申中藏壬水/);
assert.match(full(bazi.result(demo)),/木2\s+火3\s+土1\s+金2\s+水0/);
// HKO 2000, 2024 and 2025 tables. Ziwei uses the lunar new year, unlike BaZi.
const z=(birth,clock)=>ziwei.result({...demo,birth,clock});
const chart=(birth,slot)=>ctx.EastCalendar.chart(birth,slot,'男');
assert.match(full(ziwei.result(demo)),/二〇〇〇年七月十七/);
assert.match(full(z('2024-02-05','12:00')),/癸卯年/);
assert.match(full(z('2024-02-09','22:59')),/腊月三十/);
assert.match(full(z('2024-02-09','23:00')),/正月初一/);
assert.deepEqual(copy(chart('2024-02-09',12).palaces),copy(chart('2024-02-10',0).palaces));
assert.match(full(z('2025-08-08','10:00')),/闰六月十五/);
assert.match(z('2025-08-08','10:00').title,/命宫在寅/);
assert.match(full(z('2025-08-09','10:00')),/闰六月十六/);
assert.match(z('2025-08-09','10:00').title,/命宫在卯/);
// 紫微斗数全书卷二 安身命例. 甲年正月初一子时，命身同寅、丙寅火局、紫微在酉。
const newYear=chart('2024-02-10',0);
const soul=newYear.palaces.find(p=>p.name==='命宫');
assert.equal(soul.heavenlyStem+soul.earthlyBranch,'丙寅');
assert(soul.isBodyPalace);
assert.equal(newYear.fiveElementsClass,'火六局');
assert.equal(newYear.palaces.find(p=>p.majorStars.some(s=>s.name==='紫微')).earthlyBranch,'酉');
assert.equal(chart('2024-02-10',1).earthlyBranchOfSoulPalace,'丑');
assert.equal(chart('2024-02-10',1).earthlyBranchOfBodyPalace,'卯');
assert.match(full(ziwei.result(demo)),/太阳化禄在子女宫，武曲化权在财帛宫，太阴化科在父母宫，天同化忌在疾厄宫/);
assert.match(full(z('1991-06-16','12:00')),/文曲化科.*文昌化忌/);
assert.match(full(z('1992-06-16','12:00')),/天梁化禄.*紫微化权.*左辅化科.*武曲化忌/);
assert.match(z('1992-06-16','12:00').footer,/卷二所载为天府化科/);
assert.match(bazi.result(demo).visual,/星运.*旬空/);
for(const api of [bazi,ziwei]) {
  assert.equal(typeof api.enhance,'function');
  assert.doesNotMatch(api.result(demo).visual,/interactiveOnly|<button|<select/);
  assert.throws(()=>api.enhance(null,{...demo,birth:'<script>'}),/日期/);
}
assert.match(full(z('2000-08-16','01:00')),/借迁移宫的天同、巨门/);
const questions=['','家人','伴侣','工作','学习','收入','朋友','情绪','旅行'];
let tested=0;
for(const year of (process.env.EAST_FULL?Array.from({length:199},(_,i)=>1901+i):[1901,1996,2000,2024,2099])){
  for(let slot=0;slot<=12;slot++){
    const birth=year+'-'+String(slot%12+1).padStart(2,'0')+'-15', clock=String(Math.max(0,slot*2-1)).padStart(2,'0')+':00';
    const v={birth,clock,sex:year%2?'男':'女',question:questions[(year+slot)%questions.length]};
    const out=ziwei.result(v);
    assert.equal((out.visual.match(/class="east-palace/g)||[]).length,12);
    assert.equal((out.visual.match(/east-change/g)||[]).length,4);
    assert.equal((out.visual.match(/east-linked/g)||[]).length,3);
    assert.equal((out.visual.match(/east-active/g)||[]).length,1);
    const p=chart(birth,slot).palaces;
    assert.equal(new Set(p.flatMap(p=>p.majorStars.map(s=>s.name))).size,14);
    assert.equal(new Set(p.map(x=>x.name)).size,12);
    assert.doesNotMatch(full(out)+full(bazi.result(v)),/undefined|NaN|null|[A-Z]_[A-Z]/);
    tested+=2;
  }
}
console.log('四柱、紫微历表和盘例断言通过，另通过 '+tested+' 组时段与问题测试');

// Optional local DOM checks. No links, accounts, network or stored user data.
async function interact() {
  const {chromium}=require('playwright');
  const cfg={headless:true,args:['--no-first-run','--disable-background-networking']};
  if(process.platform==='win32') cfg.channel='msedge';
  const browser=await chromium.launch(cfg);
  try {
    const page=await browser.newPage({viewport:{width:320,height:780}});
    await page.route('**/*',route=>route.abort());
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.setContent('<!doctype html><main class="methodVisual"></main><section class="methodVisual"></section>');
    for(const name of ['style','methods','east']) await page.addStyleTag({path:path.join(__dirname,'../web',name+'.css')});
    for(const name of ['vendorEast','east']) await page.addScriptTag({path:path.join(__dirname,'../web',name+'.js')});
    const mount=(key,v=demo)=>page.evaluate(([key,v])=>{
      const m=window.METHODS[key];
      for(const el of document.querySelectorAll('.methodVisual')){
        el.innerHTML=m.result(v).visual;
        m.enhance(el,v);
        m.enhance(el,v);
      }
    },[key,v]);
    const field=(k,i)=>page.locator('main [data-east="'+k+'"]'+(i===undefined?'':'[data-idx="'+i+'"]'));
    const hit=(k,i)=>field(k,i).click({timeout:3000});
    const choose=(k,i)=>field(k).selectOption(String(i),{timeout:3000});
    const check=async()=>{
      const html=await page.locator('main').innerHTML();
      assert.doesNotMatch(html,/undefined|NaN|null|<script>/);
      assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('main .east-chart,main .east-palace,main .east-row,main .east-axis,main .east-center')]
        .filter(x=>x.scrollWidth>x.clientWidth+1).map(x=>[x.className,x.clientWidth,x.scrollWidth])),[]);
    };
    await mount('bazi');
    const other=await page.locator('section').innerHTML();
    assert.equal(await field('luck').count(),8);
    await hit('luck',1);
    assert.match(await field('year').locator('option').first().textContent(),/2017.+丁酉.*部分/);
    assert.match(await field('year').locator('option').last().textContent(),/2027.+丁未.*部分/);
    await choose('year',7);
    await choose('month',0);
    assert.equal(await field('month').locator('option').count(),12);
    const timing=await page.locator('main .east-timing').innerText();
    assert.match(timing,/丙戌\s*甲辰\s*丙寅/);
    assert.match(timing,/比肩\s*偏印\s*比肩/);
    assert.match(await page.locator('main .east-detail').innerText(),/2024-02-04 16:27:07/);
    await choose('month',11);
    assert.match(await page.locator('main .east-detail').innerText(),/丁丑/);
    await check();
    assert.equal(await page.locator('section').innerHTML(),other);
    await mount('ziwei');
    const previous=await page.locator('section').innerHTML();
    assert.equal(await field('palace').count(),12);
    await hit('palace',4);
    assert.match(await page.locator('main .east-axis').innerText(),/官禄宫/);
    assert.deepEqual(await page.locator('main .east-linked').evaluateAll(a=>a.map(x=>Number(x.dataset.palace)).sort((a,b)=>a-b)),[0,8,10]);
    await hit('fly',0);
    assert.equal(await field('palace',9).getAttribute('aria-pressed'),'true');
    await choose('decade',0);
    await choose('decade',2);
    assert.match(await page.locator('main .east-center').innerText(),/大限.*庚辰/s);
    await choose('annual',1);
    assert.match(await page.locator('main .east-center').innerText(),/流年.*乙巳.*2025/s);
    assert.match(await page.locator('main .east-four').innerText(),/天机化禄.*天梁化权.*紫微化科.*太阴化忌/s);
    assert.equal(await page.locator('main .east-change').count(),4);
    assert.equal(await field('palace',3).getAttribute('aria-pressed'),'true');
    await check();
    await choose('annual',8);
    assert.match(await page.locator('main .east-four').innerText(),/左辅化科/);
    await hit('mode',0);
    assert.equal(await field('palace',0).getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('section').innerHTML(),previous);
    for(const birth of ['1901-01-01','2024-02-09','2099-12-31']){
      for(const key of ['bazi','ziwei']) {
        await mount(key,{birth,sex:'女',clock:'23:59',question:'<script>工作'});
        if(key==='bazi')await hit('luck',7);
        else {await choose('decade',11);await choose('annual',9);}
        await check();
      }
    }
    assert.deepEqual(errors,[]);
    console.log('八字、紫微小屏双盘交互与跨年断言通过');
  } finally {await browser.close();}
}
if(process.env.EAST_UI)interact().catch(e=>{console.error(e);process.exitCode=1;});
