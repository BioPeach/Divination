// Extension manifests are declarative, with no script hooks or network privileges.
window.Extensions=(()=>{
 const example={id:'weekly-journal',name:'每周回看',version:'1.0.0',description:'用三张牌回顾这一周，配一套暮紫色主题。',
  spreads:[
   {deck:'t',name:'一周回看',questionMode:'open',slots:['值得记住的事','我学到了什么','下周想尝试的事']},
   {deck:'l',name:'一周的线索',questionMode:'open',slots:['起因','本周重点','延续的线索']}
  ],theme:{base:'#150f26',panel:'#2a1f3b',accent:'#efbcde',back:'#3d294d',wall:'gradient'}};
 function parse(x){
  W.check(x&&typeof x.id==='string'&&/^[a-z0-9-]{1,35}$/.test(x.id)&&typeof x.name==='string'&&x.name.trim(),'插件需要英文小写 ID 和名称');
  W.check(Object.keys(x).every(k=>['id','name','description','version','spreads','theme','enabled'].includes(k)),'仅支持牌阵与主题数据，请参考示例文件。');
  W.check(!x.theme||typeof x.theme==='object'&&!Array.isArray(x.theme)&&!x.theme.src,'插件主题只支持内置背景与配色');
  const list=x.spreads||[];
  W.check(Array.isArray(list)&&list.length<=30&&(list.length||x.theme),'插件需有主题或 1 至 30 副牌阵。');
  const spreads=list.map((s,i)=>W.validSpread({...s,cat:'插件',id:'pack-'+x.id+'-'+i},s.deck));
  return {id:x.id,name:x.name.trim().slice(0,35),version:String(x.version||'1.0').slice(0,16),description:String(x.description||'').slice(0,190),
   spreads,theme:x.theme?THEME.clean(x.theme):null,enabled:x.enabled!==false};
 }
 function load(list){
  const result=[];
  if(Array.isArray(list))for(const x of list){try{result.push(parse(x))}catch{}}
  return result;
 }
 return {parse,example,load};
})();
