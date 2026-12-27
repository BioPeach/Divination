/* Local narrative. A path is a meaningful reading order, which need not follow the deal. */
(()=>{
'use strict';
const {card,topic,rev,orient,explain,connection,element,elementChange,elementRoles,pair}=W;
const quote=s=>'「'+s+'」';
const clean=s=>String(s||'').replace(/\s+/g,' ').trim();
const sentence=s=>s&&s+(/[。！？!?…]$/.test(s)?'':'。');
const contrary=(a,b)=>['火水','水火','风土','土风'].includes(a+b);
const focus=r=>{
 const t=[r.q,r.background,...(r.choices||[])].filter(Boolean).join(' ');
 const love=/复合|和好|感情|情感|情侣|交往|恋爱|暧昧|约会|夫妻|前任|伴侣|喜欢我|喜欢他|喜欢她|爱我|断联|婚|分手|男友|女友|[男女]朋友|在一起|他对我|她对我/;
 if(love.test(r.q)||/这段关系|两个人的关系|我们的关系|我和[他她]的关系/.test(r.q)&&!/同事|合作|职场|老板|主管/.test(r.q))return '关系';
 if(/同事|工作|事业|团队|项目|客户|跳槽|升职|转岗|面试|求职|创业|老板|合作|offer/i.test(r.q)&&!/论文|学业|毕业|研究/.test(r.q))return '工作';
 if(love.test(t)||/没有以前热情|感到冷淡|对方.*冷淡/.test(t))return '关系';
 if(/论文|学业|课程|学习|学校|读研|考试|考研|备考|高考|考公|毕业|研究|复习|成绩|录取|留学/.test(t))return '学业';
 if(/工作|职业|岗位|跳槽|公司|老板|项目|面试|事业|升职|同事|合作|录用|求职|离职|转岗|入职|创业|offer/i.test(t))return '工作';
 if(/钱|财|收入|存款|预算|开销|支出|报酬/.test(t))return '资源';
 if(r.spread.id==='time-duo'||/关系|我们|相处|他(?!人|的工作|们|项|处|事)|她|彼此|朋友|家人|父母|孩子|联系|对方/.test(t))return '关系';
 if(/学业|考试|专业选择/.test(r.spread.name))return '学业';
 if(/金钱|财务|财富/.test(r.spread.name))return '资源';
 return ({关系:'关系',事业:'工作',成长:'自我'})[r.spread.cat]||(/关系|缘分/.test(r.spread.name)?'关系':'');
};
function frame(r){
 const s=r.spread,id=s.id,n=r.values.length,ix=r.values.map((_,i)=>i),range=(a,b)=>ix.slice(a,b);
 const grid=()=>[...new Set(s.slots.map(p=>p.y))].map(y=>ix.filter(i=>s.slots[i].y===y));
 let paths=[ix],type='open',pivot=s.slots.findIndex(p=>/核心|现状|现在|焦点|中心|当下|当前/.test(p.label));
 if(n===1)type='one';
 else if(n===5&&id==='t-四季牌阵'){type='season';paths=[[0,1],[0,2],[0,3],[0,4]];pivot=0}
 else if(r.deck==='t'&&n===5&&(id==='time-duo'||/过去/.test(s.slots[0].label)&&/指示/.test(s.slots[3].label)&&/指示/.test(s.slots[4].label))){type='duo';paths=[[0,1,2]];pivot=1}
 else if(n===5&&['choice','l-choice','t-留与走','t-工作抉择'].includes(id)){
   type='choice';paths=[[0,1,3],[0,2,4]];pivot=0;
 }else if(n===9&&id==='t-三选一'){
   type='three';paths=[[0,3,6],[1,4,7],[2,5,8]];pivot=4;
 }else if(n===7&&['t-关系之镜','t-婚姻关系','l-mirror','t-选择之门'].includes(id)){
   type='mirror';paths=[[0,2,4,6],[1,3,5,6]];pivot=6;
 }else if(n===10&&['waite-cross','celtic-cross'].includes(id)){
   type='celtic';pivot=0;
   const classic=id==='waite-cross';paths=[[0,1],[classic?3:2,0,classic?2:4],[classic?4:3,0,5],[6,7,8,9]];
 }else if(n===5&&['l-cross','t-五张十字'].includes(id)){
   type='cross';paths=[[1,0,2],[3,0,4]];pivot=0;
  }else if(n===5&&['t-大十字','t-爱情十字','t-爱情大十字','t-友谊之树','t-十字路口','t-内在小孩','t-梦境解析','t-职业发展','t-学业规划','t-财务整理','t-周运概览','t-节气之门','gypsy'].includes(id)){
  type='axes';pivot=id==='gypsy'?4:0;paths=pivot?[[2,4,3],[0,4,1]]:[[1,0,2],[3,0,4]];
 }else if(n===5&&['t-缘分之桥','t-沟通之桥','t-亲子对话','t-职场关系'].includes(id)){
  type='bridge';pivot=4;paths=[[0,2,4],[1,3,4]];
 }else if(n===4&&['t-钻石展开法','t-暧昧期','t-信任与界限','t-利弊分析','t-自我认知','t-情绪梳理','t-面试准备','t-金钱关系','t-新月许愿'].includes(id)){
  type='diamond';pivot=0;paths=[[0,1,3],[0,2,3]];
 }else if(n===4&&id==='t-恋人金字塔'){
  type='pyramid';pivot=2;paths=[[0,2,3],[1,2]];
 }else if(n===7&&['t-道路牌阵','t-人生方向'].includes(id)){
  type='road';pivot=0;paths=[[0,1,2,3],[0,6,5,4]];
 }else if(n===8&&id==='venus'){
  type='venus';
  if(s.slots[5].label==='可能结果'){
    pivot=4;paths=[[0,1],[2,3],[6,7],[4,5]];
  }else{pivot=6;paths=[[0,2],[1,3],[4,6,5],[6,7]]}
 }else if(['t-七星阵','t-曼陀罗','t-家庭关系','t-月运六面'].includes(id)&&[7,9].includes(n)){
  type='hub';pivot=n-1;paths=range(0,pivot/2).map(i=>[i,pivot,i+pivot/2]);
 }else if(['t-月度展望','t-季度展望'].includes(id)&&[4,5].includes(n)){
  type='period';pivot=0;paths=[range(1,n)];
 }else if(n===9&&['l-9','t-九宫格'].includes(id)){
   type='box';paths=grid();pivot=4;
 }else if(n===36&&['l-gt8','l-gt9'].includes(id)){
   type='table';paths=grid();
  const query=clean([r.q,r.background].join(' '));
  const named=LEN.find(c=>query.includes('以'+c.name+'为')||['主题牌','中心牌','人物牌','指示牌'].some(k=>new RegExp(k+'[是为：: ]*'+c.name).test(query)));
  const target=named?.id||({关系:'l24',工作:'l35',资源:'l34',学业:'l26'})[focus(r)];
   pivot=target?Math.max(0,r.values.indexOf(target)):0;
 }else if(n===7&&id==='horse'&&s.slots[0].label==='核心提醒'){
   // Holistic Tarot, Appendix A. Deal from the crown, read the arc, return to the crown.
   type='horse';pivot=0;paths=[[5,3,1,2,4,6,0]];
 }else if(n===10&&id==='t-生命之树'&&s.slots[0].label.includes('目标')){
   type='tree';pivot=5;paths=[[0,1,3,5],[0,2,4,5],[6,5,7],[8,9]];
 }else if(n===7&&id==='hex'){
   type='hex';paths=[[0,1,2],[3,4,5],[2,5,6]];pivot=6;
 }else if(id==='year13'&&n===13){type='year';paths=[range(0,12)];pivot=12}
 else if(id==='t-黄金黎明十五张'&&n===15){
   // The five triples are read spatially. Keep the grouped deal of saved hands.
   type='golden';pivot=0;
   paths=s.slots[0].label==='处境核心'?[[1,0,2],[3,7,11],[12,8,4],[13,9,5],[6,10,14]]:[0,3,6,9,12].map(i=>[i+1,i,i+2]);
 }
 else if(['waite42','waite35','full','l-square','l-monthly','t-项目复盘','t-跨年回顾'].includes(id)){type='rows';paths=grid()}
 else if(/^l-(3|5|7|love)$/.test(id)){type='line';pivot=Math.floor(n/2)}
 else if(n===3&&/过去|起因/.test(s.slots[0].label)&&/未来|走向/.test(s.slots[2].label)){type='time';pivot=1}
 else if(id==='three-card-sao'&&n===3){type='act';pivot=1}
 else if(s.cat==='时间'||id==='l-day'||id==='l-clock')type='calendar';
 if(pivot<0)pivot=n===2?0:Math.floor(n/2);
 const cards=r.values.map((v,i)=>{
  const p=s.slots[i],c=card(v),len=r.deck==='l',e=len?'':element(v);
  const [pic,body]=explain(v).split('\n');
  return {i,v,label:clean(p.label),note:clean(p.desc),c,name:c.name,full:orient(v)+c.name,t:topic(v),e,
   pic:len?'':pic,body:len?pic:body,...(len?{}:W.character(v))};
 });
 return {r,s,n,type,pivot,cards,used:new Set(),weights:new Set(),usedPairs:0,linkKinds:new Set(),paths:paths.map(row=>row.map(i=>cards[i])),domain:focus(r),head:cards[pivot],end:cards[n-1]};
}
function opening(f){
 const {r,head:h,type,n,cards:z,end}=f,a=z[0],second=z[1];
 if(n===1)return (r.mode==='a'?'今天抽到的是':'这次落在'+quote(a.label)+'上的是')+a.full+'。'+(r.deck==='l'?'可以从'+a.t+'这条线索观察眼前的事。':'这张牌把注意力放在'+a.t+'上。');
 let text=r.sign?'用'+card(r.sign).name+'作指示牌，先把'+topic(r.sign)+'放在心里。':'';
 switch(type){
 case 'duo':return text+'这条时间线从'+a.full+'开始，经过当下的'+second.full+'，走向'+z[2].full+'。判断这段关系会怎样发展，要把两个人各自的处境一起放进来。';
 case 'time':return text+'这段经历里，最值得细看的地方在'+second.name+'。从'+a.name+'所说的'+a.t+'，到'+end.name+'所指的「'+end.t+'」，中间发生了什么，决定了这条时间线该怎么读。';
 case 'horse':return text+'先从左下方的'+z[5].full+'看起。过去留下的'+z[5].t+'，到了当下的'+z[3].name+'这里，怎样影响你面对接下来的'+z[1].t+'？沿右边看完外界的影响和可能的结果，再回到拱顶的'+h.name+'，才能读懂它的提醒。';
 case 'tree':return text+'从树顶的'+z[0].name+'看，你想实现的目标牵涉'+z[0].t+'。左右两边分别是能借力的地方和绕不开的限制，它们都要回到树心的'+h.name+'，再结合你的感受和判断来理解。';
 case 'act':return text+'要改变'+a.name+'呈现的处境，可以先看行动位的'+second.name+'。'+second.t+'会影响接下来怎样理解'+end.name+'，也给了你一个现在就能检验的切入点。';
 case 'choice':return text+'两条路都从'+a.full+'出发。眼前的'+a.t+'，在'+z[1].name+'和'+z[2].name+'的影响下，会朝两个不同的方向展开。';
 case 'three':return '这次需要把每条路的机会、代价和结果放在一起衡量。最早吸引人的地方，未必就是最后值得保留的部分。';
 case 'mirror':return '把两边放在一起看，共同指向的是'+h.name+'。它在'+quote(h.label)+'里谈到'+h.t+'，两侧的牌会说明哪里相互呼应，哪里仍有距离。';
 case 'celtic':return text+'十字中央是'+a.full+'，横在它上面的是'+second.full+'。一边是'+a.t+'，另一边是'+second.t+'。两者交叠之处，正是这次问题最难绕开的部分。';
 case 'axes':case 'hub':return '先把'+h.full+'放在'+quote(h.label)+'上。这一层的'+h.t+'，在'+quote(f.paths[0][0].label)+'和'+quote(f.paths[0][2].label)+'上会有不同的表现。';
  case 'bridge':return '要找到'+quote(h.label)+'，得先分清'+quote(a.label)+'和'+quote(second.label)+'。'+a.name+'重在'+a.t+'，'+second.name+'让人留意'+second.t+'。对另一方的理解，还需要从实际回应里确认。';
  case 'road':return '围绕'+a.name+'带出的'+a.t+'，沿着想法、感受和行动各看两遍。把两次的区别放到一起，才能看清哪一种改变值得尝试。';
  case 'diamond':return '从'+a.full+'所说的'+a.t+'出发，'+quote(second.label)+'与'+quote(z[2].label)+'各占一侧。两者怎样共同影响'+quote(end.label)+'，是这四张牌的重点。';
  case 'pyramid':return '两个人各自带着'+a.t+'和'+second.t+'进入关系。'+h.name+'在关系位，能说明两种态度相遇后，彼此之间发生了什么。';
  case 'venus':return '自己怎么想，和自己怎样影响了关系，往往隔着一步。把'+a.name+'和'+z[2].name+'放在一起，再看对方一侧，能分清已经表现出来的事和有待确认的猜测。';
  case 'period':return '这一段时间以'+h.full+'为总览。可以从'+h.t+'入手，逐段看哪些条件变了，哪些还延续着。';
  case 'cross':return '十字的中心由'+h.name+'定下主题。横着看，'+z[1].name+'和'+z[2].name+'展开了时间上的变化。上下两张则把'+h.t+'放回它所处的条件里。';
 case 'line':return '读这'+n+'张牌时，先把目光放在中间的'+h.name+'上。'+h.t+'把两边连到了一起，从'+a.name+'到'+end.name+'，要看它怎样改变两端的意思。';
 case 'table':return (h.i===0?'从大桌左上角开读，先看':'这次先看')+h.label+'里的'+h.name+'。'+h.t+'和这个宫位所管的'+LEN[h.i].topic+'相遇，可以先从身边紧挨着它的牌找线索。';
 case 'box':return '九宫格中央的'+h.full+'把'+h.t+'带到眼前。横读能看到事情如何演变，沿着中间一列往下看，还能分清想法和实际处境之间的距离。';
 case 'hex':return '六芒星中央的'+h.name+'要合着两个三角来看。一个三角讲经历，一个三角讲你能怎么回应，两边一起决定'+h.t+'会以什么方式出现。';
 case 'golden':return '中心的'+a.name+'把问题放在'+a.t+'上。围绕它的两条发展路径，还会受到内心取向和外部条件的共同影响。';
 case 'year':return '贯穿全年的'+h.full+'把'+h.t+'带进不同的月份。每个月发生的事可以看作这一主题在不同条件下的展开。';
 case 'calendar':return text+'从'+a.label+'的'+a.name+'看到'+end.label+'的'+end.name+'，值得留意的是'+a.t+'怎样牵动了后面的'+end.t+'。';
 case 'rows':
   if(f.s.id==='waite35')return '先从前五行看处境，再用最后一行澄清疑问。'+a.full+'从身边的环境说起，读到第五行时，尤其值得留心前面那些困难有没有缓解的余地。';
   if(f.s.id==='waite42')return text+'从右上角的'+a.full+'逐行向左读，直到左下角的'+end.full+'。开头的「'+a.t+'」会在不同处境里发生变化，可以留心中途有哪些牌呼应了它，又有哪些牌使它转向。';
   return text+'先从'+a.full+'带出的'+a.t+'读起。每一行都有自己的脉络，换行时也要留意先前的主题是否在新的位置重现。';
 default:
   if(n===2)return text+a.name+'提出了'+a.t+'，而'+second.name+'让人多看一层'+second.t+'。把两张牌放在一起，才看得见各自的分量。';
   if(f.s.id==='t-身心灵')return '身体、心绪和精神各自给出了不同的线索。居中的'+h.name+'把'+h.t+'带进来，值得留意这份心绪怎样影响身体，也怎样改变对事情意义的理解。';
   return text+'在'+quote(f.s.name)+'里，先从'+quote(h.label)+'上的'+h.name+'读起。'+h.t+'是这里的一条线索，周围的牌会补上它出现的条件和影响。';
 }
}

// Keep position meaning separate from the interpretation of the picture.
function atPosition(f,a){
 const {r,n,type}=f,{label:l,full:x,scene:d,i,name:m,t}=a,L=quote(l);
 const note=a.note?'这个位置要看的是'+quote(a.note)+'。':'';
 const focus=clean(l+' '+a.note);
 if(r.deck==='l'){
  if(type==='table'){
    const home=LEN[i];
    return (home.id===a.c.id?m+'回到自己的宫位，'+t+'的意味格外突出。':
      [m+'落在'+l+'，说到'+home.topic+'时，'+t+'也会牵涉进来。',
       l+'里出现的是'+m+'，因而'+home.topic+a.c.verb+'。',
       '到了'+l+'，'+m+'让人把'+t+'和'+home.topic+'放在一起考虑。'][i%3]);
  }
  if(n===1)return note+a.body.replace('紧邻的牌','实际消息').replace('邻牌有助于看出','实际发生的事能说明').replace('旁边出现的人物和主题','现实中的人物和处境').replace('邻牌常能帮助确定该去哪里找这个入口','不妨从自己能核实的一条线索找起').replace('周围的牌','当事人的话').replace('周围的联系','现实中的来往');
  const pre=/阻碍|阻力|困难|挑战/.test(focus)?m+'在'+L+'上，说明'+t+'可能正让事情变得费力。':
    /助力|机会/.test(focus)?'可以借力的地方在'+L+'上的'+m+'，尤其值得留心'+t+'。':
    /对方/.test(focus)?'从'+L+'来看，'+m+'提示可以向对方核实与'+t+'有关的细节。':
    /核心|连接|焦点/.test(focus)?'回到'+L+'，'+m+'便成了理解两侧的关键。':
    /未来|走向|结果|方向/.test(focus)?'落到'+L+'的'+m+'，给出了一种还要等现实印证的可能。':
    [m+'出现在'+L+'，可以从'+t+'谈起。','换到'+L+'来看，'+m+'补充了另一层意思。','再看'+L+'里的'+m+'，重心转向'+t+'。'][i%3];
  return pre+note+(n<17?a.body:'');
 }
 if(n===1)return note+a.pic+a.body+(r.mode==='a'?'放到今天，尤其可以留意这样的时刻。':'放回这个问题里，')+d+'。';
 let line;
 if(type==='celtic'){
   const classic=f.s.id==='waite-cross';
   if(i===0)line='处在事情中心的是'+x+'。眼下，'+d;
   if(i===1)line='横放的'+x+'要从阻力来读。'+d+'，这一点即使本身有利，也可能使人难以改变现状';
   if(i===(classic?2:4))line='十字上方的'+x+'描绘了目前条件下可以企及的一种可能。'+d+'，但这一点仍待实现';
   if(i===(classic?3:2))line='作为十字下方的根基，'+x+'说的是已经形成的条件。'+d;
   if(i===8)line=x+'落在希望与恐惧之间。'+d+'，这可能是你心里反复设想的情形，仍需和实际走向分开';
   if(i===9)line='把整副十字收回来，'+x+'给出了有条件的走向。照眼下的做法继续，'+d;
 }
 if(type==='duo'&&i>=3)line=(i===3?'先把时间停在现在。':'换一个角度，')+L+'上的'+x+'提示了一种需要向本人核实的处境。'+d;
 if(!line){
 if(/希望与恐惧|期待与担忧/.test(focus))line=x+'在'+L+'上描绘了你可能反复设想的情形。'+d;
 else if(/对方|朋友|家人|孩子|同事|另一方/.test(focus))line=(/表现|行动|贡献|付出/.test(l)?'再看'+L+'里的'+x+'。能从行动里核实的是，':/感受|压力|需要|期待/.test(l)?'至于'+L+'，'+x+'描绘了一种可能的感受。':'在'+L+'上，'+x+'提出一种有待当事人确认的可能。')+d;
 else if(/阻碍|阻力|代价|挑战|风险|盲区|困难|限制|消耗|短板|弱项|缺点|避免|恐惧|隐患|要放下|不利|劣势|反对|担忧|漏洞|分歧/.test(focus))line=x+'落在'+L+'，值得警惕的是，'+d+'。如果一直照这个方向走，可供选择的余地就会变小';
 else if(/资源|机会|支持|助力|优势|亮点|长处|潜能|有利|收益|可用|补给|强项/.test(focus))line='从'+L+'看，'+x+'提醒你留意一件可利用的事。'+d+'，'+('耗疑守'.includes(a.tone)?'能提前认出这一点，就能给自己多留一点准备时间':'可以先找出其中已经具备的条件');
 else if(/过去|过往|背景|起因|起点|根源|基础|根基|已逝|当时|旧|初衷|原由|留下的影响/.test(focus))line='回头看'+L+'，'+x+'留下的影响可能还在。'+d;
 else if(/行动|方法|下一步|对策|回应|提醒|建议|指引|应对|如何|突破|指示|策略|尝试|改善|练习|预防|解决/.test(focus))line='到了'+L+'，'+x+'给出了一个着手处。'+d+'。真要采取行动，可以先想想，'+W.ask(a.v);
 else if(/未来|走向|结果|前景|可能|发展|趋势|后续|将临|方向|去向|下一段/.test(focus))line=['沿着这条路走，'+x+'在'+L+'上提示，'+d,'到了'+L+'，'+x+'带来了一种可能。'+d,'如果眼下的条件延续下去，'+L+'里的'+x+'就值得留意。'+d,'走到'+L+'，'+x+'让人看到，'+d,'从'+L+'回望前面的选择，'+x+'提示了一种可能的变化。'+d][i%5];
 else if(/内心|心绪|感受|想法|期待|态度|心理|愿望|需要|潜意识|欲望/.test(focus))line=(/感受|心绪|内心/.test(l)?'心里真正经历的，或许更接近'+L+'上的'+x+'。':x+'出现在'+L+'，可以从内心的期待来理解。')+d;
 else if(/外界|环境|周围|外来|市场|外力/.test(focus))line='转向'+L+'，'+x+'说的是个人努力之外的条件。'+d;
 else if(/现在|现状|当前|现况|立足|中心|核心|当下|此刻/.test(focus))line=L+'上的'+x+'把视线拉回眼前。'+d;
 else if(type==='calendar'||type==='year')line=[l+'由'+x+'展开。'+d,'走到'+l+'，'+x+'让人留意'+t+'。'+d,l+'的牌是'+x+'。'+d][i%3];
 else line=[x+'在'+L+'上谈到'+t+'。'+d,'从'+L+'看，'+x+'提示，'+d,'把'+x+'放回'+L+'，就能看到另一面。'+d,'至于'+L+'，从'+x+'可以想到，'+d][i%4];
 }
 let text=sentence(line)+note;
 if(n<6)text+=a.pic+a.body;
 else if(n<=15)text+=(a.i===f.pivot||a.i===n-1?a.pic:'')+a.body;
 return text;
}
const actions={
 进:'让人想趁现在做点什么',合:'把另一方的回应带了进来',守:'让人不得不先考虑能守住什么',疑:'使原先看似清楚的判断多了一层疑问',
 耗:'显出了此前还不容易察觉的代价',明:'给了人重新判断的依据',变:'改变了原有的条件',丰:'让人有了一份可以动用的余裕'
};
// A recurring pair of themes gets a more specific callback instead of a repeated conclusion.
function linkMeaning(f,a,b){
 const text=connection(a,b);
 if(!f.used.has(text)){f.used.add(text);return text}
 const finish=({进:'还有谁愿意迈出下一步',合:'彼此愿意共同承担哪一部分',守:'有哪些条件仍得保留',疑:'究竟还有哪条消息没有得到核实',耗:'这份代价最终落在谁身上',明:'能够拿什么来检验原先的判断',变:'换了条件以后，原来的做法是否仍然合适',丰:'能够留下来、继续派上用场的究竟是什么'})[b.tone];
 return '有了'+quote(a.t)+'这层背景，再看'+quote(b.t)+'，要紧的是'+finish;
}
function beside(f,a,b,j){
 const names=a.name+'和'+b.name;
 if(f.r.deck==='l'){
  const pre=[a.name+'后面紧跟着'+b.name+'，读在一起，','把'+names+'连起来看，','有了'+b.name+'的补充，'+a.name+'的意思也更具体了。','顺着'+a.name+'读到'+b.name+'，'][j%4];
  return pre+pair(a.v,b.v);
 }
 if([a.v,b.v].includes('c08-')&&/离开|辞职|离职|分手|回头|复合|放手|挽回/.test([f.r.q,f.r.background].join(''))){
  const other=a.v==='c08-'?b:a;
  if(['m21-','m13-','s08','s02','w02-'].includes(other.v))return '圣杯八逆位里有重拾喜悦、相聚庆祝的意味。旁边的'+other.name+'又带来'+other.t+'，这才值得多问一句，舍不得离开的究竟是眼前的生活，还是曾经那段快乐的时光？';
 }
 const pick=j%4;
 const pre=['把'+names+'放在一起看，','从'+a.name+'读到'+b.name+'，',b.name+'回过头来照亮了'+a.name+'里的'+a.t+'。',a.name+'与'+b.name+'的联系就在这里。'][pick];
 const specific={
 'm00|m17-':'出发时那种轻快，到了要兑现愿望的时候，可能变成了不肯承认自己也有做不到的事',
 'm17-|m10-':'如果先前的落差让人急于证明自己，新机会越多，就越容易一口气把它们全接下来',
 'm18|m19':'月光下看不清的那条路，到了阳光下才有机会分清哪些危险真实存在，哪些只是远处的影子',
 'm16|m17':'塔顶被掀开之后，星星牌里的水仍在流。要恢复的或许是照顾自己的能力，旧有的安排未必要原样重建',
 'c05|c02':'圣杯五里还有两只杯子立着，到了圣杯二，它们恰好可以由两个人各执一只。尚未失去的联系有机会重新得到回应',
 's03|s04':'穿心的剑在下一幅画面里离开了身体。伤痛和休息放在一起看，暂时停下可以给心里腾出一点地方',
 'w10|p06':'权杖十里一个人扛着全部重量，星币六里资源却可以在人与人之间流动。压力能不能减轻，关键在于分担的条件是否公平',
 'm06|m15':'两幅画里都有一对男女，天使换成了锁链旁的身影。起初自愿的靠近，到这里需要再确认彼此还有没有说不的自由',
 'm15|m06':'松垂的锁链和敞开的双手放在一起，值得看清两个人留下来各自出于愿意，还是出于害怕失去',
 'c02|c03':'两个人的举杯延伸到一群人的庆祝，私下的默契有了让身边人一起见证的机会'
 };
 const direct=specific[a.v+'|'+b.v];
 if(direct)return (j%2?'顺着这个变化看，':'')+direct+'。';
 if(f.type==='celtic'&&a.i===0&&b.i===1)return '这两张牌相交，意味着'+a.t+'要经受'+b.t+'的考验。'+linkMeaning(f,a,b)+'。';
 const supported=W.support.pairNote(f,a,b);
 if(supported)return supported;
 if(a.c.suit===b.c.suit&&a.c.suit!=='m'&&f.n<=15){
   const delta=b.c.n-a.c.n;
   return names+'都属于'+a.c.group+'，'+(Math.abs(delta)===1&&Math.max(a.c.n,b.c.n)<=10?(delta>0?'点数正好向前一步，':'点数恰好退回一步，'):'')+linkMeaning(f,a,b)+'。';
 }
 return pre+linkMeaning(f,a,b)+'。';
}
function across(f,a,m,b,j){
 if(f.r.deck==='l'){
  const p=j%2?'隔着'+m.name+'，再把'+a.name+'与'+b.name+'合读，':'把两端的'+a.name+'与'+b.name+'放在一起，';
  return p+pair(a.v,b.v)+(f.n<=9?'中间的'+m.name+'让这个组合具体落到'+m.t+'上。':'');
 }
 const sides=a.name+'和'+b.name;
 const weightKey=a.e+m.e+b.e;
 const emphasis=f.weights.has(weightKey)?'':a.e===b.e&&a.e===m.e?'三张牌的'+a.e+'元素彼此加强，'+m.name+'的意味也随之放大。':
  a.e===b.e&&contrary(a.e,m.e)?'两边的'+a.e+'与中间的'+m.e+'相牵制，'+m.name+'所代表的倾向有可能被压下去。':
  contrary(a.e,b.e)?'两端的'+a.e+'与'+b.e+'彼此牵制，对中间这张牌的影响有所抵消，'+m.name+'自身的含义因此更值得细读。':'';
 f.weights.add(weightKey);
 let sentence;
 if(a.tone===b.tone)sentence='隔着'+m.name+'再看'+sides+'，两边都在谈'+({进:'向前的冲劲',合:'彼此的回应',守:'维持现有的条件',疑:'尚未证实的部分',耗:'已经付出的代价',明:'分清事实的必要',变:'局面的变化',丰:'已经得到的东西'})[a.tone]+'。'+'中间的'+m.name+actions[m.tone]+'。回到'+b.name+'，要留意的已是'+b.t+'。';
 else if(j%3===0)sentence='隔着'+m.name+'看'+sides+'，'+linkMeaning(f,a,b)+'。夹在中间的'+m.name+actions[m.tone]+'，让人重新考虑，'+a.t+'在什么条件下会转为'+b.t+'。';
 else if(j%3===1)sentence='把'+a.name+'和隔了一张的'+b.name+'合读，'+linkMeaning(f,a,b)+'。中间的'+m.name+actions[m.tone]+'。';
 else sentence='读到'+b.name+'再回望'+a.name+'，两者之间还有一重呼应。'+linkMeaning(f,a,b)+'。'+m.name+'在其间'+actions[m.tone]+'。';
 return sentence+(f.n<=15?emphasis:'');
}

// The structural links complement the short runs along each reading path.
function shape(f){
 const {r,type,cards:z,head:h,end:last,n,paths,s}=f;
 const joined=(i,j)=>{const a=z[i],b=z[j];return r.deck==='l'?pair(a.v,b.v):linkMeaning(f,a,b)+'。'};
 const link=(i,j)=>z[i].name+'与'+z[j].name;
 const axis=(i,j,k)=>z[i].name+'经由'+z[j].name+'连到'+z[k].name+'，'+joined(i,k);
 switch(type){
 case 'choice':return '把两条路放在一起，'+z[1].name+'和'+z[2].name+'分别要求你面对'+z[1].t+'和'+z[2].t+'。沿前一条路走，'+z[3].name+'让人考虑'+z[3].t+'。换一条路，'+z[4].name+'把分量放在'+z[4].t+'上。哪一种代价你更愿意承担，又有哪一个好处已经具备实现的条件？';
 case 'three':return '回到最初吸引你的地方，'+z[0].name+'、'+z[1].name+'与'+z[2].name+'各有吸引力。代价落到具体处，三条路分别牵涉'+z[3].t+'、'+z[4].t+'和'+z[5].t+'。把它们同最后的'+z[6].t+'、'+z[7].t+'和'+z[8].t+'一一相对，才能看清自己最愿意用什么换取什么。';
 case 'mirror':return '隔着中央的'+h.name+'看两侧，'+link(0,1)+'在上方相对，'+z[0].t+'与'+z[1].t+'之间的距离最先显露出来。再往下，'+link(2,3)+'并排出现，'+joined(2,3)+'到了'+link(4,5)+'所在的一层，'+joined(4,5)+'因此，'+quote(h.label)+'里的'+h.t+'，还要看这两边是否能在实际选择中彼此照应。';
 case 'horse':return '眼下的'+z[3].name+'与外界的'+z[2].name+'要放在一起读。'+joined(3,2)+'把这种处境和'+z[4].name+'牵出的期待与顾虑分开，就更容易看清'+z[6].name+'指向的结果还需要什么条件。回到拱顶的'+h.name+'，值得记住的是'+h.t+'。'+joined(6,0);
 case 'tree':return '把两边的'+link(3,4)+'放在一起，'+joined(3,4)+'感受和判断也在中间的'+h.name+'相遇。'+joined(6,7)+'最后，'+z[8].name+'谈到你怎样看待自己，'+z[9].name+'则让人回想身边真正发生过的反馈。'+joined(8,9);
 case 'celtic':{
  const classic=s.id==='waite-cross',root=classic?3:2,top=classic?2:4;
  return '十字下方已经形成的是'+z[root].t+'，上方尚待实现的是'+z[top].t+'。从根基走向冠顶，还要越过'+z[1].name+'所指出的难处。右侧权杖形的四张牌里，自己的'+z[6].t+'会遇到外界的'+z[7].t+'。'+z[8].name+'说出的期待和担忧，到了'+last.name+'才有了可以观察的方向。'+joined(0,9)+
    (classic&&last.c.suit!=='m'&&last.c.n>10?'结尾恰好是一张宫廷牌。按韦特对此位置的读法，最后能作决定的那个人是否愿意担起责任，可能改变整件事的走向。':'');
 }
 case 'axes':case 'hub':{
   const [[l,,b],[x,,y]]=paths;
   return '回到'+h.name+'，'+quote(l.label)+'里的'+l.t+'与'+quote(b.label)+'里的'+b.t+'，一同影响着'+h.t+'。再把'+x.name+'和'+y.name+'放回'+quote(x.label)+'与'+quote(y.label)+'这两个位置看，'+joined(x.i,y.i);
  }
  case 'bridge':return '两边最容易错开的地方，在'+quote(z[2].label)+'和'+quote(z[3].label)+'之间。'+joined(2,3)+'不妨把'+h.name+'的'+h.t+'化成一个双方都能回答的问题，再听听对方会怎么说。';
  case 'diamond':return '两条线都落到'+last.name+'上。考虑'+last.t+'时，既要看'+z[1].name+'带出的'+z[1].t+'，也要给'+z[2].name+'所说的'+z[2].t+'留些位置。'+joined(1,2);
  case 'pyramid':return '把'+link(0,1)+'并排来看，'+joined(0,1)+'如果两个人继续以'+h.name+'呈现的方式相处，才需要进一步考虑'+last.name+'所示的'+last.t+'。';
  case 'venus':
   if(s.slots[5].label==='可能结果')return '同一件事，日后你可能更记得'+z[6].name+'里的'+z[6].t+'，另一方可能在意的却是'+z[7].name+'提示的'+z[7].t+'。把这种差别放回眼前，你的想法怎样变成对方能感受到的行动？'+joined(0,2)+'再从另一边看，'+joined(1,3)+'如果双方都能举出一个具体例子，就容易看清'+z[4].name+'所说的阻碍怎样影响'+z[5].name+'指向的'+z[5].t+'。对方的感受仍需向本人确认。';
   return '联系各自表现来看，'+joined(2,3)+'当'+z[4].t+'妨碍了'+z[5].t+'，可以先试着改变一个相处细节，再看'+z[6].name+'所示的方向是否更接近双方的期待。';
  case 'road':return '把两种想法放在一起，'+joined(1,6)+'在感受上，'+joined(2,5)+'真正能试的一步，是从'+z[3].name+'所说的'+z[3].t+'里挑一件小事，试着按'+z[4].name+'提示的'+z[4].t+'去做，再比较感受有没有改变。';
  case 'period':return '从'+z[1].label+'到'+last.label+'，'+z[1].name+'与'+last.name+'把这段时间的变化落在了'+z[1].t+'与'+last.t+'之间。再回到'+h.name+'定下的主题，'+joined(0,n-1);
  case 'cross':return '纵横两条线在'+h.name+'相交。'+z[3].name+'与'+z[4].name+'之间的张力，会影响事情怎样从'+z[1].t+'走到'+z[2].t+'。'+joined(0,2);
 case 'box':return (r.deck==='l'?'把四个角当作这幅画的边框，上面是'+link(0,2)+'，下面是'+link(6,8)+'。回到中心的'+h.name+'，左右两张把'+h.t+'放进时间里，上下两张让你比较想法和实际条件。'+joined(1,7):'')+'再沿着纵列读，左边的'+axis(0,3,6)+'中间的'+axis(1,4,7)+'最右侧则是'+axis(2,5,8)+'两条对角线同样穿过'+h.name+'。从左上角的'+z[0].name+'读到右下角的'+z[8].name+'，'+joined(0,8)+'另一边，'+link(2,6)+'相望，'+joined(2,6);
 case 'line':{
  if(n===3&&z[0].v==='l24'&&h.v==='l25'&&last.v==='l27')return '因此，一条消息的分量要看里面有没有能兑现的约定。若只是问候，心意已经流露。若连时间、地点和彼此愿意做的事都说清了，戒指所象征的承诺才真正有了着落。';
  if(n===3)return '三张牌连成一句话，起头谈的是'+z[0].t+'，真正让事情有了方向的是'+h.t+'。因此，'+last.name+'所指的'+last.t+'，要结合中间这张'+h.name+'来判断。';
  let txt='从最外侧向中间看，';
  for(let i=0;i<Math.floor(n/2);i++)txt+=(i?'往内一层，':'')+link(i,n-1-i)+'相对，'+joined(i,n-1-i);
  return txt+'这些线索最后都指向'+h.name+'所说的'+h.t+'。';
 }
 case 'table':{
  const p=s.slots[h.i],close=z.filter(a=>{const q=s.slots[a.i];return a!==h&&Math.abs(q.x-p.x)<=1&&Math.abs(q.y-p.y)<=1});
  const nearest=close.filter(a=>s.slots[a.i].x===p.x||s.slots[a.i].y===p.y);
  const home=z[h.c.n-1];
  let text='回到'+h.label+'里的'+h.name+'，';
  for(const a of nearest){
    const q=s.slots[a.i],where=q.x<p.x?'左边':q.x>p.x?'右边':q.y<p.y?'上方':'下方';
    text+=where+'紧挨着'+a.name+'，'+pair(h.v,a.v);
  }
  const diagonals=close.filter(a=>!nearest.includes(a));
   if(diagonals.length)text+='斜角的'+diagonals.map(a=>a.name).join('、')+'补充了周围的情形。'+pair(h.v,diagonals[0].v);
   if(!clean(r.q)&&!clean(r.background)){
    const width=paths[0].length,corner=paths.at(-1);
    text+='再看整副牌的四角，上方的'+link(0,width-1)+'合看，'+joined(0,width-1)+'下方的'+link(3*width,4*width-1)+'相对，'+joined(3*width,4*width-1);
    if(corner.length===4)text+='居中的末排还留下了'+corner.map(a=>a.t).join('、')+'这些线索。';
   }
   return text+(home!==h?'再找'+h.name+'自己的宫位，那里坐着'+home.name+'。两处这样一对照，'+pair(h.v,home.v):'这张牌恰好回到了自己的宫位，身边的联系会直接影响'+h.t+'。');
 }
 case 'hex':return '时间线上出现的'+z[2].t+'，会遇到另一组三角里'+z[5].name+'所说的'+z[5].t+'。两个三角最终交给中央的'+h.name+'来回答。'+joined(0,6);
 case 'golden':{
  const [,right,left,mind,outer]=paths.map(row=>row[1]);
  return '自然发展这边，'+right.name+'把重点放在'+right.t+'。另一组三张围绕'+left.name+'展开，提醒你留意'+left.t+'。'+joined(right.i,left.i)+'如果两组能够接续，可以把左上方读作接下来的变化。若它们要求你做出不同选择，先看'+mind.name+'所示的'+mind.t+'怎样影响决定，再想想面对'+outer.name+'带来的'+outer.t+'，哪些条件仍需与外界协调。'+joined(mind.i,outer.i);
 }
 case 'year':return '回到圆心的'+h.name+'，上半年的'+z[0].name+'和下半年相对的'+z[6].name+'提醒你，'+joined(0,6)+'到了年末，'+z[11].name+'又让人回头看'+h.t+'，'+joined(11,12);
 case 'duo':{
   const lead=r.q&&f.domain==='工作'?'如果双方要继续合作，可以一起回看一次交接。原本说好的分工、对方实际收到的信息，以及最后能交付的成果，在哪一步开始出现分歧？':
     f.domain==='学业'?'一起回顾一次讨论，各自准备了什么，又把哪些任务留给了对方？':'可以请双方各自说出对下一步的期待，再对照两边理解是否一致。';
   return '把两张指示牌放回当下的'+h.name+'旁边，当事人这边要留意'+z[3].t+'，对方那边则牵涉'+z[4].t+'。'+lead+'过去的'+z[0].t+'是否会再次出现，要看现在怎样回应'+h.t+'。由此再读未来位的'+z[2].name+'，'+z[2].t+'就有了可供观察的条件。';
 }
 case 'time':
   if(z[0].v==='m00'&&h.v==='m17-'&&last.v==='m10-')return '回到最初那个站在悬崖边的年轻人，路还是可以走下去。星星提醒你先承认自己手里只有两壶水。等命运之轮把更多可能带到面前，真正的转折就取决于你愿意把这两壶水浇在哪里。';
   return '合起来看，过去留下的是'+z[0].t+'，但它能把你带到哪里，还要看你怎样面对眼下的'+h.t+'。'+last.name+'所说的'+last.t+'是一种可能，改变当下的做法，后面的路也会跟着变。';
 case 'act':return '因此，'+h.name+'给出的行动需要对准'+z[0].name+'里的'+z[0].t+'。做过一次之后，再观察'+last.t+'有没有出现，便知道原先的做法是否值得继续。';
 case 'rows':{
  if(s.id==='waite35'){
    const [house,person,outside,surprise,aid,clues]=paths;
    const middle=path=>path[Math.floor(path.length/2)];
    const home=middle(house),self=middle(person),world=middle(outside),unexpected=middle(surprise);
    const key=clues.find(v=>v.c.suit===self.c.suit&&v.c.suit!=='m')||middle(clues);
    return '回头看前几行，环境里的'+home.name+'说的是'+home.t+'，当事人一行的'+self.name+'却把注意力放在'+self.t+'。外界的'+world.name+'与意外位置的'+unexpected.name+'放在一起，'+joined(world.i,unexpected.i)+'第五行的'+link(aid[0].i,aid[1].i)+'提供了另一种看法。'+joined(aid[0].i,aid[1].i)+'最后一行专门用来澄清前文的疑点。拿其中的'+key.name+'回看'+self.name+'，'+joined(key.i,self.i)+'这样再想「'+self.t+'」，可以多问一句，'+W.ask(key.v);
  }
  if(s.id==='waite42')return '把开头的'+z[0].name+'与收尾的'+last.name+'合起来，'+joined(0,41)+'再把第三行末尾的'+z[20].name+'与第四行开头的'+z[21].name+'放在一起，'+joined(20,21)+'对照前后两半，可以回想，哪些改变是自己能促成的，哪些条件还需要等外界回应？';
  if(s.id==='l-square'){
   return '十六宫的中心由四张牌共同构成。上面一对是'+link(5,6)+'，'+joined(5,6)+'下面一对是'+link(9,10)+'，'+joined(9,10)+'再沿两条对角线把角牌放回来看。'+link(0,15)+'隔着'+link(5,10)+'相望，'+joined(0,15)+link(3,12)+'则穿过'+link(6,9)+'，'+joined(3,12);
  }
  if(s.id==='l-monthly')return '把每周的变化和提示对着看，首周的'+link(1,2)+'，'+joined(1,2)+'到第四周，'+link(10,11)+'把注意力带向'+last.t+'。'+joined(10,11)+'如果想看这四周的共同线索，可以把每行开头的'+paths.map(row=>row[0].name).join('、')+'连起来。'+joined(0,9);
  const line=paths.map(p=>p[Math.floor(p.length/2)]);
  return line.length>1?'把各行中段连起来，最早的'+line[0].name+'和最后一行的'+line.at(-1).name+'有了另一层联系。'+joined(line[0].i,line.at(-1).i)+'回到开头的'+z[0].t+'，再看收尾的'+last.t+'，中途的转折就更清楚了。':'';
 }
 case 'one':return '';
 default:{
  const obstacle=z.find(a=>/阻碍|阻力|风险|挑战|困难|问题|弱项|代价|消耗/.test(a.label));
  const answer=z.find(a=>/应对|方法|行动|建议|助力|强项|补给|支持|策略|突破/.test(a.label));
  if(obstacle&&answer&&obstacle!==answer)return '整阵里最值得放在一起的是'+obstacle.name+'和'+answer.name+'。当'+obstacle.t+'成了难处，'+answer.t+'能否派上用场，要看它能不能直接改变这个限制。'+joined(obstacle.i,answer.i);
  if(n===2)return '读到这里，再把'+z[0].t+'放回'+quote(z[0].label)+'，用'+last.t+'来补充。前者让人看清问题从哪里起，后者提示了还要留意的条件。';
  if(s.id==='t-身心灵')return '身体层面的'+z[0].t+'，和精神层面的'+last.t+'，都经过了'+h.name+'所描绘的心绪。可以回想最近哪一次心情变化，同时影响了你的日常节奏和对这件事的看法。';
  return '从整阵回看，'+z[0].name+'所说的'+z[0].t+'与'+last.name+'所说的'+last.t+'彼此照应。'+(n>3?joined(0,n-1):'')+'尤其值得再看一眼'+quote(h.label)+'。'+h.name+'在这里点出的'+h.t+'，可能正是两者能够联系起来的原因。';
 }
 }
}
function elementRoutes(f){
 return f.paths.map(([a,m,b],i)=>{
    const first=f.type==='three'?['甲','乙','丙'][i]+'这条路，':i?'换一条路，':'第一条路上，';
    let end='';
    if(a.e===b.e&&b.e===m.e)end='三个位置都属'+a.e+'，'+elementRoles[a.e]+'贯穿始终，越到后来越不能忽略';
    else if(a.e===b.e)end=a.e+'经过'+m.name+'的'+m.e+'又回到'+b.e+'。起初关心的'+elementRoles[b.e]+'仍然要面对，中途却要先处理'+elementRoles[m.e];
    else if(a.e===m.e)end=a.e+'一直延续到'+m.name+'，直到'+b.name+'才转向'+b.e+'。'+elementChange[m.e+b.e];
    else if(m.e===b.e)end='从'+a.e+'转到'+m.e+'后，'+b.name+'又把这份'+b.e+'的意味延续下去。决定这条路能走多远的，可能是'+elementRoles[b.e];
    else end='从'+a.e+'经过'+m.e+'，最后落在'+b.e+'。能否兼顾'+elementRoles[m.e]+'，关系到最后怎样处理'+elementRoles[b.e];
    return first+end+'。';
 }).join('');
}
function current(f){
 const {cards:z,paths,n,type,s}=f;
 if(type==='choice'||type==='three')return '两种走法的元素也可以放在一起看。'.replace('两种',type==='three'?'三种':'两种')+elementRoutes(f);
 if(n===1)return '从元素看，'+z[0].name+'属'+z[0].e+'，这张牌的提醒可以从'+elementRoles[z[0].e]+'上体会。';
 const count={火:0,水:0,风:0,土:0},seen=new Set(),out=[];
 for(const a of z)count[a.e]++;
 const emphasized=Object.keys(count).filter(e=>count[e]===Math.max(...Object.values(count))),missing=Object.keys(count).filter(e=>!count[e]);
 let lead='从元素的流动看，';
 if(type==='celtic')lead='回到十字中心，';
 for(const path of paths){
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],key=a.e+b.e;
   if(seen.has(key))continue;
   seen.add(key);
   out.push({a,b,key,text:(out.length?'再从':'从')+a.name+'到'+b.name+'，'+elementChange[key]+'。'});
  }
 }
 let points=out;
 if(points.length>4){
   const turn=out.slice(1,-1).find(o=>contrary(o.a.e,o.b.e))||out[Math.floor(out.length/2)];
   points=[out[0],turn,out.at(-1)];
 }
 let text=lead+points.map((v,i)=>i===0&&lead.endsWith('看，')?v.text.slice(1).replace('到','与').replace('，','之间，'):v.text).join('');
 if(n>2&&s.id!=='full'){
   if(emphasized.length===1)text+='全阵有'+count[emphasized[0]]+'张牌属'+emphasized[0]+'，'+elementRoles[emphasized[0]]+'反复进入视野，容易左右你对整件事的判断。';
   else if(emphasized.length===4)text+='四种元素分量相当，变化更多地体现在它们出现的先后。';
   if(missing.length===1)text+='这组牌没有出现'+missing[0]+'元素。解读时可以主动补问一句，现实里的'+elementRoles[missing[0]]+'怎样了？';
 }
 return text;
}

