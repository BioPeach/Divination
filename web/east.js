/* Offline civil-time charts. Load vendorEast.js first. No birth data leaves this module. */
(() => {
'use strict';
const methods = window.METHODS ||= {};
const pairs = ['年柱','月柱','日柱','时柱'];
const phases = '木火土金水', stems = '甲乙丙丁戊己庚辛壬癸';
const phaseOf = c => phases[Math.floor(stems.indexOf(c)/2)];
const cycle = (a, b) => (phases.indexOf(b)-phases.indexOf(a)+5)%5;
const iso = /^\d{4}-\d{2}-\d{2}$/;
const time = /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/;
function form(v = {}, purple = false) {
  const input = k => typeof v?.[k] === 'string' ? v[k] : '';
  const birth = iso.test(input('birth')) ? input('birth') : '';
  const clock = time.test(input('clock')) ? input('clock') : '';
  return '<div class="east-fields">'+
    '<label>出生日期 · 公历<input name="birth" type="date" required min="1901-01-01" max="2099-12-31" value="'+birth+'"></label>'+
    '<label>出生时间 · 东八区<input name="clock" type="time" required step="'+(purple?60:1)+'" value="'+clock+'"></label>'+
    '<label>排盘性别<select required name="sex"><option value="">请选择</option>'+
    ['男','女'].map(s=>'<option'+(s===v?.sex?' selected':'')+'>'+s+'</option>').join('')+
    '</select></label></div><div class="east-help">请用 UTC+8 标准时间，其他时区或夏令时请先换算。未校正真太阳时。'+
    (purple?'按农历正月初一换年，闰月从十六日起按下月安宫。':'年柱以立春为界，月柱按交节时刻切换。')+
    '23 时起算次日。性别用于传统排法中的运限推算。</div>';
}
function valid(v) {
  const {birth,clock,sex} = v || {};
  if (typeof birth!=='string' || !iso.test(birth)) throw Error('请按年、月、日填写公历出生日期。');
  const [y,m,d] = birth.split('-').map(Number);
  if(y<1901 || y>2099 || m<1 || m>12 || d<1 || d>new Date(Date.UTC(y,m,0)).getUTCDate())
    throw Error('请填写 1901 至 2099 年之间的有效公历日期。');
  if(typeof clock!=='string' || !time.test(clock)) throw Error('请填写有效的 24 小时制出生时间。');
  if(!['男','女'].includes(sex)) throw Error('请选择排盘性别。');
  return {birth,clock,sex};
}
function read(f) {
  const value = k => f.elements.namedItem(k)?.value;
  return valid({birth:value('birth'),clock:value('clock'),sex:value('sex')});
}
function context(v) {
  const input=valid(v);
  if(!window.EastCalendar) throw Error('本地排盘组件没有载入，请重新打开应用。');
  const [y,m,d]=input.birth.split('-').map(Number), [h,min,s=0]=input.clock.split(':').map(Number);
  const q=typeof v.question==='string'?v.question.slice(0,300):'';
  const focus=[
    [/感情|婚|恋|伴侣|对象|复合|关系|喜欢|分手/,'夫妻'],
    [/职业|事业|工作|岗位|面试|创业|升职|项目|跳槽|转行|求职/,'官禄'],
    [/收入|经济|财|预算|金钱|存款|开销/,'财帛'],
    [/学业|考试|学习|专业|深造|读书|考研/,'学习'],
    [/移居|外地|搬家|出国|留学|出差|旅行/,'迁移'],
    [/家人|父母|长辈/,'父母'],[/朋友|团队|同事|合作/,'仆役'],
    [/休息|情绪|内心|压力|焦虑/,'福德']
  ].find(([re])=>re.test(q))?.[1] || '命宫';
  return {...input,y,m,d,h,min,s,focus};
}
const nature={
  甲:'甲木常借直立的大树来讲方向。把一个目标说清楚以后，给它留出持续生长的时间，也要允许枝节随环境改变',
  乙:'乙木像能绕开障碍的藤蔓。先看身边已经有什么支点，借力时仍要分清自己的方向和别人想让你走的路',
  丙:'丙火像日光，容易让原先含糊的事显出轮廓。把想法摊开来谈很有帮助，给对方一点反应的时间也同样重要',
  丁:'丁火常让人想到灯火。比起一次照见全部，挑出眼前值得细看的地方，持续照看它，反而容易发现细节',
  戊:'戊土取象山地，适合先想清什么需要稳住。当别人都来依靠这份稳定时，也得分辨哪些责任其实可以分出去',
  己:'己土像经过耕作的田地。把分散的条件整理好，往往比再多加一项任务更有用，照料本身也要留出间歇',
  庚:'庚金常取象切割成形的工具。遇到复杂的事可以先划一道边界，动手取舍之前，确认哪些部分还有商量的余地',
  辛:'辛金取象细琢的金石，能把注意力落在品质和分寸上。开始打磨之前，最好先说定怎样才算已经完成',
  壬:'壬水取象江河。看到许多可能时，先找能让事情往前流动的一条路，再考虑哪条支流值得多走一程',
  癸:'癸水常取象细雨。小线索积累起来才看得出变化，把零散的观察写下来，容易分清直觉和已有的证据'
};
// Each pair is a concrete response followed by a possible cost.
const gods={
  比肩:['自己作主，和处境相近的人并肩分工','人人都按自己的节奏做，交接处便容易留白'],
  劫财:['借同伴的动员力把事情推起来','如果事前没有说好分配，热心就可能变成争夺'],
  食神:['靠反复练习，把熟悉的本领变成看得见的成果','过程虽然舒服，成品却可能迟迟没有交到别人手里'],
  伤官:['指出不合理之处，提出更合适的做法','锋利的批评有时会让对方只听见否定'],
  正财:['把时间、责任和可支配的资源逐项算清','眼前能量化的收益可能挤掉长期的积累'],
  偏财:['发现新的交换机会，灵活安排手里的资源','同时答应太多邀约会让精力四处分散'],
  正官:['先对齐规则和职责，再作出可以兑现的承诺','太在意是否合乎要求，容易忽略自己的判断'],
  七杀:['在有压力的情形下迅速抓住要紧的事','把每件事都当成紧急任务，人就没有调整的余地'],
  正印:['向可信赖的人学习，借完整的经验把基础打稳','一直等别人认可，可能错过亲手试一次的机会'],
  偏印:['独立研究细节，从不寻常的角度重新理解问题','一直寻找更好的解释，反而会耽误实际验证']
};
const angles={
  夫妻:'如果关心的是亲近的人，可以请对方讲一次具体经历，确认你的好意是不是对方真正需要的帮助',
  官禄:'放到工作中，不妨挑一件正在推进的任务，和合作方约好交付的标准，再看看哪种做法最省反复沟通的力气',
  财帛:'把最近一次资源取舍记下来，分开看原先预计的付出和实际占用的时间，就能找到下一次要先谈清的条件',
  学习:'拿一小节学过的内容试着独立讲一遍，再回头补最说不清的地方，会比笼统评估学习状态更具体',
  迁移:'换到陌生的环境时，可以先做一次短期尝试，记下原来顺手的习惯里有哪些仍然有用',
  父母:'和长辈商量事情时，可以先听完他们担心的具体后果，再说自己能负责到哪里',
  仆役:'和伙伴一起做决定时，先问各自愿意接下哪一段，尤其留意中间需要谁来接手',
  福德:'给自己留一段没有交付要求的时间，结束后看看什么活动真正让你恢复了精力',
  命宫:'不妨从最近反复遇到的一件事入手，只改动其中一个环节，过一周再看实际感受和结果有没有变化'
};
const qi={
  木:'春木向外生发，适合观察一件事怎样起步',
  火:'夏火渐盛，事情往往要从准备走到表达和行动',
  金:'秋金取收敛之意，重点在筛选和取舍',
  水:'冬水取收藏之意，留出积累和准备的时间格外重要',
  土:'四季交替时的土承担承接和整理，适合把前一阶段的积累留给下一步'
};
const link=[
  '两者同气。已有的做法容易得到呼应，也值得特意听一听不同的意见',
  '日主生月支，注意力容易放到向外表达上。要让别人看见成果，也需要安排恢复精力的时间',
  '日主克月支，可以从调度资源的角度来看。安排事情要消耗心力，先看看能照管的范围有多大',
  '月支克日主，环境提出的标准和约束值得先弄清。知道哪一条是硬条件，才知道其余地方有多少自由',
  '月支生日主，可以先从环境中寻找支持。学到的经验还要经过一次独立尝试，才知道适不适合自己'
];
function combine(p) {
  const label=['熟悉的家庭习惯','日常所处的环境','个人生活中的选择','留给往后执行的计划'];
  const links=[];
  for(let gap=1;gap<4;gap++) for(let i=0;i+gap<4;i++){
    const j=i+gap,a=p[i].pair[1],b=p[j].pair[1];
    const match=list=>list.split(' ').find(x=>x===a+b || x===b+a);
    const pair=match('子丑 寅亥 卯戌 辰酉 巳申 午未'), clash=match('子午 丑未 寅申 卯酉 辰戌 巳亥');
    if(pair || clash) links.push(pairs[i]+'的'+a+'与'+pairs[j]+'的'+b+(pair?
      '构成六合。'+label[i]+'与'+label[j]+'容易互相牵动，适合找出共同目标，也要看看两边的承诺会不会绑得太紧':
      '构成六冲。'+label[i]+'与'+label[j]+'可能需要不同的节奏。若两边都要顾及，先替各自留一段不被打断的时间'));
  }
  return links.length ? links.slice(0,2).join('。再看，')+'。这里取合与冲的关系来理解相处和调整，不据此推断具体吉凶。' : '';
}
function pillarView(p,count,luck) {
  const row=(name,fn,cls='')=>'<div role="row" class="east-row '+cls+'"><span role="rowheader">'+name+'</span>'+
    p.map((x,i)=>'<span role="cell"'+(i===2?' class="east-em"':'')+'>'+fn(x,i)+'</span>').join('')+'</div>';
  const glyph=(x,i)=>'<strong class="east-glyph east-c'+phases.indexOf(x.wx[i])+'">'+x.pair[i]+'</strong><small>'+x.wx[i]+'</small>';
  return '<div class="east-chart"><div class="east-columns" role="table" aria-label="四柱排盘">'+
    row('四柱',(_,i)=>pairs[i],'east-head')+row('十神',x=>x.god)+row('天干',x=>glyph(x,0))+row('地支',x=>glyph(x,1))+
    row('藏干',x=>x.hidden.map((c,i)=>'<span class="east-hidden">'+c+' '+x.gods[i]+'</span>').join(''))+
    row('星运',x=>x.stage)+row('旬空',x=>x.voids)+row('纳音',x=>x.ny)+'</div><div class="east-count" aria-label="八字表层五行">'+
    count.map(([w,n],i)=>'<span class="east-c'+i+'">'+w+' '+n+'</span>').join('')+'</div>'+
    '<div class="east-cap">前八步大运 · 下列为各步起始公历年</div><div class="east-luck">'+
    luck.map(x=>'<div><strong>'+x.getGanZhi()+'</strong><small>'+x.getStartYear()+'</small></div>').join('')+'</div></div>';
}
function fourPillars(v) {
  const {y,m,d,h,min,s,sex,focus}=context(v);
  const lunar=window.EastCalendar.Solar.fromYmdHms(y,m,d,h,min,s).getLunar(), e=lunar.getEightChar();
  e.setSect(1); // 子初换日
  const p=['Year','Month','Day','Time'].map(k=>{
    const get=field=>e['get'+k+field]();
    return {pair:get(''),wx:get('WuXing'),god:get('ShiShenGan'),hidden:get('HideGan'),gods:get('ShiShenZhi'),ny:get('NaYin'),stage:get('DiShi'),voids:get('XunKong')};
  });
  const yun=e.getYun(sex==='男'?1:0,2), luck=yun.getDaYun().slice(1,9);
  return {h,focus,lunar,p,yun,luck};
}
function bazi(v) {
  const {h,focus,lunar,p,yun,luck}=fourPillars(v);
  const [year,month,day,hour]=p;
  const master=day.pair[0], elem=day.wx[0], mon=month.wx[1], branch=month.pair[1];
  const count=[...phases].map(w=>[w,p.map(x=>x.wx).join('').split(w).length-1]);
  const missing=count.filter(([,n])=>!n).map(([w])=>w);
  const under=missing.flatMap(w=>p.flatMap(x=>x.hidden.filter(c=>phaseOf(c)===w).map(c=>x.pair[1]+'中藏'+c+w)));
  const strongest=count.filter(([,n])=>n===Math.max(...count.map(x=>x[1]))).map(([w])=>w).join('、');
  const term=t=>t.getName()+' '+t.getSolar().toYmdHms();
  const prev=lunar.getPrevJie(), next=lunar.getNextJie();
  const firstLuck=luck[0].getGanZhi(), branchPhase='水土木木土火火土金金土水'['子丑寅卯辰巳午未申酉戌亥'.indexOf(firstLuck[1])];
  const dir=yun.isForward()?'顺排':'逆排', start=yun.getStartSolar().toYmd();
  const main=month.gods[0], visible=month.god;
  const scope=focus==='夫妻'?day.gods[0]:['学习','迁移'].includes(focus)?hour.god:focus==='父母'?year.god:visible;
  const position=focus==='夫妻'?'日支本气':focus==='父母'?'年干':['学习','迁移'].includes(focus)?'时干':'月干';
  const paragraphs=[
    '读这四柱，可以先找到日柱'+day.pair+'上面的'+master+'。传统子平法以它为日主，其他干支都以它为参照。'+nature[master]+'。这是取象的起点，还要放回出生的节令里看。',
    '出生时已经过了'+prev.getName()+'，要到'+next.getName()+'才换月，所以月令落在'+branch+'。'+qi[mon]+'。把日主'+master+elem+'和月支'+branch+mon+'放在一起，'+link[cycle(elem,mon)]+'。',
    '月支'+branch+'所藏的本气是'+month.hidden[0]+'，相对'+master+phaseOf(master)+'日主为'+main+'。在熟悉的场合，可以留意自己是否习惯'+gods[main][0]+'。'+
      (main===visible?'月干'+month.pair[0]+'也对应'+main+'，同一种处理方式在明处和暗处都能看见。用得过多时，'+gods[main][1]+'。':
        '但月干透出'+month.pair[0]+'，对应'+visible+'，别人先看见的也许是你怎样'+gods[visible][0]+'。两者一起读，就能看出习惯的做法和外界的要求在哪里相遇。'),
    combine(p),
    '只把四柱表面的八个字按五行归类，'+strongest+'出现得较多。'+
      (missing.length?missing.join('、')+'在表层没有出现。'+(under.length?'再往地支里看，'+[...new Set(under)].join('，')+'，只数表面就会漏掉这一层。':'这提示我们再看节令和干支怎样互相影响。'):'五行在表层都有出现，彼此得到的季节支持仍有差别。')+
      '比如'+elem+'生'+phases[(phases.indexOf(elem)+1)%5]+'，对应把自身的精力用到表达和创造上。要判断这一步能走多远，还要看月令和根气。单凭出现次数无法判定强弱，也不宜据此决定该补什么。',
    '再把出生盘放进时间里。年干'+year.pair[0]+(stems.indexOf(year.pair[0])%2?'属阴':'属阳')+'，结合所选排盘性别，大运自月柱'+month.pair+'起'+dir+'，从出生时刻算到'+(yun.isForward()?'下一个节「'+next.getName():'上一个节「'+prev.getName())+'」，以三天折一年，约在 '+start+' 交入第一步'+luck[0].getGanZhi()+'，往后每十年换一步。'+
      '初运透出'+firstLuck[0]+phaseOf(firstLuck[0])+'，按《三命通会》读大运还要特别留意地支。'+firstLuck[1]+branchPhase+'与日主'+master+elem+'相遇，'+
      ['两者同气，可观察自己怎样与同伴共处','日主生运支，可回看自己从哪里开始表达兴趣','日主克运支，可回看自己怎样学会安排手里的资源','运支克日主，可回看自己怎样适应规则','运支生日主，可回看当时从哪里获得支持'][cycle(elem,branchPhase)]+'。这些年份标出传统分段，不能预告某一件事会在哪年发生。',
    '回到眼前，'+position+'的'+scope+'给了一个提醒。试着'+gods[scope][0]+'，同时记得，'+gods[scope][1]+'。'+angles[focus]+'。'
  ].filter(Boolean);
  return {
    title:master+elem+'日主 · '+branch+'月',
    facts:[p.map(x=>x.pair).join('　')+' · '+master+elem+'日主',
      '月令'+branch+' · 本气'+month.hidden[0]+'为'+main+' · 月干'+visible,
      '表层五行 '+count.map(([w,n])=>w+n).join('　'),
      '交节区间 '+term(prev)+' 至 '+term(next),
      '大运'+dir+' · 约 '+start+' 起运 · 首运'+luck[0].getGanZhi(),
      ...(h===23?['此时为晚子时，日柱与时干按次日推。']:[])],
    visual:pillarView(p,count,luck), paragraphs,
    footer:'按子平四柱法，以立春换年、交节换月、23 时换日。采用东八区标准时间，未校正真太阳时。节令及起运由本地历算推得，临界时刻可能因历表精度而异。'
  };
}
// Group by actual palaces and their opposites, not array order or calendar sequence.
const stars={
  紫微:['统筹','从全局决定轻重次序','所有决定都等着一个人点头'],
  天机:['应变','多想一步，预备一条可改动的路线','方案换得太快，来不及看到上一次尝试的结果'],
  太阳:['照拂','公开表达立场，给周围的人支持','急着替别人照亮方向，忘了问对方是否需要'],
  武曲:['执行','把手里的资源和要达成的标准算清','把那些不容易量化的感受排除在外'],
  天同:['安和','先创造容易相处的气氛，让事情能持续下去','为了维持和气而延后必要的讨论'],
  廉贞:['分寸','在个人意愿和共同规则间划出界线','过度在意别人怎样看待自己的选择'],
  天府:['守成','盘点已有的条件，给未来留一点余量','顾虑既有的积累而错过必要的更新'],
  太阴:['酝酿','安静观察细节，再慢慢积累需要的条件','把需要反复放在心里衡量，别人很难知道该如何配合'],
  贪狼:['探索','从兴趣和人际往来里发现新的可能','每个方向都想试，难以为一个选择留下足够的时间'],
  巨门:['明辨','把藏在话里的疑问问清，检查彼此的理解','争论逐渐占据了原本要解决问题的时间'],
  天相:['协调','把不同人的诉求放在一起，找出双方都能接受的办法','重视各方意见，却把自己的意愿留到最后'],
  天梁:['护持','从过往经验里提炼原则，为人留一条退路','把自己的经验当成别人也必须遵循的答案'],
  七杀:['决断','在压力下抓住要点，果断完成一次取舍','在信息还不够时就作出很难撤回的承诺'],
  破军:['变革','拆开不再好用的安排，尝试重新组合','旧的做法已经停下，新的秩序却还没有准备好']
};
const practices={
  紫微:'在下一次大家等着你拍板时，先请离问题最近的人提一个方案',
  天机:'给眼前的计划设一个回看日期，在那之前只观察效果，暂缓加新选项',
  太阳:'伸手帮忙前，问一句对方更想听建议，还是希望有人一起做',
  武曲:'除去能计算的投入和回报，再写下一项你希望保留的感受',
  天同:'找一个彼此都放松的时刻，谈谈那件一直没有达成共识的小事',
  廉贞:'把真正不能退让的规则和可以商量的偏好分开说',
  天府:'划出一小部分可以尝试的余量，先验证一个新办法',
  太阴:'把还在心里斟酌的一项需要说给可信的人听',
  贪狼:'从最近吸引你的几件事里挑一件，实际投入一个下午',
  巨门:'先用自己的话复述对方的意思，等他确认后再提疑问',
  天相:'协调各方之前，也把自己的条件写进讨论范围',
  天梁:'分享经验之前，先问清这次和上次有哪些条件已经改变',
  七杀:'做决定前，给最难撤回的那一步多留一次确认',
  破军:'在准备推翻旧办法时，先找出其中一件值得留下的东西'
};
const domains={
  命宫:'自己的做事习惯',兄弟:'同辈之间的分工与互助',夫妻:'亲密关系里的共同承诺',
  子女:'对后辈的陪伴和照料',财帛:'时间与资源的分配',疾厄:'日常作息和身心负荷',
  迁移:'陌生环境中的应对',仆役:'伙伴之间的协作',官禄:'工作和职责的安排',
  田宅:'生活空间与安顿感',福德:'内心的安定和满足',父母:'与长辈和指导者的互动'
};
const palaceName=p=>p.name==='命宫'?p.name:p.name+'宫';
function natal(z) {
  const changes=z.palaces.flatMap(p=>[...p.majorStars,...p.minorStars].filter(s=>s.mutagen).map(s=>({p,star:s.name,mark:s.mutagen})));
  return [...'禄权科忌'].map(mark=>changes.find(x=>x.mark===mark));
}
function palaceView(z,focus,layer=null) {
  const mark=s=>layer?'禄权科忌'[layer.mutagen.indexOf(s.name)]:s.mutagen;
  const label=p=>layer?layer.palaceNames[p.index]:p.name;
  const oneStar=(s,big)=>'<span class="east-star">'+s.name+
    (big&&s.brightness?'<small>'+s.brightness+'</small>':'')+
    (mark(s)?'<b class="east-change">'+mark(s)+'</b>':'')+'</span>';
  function cell(index) {
    const p=z.palaces[index], off=(index-focus.index+12)%12;
    return '<div data-palace="'+index+'" class="east-palace'+(off===0?' east-active':[4,6,8].includes(off)?' east-linked':'')+'">'+
      '<div class="east-house"><strong>'+label(p)+'</strong>'+(!layer&&p.isBodyPalace?'<span class="east-body">身</span>':'')+'<small>'+p.heavenlyStem+p.earthlyBranch+'</small></div>'+
      (layer?'<small class="east-origin">本·'+p.name+(p.isBodyPalace?' 身':'')+'</small>':'')+
      '<div class="east-major">'+(p.majorStars.map(s=>oneStar(s,true)).join('')||'<span class="east-empty">无主星</span>')+'</div>'+
      '<div class="east-minor">'+p.minorStars.map(s=>oneStar(s,false)).join('')+'</div>'+
      (layer?'<div class="east-dynamic">'+layer.stars[index].map(s=>'<span>'+s.name+'</span>').join('')+'</div>':'')+
      '<small class="east-decade">'+p.decadal.range.join('–')+'</small></div>';
  }
  return '<div class="east-chart"><div class="east-square" role="group" aria-label="紫微斗数十二宫命盘">'+
    '<div class="east-center"><div class="east-orbit" aria-hidden="true"></div>'+
    (layer?'<strong>'+layer.name+'</strong><span>'+layer.heavenlyStem+layer.earthlyBranch+' · '+(layer.year?layer.year+' 年':'虚岁 '+layer.ageRange.join('–'))+'</span><span>命在本盘'+palaceName(z.palaces[layer.index])+'</span><span>本命 '+z.fiveElementsClass+'</span>':
      '<strong>'+z.fiveElementsClass+'</strong><span>'+z.rawDates.chineseDate.yearly.join('')+'年 · '+z.time+'</span><span>命主 '+z.soul+'</span><span>身主 '+z.body+'</span>')+
    '<span>'+palaceName({name:label(focus)})+' · 三方四正</span></div>'+
    [3,4,5,6,2,7,1,8,0,11,10,9].map(cell).join('')+'</div>'+
    '<div class="east-cap">加框为本宫，着色为三方与对宫。'+(layer?'宫名与四化显示'+layer.name+'，本字标明原宫位，干支和下方的大限虚岁沿用本命盘。':'身字标出身宫，各宫下方为大限虚岁。')+'</div></div>';
}
function ziwei(v) {
  const {birth,h,sex,focus}=context(v);
  const z=window.EastCalendar.chart(birth,Math.floor((h+1)/2),sex);
  const find=name=>z.palaces.find(p=>p.name===name);
  const shift=(p,n)=>z.palaces[(p.index+n)%12];
  const opposite=p=>shift(p,6);
  const source=p=>p.majorStars.length?p:opposite(p);
  const keys=p=>source(p).majorStars.map(s=>s.name);
  const names=p=>keys(p).join('、');
  const show=p=>p.majorStars.length?names(p):'无主星，借'+palaceName(opposite(p))+'的'+names(p)+'参看';
  const tips=p=>keys(p).map(s=>stars[s][0]).join('与');
  const mine=find('命宫'), body=z.palaces.find(p=>p.isBodyPalace);
  const main=find(focus==='学习'?'官禄':focus), across=opposite(main), first=shift(main,4), second=shift(main,8);
  const [a,b]=keys(mine);
  const seated=p=>p.majorStars.length?'坐'+names(p):show(p);
  const tx=natal(z);
  const change=x=>x.star+'化'+x.mark+'在'+palaceName(x.p);
  const mode=z.rawDates.lunarDate, lunarYear=z.rawDates.chineseDate.yearly.join('');
  const d0=mine.decadal.range, d1=z.palaces.find(p=>p.decadal.range[0]===d0[1]+1);
  const paragraphs=[
    '命宫在'+mine.earthlyBranch+'，'+seated(mine)+'。'+(!mine.majorStars.length?
      '命宫没有十四主星坐守，借迁移宫时，尤其可以看自己换到陌生环境后会怎样做决定。':'')+
      a+'取「'+stars[a][0]+'」的意思，遇到事情时，可能会先'+stars[a][1]+'。'+
      (b?'同在'+palaceName(source(mine))+'的'+b+'则多了一层「'+stars[b][0]+'」的意思，做决定时还会想要'+stars[b][1]+'。':'一个可行的练习是，'+practices[a]+'。'),
    (body===mine?'这张盘的身宫和命宫同在'+mine.earthlyBranch+'。身宫用来看精力实际投到哪里，命身同宫时，最认同的做法和反复练习的事容易重合。用力过度时，可能出现这样的情形，'+stars[b||a][2]+'。'+(b?'为了给自己留一点转圜的余地，不妨'+practices[b]+'。':''):
       '身宫另落'+palaceName(body)+'，'+show(body)+'。若用命宫读出发点，身宫就可以拿来观察精力实际投到哪里。'+domains[body.name]+'可能是反复练习的地方。带着'+tips(mine)+'的想法走进这个场景，可以做一次具体的尝试。'+practices[keys(body)[0]]+'。'),
    (main===mine?'顺着命宫向外看，':(focus==='学习'?'这次问到学习，可以先借官禄宫看任务的推进。':'这次把目光移到'+palaceName(main)+'，关注'+domains[main.name]+'。')+
      palaceName(main)+seated(main)+'，这里可以试着'+stars[keys(main)[0]][1]+'。')+
      (main.majorStars.length?(across.majorStars.length?
        '与它相对的'+palaceName(across)+'坐'+names(across)+'，把'+domains[across.name]+'也带进来。当「'+tips(main)+'」和「'+tips(across)+'」都重要时，你习惯先照顾哪一边？':
        '对面的'+palaceName(across)+'没有主星，借回本宫来读，仍要结合'+domains[across.name]+'。同一种做法换了情境，效果就可能变样。'):
        '借星时要记住，对面反映的是'+domains[across.name]+'。可以参照这部分经验，但不能把两个宫位当作同一个生活领域。'),
    '和'+palaceName(main)+'相隔四宫、八宫的两处也要连起来看。'+palaceName(first)+seated(first)+'，谈到'+domains[first.name]+'时，可以先'+stars[keys(first)[0]][1]+'。'+
      '另一边的'+palaceName(second)+seated(second)+'，提醒你在考虑'+domains[second.name]+'时，别忘了'+stars[keys(second)[0]][1]+'。'+
      '把这两处放回'+palaceName(main)+'，就能从「'+tips(first)+'」和「'+tips(second)+'」两个角度，检查原来的打算有没有遗漏。',
    '沿着'+lunarYear+'年的年干再读四化。'+change(tx[0])+'，不妨留意'+domains[tx[0].p.name]+'给你带来过哪些便利。'+
      change(tx[1])+'，涉及'+domains[tx[1].p.name]+'时，谁能做主、谁来承担结果，需要一起说明。'+
      change(tx[2])+'，谈到'+domains[tx[2].p.name]+'，可以把经验整理成别人也能理解的说法。'+
      change(tx[3])+'，你可能格外挂心'+domains[tx[3].p.name]+'，值得分清哪些已经发生，哪些还只是担忧。',
    '盘格下方的数字按虚岁读。'+z.fiveElementsClass+'从虚岁'+d0[0]+'至'+d0[1]+'走命宫，接着从'+d1.decadal.range[0]+'至'+d1.decadal.range[1]+'走'+palaceName(d1)+'。大限是传统上每十年换一个观察角度的办法，出生盘本身不会随之改写。'+
      '至于眼前的事，可以回到'+palaceName(main)+'所说的「'+tips(main)+'」。'+angles[focus]+'。'
  ];
  return {
    title:'命宫在'+mine.earthlyBranch+' · '+z.fiveElementsClass,
    facts:['排盘农历 '+z.lunarDate+' · '+z.time+' · '+lunarYear+'年',
      '命宫在'+mine.earthlyBranch+'，'+show(mine)+' · 身宫在'+palaceName(body),
      '命主'+z.soul+' · 身主'+z.body+' · '+z.fiveElementsClass,
      '生年四化 '+tx.map(change).join('，'),
      ...(h===23?['晚子时已按次日安星。']:[]),
      ...(mode.isLeap?['闰月'+(mode.lunarDay>15?'十六日起按下月':'前十五日按本月')+'安宫。']:[])],
    visual:palaceView(z,main), paragraphs,
    footer:'按 iztro 默认本命盘规则，取东八区标准时间，正月初一换年、23 时换日，未校正真太阳时。盘中呈现十四主星、主要辅星、生年四化与大限。星曜亮度、闰月与四化取法因流派而异。'+
      (lunarYear[0]==='壬'?renNote:'')+(mode.isLeap?'闰月按前后半月分排，与《紫微斗数全书》卷二的整月顺延法有别。':'')
  };
}
// Interactive views are local to one mounted result. Static exports call result() only.
const elementsHidden={子:'癸',丑:'己癸辛',寅:'甲丙戊',卯:'乙',辰:'戊乙癸',巳:'丙庚戊',午:'丁己',未:'己丁乙',申:'庚壬戊',酉:'辛',戌:'戊辛丁',亥:'壬甲'};
const solarMonths=['立春','惊蛰','清明','立夏','芒种','小暑','立秋','白露','寒露','立冬','大雪','小寒'];
function tenGod(day,gan) {
  const same=stems.indexOf(day)%2===stems.indexOf(gan)%2;
  return [['比肩','劫财'],['食神','伤官'],['偏财','正财'],['七杀','正官'],['偏印','正印']]
    [cycle(phaseOf(day),phaseOf(gan))][same?0:1];
}
function nowEast() {
  const now=new Date(Date.now()+28800000);
  return window.EastCalendar.Solar.fromYmdHms(now.getUTCFullYear(),now.getUTCMonth()+1,now.getUTCDate(),
    now.getUTCHours(),now.getUTCMinutes(),now.getUTCSeconds());
}
function eastButton(key,idx,pressed,label,content,cls='') {
  return '<button type="button" class="east-control '+cls+'" data-east="'+key+'" data-idx="'+idx+'" aria-label="'+label+'" aria-pressed="'+pressed+'">'+content+'</button>';
}
function eastSelect(key,label,values,idx) {
  return '<label>'+label+'<select data-east="'+key+'">'+values.map((s,i)=>'<option value="'+i+'"'+(idx===i?' selected':'')+'>'+s+'</option>').join('')+'</select></label>';
}
function bindChart(root,actions) {
  function handle(event) {
    const el=event.target.closest('[data-east]');
    if(!el || !root.contains(el) || (event.type==='change')!==(el.tagName==='SELECT'))return;
    const key=el.dataset.east, selected=Number(el.dataset.idx??el.value);
    if(!Number.isInteger(selected)||selected<0 || !Object.hasOwn(actions,key))return;
    actions[key](selected);
    if(!el.isConnected){
      const locator='[data-east="'+key+'"]'+(el.tagName==='SELECT'?'':'[data-idx="'+selected+'"]');
      root.querySelector(locator)?.focus({preventScroll:true});
    }
  }
  root.onclick=handle;
  root.onchange=handle;
}
// One decade normally overlaps parts of eleven solar years. Retain both edges.
// Compare canonical UTC+8 stamps directly, independent of the computer's time zone.
function luckYears(start,stop) {
  const result=[], from=start.toYmdHms(), until=stop.toYmdHms();
  for(let y=start.getYear()-1;y<=stop.getYear();y++) {
    const l=window.EastCalendar.Solar.fromYmd(y,6,1).getLunar(), terms=l.getJieQiTable();
    const begin=terms['立春'].toYmdHms(), end=terms.LI_CHUN.toYmdHms();
    if(begin<until && end>from)result.push({y,terms,pair:l.getYearInGanZhiExact(),
      from:begin>from?begin:from,until:end<until?end:until,partial:begin<from||end>until});
  }
  return result;
}
function monthsIn(year) {
  const t=year.terms;
  const points=solarMonths.map((s,i)=>i===11?t.XIAO_HAN:t[s]).concat(t.LI_CHUN);
  return solarMonths.flatMap((name,i)=>{
    const begin=points[i].toYmdHms(),end=points[i+1].toYmdHms();
    if(begin>=year.until || end<=year.from)return [];
    return [{name,begin,pair:points[i].getLunar().getMonthInGanZhiExact(),
      from:begin>year.from?begin:year.from,until:end<year.until?end:year.until}];
  });
}
function luckDetails(p,da,year,month) {
  const master=p[2].pair[0], god=g=>tenGod(master,g), items=[da.getGanZhi(),year.pair,month.pair];
  const row=(k,fn)=>'<div><span>'+k+'</span>'+items.map((x,i)=>'<span>'+fn(x,i)+'</span>').join('')+'</div>';
  const hidden=x=>[...elementsHidden[x[1]]].map(c=>'<span class="east-hidden">'+c+' '+god(c)+'</span>').join('');
  const root=god(items[0][0]), annual=god(year.pair[0]), seasonal=god(month.pair[0]);
  const relationships=[];
  for(const [i,q] of items.entries())for(const [j,t] of p.entries()){
    const a=q[1], b=t.pair[1];
    const has=list=>list.includes(a+b)||list.includes(b+a);
    const kind=has('子丑 寅亥 卯戌 辰酉 巳申 午未')?'六合':has('子午 丑未 寅申 卯酉 辰戌 巳亥')?'六冲':'';
    if(kind)relationships.push(['运','年','月'][i]+'支'+a+'与原局'+pairs[j][0]+'支'+b+kind);
  }
  return '<div class="east-detail" aria-live="polite"><div class="east-timing">'+
    row(master+'日主',(_,i)=>['大运',year.y+' 流年',month.pair[1]+'月 · '+month.name][i])+
    row('干支',x=>'<strong>'+x+'</strong>')+row('天干十神',x=>god(x[0]))+row('地支藏干',hidden)+
    '</div><div class="east-cap">该月与大运重合时段 · 东八区<br>'+month.from+' 至 '+month.until+'</div>'+
    '<div class="east-prose">'+items[0]+'大运透'+root+'，可以试着'+gods[root][0]+'。'+
    (annual===root?'流年的'+year.pair[0]+'也属'+root+'，这个主题又出现了一次。':year.pair+'流年的'+annual+'则提示你'+gods[annual][0]+'。')+
    '到了'+month.pair+'月，按'+seasonal+'的取象，尤其值得留心的是，'+gods[seasonal][1]+'。'+
    (relationships.length?'把岁运同出生盘对照，'+relationships.join('，')+'。合与冲只标出牵动之处。':'')+'</div></div>';
}
function enhanceBazi(element,v) {
  const {p,yun,luck}=fourPillars(v),root=element.querySelector('.east-chart');
  if(!root || root.querySelector('.east-inspector'))return;
  const now=nowEast().toYmdHms(),start=yun.getStartSolar(),slots=luck.map((_,i)=>start.nextYear(i*10));
  const stops=luck.map((_,i)=>start.nextYear((i+1)*10));
  const current=list=>Math.max(0,list.findIndex(x=>x.from<=now&&now<x.until));
  let decade=0, years=[],year=0,months=[],month=0;
  const contents=root.querySelector('.east-luck');
  const choices=contents.querySelectorAll('div');
  for(const [i,el] of [...choices].entries()){
    el.insertAdjacentHTML('beforeend',eastButton('luck',i,false,'查看 '+luck[i].getGanZhi()+' 大运 · '+luck[i].getStartYear()+' 年起','','east-over interactiveOnly'));
  }
  contents.insertAdjacentHTML('beforebegin','<div class="east-caption interactiveOnly">点选一柱大运，查看对应的流年与流月</div>');
  contents.insertAdjacentHTML('afterend','<div class="east-inspector interactiveOnly"></div>');
  const pane=root.querySelector('.east-inspector');
  function paint() {
    const y=years[year];
    choices.forEach((el,i)=>el.querySelector('button').setAttribute('aria-pressed',String(i===decade)));
    pane.innerHTML='<div class="east-cap">'+luck[decade].getGanZhi()+'大运 · 约 '+slots[decade].toYmd()+' 至 '+stops[decade].toYmd()+'</div>'+
      '<div class="east-clock">'+eastSelect('year','流年 · 立春换年',years.map(x=>x.y+' '+x.pair+(x.partial?' · 部分':'')),year)+
      eastSelect('month','流月 · 交节换月',months.map(x=>x.name+' '+x.pair+' · '+x.begin.slice(5,10)),month)+'</div>'+
      luckDetails(p,luck[decade],y,months[month])+
      '<div class="east-cap">交运日在年中时，同一年会分属前后两步大运。星运按日干十二长生排，旬空按各柱所在旬列出。</div>';
  }
  function setYear(i) {
    if(!years[i])return;
    year=i; months=monthsIn(years[i]);month=current(months);paint();
  }
  function setLuck(i) {
    if(!luck[i])return;
    decade=i;years=luckYears(slots[i],stops[i]);setYear(current(years));
  }
  setLuck(Math.max(0,slots.findIndex((x,i)=>x.toYmdHms()<=now&&now<stops[i].toYmdHms())));
  bindChart(root,{luck:setLuck,year:setYear,month:i=>{if(months[i]){month=i;paint();}}});
}

const renNote='壬干按本盘取左辅化科。《紫微斗数全书》卷二所载为天府化科，未在此盘套用。';
function enhanceZiwei(element,v) {
  const {birth,h,sex,focus}=context(v);
  const root=element.querySelector('.east-chart');
  if(!root||root.querySelector('.east-inspector'))return;
  const z=window.EastCalendar.chart(birth,Math.floor((h+1)/2),sex);
  const original=z.palaces.find(p=>p.name===(focus==='学习'?'官禄':focus)).index;
  const decades=z.decadalList(), now=nowEast().getLunar().getYear();
  const epoch=zs=>Math.max(0,zs.findIndex(x=>x.year===now));
  let d=Math.max(0,decades.findIndex(x=>x.yearRange[0]<=now&&now<=x.yearRange[1]));
  let years=z.yearlyList(d),y=epoch(years),mode=0,index=original;
  const format=x=>x.heavenlyStem+x.earthlyBranch;
  const lookup=star=>z.palaces.find(p=>[...p.majorStars,...p.minorStars].some(x=>x.name===star));
  const birthChanges=natal(z).map(x=>x.star);
  const modes=['本命','大限','流年'];
  function paint() {
    const decade=decades[d],year=years[y],layer=[null,decade,year][mode];
    const current=z.palaces[index], tag=modes[mode];
    const short=p=>layer?layer.palaceNames[p.index]:p.name;
    const name=p=>palaceName({name:short(p)});
    const mutagen=layer?layer.mutagen:birthChanges;
    const pos=step=>z.palaces[(index+step)%12];
    const targets=mutagen.map(lookup);
    const head='<div class="east-inspector interactiveOnly"><div class="east-mode">'+
      modes.map((s,i)=>eastButton('mode',i,i===mode,'切换至'+s+'盘',s)).join('')+'</div>'+
      '<div class="east-clock">'+eastSelect('decade','大限 · 虚岁',decades.map(x=>x.ageRange.join('–')+' '+format(x)+' · '+x.palaceName),d)+
      eastSelect('annual','流年 · 农历换年',years.map(x=>x.year+' '+format(x)+' · '+x.age+' 岁'),y)+'</div>'+
      '<div class="east-caption">点选任一宫位，查看本宫、对宫和两处三合宫</div></div>';
    const palace=palaceView(z,current,layer);
    const node=root.ownerDocument.createElement('div');
    node.innerHTML=palace;
    const board=node.querySelector('.east-chart');
    for(const el of board.querySelectorAll('[data-palace]')){
      const i=Number(el.dataset.palace);
      const p=z.palaces[i];
      el.insertAdjacentHTML('beforeend',eastButton('palace',i,index===i,tag+name(p)+' · '+p.earthlyBranch+' · 查看三方四正','','east-over interactiveOnly'));
    }
    const source=p=>p.majorStars.length?p:z.palaces[(p.index+6)%12];
    function axis(p,i) {
      const all=source(p).majorStars.map(x=>x.name).join('、');
      return '<div><small>'+['本宫','三合','对宫','三合'][i]+'</small><strong>'+name(p)+'</strong><span>'+(p.majorStars.length?'':'借 ')+all+'</span></div>';
    }
    const changes=targets.map((p,i)=>eastButton('fly',i,p.index===index,'查看'+mutagen[i]+'化'+'禄权科忌'[i]+'所在的'+name(p),
      '<strong>'+mutagen[i]+'化'+'禄权科忌'[i]+'</strong><span>'+name(p)+'</span>')).join('');
    const fly=targets.map((p,i)=>p.index===index?mutagen[i]+'化'+'禄权科忌'[i]+'，可以留意'+
      ['已有的支持能怎样发挥作用','决定权和责任怎样分配','如何把经验整理成看得见的成果','对这件事的担忧有多少已经得到证实'][i]:'').filter(Boolean);
    const side=pos(6),a=source(current).majorStars[0].name;
    const overlay=layer?tag+name(current)+'叠在本命'+palaceName(current)+'上。'+
      (mode===2?'这一年的命宫在大限'+palaceName({name:decade.palaceNames[year.index]})+'。':''):'';
    const others=current.adjectiveStars.map(s=>s.name);
    const mark=layer?layer.heavenlyStem:z.rawDates.chineseDate.yearly[0];
    const foot='<div class="east-inspector interactiveOnly"><div class="east-caption">'+(mode===0?'生年':tag)+'四化 · '+mark+'干 · 点选星曜定位</div>'+
      '<div class="east-four">'+changes+'</div><div class="east-detail" aria-live="polite">'+
      '<div class="east-axis">'+[0,4,6,8].map((n,i)=>axis(pos(n),i)).join('')+'</div>'+
      '<div class="east-prose">'+overlay+'看'+domains[short(current)]+'时，'+
      (current.majorStars.length?'从'+a+'的「'+stars[a][0]+'」入手':'本宫没有主星，可借对宫的'+a+'参看')+'，试着'+stars[a][1]+'。'+
      '把'+name(side)+'代表的'+domains[short(side)]+'放在对面，看看两边的需要怎样兼顾。'+
      (fly.length?'这层盘里，'+fly.join('。')+'。':'')+'</div>'+
      '<div class="east-cap">本盘'+palaceName(current)+' · '+format(current)+' · 长生十二神 '+current.changsheng12+
      (others.length?' · 杂曜 '+others.join('、'):'')+'</div></div>'+
      '<div class="east-cap">大限取宫干，流年取年干。各层四化依同一张 iztro 默认表分开标示。'+(mark==='壬'?renNote:'')+'</div></div>';
    root.innerHTML=head+board.innerHTML+foot;
  }
  function switchMode(i) {
    if(!modes[i])return;
    mode=i;index=[original,decades[d].index,years[y].index][i];paint();
  }
  function palace(i) {
    if(z.palaces[i]){index=i;paint();}
  }
  bindChart(root,{mode:switchMode,palace,
    decade:i=>{if(decades[i]){d=i;years=z.yearlyList(d);y=epoch(years);switchMode(1);}},
    annual:i=>{if(years[i]){y=i;switchMode(2);}},
    fly:i=>{const names=[birthChanges,decades[d].mutagen,years[y].mutagen][mode];if(names[i])palace(lookup(names[i]).index);}
  });
  paint();
}
methods.bazi={form:v=>form(v,false),read,result:bazi,enhance:enhanceBazi};
methods.ziwei={form:v=>form(v,true),read,result:ziwei,enhance:enhanceZiwei};
})();
