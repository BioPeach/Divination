(async function(){
'use strict';
const {card,rev,name,face,meaning,complete,copy,check,title,orient,geometry,uid,fresh,all,allowed,resetPool,draw,validSpread,validateRoom,interpret}=W;
const $=(s,p=document)=>p.querySelector(s),$$=(s,p=document)=>Array.from(p.querySelectorAll(s));
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const ic=(n,s=19)=>'<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="'+s+'" height="'+s+'">'+(GLYPHS[n]||GLYPHS.Sparkles)+'</svg>';
const B=(a,text,v='',icon='',cls='',extra='')=>'<button type="button" class="'+cls+'" data-do="'+a+'" data-v="'+esc(v)+'" '+extra+'>'+(icon?ic(icon):'')+text+'</button>';
const I=(action,label,icon,value='',cls='')=>B(action,'',value,icon,'icon '+cls,'title="'+esc(label)+'" aria-label="'+esc(label)+'"');
const main=$('#main'),top=$('#top'),modal=$('#modal');
let statusTimer,modalKind='',closing,prev=null;
function toast(s){clearTimeout(statusTimer);const el=$('#message');el.textContent=s;el.classList.add('show'); if(modal.open)modal.append(el);else document.body.append(el);statusTimer=setTimeout(()=>el.classList.remove('show'),3400)}
function close(){
 const message=$('#message');if(modalKind==='entry'&&modal.contains(message)){clearTimeout(statusTimer);message.classList.remove('show');message.textContent=''}
 document.body.append(message);modal.close();modalKind='';modal.innerHTML='';
 const fn=closing;closing=null;if(fn)fn();
}
function dialog(kind,heading,body,size='',footer='',onclose){
 if(modal.open)close();
 modalKind=kind;closing=onclose;
 modal.className=size;
 modal.innerHTML='<div class="dialoghead"><h2 id="modalTitle">'+esc(heading)+'</h2>'+I('close','关闭','X')+'</div><div class="dialogbody">'+body+'</div>'+(footer?'<div class="dialogfoot">'+footer+'</div>':'');
 modal.showModal();$('.dialogbody',modal).scrollTop=0;
}
modal.oncancel=e=>{e.preventDefault();close()};
modal.onclick=e=>{if(e.target===modal){let r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}};
function download(filename,content,mime='application/json'){
 const url=URL.createObjectURL(content instanceof Blob?content:new Blob([typeof content==='string'?content:JSON.stringify(content,null,2)],{type:mime}));
 const a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),6000);
}
async function readableImage(src){
 if(!src)return false;
 const img=new Image();
 img.src=src;
 try{await img.decode();return img.naturalWidth>0&&img.naturalHeight>0}catch{return false}
}
async function prepareArtwork(data){
 const back=BACKS.normalize(data.back||{}),theme=THEME.clean(data.theme);
 if(back.photo&&!await readableImage(back.photo)){
   back.photo='';if(back.key==='custom')back.key='eye';
 }
 if(theme.src&&!await readableImage(theme.src))theme.src='';
 if(theme.wall==='photo'&&!theme.src)theme.wall='mountain';
 return {back,theme};
}
function upload(callback,photo=false){
 const f=$('#upload');f.value='';f.accept=photo?'image/png,image/jpeg,image/webp,image/gif':'.json,application/json';
 f.onchange=async()=>{try{const file=f.files[0];if(!file)return;check(file.size<=(photo?5:25)*1024*1024,'文件过大，请选用较小文件');
 if(photo){
  check(/^image\/(png|jpe?g|webp|gif)$/i.test(file.type),'请选择 PNG、JPEG、WebP 或 GIF');
  const src=await new Promise((ok,fail)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=()=>fail(new Error('读取图片失败'));reader.readAsDataURL(file)});
  check(await readableImage(src),'图片无法读取，请换一张试试');
  await callback(src);
 }else await callback(JSON.parse((await file.text()).replace(/^\uFEFF/,'')))}catch(e){toast('导入失败，'+e.message)}};
 f.click();
}
const dateKey=()=>{const d=new Date();return [d.getFullYear(),...([d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')))].join('-')};
const fmt=t=>new Date(t).toLocaleString('zh-CN',{month:'numeric',day:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
const isHosted=BUILD.hosted,hash=new URLSearchParams(location.hash.slice(1));
let admin=!!hash.get('admin')||(!hash.get('join')&&isHosted&&location.hostname==='127.0.0.1'&&!!sessionStorage.getItem('admin'));
let token=hash.get('admin')||sessionStorage.getItem(admin?'admin':'guest')||'';
let guest=isHosted&&!admin,linked=false,lastRev=-1,today=dateKey(),polling=false,busy=false,conn=false,listening=false,online=false;
let user={back:BACKS.normalize(),theme:THEME.clean(),library:[],extensions:[],favorites:[],records:[],autoInstall:false,repo:BUILD.repo,auto:true,cuts:3,allow:true};
let room={active:'td',readings:{},daily:{}},page='d',d='t',focus='d',zoom=1,lastEdit=0,pending,upd,updateTime='',pickIndex=0;
let other='',sessionReading=null;
const method=()=>other||d;
const activeTheme=()=>MethodUI.palette(method(),user);
const sid=()=>d+focus;
const table=(o,key)=>key[1]==='a'?o.daily:o.readings;
function current(o=room,key=sid()){
 const group=table(o,key);
 if(!group[key]||key[1]==='a'&&group[key].day!==today)group[key]=fresh(key[0],key[1],null,{day:today,allow:user.allow});
 return group[key];
}
const spreads=()=>[...user.library.filter(s=>s.deck===d),...all[d],...user.extensions.filter(x=>x.enabled).flatMap(x=>x.spreads).filter(s=>s.deck===d)];
function go(p){page=p;if('dma'.includes(p))focus=p;zoom=1;render();window.scrollTo(0,0)}
function vault(mode,value,dbName='divination-device'){
 return new Promise((resolve,reject)=>{
  const db=indexedDB.open(dbName,1);
  db.onupgradeneeded=()=>db.result.createObjectStore('data');
  db.onerror=()=>reject(db.error);db.onsuccess=()=>{
   const obj=db.result.transaction('data',mode==='get'?'readonly':'readwrite'),os=obj.objectStore('data');
   let op=mode==='get'?os.get('personal'):os.put(value,'personal');
   obj.oncomplete=()=>{resolve(op.result);db.result.close()};obj.onabort=()=>reject(obj.error)
  }
 });
}
async function api(route,body,key=token,revision=lastRev,preSync=false){
 const h={'X-Divination':key,'X-Revision':String(revision)};
 if(preSync)h['X-Before-Sync']='1';
 if(body!=null)h['Content-Type']='application/json';
 const gate=new AbortController(),timer=setTimeout(()=>gate.abort(),route==='update/stage'?300000:route.startsWith('sync/')?65000:12000);
 try{
 const res=await fetch('/api/'+route,{method:body==null?'GET':'POST',body,headers:h,signal:gate.signal,cache:'no-store'});
 if(!res.ok&&res.status!==409){const e=new Error(res.status===403?'连接授权已失效，请重新配对':'本地服务未响应，错误 '+res.status);e.status=res.status;throw e}
 return {...await res.json(),conflict:res.status===409};
 }finally{clearTimeout(timer)}
}
let writes=Promise.resolve();
function save(preSync=false){
 const data=JSON.stringify(user);
 writes=writes.then(()=>admin?api('profile',data,token,lastRev,preSync):vault('put',data)).then(()=>true).catch(()=>{toast('本机保存失败，请检查可用空间并导出备份');return false});
 return writes;
}
function remember(r){
 if(!r.ready||!complete(r)||user.omit?.includes(r.uid)||user.syncMarks?.['records:'+r.uid]<0)return;
 const record=copy({...r,pool:[]});
 const old=user.records.find(x=>x.uid===record.uid);
 if(old&&old.time===r.time)return;
 if(old)record.note=old.note;
 DeskSync.stamp(user,'records',[record.uid]);
 user.records=[record,...user.records.filter(x=>x.uid!==record.uid)].slice(0,300);
 save();
}
function syncStatus(){
 const b=$('[data-do="link"]',top);
 if(b){b.classList.toggle('active',online&&conn);b.classList.toggle('broken',linked&&!conn);
 const s=$('span',b);if(s)s.textContent=linked&&!conn?'重连中':online?'已联动':listening?'等待连接':'设备联动'}
}
function receive(data,auto=false){
 if(data.rev<lastRev)return;
 const change=dateChanged(data.date);
 lastRev=data.rev;listening=data.listening;online=data.online;conn=true;syncStatus();
 if(data.room){
   const next=validateRoom(data.room);
   room=next;
   if(auto&&'dma'.includes(page)){
     [d,focus]=room.active;page=focus;zoom=1;
     if(modal.open&&['pool','picker','entry','spreadPick','context'].includes(modalKind))close();
   }
   const active=table(room,room.active)[room.active];if(active)remember(active);
   if(auto&&'dma'.includes(page))render();
 }else if(change&&page==='a')render();
}
function dateChanged(x){const change=today!==x;today=x;return change}
async function poll(){
 if(document.hidden||polling||busy||!linked||Date.now()<lastEdit+400)return;
 polling=true;const start=lastRev;
 try{
  const data=await api('room');
  if(!busy&&lastRev===start&&Date.now()>lastEdit+400)receive(data,true)
 }catch(e){conn=false;syncStatus();if(e.status===403&&guest){linked=false;sessionStorage.removeItem('guest');pairForm('配对已结束，可重新扫码或继续独立使用。')}}
 finally{polling=false}
}
async function commit(fn,{keep=false,show=true,key=sid(),background=false}={}){
 if(busy)return false;
 busy=true;const draft=copy(room);
 try{
  const r=current(draft,key);
  const input=$('#question');if(!background&&input&&'dma'.includes(page)&&!r.ready)r.q=input.value.trim().slice(0,260);
  const replacement=fn(r);
  if(replacement?.spread)table(draft,key)[key]=replacement;
  if(!background)draft.active=key;
  validateRoom(draft);
  if(linked){
    const data=await api('room',JSON.stringify(draft));
    receive(data);
    if(data.conflict){if(!background){close();render()}toast('另一台设备已先操作，已同步最新牌局。');return false}
  }else{
    room=draft;try{localStorage.setItem('divination-room',JSON.stringify(room))}catch{toast('浏览器未允许本地存储')};remember(current())
  }
  if(!keep&&modal.open)close();
  if(show)render();
  return true;
 }catch(e){toast(e.message||'未能同步，请稍后重试');return false}
 finally{busy=false}
}
function enhanceReading(scope,r){
 if(r?.method)METHODS[r.method].enhance?.(scope.querySelector('.methodVisual'),{...r.input,question:r.q});
}
function methodPage(){
 const k=other;
 if(page==='outcome'&&sessionReading){
   main.innerHTML='<section class="methodResult"><div class="line between">'+B('again',k==='astro'?'切换星盘 / 修改资料':'重新开始','','RefreshCw','ghost')+B('deck','切换方式','','LayoutGrid','ghost')+'</div>'+report(sessionReading)+'</section>';
   enhanceReading(main,sessionReading);
   return;
 }
 main.innerHTML=MethodUI.form(k,sessionReading);
 const f=$('#methodForm');
 METHODS[k].mount?.(f);
 f.onsubmit=e=>{
   e.preventDefault();
   const warn=$('.methodSubmit span',f);
   try{
     const q=f.elements.question.value.trim();
     check(k!=='yi'||q,'请先写下要问的事');
     const input=METHODS[k].read(f);
     sessionReading=MethodUI.record({method:k,input,uid:uid(),q,time:Date.now()});
     if(!MethodUI.personal(k)||f.elements.storeChart.checked){
       DeskSync.stamp(user,'records',[sessionReading.uid]);
       user.records=[sessionReading,...user.records].slice(0,300);save();
     }
     go('outcome');
   }catch(e){warn.textContent=e.message;f.querySelector(':invalid')?.focus()}
 };
}
function nav(){
 const tabs=other?[['method',MethodUI.meta[other][2],'Sparkles'],...(sessionReading?[['outcome','查看解读','BookOpen']]:[]),['history','记录','History']]:[['d','抽牌','Layers'],['a','今日运势','Sun'],['m','解牌','BookOpen'],['spreads','牌阵库','LayoutGrid'],['guide','图鉴','BookOpenText'],['history','记录','History']];
 top.innerHTML='<div class="brand">'+B('go','<img width="42" height="42" src="wheel.svg" alt="命运之轮"><b>占卜</b>','start','','brandBtn','aria-label="占卜 · 返回选阵"')+'<em></em>'+B('deck','<span class="switchLabel">切换方式</span><strong>'+MethodUI.meta[method()][0]+'</strong>'+ic('ChevronDown',15),'','','deckBtn')+'</div><nav>'+tabs.map(([k,t,icon])=>B('go','<span>'+t+'</span>',k,icon,page===k?'selected':'')).join('')+'</nav><div class="tools">'+(other?'':B('link','<span>设备联动</span>','','MonitorSmartphone','linkBtn','aria-label="设备联动"'))+I('theme','外观与主题','Palette')+I('settings','设置','Settings','',upd?.newer?'dot':'')+'</div>';syncStatus();
}
function layoutStyle(slots){
 const g=geometry(slots);return g.points.map(p=>'left:'+p.x+'%;top:'+p.y+'%;width:'+100/g.w+'%;--angle:'+p.a+'deg;');
}
function mini(s){
 let g=geometry(s.slots);
 return '<div class="mini"><div style="width:'+Math.min(110,g.w/g.h*67)+'px;aspect-ratio:'+g.w+'/'+g.h+'">'+layoutStyle(s.slots).map(z=>'<i style="'+z+'"></i>').join('')+'</div></div>';
}
function artTitle(label,action=''){
 return '<div class="headline">'+ART.swoosh+(action?B(action,'<h1>'+esc(label)+'</h1>'+ic('ChevronDown',18),'','','heroTitle'):'<h1>'+esc(label)+'</h1>')+ART.swoosh+'</div>';
}
function board(r){
 const g=geometry(r.spread.slots),styles=layoutStyle(r.spread.slots),n=r.values.length;
 const simple=n<=4&&g.h<1.74;
 const width='calc(min('+((n===1?213:186)*g.w)+'px, '+(simple?g.w*(n===1?26:22.2):g.w/g.h*47)+'svh, '+(simple?88:90)+'vw) * var(--card) * '+zoom+')';
 const order=n<=3?['Ⅰ','Ⅱ','Ⅲ']:r.values.map((v,i)=>i+1);
 return '<div class="viewport '+(simple?'simple':'complex')+(zoom>1?' wide':'')+'"><div class="board" style="--size:'+width+';aspect-ratio:'+g.w+'/'+g.h+'">'+
 r.values.map((v,i)=>{
   const label=esc(r.spread.slots[i].label),known=v?esc(title(v)):label;
   const cls='slot '+(v?'turned ':'')+(r.mode==='m'&&!v?'empty ':'')+(d==='l'?'len ':'');
   const graphic=v?'<img class="scan '+(rev(v)?'reversed':'')+'" src="'+face(v)+'" alt="'+esc(title(v))+'">':r.mode==='m'?ic('Plus',28):BACKS.picture(user.back.key);
   return B('slot','<div class="surface">'+graphic+'</div>'+(simple?'<div class="caption"><span><b>'+order[i]+'</b>'+label+'</span>'+(v?'<small>'+known+'</small>':'')+'</div>':'<b class="badge">'+(i+1)+'</b>'),i,'',cls,'style="'+styles[i]+'" title="'+known+'" aria-label="'+(i+1)+' '+known+'"');
 }).join('')+'</div></div>';
}
function contextFields(r,s){
 const policy=W.policy(s),names=policy.choices;
 return '<div class="form caseText">'+(names.length?'<div class="choiceNames">'+names.map((label,i)=>'<label>'+label+'（选填）<input data-choice="'+i+'" maxlength="60" placeholder="给这条路起个名字" value="'+esc(r.choices?.[i]||'')+'"></label>').join('')+'</div>':'')+
 '<label>背景（选填）<textarea id="caseText" rows="3" maxlength="1200" placeholder="可以写近期发生的事、涉及的人或想看的时间范围">'+esc(r.background||'')+'</textarea></label></div>';
}
function contextData(){
 return {background:$('#caseText',modal)?.value.trim()||'',choices:$$('[data-choice]',modal).map(input=>input.value.trim())};
}
function askArea(r){
 const rule=W.policy(r.spread);
 const present=r.background||r.choices?.some(Boolean);
 const more=B('context',rule.choices.length?'选项与背景':'背景','',present?'Check':'','contextBtn'+(present?' active':''));
 if(rule.mode==='open')return '<div class="line center compact"><span class="note">无需提问</span>'+(r.spread.id==='waite42'||r.spread.id.startsWith('l-gt')?more:'')+'</div>';
 return '<div class="question">'+ic('Feather',18)+'<input id="question" maxlength="260" autocomplete="off" aria-label="'+rule.title+'" '+(rule.mode==='required'?'required ':'')+'value="'+esc(r.q)+'" placeholder="'+esc(rule.hint)+'">'+(rule.mode==='optional'?I('inspire','换一个提问灵感','WandSparkles'):'')+more+'</div>';
}
function detailContext(){
 const r=current(),rule=W.policy(r.spread);
 dialog('context',rule.choices.length?'选项与背景':'补充背景','<div class="form"><p class="note">'+esc(rule.why)+'</p>'+contextFields(r,r.spread)+'<p class="note">联动时，问题、背景和选项会与配对设备共享。</p></div>','medium',B('close','取消','','','ghost')+B('saveContext','保存','','Check','solid'));
}
function controls(r){
 const n=r.values.length,c=r.values.filter(Boolean).length,m=r.mode==='m';
 if(page==='a')return r.ready?B('report','查看今日运势','','BookOpen','primary')+B('save','导出牌局','','Download','ghost'):B('daily','今日抽牌','','Sun','primary');
 if(r.ready)return B(m?'entry':'new',m?'修改录入':'重新抽牌','','RotateCcw','ghost')+B('report','查看解读','','BookOpen','primary')+B('save','导出牌局','','Download','ghost');
 if(m)return B('entry','输入牌阵和牌面','','Pencil','ghost')+B('read','开始解牌','','Sparkles','primary')+B('clear','清空牌面','','RotateCcw','ghost');
 if(complete(r))return B('new','重新抽牌','','RotateCcw','ghost')+B('read','开始解牌','','BookOpen','primary');
 return B('shuffle','洗牌','','Shuffle','ghost')+B(c?'fill':'draw',c?'抽齐余牌':'开始抽牌','','Sparkles','primary')+
 (r.deck==='t'?B('reverse','<span class="switch '+(r.allow?'on':'')+'"></span>正逆位','','','ghost reverse','aria-pressed="'+r.allow+'"'):B('fill','一键抽齐','','Layers','ghost'));
}
function desk(){
 const r=current(),n=r.values.length,c=r.values.filter(Boolean).length,m=page==='m',a=page==='a',s=r.spread;
 const sub=a?'<div class="date">'+esc(today)+'　·　'+name(d)+'</div>':r.ready?'<div class="date">'+esc(r.q||name(d)+' · '+n+' 张牌')+'</div>':askArea(r);
 const extra=!a&&(!c&&d==='t'&&n<78&&s.id!=='time-duo'&&!(s.id==='waite35'&&r.continuation)?B('sign',r.sign?'指示牌 · '+card(r.sign).name:'指示牌','',r.sign?'Check':'Plus','slim'):'');
 main.innerHTML='<div class="desk '+(a?'daily ':'')+(m?'manual ':'')+(r.ready?'ready ':'')+'">'+ART.orbit+
 '<div class="headArea">'+artTitle(s.name,a?'':'spreadPick')+sub+'</div>'+
 board(r)+'<div class="under">'+(geometry(s.slots).h>1.74||n>4?'<div class="line center compact">'+B('positions',n+' 个牌位 · 已'+(m?'填':'抽')+' '+c,'','List','slim')+I('zoom','缩小','ZoomOut','-1')+I('zoom','放大','ZoomIn','1')+'</div>':'')+
 '<div class="actions">'+controls(r)+'</div><div class="deskfoot">'+(a?(r.ready?'今日牌已保留，明日更新':'每日一张 · 当天保留'):m?'点选牌位或批量输入，确认后解牌':r.ready?'已存入记录':complete(r)?'牌面已齐，查看牌阵解读':(c?'还需 '+(n-c)+' 张':'点击牌背逐张翻开')+'<i>·</i>'+B('fill',c?'手选余牌':'一键抽齐',c?'pick':'','','slim'))+(extra?'<i>·</i>'+extra:'')+'</div></div></div>';
 if(!a&&!r.ready&&$('#question')){
   const field=$('#question');
   field.oninput=()=>{lastEdit=Date.now();clearTimeout(pending);const key=sid(),q=field.value;pending=setTimeout(()=>{if(sid()===key&&field.isConnected&&current().q!==q)commit(r=>{r.q=q},{keep:true,show:false})},530)};
 }
 if(r.ready)main.insertAdjacentHTML('beforeend',report(r));
}
function startGuide(){
 const manual=focus==='m',last=table(room,room.active)[room.active];
 const resume=last&&(last.mode!=='a'||last.day===today)&&(last.values.some(Boolean)||last.q||last.background);
 const picks=d==='t' ? [
   [manual?'single-card':'daily-draw',manual?'读一张手里的牌':'看看今天','从一张牌开始'],
   ['t-四季牌阵','看看未来三个月','围绕一个主题看四个方面'],
   ['three-card-ppf','梳理一件事','过去、现在和可能的走向'],
   ['choice','比较两个选择','分别看两条路的过程与结果'],
   ['t-关系之镜','理解一段关系','对照双方的视角与共同处境'],
   ['t-职业发展','看看工作方向','从优势和阻力找到下一步']
 ]:[
   [manual?'l-1':'l-day',manual?'读一张手里的牌':'看看今天',manual?'先看一个意象':'按早、中、晚连读'],
   ['l-3','读懂一件事','从起因看到事情的走向'],
   ['l-5','寻找关键线索','以中心为主，比较左右两端'],
   ['l-choice','比较两个选择','对照两条路的条件和变化'],
   ['l-love','理解一段关系','观察两人的行动和连接'],
   ['l-9','看清全貌','横、纵、斜线都回到中心']
 ];
 const mode=(v,t,icon)=>B('startMode',t,v,icon,'','aria-pressed="'+(focus===v)+'"');
 const tiles=picks.map(([id,label,hint])=>{
  const s=all[d].find(x=>x.id===id);
  return B('startWith',mini(s)+'<span class="needText"><strong>'+label+'</strong><small>'+hint+'</small><span>'+esc(s.name)+' · '+s.slots.length+' 张 · '+W.policy(s).title+'</span></span>',id,'','need');
 }).join('');
 const backs=Array.from({length:3},()=>'<div class="surface">'+BACKS.picture(user.back.key)+'</div>').join('');
 main.innerHTML='<section class="startGuide"><div class="introLine"><div>'+B('deck','<b>'+name(d)+'</b><span>切换占卜方式</span>'+ic('ChevronDown',16),'','LayoutGrid','heroSwitch')+''+
   '<h1>这次想了解什么？</h1><p>'+(manual?'先选牌阵，再填入你已有的牌面。':'选一个想了解的方向，再开始抽牌。')+'</p>'+
   '<div class="modeBar">'+mode('d','抽牌','Layers')+mode('m','解牌','BookOpen')+'</div></div><div class="fanArt" aria-hidden="true">'+backs+'</div></div>'+
   '<div class="needGrid">'+tiles+'</div><div class="guideActions">'+B('go','查看全部 '+spreads().length+' 套牌阵','spreads','LayoutGrid','ghost')+
   (manual?B('startInput','直接输入牌阵和牌面','','Pencil','ghost'):'')+
   (resume?B('resume','继续上次牌局 · '+esc(last.spread.name),'','History','ghost'):'')+'</div><small class="homePrivacy">排盘与解读在本机完成，默认不上传您的问题、出生资料和记录。</small></section>';
}
function render(){
 clearTimeout(pending);MethodUI.paint(method(),user);nav();
 if(other&&page!=='history')return methodPage();
 if(page==='start')startGuide();else if('dma'.includes(page))desk();else if(page==='spreads')spreadPage();else if(page==='guide')guide();else logPage();
}
function briefHTML({source,rows},expanded){
 const row=a=>'<div class="briefRow"><span>'+esc(a.label)+'</span><b>'+esc(a.name)+(a.orientation?'<em>'+esc(a.orientation)+'</em>':'')+'</b><div>'+esc(a.text)+'</div></div>';
 const cut=!expanded&&rows.length>7?3:rows.length;
 return '<section class="readBrief" aria-label="基础牌义"><h3>基础牌义<small>'+esc(source)+' · '+rows.length+' 张</small></h3>'+
   rows.slice(0,cut).map(row).join('')+(cut<rows.length?'<details><summary>其余 '+(rows.length-cut)+' 张牌的基础信息</summary>'+rows.slice(cut).map(row).join('')+'</details>':'')+'</section>';
}
function report(r,{article,printing=false,brief=false,note=''}={}){
 if(r.method)return MethodUI.present(r,{brief,printing,notes:!!note},fmt,B).html();
 article=article||interpret(r);
 const tarot=r.deck==='t',count=article.paragraphs.join('').length;
 const seasonal=r.spread.id==='t-四季牌阵'&&r.values.length===5;
 const strip=r.values.map((v,i)=>{
   const label=esc(r.spread.slots[i].label+' · '+title(v));
   return B('detail','<img loading="'+(printing?'eager':'lazy')+'" alt="'+label+'" class="'+(rev(v)?'reversed':'')+'" src="'+face(v)+'">'+(seasonal?'<span>'+['季度主题','情感关系','行动动力','思考沟通','现实物质'][i]+'</span>':''),v,'','miniFace','title="'+label+'"');
 }).join('');
 const more=!printing&&r.values.length===42&&r.spread.id==='waite42'&&r.pool?.length>=35&&modalKind!=='record';
 const time=printing?esc(fmt(r.time)):'';
 const byline=brief?time:(time?time+'　·　':'')+'详解约 '+count+' 字　·　阅读约 '+Math.max(1,Math.ceil(count/360))+' 分钟';
 return '<article class="reading essay"'+(printing?'':' id="reading"')+'><div class="line between"><span class="eyebrow">'+name(r.deck)+' · '+esc(r.spread.name)+'</span>'+(printing?'':B('copy','复制 / 导出','','Share2','shareReading'))+'</div><h2>'+(r.mode==='a'?'今日运势':esc(r.q||'牌阵解读'))+'</h2><div class="byline">'+byline+'</div>'+
 '<div class="essayCards'+(seasonal?' seasonCards':'')+'" data-count="'+r.values.length+'" aria-label="查看牌面">'+strip+'</div>'+briefHTML(article.basic,printing)+
 (brief?'':'<h3 class="longHeading">牌阵详解</h3><div class="prose">'+article.paragraphs.map(t=>'<p>'+esc(t)+'</p>').join('')+'</div>')+
 (note?'<h3>我的笔记</h3><p class="printNote">'+esc(note)+'</p>':'')+
 (brief?'':'<footer class="note">'+(tarot?'牌义以韦特《塔罗图解钥匙》为主。'+esc(article.basic.basis)+'情境与联读由本地规则生成。':'采用雷诺曼的牌序、组合与牌阵结构，由本地规则联读。')+'仅供娱乐与自我反思。</footer>')+
 (more?B('continue','余牌续排三十五张','','ArrowRight','solid'):'')+'</article>';
}
function exportContent(r,{brief,notes}){
 if(r.method)return MethodUI.present(r,{brief,notes,printing:true},fmt,B);
 const article=interpret(r),{basic,paragraphs}=article;
 const note=notes&&r.note?String(r.note):'';
 const rows=basic.rows.map(a=>[a.label,a.name+a.orientation,a.text].join('　')).join('\n');
 const text=['占卜 · '+name(r.deck)+' · '+r.spread.name,r.q,fmt(r.time),'基础牌义 · '+basic.source+'\n'+rows,
     ...(brief?[]:[basic.basis,'牌阵详解',...paragraphs]),note?'我的笔记\n'+note:''].filter(Boolean).join('\n\n');
 return {text,html:()=>report(r,{article,printing:true,brief,note})};
}
function exportReadings(items){
 if(!items.length)return;
 ExportSheet.open(items,{content:exportContent,ic,download});
}
function showReport(){setTimeout(()=>$('#reading')?.scrollIntoView({behavior:activeTheme().motion==='on'?'smooth':'instant'}),50)}
function pool(){
 const r=current(),i=r.values.indexOf(null);
 if(i<0){close();return}
 const need=allowed(r,i),options=r.pool.map((id,j)=>({id,j})).filter(x=>!need||x.id[0]===need);
 const part='<p class="subtle">第 '+(i+1)+' / '+r.values.length+' 张　·　'+esc(r.spread.slots[i].label)+(need?'　·　'+card(options[0].id).group:'')+'</p><div class="pool">'+options.map((x,j)=>B('take','<span>'+(j+1)+'</span>',x.j,'','pick','aria-label="第 '+(j+1)+' 张候选牌"')).join('')+'</div>';
 if(modalKind==='pool')$('.dialogbody',modal).innerHTML=part;
 else dialog('pool','凭直觉选牌',part,'medium',B('fill','一键抽齐','','Sparkles','solid'));
}
function detail(v){
 const c=card(v),r=rev(v);
 dialog('detail',c.name,'<div class="zoomCard"><img src="'+face(v)+'" alt="'+esc(c.name)+'" class="'+(r?'reversed':'')+'"><div><span class="eyebrow">'+esc(c.en)+'　·　'+(c.pip||c.group)+'</span>'+
 (c.suit==='l'?'<h3>组合意象</h3><p>'+c.up+'</p><p>'+esc(W.explain(v))+'</p>':'<p>'+esc(W.explain(v).split('\n')[0])+'</p><h3 class="'+(!r?'accent':'')+'">正位</h3><p>'+c.up+'</p><p class="subtle">'+esc(W.explain(c.id).split('\n')[1])+'</p><h3 class="'+(r?'accent':'')+'">逆位</h3><p>'+c.down+'</p><p class="subtle">'+esc(W.explain(c.id+'-').split('\n')[1])+'</p><p class="note">韦特《塔罗图解钥匙》第三部 · '+(c.suit==='m'?'§3':c.id==='c02'?'§2、§4':'§2')+'</p>')+'<p class="subtle">'+esc(ReviewNotes[c.id]||'')+'</p></div></div>','medium');
}
let entryData;
function entryByName(name){
 const direct=entryData.find(x=>x.name===name);
 if(direct||d!=='t')return direct;
 const alias=name.replace(/\s+/g,'').replace('＋','+');
 const id=/^时间(?:之)?(?:流|线)(?:牌阵)?(?:\+|加|·)?(?:两张|双|双方|2张)指示牌(?:[（(](?:当事人|我方)[/、](?:男方|女方|对方)[)）])?$/.test(alias)?'time-duo':
   /^时间(?:之)?(?:流|线)(?:牌阵)?$/.test(alias)?'three-card-ppf':alias==='四季'?'t-四季牌阵':'';
 if(id)return entryData.find(x=>x.id===id);
}
function entry(){
 const r=page==='start'?{spread:{name:'',slots:[]},q:'',values:[],background:'',choices:[]}:current();entryData=spreads();
 if(r.spread.id&&!entryData.find(x=>x.id===r.spread.id))entryData.push(r.spread);
 dialog('entry','解牌','<div class="form"><label>牌阵名称<input id="spreadName" list="spNames" maxlength="44" value="'+esc(r.spread.name)+'" placeholder="选择牌阵或输入自己的牌阵名"></label><datalist id="spNames">'+entryData.map(x=>'<option value="'+esc(x.name)+'"></option>').join('')+'</datalist><label>牌位顺序<textarea id="slabels" rows="2" maxlength="4500">'+esc(r.spread.slots.map(x=>x.label).join('，'))+'</textarea></label><label><span id="entryOrder">牌面 · 依次输入，逗号或换行分隔</span><textarea id="values" rows="4" placeholder="'+(d==='t'?'愚人正位，月亮逆位，太阳正位':'骑士，书，钥匙')+'">'+esc(r.values.filter(Boolean).map(v=>card(v).name+orient(v)).join('，'))+'</textarea></label><p id="parsePreview" class="note"></p><label id="entryQuestion"><span id="questionLabel"></span><input id="eq" maxlength="260" value="'+esc($('#question')?.value??r.q)+'"></label><p id="whyAsk" class="note"></p><div id="entryContext"></div></div>','medium',B('applyEntry','填入牌桌','','Check','ghost')+B('applyEntry','开始解牌','read','BookOpen','solid'));
 const found=()=>entryByName($('#spreadName').value.trim());
 const updateEntry=()=>{
  const s=found()||{name:$('#spreadName').value.trim(),cat:'自定义'},policy=W.policy(s);
  const data=$('#caseText',modal)?contextData():r;
  $('#entryQuestion').style.display=policy.mode==='open'?'none':'';
  $('#questionLabel').textContent=policy.mode==='required'?'想问的问题（必填）':'想问的问题（选填）';
  $('#eq').required=policy.mode==='required';$('#eq').placeholder=policy.hint;
  $('#whyAsk').textContent=policy.why;
  $('#entryContext').innerHTML=policy.mode==='open'&&s.id!=='waite42'&&!s.id?.startsWith('l-gt')?'':contextFields(data,s);
 };
 $('#eq').oninput=()=>{if($('#eq').value.trim()&&$('#message').textContent.includes('请先填写问题'))$('#message').classList.remove('show')};
 $('#spreadName').oninput=()=>{const s=found();if(s)$('#slabels').value=s.slots.map(x=>x.label).join('，');updateEntry();refresh()};
 updateEntry();
 const isSeason=()=>{const s=found();return s?.id==='t-四季牌阵'&&s.slots.map(x=>x.label).join('|')===parseLabels($('#slabels').value).join('|')};
 const refresh=()=>{const season=isSeason();$('#entryOrder').textContent=season?'牌面 · 可按任意顺序输入五张牌':'牌面 · 依次输入，逗号或换行分隔';let label;try{let vs=W.parseCards($('#values').value,d);if(season)vs=W.orderSeason(vs);label='已识别 '+vs.length+' / '+parseLabels($('#slabels').value).length+' 张　'+vs.map(title).join('、')}catch(e){label=e.message}$('#parsePreview').textContent=label};
 $('#values').oninput=refresh;$('#slabels').oninput=refresh;refresh();
}
const parseLabels=x=>x.trim().split(/[,，、;；|/\n]+/).map(x=>x.trim()).filter(Boolean);
async function applyEntry(read){
 const name=$('#spreadName').value.trim(),l=parseLabels($('#slabels').value);
 const match=entryByName(name);
 const slots=match?.slots.length===l.length?match.slots.map((p,i)=>({...p,label:l[i]})):l;
 const same=match&&match.slots.map(x=>x.label).join('|')===l.join('|');
 const spread=same?match:validSpread({name,slots,questionMode:W.policy(match||{name}).mode},d);
 if(read)try{W.requireQuestion(spread,$('#eq').value)}catch(e){$('#eq').focus();throw e}
 let values=W.parseCards($('#values').value,d);
 if(spread.id==='t-四季牌阵')values=W.orderSeason(values);
 check(values.length===l.length,'牌阵有 '+l.length+' 个牌位，当前识别 '+values.length+' 张，请补齐或调整牌位。');
 const r=fresh(d,'m',spread,{q:$('#eq').value.trim(),...contextData()});
 r.values=values;r.ready=read;r.time=read?Date.now():0;
 r.values.forEach((v,i)=>check(!allowed(r,i)||allowed(r,i)===v[0],'第 '+(i+1)+' 位需要对应花色的牌'));
 if(page==='start'&&current().values.some(Boolean)&&!current().ready&&!confirm('填入新牌面会替换上次未完成的解牌，继续吗？'))return;
 if(await commit(()=>r,{show:false})){go('m');if(read)showReport()}
}
function picker(i,sign=false){
 pickIndex=i;const r=current(),v=sign?r.sign:r.values[i],need=sign?'':allowed(r,i);
 const option=sign?(r.mode==='d'&&r.spread.id==='waite42'?'':B('noSign','不使用指示牌','','X','ghost')):v?B('removeSlot','清除此位','','Trash2','ghost'):'';
 dialog('picker',sign?'选择指示牌':(i+1)+' · '+r.spread.slots[i].label,'<div class="line"><input class="search" id="find" placeholder="按牌名或编号搜索">'+(d==='t'&&!sign?'<label class="tick"><input id="isReverse" type="checkbox" '+(rev(v)?'checked':'')+'>逆位</label>':'')+'</div><div id="filters" class="choices"></div><div id="cards" class="grid cards"></div>','large',option);
 let suit=need;
 function list(){
  $('#filters').innerHTML=need?'':suitFilters(suit);
  const q=$('#find').value.trim();
  $('#cards').innerHTML=cardGrid(suit,q,sign?'setSign':'place',r.values.filter(x=>x&&x!==v))||empty('没有匹配的牌');
 }
 $('#filters').onclick=e=>{const b=e.target.closest('[data-suit]');if(b){suit=b.dataset.suit;list()}};$('#find').oninput=list;list();
}
function suitFilters(s){
 return d==='l'?'':['','m','w','c','s','p'].map((v,i)=>'<button data-suit="'+v+'" class="'+(s===v?'chosen':'')+'">'+['全部','大阿卡纳','权杖','圣杯','宝剑','星币'][i]+'</button>').join('');
}
function cardGrid(suit,q,action,used=[]){
 return W.cards[d].filter(c=>(!suit||c.suit===suit)&&(!q||String(c.n)===q||(c.name+(W.readIndex[c.id]?.[2][0]||'')+c.en+c.id+c.up+(c.down||'')).toLowerCase().includes(q.toLowerCase()))).map(c=>
 B(action,'<img src="'+face(c.id)+'" loading="lazy" alt=""><span>'+c.name+'</span><small>'+String(c.n).padStart(2,'0')+' · '+esc(c.en)+'</small>',c.id,'','cardTile',used.some(v=>card(v).id===c.id)?'disabled':'')).join('');
}
function empty(t){return '<div class="emptyLine">'+esc(t)+'</div>'}
function guide(){
 main.innerHTML='<section class="widePage"><div class="pageHead"><h1>'+name(d)+'图鉴 <small>'+W.cards[d].length+'</small></h1><input id="find" class="search" placeholder="搜索牌名、编号或牌义"></div><div class="choices" id="filters"></div><div class="grid cards" id="cards"></div><p class="note">'+(d==='t'?'Pamela Colman Smith 绘 · A. E. Waite 释义 · Geldard 扫描版':'Johann Kaspar Hechtel · 1799 年《希望游戏》 · 大英博物馆藏')+'</p></section>';
 let suit='';function show(){$('#filters').innerHTML=suitFilters(suit);$('#cards').innerHTML=cardGrid(suit,$('#find').value.trim(),'detail')||empty('没有匹配的牌')};
 $('#filters').onclick=e=>{const b=e.target.closest('[data-suit]');if(b){suit=b.dataset.suit;show()}};$('#find').oninput=show;show();
}
let filterCat='',filterQ='',filterN='',libraryReload;
function spreadPage(popup=false){
 const options=[...new Set(spreads().map(s=>s.slots.length))].sort((a,b)=>a-b);
 const body='<div class="pageHead">'+(popup?'':'<h1>牌阵库 <small>'+spreads().length+'</small></h1>')+'<div class="line">'+B('importSpread','导入','','Upload','ghost')+B('editor','自定义牌阵','','Plus','solid')+'</div></div><div class="line"><input class="search grow" id="spreadSearch" placeholder="搜索牌阵、别名或牌位…" value="'+esc(filterQ)+'"><select id="nCards" aria-label="牌数"><option value="">全部张数</option>'+options.map(i=>'<option value="'+i+'" '+(filterN==i?'selected':'')+'>'+i+' 张</option>').join('')+'</select></div><div class="choices" id="cats"></div><div id="spreadlist" class="grid spreadlist"></div>';
 if(popup)dialog('spreadPick','选择牌阵',body,'large');else main.innerHTML='<section class="widePage">'+body+'</section>';
 const root=popup?modal:main;
 let categories=[...new Set(['','收藏',...all[d].map(s=>s.cat),'自定义',...(spreads().some(s=>s.cat==='插件')?['插件']:[])])];
 if(!categories.includes(filterCat))filterCat='';
 function refresh(){
   $('#cats',root).innerHTML=categories.map(c=>'<button class="'+(c===filterCat?'chosen':'')+'" data-cat="'+c+'">'+(c||'全部')+'</button>').join('');
   $('#spreadlist',root).innerHTML=spreads().filter(s=>(!filterCat||(filterCat==='收藏'?user.favorites.includes(s.id):s.cat===filterCat))&&(!filterN||s.slots.length===Number(filterN))&&[s.name,s.alias,s.cat,...s.slots.map(t=>t.label)].join('').toLowerCase().includes(filterQ.toLowerCase())).map(s=>'<div class="spreadTile">'+B('use',mini(s)+'<strong>'+esc(s.name)+'</strong><small>'+s.slots.length+' 张 · '+esc(s.cat)+' · '+W.policy(s).title+'</small>',s.id,'','use')+I('favorite','收藏','Star',s.id,user.favorites.includes(s.id)?'fav':'')+I('preview','查看牌位与编辑','Info',s.id,'info')+'</div>').join('')||empty('还没有符合条件的牌阵，可尝试自定义。');
 }
 libraryReload=refresh;
 $('#spreadSearch',root).oninput=e=>{filterQ=e.target.value.trim();refresh()};$('#nCards',root).onchange=e=>{filterN=e.target.value;refresh()};
 $('#cats',root).onclick=e=>{if(e.target.dataset.cat!=null){filterCat=e.target.dataset.cat;refresh()}};refresh();
}
const findSpread=id=>spreads().find(s=>s.id===id);
function preview(s){
 const mine=s.cat==='自定义';
 dialog('preview',s.name,mini(s)+'<p>'+esc(s.info)+'</p>'+(ReviewNotes[s.id]?'<p>'+esc(ReviewNotes[s.id])+'</p>':'')+'<p class="note">'+W.policy(s).title+'　'+esc(W.policy(s).why)+'</p><ol class="labels">'+s.slots.map(p=>'<li>'+esc(p.label)+'</li>').join('')+'</ol>','medium',
 (mine?I('deleteSpread','删除','Trash2',s.id):'')+I('exportSpread','导出','Download',s.id)+B('editor',mine?'编辑':'复制编辑',s.id,'Pencil','ghost')+B('use','使用牌阵',s.id,'Check','solid'));
}
async function useSpread(s,cleanStart=false){
 if(focus==='a')focus='d';
 let r=current(),q=$('#question')?.value??r.q;
 if(r.values.some(Boolean)&&!r.ready&&!(!cleanStart&&focus==='m'&&r.values.length===s.slots.length)&&!confirm('切换牌阵会清空本局已选的牌，继续吗？'))return;
 let next=fresh(d,focus,s,{q:cleanStart||r.ready?'':q,background:cleanStart||r.ready||W.policy(s).mode==='open'?'':r.background,allow:r.allow});
 if(!cleanStart&&focus==='m'&&r.values.length===s.slots.length&&r.values.every((v,i)=>!v||!allowed(next,i)||allowed(next,i)===v[0]))next.values=r.values.slice();
 if(await commit(()=>next,{show:false})){filterCat=filterN=filterQ='';go(focus);return true}
}
let draft,chosen=0;
function editor(s){
 const orig=s||{name:'我的牌阵',slots:['牌位 1','牌位 2','牌位 3']};
 draft=validSpread(orig,d);
 if(!s||s.cat!=='自定义'){draft.id='custom-'+uid();if(s)draft.name+=' · 副本'}
 draft.questionMode=W.policy(orig).mode;draft.cat='自定义';chosen=0;
 dialog('editor','自定义牌阵','<div class="editRow"><input class="grow" aria-label="牌阵名称" id="editName" maxlength="44" value="'+esc(draft.name)+'"><label>张数 <input type="number" id="editN" min="1" max="'+W.cards[d].length+'" value="'+draft.slots.length+'"></label><select id="modeEdit" aria-label="提问方式">'+Object.entries(W.questionModes).map(([v,text])=>'<option value="'+v+'" '+(v===draft.questionMode?'selected':'')+'>'+text+'</option>').join('')+'</select><select id="template" aria-label="快速布局"><option value="keep">保留布局</option><option value="grid">网格</option><option value="line">横排</option><option value="column">竖排</option><option value="circle">环形</option><option value="fan">扇形</option><option value="wheel">中心与外圈</option></select>'+B('arrange','应用布局','','LayoutGrid','ghost')+'</div><div class="creator"><div id="canvas"></div><div class="form" id="slotEdit"></div></div><p class="note">拖动牌位调整位置。选中后可以改名、旋转、调整顺序或叠放。张数和布局修改后点「应用布局」。</p>','large',B('exportDraft','导出','','Download','ghost')+B('saveSpread','保存','','Check','ghost')+B('saveUse','保存并使用','','ArrowRight','solid'));
 $('#modeEdit').onchange=e=>{draft.questionMode=e.target.value};
 refreshDraft();
}
function refreshDraft(){
 const p=draft.slots[chosen];
 $('#slotEdit').innerHTML='<label>牌位顺序<select id="editIndex">'+draft.slots.map((a,i)=>'<option value="'+i+'" '+(i===chosen?'selected':'')+'>'+(i+1)+' · '+esc(a.label)+'</option>').join('')+'</select></label><label>名称<input id="slotLabel" maxlength="55" value="'+esc(p.label)+'"></label><label>位置说明<input id="slotDesc" value="'+esc(p.desc)+'" maxlength="180" placeholder="选填"></label><div class="editRow">'+['x','y','a'].map((k,i)=>'<label>'+['横坐标','纵坐标','角度'][i]+'<input data-axis="'+k+'" type="number" step="'+(i===2?15:.1)+'" value="'+p[k]+'"></label>').join('')+'</div><div class="line">'+I('moveSlot','提前','ArrowUp','-1')+I('moveSlot','后移','ArrowDown','1')+I('rotateSlot','横置','RotateCw')+I('delSlot','删除牌位','Trash2')+I('addSlot','添加牌位','Plus')+'</div>';
 $('#slotLabel').oninput=e=>{p.label=e.target.value;$('#editIndex').selectedOptions[0].textContent=(chosen+1)+' · '+p.label};
 $('#slotDesc').oninput=e=>p.desc=e.target.value;
 $('#editIndex').onchange=e=>{chosen=+e.target.value;refreshDraft()};
 $$('[data-axis]').forEach(el=>el.onchange=()=>{p[el.dataset.axis]=+el.value;refreshDraft()});
 $('#editN').value=draft.slots.length;
 const area=$('#canvas'),g=geometry(draft.slots),styles=layoutStyle(draft.slots);
 const scale=Math.min((area.clientWidth-32)/(g.w+1.9),(area.clientHeight-32)/(g.h+2.6),66);
 area.innerHTML='<div class="diagram" style="width:'+g.w*scale+'px;height:'+g.h*scale+'px">'+styles.map((css,i)=>'<button type="button" data-drag="'+i+'" class="'+(i===chosen?'chosen':'')+'" style="'+css+'">'+(i+1)+'</button>').join('')+'</div>';
 $$('[data-drag]',area).forEach(b=>b.onpointerdown=e=>{
  e.preventDefault();chosen=Number(b.dataset.drag);const p=draft.slots[chosen],x=p.x,y=p.y;
  b.setPointerCapture(e.pointerId);b.style.zIndex=22;
  b.onpointermove=ev=>{
    p.x=+(x+(ev.clientX-e.clientX)/(scale*1.39)).toFixed(2);p.y=+(y+(ev.clientY-e.clientY)/(scale*2.14)).toFixed(2);
    b.style.translate=(ev.clientX-e.clientX)+'px '+(ev.clientY-e.clientY)+'px';
  };
  b.onpointerup=b.onpointercancel=()=>refreshDraft();
 });
}
function arrange(){
 const n=+$('#editN').value,k=$('#template').value;check(Number.isInteger(n)&&n>=1&&n<=W.cards[d].length,'张数超出可用范围');
 const points=layout(k==='keep'||n===1&&k==='wheel'?'grid':k,n);
 draft.slots=points.map((p,i)=>({label:'牌位 '+(i+1),...draft.slots[i],...(k==='keep'&&draft.slots[i]?{}:p)}));
 chosen=Math.min(chosen,n-1);refreshDraft();
}
function saveDraft(){
 if(+$('#editN').value!==draft.slots.length)arrange();
 draft.name=$('#editName').value;draft=validSpread(draft,d);
 DeskSync.stamp(user,'library',[draft.id]);
 user.library=[draft,...user.library.filter(x=>x.id!==draft.id)];save();filterCat='自定义';filterQ=filterN='';
}
function logPage(){
 const chosen=new Set();
 let selecting=false,visible=[];
 main.innerHTML='<section class="widePage historyPage"><div class="pageHead"><h1>占卜记录 <small id="logTotal"></small></h1>'+
  '<input class="search" id="find" aria-label="搜索问题、牌面或笔记" placeholder="搜索问题、牌面或笔记">'+
  '<button type="button" class="ghost" id="manageRecords" aria-pressed="false">批量管理</button></div>'+
  '<div id="batchBar" hidden><label class="tick"><input id="selectAll" type="checkbox"><span></span></label>'+
  '<span class="note" id="chosenCount" role="status"></span><div class="batchActions">'+
  '<button type="button" id="exportSelected" class="solid">'+ic('Download')+'导出所选</button>'+
  '<button type="button" id="deleteSelected" class="ghost danger">'+ic('Trash2')+'删除所选</button>'+
  '<button type="button" id="endSelection">取消</button></div></div><div class="log" id="log"></div></section>';
 const search=$('#find'),list=$('#log'),manage=$('#manageRecords'),bar=$('#batchBar'),allBox=$('#selectAll');
 const selected=()=>user.records.filter(r=>chosen.has(r.uid));
 function sync(){
  const boxes=$$('input[type=checkbox]',list);
  let count=0;
  for(const box of boxes){
   box.checked=chosen.has(box.value);
   if(box.checked)count++;
  }
  allBox.disabled=!boxes.length;
  allBox.indeterminate=count>0&&count<boxes.length;
  allBox.checked=!!boxes.length&&count===boxes.length;
  allBox.nextElementSibling.textContent=search.value.trim()?'全选结果':'全选';
  const hidden=chosen.size-count;
  $('#chosenCount').textContent='已选 '+chosen.size+' 条'+(hidden?'（含其他结果 '+hidden+' 条）':'');
  $('#exportSelected').disabled=$('#deleteSelected').disabled=!chosen.size;
 }
 function refresh(){
  const q=search.value.trim();
  visible=user.records.filter(r=>[r.q,r.background,...(r.choices||[]),r.spread.name,r.note,...r.values.map(title),r.method?MethodUI.meta[r.method][0]:name(r.deck)].join('').includes(q));
  $('#logTotal').textContent=q?visible.length+' / '+user.records.length:user.records.length;
  manage.disabled=!user.records.length;
  manage.textContent=selecting?'清空选择':'批量管理';
  manage.setAttribute('aria-pressed',String(selecting));bar.hidden=!selecting;
  list.innerHTML=visible.map(r=>{
   const preview=r.method?'<span class="methodIcon">'+MethodUI.emblem(r.method)+'</span><div><strong>'+esc(r.q||r.spread.name)+'</strong><small>'+esc(r.spread.name)+' · '+fmt(r.time)+'</small><p>'+esc(r.note||'')+'</p></div>':'<div class="thumbnails">'+r.values.slice(0,3).map(v=>'<img loading="lazy" alt="" class="'+(rev(v)?'reversed':'')+'" src="'+face(v)+'">').join('')+'</div><div><strong>'+esc(r.q||r.spread.name)+'</strong><small>'+esc(name(r.deck)+'　·　'+r.spread.name)+'　·　'+fmt(r.time)+'</small><p>'+esc(r.note||r.values.slice(0,5).map(title).join('　'))+'</p></div>';
   if(selecting)return '<label class="record selectRecord"><input type="checkbox" value="'+esc(r.uid)+'"><span class="logOpen">'+preview+'</span></label>';
   return '<section class="record">'+B('openRecord',preview,r.uid,'','logOpen')+I('deleteRecord','删除记录','Trash2',r.uid)+'</section>';
  }).join('')||empty(q?'没有匹配的记录':'解读完成后会自动保存在这台设备上。');
  if(selecting)sync();
 }
 manage.onclick=()=>{selecting=true;chosen.clear();refresh()};
 $('#endSelection').onclick=()=>{selecting=false;chosen.clear();refresh()};
 list.onchange=e=>{
  const box=e.target;if(!box.matches('input[type=checkbox]'))return;
  if(box.checked)chosen.add(box.value);else chosen.delete(box.value);
  sync();
 };
 allBox.onchange=()=>{
  for(const r of visible)if(allBox.checked)chosen.add(r.uid);else chosen.delete(r.uid);
  sync();
 };
 $('#exportSelected').onclick=()=>exportReadings(selected());
 $('#deleteSelected').onclick=()=>{
  const picked=selected(),hidden=picked.filter(r=>!visible.includes(r)).length;
  if(removeRecords(picked,hidden)){chosen.clear();selecting=false;refresh()}
 };
 search.oninput=refresh;refresh();
}
function removeRecords(records,hidden=0){
 const ids=new Set(records.map(r=>r.uid));
 if(!ids.size)return false;
 const warning=hidden?'其中 '+hidden+' 条不在当前搜索结果中。':'';
 if(!confirm('确定删除这 '+ids.size+' 条占卜记录及其笔记吗？'+warning+'删除后无法撤销。'))return false;
 // Preserve the previous version's suppression list for active tables. Other deletions use syncMarks.
 if(ids.has(sessionReading?.uid))sessionReading=null;
 const active=new Set([...Object.values(room.readings),...Object.values(room.daily)].map(x=>x.uid));
 const omitted=new Set([...(user.omit||[]),...ids]);
 user.omit=[...omitted].filter(id=>active.has(id));
 DeskSync.stamp(user,'records',ids,true);
 user.records=user.records.filter(x=>!ids.has(x.uid));
 save();toast('已删除 '+ids.size+' 条记录');return true;
}
let viewing=null;
function openRecord(v){
 viewing=user.records.find(x=>x.uid===v);if(!viewing){logPage();return}
 dialog('record','占卜记录',report(viewing)+'<label class="form">我的笔记<textarea id="note" maxlength="3500">'+esc(viewing.note)+'</textarea></label>','large',B('save',viewing.method?'导出解读':'导出牌局','','Download','ghost')+B('saveNote','保存笔记','','Check','solid'));
 enhanceReading(modal,viewing);
}

let draftTheme;
function theme(t=activeTheme()){
 const scroll=modalKind==='theme'?$('.dialogbody',modal).scrollTop:0;
 if(modalKind==='theme')close();
 draftTheme=THEME.clean(t);THEME.apply(draftTheme);
 dialog('theme','外观与主题',THEME.controls(draftTheme),'drawer',B('close','取消','','','ghost')+B('saveTheme','保存外观','','Check','solid'),()=>MethodUI.paint(method(),user));
 $('.dialogbody',modal).scrollTop=scroll;
 $$('[data-theme]',modal).forEach(el=>el.oninput=()=>{
  const k=el.dataset.theme;
  if(k==='mode'){const p=el.value==='light'?THEME.light:THEME.standard;return theme({...draftTheme,...Object.fromEntries(['base','panel','text','muted','overlay','accent'].map(k=>[k,p[k]])),mode:el.value})}
  if(k==='wall'&&el.value==='photo'&&!draftTheme.src){el.value=draftTheme.wall;return act('wallpaper')}
  draftTheme[k]=el.type==='range'?+el.value:el.value;
  THEME.apply(draftTheme);
  if(el.type==='range')el.nextElementSibling.textContent=el.value;
  if(el.type==='color')el.nextElementSibling.value=el.value;
 });
 $$('[data-hex]',modal).forEach(el=>el.oninput=()=>{
   if(/^#[a-f0-9]{6}$/i.test(el.value)){draftTheme[el.dataset.hex]=el.value;el.previousElementSibling.value=el.value;THEME.apply(draftTheme)}
 });
}
let backDraft;
function backLibrary(t=user.back){
 backDraft=BACKS.normalize(t);
 BACKS.apply(backDraft);
 const presets=[...BACKS.options];if(backDraft.photo)presets.push(['custom','我的图片']);
 const body='<div class="backgrid">'+presets.map(([key,label])=>B('chooseBack','<div class="surface">'+BACKS.picture(key)+'</div><span>'+label+'</span>',key,'',backDraft.key===key?'picked':'')).join('')+'</div>'+
 (backDraft.key==='custom'?'<div class="form"><div class="line"><label>图片适配<select id="backFit">'+['cover','contain','stretch'].map((n,i)=>'<option value="'+n+'" '+(backDraft.fit===n?'selected':'')+'>'+['铺满','完整显示','拉伸'][i]+'</option>').join('')+'</select></label>'+B('forgetBack','移除图片','','Trash2','ghost')+'</div><label>水平位置<input type="range" id="bx" value="'+backDraft.x+'"></label><label>垂直位置<input type="range" id="by" value="'+backDraft.y+'"></label></div>':'')+
 '<p class="note">两副牌共用此卡背，仅保存在本设备。可选择 5 MB 以内的 JPEG、PNG、WebP 或 GIF 图片。</p>';
 dialog('backs','卡背库',body,'medium',B('uploadBack','上传图片','','Upload','ghost')+B('saveBack','使用卡背','','Check','solid'),()=>{BACKS.apply(user.back);if(page==='d'||page==='a')desk()});
 BACKS.apply(backDraft);
 if(backDraft.key==='custom'){
  $('#backFit').onchange=e=>{backDraft.fit=e.target.value;BACKS.apply(backDraft)};
  for(const k of ['x','y'])$('#b'+k).oninput=e=>{backDraft[k]=+e.target.value;BACKS.apply(backDraft)};
 }
}
async function desktopCall(path,params=''){
 check(admin,'请在 Windows 电脑版设置中使用此功能');
 const reply=await api(path,typeof params==='string'?params:JSON.stringify(params));
 check(!reply.error,reply.error);
 return reply;
}
let widgetWindow=null,widgetKey='',widgetData;
window.addEventListener('pagehide',()=>widgetWindow?.close());
function openWidget(){
 if(widgetWindow&&!widgetWindow.closed){widgetWindow.focus();return}
 widgetWindow=window.open('widget.html','_blank','popup=yes,width=376,height=590,resizable=yes');
 check(widgetWindow,'请允许弹出窗口后再打开今日牌小组件。');
}
window.addEventListener('message',async e=>{
 if(!widgetWindow||e.source!==widgetWindow||e.origin!==location.origin||!['read','draw'].includes(e.data?.widget)||!['l','t'].includes(e.data.deck))return;
 const key=e.data.deck+'a';
 if(e.data.widget==='draw'&&!busy&&!complete(current(room,key))){
  if(await commit(t=>draw(t,0),{key,keep:true,show:page==='a'&&key===sid(),background:true}))remember(current(room,key));
 }
 const r=current(room,key),v=r.values[0];
 const colors=Object.fromEntries(['--panel','--base','--text','--ink','--muted','--accent'].map(k=>[k,document.documentElement.style.getPropertyValue(k)]));
 const sig=[r.uid,r.time,today,v].join('/');
 if(sig!==widgetKey){
  const story=v?interpret(r):null;
  widgetData={daily:true,deck:r.deck,date:today,face:v?face(v):'',title:v?title(v):'',reversed:rev(v),brief:story?.basic.rows[0].text,paragraphs:story?.paragraphs};
  widgetKey=sig;
 }
 if(!widgetWindow.closed)widgetWindow.postMessage({...widgetData,colors},location.origin);
});
function plugins(){
 const list=user.extensions.map(x=>'<section class="plugin"><h3>'+esc(x.name)+' <small>v'+esc(x.version)+'</small></h3>'+
 '<p class="note">'+esc(x.description)+'</p><p>'+x.spreads.length+' 副牌阵'+(x.theme?' · 1 套主题':'')+'</p>'+
 '<div class="line">'+B('togglePlugin',x.enabled?'停用':'启用',x.id,x.enabled?'EyeOff':'Eye',x.enabled?'ghost':'solid')+
 (x.theme&&x.enabled?B('pluginTheme','预览主题',x.id,'Palette','ghost'):'')+
 (x.enabled&&x.spreads.length?B('pluginList','查看牌阵',x.id,'Layers','ghost'):'')+
 I('removePlugin','移除插件','Trash2',x.id)+'</div></section>').join('');
 dialog('plugins','插件中心','<div class="form"><p class="note">从 JSON 文件安装牌阵和主题。启用后可在牌阵库的「插件」分类中找到相应牌阵。只读取数据，不执行脚本。</p>'+
 '<div class="line">'+B('pluginImport','导入插件','','Upload','solid')+B('pluginSample','下载示例','','Download','ghost')+'</div>'+
 (list||'<div class="emptyLine">还没有安装插件</div>')+
 (!user.extensions.some(x=>x.id===Extensions.example.id)?'<div class="plugin"><h3>试试「每周回看」</h3><p class="note">含韦特塔罗和雷诺曼各一副牌阵，以及暮紫色主题。</p>'+B('pluginAdd','安装示例','','Plus','ghost')+'</div>':'')+'</div>','medium',B('settings','返回设置','','ArrowLeft','ghost'));
}
async function installPlugin(data){
 const pack=Extensions.parse(data);
 if(user.extensions.some(x=>x.id===pack.id)&&!confirm('替换同 ID 的插件「'+pack.id+'」吗？'))return;
 user.extensions=[pack,...user.extensions.filter(x=>x.id!==pack.id)];
 await save();plugins();if(page==='spreads'||page==='start')render();
}
let syncConf={},syncMessage='',syncBusy=false;
function showSync(){
 const cfg=syncConf,configured=!!cfg.configured;
 dialog('sync','多电脑同步','<div class="form syncForm"><p class="note">使用同一个 HTTPS WebDAV 目录和同步口令，合并最近 300 条记录及笔记、自建牌阵和收藏。删除也会同步。外观、插件和当前牌桌留在本机。</p>'+
 (configured?'<div class="plugin"><b>已连接</b><p class="note">'+esc(cfg.login)+' · '+esc(cfg.url)+'</p><label class="tick"><input type="checkbox" id="syncAuto" '+(cfg.auto?'checked':'')+'>启动时及每 2 分钟自动同步</label><div class="line">'+B('syncNow','立即同步','','RefreshCw','solid')+B('syncClear','断开连接','','Unplug','ghost')+'</div></div>':'')+
 '<p class="note accent" role="status" id="syncStatus">'+esc(syncMessage)+'</p><details '+(configured?'':'open')+'><summary>'+(configured?'更换连接':'连接 WebDAV')+'</summary><div class="form">'+
 '<label>已有的 WebDAV 目录<input id="syncURL" type="url" placeholder="https://dav.example.com/Divination/" autocomplete="off" value="'+esc(cfg.url)+'"></label>'+
 '<label>用户名<input id="syncName" autocomplete="off" value="'+esc(cfg.login)+'"></label>'+
 '<label>应用密码<input id="syncPassword" type="password" autocomplete="new-password"></label>'+
 '<label>独立同步口令<input id="syncPhrase" type="password" autocomplete="new-password" placeholder="至少 12 位，多台电脑保持一致"></label>'+
 '<p class="note">同步内容会在本机加密，口令遗失后无法从云端恢复。测试只读取远端文件。保存后点「立即同步」才会上传。首次同步前建议导出备份。</p>'+
 B('syncSetup','测试并保存','','Check','solid')+'</div></details></div>','medium',B('settings','返回设置','','ArrowLeft','ghost'));
 if(configured)$('#syncAuto').onchange=e=>syncAction('auto',e.target.checked);
 syncLock(syncBusy);
}
function syncLock(b){
 $$('.syncForm button,.syncForm input').forEach(el=>el.disabled=b);
}
function syncStatusText(text){
 syncMessage=text;
 if($('#syncStatus'))$('#syncStatus').textContent=text;
}
async function syncAction(task,on=false){
 if(syncBusy)return;
 if(task==='clear'&&!confirm('断开并移除本机的同步凭据？已保存的记录和远端文件会保留。'))return;
 syncBusy=true;syncLock(true);
 try{
  if(task==='now'){
   syncStatusText('正在核对两端的记录…');
   const msg=await DeskSync.run(desktopCall,user,async next=>{
    check(!['record','editor','entry'].includes(modalKind)&&!$('#batchBar:not([hidden])'),'正在编辑或多选，请操作完再同步。');
    const previous={records:user.records,favorites:user.favorites,library:user.library,syncMarks:user.syncMarks};
    Object.assign(user,next);delete user.schema;
    if(!await save(true)){Object.assign(user,previous);throw Error('保存失败，已保留原记录。')}
    if(['history','spreads','start'].includes(page))render();
   });
   syncStatusText(msg+' '+fmt(Date.now()));
   return;
  }
  if(task==='setup'){
   syncStatusText('正在测试 WebDAV 并核对口令…');
   await DeskSync.configure(desktopCall,{url:$('#syncURL').value.trim(),login:$('#syncName').value.trim(),password:$('#syncPassword').value,auto:false},$('#syncPhrase').value);
   syncStatusText('配置已保存。点「立即同步」开始第一次合并。');
  }else if(task==='clear'){await desktopCall('sync/clear');syncStatusText('连接已断开。')}
  else if(task==='auto'){await desktopCall('sync/auto',on?'on':'off');syncStatusText(on?'已开启自动同步。':'已关闭自动同步。')}
  syncConf=await desktopCall('sync/status');
  if(task==='boot'&&syncConf.auto)setTimeout(autoSync,1500);
  if(modalKind==='sync'&&task!=='boot')showSync();
 }catch(e){syncStatusText(e.message);if(task==='auto'&&$('#syncAuto'))$('#syncAuto').checked=!!syncConf.auto}
 finally{syncBusy=false;syncLock(false)}
}
function autoSync(){
 if(syncConf.auto&&!modal.open&&!$('.shareSheet')&&!$('#batchBar:not([hidden])')&&!busy)syncAction('now');
}
let installMessage='',staging=false,queued=false;
function displayInstall(){
 const status=$('#installMessage'),button=$('#stageUpdate');
 if($('#cancelUpdate'))$('#cancelUpdate').hidden=!(queued||staging);
 if(status)status.textContent=installMessage;
 if(button){
  button.disabled=staging;
  button.hidden=!admin||!upd?.newer||upd.source!=='正式发布'||user.repo!=='BioPeach/Divination'||queued;
 }
}
async function stageRelease(){
 if(staging||queued||!admin||!upd?.newer||upd.source!=='正式发布'||user.repo!=='BioPeach/Divination')return;
 staging=true;installMessage='正在下载并校验 Windows 正式版…';displayInstall();
 try{
  const data=await desktopCall('update/stage',upd.version);
  if(!data.ready)return;
  queued=true;
  installMessage='已校验 '+data.version+'。退出程序后安装，下次打开生效。';
 }catch(e){installMessage=e.message}
 finally{staging=false;displayInstall()}
}

function helpContent(key){
 const row=READING_GUIDE.find(x=>x[0]===key)||READING_GUIDE[0];
 return row.slice(2).map(p=>'<p>'+esc(p)+'</p>').join('');
}
function helpPanel(){
 const key=method();
 return '<details class="readingHelp"><summary>使用说明<span>按方式查看操作步骤</span></summary>'+
  '<select aria-label="选择使用说明" id="helpTopic">'+READING_GUIDE.map(([id,title])=>'<option value="'+id+'" '+(id===key?'selected':'')+'>'+esc(title)+'</option>').join('')+'</select>'+
  '<div id="helpText" aria-live="polite">'+helpContent(key)+'</div></details>';
}
function settings(){
 dialog('settings','设置','<div class="form"><div class="brandRow"><img src="wheel.svg" width="52" alt="命运之轮"><div><h2>占卜</h2><p class="note">版本 '+esc(BUILD.version)+'　·　'+(admin?'电脑端':guest?'联动端':'独立端')+'</p></div></div>'+
 helpPanel()+'<div class="line">'+(other?'':B('backs','卡背库','','Layers','solid'))+B('theme','外观与主题','','Palette','ghost')+'</div>'+
 '<h3>同步与组件</h3><div class="prefLinks">'+B('syncPanel','多电脑同步','','RefreshCw','ghost')+(other?'':B('plugins','插件中心','','LayoutGrid','ghost')+B('widget','桌面小组件','','CalendarDays','ghost'))+'</div>'+
 (other?'<p class="note">当前方式独立使用。切换至韦特塔罗或雷诺曼可使用牌桌联动和今日牌组件。</p>':'<p class="note">桌面小组件可单独显示今日牌。使用时请保持主窗口打开，可以最小化。</p><h3>抽牌偏好</h3><label class="line between">每次洗牌次数<select id="cuts">'+[1,2,3,4,5,6,7].map(k=>'<option '+(+user.cuts===k?'selected':'')+'>'+k+'</option>').join('')+'</select></label><label class="tick"><input type="checkbox" id="allow" '+(user.allow?'checked':'')+'>新牌局默认启用塔罗逆位</label>')+
 '<h3>版本更新</h3><label>公开 GitHub 仓库<input id="repo" autocomplete="off" placeholder="所有者/仓库名" value="'+esc(user.repo)+'"></label>'+
 '<label class="tick"><input type="checkbox" id="autoUpdate" '+(user.auto?'checked':'')+'>启动时和每 6 小时自动检查</label>'+
 (admin?'<label class="tick"><input type="checkbox" id="autoInstall" '+(user.autoInstall?'checked':'')+'>自动下载并在退出时安装正式版</label><p class="note">仅支持官方仓库。安装前核对版本与 SHA-256，保留上一版程序和本机资料。</p>':'')+
 '<p id="update" class="note"></p><div class="line">'+B('checkUpdate','检查更新','','RefreshCw','ghost')+'<button type="button" id="stageUpdate" class="solid" hidden>下载并在退出时安装</button><button type="button" id="cancelUpdate" hidden>取消安装</button></div><p id="installMessage" class="note"></p>'+
 '<h3>本机资料</h3><p class="note">备份包括记录、自建牌阵、收藏和外观。连接凭证不会导出。</p><div class="line">'+B('backup','导出备份','','Download','ghost')+B('restore','导入备份','','Upload','ghost')+'</div>'+B('sources','资料核对与开源说明','','Info','ghost')+'</div>','',B('close','取消','','','ghost')+B('saveSettings','保存设置','','Check','solid'));updateStatus();
 $('#helpTopic').onchange=e=>{$('#helpText').innerHTML=helpContent(e.target.value)};
 $('#stageUpdate').onclick=stageRelease;
 $('#cancelUpdate').onclick=async()=>{
  try{
   await desktopCall('update/cancel');queued=false;installMessage='本次安装已取消，自动安装已关闭。';
   user.autoInstall=false;await save();
   if($('#autoInstall'))$('#autoInstall').checked=false;
   displayInstall();
  }catch(e){toast(e.message)}
 };
 if(admin){
  const allowed=()=>{const ok=$('#autoUpdate').checked&&$('#repo').value.trim()==='BioPeach/Divination';$('#autoInstall').disabled=!ok;if(!ok)$('#autoInstall').checked=false};
  $('#autoUpdate').onchange=allowed;$('#repo').oninput=allowed;allowed();
 }
 displayInstall();
}
function updateStatus(msg){
 const box=$('#update');if(!box)return;
 box.innerHTML=esc(msg||(!user.repo?'填写仓库后，检查正式发布和默认分支的 version.json。':!upd?'可检查版本':(upd.newer?'发现新版本 '+upd.version:'已是最新版本')+' · '+upd.source+' · '+updateTime))+
 (!msg&&upd?.newer?'　<a target="_blank" rel="noopener noreferrer" href="'+esc(upd.url)+'">查看版本 ↗</a>':'');
}
function saveOptions(){
 const repo=W.repoName($('#repo').value);
 if(repo!==user.repo)upd=null;
 const autoInstall=!!$('#autoInstall')?.checked;
 if(admin&&(user.autoInstall&&!autoInstall||repo!==user.repo)){queued=false;installMessage='';desktopCall('update/cancel').catch(e=>toast(e.message))}
 Object.assign(user,{repo,repoConfigured:true,autoInstall,cuts:$('#cuts')?+$('#cuts').value:user.cuts,auto:$('#autoUpdate').checked,allow:$('#allow')?.checked??user.allow});save();
}
let updating=0;
async function checkVersion(force=false){
 const repo=user.repo;if(!repo||(!force&&!user.auto))return;
 const id=++updating;
 updateStatus('正在检查…');
 try{
  const data=await W.updates(repo,BUILD.version);
  if(id!==updating||user.repo!==repo)return;
  upd=data;updateTime=fmt(Date.now());updateStatus();nav();displayInstall();if(user.autoInstall&&user.auto)stageRelease();
  if(upd.newer)toast('发现占卜 '+upd.version+'，可在设置中查看');
 }catch(e){if(id===updating&&user.repo===repo){updateStatus(e.message);if(force)toast(e.message)}}
}
function sources(){
 const licenses=['tarot-json','obsidian-tarot-practice','lenormand','lenormand-cross','arcanite','fateguide','lucide','qrcode'];
 dialog('sources','资料核对与开源说明','<div class="sources"><h3>十种占卜方式</h3><p>默认韦特塔罗。塔罗和雷诺曼共 114 张牌、134 副牌阵。韦特塔罗 78 张，分正逆位，共 156 种释义、118 副牌阵。雷诺曼 36 张，16 副牌阵，按牌序与位置组合解读。</p><h3>资料核对</h3><p>本次逐牌复核，塔罗每张有 41 至 44 个站点，雷诺曼每张有 54 至 55 个。八种新增方法共整理 701 篇资料，每种按整套方法统计。各站可能使用同一原典。阵式改编与同名异版另行区分，不按网页数量表决。</p><p>四柱和紫微以历法排盘，周易取经文，六十甲子签读签诗，西洋占星依星历计算。基珀按传统序号，卢恩用 24 枚古弗萨克符号，潮汐花园为原创神谕卡。各自的读法和局限见解读末尾。</p><p>塔罗先按正逆位查韦特正文，缺项再查补释。雷诺曼结合早期牌图和专门教材核对意象与牌序。排法优先核对作者阵图和出版方手册。简义和长文按同一版本、同一牌位解释。</p><h3>开源协议与源码</h3><p>占卜的自有代码按 <a target="_blank" rel="noopener noreferrer" href="AGPL-3.0.txt">GNU AGPL v3.0（仅此版本）</a> 发布。<a target="_blank" rel="noopener noreferrer" href="https://github.com/'+esc(BUILD.repo||'BioPeach/Divination')+'/tree/v'+esc(BUILD.version)+'">查看本版源码 ↗</a></p><h3>牌图与组件许可</h3><p>韦特塔罗由 A. E. Waite 构思、Pamela Colman Smith 绘制，使用 TarotCards 收录的 Geldard 版扫描。雷诺曼采用 lenormand-json 收录的《希望游戏》历史牌图。</p><p>排盘所用 iztro、lunar-typescript、Astronomy Engine 的 MIT 许可随离线模块保留。神谕卡、符石与基珀图形为本项目绘制。</p>'+
  licenses.map(k=>'<p><a target="_blank" rel="noopener noreferrer" href="vendor/'+k+'-LICENSE.txt">'+k+' ↗</a></p>').join('')+'</div>');
}
function pairingHtml(data){
 const url=data.address+'#join='+data.code;
 let q=qrcode(0,'M');q.addData(url);q.make();
 return '<div class="pair"><img alt="手机配对二维码" src="'+q.createDataURL(7,4*7)+'"><h3>用手机相机扫码</h3><p>也可在手机浏览器打开</p><code>'+esc(data.address)+'</code><p>一次性配对码　<b>'+esc(data.code)+'</b></p><p class="note">五分钟内有效。请使用可信的同一局域网，允许本程序访问 Windows 专用网络。局域网连接使用 HTTP。</p></div>';
}
async function link(){
 if(!isHosted)return dialog('link','设备联动','<p>当前是独立版。启动电脑上的「占卜.exe」，点击设备联动，手机扫码即可进入同一局。</p>');
 if(guest)return dialog('link','设备联动','<p>'+(linked?conn?'正在与电脑共享当前牌桌和今日运势。':'暂时无法连接电脑。请检查 Wi-Fi，或退出联动独立使用。':'当前独立使用。')+'个人外观和笔记只存在本机。</p>','',linked?B('leave','退出联动','','Unplug','ghost'):B('enterPin','输入配对码','','KeyRound','solid'));
 const data=await api('links');
 dialog('link','设备联动','<div class="form"><p>手机与电脑连接同一 Wi-Fi 后，可以一起选牌阵、抽牌和解牌。联动会共享桌上的问题、背景、选项、两套牌的当前牌局和今日牌，个人笔记与设置各自保留。</p>'+
 (data.ips.length?'<label>本机局域网地址<select id="ip">'+data.ips.map(ip=>'<option '+(data.address.includes(ip+':')?'selected':'')+'>'+esc(ip)+'</option>').join('')+'</select></label>':'<p>还未检测到局域网地址。请连接 Wi-Fi 或有线网络后重新打开。</p>')+
 '<div id="pairBox">'+(data.paired?'<p class="accent">已授权一台设备。重新配对会撤销旧连接。</p>':data.code?pairingHtml(data):'<p class="note">只在可信网络开启，退出桌面应用后自动关闭。手机端可在浏览器收藏此地址。</p>')+'</div></div>','',
 (data.address?B('disable','关闭联动','','Unplug','ghost'):'')+(data.ips.length?B('enable',data.address?'重新配对':'开启联动','','Wifi','solid'):''));
}
function pairForm(msg=''){
 dialog('pair','连接占卜','<div class="form"><p>'+esc(msg||'请输入电脑「设备联动」中显示的配对码。')+'</p><input id="pin" inputmode="numeric" maxlength="8" autocomplete="one-time-code" placeholder="8 位配对码"></div>','',B('local','独立使用','','','ghost')+B('pair','连接','','Wifi','solid'));
}
async function join(pin){
 check(/^\d{8}$/.test(pin),'请输入八位配对码');
 try{
 const data=await api('pair','',pin);token=data.token;sessionStorage.setItem('guest',token);linked=true;
 lastRev=-1;receive(await api('room'));[d,focus]=room.active;page=focus;close();render();toast('已连接电脑');
 }catch{pairForm('配对码无效或已过期，请重新开启配对。')}
}
async function act(action,v='',el=null){
 const r=other?(sessionReading||{ready:true}):page==='start'?{ready:true}:current();
 if(!other&&!r.ready&&(action==='read'||focus==='d'&&(['draw','take','fill','shuffle'].includes(action)||action==='slot'&&!r.values[+v]))){
   const field=$('#question');
   try{W.requireQuestion(r.spread,field?.value??r.q)}catch(e){if(modal.open)close();field?.focus();toast(e.message);return}
 }
 switch(action){
 case 'context':detailContext();break;
 case 'saveContext':{const data=contextData();await commit(t=>{t.background=data.background;t.choices=data.choices});break}
 case 'again':go('method');break;
 case 'go':
   if(other){go(v==='start'?'method':v);break}
   if(v==='start'||(['d','m'].includes(v)&&page==='start')){
    focus=v==='m'?'m':'d';go('start');
   }else go(v);
   break;
 case 'startMode':focus=v;render();break;
 case 'startWith':
   if(v==='daily-draw'&&focus==='d')go('a');
   else if(await useSpread(all[d].find(x=>x.id===v),true)&&focus==='m')entry();
   break;
 case 'startInput':focus='m';entry();break;
 case 'resume':[d,focus]=room.active;go(focus);break;
 case 'close':close();break;
 case 'deck':dialog('deck','切换占卜方式',MethodUI.menu(method(),B),'large');break;
 case 'chooseDeck':{
   check(Object.hasOwn(MethodUI.meta,v));close();
   const wasOther=!!other;
   if(method()!==v)sessionReading=null;
   other=MethodUI.extra(v)?v:'';
   filterCat=filterQ=filterN='';zoom=1;
   if(other)go('method');
   else{d=v;if(wasOther){focus='d';go('start')}else render()}
   break
 }
 case 'positions':dialog('positions','牌位顺序','<div class="posList">'+r.spread.slots.map((p,i)=>B('slot','<b>'+(i+1)+'</b> '+esc(p.label)+'<span>'+title(r.values[i])+'</span>',i)).join('')+'</div>');break;
 case 'zoom':zoom=Math.min(5,Math.max(1,zoom+Number(v)*.5));render();break;
 case 'inspire':{const field=$('#question'),qs=['这件事从过去到现在，有什么变化？','这段关系中，我需要留意什么？','怎样看待工作中出现的新机会？','我现在忽略了哪些选择？','下一步我可以先做什么？'];let q=qs[W.rand(qs.length)];if(field.value===q)q=qs[(qs.indexOf(q)+1)%qs.length];field.value=q;field.dispatchEvent(new Event('input'));break}
 case 'spreadPick':spreadPage(true);break;
 case 'reverse':await commit(t=>{t.allow=!t.allow});if(r.values.some(Boolean))toast('正逆位设置仅作用于余牌');break;
 case 'shuffle':if(await commit(t=>{for(let i=0;i<user.cuts;i++)t.pool=W.shuffle(t.pool);const cut=W.rand(t.pool.length);t.pool=t.pool.slice(cut).concat(t.pool.slice(0,cut));t.turn++})){ $('.board').classList.add('deal');toast((r.values.some(Boolean)?'余牌':'牌组')+'已洗 '+user.cuts+' 次并切牌')}break;
 case 'draw':pool();break;
 case 'take':if(await commit(t=>draw(t,t.values.indexOf(null),+v),{keep:true}))pool();break;
 case 'daily':if(!complete(r)&&await commit(t=>draw(t,0)))showReport();break;
 case 'fill':if(v==='pick'){pool();break}await commit(t=>t.values.forEach((x,i)=>{if(!x)draw(t,i)}));break;
 case 'slot':{
  const val=r.values[+v];
  if(focus==='m')picker(+v);
  else if(val)detail(val);
  else if(page==='a')await act('daily');
  else await commit(t=>draw(t,+v));break}
 case 'sign':picker(0,true);break;
 case 'setSign':case 'noSign':await commit(t=>{t.sign=v;resetPool(t)});break;
 case 'read':check(complete(r),'请先补齐 '+r.values.filter(x=>!x).length+' 张牌面');if(await commit(t=>{t.ready=true;t.time=Date.now()}))showReport();break;
 case 'report':showReport();break;
 case 'new':case 'clear':if(!r.ready&&r.values.some(Boolean)&&!confirm('确认清空当前牌面？'))return;zoom=1;await commit(t=>fresh(d,focus,t.spread,{allow:user.allow,q:action==='clear'?t.q:'',background:action==='clear'?t.background:'',choices:action==='clear'?t.choices:[]}));window.scrollTo(0,0);break;
 case 'continue':await commit(t=>{const next=fresh('t','d',all.t.find(x=>x.id==='waite35'),{q:t.q,background:t.background,allow:t.allow});next.pool=W.shuffle(t.pool).slice(0,35);next.continuation=true;return next});window.scrollTo(0,0);break;
 case 'entry':entry();break;
 case 'applyEntry':await applyEntry(v==='read');break;
 case 'place':case 'removeSlot':{
   const value=v?v+($('#isReverse')?.checked?'-':''):null;
   await commit(t=>{t.values[pickIndex]=value;t.ready=false;t.uid=uid();t.time=0});break}
 case 'favorite':DeskSync.stamp(user,'favorites',[v],user.favorites.includes(v));user.favorites=user.favorites.includes(v)?user.favorites.filter(x=>x!==v):[v,...user.favorites];save();libraryReload();break;
 case 'use':await useSpread(findSpread(v));break;
 case 'preview':preview(findSpread(v));break;
 case 'editor':editor(findSpread(v));break;
 case 'arrange':arrange();break;
 case 'rotateSlot':draft.slots[chosen].a=(draft.slots[chosen].a+90)%360;refreshDraft();break;
 case 'moveSlot':{let j=chosen+Number(v);if(j<0||j>=draft.slots.length)return;[draft.slots[j],draft.slots[chosen]]=[draft.slots[chosen],draft.slots[j]];chosen=j;refreshDraft();break}
 case 'delSlot':check(draft.slots.length>1,'至少保留一个牌位');draft.slots.splice(chosen,1);chosen=Math.max(0,chosen-1);refreshDraft();break;
 case 'addSlot':{check(draft.slots.length<W.cards[d].length,'已达到这副牌的上限');let m=draft.slots.at(-1);draft.slots.push({x:m.x+1,y:m.y,a:0,label:'牌位 '+(draft.slots.length+1)});chosen=draft.slots.length-1;refreshDraft();break}
 case 'exportSpread':download(findSpread(v).name+'.json',findSpread(v));break;
 case 'exportDraft':download('牌阵.json',validSpread({...draft,name:$('#editName').value},d));break;
 case 'saveUse':saveDraft();await useSpread(draft);break;
 case 'saveSpread':saveDraft();close();go('spreads');break;
 case 'deleteSpread':if(confirm('删除这个自定义牌阵？')){DeskSync.stamp(user,'library',[v],true);user.library=user.library.filter(x=>x.id!==v);save();close();go('spreads')}break;
 case 'importSpread':upload(obj=>{const rows=W.imported(obj,d);DeskSync.stamp(user,'library',rows.map(s=>s.id));user.library.unshift(...rows);save();filterCat='自定义';filterN=filterQ='';d=rows[0].deck;close();go('spreads');toast('已导入 '+rows.length+' 个牌阵')});break;
 case 'detail':detail(v);break;
 case 'openRecord':openRecord(v);break;
 case 'deleteRecord':if(removeRecords(user.records.filter(x=>x.uid===v)))$('#find').oninput();break;
 case 'saveNote':viewing.note=$('#note').value;DeskSync.stamp(user,'records',[viewing.uid]);save();close();render();toast('笔记已保存');break;
 case 'save':case 'copy':{
   const reading=modalKind==='record'?{...viewing,note:$('#note').value}:{...r,note:user.records.find(x=>x.uid===r.uid)?.note};
   exportReadings([reading]);break
 }
 case 'link':await link();break;
 case 'enable':{const ip=$('#ip').value;await api('enable',ip);await link();break}
 case 'disable':await api('disable','');close();online=listening=false;syncStatus();toast('联动已关闭');break;
 case 'leave':case 'local':linked=online=listening=false;sessionStorage.removeItem('guest');token='';restoreRoom();close();render();break;
 case 'enterPin':pairForm();break;
 case 'pair':await join($('#pin').value.trim());break;
 case 'backs':backLibrary();break;
 case 'chooseBack':backLibrary({...backDraft,key:v});break;
 case 'forgetBack':backLibrary({key:'eye'});break;
 case 'uploadBack':upload(photo=>{backLibrary({photo,key:'custom'});$('.dialogbody',modal).scrollTop=modal.scrollHeight},true);break;
 case 'saveBack':user.back=BACKS.normalize(backDraft);await save();close();toast('已保存卡背');break;
 case 'theme':theme();break;
 case 'preset':theme({...THEME.standard,...THEME.presets[v],src:draftTheme.src});break;
 case 'clearPhoto':theme({...draftTheme,src:'',wall:'mountain'});break;
 case 'wallpaper':upload(src=>theme({...draftTheme,src,wall:'photo'}),true);break;
 case 'themeIn':upload(async t=>{check(t&&t.base,'主题文件无效');const art=await prepareArtwork({theme:t});check(!t.src||art.theme.src,'主题中的图片无法读取');theme(art.theme)});break;
 case 'themeOut':download('占卜-我的主题.json',draftTheme);break;
 case 'themeReset':theme(method()==='t'?THEME.standard:MethodUI.palette(method(),{theme:user.theme}));break;
 case 'saveTheme':{
   const clean=THEME.clean(draftTheme);
   if(method()==='t')user.theme=clean;
   else{
    const themes={...user.methodThemes,[method()]:clean};
    check(JSON.stringify(themes).length<8200000,'主题图片总大小过大，请先更换较小的壁纸');
    user.methodThemes=themes;
   }
   await save();close();toast('已保存当前方式的外观');break
 }
 case 'settings':settings();break;
 case 'widget':openWidget();break;
 case 'plugins':plugins();break;
 case 'pluginAdd':await installPlugin(Extensions.example);break;
 case 'pluginSample':download('占卜-插件示例.json',Extensions.example);break;
 case 'pluginImport':upload(installPlugin);break;
 case 'pluginList':{const x=user.extensions.find(x=>x.id===v);d=x.spreads[0].deck;filterN=filterQ='';filterCat='插件';close();go('spreads');break}
 case 'pluginTheme':theme(user.extensions.find(x=>x.id===v).theme);break;
 case 'togglePlugin':case 'removePlugin':{
   const x=user.extensions.find(x=>x.id===v);
   if(action==='removePlugin'){
    if(!confirm('移除插件「'+x.name+'」？已有牌局会保留。'))break;
    user.extensions=user.extensions.filter(y=>y.id!==v);
   }else x.enabled=!x.enabled;
   await save();plugins();if(page==='spreads'||page==='start')render();break
 }
 case 'syncPanel':if(admin){showSync();await syncAction('refresh')}else dialog('sync','多电脑同步','<p>请在各台 Windows 电脑上打开「设置 → 多电脑同步」，填入同一 WebDAV 目录和同步口令。手机可用「设备联动」参与当前牌局。</p>','',B('settings','返回设置','','ArrowLeft','ghost'));break;
 case 'syncSetup':await syncAction('setup');break;
 case 'syncClear':await syncAction('clear');break;
 case 'syncNow':await syncAction('now');break;
 case 'saveSettings':saveOptions();close();nav();checkVersion();toast('设置已保存');break;
 case 'checkUpdate':saveOptions();check(user.repo,'请先填写仓库地址');await checkVersion(true);break;
 case 'sources':sources();break;
 case 'backup':download('占卜-备份-'+today+'.json',{...user,repo:undefined,autoInstall:undefined,schema:1});break;
 case 'restore':upload(async obj=>{
   check(obj?.schema===1&&Array.isArray(obj.records)&&Array.isArray(obj.library),'不是占卜备份');
   const records=obj.records.slice(0,300).map(x=>W.validateReading(x,true)),library=obj.library.map(s=>validSpread(s,s.deck));
   if(!confirm('备份将合并到本机记录和牌阵，并恢复备份外观，继续吗？'))return;
   const art=await prepareArtwork(obj);
   DeskSync.stamp(user,'records',records.map(x=>x.uid));DeskSync.stamp(user,'library',library.map(x=>x.id));
   user.omit=(user.omit||[]).filter(id=>!records.some(r=>r.uid===id));
   user.extensions=[...new Map([...Extensions.load(obj.extensions),...user.extensions].map(x=>[x.id,x])).values()];
   user.records=[...new Map([...records,...user.records].map(x=>[x.uid,x])).values()].sort((a,b)=>b.time-a.time).slice(0,300);
   user.library=[...new Map([...library,...user.library].map(x=>[x.id,x])).values()];
   user.favorites=[...new Set([...user.favorites,...(obj.favorites||[]).filter(x=>typeof x==='string')])];
   DeskSync.stamp(user,'favorites',user.favorites);
   user.methodThemes=await safeThemes(obj.methodThemes);user.back=art.back;BACKS.apply(user.back);user.theme=art.theme;user.cuts=Math.max(1,Math.min(7,+obj.cuts||3));user.allow=obj.allow!==false;
   THEME.apply(user.theme);save();close();render();toast('已导入备份');
 });break;
 }
}
document.addEventListener('click',e=>{const el=e.target.closest('button[data-do]');if(!el||el.disabled||busy)return;act(el.dataset.do,el.dataset.v,el).catch(e=>toast(e.message))});
// One-time import for standalone installations created before the rename.
async function safeThemes(src){
 const themes={};
 if(!src||typeof src!=='object'||JSON.stringify(src).length>8200000)return themes;
 for(const k of Object.keys(MethodUI.meta))if(k!=='t'&&Object.hasOwn(src,k))themes[k]=(await prepareArtwork({theme:src[k]})).theme;
 return themes;
}
async function migrateLocal(){
 try{
  if(!localStorage.getItem('divination-room')&&localStorage.getItem('wushu-room')){
   const old=localStorage.getItem('wushu-room');validateRoom(JSON.parse(old));
   localStorage.setItem('divination-room',old);
  }
  if(indexedDB.databases&&!(await vault('get'))&&(await indexedDB.databases()).some(db=>db.name==='wushu-device')){
   const old=await vault('get',undefined,'wushu-device');
   if(old&&JSON.parse(old)?.records)await vault('put',old);
  }
 }catch{/* Storage may be unavailable in private browsing. */}
}
function restoreRoom(){
 try{room=validateRoom(JSON.parse(localStorage.getItem('divination-room')))}catch{room={readings:{},daily:{},active:'td'}}
 [d,focus]=room.active;page=focus;
}
try{
 if(hash.has('admin'))sessionStorage.setItem('admin',token);
 if(location.hash)history.replaceState(null,'',location.pathname);
 if(!isHosted)await migrateLocal();
 const data=admin?await api('profile'):JSON.parse((await vault('get').catch(()=>null))||'null');
 if(data&&data.records){
   Object.assign(user,data,await prepareArtwork(data));
   if(user.repo==='BioPeach/Wushu'||(!user.repo&&!data.repoConfigured&&BUILD.repo))user.repo=BUILD.repo;
 }
 user.extensions=Extensions.load(user.extensions);user.methodThemes=await safeThemes(user.methodThemes);
 user.back=BACKS.normalize(user.back);BACKS.apply(user.back);THEME.apply(user.theme);THEME.media.addEventListener('change',()=>MethodUI.paint(method(),user));
 if(admin||guest&&token&&!hash.has('join')){
   linked=true;
   try{receive(await api('room'));[d,focus]=room.active;page=focus}
   catch(e){if(admin)throw e;linked=false;token=''}
 }else restoreRoom();
 page='start';focus='d';d='t';
 render();
 if(guest&&hash.get('join'))await join(hash.get('join'));
 else if(guest&&!linked)pairForm();
 setInterval(()=>{if(linked)poll();else if(dateChanged(dateKey())&&page==='a')render()},1050);
 document.addEventListener('visibilitychange',poll);
 if(admin){
  syncAction('boot');setInterval(autoSync,120000);
  desktopCall('update/status').then(s=>{if(s.ready){queued=true;installMessage='已校验 '+s.version+'，退出时安装。';displayInstall()}}).catch(()=>{});
 }
 setInterval(()=>checkVersion(),21600000);checkVersion();
 if(!isHosted&&location.protocol==='https:'&&'serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
}catch(e){main.innerHTML='<section class="widePage"><h1>未能打开牌桌</h1><p>'+esc(e.message)+'</p><p>请重新启动占卜，或重新扫描电脑上的配对码。</p></section>';console.error(e)}
})();
