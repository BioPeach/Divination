/* Sync only the three user collections. The active table and local settings stay on this PC. */
window.DeskSync=(()=>{
'use strict';
const {check}=W;
const bytes=new TextEncoder();
function encode(data){
 const view=new Uint8Array(data);
 let s='';
 for(let i=0;i<view.length;i+=16384)s+=String.fromCharCode(...view.subarray(i,i+16384));
 return btoa(s);
}
const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const keyFor=(raw,usage)=>crypto.subtle.importKey('raw',decode(raw),'AES-GCM',false,[usage]);
async function derive(phrase,salt){
 const source=await crypto.subtle.importKey('raw',bytes.encode(phrase),'PBKDF2',false,['deriveBits']);
 return encode(await crypto.subtle.deriveBits({name:'PBKDF2',salt:decode(salt),hash:'SHA-256',iterations:600000},source,256));
}
async function seal(text,{key,salt}){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const body=await crypto.subtle.encrypt({name:'AES-GCM',iv},await keyFor(key,'encrypt'),bytes.encode(text));
 return JSON.stringify({v:1,salt,iv:encode(iv),data:encode(body)});
}
function envelope(doc){
 let value;
 try{value=JSON.parse(doc);check(value.v===1&&decode(value.salt).length===16&&decode(value.iv).length===12&&value.data)}
 catch{throw Error('远端文件格式不符，已停止同步。')}
 return value;
}
async function unseal(value,{key,salt}){
 check(value.salt===salt,'远端口令配置已变化，请重新连接。');
 try{
  const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(value.iv)},await keyFor(key,'decrypt'),decode(value.data));
  const data=JSON.parse(new TextDecoder().decode(raw));
  check(data.schema==='divination-sync-1'&&Array.isArray(data.records)&&Array.isArray(data.library)&&Array.isArray(data.favorites));
  return data;
 }catch{throw Error('同步口令不匹配或文件损坏，两端均未覆盖。')}
}
async function configure(call,config,phrase){
 check(phrase.length>=12,'请使用至少 12 位的独立同步口令。');
 const {doc}=await call('sync/probe',config);
 const existing=doc&&envelope(doc);
 const salt=existing?existing.salt:encode(crypto.getRandomValues(new Uint8Array(16)));
 const key=await derive(phrase,salt);
 if(existing)await unseal(existing,{key,salt});
 await call('sync/configure',{...config,key,salt});
}
const fields=['records','library','favorites'];
const idOf=(f,x)=>f==='records'?x.uid:f==='library'?x.id:x;
const tag=(f,id)=>f+':'+id;
function stamp(user,f,ids,removed=false){
 const marks=user.syncMarks??={};
 for(const id of ids){
  const k=tag(f,id),t=Math.max(Date.now(),Math.abs(marks[k]||0)+1);
  marks[k]=removed?-t:t;
 }
}
function merge(local,remote={}){
 const result={schema:'divination-sync-1',syncMarks:{}};
 for(const f of fields){
  const entries=new Map();
  function put(id,value,t){
   check(typeof id==='string'&&id.length<=100&&Number.isSafeInteger(t));
   const old=entries.get(id);
   if(!old||Math.abs(t)>Math.abs(old.t)||(Math.abs(t)===Math.abs(old.t)&&
     (t<old.t||t===old.t&&JSON.stringify(value)>JSON.stringify(old.value))))entries.set(id,{value,t});
  }
  for(const side of [local,remote]){
   for(const x of side[f]||[]){
    const id=idOf(f,x),t=side.syncMarks?.[tag(f,id)];
    put(id,x,t>0?t:Math.max(1,Math.floor(x.time||1)));
   }
   for(const [k,t] of Object.entries(side.syncMarks||{})){
    if(k.startsWith(f+':')&&t<0)put(k.slice(f.length+1),null,t);
   }
  }
  result[f]=[];
  for(const id of [...entries.keys()].sort()){
   const {t,value}=entries.get(id);
   result.syncMarks[tag(f,id)]=t;
   if(t<0)continue;
   if(f==='records'){
    const r=W.validateReading(value,true);
    check(r.note==null||typeof r.note==='string'&&r.note.length<=3500,'远端笔记格式不符');
    result.records.push(r);
   }else if(f==='library'){
    result.library.push({...W.validSpread(value,value.deck),cat:'自定义'});
   }else result.favorites.push(id);
  }
  result[f].sort((a,b)=>f==='records'?b.time-a.time:entries.get(idOf(f,b)).t-entries.get(idOf(f,a)).t);
 }
 result.records=result.records.slice(0,300);
 return result;
}
async function run(call,user,apply){
 for(let tries=0;tries<3;tries++){
  const info=await call('sync/pull'),other=info.doc?await unseal(envelope(info.doc),info):{};
  const before=JSON.stringify(merge(user)),next=merge(user,other),text=JSON.stringify(next);
  if(JSON.stringify(other)!==text){
   const doc=await seal(text,info);
   check(doc.length<23000000,'同步文件过大，请先导出部分历史记录并精简资料。');
   if((await call('sync/push',{doc,etag:info.etag,id:info.id})).retry)continue;
  }
  if(before!==JSON.stringify(merge(user)))continue;
  if(before!==text)await apply(next);
  return '同步完成，共 '+next.records.length+' 条记录、'+next.library.length+' 副自建牌阵、'+next.favorites.length+' 项收藏。';
 }
 throw Error('两端都在修改，已保留本机改动，请稍后重试。');
}
return {stamp,merge,configure,run};
})();
