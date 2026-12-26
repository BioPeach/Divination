// Two isolated Windows hosts, simulated WebDAV and clipboard. No real profile or remote account is used.
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),cp=require('node:child_process');
const assert=require('node:assert/strict'),JSZip=require('jszip'),{chromium}=require('playwright');
const sleep=ms=>new Promise(ok=>setTimeout(ok,ms));
const clicks=(p,k,v)=>p.locator('[data-do="'+k+'"]'+(v==null?'':'[data-v="'+v+'"]')).first().click();
const download=async(p,s)=>{
 const [file]=await Promise.all([p.waitForEvent('download'),p.click(s)]);
 return {name:file.suggestedFilename(),data:fs.readFileSync(await file.path())};
};
fs.mkdirSync('检验',{recursive:true});
const hosts=[],errors=[];
let browser,stored='',rev=0,retry=false;
const dav=http.createServer(async(req,res)=>{
 if(req.method==='PROPFIND'&&req.url==='/demo/'){res.writeHead(207);res.end();return}
 if(req.url!=='/demo/Divination-v1.json'||req.headers.authorization!=='Basic '+Buffer.from('demo:sample').toString('base64')){res.writeHead(403);res.end();return}
 if(req.method==='PUT'){
  const chunks=[];for await(const data of req)chunks.push(data);
  if(retry||(stored?req.headers['if-match']!=='"'+rev+'"':req.headers['if-none-match']!=='*')){
   retry=false;res.writeHead(412);res.end();return;
  }
  stored=Buffer.concat(chunks).toString();rev++;
  res.writeHead(201);res.end();return;
 }
 if(!stored){res.writeHead(404);res.end();return}
 res.setHeader('ETag','"'+rev+'"');res.end(stored);
});
async function host(){
 const root=fs.mkdtempSync(path.resolve('build/demo-')),exe=path.join(root,'Demo.exe');
 fs.copyFileSync(path.resolve('build/DivinationTest.exe'),exe);
 const proc=cp.spawn(exe,['--test'],{windowsHide:true,stdio:'inherit'});
 const data=path.join(root,'检验/testdata'),file=path.join(data,'session.url');
 const client={proc,data};hosts.push(client);
 for(let i=0;i<150&&!fs.existsSync(file);i++)await sleep(90);
 const url=fs.readFileSync(file,'utf8');
 client.api=async(route,body)=>await (await fetch(url.split('#')[0]+'api/'+route,{method:body==null?'GET':'POST',headers:{'X-Divination':url.split('=')[1]},body})).json();
 const p=client.p=await browser.newPage({viewport:{width:1240,height:870},locale:'zh-CN'});
 await p.route('https://api.github.com/**',r=>r.fulfill({json:{tag_name:'v1.0.3',version:'1.0.3'}}));
 await p.addInitScript(()=>{
  Object.defineProperty(navigator,'clipboard',{value:{
   writeText:async text=>{window.copied={text}},
   write:async([item])=>{window.copied={text:item.types.includes('text/plain')?await (await item.getType('text/plain')).text():'',size:(await item.getType('image/png')).size}}
  }});
 });
 p.setDefaultTimeout(10000);
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(url);await p.waitForSelector('.startGuide');return client;
}
async function manual(p,q){
 await clicks(p,'go','m');
 if(await p.locator('[data-do=startInput]').count())await clicks(p,'startInput');else await clicks(p,'entry');
 await p.fill('#spreadName','时间流');await p.fill('#eq',q);
 await p.fill('#values','正义逆位，宝剑王后，教皇');
 await clicks(p,'applyEntry','read');await p.waitForSelector('#reading');
}
async function enterSync(p){
 await clicks(p,'settings');await clicks(p,'syncPanel');await p.waitForSelector('.syncForm');
}
async function setup(p,bad=false){
 await p.fill('#syncURL','http://127.0.0.1:'+dav.address().port+'/demo/');
 await p.fill('#syncName','demo');await p.fill('#syncPassword','sample');
 await p.fill('#syncPhrase',bad?'wrong-phrase-01':'local-test-only');
 await clicks(p,'syncSetup');
 await p.waitForFunction(()=>!/正在/.test(document.querySelector('#syncStatus').textContent));
 const text=await p.innerText('#syncStatus');
 assert.match(text,bad?/不匹配/:/已保存/);
}
async function runSync(p){
 await clicks(p,'syncNow');
 await p.waitForFunction(()=>!document.querySelector('[data-do=syncNow]').disabled);
 assert.match(await p.innerText('#syncStatus'),/同步完成/);
}
function checkPng(data){
 assert.equal(data.subarray(1,4).toString(),'PNG');assert.equal(data.readUInt32BE(16),1140);
 assert(data.readUInt32BE(20)>100&&data.readUInt32BE(20)<=11600);assert(data.length>8000);
}
async function test(){
 await new Promise(ok=>dav.listen(0,'127.0.0.1',ok));
 browser=await chromium.launch({channel:'msedge',headless:true,args:['--no-first-run','--disable-background-networking']});
 const a=await host(),b=await host(),p=a.p,q=b.p;
 await manual(p,'计划甲&<测试>');await clicks(p,'save');
 const full=await p.inputValue('#sharePreview textarea');assert(full.includes('牌阵详解'));
 await p.click('#copyExport');assert.equal(await p.evaluate(()=>window.copied.text),full);
 await p.click('label:has([value=brief])');const brief=await p.inputValue('#sharePreview textarea');
 assert(brief.includes('正义逆位')&&brief.includes('计划甲&<测试>')&&!brief.includes('牌阵详解'));
 const txt=await download(p,'#saveExport');assert.equal(txt.data.toString(),brief);
 await p.click('label:has([value=image])');await p.waitForSelector('#sharePreview img');
 const png=await download(p,'#saveExport');checkPng(png.data);
 await p.click('#copyExport');await p.waitForFunction(()=>window.copied.size);
 assert.deepEqual(await p.evaluate(()=>window.copied),{text:brief,size:png.data.length});
 await p.click('label:has([value=full])');
 const big=await download(p,'#saveExport');checkPng(big.data);
 assert(big.data.readUInt32BE(20)>png.data.readUInt32BE(20));
 await p.click('#dismissExport');
 await manual(p,'计划乙');await manual(p,'随笔');
 await clicks(p,'go','history');await clicks(p,'openRecord');await p.fill('#note','只在这条笔记里');
 await p.click('#modal [data-do=save]');assert(!(await p.inputValue('#sharePreview textarea')).includes('这条笔记'));
 await p.check('#includeNotes');assert((await p.inputValue('#sharePreview textarea')).includes('这条笔记'));
 await p.click('#dismissExport');assert.equal(await p.inputValue('#note'),'只在这条笔记里');await clicks(p,'saveNote');
 await p.setViewportSize({width:360,height:780});
 await p.click('#manageRecords');assert(await p.isDisabled('#deleteSelected'));
 await p.fill('#find','计划');await p.check('#selectAll');
 assert.equal(await p.locator('.selectRecord input:checked').count(),2);
 await p.fill('#find','随笔');assert.match(await p.innerText('#chosenCount'),/其他结果 2 条/);
 await p.click('#exportSelected');await p.click('label:has([value=brief])');
 await p.click('#copyExport');const both=await p.evaluate(()=>window.copied.text);
 assert(both.includes('计划甲')&&both.includes('计划乙')&&!both.includes('随笔'));
 assert.equal(Object.keys((await JSZip.loadAsync((await download(p,'#saveExport')).data,{checkCRC32:true})).files).length,2);
 await p.click('label:has([value=image])');await p.click('#nextRecord');await p.waitForSelector('#sharePreview img');
 const zip=await JSZip.loadAsync((await download(p,'#saveExport')).data,{checkCRC32:true});
 assert.equal(Object.keys(zip.files).length,4);
 for(const [name,file] of Object.entries(zip.files)){
   if(name.endsWith('.png'))checkPng(await file.async('nodebuffer'));
   else {const text=await file.async('string');assert(text.includes('计划')&&!text.includes('详解')&&!text.includes('随笔'))}
 }
 await p.click('#dismissExport');assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
 p.once('dialog',d=>d.dismiss());await p.click('#deleteSelected');
 assert.equal(await p.innerText('#logTotal'),'1 / 3');await p.fill('#find','');await p.click('#endSelection');
 console.log('PASS both export formats and lengths, clipboard payload, notes, filtered selections, ZIP and deletion cancellation');
 await p.setViewportSize({width:1240,height:870});
 await clicks(p,'settings');await p.screenshot({path:'检验/新版设置.png'});
 assert(!await p.isChecked('#autoInstall'));
 await p.check('#autoInstall');await clicks(p,'saveSettings');await clicks(p,'settings');
 assert(await p.isChecked('#autoInstall'));await p.uncheck('#autoInstall');await clicks(p,'saveSettings');
 assert((await a.api('update/stage','0.1.0')).error.includes('更高版本'));
 await clicks(p,'settings');await clicks(p,'plugins');await clicks(p,'pluginAdd');
 assert.equal(await p.innerText('[data-do=togglePlugin]'),'停用');
 await clicks(p,'togglePlugin');await p.waitForSelector('[data-do=togglePlugin]:has-text("启用")');
 await clicks(p,'togglePlugin');await p.waitForSelector('[data-do=togglePlugin]:has-text("停用")');await clicks(p,'pluginList');
 await p.waitForSelector('button.use:has-text("一周回看")');
 await clicks(p,'settings');await clicks(p,'plugins');p.once('dialog',d=>d.accept());await clicks(p,'removePlugin');
 await p.waitForSelector('[data-do=removePlugin]',{state:'detached'});
 await p.click('#modal [data-do=settings]');
 const [widget]=await Promise.all([p.waitForEvent('popup'),clicks(p,'widget')]);
 widget.setDefaultTimeout(7000);
 await widget.click('#draw');await widget.waitForSelector('details');
 await widget.click('summary');await widget.waitForSelector('article p');
 await widget.screenshot({path:'检验/桌面组件.png'});
 const v=await widget.innerText('#card');
 await widget.close();await clicks(p,'close');await clicks(p,'go','a');await p.waitForSelector('#reading');
 assert.equal(await p.getAttribute('.scan','alt'),v);
 await clicks(p,'go','spreads');await clicks(p,'editor');await p.fill('#editName','测试自建');await clicks(p,'saveSpread');
 await p.locator('[data-do=favorite]').first().click();
 console.log('PASS settings persistence, downgrade rejected, plugin enable/disable/remove, daily popup reuses table');
 await enterSync(p);await setup(p);assert.equal(stored,'');await runSync(p);
 assert(stored.includes('"salt"')&&!stored.includes('计划甲')&&!stored.includes('只在这条'));
 assert(!fs.readFileSync(path.join(a.data,'sync.dat')).includes('sample'));
 await p.check('#syncAuto');await p.waitForFunction(()=>!document.querySelector('#syncAuto').disabled);
 assert.equal((await a.api('sync/status','')).auto,true);
 await p.uncheck('#syncAuto');await p.waitForFunction(()=>!document.querySelector('#syncAuto').disabled);
 await manual(q,'另一台的记录');await enterSync(q);await setup(q,true);await setup(q);
 retry=true;await runSync(q);assert(!retry);
 const merged=await b.api('profile');assert.equal(merged.records.length,5);
 assert.equal(merged.library[0].name,'测试自建');assert.equal(merged.favorites.length,1);
 assert.equal(merged.records.find(r=>r.q==='随笔').note,'只在这条笔记里');
 assert(fs.existsSync(path.join(b.data,'profile-before-sync.json')));
 await runSync(p);await clicks(p,'close');await clicks(p,'go','history');await p.click('#manageRecords');
 await p.fill('#find','计划');await p.check('#selectAll');await p.fill('#find','随笔');
 let warning='';p.once('dialog',d=>{warning=d.message();return d.accept()});await p.click('#deleteSelected');
 assert(warning.includes('其中 2 条'));await p.fill('#find','');assert.equal(await p.locator('.record').count(),3);
 await enterSync(p);await runSync(p);await runSync(q);
 assert.equal((await b.api('profile')).records.length,3);
 const saveRev=rev;await runSync(p);assert.equal(rev,saveRev);
 await p.reload();await p.waitForSelector('.startGuide');await clicks(p,'go','history');
 assert.equal(await p.locator('.record').count(),3);
 await enterSync(p);p.once('dialog',d=>d.accept());await clicks(p,'syncClear');await p.waitForSelector('[data-do=syncSetup]');
 assert.equal((await a.api('sync/status','')).configured,false);
 assert(!fs.existsSync(path.join(a.data,'sync.dat')));
 await p.setViewportSize({width:390,height:840});
 await p.evaluate(()=>{document.documentElement.style.fontSize='20px'});
 await clicks(p,'close');await clicks(p,'openRecord');await p.fill('#note','这一段是分页测试。'.repeat(360));
 await p.click('#modal [data-do=save]');await p.check('#includeNotes');await p.click('label:has([value=image])');
 await p.waitForSelector('.copyPage');
 const long=await JSZip.loadAsync((await download(p,'#saveExport')).data,{checkCRC32:true});
 const pages=Object.entries(long.files).filter(([name])=>name.endsWith('.png'));assert(pages.length>1);
 for(const [,file] of pages)checkPng(await file.async('nodebuffer'));
 await p.locator('.copyPage').last().click();await p.waitForFunction(()=>document.querySelector('#exportStatus').textContent==='图片已复制');
 assert.equal((await p.evaluate(()=>window.copied.size)),(await pages.at(-1)[1].async('nodebuffer')).length);
 assert.deepEqual(errors,[]);console.log('PASS two isolated WebDAV clients, wrong password, automatic setting, encrypted records, ETag retry, convergence, batch delete and disconnect');
}
test().catch(async e=>{
 console.error(e);
 for(const [i,h] of hosts.entries())if(h.p){
  console.error(i,(await h.p.locator('#syncStatus').allTextContents()).join(''));
  await h.p.screenshot({path:'检验/诊断'+i+'.png'}).catch(()=>{});
 }
 process.exitCode=1;
}).finally(async()=>{
 if(browser)await browser.close();
 for(const h of hosts){
  if(h.api)await h.api('quit','').catch(()=>{});
  await sleep(420);if(h.proc.exitCode===null)h.proc.kill();
 }
 dav.close();
});
