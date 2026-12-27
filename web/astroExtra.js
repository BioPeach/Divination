/* Additional chart calculations. Uses the same geocentric tropical
 * longitudes and house math as astro.js. Symbolic readings are original.
 *
 * Astrodienst method references:
 * https://www.astro.com/prod/pr_relation_e.htm
 * https://www.astro.com/astrowiki/en/Composite_Chart
 * https://www.astro.com/faq/fq_fh_ac_part_e.htm
 * https://www.astro.com/astrowiki/en/Secondary_Directions
 * https://www.astro.com/astrowiki/en/Solar_Arc
 * https://www.astro.com/astrowiki/en/Solar_Return
 * https://www.astro.com/astrowiki/en/Lunar_Return
 */
((root) => {
'use strict';
const DAY = 86400000, YEAR = 365.2422;
const names = '太阳 月亮 水星 金星 火星 木星 土星 天王星 海王星 冥王星 上升点 天顶'.split(' ');
const signs = '白羊 金牛 双子 巨蟹 狮子 处女 天秤 天蝎 射手 摩羯 水瓶 双鱼'.split(' ');
const systems = { whole:'整宫制', equal:'等宫制', placidus:'普拉西德制' };
const verbs = ['最愿意投入的方向','身心放松的条件','理解和表达的方式','喜欢什么、珍惜什么','如何主动争取','学习与探索的空间','界限和责任','改变旧习惯的冲动','想象与期待','深层的取舍','初次接触时的姿态','公开承担的角色'];
const styles = [
  '先试一步，再用结果校正方向','给自己稳定的节奏，让成果慢慢积累','先多问几句，从不同消息里找出线索',
  '先确认彼此是否感到安心，再谈更长远的计划','让重要的心意被看见，也给对方一个表达欣赏的机会','把模糊的期待拆成几件能检验的小事',
  '听完不同的意见，再商量怎样做对双方都公平','深入谈一件真正介意的事，逐渐建立信任','走到熟悉的范围之外，用新的经历调整看法',
  '明确责任与期限，把打算变成可持续的安排','保留独立选择的空间，试一试不同的合作方式','先感受情绪和氛围，再把难以言说的部分慢慢说清'
];
const topics = ['自我表达','个人资源与价值感','交流和学习','家庭与安全感','创作、玩乐和恋爱','日常习惯与分工',
  '一对一的关系','共同资源和信任','远行、求学和信念','事业与社会角色','朋友和长期计划','休息与内心感受'];
const observe = [
  '主动说明自己的打算，听听旁人实际听到的意思','看看最近最珍惜的一件物品或一段时间，是怎样被使用的',
  '挑一次容易误解的谈话，试着用不同的说法再讲一遍','给日常生活留出一个让人真正放松的角落',
  '给自己一次不以成绩为目的的创作或约会','把最耗力的一件日常琐事重新安排，看看能否持久',
  '找出一项一直默认的约定，听听双方是否有同样的理解','把共同投入的时间和精力讲清楚，也给彼此留下拒绝的余地',
  '听一听经历与你不同的人怎样理解同一个问题','把希望得到的认可说具体，看看它对应哪一种工作成果',
  '和同伴各自写下最想实现的一件事，再找找交集','独自留一段安静的时间，记下没有被说出口的需要'
];
const mod = x => ((x % 360) + 360) % 360;
const sign = lon => signs[Math.floor(mod(lon)/30)]+'座';
const angle = x => {
  const n = Math.round(Math.abs(x)*60);
  return Math.floor(n/60)+'°'+String(n%60).padStart(2,'0')+'′';
};
const dms = lon => {
  const n = Math.floor(mod(lon)*60+1e-7)%21600;
  return signs[Math.floor(n/1800)]+'座'+angle((n%1800)/60);
};
const pos = p => names[p.id]+'在'+sign(p.lon)+'第'+p.house+'宫';
const topic = p => topics[p.house-1];
const style = p => styles[p.sign];
const anchor = d => [...d.natal,{id:10,lon:d.asc},{id:11,lon:d.mc}];
const guard = (ok,msg) => { if(!ok) throw Error(msg); };
const utc = ms => new Date(ms).toISOString().slice(0,19).replace('T',' ');
const tag = (t,x,y) => x+names[t.a.id]+'与'+y+names[t.b.id]+'形成'+t.name+'，偏差 '+angle(t.orb);
const primary = a => a.find(t=>t.a.id<5 && (t.b.id<5 || t.b.id>=10)) ||
  a.find(t=>t.a.id<5 || t.b.id<5) || a[0];
const aspectNote = '盘内合、刑、拱、冲的容许度为 6°，六合为 4°。';
function connect(t,x='',y='') {
  if(!t) return '';
  const pair = x+verbs[t.a.id]+'和'+y+verbs[t.b.id];
  const examples = {
    0:'两者在同一件事上可能同时出现。试着分别说出两项需要，看看哪一项更容易被忽略。',
    60:'这两方面有合作的余地，可以从一次主动的小尝试入手，观察彼此如何配合。',
    90:'两边要求的节奏可能不同。先看上一次感觉匆忙时，哪一边得到了照顾，哪一边被挤到了最后。',
    120:'这两方面容易相互支持。回想一件进行得很顺的事，找出当时起作用的做法，下次还可以再用。',
    180:'试着轮流从两端看同一件事。要是各让出一点空间，哪些要求仍然值得保留？'
  };
  return tag(t,x,y)+'。这组角度把'+pair+'放到一起。'+examples[t.angle];
}
function point(id,lon,speed,cusps,T) {
  lon = mod(lon);
  const h = T.house(lon,cusps);
  guard(h>=1 && h<=12 && Number.isFinite(speed),'无法可靠确定星体位置，请复核时刻和坐标。');
  return {id,lon,speed,sign:Math.floor(lon/30),house:h};
}
function targetTime(v,T) {
  const ms=T.dateValue(v.targetDate,v.targetTime)-1000*T.offsetValue(v.targetOffset);
  guard(Number.isFinite(ms),'请补全目标时刻与时差。');
  return ms;
}
function compare(a,b,T) {
  const current = b.natal.map(p=>point(p.id,p.lon,p.speed,a.cusps,T));
  // Birth charts are two fixed snapshots. Applying/separating labels
  // derived from the instantaneous motion of the outer body do not apply.
  const cross = T.links(current,anchor(a)).map(t=>({...t,phase:''}));
  const data = {...a,v:{...a.v,transit:true},current,transits:cross};
  const reciprocal = a.natal.map(p=>point(p.id,p.lon,p.speed,b.cusps,T));
  data.reciprocal = reciprocal;
  const facts = [
    '内圈甲方 · 太阳'+sign(a.natal[0].lon)+' · 月亮'+sign(a.natal[1].lon)+' · 上升'+sign(a.asc),
    '外圈乙方 · 太阳'+sign(b.natal[0].lon)+' · 月亮'+sign(b.natal[1].lon)+' · 上升'+sign(b.asc),
    '甲方采用'+systems[a.v.system]+'，乙方采用'+systems[b.v.system]+'。外圈星体按甲方宫位标注。',
    '跨盘主要相位 '+cross.length+' 组'+(cross.length?'，最紧密的是'+tag(cross[0],'乙方','甲方'):'')+'。'
  ];
  const [as,am,ac] = a.natal, [bs,bm,bc] = b.natal;
  const paragraphs = [
    `甲方太阳在${sign(as.lon)}，可以从“${style(as)}”理解做决定的方式。乙方太阳在${sign(bs.lon)}，${as.sign===bs.sign?'两个人的起步方式有共同点，至于要走到哪里，还要看彼此实际想投入的事。':'另一种出发点是“'+style(bs)+'”。放在共同决定上，双方各自最想先弄清的可能是不同的事。'}`,
    `月亮更适合拿来谈疲惫时希望得到的照顾。甲方的${pos(am)}，留意${topic(am)}能否让自己安定。乙方的${pos(bm)}，也可以从${topic(bm)}去理解休息和恢复的需要。下次其中一人心情不好时，先问问此刻更需要陪伴、实际帮助，还是一点自己的空间。`,
    `换到对方的宫位去看，乙方的太阳落入甲方第${current[0].house}宫，甲方可能从${topic(current[0])}这一面感受到这段联系。甲方太阳则进入乙方第${reciprocal[0].house}宫，从乙方的角度还会牵动${topic(reciprocal[0])}。${current[0].house===reciprocal[0].house?'这里双方关注的是同一个生活领域，值得谈谈各自对它的期待。':'即使一起经历同一件事，彼此最在意的部分也可能不同。'}`
  ];
  const t=primary(cross);
  if(t) {
    paragraphs.push(connect(t,'乙方的','甲方的'));
    const next=primary(cross.filter(k=>k!==t && k.a.id!==t.a.id && k.b.id!==t.b.id && k.a.id<5));
    if(next) paragraphs.push(connect(next,'乙方的','甲方的'));
  } else paragraphs.push('当前三度范围内没有跨盘主要相位。两个人的接触仍可以沿着彼此的落宫去看，角度的多少无法给关系打分。');
  paragraphs.push(`谈到沟通，甲方水星在${sign(ac.lon)}，倾向于${style(ac)}。${ac.sign===bc.sign?'乙方的水星也在这个星座，可以一起看看熟悉的说法会不会让一些细节被默认。':'乙方水星在'+sign(bc.lon)+'，可能更愿意'+style(bc)+'。'}各自讲一件最近想让对方理解的事，再用自己的话复述对方的意思，往往比猜测更容易发现分歧。`);
  return { data, facts, paragraphs, footer: '比较盘保留两份出生星盘。跨盘取乙方十星对甲方十星、上升和天顶，容许度 3°。反向落宫按乙方宫头另算。'+aspectNote+'出生时间会影响四轴与宫位，关系仍须双方共同确认。' };
}
// A circular, symmetric midpoint. For exact antipodes the two choices
// are equidistant, so the convention picks the lower ecliptic longitude.
function midpoint(a,b) {
  const lo=Math.min(mod(a),mod(b)),hi=Math.max(mod(a),mod(b));
  return mod((lo+hi)/2+(hi-lo>180+1e-10?180:0));
}
function composite(a,b,T) {
  // MC is the reference. Average each cusp's forward distance from MC
  // to choose consistently between the near and opposite midpoints.
  const mc=midpoint(a.mc,b.mc);
  const fromMC=(x,y)=>mod(mc+(mod(x-a.mc)+mod(y-b.mc))/2);
  const asc=fromMC(a.asc,b.asc);
  const sys=a.v.system;
  const begin=sys==='whole'?Math.floor(asc/30)*30:asc;
  // Houses computed by opposing the IC can differ from MC by one ULP.
  // A tiny negative difference would wrap to a full turn; pin both axes.
  const cusps=sys==='placidus'
    ? a.cusps.map((x,i)=>i===9?mc:i===0?asc:i===3?mod(mc+180):i===6?mod(asc+180):fromMC(x,b.cusps[i]))
    : Array.from({length:12},(_,i)=>mod(begin+i*30));
  const widths=cusps.map((x,i)=>mod(cusps[(i+1)%12]-x));
  guard(widths.every(x=>x>1e-7) && Math.abs(widths.reduce((x,y)=>x+y)-360)<1e-6 && T.house(asc,cusps)===1,'组合盘宫头过于接近，请改用等宫制或整宫制。');
  const natal=a.natal.map((p,i)=>point(i,midpoint(p.lon,b.natal[i].lon),0,cusps,T));
  const data={v:{...a.v,transit:false},ms:null,asc,mc,cusps,natal,current:[],transits:[]};
  data.aspects=T.links(anchor(data));
  const [sun,moon,mercury,venus,mars]=natal;
  const ambiguous=a.natal.filter((p,i)=>Math.abs(Math.abs(T.delta(p.lon-b.natal[i].lon))-180)<1e-7);
  const facts = [
    '组合太阳 '+dms(sun.lon)+' · 第 '+sun.house+' 宫　月亮 '+dms(moon.lon)+' · 第 '+moon.house+' 宫',
    '组合上升 '+dms(asc)+' · 天顶 '+dms(mc)+' · '+systems[sys],
    '组合盘主要相位 '+data.aspects.length+' 组。中点为象征位置，不标逆行。'
  ];
  if(ambiguous.length) facts.push(ambiguous.map(p=>names[p.id]).join('、')+'两端精确相对，两个中点等距，约定取黄经较低者。');
  const paragraphs = [
    `两人的太阳分别在${dms(a.natal[0].lon)}和${dms(b.natal[0].lon)}。沿较短的黄道弧取中点，得到组合太阳${dms(sun.lon)}。这张盘把两个人共同形成的相处方式当作一个整体来读，适用于伴侣、朋友，也适用于一起做事的伙伴。`,
    `组合${pos(sun)}。若要找出这段关系最愿意花力气的地方，可以先看${topic(sun)}。${sign(sun.lon)}提供的做法是${style(sun)}。留意两个人自然而然会一起做什么，比替这段关系预设一个目标更有帮助。`,
    `组合${pos(moon)}，共同的安全感可能从${topic(moon)}里建立。${moon.house===sun.house?'太阳也落在这里，彼此热心投入的领域，恰好也是情绪需要被照顾的地方。':'这给太阳所在的第'+sun.house+'宫补上了另一层需要。忙着共同目标时，双方是否还有时间'+style(moon)+'？'}`,
    `组合${pos(mercury)}，遇到分歧时可以尝试${style(mercury)}。组合金星与火星分别落入第${venus.house}宫和第${mars.house}宫。前者可以从${topic(venus)}发现共同喜好，后者提示${topic(mars)}里容易出现主动争取或抢先决定的情形。`
  ];
  const t=primary(data.aspects);
  if(t) paragraphs.push(connect(t));
  paragraphs.push('把这些线索带到下一次相处里，可以一起试着'+observe[moon.house-1]+'。留意这件事让谁感觉轻松，谁却需要付出更多，再决定双方愿意保留怎样的相处方式。');
  return { data,facts,paragraphs,footer: '组合中点法按同名星体的黄经短弧取中点。天顶定向后沿两盘对应轴的同一侧取中点，必要时采用对向中点。'+
    (sys==='placidus'?'同法逐宫取宫头中点。':sys==='whole'?'由组合上升所在星座起整宫。':'由组合上升起等宫。')+
    '采用甲方选择的分宫制，双方出生时刻均会影响结果。组合盘没有实际发生的时刻和地点。'+aspectNote };
}
function progress(mode,a,v,T) {
  const target=targetTime(v,T);
  guard(target>=a.ms,'推运目标时刻不能早于出生时刻。');
  const years=(target-a.ms)/DAY/YEAR;
  const instant=a.ms+Math.round(years*DAY);
  const directed=mode==='arc', name=directed?'太阳弧':'次限';
  const progressed=T.points(instant,a.cusps);
  const arc=mod(progressed[0].lon-a.natal[0].lon);
  const current=directed?a.natal.map(p=>point(p.id,p.lon+arc,progressed[0].speed,a.cusps,T)):progressed;
  const cross=T.links(current,anchor(a)).filter(t=>t.orb<=1+1e-9);
  const data={...a,v:{...v,transit:true},current,transits:cross,progressionMs:instant};
  if(directed) Object.assign(data,{arc,directedAsc:mod(a.asc+arc),directedMc:mod(a.mc+arc)});
  const [sun,moon,mercury]=current;
  const facts=[
    '目标 '+v.targetDate+' '+v.targetTime+' UTC'+v.targetOffset+' · 折算年龄 '+years.toFixed(3)+' 年',
    '次限星历时刻 '+utc(instant)+' UTC · 外圈星体落入本命宫位',
    directed?'真太阳弧 '+angle(arc)+' · 推移上升 '+dms(data.directedAsc)+' · 推移天顶 '+dms(data.directedMc):
      '次限太阳 '+dms(sun.lon)+' · 次限月亮 '+dms(moon.lon),
    name+'十星对本命的紧密相位 '+cross.length+' 组'+(cross.length?'，最紧密的是'+tag(cross[0],name,'本命'):'')+'。'
  ];
  const paragraphs=[];
  if(directed) {
    paragraphs.push(`先按一年对应一日找到次限太阳。它从出生时的${dms(a.natal[0].lon)}走到${dms(sun.lon)}，顺行弧长为 ${angle(arc)}。把同一段弧加到每颗本命星的黄经上，就得到外圈。所有点一起移动，它们彼此的角距保持不变，因此这里读的是外圈与固定本命点之间的新联系。`);
    paragraphs.push(`本命上升顺推至${dms(data.directedAsc)}，天顶顺推至${dms(data.directedMc)}。前者适合观察自己面对陌生环境的第一反应，后者可以用来思考希望怎样承担公共角色。你可以对照最近一次主动站出来的经历，看看当时想呈现的样子和最终接下的责任有多接近。`);
  } else {
    paragraphs.push(`这次取出生后约 ${years.toFixed(3)} 天的实际星位对应所选日期。次限太阳移动得慢，适合从较长一段时间看方向。次限月亮在同一段星历时间里走得更远，更适合看近期情绪与生活重心的变化。外圈每颗星都按自己的运动重新计算。`);
    paragraphs.push(`次限${pos(moon)}。可以先从${topic(moon)}观察最近的感受。${moon.house===a.natal[1].house?'它与本命月亮在同一宫，这个熟悉的领域里，自己的需要有了哪些细微变化？':'对照本命月亮所在的第'+a.natal[1].house+'宫，想想过去习惯从'+topic(a.natal[1])+'获得的安定，在眼下是否还需要别的补充。'}${sign(moon.lon)}带来的提示是${style(moon)}。`);
    paragraphs.push(`次限${pos(mercury)}，不妨从${topic(mercury)}中找一个例子，试着${style(mercury)}。${mercury.speed<0?'次限时刻水星呈视逆行，可以把过去说过的话拿出来重新理解，看看其中还有什么值得补充。':'回想一次你表达得最清楚的谈话，当时哪一个具体细节帮助了对方？'}`);
  }
  paragraphs.push(`${name}${pos(sun)}。把“${style(sun)}”与${topic(sun)}放在一起看，可以问问自己，最近希望在这里做成什么？${sun.sign===a.natal[0].sign?'与出生时相比，太阳仍处于同一星座，可以观察熟悉的做法怎样适应眼下的处境。':'与本命太阳的'+sign(a.natal[0].lon)+'相比，原先擅长的做法和现在想尝试的做法之间，哪一部分值得保留？'}`);
  const t=primary(cross);
  if(t) {
    paragraphs.push(connect(t,name,'本命'));
    const t2=primary(cross.filter(u=>u.a.id!==t.a.id && u.b.id!==t.b.id && u.a.id<5));
    if(t2) paragraphs.push(connect(t2,name,'本命'));
  } else paragraphs.push('这一时刻没有偏差一度以内的跨盘主要相位。保留这个空白，可以直接沿着推运星体的本命落宫观察生活，无需为了得出结论放宽角度。');
  const p=t?.a||(directed?sun:moon);
  paragraphs.push('若要把这份观察落在具体的生活里，可以从第'+p.house+'宫入手，'+observe[p.house-1]+'。相位的靠近或分离只描述几何距离的变化，不对应固定的事件日期。');
  return { data,facts,paragraphs,footer: '顺推次限以 365.2422 天为一年，一年对应出生后一天。'+(directed?
    '真太阳弧取次限太阳黄经的实际增量，等弧顺移，不标外圈逆行。推移四轴不参与跨盘相位。':
    '保留本命宫头与四轴，外圈逆行依次限星历时刻。')+'跨盘为推运十星对本命十星、上升及天顶，容许度 1°。'+aspectNote };
}
// Find the first passage at or after the reference instant. Neither
// luminary reverses its geocentric longitude. These steps are safely
// shorter than a half-turn, so signed consecutive differences unwrap
// the path across zero without treating opposition as a return.
function findReturn(body,goal,start,T) {
  const step=(body===0?48:4)*DAY;
  let left=start, lon=T.longitude(body,left);
  if(Math.abs(T.delta(goal-lon))<1e-10) return left;
  let rest=mod(goal-lon);
  for(let j=0;j<10;j++) {
    let right=left+step;
    const next=T.longitude(body,right), moved=T.delta(next-lon);
    guard(moved>0 && moved<120,'星历在所选日期附近无法稳定计算返照。');
    if(moved>=rest-1e-10) {
      while(right-left>1) {
        const mid=left+Math.floor((right-left)/2);
        if(T.delta(T.longitude(body,mid)-goal)>=0) right=mid;
        else left=mid;
      }
      return right;
    }
    rest-=moved; lon=next; left=right;
  }
  throw Error('未找到下一次返照，请检查目标时刻。');
}
function returned(mode,a,v,input,T) {
  const lunar=mode==='lunar', id=lunar?1:0, name=names[id], interval=lunar?'月度':'年度';
  const start=targetTime(v,T);
  guard(start>=a.ms,'搜索返照的起点不能早于出生时刻。');
  const other=input.returnLat!=null || input.returnLon!=null;
  const place=other?T.normalize({...a.v,city:'custom',lat:input.returnLat,lon:input.returnLon,offset:v.targetOffset,transit:false}):a.v;
  const ms=findReturn(id,a.natal[id].lon,start,T);
  const axis=T.houses(root.Astronomy.MakeTime(new Date(ms)),place.lat,place.lon,v.system);
  const natal=T.points(ms,axis.cusps);
  guard(Math.abs(T.delta(natal[id].lon-a.natal[id].lon))<1e-6,'返照位置未能精确收敛，请核对日期。');
  const data={v:{...v,lat:place.lat,lon:place.lon,city:place.city,transit:false},ms,...axis,natal,current:[],transits:[]};
  data.aspects=T.links(anchor(data));
  const time=utc(ms+1000*T.offsetValue(v.targetOffset));
  const main=natal[id], companion=natal[1-id];
  const facts=[
    '返照时刻 '+time+' UTC'+v.targetOffset+' · '+utc(ms)+' UTC',
    '返照地 '+(other?'自定地点':'出生地')+' · 纬度 '+place.lat+'° · 经度 '+place.lon+'° · '+systems[v.system],
    name+'回到本命 '+dms(main.lon)+' · 返照第 '+main.house+' 宫',
    '返照上升 '+dms(axis.asc)+' · 天顶 '+dms(axis.mc)+' · 盘内主要相位 '+data.aspects.length+' 组'
  ];
  const paragraphs=[
    `从指定的目标时刻出发，找出${name}再次到达出生时黄经的时刻。${lunar?'月亮沿黄道绕行一周约需二十七天，因此月亮返照与日历月份、朔望月的起点可以不同。':'太阳回到同一黄经的时刻与公历生日有时会错开。排盘使用实际回到这一位置的瞬间，保留到秒。'}再根据当时当地的地平与子午线重新分宫，得到这一张${interval}返照盘。`,
    `返照${pos(main)}，这次可以从${topic(main)}观察${lunar?'哪些事真正让自己感到安心，哪些事仍在消耗精力':'自己愿意投入较长时间的方向'}。${main.house===a.natal[id].house?'本命'+name+'也落在这个宫位，熟悉的生活领域可以换一种做法。':'在本命盘里，'+name+'落在第'+a.natal[id].house+'宫。原先与'+topic(a.natal[id])+'有关的经验，可能为这一次提供借鉴。'}`,
    `返照${pos(companion)}，从${topic(companion)}补看另一面。${lunar?'把太阳看作愿意投入的方向，可以对照它和当下情绪的需求。':'月亮提示你留意忙碌之余怎样安放自己的感受。'}试着${style(companion)}，看看这与第${main.house}宫的需要能否彼此照应。`,
    `返照上升在${sign(axis.asc)}，面对新情况时可以试着${styles[Math.floor(axis.asc/30)]}。天顶在${sign(axis.mc)}，公开承担责任时也可以留意如何${styles[Math.floor(axis.mc/30)]}。这两个角度受地点影响，换地点后要重新判断所落的宫位。`
  ];
  const t=data.aspects.find(p=>p.a.id===id||p.b.id===id)||primary(data.aspects);
  if(t) paragraphs.push(connect(t));
  paragraphs.push('把这份'+interval+'观察写成一次小练习，不妨'+observe[main.house-1]+'。到下一次返照前回看，哪些感受得到了实际经历的支持，哪些需要重新理解？');
  return {data,facts,paragraphs,footer:'按回归黄道地心视黄经，从目标时刻起查找首次回归，含起点。盘内位置与分宫按返照时刻重算。时间显示采用所填固定时差，可能与返照日当地夏令时有别。'+aspectNote};
}
function compute(mode,input,partner,T) {
  guard(['synastry','composite','progressed','arc','solar','lunar'].includes(mode),'请选择有效的星盘方式。');
  const pair=mode==='synastry'||mode==='composite';
  const v=T.normalize({...input,transit:!pair});
  const a=T.calculate({...v,transit:false});
  if(pair) {
    const b=T.calculate({...partner,transit:false,...(mode==='composite'?{system:v.system}:{})});
    return mode==='synastry'?compare(a,b,T):composite(a,b,T);
  }
  if(mode==='progressed'||mode==='arc') return progress(mode,a,v,T);
  return returned(mode,a,v,input,T);
}
root.AstroExtra=Object.freeze({compute});
if(typeof module==='object'&&module.exports) module.exports=root.AstroExtra;
})(typeof window==='undefined'?globalThis:window);
