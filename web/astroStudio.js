/* Interactive controls are mounted only on live charts. Exports and stored
   readings are rendered from the fixed source values, never the controls. */
(()=>{
'use strict';
const base=METHODS.astro,T=base.tools,esc=MethodUI.escape;
const modes={
 natal:['本命盘','从出生时刻出发，了解日月、上升、宫位和行星之间的联系。'],
 transit:['行运盘','把指定时刻的天空叠在本命盘外圈，观察正在形成的相位。'],
 synastry:['比较盘','甲方在内，乙方在外。观察乙方的星体落入甲方哪些宫位，也看反向落宫。'],
 composite:['组合盘','取双方对应星体的黄道中点，观察这段关系共同呈现的主题。'],
 progressed:['次限盘','出生后一天象征一年，比较推运行星与本命的联系。'],
 arc:['太阳弧','以次限太阳走过的角度推移本命星体，比较它们与出生盘的联系。'],
 solar:['太阳返照','从指定时刻向后找到太阳返回出生黄经的时刻，观察年度主题。'],
 lunar:['月亮返照','从指定时刻向后找到月亮返回出生黄经的时刻，观察一个月亮周期。']
};
const names={natal:['本命'],transit:['本命','行运'],synastry:['甲方','乙方'],composite:['组合'],progressed:['本命','次限'],arc:['本命','太阳弧'],solar:['日返'],lunar:['月返']};
const isPair=m=>['synastry','composite'].includes(m),isReturn=m=>['solar','lunar'].includes(m),needsTime=m=>m!=='natal'&&!isPair(m);
function type(v){
 const mode=v.chartMode??(v.transit?'transit':'natal');
 if(typeof mode!=='string'||!Object.hasOwn(modes,mode))throw Error('无法识别星盘类型。');
 return mode;
}
const buttons=m=>Object.entries(modes).map(([key,[text]])=>'<button type="button" data-chart="'+key+'" aria-pressed="'+(key===m)+'">'+text+'</button>').join('');
function form(v={}){
 const m=type(v);
 const field=(name,label,min,max)=>'<label>'+label+'<input type="number" step="any" min="'+min+'" max="'+max+'" name="'+name+'" value="'+esc(v[name])+'"></label>';
 const primary=base.form(v).replace('行运日期','目标日期').replace('行运时间','目标时间').replace('行运时 UTC','目标时 UTC').replace('行运行星落入出生宫位，和本命星体、上升与天顶比较。','');
 const partner=base.form(v.partner||{}).replaceAll('name="','name="partner_');
 return '<div class="astTabs" aria-label="星盘类型">'+buttons(m)+'</div><input type="hidden" name="chartMode" value="'+m+'"><p class="astHelp"></p>'+
  '<section class="astSubject"><h3>甲方 · 出生信息</h3>'+primary+'</section>'+
  '<section class="astPartner" hidden><h3>乙方 · 出生信息</h3><small>请征得对方同意后填写。两人采用同一分宫方式，保存时会一并保留两人的资料。</small>'+partner+'</section>'+
  '<section class="astReturn" hidden><label class="tick"><input type="checkbox" name="relocate" '+(v.returnLat!=null?'checked':'')+'>返照地点与出生地不同</label><div class="astro-pair">'+field('returnLat','返照纬度 · 北正南负',-89.99,89.99)+field('returnLon','返照经度 · 东正西负',-180,180)+'</div><small>按目标时差显示返照时刻，请核对届时的当地夏令时。</small></section>';
}
function subject(f,second=false){
 const scope=f.querySelector(second?'.astPartner':'.astSubject');
 const elements={};
 for(const x of scope.querySelectorAll('[name]'))elements[x.name.replace(/^partner_/,'')]=x;
 return {elements,querySelector:s=>scope.querySelector(s)};
}
function mount(f){
 const a=subject(f),b=subject(f,true),p=f.querySelector('.astPartner'),move=f.querySelector('.astReturn'),fn=f.elements;
 base.mount(a);base.mount(b);
 const update=()=>{
  const m=fn.chartMode.value,pair=isPair(m),change=isReturn(m)&&fn.relocate.checked;
  p.hidden=!pair;
  for(const el of Object.values(b.elements))el.disabled=!pair;
  b.elements.system.value=a.elements.system.value;
  b.elements.system.closest('label').hidden=true;
  b.elements.transit.checked=false;
  b.elements.transit.dispatchEvent(new Event('change'));
  if(!pair)for(const el of Object.values(b.elements))el.disabled=true;
  else b.elements.system.disabled=true;
  a.elements.transit.checked=needsTime(m);
  a.elements.transit.dispatchEvent(new Event('change'));
  for(const btn of f.querySelectorAll('[data-chart]'))btn.setAttribute('aria-pressed',String(btn.dataset.chart===m));
  f.querySelector('.astHelp').textContent=modes[m][1];
  f.querySelector('.astSubject h3').hidden=!pair;
  move.hidden=!isReturn(m);
  move.querySelector('.astro-pair').hidden=!change;
  for(const k of ['returnLat','returnLon']){fn[k].required=change;fn[k].disabled=!change}
  f.querySelector('.methodSubmit button').textContent='绘制'+modes[m][0];
 };
 for(const btn of f.querySelectorAll('[data-chart]'))btn.onclick=()=>{fn.chartMode.value=btn.dataset.chart;update()};
 fn.relocate.onchange=a.elements.system.onchange=update;
 update();
}
function read(f){
 const m=f.elements.chartMode.value,v={...base.read(subject(f)),chartMode:m};
 if(isPair(m))v.partner=base.read(subject(f,true));
 if(isReturn(m)&&f.elements.relocate.checked){
  v.returnLat=T.coordinate(f.elements.returnLat.value,89.99);
  v.returnLon=T.coordinate(f.elements.returnLon.value,180);
 }
 return v;
}
function check(v,m){
 if(needsTime(m)!==v.transit)throw Error('星盘类型与时间信息不符。');
 if(isPair(m)){
  const b=T.normalize(v.partner);
  if(b.transit||b.system!==v.system||Object.keys(v.partner).some(k=>!Object.hasOwn(b,k)))throw Error('请核对双人资料与分宫方式。');
 }else if(v.partner!=null)throw Error('单人盘不使用第二人的资料。');
 if(!isReturn(m)&&(v.returnLat!=null||v.returnLon!=null))throw Error('当前星盘不使用返照地点。');
}
function compute(v,m){
 check(v,m);
 return ['natal','transit'].includes(m)?{data:T.calculate(v)}:AstroExtra.compute(m,v,v.partner,T);
}
function result(v){
 const m=type(v);
 if(m==='natal'||m==='transit'){check(v,m);return base.result(v)}
 const {data:d,facts,paragraphs,footer}=compute(v,m);
 const [inner,outer]=names[m];
 const graphic=(T.wheel(d)+T.tables(d)).replaceAll('本命',inner).replaceAll('行运',outer||'');
 return {title:modes[m][0],facts:['回归黄道 · '+T.systems[v.system],...facts],paragraphs,footer,visual:'<div class="astro-chart">'+graphic+'</div>'};
}
function enhance(el,v){
 const m=type(v),{data:d}=compute(v,m),chart=el.querySelector('.astro-chart');
 if(!chart)return;
 const wheel=chart.querySelector('.astro-wheel');
 const panel=document.createElement('section');
 panel.className='astFocus interactiveOnly';
 const [inside,outside]=names[m];
 const focusButtons=(list,prefix,caption)=>'<div class="astKeys"><b>'+caption+'</b>'+list.map(p=>'<button type="button" data-point="'+prefix+p.id+'">'+T.labels[p.id]+'</button>').join('')+'</div>';
 panel.innerHTML='<div class="astBar"><b>星体解读</b><button type="button" aria-pressed="true" class="astLines">相位线</button><button type="button" aria-pressed="false" class="astBig">放大星盘</button></div>'+
  focusButtons(d.natal,'n',inside)+(outside?focusButtons(d.current,'x',outside):'')+'<div class="astNotes" aria-live="polite"></div>';
 wheel.after(panel);
 const nodes=[...wheel.querySelectorAll('[data-star]')];
 const label=id=>T.labels[id];
 const active=(s)=>{
  const inner=s[0]==='n',i=Number(s.slice(1)),p=(inner?d.natal:d.current)[i];
  const key=inner?inside:outside;
  const details=(inner?d.aspects:[]).filter(a=>a.a.id===i||a.b.id===i).map(a=>({a,txt:inside+label(a.a.id)+'与'+inside+label(a.b.id)}));
  for(const a of d.transits)if((inner?a.b.id:a.a.id)===i)details.push({a,txt:outside+label(a.a.id)+'与'+inside+label(a.b.id)});
  details.sort((u,w)=>u.a.orb-w.a.orb);
  const head=key+' · '+label(i)+'　'+T.dms(p.lon)+' · 第 '+p.house+' 宫'+(p.speed<0?' · 逆行':'');
  const desc='这颗星与'+T.topics[i]+'有关。落在第'+p.house+'宫，最容易从'+T.houseThemes[p.house-1]+'中观察它的表现。'+T.styles[p.sign][0]+'，是这里可以尝试的方式。';
  const rest=details.length?details.map(({a,txt})=>'<p><b>'+esc(txt)+' · '+esc(a.name)+'　'+T.orbText(a)+'</b>　'+esc(a.meaning)+'。</p>').join(''):'<p>这颗星没有落入当前容许度的主要相位。可以先观察星座与宫位。</p>';
  panel.querySelector('.astNotes').innerHTML='<strong>'+esc(head)+'</strong><p>'+esc(desc)+'</p>'+rest;
  for(const g of nodes)g.classList.toggle('starOn',g.dataset.star===s);
  for(const btn of panel.querySelectorAll('[data-point]'))btn.setAttribute('aria-pressed',String(btn.dataset.point===s));
 };
 for(const g of nodes)g.onclick=()=>active(g.dataset.star);
 for(const btn of panel.querySelectorAll('[data-point]'))btn.onclick=()=>active(btn.dataset.point);
 const lines=panel.querySelector('.astLines'),big=panel.querySelector('.astBig');
 lines.onclick=()=>lines.setAttribute('aria-pressed',String(!wheel.classList.toggle('astHideLines')));
 big.onclick=()=>{
  const yes=wheel.classList.toggle('astZoom');
  big.setAttribute('aria-pressed',String(yes));big.textContent=yes?'恢复尺寸':'放大星盘';
  if(yes)wheel.scrollLeft=(wheel.scrollWidth-wheel.clientWidth)/2;
 };
 active('n0');
}
METHODS.astro={form,mount,read,result,enhance};
})();
