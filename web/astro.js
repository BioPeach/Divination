/* Western astrology. Apparent geocentric longitudes in the true ecliptic
 * of date from Astronomy Engine. No location, birth data or timezone lookups
 * leave this device. Interpretation and orb choices are editorial. */
((root) => {
'use strict';
const A=root.Astronomy;
const DEG=Math.PI/180,mod=x=>((x%360)+360)%360,delta=x=>mod(x+180)-180;
const trig=f=>a=>f(a*DEG),sin=trig(Math.sin),cos=trig(Math.cos),tan=trig(Math.tan);
const arg=(y,x)=>mod(Math.atan2(y,x)/DEG);
const fmt2=x=>String(x).padStart(2,'0');
const escape=s=>String(s).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
function requireValid(ok,text){if(!ok)throw new Error(text)}
const signs='白羊 金牛 双子 巨蟹 狮子 处女 天秤 天蝎 射手 摩羯 水瓶 双鱼'.split(' ');
const bodies=['Sun','Moon','Mercury','Venus','Mars','Jupiter','Saturn','Uranus','Neptune','Pluto'];
const labels='太阳 月亮 水星 金星 火星 木星 土星 天王星 海王星 冥王星 上升点 天顶'.split(' ');
const glyph='日月水金火木土天海冥';
const systems={whole:'整宫制',equal:'等宫制',placidus:'普拉西德制'};
const cities=[
 ['北京',39.9042,116.4074],['上海',31.2304,121.4737],['广州',23.1291,113.2644],['深圳',22.5431,114.0579],['杭州',30.2741,120.1551],
 ['南京',32.0603,118.7969],['苏州',31.299,120.5853],['合肥',31.8206,117.2272],['宁波',29.8683,121.544],['温州',27.9938,120.6994],
 ['天津',39.3434,117.3616],['石家庄',38.0428,114.5149],['太原',37.8706,112.5489],['济南',36.6512,117.1201],['青岛',36.0671,120.3826],
 ['西安',34.3416,108.9398],['郑州',34.7466,113.6254],['武汉',30.5928,114.3055],['长沙',28.2282,112.9388],['南昌',28.682,115.8579],
 ['成都',30.5728,104.0668],['重庆',29.563,106.5516],['昆明',25.0389,102.7183],['贵阳',26.647,106.6302],['南宁',22.817,108.3669],
 ['福州',26.0745,119.2965],['厦门',24.4798,118.0894],['海口',20.044,110.1999],['大连',38.914,121.6147],['沈阳',41.8057,123.4315],
 ['哈尔滨',45.8038,126.5349],['长春',43.8171,125.3235],['呼和浩特',40.8414,111.751],['兰州',36.0611,103.8343],['西宁',36.6171,101.7782],
 ['银川',38.4872,106.2309],['拉萨',29.65,91.1],['乌鲁木齐（北京时间）',43.8256,87.6168],
 ['香港',22.3193,114.1694,'Asia/Hong_Kong'],['澳门',22.1987,113.5439,'Asia/Macau'],['台北',25.033,121.5654,'Asia/Taipei'],
 ['东京',35.6762,139.6503,'Asia/Tokyo'],['首尔',37.5665,126.978,'Asia/Seoul'],['新加坡',1.3521,103.8198,'Asia/Singapore'],
 ['吉隆坡',3.139,101.6869,'Asia/Kuala_Lumpur'],['曼谷',13.7563,100.5018,'Asia/Bangkok'],['悉尼',-33.8688,151.2093,'Australia/Sydney'],
 ['伦敦',51.5074,-.1278,'Europe/London'],['巴黎',48.8566,2.3522,'Europe/Paris'],['柏林',52.52,13.405,'Europe/Berlin'],
 ['纽约',40.7128,-74.006,'America/New_York'],['洛杉矶',34.0522,-118.2437,'America/Los_Angeles'],['温哥华',49.2827,-123.1207,'America/Vancouver'],
 ['多伦多',43.6532,-79.3832,'America/Toronto']
];
function dateValue(date,time){
 requireValid(typeof date==='string' && /^\d{4}-\d\d-\d\d$/.test(date) && +date.slice(0,4)>=1900 && +date.slice(0,4)<=2100,'请填写 1900 至 2100 年之间的日期。');
 requireValid(typeof time==='string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(time),'请填写准确时间，精确到分钟。');
 const ms=Date.parse(date+'T'+time+':00Z');
 requireValid(Number.isFinite(ms) && new Date(ms).toISOString().slice(0,10)===date,'请检查日期是否存在。');
 return ms;
}
function offsetValue(str){
 const m=typeof str==='string' && str.trim().match(/^([+-]?)(\d{1,2})(?::([0-5]\d))?(?::([0-5]\d))?$/);
 requireValid(m,'时差请填当地相对 UTC 的偏移，例如 +08:00 或 -04:00。');
 const sec=(m[1]==='-'?-1:1)*(+m[2]*3600+Number(m[3]||0)*60+Number(m[4]||0));
 requireValid(Math.abs(sec)<=14*3600,'UTC 时差的绝对值最多为 14 小时。');
 return sec;
}
function offsetText(sec){
 const z=Math.abs(sec);
 return (sec<0?'-':'+')+fmt2(Math.floor(z/3600))+':'+fmt2(Math.floor(z%3600/60))+(z%60?':'+fmt2(z%60):'');
}
// Reconstruct wall-clock time from every nearby UTC offset. Reject skipped
// times, and require the user to disambiguate a clock repeated at DST end.
function offsetAt(ms,zone){
 let fmt;
 try{fmt=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'})}
 catch{throw new Error('系统缺少这个地区的时区数据，请手动指定出生时的 UTC 时差。')}
 const diff=instant=>{
  const p=Object.fromEntries(fmt.formatToParts(new Date(instant)).map(x=>[x.type,x.value]));
  return (Date.UTC(+p.year,+p.month-1,+p.day,+p.hour%24,+p.minute,+p.second)-instant)/1000;
 };
 const valid=[...new Set([-36,0,36].map(h=>diff(ms+h*3600000)))].filter(v=>diff(ms-v*1000)===v);
 requireValid(valid.length,'该地区调钟时跳过了这个时间，请核实出生时间。');
 requireValid(valid.length===1,'该时间在当地出现了两次，请手动填写出生时差 '+valid.map(offsetText).join(' 或 ')+'。');
 return valid[0];
}
function coordinate(val,limit){
 requireValid((typeof val==='number'||typeof val==='string'&&/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(val))&&Number.isFinite(+val)&&Math.abs(+val)<=limit,
  limit===180?'经度范围为 −180° 到 180°。':'纬度范围为 −89.99° 到 89.99°。');
 return +val;
}
function normalize(v){
 requireValid(v && typeof v==='object' && !Array.isArray(v),'请重新填写星盘资料。');
 const {date,time,city,system}=v,wall=dateValue(date,time);
 const p=cities.find(row=>row[0]===city);
 requireValid(p||city==='custom','请选择出生地，或输入出生地经纬度。');
 const lat=p?p[1]:coordinate(v.lat,89.99),lon=p?p[2]:coordinate(v.lon,180);
 requireValid(typeof system==='string' && Object.hasOwn(systems,system),'请选择分宫方式。');
 requireValid(typeof v.transit==='boolean','请检查行运选项。');
 const manual=v.offset!=null&&v.offset!=='';
 requireValid(p||manual,'自填经纬度时请同时填写出生时的 UTC 时差。');
 const offset=offsetText(manual?offsetValue(v.offset):offsetAt(wall,p[3]||'Asia/Shanghai'));
 // Persist the effective offset for replay. When editing a city/date,
 // restore automatic DST lookup if the user did not specify an override.
 const out={date,time,city,system,lat,lon,offset,offsetAuto:!!p&&(!manual||v.offsetAuto===true),transit:v.transit};
 if(v.transit){
  dateValue(v.targetDate,v.targetTime);
  Object.assign(out,{targetDate:v.targetDate,targetTime:v.targetTime,targetOffset:offsetText(offsetValue(v.targetOffset))});
 }
 return out;
}
function axes(time,lat,lon){
 const eps=A.e_tilt(time).tobl;
 const theta=mod(A.SiderealTime(time)*15+lon);
 const mc=arg(sin(theta),cos(theta)*cos(eps));
 const asc=arg(cos(theta),-sin(theta)*cos(eps)-tan(lat)*sin(eps));
 requireValid(Math.abs(sin(asc-mc))>1e-7,'此刻地平与黄道交点不稳定，无法可靠定位上升点。');
 return {eps,theta,asc:mod(asc+(sin(asc-mc)<0?180:0)),mc};
}
function houses(time,lat,lon,system){
 const {eps,theta,asc,mc}=axes(time,lat,lon);
 let cusps;
 if(system!=='placidus'){
  const start=system==='whole'?Math.floor(asc/30)*30:asc;
  cusps=Array.from({length:12},(_,i)=>mod(start+30*i));
 }else{
  requireValid(Math.abs(lat)<90-eps,'此纬度超出普拉西德制适用范围，请选择整宫制或等宫制。');
  // Solve RA = RAMC + k * semi-diurnal arc(lambda) by bisection.
  // The signs of k select the arcs before and after culmination.
  function intermediate(k){
   let lo=0,hi=180;
   for(let n=0;n<52;n++){
    const angle=(lo+hi)/2,ra=theta+angle*Math.sign(k);
    const decl=Math.atan(tan(eps)*sin(ra));
    const arc=Math.acos(Math.max(-1,Math.min(1,-tan(lat)*Math.tan(decl))))/DEG;
    if(angle<Math.abs(k)*arc)lo=angle;else hi=angle;
   }
   const ra=theta+Math.sign(k)*(lo+hi)/2;
   return arg(sin(ra),cos(ra)*cos(eps));
  }
  const c=[asc,mod(intermediate(-2/3)+180),mod(intermediate(-1/3)+180),mod(mc+180),mod(intermediate(1/3)+180),mod(intermediate(2/3)+180)];
  cusps=c.concat(c.map(x=>mod(x+180)));
 }
 return {asc,mc,cusps};
}
function house(lon,cusps){
 const i=cusps.findIndex((x,i)=>mod(lon-x)<mod(cusps[(i+1)%12]-x));
 return i+1;
}
function longitude(i,ms){
 return mod(A.Ecliptic(A.GeoVector(bodies[i],new Date(ms),true)).elon);
}
function points(ms,cusps){
 return bodies.map((_,id)=>{
  const lon=longitude(id,ms);
  const speed=delta(longitude(id,ms+1800000)-longitude(id,ms-1800000))*24;
  return {id,lon,speed,sign:Math.floor(lon/30),house:house(lon,cusps)};
 });
}
const aspects=[
 [0,'合相',6,'两股力量同时发声，彼此放大，容易只听见其中更强的一方'],
 [60,'六合',4,'两者之间有可利用的机会，通常要先迈出一步才会显出来'],
 [90,'刑相',6,'两种需要的节奏不合，越急着满足一边，另一边越容易被挤压'],
 [120,'拱相',6,'两者容易彼此支持，可以从熟悉的做法里找到助力'],
 [180,'对冲',6,'两种要求各自有道理，关系或环境常会让人看见自己忽略的一端']
];
function links(left,right=null){
 const out=[];
 left.forEach((a,i)=>(right||left).forEach((b,j)=>{
  if(!right&&(j<=i||a.id>=10))return;
  const dist=Math.abs(delta(a.lon-b.lon));
  for(const [angle,name,max,meaning] of aspects){
   const orb=Math.abs(dist-angle);
   if(orb>(right?3:max)+1e-8)continue;
   const d=Math.abs(Math.abs(delta(a.lon+(a.speed||0)/1440-b.lon))-angle);
   const phase=!right?'':orb<1/60?'接近精确':Math.abs(d-orb)<1e-9?'近停滞':d<orb?'靠近中':'正在分离';
   out.push({a,b,angle,name,meaning,orb,phase});
  }
 }));
 return out.sort((a,b)=>a.orb-b.orb||a.a.id-b.a.id||a.b.id-b.b.id);
}
function calculate(raw){
 requireValid(A&&typeof A.Ecliptic==='function','星历组件未加载，请重新打开占卜。');
 const v=normalize(raw);
 const ms=dateValue(v.date,v.time)-1000*offsetValue(v.offset);
 const axis=houses(A.MakeTime(new Date(ms)),v.lat,v.lon,v.system);
 const natal=points(ms,axis.cusps);
 const anchors=natal.concat([{id:10,lon:axis.asc},{id:11,lon:axis.mc}]);
 const current=v.transit?points(dateValue(v.targetDate,v.targetTime)-1000*offsetValue(v.targetOffset),axis.cusps):[];
 return {v,ms,...axis,natal,current,aspects:links(anchors),transits:links(current,anchors)};
}

function form(v={}){
 const now=new Date(),clock=new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString();
 const input=(name,label,type,value,attrs='')=>'<label>'+label+'<input type="'+type+'" name="'+name+'" value="'+escape(value??'')+'" '+attrs+'></label>';
 const opt=(key,label,sel)=>'<option value="'+escape(key)+'"'+(key===sel?' selected':'')+'>'+escape(label)+'</option>';
 const dt='min="1900-01-01" max="2100-12-31"';
 const on=v.transit===true,custom=v.city==='custom';
 return '<div class="astro-form">'+
  '<div class="astro-pair">'+input('date','出生日期','date',v.date,dt+' required')+input('time','当地出生时间','time',v.time,'required')+'</div>'+
  '<div class="astro-pair"><label>出生地<select name="city" required>'+opt('','请选择城市',v.city||'')+opt('custom','自填经纬度',v.city)+cities.map(x=>opt(x[0],x[0],v.city)).join('')+'</select></label>'+
  '<label>分宫方式<select name="system">'+Object.entries(systems).map(([key,name])=>opt(key,name,v.system||'whole')).join('')+'</select></label></div>'+
  '<div class="astro-pair astro-coords" '+(custom?'':'hidden')+'>'+
  input('lat','纬度 · 北正南负','number',custom?v.lat:'','placeholder="39.9042" min="-89.99" max="89.99" step="any"')+
  input('lon','经度 · 东正西负','number',custom?v.lon:'','placeholder="116.4074" min="-180" max="180" step="any"')+'</div>'+
  '<div class="astro-offset">'+input('offset','出生时 UTC 时差','text',v.offsetAuto===true?'':v.offset,'placeholder="按城市自动计算" maxlength="9"')+
  '<small class="astro-place" aria-live="polite">请填出生证明上的当地时间。预设使用城市中心坐标和系统时区，夏令时自动换算。也可手动填写时差。</small></div>'+
  '<label class="tick astro-toggle"><input type="checkbox" name="transit"'+(on?' checked':'')+'>叠加指定时刻的行运</label>'+
  '<div class="astro-target" '+(on?'':'hidden')+'><div class="astro-pair">'+input('targetDate','行运日期','date',v.targetDate||clock.slice(0,10),dt)+
  input('targetTime','行运时间','time',v.targetTime||clock.slice(11,16))+'</div><div class="astro-offset">'+
  input('targetOffset','行运时 UTC 时差','text',v.targetOffset||offsetText(-now.getTimezoneOffset()*60),'maxlength="9"')+
  '<small>预填设备当前时差。其他日期或地区请核对夏令时。行运行星落入出生宫位，和本命星体、上升与天顶比较。</small></div></div></div>';
}
function mount(f){
 const fields=f.elements,choose=fields.city,offset=fields.offset;
 function update(){
  const custom=choose.value==='custom',row=cities.find(p=>p[0]===choose.value),active=fields.transit.checked;
  f.querySelector('.astro-coords').hidden=!custom;
  f.querySelector('.astro-target').hidden=!active;
  for(const name of ['lat','lon']){fields[name].required=custom;fields[name].disabled=!custom}
  for(const name of ['targetDate','targetTime','targetOffset']){fields[name].required=active;fields[name].disabled=!active}
  offset.required=custom;
  offset.placeholder=custom?'+08:00':'按城市自动计算';
  let note='请填出生地当时钟表显示的时间。城市采用中心坐标，自动时差含夏令时。';
  if(custom)note='请填出生地坐标与当时实际时差。例如北京时间填 +08:00，纽约夏令时填 -04:00。';
  if(row){
   let hint='按系统时区自动换算。可填时差覆盖。';
   if(fields.date.value&&fields.time.value){
    try{hint=(offset.value.trim()?'手动 UTC'+offsetText(offsetValue(offset.value)):'自动 UTC'+offsetText(offsetAt(dateValue(fields.date.value,fields.time.value),row[3]||'Asia/Shanghai')))+'，请核对历史时差。'}
    catch(e){hint=e.message}
   }
   note='城市中心 '+Math.abs(row[1])+'°'+(row[1]<0?'S':'N')+' · '+Math.abs(row[2])+'°'+(row[2]<0?'W':'E')+'。'+hint;
  }
  f.querySelector('.astro-place').textContent=note;
 }
 choose.addEventListener('change',()=>{offset.value='';update()});
 fields.transit.addEventListener('change',update);
 for(const key of ['date','time','offset'])fields[key].addEventListener('input',update);
 update();
}
function read(f){
 const get=k=>f.elements[k].value.trim();
 return normalize({date:get('date'),time:get('time'),city:get('city'),system:get('system'),lat:get('lat'),lon:get('lon'),offset:get('offset'),
  transit:f.elements.transit.checked,targetDate:get('targetDate'),targetTime:get('targetTime'),targetOffset:get('targetOffset')});
}
const place=lon=>signs[Math.floor(lon/30)]+'座';
const minutes=x=>Math.floor(x*60+1e-7);
const arc=n=>Math.floor(n/60)+'°'+fmt2(n%60)+'′';
const dms=lon=>place(lon)+arc(Math.min(1799,minutes(lon%30)));
const pos=p=>labels[p.id]+'在'+place(p.lon)+'第'+p.house+'宫';
const orbText=a=>arc(Math.round(a.orb*60));
const aspectText=(a,transit=false)=>(transit?'行运':'')+labels[a.a.id]+'与'+(transit?'本命':'')+labels[a.b.id]+'形成'+a.name+'，偏差 '+orbText(a)+(a.phase?'，'+a.phase:'');
// Arrange labels around the largest empty arc. The leader lines always
// start at the true projected longitudes, even in dense conjunctions.
function labelAngles(ps,step){
 const s=ps.slice().sort((a,b)=>a.lon-b.lon);
 const gaps=s.map((p,i)=>mod(s[(i+1)%s.length].lon-p.lon));
 const start=(gaps.indexOf(Math.max(...gaps))+1)%s.length;
 const order=s.slice(start).concat(s.slice(0,start));
 const groups=[];
 for(let i=0;i<order.length;i++){
  const trueAngle=mod(order[i].lon-order[0].lon);
  let g={sum:trueAngle-i*step,n:1};
  while(groups.length && groups.at(-1).sum/groups.at(-1).n>g.sum/g.n){
   const last=groups.pop();g={sum:g.sum+last.sum,n:g.n+last.n};
  }
  groups.push(g);
 }
 const shift=groups.flatMap(g=>Array(g.n).fill(g.sum/g.n));
 return order.map((p,i)=>({...p,display:mod(order[0].lon+shift[i]+i*step)}));
}
function wheel(d){
 const dual=d.v.transit;
 const pos=(lon,r)=>[280-r*cos(lon-d.asc),280+r*sin(lon-d.asc)].map(n=>+n.toFixed(2));
 let shape='';
 const line=(a,b,col,weight=1,opacity=.6,extra='')=>{shape+='<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="'+col+'" stroke-width="'+weight+'" opacity="'+opacity+'" '+extra+'/>'};
 const ring=(r,col,opacity,w=1)=>{shape+='<circle cx="280" cy="280" r="'+r+'" stroke="'+col+'" stroke-width="'+w+'" stroke-opacity="'+opacity+'" fill="none"/>'};
 const dot=([x,y],r,fill,col='none')=>{shape+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+col+'" stroke-width="1.3"/>'};
 const text=([x,y],s,size,col,bold=500)=>{shape+='<text text-anchor="middle" x="'+x+'" y="'+(y+size*.34).toFixed(2)+'" fill="'+col+'" font-size="'+size+'" font-weight="'+bold+'">'+escape(s)+'</text>'};
 const fg='var(--text)',warm='var(--astro-honey)',sky='var(--astro-sky)',bg='var(--panel)';
 const r0=dual?108:130,r1=r0+33;
 ring(244,warm,.85,1.5);ring(240,warm,.32);ring(202,warm,.64);ring(r1,fg,.4);ring(r0,fg,.4);
 if(dual)ring(173,fg,.23);
 for(let a=0;a<360;a+=5){
  line(pos(a,202),pos(a,a%30===0?240:a%10===0?210:206),warm,1,a%30===0?.72:.43);
  if(a%30===0)text(pos(a+15,223),signs[a/30],17,fg,600);
 }
 const houseLabels=labelAngles(d.cusps.map((lon,i)=>({id:i,lon:mod(lon+mod(d.cusps[(i+1)%12]-lon)/2)})),dual?10:9);
 d.cusps.forEach((lon,i)=>{
  line(pos(lon,r0),pos(lon,202),fg,1,.26);
  const tag=houseLabels.find(p=>p.id===i);
  if(Math.abs(delta(tag.lon-tag.display))>.15)line(pos(tag.lon,r0+1),pos(tag.display,r0+10),fg,.8,.7);
  text(pos(tag.display,r0+17),i+1,15,fg);
 });
 const marked=dual?d.transits:d.aspects;
 for(const a of marked.slice(0,8)){
  const color=a.angle===0?warm:a.angle%60===0&&a.angle!==180?sky:'var(--astro-rose)';
  const p=pos(a.a.lon,r0-2),q=pos(a.b.lon,r0-2);
  shape+='<g><title>'+escape(aspectText(a,dual))+'</title>';
  line(p,q,color,1.8,.7,a.angle===90||a.angle===180?'stroke-dasharray="5 3"':'');
  dot(p,2.8,color);dot(q,2.8,color);
  shape+='</g>';
 }
 const axis=[[d.asc,'ASC'],[d.mc,'MC'],[d.asc+180,'DSC'],[d.mc+180,'IC']];
 for(const [lon,key] of axis){
  line(pos(lon,r0-6),pos(lon,209),warm,1.5,.72);
  line(pos(lon,238),pos(lon,248),warm,1.5,.72);
  if((key==='MC'||key==='IC')&&Math.abs(sin(lon-d.asc))<.16)continue;
  text(pos(lon,260),key,15,warm,650);
 }
 function band(list,r,col){
  const pts=labelAngles(list,dual?11:10);
  for(const p of pts){
   const a=pos(p.lon,r-15);
   line(a,pos(p.display,r+1),col,1.3,.8);dot(a,2.6,col);
  }
  for(const p of pts){
   const xy=pos(p.display,r+2);
   shape+='<g data-star="'+(list===d.natal?'n':'x')+p.id+'"><title>'+(list===d.natal?'本命':'行运')+labels[p.id]+' · '+dms(p.lon)+' · 第'+p.house+'宫'+(p.speed<0?' · 逆行':'')+'</title>';
   dot(xy,12.3,bg,col);text(xy,glyph[p.id],17,col,600);
   shape+='</g>';
  }
 }
 band(d.natal,dual?156:180,warm);
 if(dual)band(d.current,187,sky);
 const caption=dual?'本命与行运双轮星盘':'本命星盘';
 return '<figure class="astro-wheel"><svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+caption+'" viewBox="0 0 560 560">'+shape+'</svg>'+
  '<figcaption><span class="astro-home">● 本命</span>'+(dual?'<span class="astro-away">● 行运</span>':'')+'<span>实线 六合与拱相</span><span>虚线 刑相与对冲</span></figcaption>'+
  '<small>圆点标出实际位置，字标会避让。中心标出偏差最小的 '+Math.min(8,marked.length)+' 个'+(dual?'行运对本命':'本命')+'相位，合相两端接近重叠。</small></figure>';
}
function tables(d){
 const cell=p=>'<td>'+dms(p.lon)+'<small>第 '+p.house+' 宫'+(p.speed<0?' · 逆行':'')+'</small></td>';
 const positions=d.natal.map((p,i)=>'<tr><th scope="row">'+labels[i]+'</th>'+cell(p)+(d.v.transit?cell(d.current[i]):'')+'</tr>').join('');
 function aspectList(arr,title){
  return '<details><summary>'+title+' · '+arr.length+' 组</summary><div class="astro-links">'+
   (arr.map(a=>'<div><b>'+labels[a.a.id]+' '+a.name+' '+labels[a.b.id]+'</b><span>'+orbText(a)+' '+a.phase+'</span></div>').join('')||'<small>没有处于当前容许度内的主要相位。</small>')+'</div></details>';
 }
 return '<div class="astro-tables"><details><summary>十颗星体所在位置与逆行状态</summary><table><thead><tr><th>星体</th><th>本命</th>'+
  (d.v.transit?'<th>行运</th>':'')+'</tr></thead><tbody>'+positions+'</tbody></table></details>'+
  '<details><summary>十二宫宫头与四轴</summary><div class="astro-cusps">'+d.cusps.map((x,i)=>'<span>'+fmt2(i+1)+' 宫　'+dms(x)+'</span>').join('')+
  axisText(d).map(t=>'<b>'+t+'</b>').join('')+'</div></details>'+aspectList(d.aspects,'本命相位')+
  (d.v.transit?aspectList(d.transits,'行运对本命的相位'):'')+'</div>';
}
const axisText=d=>['上升 '+dms(d.asc),'下降 '+dms(mod(d.asc+180)),'天顶 '+dms(d.mc),'天底 '+dms(mod(d.mc+180))];

// One coherent reading for each angle. Themes are writing choices, not measurements.
const houseThemes=[
 '自我表达和给人的第一印象','收入、物品和个人价值','学习、交流和日常往来','家庭、居所与内心的根基',
 '创作、恋爱和游戏','日常工作与生活习惯','伴侣和一对一合作','共同资源、信任和亲密边界',
 '远行、进修和信念','职业方向与公共角色','朋友、社群和长远愿景','独处、休养与难以说出口的感受'
];
const experiments=[
 '主动说出自己的打算，再听听旁人实际听到了什么','回看最近一次投入，区分真正用得上的东西和用来证明自己的东西',
 '请对方用自己的话复述一次你们商量的事','在家里留一段不需要扮演任何角色的时间',
 '挑一件哪怕没有掌声也愿意做的事，留出一次尝试的机会','把一个费力的日常环节缩小，试试能否连续几天轻松完成',
 '找出一个双方一直默认的约定，分别说出各自的理解','在共同投入前讲清楚各自愿意承担的部分和可以退出的条件',
 '请一个立场不同的人讲讲自己的经历，看看哪条假设会改变','把想承担的职责写成一个别人看得见的成果',
 '分清自己真正认同的目标和为了合群才答应的部分','给自己留一段没人打扰的时间，先记下真实感受'
];
const styles=[
 ['先试一次，再从结果里找方向','能直接表达意愿，也有行动的余地','迅速表态','给尚在考虑的人留一点时间'],
 ['先建立稳定的节奏，确认投入值得','身边有熟悉而可靠的安排','从能否持续做起','分清持续投入与不愿改变'],
 ['在来回交流里打开不同可能','想法能说出来，也能得到新的信息','用提问和交流摸清情况','别让谈论代替了决定'],
 ['先照看归属感，慢慢建立信任','情绪被听见，关系中有可依靠的地方','先感受现场气氛','允许别人自己说出需要'],
 ['把个人心意变成能被看见的表达','自己的热情得到真诚回应','大方展示自己在意的事','留意自己是否也给了别人表现的机会'],
 ['把模糊之处拆开，逐一改进','事情有条理，具体需要有人照应','观察细节，找出可改善之处','先分清有用的改进和无休止的挑错'],
 ['先比较不同立场，再寻找对双方公平的做法','能够互相倾听，并且受到公平对待','主动寻找共同点','也要说明自己不愿让步的部分'],
 ['追到底层动机，确认自己能够信任什么','有足够的私密空间，也能诚实谈论难处','先观察谁值得信任','用确认代替反复猜测'],
 ['从更大的背景里寻找值得追随的方向','有自由探索和重新理解经历的空间','分享自己的信念和见闻','给宏大的想法配上下一步'],
 ['让选择经得起时间和责任的检验','约定能够兑现，自己也有能力把事情安排好','把责任和目标说清楚','别把所有压力都当成个人义务'],
 ['质疑惯例，为不同的人留下选择空间','可以保有独立观点，又能找到同伴','提出新的角度','也听一听具体的人在此刻的感受'],
 ['从细微的感受和想象里找到意义','情绪有地方流动，可以暂时放松戒备','先理解对方未说出口的感受','在共情之前，先确认对方真正的意思']
];
const topics=['自我方向','情绪需要','思考与表达','欣赏与亲近','行动与争取','探索的意愿','责任与限度','改变的冲动','想象与憧憬','深层的取舍','面对外界的方式','长期的公共目标'];
const verbs=['想成为什么样的人','如何安顿自己的感受','怎样传递准确的信息','如何靠近真正珍惜的人和事','愿不愿意采取行动','是否值得拓展新的空间','哪些责任必须落实','原有做法是否还合适','哪些期待需要仔细核实','什么已经到了非取舍不可的时候','如何让人了解自己','怎样承担别人看见的那份责任'];
const planets=[
 '把注意力集中到最想投入的方向','留意细微的情绪变化','重新理解一句话、一个约定或一条消息','重新衡量愉悦、好感和价值',
 '寻找可以直接采取行动的地方','扩大视野，试着接纳新机会','审查时间、责任和现实条件','尝试不同的作法',
 '感受理想与现实之间的距离','检视长期执着的事情是否值得继续'
];
const elements=['火','土','风','水'];
const speeds=['着手行动，先让可能性出现','落实条件，确认事情能持续','交换信息，从沟通中理出头绪','辨认感受，找到愿意投入的理由'];
function theme(p){return houseThemes[p.house-1]}
function phrasing(a,transit=false){
 const u=a.a.id,w=a.b.id;
 const core=[
  '可以把“'+verbs[u]+'”和“'+verbs[w]+'”分开回答，看看哪一个答案一直掩盖着另一个',
  '可以先从“'+verbs[u]+'”做一次小尝试，用结果来理解“'+verbs[w]+'”',
  '可以把“'+verbs[u]+'”和“'+verbs[w]+'”分成两个决定，先处理此刻真正紧迫的那一个',
  '当你更清楚“'+verbs[u]+'”时，也会更容易面对“'+verbs[w]+'”',
  '如果你一直在处理“'+verbs[u]+'”，可以换个角度问问自己“'+verbs[w]+'”'
 ][aspects.findIndex(t=>t[0]===a.angle)];
 if(transit&&u===w)return a.angle===0?'同一颗星体回到本命位置附近，适合回看上一次面对类似选择时，你如何回答“'+verbs[w]+'”':'同一主题在两个时刻相遇，适合把当初的考虑和今天的处境放在一起，重新回答“'+verbs[w]+'”';
 return core;
}
function aspectStory(a){
 const same=a.a.house&&a.a.house===a.b.house;
 const context=same?'这组相位都落在第'+a.a.house+'宫，因而“'+theme(a.a)+'”是观察两种力量的同一个场景。':
  a.b.house?'一个实际例子是，“'+theme(a.a)+'”里的选择，也可能改变你在“'+theme(a.b)+'”里的做法。':'这条联系尤其容易在“'+theme(a.a)+'”里看出来。';
 return aspectText(a)+'。把'+topics[a.a.id]+'和'+topics[a.b.id]+'放在一起，'+a.meaning+'。'+context+phrasing(a)+'。';
}
function balance(natal){
 const count=elements.map((_,i)=>natal.filter(p=>p.sign%4===i).length);
 const winners=count.flatMap((n,i)=>n===Math.max(...count)?[i]:[]);
 const themeLine=winners.map(i=>elements[i]+'象倾向于'+speeds[i]).join('，而');
 const major=natal.filter(p=>winners.includes(p.sign%4)).map(p=>labels[p.id]);
 return '把十颗星体按所在星座的元素各计一次，'+major.join('、')+'集中在'+winners.map(i=>elements[i]+'象').join('和')+'星座。'+themeLine+'。'+
  (winners.length===1?'这提供了一种习惯的起点，还可以看看另一种方式能否补足它。':'两种或更多做法都能找到线索，具体先用哪一种，可以从眼前最容易改变的地方试起。');
}
function transitStory(a,leading){
 const p=a.a;
 return (leading?'把行运叠回出生盘来看，':'另一条值得对照的线索是，')+aspectText(a,true)+'。'+
  '行运'+labels[p.id]+'经过本命第'+p.house+'宫，把注意力带到'+theme(p)+'。这个位置可以用来'+planets[p.id]+'。'+
  (a.b.house===p.house?'两颗星体都落在这个生活领域，眼前的变化也碰到了你原先就在意的事。':a.b.house?'这件事还会与本命第'+a.b.house+'宫的'+theme(a.b)+'发生联系。':'这也触及你'+topics[a.b.id]+'。')+
  a.meaning+'。'+phrasing(a,true)+'。';
}
function narrative(d,v){
 const [sun,moon,mercury,venus,mars,jupiter,saturn,uranus,neptune,pluto]=d.natal;
 const rising=styles[Math.floor(d.asc/30)];
 const txt=[
  '上升点落在'+place(d.asc)+'，进入一个新环境时，你可能会先选择'+rising[2]+'。'+pos(sun)+'，让这种初见时的姿态有了更长远的方向。面对'+theme(sun)+'，你更愿意'+styles[sun.sign][0]+'。'+
   (sun.sign===Math.floor(d.asc/30)?'太阳和上升同座，给人的第一印象与自己愿意追求的方向比较接近。':'给人的第一印象，未必能完整说明你想把力气花在哪里。')+'当这种做法过了头，可以提醒自己，'+rising[3]+'。',
  pos(moon)+'。当'+styles[moon.sign][1]+'时，你可能更容易放松。'+
   (moon.house===sun.house?'太阳和月亮落在同一宫，成就感和安全感都与'+theme(moon)+'有关。当心情不好时，值得分清自己需要一项成果，还是需要被理解。':
    '太阳关心的方向属于第'+sun.house+'宫，月亮要的安定却常从'+theme(moon)+'里寻找。即使前者进展顺利，后者也可能需要专门留出时间。'),
  '说到信息如何进入关系，'+pos(mercury)+'，倾向于'+styles[mercury.sign][0]+'。这在'+theme(mercury)+'里尤其值得留意。'+pos(venus)+'，而你表达好感和珍惜的方式，可能是'+styles[venus.sign][2]+'。'+pos(mars)+'，真正需要争取时，'+theme(mars)+'更容易促使你采取行动。'+
   (venus.house===mars.house?'喜欢一件事与愿意为它付出，在这里容易碰到一起。':'可以观察自己表达喜欢的方式，和真正为此花时间的地方是否一致。'),
  '天顶在'+place(d.mc)+'，可以借它思考自己希望怎样被人记住。'+pos(jupiter)+'，把探索的机会放在'+theme(jupiter)+'。'+pos(saturn)+'，则把时间和责任的问题带进'+theme(saturn)+'。'+
   (jupiter.house===saturn.house?'同一件事既吸引你投入，又需要你划出界线。先确定可承担的范围，再试着扩大。':'想接下新机会时，不妨先问问自己，现有的承诺能否腾出空间。'),
  '变化较慢的星体提供了更长的观察尺度。'+pos(uranus)+'，适合回看'+theme(uranus)+'里有哪些做法已经不必照旧。'+pos(neptune)+'，要分辨'+theme(neptune)+'里真实发生的事和寄托在上面的期待。'+pos(pluto)+'，则把取舍的问题带到'+theme(pluto)+'。同一时期出生的人常分享这些星座位置，宫位和紧密相位更有助于理解个人差异。',
  balance(d.natal)
 ];
 const close=d.aspects.find(a=>a.a.id<=1) || d.aspects[0];
 if(close)txt.push(aspectStory(close));
 const second=d.aspects.find(a=>a!==close && a.a.id!==close.a.id && a.orb<=3);
 if(second)txt.push(aspectStory(second));
 if(!close)txt.push('按这里采用的容许度，没有找到本命主要相位。可以直接比较上升、太阳和月亮落入的星座与宫位，不需要强行建立联系。');
 const retro=d.natal.filter(p=>p.speed<0);
 if(retro.length)txt.push('出生时呈现视逆行的有'+retro.map(p=>labels[p.id]).join('、')+'。这是从地球看见的相对运动。若把它用作回顾的提示，可以从'+labels[retro[0].id]+'所在的第'+retro[0].house+'宫入手，看看'+theme(retro[0])+'方面有没有值得再想一次的决定。');
 if(v.transit){
  const slow=d.transits.find(a=>a.a.id>=4);
  const first=slow||d.transits[0];
  if(first){
   txt.push(transitStory(first,true));
   const extra=d.transits.find(a=>a.a.id!==first.a.id&&a.b.id!==first.b.id);
   if(extra)txt.push(transitStory(extra,false));
   txt.push('这里显示的是指定时刻的截面。“靠近”与“分离”只描述角距偏差此刻怎样变化。尤其在视逆行转向附近，同一角度可能反复出现，不能据此定下事件发生的日子。');
  }else txt.push('这个时刻没有行运行星与本命星体、上升或天顶形成偏差三度以内的主要相位。可以从行运月亮经过本命第'+d.current[1].house+'宫来观察当下，它把视线带回'+theme(d.current[1])+'。');
 }
 const asked=questionHouse(rawQuestion(v)),focus=asked||sun.house;
 if(asked){
  const ruler=d.cusps[focus-1],actor=d.natal.find(p=>p.house===focus);
  const movement=d.transits.find(t=>t.a.house===focus||t.b.house===focus);
  let echo='回到你关心的'+houseThemes[focus-1]+'，第'+focus+'宫从'+dms(ruler)+'开始。';
  if(actor){
   echo+='这里的本命'+labels[actor.id]+'落在'+place(actor.lon)+'，所以除了考虑“'+verbs[actor.id]+'”，也可以留意自己是否习惯'+styles[actor.sign][2]+'。';
   const link=d.aspects.find(t=>[t.a,t.b].includes(actor)&&t.a.house!==t.b.house&&t.b.house);
   if(link){
    const other=link.a===actor?link.b:link.a;
    echo+='它和第'+other.house+'宫的'+labels[other.id]+'形成'+link.name+'，也把'+theme(other)+'带进考虑。'+link.meaning+'。';
   }
  }else{
   echo+='十颗本命星体没有直接落入这里，仍可从宫头所在星座理解自己的切入方式。遇到这类事情时，你可以观察自己是否倾向于'+styles[Math.floor(ruler/30)][0]+'。';
  }
  if(movement){
   echo+='在选定的行运时刻，'+aspectText(movement,true)+'。可以把“'+verbs[movement.b.id]+'”当作这次观察的重点。';
  }
  txt.push(echo);
 }
 txt.push('如果只选一件事带回日常，可以先把注意力放在第'+focus+'宫的'+houseThemes[focus-1]+'。试着'+experiments[focus-1]+'。过一段时间再回看实际发生了什么，哪些体验和盘上的说法不同，也值得记下。');
 return txt;
}
const rawQuestion=v=>typeof v.question==='string'?v.question.slice(0,300):'';
function questionHouse(q){
 for(const [pattern,h] of [[/家人|家里|父母|搬家|家庭/,4],[/伴侣|复合|感情|对象|婚|合作|恋爱/,7],[/共同财务|共同支出|信任|亲密边界/,8],[/收入|金钱|财务|工资|存款/,2],[/职场|工作|事业|升职|职位|创业/,10],[/读书|留学|进修|升学|专业|旅行/,9],[/朋友|同学|团队|社团/,11],[/创作|兴趣/,5],[/沟通|学习|考试/,3],[/作息|习惯|精力/,6],[/独处|休养|内耗/,12],[/第一印象|自我表达/,1],[/关系/,7]])if(pattern.test(q))return h;
}
function result(input){
 const d=calculate(input),v=d.v;
 const el=elements.map((e,i)=>e+' '+d.natal.filter(p=>p.sign%4===i).length).join(' · ');
 const facts=[
  '回归黄道 · '+systems[v.system]+' · 出生地时差 UTC'+v.offset,
  d.natal.slice(0,2).map(p=>labels[p.id]+' '+dms(p.lon)+' 第'+p.house+'宫').join(' · '),
  '上升 '+dms(d.asc)+' · 天顶 '+dms(d.mc),
  '十星分布　'+el+'。本命主要相位 '+d.aspects.length+' 组。'
 ];
 if(d.aspects.length)facts.push('最紧密的本命相位为'+aspectText(d.aspects[0])+'。');
 if(v.transit)facts.push('行运 '+v.targetDate+' '+v.targetTime+' UTC'+v.targetOffset+' · 对本命相位 '+d.transits.length+' 组。'+(d.transits.length?aspectText(d.transits[0],true)+'。':''));
 return {
  title:v.transit?'本命与行运双盘':'出生星盘',
  visual:'<div class="astro-chart">'+wheel(d)+tables(d)+'</div>',
  facts,paragraphs:narrative(d,{...v,question:rawQuestion(input)}),
  footer:'采用 Astronomy Engine 2.1.19 计算地心视黄经。分宫使用出生地坐标，行运沿用本命宫位。合、刑、拱、冲的本命容许度取 6°，六合取 4°，行运统一取 3°。文字是象征解读，出生时间与时差会影响上升和宫位。'
 };
}
(root.METHODS ||= {}).astro={form,mount,read,result,tools:{form,mount,read,result,calculate,normalize,house,links,delta,labelAngles,offsetAt,dateValue,offsetValue,cities,houses,points,longitude,wheel,tables,labels,topics,planets,houseThemes,styles,experiments,dms,orbText,coordinate,systems}};
if(typeof module==='object'&&module.exports)module.exports=root.METHODS.astro.tools;
})(typeof window==='undefined'?globalThis:window);