function echoes(f,extra){
 const {cards:z,n}=f,maj=z.filter(a=>a.c.suit==='m'),court=z.filter(a=>a.c.suit!=='m'&&a.c.n>10);
 let text='';
 if(n>=3&&maj.length>=Math.ceil(n/2)&&n!==78&&!['three','choice'].includes(f.type))text=(maj.length===n?'这次出现的全是大阿卡纳':'整阵有'+maj.length+'张大阿卡纳')+'。'+maj[0].name+'与'+maj.at(-1).name+'把'+maj[0].t+'和'+maj.at(-1).t+'连了起来，值得回想这种情形是否也在别的阶段出现过。';
 if(court.length&&n<=15){
  const part=a=>a.v==='s13-'?'留意防备心怎样使判断变得尖刻':({
    w:['带来新打算和消息','面对出发或离开的变化','把热情带给身边的人','为推动中的事作决定'],
    c:['听懂一句试探性的表达','把靠近的心意化成邀请','理解别人的心情，给出回应','即使有情绪也能顾全彼此'],
    s:['留心消息和细节','在发生争执时迅速表态','看清界限，也给对方解释的余地','依据事实作出判断并负责'],
    p:['专心学会一项能用得上的本领','把答应过的日常事务做完','照顾生活所需，衡量自己还有多少余力','安排长期投入，守住已有的积累']
   })[a.c.suit][a.c.n-11];
  const a=court[0],b=court.at(-1);
  if(a===b&&a.v==='s13-')text+=f.domain==='工作'?'比如，把“这份资料少了两项依据”说成“你做事总是这么马虎”，谈话就从补足资料变成了互相辩解。指出具体缺口，仍可以坚持原有的标准。':f.domain==='关系'?'一句“随便你”有时藏着没能说出来的失望。直接说清自己在意哪件事、能接受到哪里，会让彼此更容易分清需要与指责。':'可以回头辨认那句最刺耳的话。说清具体发生的事，和用一件事给一个人下定论，会带来很不同的回应。';
  else if(a===b)text+=a.name+'是这里唯一的宫廷牌。把它看成一种角色，'+quote(a.label)+'上需要有人'+part(a)+'。'+(rev(a.v)?'它以逆位出现，还要看这个角色在履行职责时遇到了什么困难。':'这个角色可以由你担任，也可能是事情中的另一个人。');
  else text+='几张宫廷牌把人与人的分工带了进来。'+a.name+'谈到'+part(a)+'，'+b.name+(a.c.n===b.c.n&&a.v!=='s13-'&&b.v!=='s13-'?'也在做相似的事，值得看两人能否协调。':'则侧重'+part(b)+'。两边各自答应了什么，会影响事情最后落到谁手里。');
 }
 if(extra.length){
   text+='韦特还特别看重同一点数或同一类宫廷牌的重复。'+extra.slice(0,n>15?2:4).join('')+'这层旧义可以和牌位互相参照，仍要结合实际处境判断。';
 }
 if(n>=3&&n<12&&z.filter(a=>rev(a.v)).length===1){
  const a=z.find(a=>rev(a.v));
  text+='只有'+a.name+'以逆位出现。它在'+quote(a.label)+'上特别点出'+a.t+'，让整组牌多了一层需要单独辨认的细节。';
 }
 return text;
}
const examples={
 关系:'回到你们的相处，可以挑最近一次具体的约定，想想当时两个人各自以为自己答应了什么，后来又分别做到了哪一步。对方没有说过的心意，仍要给对方亲口说明的余地。',
 工作:'放回工作中，可以选最近一次要交付的事情，对照当初谈好的范围、实际做决定的人和最后能交出的成果。三者有出入的地方，最值得先谈清楚。',
 学业:'放回学习里，拿最近一次作业或练习试试看。对照当时以为懂了的部分和独立做出来的部分，挑出差距最大的一处再练一次。',
 资源:'联系手上的资源，可以先把已经拿到的、仍在等的和早已承诺给别处的分开。只有这样，才知道自己真正能调动的还有多少。',
 自我:'回想最近一次让你有同样感受的经历。那时你希望别人理解什么，又把哪些需要留在了心里？'
};
function close(f){
 const {r,domain,head:h,cards:z,n}=f;
 if(r.mode==='a')return r.deck==='l'?'今天遇到和'+h.t+'相关的小事时，可以先记下当时究竟发生了什么。晚上再回看，哪些变化来自外界，哪些是自己回应后才出现的？':
    '今天可以带着一个问题出门。'+W.ask(h.v)+'到了晚上，回想一次符合这幅画面的经历，也回想一次不符合的经历。两者之间的差别，往往更能说明你有多少选择。';
 const concrete=/选校|哪个学校|哪所大学|志愿填报|选专业/.test(r.q)?'考虑学校与专业时，可以挑一个普通的星期，分别想想两边会花多少时间上课、练习和通勤，遇到难题时又能找谁帮忙。把这些日常放在一起，比单看最吸引你的优点更容易看出差别。':/复合|断联|挽回|和好/.test(r.q)?'如果在考虑重新联系，可以把怀念、愿意重新说话和愿意解决上次分开的原因分开看。只有双方都愿意谈及上次的难处，下一次联系才有机会带来不同的结果。':
 /换工作|转岗|离职|跳槽|换岗/.test(r.q)?'比较去留时，把“离开现在的难处”和“愿意接受下一份工作的日常”分别想清楚。尽量找出一个能在做决定前向新团队问明白的条件。':
 /面试|录取|offer/i.test(r.q)?'等待答复时，可以回想对方明确承诺过的时间和后续步骤。若时间已过，简短地确认一次进度，往往比反复揣测当时的语气更有用。':
 /联系|回消息|回我|回复/.test(r.q)?'若你在等一个回复，先看对方是否说过何时会联系。沉默能说明的是眼下还没有答复，至于缘由，需要等对方自己表达。':
 examples[domain]||'';
 if(r.deck==='l')return concrete||'接下来最容易验证的，是'+h.t+'会以什么具体形式出现。可以把眼前已经发生的事和仍然只是猜测的部分分开，等新的消息来了，再看这层理解是否合适。';
 const test=z.find(a=>/行动|方法|应对|下一步|建议|指引/.test(a.label))||h;
 const last=n>1&&/行动|方法|应对|下一步|建议|指引/.test(test.label)?'':(n===1?'把这个问题留给自己，':'如果想从眼前做起，可以先问问自己，')+W.ask(test.v);
 return concrete+last;
}
function interpret(r){
 W.check(W.complete(r),'请先补齐牌面');
 const f=frame(r),{cards:z,n,paths}=f,len=r.deck==='l';
 if(f.type==='season')return W.seasonReading(f);
 const paragraphs=[],detail=z.map(a=>atPosition(f,a)),extra=len?[]:W.repetitions(r),near=[],acrossPairs=[],seen=new Set();
 const put=str=>{if(str)paragraphs.push(str)};
 const rule=W.policy(r.spread);
 let context=W.contextReading.backdrop(f);
 if(rule.choices.length){
   const choices=rule.choices.map((v,i)=>quote(clean(r.choices?.[i])||v));
   context+='这次放在一起权衡的是'+choices.slice(0,-1).join('、')+'和'+choices.at(-1)+'。';
 }
 put(context);
 if(!len&&['duo','time'].includes(f.type)&&f.domain==='关系'&&(!f.s.slots.some(p=>p.desc))&&/过去/.test(z[0].label)&&/现在|当下|现状/.test(z[1].label)&&/未来/.test(z[2].label)){
  const rr=W.contextReading.timeline(f);if(!context||r.sign)put(opening(f));
  rr.paragraphs.forEach(put);if(extra.length)put('还可以对照韦特记录的重复牌义。'+extra.join(''));
  return {...rr,paragraphs,summary:paragraphs,extra};
 }
 put(opening(f));
 const emit=a=>{if(seen.has(a.i))return '';seen.add(a.i);return detail[a.i]};
 if(['year','period','axes','hub'].includes(f.type))put(emit(f.head));
 let k=0;
 for(const [route,path] of paths.entries()){
  let para=({choice:['沿第一条路看，','再看另一条路，'],three:['先看甲，','再看乙，','最后看丙，'],
   golden:['先看中间三张。','右上方沿当前的方向展开。','再看左上方的另一种可能。','左下方回到做决定时的想法。','右下方补充暂时难以左右的条件。'],
   mirror:['顺着左侧往下读，','转向右侧，'],box:['先看上面这一行。','回到中间一行。','再看最下方的一行。'],
   celtic:['','把视线移到十字的纵线上。','沿时间的方向看过去和将来。','再看右边从下到上的四张牌。'],
   axes:['横向来看，','再看上下两张，'],bridge:['先看一方，','再看另一方，'],road:['沿着原来的做法看，','换一个思路来看，'],diamond:['先看一侧，','再看另一侧，'],
   cross:['横向来看，','纵向来看，'],hex:['先看时间的变化。','再看自己能怎样回应。','两边最后落在中心。']})[f.type]?.[route]||'';
  if(f.s.id==='waite35'&&f.type==='rows')para=['先看住处和周围环境。','再回到当事人自身。','把目光转向外部的人与事。','这一行补充可能出乎意料的变化。','再看有什么条件能缓和前面的难处。','最后这些牌要放回前面的疑问里理解。'][route]||'';
  for(let j=0;j<path.length;j++){
    const a=path[j],b=path[j-1],c=path[j-2];
    const unit=emit(a);
    if(para.length>85&&para.length+unit.length>210){put(para);para=''}
    para+=unit;
   if(['year','period'].includes(f.type)){
    const line=a.name+'把'+f.head.name+'的'+f.head.t+'带到'+a.label+'，'+linkMeaning(f,f.head,a)+'。';
    near.push({from:f.head.i,to:a.i,text:line});para+=line;
   }
    if(b){
     const link=beside(f,b,a,near.length);near.push({from:b.i,to:a.i,text:link});para+=link;
    }
    if(c){
     const span=across(f,c,b,a,k++);acrossPairs.push({from:c.i,via:b.i,to:a.i,text:span});
     if(para.length>137){put(para);para=''}
     para+=span;
    }
  }
  put(para);
 }
 for(const a of z)put(emit(a));
 if(!len){put(current(f));put(echoes(f,extra))}
 put(shape(f));
 if(rule.choices.length&&r.choices?.some(Boolean)){
   const idx=f.type==='three'?[6,7,8]:f.type==='choice'?[3,4]:f.s.id==='t-选择之门'?[4,5]:[1,2];
   put('回到具体选择，'+idx.map((j,i)=>'走'+quote(r.choices[i]||rule.choices[i])+'这条路，'+z[j].name+'谈到'+z[j].t).join('。而')+'。可以先核实自己最难接受的那项代价，有没有办法在决定前降低它。');
 }
 const lens=len?'':W.support.lens(f);
 if(lens)put(lens);
 const finish=f.type==='duo'?'':close(f);
 if(!lens||len)put(finish);
 else if(finish&&!finish.startsWith('如果想从眼前做起')&&!finish.startsWith('把这个问题留给自己'))put(finish.split('如果想从眼前做起')[0].split('把这个问题留给自己')[0]);
 return {paragraphs,summary:paragraphs,detail,extra,near,across:acrossPairs};
}
// Select exactly one order of positions. Saved hands keep their original slot labels.
function readingBasis(s){
 const first=s.slots[0].label;
 if(s.id==='venus'&&s.slots[5]?.label==='可能结果')return '先看双方当下的想法与影响，再看两人如何回望，最后读阻碍与可能结果。';
 if(s.id==='t-黄金黎明十五张'&&first==='处境核心')return '发牌按编号，联读按中央、右上、左上、左下、右下五组三张展开。';
 if(s.id==='horse'&&first==='核心提醒')return '马蹄铁依 Benebell Wen《Holistic Tarot》配套练习第 12 页。';
 if(s.id==='t-七脉轮'&&first.includes('生活根基'))return '七脉轮依 Benebell Wen《Holistic Tarot》配套练习第 13 页。';
 if(s.id==='t-生命之树'&&first.includes('目标'))return '生命之树依 Benebell Wen《Holistic Tarot》配套练习第 20 页。';
 return ({
  'waite-cross':'十字阵按韦特第三部第七节排列。',
  'celtic-cross':'本阵采用 Eden Gray 的十字牌位顺序。',
  'waite42':'依韦特第三部第八节改编。先选指示牌，六行各七张，从右向左读。',
  'waite35':'续排依韦特第三部第九节。',
  'l-9':'中心定题，四角定范围，再比较横纵与对角。',
  'l-square':'逐行读完，再把中间四张与两条对角线相对照。',
  't-四季牌阵':'四季采用一张大牌统领四个花色的季度排法。',
  't-三选一':'本阵以机会、代价、结果分别比较三条路径。',
  't-恋人金字塔':'依次看自己、对方、关系和可能的发展。'
 })[s.id]||'';
}
function basicInfo(r){
 const single=(v,label)=>{
  const c=card(v),len=c.suit==='l';
  return {label,name:c.name,orientation:orient(v),text:topic(v),group:len?'雷诺曼':c.group};
 };
 const rows=r.values.map((v,i)=>single(v,r.spread.slots[i].label));
 if(r.sign)rows.unshift(single(r.sign,'指示牌'));
 const source=r.deck==='t'?'韦特牌义简读':'雷诺曼意象';
 return {source,rows,basis:readingBasis(r.spread)||window.ReviewNotes?.[r.spread.id]||''};
}
W.interpret=r=>({...interpret(r),basic:basicInfo(r)});
})();


