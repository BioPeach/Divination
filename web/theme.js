(()=>{
const light={base:'#ede6dc',panel:'#fffaf2',text:'#2c2335',accent:'#875225',muted:'#6b5964',overlay:85};
const standard={mode:'dark',wall:'mountain',src:'',base:'#090e21',panel:'#141a32',text:'#f6eee1',muted:'#b3b7ce',accent:'#edc78e',back:'#20264b',foil:'#ebc98f',overlay:10,opacity:92,blur:0,pos:50,ypos:50,size:15,density:100,contrast:100,shine:70,card:100,sky:100,stars:60,halo:40,round:14,motion:'on',font:'serif',quality:'auto',fit:'cover'};
const presets={
 '月夜':{},'紫晶':{base:'#170d2d',panel:'#251633',back:'#351d52',accent:'#edbbff',foil:'#f2d6ff',overlay:49},
 '松林':{base:'#072624',panel:'#102827',back:'#143e36',accent:'#c4e1aa',foil:'#f2dfac',overlay:68},
 '绯红':{base:'#2e0d1c',panel:'#361529',back:'#451731',accent:'#f6bdac',foil:'#ffdbb7',overlay:63},
 '星河':{base:'#071528',panel:'#0c2039',back:'#12335b',accent:'#99d8ff',foil:'#bce6ff',overlay:32},
 '琥珀':{base:'#211914',panel:'#2e231b',back:'#422c25',accent:'#ffcb78',foil:'#ffd79d',overlay:80},
 '羊皮纸':{...light,mode:'light',wall:'gradient',back:'#603c38',foil:'#f7d994'},
 '水墨':{...light,mode:'light',base:'#dae3e2',text:'#1d3032',accent:'#245855',back:'#234246',foil:'#e7e8cf',muted:'#425758',panel:'#f3f7f5',overlay:89},
 '樱雪':{...light,mode:'light',base:'#f6e3ea',text:'#4f2b3f',accent:'#923d66',back:'#6e3e5b',overlay:94},
 '素黑':{wall:'solid',base:'#080808',panel:'#1a1b1d',accent:'#eeeeee',muted:'#b0b0b0',back:'#242529',foil:'#dddddd',stars:0,halo:0}
};
const ranges={overlay:['背景遮罩',0,100],blur:['背景模糊',0,30],pos:['水平位置',0,100],ypos:['垂直位置',0,100],opacity:['面板不透明度',50,100],contrast:['对比度',80,150],sky:['背景亮度',20,160],stars:['星光',0,100],halo:['星盘',0,100],shine:['牌背光泽',0,100],card:['牌面大小',65,135],size:['字号',12,20],density:['界面间距',75,130],round:['圆角',0,30]};
const colors={accent:'主题色',base:'背景底色',panel:'面板',text:'文字',muted:'辅助文字',back:'牌背',foil:'牌背纹样'};
const choices={mode:['明暗模式',{dark:'深色',light:'浅色',system:'跟随系统'}],wall:['背景',{mountain:'星空山景',gradient:'渐变',solid:'纯色',photo:'本地图片'}],fit:['图片适配',{cover:'铺满',contain:'完整',stretch:'拉伸'}],font:['标题字体',{serif:'宋体',sans:'黑体',kai:'楷体'}],motion:['动画',{on:'开启',off:'关闭'}],quality:['渲染',{auto:'自动',high:'高画质',light:'轻量'}]};
function clean(t){
 const a={...standard};
 if(!t)return a;
 for(const k in colors)if(/^#[0-9a-f]{6}$/i.test(t[k]))a[k]=t[k];
 for(const [k,[,l,h]] of Object.entries(ranges))if(Number.isFinite(+t[k]))a[k]=Math.max(l,Math.min(h,+t[k]));
 for(const [k,[,opts]] of Object.entries(choices))if(Object.hasOwn(opts,t[k]))a[k]=t[k];
 if(typeof t.src==='string'&&t.src.length<7100000&&/^data:image\/(?:jpeg|jpg|png|webp|gif);base64,[a-z0-9+/=]+$/i.test(t.src))a.src=t.src;
 return a;
}
const media=matchMedia('(prefers-color-scheme:light)');
const ink=hex=>[1,3,5].map((n,i)=>parseInt(hex.slice(n,n+2),16)*[.299,.587,.114][i]).reduce((x,y)=>x+y)>145?'#1a1326':'#fffaf2';
function apply(t){
 let z=t.mode==='system'&&media.matches?{...t,...light}:t;
 const el=document.documentElement,s=el.style;
 for(const k in colors)s.setProperty('--'+k,z[k]);
 s.setProperty('--ink',ink(z.accent));
 for(const k of ['overlay','opacity','density','shine','card','stars','contrast','halo'])s.setProperty('--'+k,z[k]/100);
 s.setProperty('--radius',z.round+'px');
 s.setProperty('--title',z.font==='serif'?'"Songti SC","STSong","SimSun",serif':z.font==='kai'?'"KaiTi","STKaiti",serif':'"Microsoft YaHei",sans-serif');
 s.fontSize=z.size+'px';el.dataset.motion=z.motion;el.dataset.quality=z.quality;
 s.colorScheme=ink(z.base)==='#1a1326'?'light':'dark';
 const sky=document.getElementById('sky').style;
 sky.backgroundImage=z.wall==='photo'&&z.src?'url("'+z.src+'")':z.wall==='mountain'?'url(sky.png)':z.wall==='gradient'?'radial-gradient(ellipse at top, '+z.back+' 0%, '+z.base+' 76%)':'none';
 sky.backgroundSize=z.fit==='stretch'?'100% 100%':z.fit;
 sky.backgroundPosition=z.pos+'% '+z.ypos+'%';
 sky.filter='blur('+z.blur+'px) brightness('+z.sky+'%)';
 document.querySelector('meta[name=theme-color]').content=z.base;
}
function controls(t){
 const select=k=>'<label>'+choices[k][0]+'<select data-theme="'+k+'">'+Object.entries(choices[k][1]).map(([v,label])=>'<option value="'+v+'" '+(v===t[k]?'selected':'')+'>'+label+'</option>').join('')+'</select></label>';
 const cards=['t','l'].includes(document.documentElement.dataset.method);
 const range=ks=>ks.filter(k=>cards||!['shine','card'].includes(k)).map(k=>{const [label,min,max]=ranges[k];return '<label>'+label+'<input type="range" data-theme="'+k+'" min="'+min+'" max="'+max+'" value="'+t[k]+'"><output>'+t[k]+'</output></label>'}).join('');
 return '<div class="choices presets">'+Object.entries(presets).map(([k,p])=>'<button data-do="preset" data-v="'+k+'"><i style="background:'+ (p.back||standard.back)+';border-color:'+(p.accent||standard.accent)+'"></i>'+k+'</button>').join('')+'</div>'+
 '<section class="themeControls">'+select('mode')+select('wall')+'<div class="line"><button data-do="wallpaper">选择本地壁纸</button><button data-do="clearPhoto">移除</button></div>'+select('fit')+
 '<h3>配色</h3><div class="colorSet">'+Object.entries(colors).filter(([k])=>cards||k!=='foil').map(([k,label])=>'<label>'+(k==='back'&&!cards?'渐变色':label)+'<input type="color" data-theme="'+k+'" value="'+t[k]+'"><input type="text" class="hex" maxlength="7" aria-label="'+(k==='back'&&!cards?'渐变':label)+'色值" data-hex="'+k+'" value="'+t[k]+'"></label>').join('')+'</div>'+
 '<h3>背景与透明度</h3>'+range(['overlay','opacity','blur','sky','pos','ypos','contrast'])+
 '<h3>显示细节</h3>'+range(['card','shine','stars','halo','round','size','density'])+select('font')+select('motion')+select('quality')+
 '<div class="line"><button data-do="themeOut">导出主题</button><button data-do="themeIn">导入主题</button><button data-do="themeReset">恢复默认</button></div></section>';
}
window.THEME={apply,clean,controls,media,presets,light,standard};
})();
