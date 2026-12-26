(()=>{
 const $=s=>document.querySelector(s);
 const send=action=>{
  if(!window.opener||window.opener.closed){
   $('#draw').disabled=true;$('#brief').textContent='请从占卜的设置重新打开小组件。';return;
  }
  window.opener.postMessage({widget:action,deck:$('#deck').value},location.origin);
 };
 let last='';
 window.addEventListener('message',event=>{
  const m=event.data;
  if(event.origin!==location.origin||event.source!==window.opener||!m?.daily||m.deck!==$('#deck').value)return;
  $('#draw').disabled=false;
  const key=JSON.stringify(m);
  if(key===last)return;
  last=key;
  for(const [name,value] of Object.entries(m.colors))document.documentElement.style.setProperty(name,value);
  $('#date').textContent=m.date;
  $('#face').classList.toggle('closed',!m.face);
  $('#face img').src=m.face||'wheel.svg';$('#face img').alt=m.title||'待抽牌';
  $('#face img').classList.toggle('reversed',m.reversed);
  $('#draw').hidden=!!m.face;
  $('#card').textContent=m.title||'今日运势';
  $('#brief').textContent=m.brief||'每天一张，和主窗口共用同一张牌';
  $('details').hidden=!m.face;$('details').open=false;
  $('article').replaceChildren(...(m.paragraphs||[]).map(text=>{const p=document.createElement('p');p.textContent=text;return p}));
 });
 $('#draw').onclick=()=>{$('#draw').disabled=true;send('draw')};
 $('#deck').onchange=()=>{$('#draw').disabled=true;send('read')};
 send('read');setInterval(()=>send('read'),2500);
})();
