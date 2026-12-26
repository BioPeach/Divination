// Use the actual URL builder and the browser decoder in both distribution formats.
const assert = require('node:assert/strict');
module.exports=async function verifyImages(page,platform) {
  const stats=await page.evaluate(async()=>{
    const urls=new Set();
    for(const c of [...W.cards.t,...W.cards.l]){
      const url=W.face(c.id);
      if(c.suit!=='l' && W.face(c.id+'-')!==url)throw Error('Reverse artwork '+c.id);
      urls.add(url);
    }
    const cards=urls.size;
    let vectors=0;
    const wrap=document.createElement('div');
    wrap.style.cssText='position:fixed;left:-2000px;top:0;width:140px;height:240px';
    document.body.append(wrap);
    try{
      for(const [key] of BACKS.options){
        wrap.innerHTML=BACKS.picture(key);
        const el=wrap.querySelector('img');
        if(el)urls.add(el.getAttribute('src'));
        else{
          const bounds=wrap.querySelector('svg')?.getBBox();
          if(!bounds||!(bounds.width>0&&bounds.height>0))throw Error('Empty back '+key);
          vectors++;
        }
      }
    }finally{wrap.remove()}
    const backs=urls.size-cards+vectors;
    for(const k of ['sky.png','wheel-192.png','wheel-512.png','wheel.svg','wheel.ico'])urls.add(k);
    const queue=[...urls],fail=[];
    async function load(){
      while(queue.length){
        const src=queue.shift(),img=new Image();
        img.src=src;
        try{
          await img.decode();
          if(!img.naturalWidth||!img.naturalHeight)throw Error();
          if(src.startsWith('cards/')&&img.naturalWidth>=img.naturalHeight)throw Error();
        }catch{fail.push(src)}
      }
    }
    await Promise.all(Array.from({length:5},load));
    return {cards,backs,vectors,total:urls.size,fail};
  });
  assert.deepEqual(stats,{cards:114,backs:9,vectors:3,total:125,fail:[]});
  console.log('PASS',platform,'114 faces, 9 backs, wallpaper and 4 app icons decoded');
};
