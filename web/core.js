(function(){
'use strict';
const cards={t:DECK,l:LEN};
const byId=Object.fromEntries([...DECK,...LEN].map(c=>[c.id,c]));
const all={t:SPREADS,l:LSPREADS};
const copy=x=>JSON.parse(JSON.stringify(x));
const name=d=>d==='l'?'雷诺曼':'韦特塔罗';
function rand(max){
 if(!Number.isInteger(max)||max<1)throw Error('没有可用的牌');
 const limit=4294967296-4294967296%max,x=new Uint32Array(1);
 do{crypto.getRandomValues(x)}while(x[0]>=limit);
 return x[0]%max;
}
const uid=()=>Date.now().toString(36)+'-'+rand(100000000);
function shuffle(items){
 const a=items.slice();
 for(let n=a.length-1;n>0;n--){const i=rand(n+1);[a[i],a[n]]=[a[n],a[i]]}
 return a;
}
function check(b,msg='数据格式有误'){if(!b)throw Error(msg)}
const rev=v=>!!v&&v.endsWith('-');
const card=v=>v&&byId[v.slice(0,3)];
const orient=v=>card(v).suit==='l'?'':rev(v)?'逆位':'正位';
const title=v=>v?card(v).name+(orient(v)?' · '+orient(v):''):'未选牌';
const face=v=>'cards/'+card(v).id+(card(v).suit==='l'?'.png':'.jpg');
const meaning=v=>card(v)[rev(v)?'down':'up'];
const complete=r=>r.values.every(Boolean);
function cleanStr(x,len){return typeof x==='string'?x.trim().slice(0,len):''}
function validSpread(raw,d){
 check(raw&&typeof raw==='object'&&['l','t'].includes(d),'牌阵格式无法识别');
 let slots=raw.slots||raw.positions;
 check(Array.isArray(slots)&&slots.length>=1&&slots.length<=cards[d].length,'牌位应为 1 至 '+cards[d].length+' 张');
 const name=cleanStr(raw.name,44);check(name,'请填写牌阵名称');
 const auto=layout(slots.length<=5?'line':'grid',slots.length);
 slots=slots.map((p,i)=>{
  if(typeof p==='string')p={label:p};
  const label=cleanStr(p?.label,55);check(label,'请为第 '+(i+1)+' 个牌位命名');
  let {x=auto[i].x,y=auto[i].y,a=0}=p;
  check([x,y,a].every(Number.isFinite)&&Math.abs(x)<=150&&Math.abs(y)<=150&&Math.abs(a)<=360,'牌位坐标或角度超出范围');
  return {x,y,a,label,desc:cleanStr(p.desc||p.description,180)};
 });
 if(d==='t'&&raw.id==='t-四季牌阵'&&slots.length===5)slots=copy(all.t.find(s=>s.id===raw.id).slots);
 return {id:cleanStr(raw.id,65)||uid(),name,deck:d,questionMode:['required','open','optional'].includes(raw.questionMode)?raw.questionMode:undefined,cat:cleanStr(raw.cat,22)||'自定义',info:cleanStr(raw.info||raw.description,300),slots};
}
function imported(data,d){
 let items=Array.isArray(data)?data:data?.slots||data?.positions?[data]:Array.isArray(data?.spreads)?data.spreads:
 Object.entries(data||{}).flatMap(([name,def])=>Array.isArray(def?.represent)?def.represent.map((labels,i)=>({name:name+(i?' '+(i+1):''),positions:labels})):[]);
 check(items.length&&items.length<=200,'未找到可导入的牌阵，单次最多 200 个');
 return items.map(x=>({...validSpread(x,x.deck==='l'?'l':x.deck==='t'?'t':d),cat:'自定义',id:'custom-'+uid()}));
}
function fresh(d,mode,spread,opts={}){
 const s=validSpread(spread||all[d][mode==='a'?1:0],d);
 const r={uid:uid(),deck:d,mode,spread:s,q:window.W?.policy(s).mode==='open'?'':opts.q||'',choices:Array.isArray(opts.choices)?opts.choices.slice(0,3).map(v=>cleanStr(v,60)):[],background:cleanStr(opts.background,1200),allow:d==='t'&&opts.allow!==false,values:Array(s.slots.length).fill(null),
 ready:false,time:0,day:opts.day||'',sign:'',pool:[],turn:0};
 if(mode==='a'){r.spread.name='今日运势';r.spread.slots[0].label='今日主题'}
 if(mode==='d'&&s.id==='waite42')r.sign='m01';
 if(mode!=='m')resetPool(r);
 return r;
}
const seasonOrder=['m','c','w','s','p'];
function orderSeason(values){
 if(values.length!==seasonOrder.length)return values;
 const bySuit=new Map(values.map(v=>[v[0],v]));
 check(seasonOrder.every(s=>bySuit.has(s)),'四季牌阵需要一张大阿尔卡纳，圣杯、权杖、宝剑和星币各一张。');
 return seasonOrder.map(s=>bySuit.get(s));
}
function allowed(r,i){
 if(r.deck==='t'&&r.spread.id==='t-四季牌阵')return seasonOrder[i];
 return '';
}
function resetPool(r){
 const taken=new Set(r.values.filter(Boolean).map(v=>card(v).id));
 r.pool=r.mode==='m'?[]:shuffle(cards[r.deck].map(c=>c.id).filter(id=>!taken.has(id)&&id!==r.sign));
 r.turn=(r.turn||0)+1;
}
function draw(r,index,choice){
 check(r.mode!=='m','请直接选择已抽出的牌面');
 W.requireQuestion(r.spread,r.q);
 check(r.values[index]===null,'该牌位已有牌');
 const need=allowed(r,index);
 if(choice==null)choice=r.pool.findIndex(id=>!need||id[0]===need);
 check(choice>=0&&choice<r.pool.length&&(!need||r.pool[choice][0]===need),'余牌与牌位不符');
 const id=r.pool.splice(choice,1)[0];
 r.values[index]=id+(r.allow&&rand(2)?'-':'');
 if(complete(r)){r.time=Date.now();r.ready=r.mode==='a'}
}
function parseCards(text,d){
 let parts=text.trim().replace(/(^|[\n,，、;；])\s*[^,，、;；\n:：]{1,35}[:：]\s*/g,'$1').replace(/[ \t]+(正位?|逆位?)(?=[，,、;；\n|/ \t]|$)/g,'$1').replace(/(^|[\n,，、;；])(正位|逆位)[ \t]+/g,'$1$2').split(/[,，、;；\n|/ \t]+/).filter(Boolean);
 const aliases={教宗:'教皇',女教皇:'女祭司',女皇:'皇后',恋爱:'恋人',爱人:'恋人',命轮:'命运之轮',命运轮:'命运之轮',倒悬者:'倒吊人',吊人:'倒吊人',倒吊者:'倒吊人',死神牌:'死神',塔:'高塔',星辰:'星星',星:'星星',魔法师:'魔术师',幸运草:'四叶草',房屋:'房子',小鸟:'鸟',云朵:'云',鹳鸟:'鹳',男士:'男人',女士:'女人',百合花:'百合',信件:'信',道路:'岔路',小孩:'孩子',船舶:'船',十字:'十字架'};
 const answer=parts.map(x=>{
   const down=/(逆|-|↓)/.test(x);
   let t=x.replace(/[()（）+↑↓-]/g,'').replace(/^(?:正位|逆位|正(?!义)|逆)/,'').replace(/(?:正位?|逆位?)$/,'').replace(/钱币|金币|星盘/g,'星币').replace(/权杖牌/,'权杖').replace(/皇后$/,'皇后').replace(/(权杖|圣杯|宝剑|星币)(首牌|一|A|1)$/i,'$1王牌').replace(/(权杖|圣杯|宝剑|星币)(10|[2-9])$/g,(_,s,n)=>s+'〇一二三四五六七八九十'[+n]).replace(/(权杖|圣杯|宝剑|星币)皇后/,'$1王后');
   let c=cards[d].find(c=>c.name===t||W.readIndex?.[c.id]?.[2][0]===t||c.id===t.toLowerCase()||(/^\d+$/.test(t)&&c.n===+t&&(d==='l'||c.suit==='m')))||cards[d].find(c=>c.name===aliases[t]);
   check(c,'没有识别出「'+x+'」，请核对牌名与牌组');
   check(d==='t'||!down,'雷诺曼按牌序与组合阅读，不使用逆位');
   return c.id+(down?'-':'');
 });
 check(new Set(answer.map(v=>card(v).id)).size===answer.length,'同一副牌不能重复录入同一张牌');
 return answer;
}
function validateReading(r,history=false){
 check(r&&['t','l'].includes(r.deck)&&['d','m','a'].includes(r.mode));
 const spread=validSpread(r.spread,r.deck),values=r.values;
 check(r.choices==null||Array.isArray(r.choices)&&r.choices.length<=3&&r.choices.every(x=>typeof x==='string'&&x.length<=60));
 check(r.background==null||typeof r.background==='string'&&r.background.length<=1200,'背景请控制在 1200 字以内');
 check(Array.isArray(values)&&values.length===spread.slots.length);
 const ids=values.map((v,i)=>{
   if(v===null)return null;
   check(typeof v==='string'&&cards[r.deck].some(c=>c.id===v||r.deck==='t'&&c.id+'-'===v));
   const need=allowed(r,i);check(!need||need===v[0]);
   return v.slice(0,3);
 }).filter(Boolean);
 const pool=history?[]:r.pool;
 check(Array.isArray(pool)&&pool.every(v=>cards[r.deck].some(c=>c.id===v)));
 if(r.sign){check(cards[r.deck].some(c=>c.id===r.sign));ids.push(r.sign)}
 const total=ids.concat(pool);check(new Set(total).size===total.length);
 if(!history&&r.mode!=='m')check(pool.length>=values.length-values.filter(Boolean).length);
 if(r.ready||history)check(complete(r));
 check(typeof r.q==='string'&&r.q.length<=300&&typeof r.uid==='string'&&r.uid.length<=80&&typeof r.allow==='boolean'&&Number.isFinite(r.time));
 return {...r,spread,pool};
}
function validateRoom(x){
 check(x&&x.daily&&x.readings&&['td','tm','ta','ld','lm','la'].includes(x.active));
 for(const key of ['td','tm','ld','lm','ta','la']){
  const o=key[1]==='a'?x.daily:x.readings;
  if(o[key]){const r=validateReading(o[key]);check(r.deck+r.mode===key);o[key]=r}
 }
 return x;
}
function geometry(slots){
 const points=slots.map(({x,y,a})=>{
  const t=a*Math.PI/180,c=Math.abs(Math.cos(t)),s=Math.abs(Math.sin(t));
  return {x:x*1.39,y:y*2.14,a,w:c+1.72*s,h:1.72*c+s};
 });
 const minX=Math.min(...points.map(p=>p.x-p.w/2)),minY=Math.min(...points.map(p=>p.y-p.h/2));
 const w=Math.max(...points.map(p=>p.x+p.w/2))-minX,h=Math.max(...points.map(p=>p.y+p.h/2))-minY;
 return {w,h,points:points.map(p=>({x:(p.x-minX)/w*100,y:(p.y-minY)/h*100,a:p.a}))};
}
function repoName(input){
 const s=String(input||'').trim().replace(/^https:\/\/github\.com\//i,'').replace(/\/$/,'').replace(/\.git$/,'');
 if(!s)return '';
 check(/^[A-Za-z0-9-]{1,39}\/[A-Za-z0-9_.-]{1,100}$/.test(s)&&!s.split('/')[1].startsWith('.'),'请填 GitHub 仓库地址或 所有者/仓库名');
 return s;
}
const norm=v=>/^v?\d+\.\d+\.\d+$/.test(v)?v.replace(/^v/,''):'';
const compare=(a,b)=>a.split('.').map((n,i)=>Number(n)-Number(b.split('.')[i])).find(x=>x!==0)||0;
async function updates(repo,local,request=fetch){
 const path=repoName(repo);check(path,'请先关联公开仓库');
 const parts=await Promise.allSettled(['releases/latest','contents/version.json'].map(async(item,i)=>{
  const c=new AbortController(),t=setTimeout(()=>c.abort(),9000);
  try{
   const res=await request('https://api.github.com/repos/'+path+'/'+item,{headers:{Accept:i?'application/vnd.github.raw+json':'application/vnd.github+json'},signal:c.signal,referrerPolicy:'no-referrer',credentials:'omit',cache:'no-store'});
   check(res.ok,String(res.status));
   const data=await res.json(),v=norm(i?data.version:data.tag_name);
   check(v,'版本格式需为 x.y.z');
   return {version:v,source:i?'默认分支':'正式发布',url:'https://github.com/'+path+(i?'':'/releases/tag/'+data.tag_name)};
  }finally{clearTimeout(t)}
 }));
 const list=parts.filter(p=>p.status==='fulfilled').map(p=>p.value).sort((a,b)=>compare(b.version,a.version)||Number(b.source==='正式发布')-Number(a.source==='正式发布'));
 check(list.length,parts.some(p=>p.reason?.message==='403')?'GitHub 限制了请求频率，请稍后重试':'未读到版本。请检查网络、公开仓库、Release 或 version.json');
 return {...list[0],newer:compare(list[0].version,local)>0};
}
window.W={cards,byId,all,copy,name,rand,uid,shuffle,check,rev,card,orient,title,face,meaning,complete,validSpread,imported,fresh,orderSeason,allowed,resetPool,draw,parseCards,validateReading,validateRoom,geometry,repoName,updates};
})();
