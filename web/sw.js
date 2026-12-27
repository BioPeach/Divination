/* Installs only on HTTPS, outside the LAN host. Caches artwork locally. */
const prefix='divination-'+new URL(self.location).pathname+'-',current=prefix+'1.2.0'+'-cards16';
const assets=['guide.js','methods.js', 'symbols.js', 'vendorEast.js', 'east.js', 'vendorAstro.js', 'astro.js','astroExtra.js','astroStudio.js', 'yiData.js', 'yi.js', 'review-notes.js', 'methods.css', 'east.css', 'astro.css', 'yi.css','./','index.html','AGPL-3.0.txt','app.webmanifest','config.js','art.js','backs.js','theme.js','widget.html','widget.js','addons.js','sync.js','export.js','app.js','core.js','style.css','extras.css','read.js','lens.js','long.js','vendor/elements.js','relations.js','season.js','story.js','context.js','vendor/reading-index.js','support.js','questions.js','sky.png','wheel-192.png','wheel-512.png','wheel.ico','wheel.svg','spreads.js','lenormand.js','cards.js','vendor/icons.js','vendor/qr.js','vendor/names.js','vendor/lenormand.js','backs/gold.png','backs/purple.png','backs/flower.png','backs/star.png','backs/silver.png','backs/blue.png'];
for(const key of ['tarot-json','obsidian-tarot-practice','lenormand','lenormand-cross','arcanite','fateguide','lucide','qrcode'])assets.push('vendor/'+key+'-LICENSE.txt');
for(const [suit,count] of Object.entries({m:22,w:14,c:14,s:14,p:14,l:36}))for(let i=0;i<count;i++){
 const n=i+(suit==='m'?0:1);
 assets.push('cards/'+suit+String(n).padStart(2,'0')+(suit==='l'?'.png':'.jpg'));
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(current);
 for(let i=0;i<assets.length;i+=8)await c.addAll(assets.slice(i,i+8).map(k=>new Request(k,{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const name of await caches.keys())if((name.startsWith(prefix)||name.startsWith('wushu-'+new URL(self.location).pathname+'-'))&&name!==current)await caches.delete(name);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);
 if(url.origin!==location.origin||e.request.method!=='GET'||!url.href.startsWith(self.registration.scope)||url.pathname.includes('/api/'))return;
 e.respondWith(caches.open(current).then(async c=>(await c.match(e.request,{ignoreSearch:true}))||fetch(e.request)));
});
