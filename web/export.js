/* Build an offline snapshot from the same report DOM, styles and card art as the reading screen. */
window.ExportSheet=(()=>{
'use strict';
const $=(root,selector)=>root.querySelector(selector);
const padded=n=>String(n).padStart(3,'0');
const stage=()=>new Promise(resolve=>setTimeout(resolve,0));
const png=canvas=>new Promise((resolve,reject)=>canvas.toBlob(blob=>{
 if(blob)resolve(blob);else reject(Error('图片过大，请尝试简洁版'));
},'image/png'));
async function thumbnail(src,width){
 const image=new Image();
 image.src=src;
 await image.decode();
 const canvas=document.createElement('canvas');
 canvas.width=Math.min(width,image.naturalWidth);
 canvas.height=Math.round(canvas.width*image.naturalHeight/image.naturalWidth);
 const ctx=canvas.getContext('2d');
 ctx.imageSmoothingQuality='high';
 ctx.drawImage(image,0,0,canvas.width,canvas.height);
 return canvas.toDataURL('image/jpeg',.94);
}
// Split at a row or paragraph boundary rather than cutting through a glyph or card.
function pageBounds(frame,height,limit){
 const bounds=[0];
 if(height>limit){
  const top=frame.getBoundingClientRect().top,breaks=[];
  for(const el of frame.querySelectorAll('.briefRow,.prose p,.readBrief,.longHeading,.printNote,footer')){
   const rect=el.getBoundingClientRect();
   breaks.push(Math.floor(rect.top-top));
   if(rect.height>limit){
    const range=document.createRange();
    range.selectNodeContents(el);
    for(const line of range.getClientRects())breaks.push(Math.floor(line.top-top-2));
   }
  }
  while(height-bounds.at(-1)>limit){
   const end=bounds.at(-1)+limit;
   bounds.push(breaks.filter(y=>y<=end&&y>bounds.at(-1)).at(-1)||end);
  }
 }
 bounds.push(height);
 return bounds;
}
async function snapshot(html,cache,active){
 const asset=(src,size)=>{
  if(!cache.has(src))cache.set(src,thumbnail(src,size));
  return cache.get(src);
 };
 const root=document.documentElement;
 const width=Math.max(420,Math.min(760,root.clientWidth)),scale=1140/width;
 const mount=document.createElement('div'),frame=document.createElement('div');
 mount.className='shotMount';mount.inert=true;
 frame.className='exportShot';frame.style.width=width+'px';
 const template=document.createElement('template');template.innerHTML=html;
 // Only bundle the built-in landscape. Personal wallpaper never goes to the clipboard.
 const wall=document.querySelector('#sky').style.backgroundImage;
 if(wall.includes('sky.png')){
  frame.style.backgroundImage='url("'+await asset('sky.png',980)+'")';
 }else if(wall.startsWith('radial-gradient'))frame.style.backgroundImage=wall;
 for(const img of template.content.querySelectorAll('img')){
  if(!active())return [];
  img.src=await asset(img.getAttribute('src'),240);
 }
 frame.append(template.content);mount.append(frame);
 document.body.append(mount);
 try{
  await Promise.all([document.fonts.ready,...Array.from(frame.querySelectorAll('img'),img=>img.decode())]);
  const theme=Array.from(root.style).filter(key=>key!=='--customBack').map(key=>key+':'+root.style.getPropertyValue(key)).join(';');
  const css=Array.from(document.querySelectorAll('link[rel=stylesheet]'),link=>Array.from(link.sheet.cssRules,rule=>rule.cssText).join('\n')).join('\n');
  const height=Math.ceil(frame.getBoundingClientRect().height);
  const bounds=pageBounds(frame,height,Math.floor(11600/scale));
  const body=new XMLSerializer().serializeToString(frame);
  const pages=[];
  for(let i=1;i<bounds.length;i++){
   if(!active())return [];
   const y=bounds[i-1],h=bounds[i]-y;
   const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+h+'" viewBox="0 '+y+' '+width+' '+h+'">'+
    '<style><![CDATA['+css+'\n:root{'+theme+'}]]></style>'+
    '<foreignObject width="'+width+'" height="'+height+'">'+body+'</foreignObject></svg>';
   const image=new Image();
   image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
   await image.decode();
   const canvas=document.createElement('canvas');
   canvas.width=1140;canvas.height=Math.ceil(h*scale);
   canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
   pages.push(await png(canvas));
   canvas.width=canvas.height=0;
  }
  return pages;
 }finally{mount.remove()}
}

// Store files without recompression. Keep images as Blobs and buffer only one file for its CRC.
const crcTable=Uint32Array.from({length:256},(_,v)=>{
 for(let i=0;i<8;i++)v=(v>>>1)^((v&1)?0xedb88320:0);
 return v;
});
function archive(){
 const parts=[],index=[],now=new Date();
 const time=now.getHours()<<11|now.getMinutes()<<5|now.getSeconds()>>1;
 const date=(now.getFullYear()-1980)<<9|(now.getMonth()+1)<<5|now.getDate();
 let offset=0;
 async function add(filename,blob){
  const name=new TextEncoder().encode(filename);
  const local=new DataView(new ArrayBuffer(30)),central=new DataView(new ArrayBuffer(46));
  let crc=-1;
  for(const byte of new Uint8Array(await blob.arrayBuffer()))crc=crcTable[(crc^byte)&255]^(crc>>>8);
  local.setUint32(0,0x04034b50,true);local.setUint16(4,20,true);
  local.setUint16(6,0x800,true); // UTF-8 filenames
  local.setUint16(10,time,true);local.setUint16(12,date,true);
  local.setUint32(14,~crc,true);local.setUint32(18,blob.size,true);local.setUint32(22,blob.size,true);
  local.setUint16(26,name.length,true);
  central.setUint32(0,0x02014b50,true);central.setUint16(4,20,true);
  new Uint8Array(central.buffer,6,26).set(new Uint8Array(local.buffer,4,26));
  central.setUint32(42,offset,true);
  parts.push(local,name,blob);index.push(central,name);
  offset+=30+name.length+blob.size;
  if(offset>=0xffffffff)throw Error('文件过大，请分批导出');
 }
 function finish(){
  const end=new DataView(new ArrayBuffer(22));
  end.setUint32(0,0x06054b50,true);
  for(const pos of [8,10])end.setUint16(pos,index.length/2,true);
  end.setUint32(12,index.reduce((size,a)=>size+a.byteLength,0),true);
  end.setUint32(16,offset,true);
  return new Blob([...parts,...index,end],{type:'application/zip'});
 }
 return {add,finish};
}
function open(records,{content,ic,download}){
 const batch=records.length>1,cache=new Map(),box=document.createElement('dialog');
 const hasNotes=records.some(r=>r.note&&String(r.note).trim());
 const choice=(group,key,label,icon,on=false)=>'<label><input type="radio" name="'+group+'" value="'+key+'" '+(on?'checked':'')+'><span>'+ic(icon)+label+'</span></label>';
 const btn=(id,body,cls='')=>'<button type="button" id="'+id+'" class="'+cls+'">'+body+'</button>';
 box.className='shareSheet';
 box.setAttribute('aria-labelledby','shareTitle');
 box.innerHTML='<div class="dialoghead"><h2 id="shareTitle">'+(batch?'批量导出 · '+records.length+' 条':records[0].method?'导出解读':'导出牌局')+'</h2>'+
  '<button type="button" id="dismissExport" class="icon" aria-label="关闭">'+ic('X')+'</button></div>'+
  '<div class="dialogbody">'+
   '<div class="shareOptions"><fieldset><legend>导出形式</legend>'+choice('format','text','纯文案','Copy',true)+choice('format','image','图文','Image')+'</fieldset>'+
    '<fieldset><legend>解读内容</legend>'+choice('length','brief','简洁','List')+choice('length','full','全文','BookOpen',true)+'</fieldset>'+
    (hasNotes?'<label class="tick"><input type="checkbox" id="includeNotes">附上我的笔记</label>':'')+'</div>'+
   '<div class="shareLabel"><span id="exportHint" class="note"></span>'+
   (batch?'<div class="switchRecord"><button type="button" class="icon" id="prevRecord" aria-label="上一条">'+ic('ChevronLeft')+'</button><small id="pageNo"></small><button type="button" class="icon" id="nextRecord" aria-label="下一条">'+ic('ChevronRight')+'</button></div>':'')+'</div>'+
   '<div id="sharePreview" aria-label="导出预览"></div></div>'+
  '<div class="dialogfoot"><span role="status" id="exportStatus" class="note"></span>'+btn('saveExport','','ghost')+btn('copyExport','','solid')+'</div>';
 const get=s=>$(box,s),preview=get('#sharePreview'),save=get('#saveExport'),copy=get('#copyExport'),status=get('#exportStatus');
 let pos=0,ticket=0,urls=[],current,working=false;
 const options=()=>({picture:get('[name=format]:checked').value==='image',brief:get('[name=length]:checked').value==='brief',notes:!!get('#includeNotes')?.checked});
 const revoke=()=>{urls.forEach(url=>URL.revokeObjectURL(url));urls=[]};
 const active=id=>box.open&&ticket===id;
 const lock=on=>{
  working=on;
  for(const input of box.querySelectorAll('input,button:not(#dismissExport)'))input.disabled=on;
  if(batch){get('#prevRecord').disabled=on||!pos;get('#nextRecord').disabled=on||pos===records.length-1}
 };
 const showText=text=>{
  const area=document.createElement('textarea');
  area.setAttribute('aria-label','文案预览');area.readOnly=true;area.value=text;
  preview.replaceChildren(area);
  return area;
 };
 async function show(){
  const id=++ticket,opts=options();
  const {picture,brief}=opts;
  current=null;revoke();status.textContent='';preview.scrollTop=0;
  copy.disabled=save.disabled=true;
  if(batch){
   get('#pageNo').textContent=(pos+1)+' / '+records.length;
   get('#prevRecord').disabled=!pos;get('#nextRecord').disabled=pos===records.length-1;
  }
  get('#exportHint').textContent=(batch?'单条预览 · ':'')+(records[pos].method?(brief?'图示与基础信息':'基础信息与完整解读'):(brief?'牌位、牌面与基础牌义':'基础牌义与完整牌阵详解'))+(['bazi','ziwei','astro'].includes(records[pos].method)?' · 分享前请检查出生资料':'');
  preview.textContent='正在生成预览…';
  try{
   const entry=content(records[pos],opts);
   const pages=picture?await snapshot(entry.html(),cache,()=>active(id)):[];
   if(!active(id))return;
   current={...entry,pages};
   const zip=batch||pages.length>1;
   if(picture){
    preview.replaceChildren();
    pages.forEach((blob,i)=>{
     const img=new Image();img.src=URL.createObjectURL(blob);urls.push(img.src);
     img.alt='解牌界面 · 第 '+(i+1)+' 张';
     preview.append(img);
     if(pages.length>1){
      const button=document.createElement('button');
      button.type='button';button.className='ghost copyPage';
      button.textContent='复制第 '+(i+1)+' 张图';
      button.onclick=()=>copyImage(blob,id);
      preview.append(button);
     }
    });
   }else showText(entry.text);
   save.innerHTML=ic('Download')+(zip?'下载 ZIP':picture?'保存图片':'保存 TXT');
   copy.innerHTML=ic('Copy')+(picture?(pages.length>1?'复制本局文案':batch?'复制本局图文':'复制图文'):batch?'复制全部文案':'复制文案');
   status.textContent=pages.length>1?'本局分为 '+pages.length+' 张图，下载可保存全部。':zip?(picture?'每局含 TXT 和解牌图片':'每局一份 TXT'):'';
   copy.disabled=save.disabled=false;
  }catch(e){
   if(active(id))preview.textContent=picture?'图片生成失败，请重试或改用纯文案。':'无法读取这条记录，请检查输入。';
  }
 }
 const allText=opts=>records.map(r=>content(r,opts).text).join('\n\n──────────\n\n');
 async function copyImage(image,id){
  if(working||!active(id))return;
  lock(true);
  try{
   await navigator.clipboard.write([new ClipboardItem({'image/png':image})]);
   if(active(id))status.textContent='图片已复制';
  }catch{if(active(id))status.textContent='请长按图片或下载 ZIP 保存。'}
  finally{if(active(id))lock(false)}
 }
 copy.onclick=async()=>{
  if(!current||working)return;
  const opts=options(),id=ticket;
  const image=current.pages.length===1?current.pages[0]:null;
  lock(true);
  let text;
  try{
   text=batch&&!opts.picture?allText(opts):current.text;
   if(image){
    await navigator.clipboard.write([new ClipboardItem({'image/png':image,'text/plain':new Blob([text],{type:'text/plain'})})]);
   }else await navigator.clipboard.writeText(text);
   if(active(id))status.textContent=image?'图文已复制':'文案已复制';
  }catch(e){
   if(!active(id))return;
   if(image){
    lock(false);await copyImage(image,id);
    if(active(id)&&status.textContent==='请长按图片或下载 ZIP 保存。')status.textContent='请长按图片或点「保存图片」。';
   }
   else if(text){
    const area=showText(text);area.focus();area.select();
    let copied=false;
    try{copied=document.execCommand('copy')}catch{}
    status.textContent=copied?'文案已复制':'已选中文案，请手动复制';
   }else status.textContent='复制失败，请检查所选记录';
  }finally{if(active(id))lock(false)}
 };
 save.onclick=async()=>{
  if(!current||working)return;
  const id=ticket,opts=options(),kind=opts.brief?'简洁':'全文';
  const filename=(r,i)=> (batch?padded(i+1)+'-':'')+'占卜-'+r.spread.name.replace(/[\\/:*?"<>|\x00-\x1f]/g,'_')+'-'+kind;
  lock(true);
  try{
   if(!batch&&current.pages.length<=1){
    const file=filename(records[0],0);
    if(opts.picture)download(file+'.png',current.pages[0]);
    else download(file+'.txt',current.text,'text/plain;charset=utf-8');
   }else{
    const zip=archive();
    for(let i=0;i<records.length;i++){
     if(!active(id))return;
     status.textContent='正在打包 '+(i+1)+' / '+records.length;
     await stage();
     const item=records[i],base=filename(item,i),entry=i===pos?current:content(item,opts);
     await zip.add(base+'.txt',new Blob([entry.text]));
     if(opts.picture){
      const pages=i===pos?current.pages:await snapshot(entry.html(),cache,()=>active(id));
      for(const [page,blob] of pages.entries())await zip.add(base+(pages.length>1?'-'+padded(page+1):'')+'.png',blob);
     }
    }
    if(!active(id))return;
    download('占卜-'+records.length+'条-'+kind+(opts.picture?'图文':'文案')+'.zip',zip.finish());
   }
   status.textContent='已开始下载';
  }catch(e){if(active(id))status.textContent='导出失败，请重试或分批导出。'}
  finally{if(active(id))lock(false)}
 };
 box.onchange=show;
 if(batch){
  get('#prevRecord').onclick=()=>{pos--;show()};
  get('#nextRecord').onclick=()=>{pos++;show()};
 }
 get('#dismissExport').onclick=()=>box.close();
 box.onclick=e=>{
  if(e.target!==box||working)return;
  const r=box.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)box.close();
 };
 box.onclose=()=>{ticket++;revoke();cache.clear();box.remove()};
 document.body.append(box);box.showModal();show();
}
return {open};
})();
