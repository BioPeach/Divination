(()=>{
const options=[['eye','星月之眼'],['gold','黑金日蚀'],['purple','紫金星芒'],['flower','银月莲华'],['star','薄荷晨星'],['silver','银辉玫瑰'],['blue','幻彩玫瑰'],['wheel','命运之轮'],['bloom','星辰花窗']];
const spin=(n,p)=>Array.from({length:n},(_,i)=>'<g transform="rotate('+360*i/n+')">'+p+'</g>').join('');
const pattern='<svg viewBox="-120 -206 240 412" class="extraBack"><g stroke="currentColor" fill="none" stroke-width="1.4"><rect x="-114" y="-200" width="228" height="400" rx="11" stroke-width="2"/><rect x="-108" y="-194" width="216" height="388" rx="32"/>'+spin(2,'<path d="M-102-100 Q0-264 102-100 M-102-80 Q0-260 102-80 M-75-193 0-100 75-193 M-48-193 Q0-110 48-193"/><circle cy="-184" r="4"/><circle cy="-129" r="4"/>')+'<circle r="98"/>'+spin(36,'<path d="M-9-96L0-112 9-96"/>')+'<circle r="89" stroke-dasharray="2 4"/>INNER</g></svg>';
const ornament=pattern.replace('INNER',spin(16,'<ellipse rx="16" ry="42" cy="-42"/><circle cy="-78" r="3"/>')+'<circle r="24"/><circle r="30"/>');
const wheel=pattern.replace('INNER','<circle r="83"/><circle r="57"/><circle r="18"/>'+spin(8,'<path d="M0 0V-51 M-6-45L0-52 6-45"/><circle r="3" cy="-38"/>')+['T','א','A','ה','R','ו','O','ה'].map((v,i)=>'<text transform="rotate('+45*i+')" fill="currentColor" stroke="none" y="-62" text-anchor="middle" font-family="serif" font-size="21">'+v+'</text>').join(''));
function picture(k){
 if(k==='eye')return ART.back;
 if(k==='wheel')return wheel;
 if(k==='bloom')return ornament;
 if(k==='custom')return '<i class="paint custom" style="background-image:var(--customBack);background-size:var(--backFit);background-position:var(--backPos)"></i>';
 const file=['gold','purple','flower','star','silver','blue'].includes(k)?k+'.png':'';
 return file?'<i class="paint '+k+'"><img draggable="false" alt="" src="backs/'+file+'"></i>':ART.back;
}
function normalize(t={}){
 const src=typeof t.photo==='string'&&t.photo.length<7100000&&/^data:image\/(jpeg|jpg|png|gif|webp);base64,[a-z0-9+/=]+$/i.test(t.photo)?t.photo:'';
 const position=x=>Number.isFinite(+x)?Math.min(100,Math.max(0,+x)):50;
 return {key:options.some(([k])=>k===t.key)||t.key==='custom'&&src?t.key:'eye',photo:src,x:position(t.x),y:position(t.y),fit:['cover','contain','stretch'].includes(t.fit)?t.fit:'cover'};
}
function apply(t){
 const style=document.documentElement.style;
 style.setProperty('--customBack',t.photo?'url("'+t.photo+'")':'none');
 style.setProperty('--backFit',t.fit==='stretch'?'100% 100%':t.fit);
 style.setProperty('--backPos',t.x+'% '+t.y+'%');
}
window.BACKS={options,picture,normalize,apply};
})();
