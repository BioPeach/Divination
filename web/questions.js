/* Defaults distinguish traditional recommendations from app choices. */
(()=>{
'use strict';
const modes={required:'需要提问',optional:'问题选填',open:'无需提问'};
const open=new Set(('daily-draw five-card-week year year13 zodiac full waite42 l-day l-clock l-monthly l-gt8 l-gt9 t-四季牌阵 t-生日牌阵 t-年度四季 t-跨年回顾 t-今日提醒 t-今日三牌 t-明日指引 t-一周七日 t-周运概览 t-月度展望 t-月运六面 t-季度展望 t-未来三个月 t-半年展望 t-节气之门 t-月相周期 t-七脉轮 t-生命之树 t-曼陀罗').split(' '));
const needs=new Set(('three-card-ppf time-duo t-圣三角 waite-cross choice three-card-sao l-choice t-问题与对策 t-十字路口 t-是与否 t-选择之门 t-钻石展开法 t-道路牌阵 t-三选一 t-留与走 t-大十字 t-安卡十字 t-利弊分析 t-双牌对照 t-行动时机 t-得失之间 t-阻碍与助力 t-解决之道 t-风险评估 t-愿望实现 t-工作抉择 t-创业计划 t-项目复盘 t-专业选择 t-梦境解析 t-新月许愿').split(' '));
const defaults={
 'choice':['选项甲','选项乙'],'l-choice':['路线甲','路线乙'],'t-选择之门':['选项甲','选项乙'],
 't-三选一':['选项甲','选项乙','选项丙'],'t-留与走':['留下','离开'],'t-工作抉择':['原岗','新岗'],'t-十字路口':['留下','离开']
};
function policy(s){
 const {id,cat}=s,custom=cat==='自定义';
 const mode=Object.hasOwn(modes,s.questionMode)?s.questionMode:
   open.has(id)?'open':needs.has(id)||/^(?:时间流|时间之流|时间线)(?:$|[+＋·])/.test(s.name||'')?'required':'optional';
 let why=custom?'由这副牌阵的作者设定。':mode==='open'?'牌位已经给出观察范围，可以直接展开。':
   mode==='optional'?'可以按牌位直接阅读，也可填写想聚焦的事。':'需要先确定想讨论的事，才能判断各个位置指什么。';
 let hint=mode==='required'?'想具体了解哪件事？（必填）':'写下你想问的问题（选填）';
 if(!custom){
  if(id==='waite-cross'){why='韦特《塔罗图解钥匙》第三部第七节推荐用此法回答明确问题。本应用在抽牌前要求填写问题。';hint='想弄清什么处境或走向？（必填）'}
  if(id==='celtic-cross')why='本变体允许自由阅读，也可以为特定问题展开。原典版凯尔特十字采用明确提问。';
  if(id==='waite42')why='韦特第三部第八节推荐用于没有明确问题的整体阅读。若限定时间，请在洗牌前填入背景。';
  if(id==='waite35')why='韦特第三部第九节用于继续澄清前局的疑问。可承接旧局，也可填写想追问的部分。';
  if(id==='l-gt8'||id==='l-gt9')why='大桌覆盖全部宫位，可以直接从整体读起。要聚焦某个人物或主题，可以填入背景。';
  if(id==='daily-draw'||id==='l-day'||id==='t-今日三牌')why='牌位已经限定在今天，直接观察日常变化即可。';
  if(defaults[id]){why='需要先明确在比较什么。选项可以另外命名，顺序会保留到解读中。';hint='你在权衡哪件事？（必填）'}
  if(id==='t-是与否')hint='写下可以回答是或否的问题（必填）';
  if(id==='t-梦境解析')hint='哪一个梦让你困惑？（必填）';
  if(id==='t-新月许愿')hint='你希望实现什么？（必填）';
  if(id==='time-duo')why='两张指示牌分别表示当事人与对方。先说明想看哪段关系的哪件事，背景可选填。';
  if(['three-card-ppf','t-圣三角','time-duo'].includes(id)){hint='想看哪件事的过去、现在和未来？（必填）';if(id!=='time-duo')why='时间线需要贯穿同一件事。先写明主题，再读过去、现在与未来。'}
  if(id==='t-四季牌阵')why='无需提问。中心大牌定下未来三个月的主题，左权杖、右宝剑、上星币、下圣杯。录入五张牌时可按任意顺序，系统会按花色归位。';
 }
 return {mode,title:modes[mode],why,hint,choices:defaults[id]||[]};
}
function requireQuestion(s,q){
 const rule=policy(s);if(rule.mode==='required')W.check(typeof q==='string'&&q.trim().length>0,'请先填写问题，再使用「'+s.name+'」。');
}
W.questionModes=modes;W.policy=policy;W.requireQuestion=requireQuestion;
for(const s of [...SPREADS,...LSPREADS])s.questionMode=policy(s).mode;
})();

