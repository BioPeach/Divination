/* Hand-drawn, themeable line art. The playable faces are the original scans. */
(()=>{
const spin=(n,fn)=>Array.from({length:n},(_,i)=>'<g transform="rotate('+360*i/n+')">'+fn(i)+'</g>').join('');
const star=(x,y,s=1)=>'<path class="ink" transform="translate('+x+' '+y+') scale('+s+')" d="M0 -8 Q.7 -1 6 0 Q.7 1 0 8 Q-.7 1 -6 0 Q-.7 -1 0 -8Z"/>';
const circles=(...r)=>r.map(x=>'<circle r="'+x+'"/>').join('');
const corner='<path d="M-106-111Q-102-177-56-192M-93-193Q-81-158-104-158M-106-140C-104-164-76-151-78-181Q-80-191-87-184Q-92-176-84-176M-108-179Q-95-178-92-194"/><path class="ink" d="M-99-184q2 14-11 15 9-6 11-15M-75-193q-4 12 10 14-7-5-10-14"/>'+star(-94,-166,.88);
const top='<path d="M-84-190 Q-56-158-52-134 L0-77 52-134 Q56-158 84-190 M-83-188 Q0-127 83-188 M-106-132 Q0-230 106-132 M-108-106 Q0-8 108-106"/><path opacity=".6" d="M-106-123 Q0-219 106-123M-108-112Q0-22 108-112M-93-83Q0-123 93-83"/><path stroke-width="2" class="ink" d="M-26-138A27 27 0 0 0 26-138 A31 31 0 0 1-26-138Z"/><path d="M-22-131A22 22 0 0 0 22-131 M0-194v33 M-6-181 0-191 6-181 0-172Z"/>'+star(0,-139,1.47)+star(-68,-114,.96)+star(68,-114,.96)+star(-35,-151,.65)+star(35,-151,.65)+star(-90,-57,.8)+star(90,-57,.8)+star(0,-101,.52);
const rays=spin(40,i=>'<path '+(i%2?'opacity=".65"':'class="ink"')+' d="M-1 -40 L0 -'+(i%5===0?86:i%2?56:66)+' 1 -40Z"/>');
const flame=spin(16,i=>'<path class="ink" d="M-2-39 Q-7-49 -1-57 Q1-62 0-66 Q5-59 1-54 Q-2-48 2-39Z" transform="rotate(5)"/>');
const mid=circles(36,39,74,79,94,99)+'<circle r="90" stroke-dasharray="1 6"/>'+spin(8,i=>star(0,-92,i%2?.92:1.2)+
 '<path opacity=".65" d="M0-73 L28-67 L0-96 L-28-67Z"/>')+rays+flame+
 '<path stroke-width="2.3" d="M-29 0Q0-29 29 0Q0 29-29 0ZM-26-8Q0-34 26-8M-26 8Q0 34 26 8"/><circle r="12" stroke-width="1.8"/><circle r="8" class="ink"/><circle cx="3" cy="-4" r="3" fill="var(--back)" stroke="none"/>'+star(0,-26,.65)+star(0,26,.65);
let dots='';
for(let j=1;j<=65;j++){
 let x=(j*3299%189)-94,y=-((j*2179%163)+12);
 if(Math.hypot(x,y)>101)dots+='<circle class="ink" r="'+(j%5===0?1.4:.8)+'" cx="'+x+'" cy="'+y+'"/>';
}
const ornament=top+corner+'<g transform="scale(-1 1)">'+corner+'</g>'+dots;
let back='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-120 -206 240 412" preserveAspectRatio="none"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.35"><rect x="-115" y="-201" rx="10" width="230" height="402" stroke-width="2"/><rect x="-109" y="-195" rx="6" width="218" height="390"/><rect x="-105" y="-191" rx="25" width="210" height="382" stroke-width=".7"/>'+spin(2,()=>ornament)+mid+'</g></svg>';
const orbit='<svg aria-hidden="true" class="orbit" viewBox="-500 -500 1000 1000"><g fill="none" stroke="currentColor" stroke-width=".8">'+circles(310,350,359,403,409,451)+'<circle r="382" stroke-dasharray="1 6"/>'+spin(120,i=>'<path d="M0-404 v'+(i%10===0?37:i%5===0?24:9)+'"/>')+spin(12,i=>'<path d="M0 -450L-202 -350 0 -349 202 -350Z" opacity=".6"/><circle r="4" cy="-450"/>'+star(0,-424,1.6))+spin(4,()=>'<path d="M0 -430V-466M-16-448H16M-7-455L7-441M-7-441L7-455"/>')+'</g></svg>';
const swoosh='<svg width="86" height="20" viewBox="0 0 86 20"><g color="currentColor" fill="currentColor">'+star(73,10,1.1)+star(57,10,.46)+'<path d="M0 10 L48 9 52 10 48 11Z"/><circle cx="83" cy="10" r="1"/></g></svg>';
let points='';
for(let i=0;i<110;i++)points+='<i style="left:'+((i*13.5481+11)%100)+'%;top:'+((i*37.837+7)%98)+'%;--tw:'+(i%3+1)+'px;animation-delay:-'+(i%9)+'s"></i>';
document.getElementById('stars').innerHTML=points;
window.ART={back,orbit,swoosh};
})();
