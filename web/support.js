/* Arcanite suggests a relationship or lens. Waite's orientation remains authoritative here. */
(()=>{
'use strict';
const checks={
 言:['消息|表达|宣告|公告|交流|传信|说出|建议|沟通|通知','一句话从发出到被接住，双方理解的意思有没有变'],
 约:['约定|责任|婚姻|承诺|结合|结盟|合作|联盟|忠诚','这份口头的约定，最后要由谁在日常里兑现'],
 信:['真相|诚实|欺|骗|信任|诚意|忠贞|隐瞒|失信','能为这份信任作证的，是哪一次具体的行动'],
 界:['边界|界限|束缚|限制|拘禁|牵制|压迫|服从','哪一步是自愿答应的，哪一步开始让人觉得无法拒绝'],
 依:['保护|稳定|安全|安稳|支持|照顾|慷慨|帮助|关怀','想获得的那份支持，你有没有清楚地向别人说过'],
 衡:['平衡|正义|判断|公正|公平|调配|节制|不公|偏见|严苛|裁断','如果把双方的位置调换，还会觉得眼下的安排公平吗'],
 失:['失去|损失|痛苦|哀伤|悲痛|悲伤|失落|遗憾|失望','心里最难放下的，究竟是失去的东西，还是本来以为会发生的事'],
 距:['离开|缺席|独处|分离|离别|离去|分裂|独立','拉开的距离是有意留下的空间，还是想靠近却一直错过了时机'],
 时:['延迟|迟延|推迟|暂停|等待|迟疑|停滞|停顿|延误|迟缓','如果再等一段时间，究竟要等到哪一个条件出现'],
 取:['取舍|决定|选择|判断|辨别|裁断|比较','假如两种做法都要付出代价，自己最想保住的是什么'],
 作:['合作|结盟|联盟|团队|共同|友谊|团结|联合','原来只有一个人在做的事，哪一件可以交给双方一起负责'],
 误:['疑|误|不安|幻|隐情|迷|秘密|欺骗|虚伪|虚假','最让人担心的那部分，有多少来自亲眼看见的事实'],
 始:['开端|开始|开创|机会|起点|新事|新生|启发|主动性','要让这个开头变得真实，今天能留下怎样一个小成果'],
 变:['变化|变故|变动|改变|迁移|更新|转变|移动|转移','旧的做法已经不再合适的第一个迹象是什么'],
 功:['收获|胜利|成功|成就|成果|满足|圆满|荣誉|获得','别人眼里的成功和自己真正想得到的东西差在哪里'],
 践:['工作|技巧|技艺|能力|手艺|技能|学习|积累|熟练','上一次亲手做过以后，下一次最需要改进哪个细节'],
 载:['负担|负重|压力|承压|压迫|重担|痛苦|消耗','如果少扛一件事，最希望别人接手的是哪一件'],
 权:['权力|权威|掌权|统治|掌控|领导|专断|决定权','能拍板的人和承担后果的人，是否有同样的发言权'],
 争:['竞争|争端|争执|纷争|争斗|战斗|对抗|交锋|冲突','把输赢先放一边，真正需要解决的分歧还剩什么'],
 资:['金钱|资源|财|物质|家业|利益|借贷|遗产|富足','眼下能实际调动的东西和以为自己拥有的东西有多少出入']
};
const roleRules=[
 [/将临|近期未来|短期/,'near_future'],[/过去|起点|根源|已逝/,'past'],[/现状|现在|核心|现况|处境|当下/,'present'],
 [/最终|最后/,'final_outcome'],[/结果|走向|后续/,'outcome'],[/未来|可能|发展|明天/,'future'],[/对方|家人|别人/,'others'],
 [/阻碍|阻力|困难|盲区/,'obstacle'],[/挑战|考验/,'challenge'],[/可用|助力|资源|支持/,'what_helps'],
 [/行动|一步|尝试/,'action'],[/建议|应对|办法/,'advice'],[/指引|提示/,'guidance'],[/希望与恐惧|期待与担忧/,'hopes_fears'],
 [/希望|愿望|理想/,'hopes'],[/恐惧|担忧/,'fears'],[/感受|情绪/,'emotional_state'],[/内在|潜意识/,'subconscious'],
 [/想法|思考/,'mind'],[/环境|外界/,'environment'],[/关系|连接/,'relationship_dynamic']
];
const domains={关系:'love',工作:'career',学业:'career',自我:'spiritual',资源:'financial'};
const focusText={关系:'放回你们的相处',工作:'放回眼前的工作',学业:'联系最近的学习经历',自我:'若把目光转回自己',资源:'从实际能动用的资源来看'};
function hints(a,domain){
 const [positions,contexts,fg]=W.readIndex[a.c.id],direction=+W.rev(a.v);
 const pos=roleRules.find(([rule])=>rule.test(a.label+' '+a.note))?.[1]||'present_situation';
 const p=positions[pos]?.[direction]||'',q=contexts[domains[domain]]?.[direction]||'',g=fg[1+direction]||'';
 return [...new Set(p+q+g)].filter(t=>checks[t]&&new RegExp(checks[t][0]).test(W.meaning(a.v)+' '+a.t))
   .map(t=>({t,score:3*p.includes(t)+2*q.includes(t)+g.includes(t)}));
}
function lens(f){
 if(!f.domain||f.n>16||f.r.mode==='a'||f.type==='duo')return '';
 const blocked=new Set(['m00','m10-','c02-','c05-','c08-','w04-','m19-','m17-']);
 const candidates=f.cards.filter(a=>!blocked.has(a.v)).flatMap(a=>hints(a,f.domain).map(x=>({...x,a,priority:x.score+(a===f.head?1:0)}))).filter(x=>x.score>=4);
 const item=candidates.sort((a,b)=>b.priority-a.priority)[0];
 if(!item)return '';
 const a=item.a;
 return focusText[f.domain]+'，'+a.name+'在「'+a.label+'」上还留了一个值得想的问题。'+checks[item.t][1]+'？';
}
// The source card clarifies its target. Each source edge must also share a
// reading supported by the local Waite entries. Do not reverse a directed edge.
const anchors=[
 ['c01 c02 c03 c06 c10 c12 c13 w13 m03 m05 m06 m19','情感上的回应','c04 c05 c08 s03 s10 s13 m13','一方愿意伸手时，另一方能否用自己的方式回应'],
 ['m01 p03 p07 p08 p09 p11 p12 p14 w01 w03','亲手做出的成果','m00 s07 s08 c07','能否先拿出一次实际尝试，让结果说话'],
 ['m02 m09 m18 c07 s04 s07 s11 s09','仍待确认的情况','m11 s14 s01 m19 m20 w14','心里推想的情形和眼前已经确认的事，究竟相差多少'],
 ['m04 m05 m11 m14 s02 s14 c14 w14 p12','责任与分寸','m00 m15 m16 w05 s05 s12','作决定的人是否也承担了决定带来的责任'],
 ['m07 m08 m15 s01 s12 w05 w06 w07 w08 w09','主动争取的力量','s08 s04 m09 m12 c04 w10','主动往前一步会打开局面，还是会让其中一方更难回应'],
 ['m10 m13 m16 m20 m21 w01 w12 s06 c08','生活中正在发生的转折','m04 p04 p10 p12 w04 w09','当原来的安排改变时，哪一部分仍有保留的价值'],
 ['m03 m04 w02 w04 p01 p04 p06 p07 p09 p10 p13 p14','能落到生活里的资源','p05 s05 w10 m16 c05','眼前能真正支配的时间和资源，够不够支持已答应的事情'],
 ['m10 m19 m21 w04 w06 c03 c09 c10 p01 p09 p10','已经得到的满足','m16 s05 s09 s10 c04 c05 p05 w10','取得了期待的结果以后，是否还承受着不容易说出口的代价'],
 ['m13 m16 c05 c08 s03 s05 s09 s10 s13 p05','失去以后留下的影响','c01 c03 c06 c09 m19 p06 w13','哪些事情暂时难以取回，又有哪些支持仍然触手可及'],
 ['w11 c11 c12 p02 p11 s11 w08','传来的信息','m02 m09 m18 c07 s03','一件事从传话到得到确认，哪一步还缺当事人的答复'],
 ['m05 m06 w03 w04 c02 c10 p03 p06 c14','彼此的约定','m00 m15 w05 s05 s07 c08','双方理解的分工和彼此愿意履行的约定是否相符'],
 ['m04 s02 s04 w07 w09 p04 p12 m09','维持现状的理由','w12 s06 w08 m07 m10 m13 m16 m20 c08','想守下来的部分是否真的需要沿用原来的做法'],
 ['m12 m14 s02 p06 p07 c14 m11','付出和收获的分量','w10 p04 p05 m00 s05','换一个位置想想，同一份安排是否仍让人觉得公平'],
 ['c13 c14 w13 w14 p06 p13 m03','能给别人的照应','p05 s08 s09 w10','帮忙的人自己还有没有足够的余力']
].map(([ids,theme,against,test])=>({left:new Set(ids.split(' ')),right:new Set(against.split(' ')),theme,test}));
const clarifiers={
 c01m02:'可以借圣杯王牌来辨清女祭司帷幕后还没有说出的部分。杯里的水溢了出来，再深的感受也要有实际表达，才可能让人听懂。留意对方亲口说了什么，把自己的期待和那句话分开。',
 c01c02:'可以借圣杯王牌来辨清圣杯二所说的吸引。一个杯子满得溢出，说明一个人可以有很深的感受。到了两只杯子相对的时候，能让关系继续下去的，还要看另一只杯子有没有同样举起。',
 m01m00:'可以借魔术师桌上摆开的工具来辨清愚人脚下的风险。手里有哪些本领可以应付下一步，哪些只是相信到时候总会有办法？'
};
function relation(key){
 const tag=W.readLinks[key],a=key.slice(0,3),b=key.slice(3);
 if(!tag)return;
 if(tag==='明'&&clarifiers[key])return {tag,text:clarifiers[key]};
 const clue=anchors.find(({left,right})=>tag==='逆'?
   left.has(a)&&right.has(b)||left.has(b)&&right.has(a):left.has(a)&&left.has(b));
 if(clue)return {tag,...clue};
}
function pairNote(f,a,b){
 if(f.r.deck!=='t'||W.rev(a.v)||W.rev(b.v)||f.usedPairs>=3||f.n>16)return '';
 const proof=relation(a.c.id+b.c.id);
 if(!proof||f.linkKinds.has(proof.tag)||proof.test&&f.used.has(proof.test))return '';
 const {tag,theme,test}=proof;
 const text=proof.text||({
  合:a.name+'和'+b.name+'都让人留意'+theme+'。前一张的「'+a.t+'」，到了后一张，便可以从「'+b.t+'」这件事上再看一遍。',
  逆:a.name+'说的是'+a.t+'，而'+b.name+'把'+b.t+'放到了另一边。两张牌之间有个值得想一想的问题。'+test+'？',
  明:'可以借'+a.name+'来辨清'+b.name+'所说的「'+b.t+'」。把目光放在'+theme+'上，先想想'+test+'？'
 })[tag];
 if(text){f.linkKinds.add(tag);if(test)f.used.add(test);f.usedPairs++}
 return text||'';
}
W.support={lens,pairNote,hints,relation};
})();
