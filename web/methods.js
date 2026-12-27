/* A method renders from validated inputs. Neither markup nor executable code is stored. */
window.METHODS={};
window.MethodUI=(()=>{
'use strict';
const meta={
 t:['韦特塔罗','78 张 · 118 副牌阵','选择牌阵','m10','抽牌、录牌或用今日牌开始。'],
 l:['雷诺曼','36 张 · 16 副牌阵','选择牌阵','l01','用相邻的意象读一件事。','#0c211e','#162e29','#d8ce95','#467266'],
 bazi:['八字','四柱 · 五行与大运','排四柱','八','按出生时间排出年、月、日、时四柱，先读日主和月令，再看运势节奏。','#241717','#342020','#efbc86','#75332b'],
 ziwei:['紫微斗数','十二宫 · 星曜分布','排命盘','紫','从命宫开始，联系对宫与三方，观察不同生活领域怎样互相影响。','#1c1231','#291c43','#e1b8fc','#654583'],
 yi:['周易金钱卦','三钱六掷 · 本卦与之卦','起卦','易','把问题放在一件具体的事上。由下往上成卦，再从发生变化的爻读起。','#0d2226','#153137','#b2daca','#31645d'],
 lots:['六十甲子签','一签一诗 · 签题与白话','解签','签','静下心想一件事，抽取一支签。也可以输入已有的签号，回看原诗。','#291317','#391c23','#ffd39e','#96382f'],
 astro:['西洋占星','本命 · 合盘 · 推运 · 返照','绘制星盘','星','选择出生地点和当地时刻，先看星盘结构，再读行星、宫位与相位。','#0a1631','#122444','#95dafa','#1d4882'],
 oracle:['神谕卡','潮汐花园 · 原创 24 张','抽取神谕卡','花','在二十四幅自然意象中选一条线索，让感受变成今天做得到的一件小事。','#172619','#203726','#eed29d','#507641'],
 rune:['卢恩符文','古弗萨克 · 24 枚','抽取符石','ᚱ','单枚读一个意象，三枚读处境与行动。也可以按自己手中的符石录入。','#0e202b','#172d37','#9dddcf','#296653'],
 kipper:['基珀牌','Kipper · 36 张','抽取基珀牌','信','从一个具体的场景切入，辨认涉及的人物、手续和事件。','#261b16','#392b22','#f2c688','#835632']
};
const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const personal=k=>['astro','bazi','ziwei'].includes(k);
const extra=k=>Object.hasOwn(meta,k)&&!['t','l'].includes(k);
const times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
function emblem(k){
 const ring=(r)=>'<circle cx="60" cy="60" r="'+r+'"/>';
 const ray=(i,n,path)=>'<g transform="rotate('+360*i/n+' 60 60)">'+path+'</g>';
 const line=d=>'<path d="'+d+'"/>';
 let inside;
 switch(k){
 case 't':inside=times(8,i=>ray(i,8,line('M60 16L66 48L60 60L54 48Z')))+ring(9)+ring(31);break;
 case 'l':inside=line('M57 97 Q57 77 67 64 C10 104 4 4 60 46 C106 0 120 84 67 64 Q80 77 95 93 M62 66 C19 49 45 1 60 34 C87 1 109 55 62 66Z');break;
 case 'bazi':inside=ring(39)+times(4,i=>'<rect x="'+(33+i*15)+'" y="36" width="10" height="48" rx="1"/>'+line('M'+(33+i*15)+' 60h10m-7 -14v7m4 15v7'));break;
 case 'ziwei':inside=ring(43)+line('M24 76L45 82L60 60L38 48L24 76 M38 48L59 38L76 46L94 35')+[[24,76],[45,82],[60,60],[38,48],[59,38],[76,46],[94,35]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="3.7" fill="currentColor"/>').join('');break;
 case 'yi':inside=times(8,i=>ray(i,8,[0,1,2].map(j=>line('M49 '+(17+j*6)+(i>>j&1?'h8m6 0h8':'h22'))).join('')))+ring(20)+line('M60 40a10 10 0 0 1 0 20a10 10 0 0 0 0 20')+line('M59 50h2m-2 20h2');break;
 case 'lots':inside=line('M39 49H81L76 91Q60 99 44 91ZM41 56H79M43 84H77M48 49L36 24L43 20L55 49M58 49V17H65V49M67 49L77 23L84 27L74 49M60 61L68 70L60 79L52 70Z');break;
 case 'astro':inside=ring(41)+ring(32)+ring(17)+times(12,i=>ray(i,12,line('M60 18V43')))+line('M28 60L76 32V88Z M44 88L92 60L44 32Z');break;
 case 'oracle':inside=times(8,i=>ray(i,8,line('M60 51Q39 39 60 17Q81 39 60 51Z')))+ring(9);break;
 case 'rune':inside=line('M60 16L96 38V82L60 104L24 82V38ZM48 87V32L75 45L48 59L75 87M60 16V104');break;
 case 'kipper':inside=line('M24 42H96V83H24ZM24 42L60 69L96 42M24 83L51 62M96 83L69 62M33 41L60 22L87 41')+ring(8);
 }
 return '<svg aria-hidden="true" viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">'+ring(56)+ring(52)+inside+'</svg>';
}
function palette(k,user){
 if(k==='t')return user.theme;
 if(user.methodThemes?.[k])return THEME.clean(user.methodThemes[k]);
 const [,,,,,base,panel,accent,back]=meta[k];
 return THEME.clean({...THEME.standard,base,panel,accent,back,muted:'#c4bfc3',wall:'gradient',stars:['ziwei','astro','l'].includes(k)?68:0,overlay:22,size:user.theme.size,motion:user.theme.motion,quality:user.theme.quality});
}
function paint(k,user){
 const root=document.documentElement;root.dataset.method=k;
 THEME.apply(palette(k,user));
 let bg=document.getElementById('methodBackdrop');
 if(!bg){bg=document.createElement('div');bg.id='methodBackdrop';bg.setAttribute('aria-hidden','true'); document.getElementById('sky').after(bg)}
 bg.innerHTML=k==='t'||user.methodThemes?.[k]?'':emblem(k)+emblem(k);
}
function menu(key,B){
 return '<div class="methodGrid">'+Object.entries(meta).map(([k,[name,hint]])=>B('chooseDeck','<span class="methodIcon">'+emblem(k)+'</span><span><b>'+name+'</b><small>'+hint+'</small></span>',k,'','','aria-pressed="'+(k===key)+'"')).join('')+'</div>';
}
function build(k,v,q){
 if(!extra(k)||!v||typeof v!=='object'||JSON.stringify(v).length>6000)throw Error('无法识别这份记录');
 return METHODS[k].result({...v,question:q});
}
function record(r){
 const {method:k,input,q,uid,time,note=''}=r;
 if(typeof uid!=='string'||!/^[a-z0-9-]{1,80}$/i.test(uid)||typeof q!=='string'||q.length>300||!Number.isFinite(time)||typeof note!=='string'||note.length>3500)throw Error('记录格式不正确');
 const keys={astro:'chartMode partner returnLat returnLon date time lat lon city offset offsetAuto system transit targetDate targetTime targetOffset',bazi:'birth clock sex',ziwei:'birth clock sex',yi:'lines',lots:'number',rune:'ids manual',oracle:'ids manual',kipper:'ids manual'};
 if(!extra(k)||!input||Array.isArray(input)||Object.keys(input).some(x=>!keys[k].split(' ').includes(x)))throw Error('无法识别该方式的输入');
 const {title}=build(k,input,q);
 return {method:k,uid,time,input,q,note,spread:{name:meta[k][0]+' · '+title},values:[]};
}
function form(k,r){
 const [name,hint,cta,,intro]=meta[k];
 const need=k==='yi', privateMode=personal(k);
 return '<section class="methodPage"><div class="methodIntro"><div><div class="eyebrow">'+hint+'</div><h1>'+name+'</h1><p>'+intro+'</p></div>'+emblem(k)+'</div>'+
 '<form class="form methodForm" id="methodForm" autocomplete="off"><label>这次想了解什么'+(need?' · 必填':' · 选填')+'<input name="question" maxlength="300" placeholder="'+(need?'例如，这次合作接下来要留意什么？':'留空也可以开始')+'" value="'+escape(r?.q)+'" '+(need?'required':'')+'></label>'+METHODS[k].form(r?.input||{})+
 (privateMode?'<label class="tick"><input type="checkbox" name="storeChart">保存本次排盘和出生资料到记录</label><small>默认只在本次页面计算。保存后会随记录备份，并在已配置同步时同步到其他电脑。</small>':'')+
 '<div class="methodSubmit"><button class="solid" type="submit">'+cta+'</button><span role="alert"></span></div></form></section>';
}
function present(r,{brief=false,notes=false,printing=false}={},fmt,B){
 const k=r.method,x=build(k,r.input,r.q),note=notes&&r.note?r.note:'';
 const text=['占卜 · '+meta[k][0],x.title,r.q,fmt(r.time),'基础信息',...x.facts,...(brief?[]:['完整解读',...x.paragraphs,x.footer]),note?'我的笔记\n'+note:''].filter(Boolean).join('\n\n');
 const html=()=>'<article class="reading essay methodReading" '+(printing?'':'id="reading"')+'><div class="line between"><span class="eyebrow">'+meta[k][0]+' · '+escape(fmt(r.time))+'</span>'+(printing?'':B('copy','复制 / 导出','','Share2','shareReading'))+'</div><h2>'+escape(x.title)+'</h2>'+(r.q?'<p class="byline">'+escape(r.q)+'</p>':'')+
 '<div class="methodVisual">'+x.visual+'</div><section class="readBrief"><h3>基础信息</h3>'+x.facts.map(t=>'<p>'+escape(t)+'</p>').join('')+'</section>'+
 (brief?'':'<h3 class="longHeading">完整解读</h3><div class="prose">'+x.paragraphs.map(t=>'<p>'+escape(t)+'</p>').join('')+'</div>')+(note?'<h3>我的笔记</h3><p class="printNote">'+escape(note)+'</p>':'')+
 (brief?'':'<footer class="note">'+escape(x.footer)+' 仅供文化体验与自我反思。</footer>')+'</article>';
 return {text,html};
}
const validate=W.validateReading;
W.validateReading=(r,h)=>h&&r?.method?record(r):validate(r,h);
return {meta,escape,extra,personal,emblem,paint,palette,menu,form,record,present};
})();
