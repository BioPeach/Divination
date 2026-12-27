/* Run the actual standalone package on loopback. No files are extracted. */
const fs=require('node:fs'),http=require('node:http'),assert=require('node:assert/strict'),JSZip=require('jszip'),{chromium}=require('playwright');
fs.mkdirSync('检验',{recursive:true});
(async()=>{
 const z=await JSZip.loadAsync(fs.readFileSync('build/Divination-Mobile.zip'));
 const server=http.createServer(async(req,res)=>{
   const key=req.url.split('?')[0].slice(1)||'index.html',file=z.file(key);
   if(!file){res.writeHead(404);res.end();return}
   res.setHeader('Content-Type',({html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',txt:'text/plain',png:'image/png',jpg:'image/jpeg',webmanifest:'application/manifest+json',ico:'image/x-icon',svg:'image/svg+xml'})[key.split('.').pop()]||'application/octet-stream');
   res.end(await file.async('nodebuffer'));
 });
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 let browser;
 try{
   const url='http://127.0.0.1:'+server.address().port+'/';
   browser=await chromium.launch({channel:'msedge',headless:true});
   const ctx=await browser.newContext({viewport:{width:375,height:812},hasTouch:true,isMobile:true,locale:'zh-CN',acceptDownloads:true});
   const p=await ctx.newPage(),errors=[];
   await p.route('https://api.github.com/**',route=>route.fulfill({json:{version:'1.0.1',tag_name:'v1.0.1'}}));
   p.on('pageerror',e=>errors.push(e.message));
p.setDefaultTimeout(6500);
   const click=(a,v)=>p.locator('[data-do="'+a+'"]'+(v?'[data-v="'+v+'"]':'')).first().click();
   const name=n=>p.locator('#methodForm [name="'+n+'"]');
   p.on('pageerror',e=>console.error(e.message));
   await p.goto(url);
   await p.waitForSelector('.startGuide');
   assert.equal(await p.getAttribute('html','data-method'),'t');
   assert.equal(await p.locator('.homePrivacy').count(),1);
   const fit=async label=>{
     const over=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
     if(over>1)console.log(label,over,await p.evaluate(()=>[...document.querySelectorAll('body *')].filter(x=>x.getBoundingClientRect().right>innerWidth+1).slice(0,6).map(x=>x.tagName+'.'+x.className)));
     assert(over<=1,label);
   };
   const checkHelp=async key=>{
     await p.click('.readingHelp summary');
     assert.equal(await p.inputValue('#helpTopic'),key);
     assert.equal(await p.locator('#helpTopic option').count(),14);
     assert((await p.innerText('#helpText')).length>75);
     await p.selectOption('#helpTopic','update');
     assert.match(await p.innerText('#helpText'),/6 小时/);
     assert(await p.locator('.dialogbody').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
     if(key==='t')await p.screenshot({path:'检验/使用说明.png'});
     await p.click('.readingHelp summary');
   };
   await click('settings');await checkHelp('t');await click('close');
   const select=async key=>{
    await click('deck');
    assert.equal(await p.locator('.methodGrid button').count(),10);
    if(key==='bazi')await p.screenshot({path:'检验/方法菜单.png'});
    await click('chooseDeck',key);
    assert.equal(await p.getAttribute('html','data-method'),key);
   };
   const palettes=new Set();
   for(const key of ['bazi','ziwei','astro','yi','lots','kipper','rune','oracle']){
     await select(key);
     await fit(key);
     assert.equal(await p.locator('.homePrivacy').count(),0);
     palettes.add(await p.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--base')));
     await click('settings');await checkHelp(key);assert.equal(await p.locator('[data-do=backs]').count(),0);await click('close');
     const personal=['bazi','ziwei','astro'].includes(key);
     const question=personal?'测试时刻':'怎样对待这段合作？<test>';
     await name('question').fill(question);
     if(personal){
       assert(!await name('storeChart').isChecked());
       if(key==='astro'){
         await name('city').selectOption('北京');
         await name('date').fill('2000-08-16');await name('time').fill('12:00');
       }else{
         await name('birth').fill('2000-08-16');await name('clock').fill('12:00');await name('sex').selectOption('男');
       }
     }else if(key==='yi'){
       await name('yiMode').selectOption('manual');await name('yiLines').fill('789678');
     }else if(key==='lots'){
       await name('lotMode').selectOption('manual');await name('lotNumber').fill('14');
     }else{
       await name('source').selectOption('manual');const n=key==='kipper'?5:3;await name('count').selectOption(String(n));
       for(let i=0;i<n;i++)await name('pick'+i).selectOption(''+i);
     }
     await p.click('.methodSubmit [type=submit]');
     if(!await p.locator('#reading').count())console.log(key,await p.locator('main').innerText().then(t=>t.slice(-180)),await p.locator('form :invalid').evaluateAll(a=>a.map(i=>i.name)));
     await p.waitForSelector('#reading .readBrief');await fit('report '+key);
     assert((await p.innerText('#reading .prose')).length>170);
     assert.equal(await p.locator('#reading test').count(),0);
     await p.screenshot({path:'检验/方法-'+key+'.png'});
     if(key==='yi')assert.match(await p.innerText('#reading'),/既济/);
     if(key==='lots')assert.match(await p.innerText('#reading'),/丙寅/);
     if(key==='bazi'){
       await p.click('[data-east=luck][data-idx="1"]');await p.selectOption('[data-east=year]',{index:1});
       await p.selectOption('[data-east=month]',{index:1});await fit('八字细盘');
     }
     if(key==='ziwei'){
       await p.click('[data-east=palace][data-idx="4"]');await p.click('[data-east=mode][data-idx="2"]');await fit('紫微流年');
     }
     await click('copy');
     assert((await p.inputValue('#sharePreview textarea')).includes('完整解读'));
     await p.click('label:has([value=brief])');assert(!(await p.inputValue('#sharePreview textarea')).includes('完整解读'));
     await p.click('label:has([value=image])');
     await p.waitForSelector('#sharePreview img',{timeout:14000});
     assert(await p.locator('#sharePreview img').evaluate(el=>el.naturalWidth===1140));
     await p.keyboard.press('Escape');
     await p.waitForSelector('#modal[open]',{state:'hidden'});
if(key==='astro'){
      for(const mode of ['transit','synastry','composite','progressed','arc','solar','lunar']){
       await click('again');
       await p.click('[data-chart="'+mode+'"]');
       if(['synastry','composite'].includes(mode)){
        await name('partner_city').selectOption('上海');
        await name('partner_date').fill('1994-09-12');await name('partner_time').fill('19:20');
       }else{
        await name('targetDate').fill('2025-02-03');await name('targetTime').fill('11:50');await name('targetOffset').fill('+08:00');
       }
       if(mode==='solar'){
        await name('relocate').check();await name('returnLat').fill('48');await name('returnLon').fill('-98');
       }
       await p.click('.methodSubmit [type=submit]');
       if(!await p.locator('#reading').count())console.log(mode,await p.locator('.methodSubmit').innerText(),await p.locator('form :invalid').evaluateAll(a=>a.map(x=>x.name)));
       await p.waitForSelector('.astFocus');
       await fit(mode);
       await p.click('[data-point=n1]');assert.match(await p.innerText('.astNotes'),/月亮/);
       assert.doesNotMatch(await p.innerText('#reading'),/undefined|NaN|Infinity/);
       await p.click('.astLines');await p.click('.astBig');await fit('zoom '+mode);await p.click('.astBig');
       if(['transit','synastry','progressed','arc'].includes(mode)){
        assert.equal(await p.locator('g[data-star]').count(),20);await p.click('[data-point=x3]');assert.match(await p.innerText('.astNotes'),/金星/);
       }
       console.log('PASS chart',mode);
      }
     }

     await click('go','history');
     if(personal)assert.equal(await p.locator('.record').count(),0);
     console.log('PASS',key);
   }
   assert.equal(palettes.size,8);
   await p.reload();await p.waitForSelector('.startGuide');await click('go','history');
   assert.equal(await p.locator('.record').count(),5);
   await click('openRecord');await p.waitForSelector('#reading');await click('close');
   await select('bazi');
   await name('birth').fill('2000-08-16');await name('clock').fill('12:00');await name('sex').selectOption('男');
   await name('storeChart').check();await p.click('.methodSubmit [type=submit]');await p.waitForSelector('#reading');
   await p.reload();await p.waitForSelector('.startGuide');await click('go','history');
   assert.equal(await p.locator('.record').count(),6);
   await click('openRecord');await p.click('#modal [data-east=luck][data-idx="1"]');await click('close');
   await select('l');await select('t');
   await p.setViewportSize({width:1320,height:900});await click('go','start');await click('deck');
   await p.screenshot({path:'检验/电脑菜单.png'});await click('chooseDeck','rune');
   await p.click('.methodSubmit [type=submit]');await p.waitForSelector('#reading');await fit('desktop');
   await p.screenshot({path:'检验/符文桌面.png'});
   assert.deepEqual(errors,[]);
   console.log('PASS default, switch, privacy, export, history recovery');
 }finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
