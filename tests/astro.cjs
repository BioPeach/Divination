'use strict';
const assert=require('node:assert/strict');
global.Astronomy=require('../web/vendorAstro.js');
const A=require('../web/astro.js');

// Independent fixtures from Swiss Ephemeris 2.10.03 via pysweph 2.10.3.6.
// UTC, proleptic Gregorian. For each date: calc_ut(jd,i,FLG_MOSEPH) for
// Sun..Pluto (i=0..9), houses(jd,latitude,longitude,b'P') for cusps 1..12.
// Rounded to 0.00001 degree. The test suite itself is offline.
const fixtures=[
 ['2000-01-01','12:00',39.9042,116.4074,
  [280.36892,223.32378,271.88928,241.5658,327.96331,25.25303,40.39564,314.80922,303.19298,251.45471],
  [137.82287,159.76241,186.67155,219.25856,254.93532,288.58902,317.82287,339.76241,6.67155,39.25856,74.93532,108.58902]],
 ['2025-01-01','00:00',51.4779,0,
  [280.81361,293.91332,259.86998,327.7121,121.91786,73.21556,344.52411,53.63584,357.29772,301.06473],
  [187.68877,212.46788,243.40543,280.01927,315.55888,344.75462,7.68877,32.46788,63.40543,100.01927,135.55888,164.75462]],
 ['1987-08-17','06:30',-33.8688,151.2093,
  [143.83584,64.38558,140.70828,142.18778,146.46569,29.71952,254.53729,262.81701,275.48191,217.40493],
  [313.10661,336.2241,3.79269,36.13568,70.67022,103.54954,133.10661,156.2241,183.79269,216.13568,250.67022,283.54954]],
 ['2024-11-03','05:30',40.7128,-74.006,
  [221.28825,240.08974,240.59064,259.78144,119.67414,80.31097,342.82629,55.81216,357.45991,299.7599],
  [149.55569,172.55425,200.70458,233.84419,268.86722,301.31044,329.55569,352.55425,20.70458,53.84419,88.86722,121.31044]],
 ['1900-01-01','12:00',0,0,
  [280.66329,279.61641,259.63935,306.99616,284.25303,241.23358,267.77496,250.16683,85.20517,75.24275],
  [11.61778,43.13591,72.17187,99.81675,128.2579,159.08665,191.61778,223.13591,252.17187,279.81675,308.2579,339.08665]],
 ['2100-12-31','12:00',61.1,-145.2,
  [279.85432,286.69579,297.58946,265.18961,253.65125,226.92255,216.91786,21.73132,169.50524,33.382],
  [207.20071,232.52082,267.78905,312.34733,346.90514,10.58241,27.20071,52.52082,87.78905,132.34733,166.90514,190.58241]]
];
let maxLon=0,maxCusp=0;
for(const [date,time,lat,lon,positions,cusps] of fixtures){
 const d=A.calculate({date,time,lat,lon,offset:'+00:00',city:'custom',system:'placidus',transit:false});
 d.natal.forEach((p,i)=>{
  const diff=Math.abs(A.delta(p.lon-positions[i]));
  maxLon=Math.max(maxLon,diff);
  assert(diff<.025,date+' planet '+i+' difference '+diff);
  assert(p.house>0&&p.house<13);
 });
 d.cusps.forEach((x,i)=>{
  const diff=Math.abs(A.delta(x-cusps[i]));
  maxCusp=Math.max(maxCusp,diff);
  assert(diff<.001,date+' cusp '+(i+1)+' difference '+diff);
  assert.equal(A.house(x,d.cusps),i+1);
  assert.equal(A.house(x-.0001,d.cusps),i||12);
 });
}
const base={city:'北京',date:'2000-01-01',time:'20:00',system:'placidus',transit:false};
const trans={...base,transit:true,targetDate:'2025-01-01',targetTime:'08:00',targetOffset:'+08:00'};
const ny={...base,city:'纽约',date:'2024-11-03',time:'01:30'};
assert.equal(A.calculate(base).ms,Date.UTC(2000,0,1,12));
assert.equal(A.normalize({...base,date:'1990-07-01'}).offset,'+09:00');
assert.equal(A.normalize({...base,city:'东京'}).offset,'+09:00');
assert.equal(A.normalize({...base,city:'悉尼'}).offset,'+11:00');
assert.equal(A.normalize({...base,city:'香港',date:'1963-06-08'}).offset,'+09:00');
assert.equal(A.normalize({...base,city:'香港',date:'1997-07-01'}).offset,'+08:00');
assert.equal(A.normalize({...base,city:'伦敦',date:'2025-07-01'}).offset,'+01:00');
assert.equal(A.normalize({...base,city:'伦敦',date:'2025-12-01'}).offset,'+00:00');
assert.throws(()=>A.normalize(ny),/两次/);
assert.throws(()=>A.normalize({...ny,date:'2024-03-10',time:'02:30'}),/跳过/);
assert.equal(A.calculate({...ny,offset:'-04:00'}).ms,Date.UTC(2024,10,3,5,30));
assert.equal(A.calculate({...ny,offset:'-05:00'}).ms,Date.UTC(2024,10,3,6,30));
assert.equal(A.offsetValue('+05:45'),20700);
assert.equal(A.offsetValue('-03:30'),-12600);
assert.equal(A.offsetValue('+00:02:01'),121);
assert.equal(A.normalize(base).offsetAuto,true);
assert.equal(A.normalize({...base,offset:'+08:00'}).offsetAuto,false);
assert.deepEqual(A.normalize(A.normalize(trans)),A.normalize(trans));
for(const [city] of A.cities)assert.match(A.normalize({...base,city}).offset,/^[+-]\d\d:\d\d$/);
const d=A.calculate(trans);
assert.equal(d.natal.length,10);
assert.equal(d.current.length,10);
assert.equal(d.aspects.length,16);
assert.equal(d.transits.length,15);
assert(d.current[4].speed<0&&d.current[0].speed>0);
d.current.forEach((point,i)=>{
 assert(Math.abs(A.delta(point.lon-fixtures[1][4][i]))<.04);
 assert.equal(point.house,A.house(point.lon,d.cusps));
});
for(const system of ['whole','equal']){
 const q=A.calculate({...base,system});
 assert.equal(q.cusps[0],system==='whole'?120:q.asc);
 assert(q.cusps.every((x,i)=>Math.abs(A.delta(x-q.cusps[0]-30*i))<.00001));
 const polar=A.calculate({...base,system,city:'custom',offset:'+03:00',lat:73,lon:27});
 assert(polar.natal.every(p=>p.house>=1&&p.house<=12));
}
assert.throws(()=>A.calculate({...base,city:'custom',offset:'+03:00',lat:73,lon:27}),/整宫制/);
// Same independent source, houses(jd, latitude, 27, b'E') at six-hour intervals.
// Check the eastward branch of the horizon / ecliptic intersection at high latitude.
const highLatitudes=[
 [73,196.46883,226.86703,313.27823,156.97990],
 [-77,148.71982,340.72740,13.93446,214.25640],
 [89,181.46450,2.05160,358.42074,178.05920],
 [-80,158.45051,344.17934,11.51936,205.02669],
 [61,202.51476,258.45318,88.98713,148.25272]
];
for(const [lat,...asc] of highLatitudes){
 const mc=[124.62444,219.61179,305.10437,40.11402];
 for(const [i,time] of ['00:00','06:00','12:00','18:00'].entries()){
  const high=A.calculate({...base,city:'custom',offset:'+00:00',time,lat,lon:27,system:'equal'});
  assert(Math.abs(A.delta(high.asc-asc[i]))<.001);
  assert(Math.abs(A.delta(high.mc-mc[i]))<.001);
 }
}
const pair=(a,b)=>A.links([{id:0,lon:a},{id:1,lon:b}]);
assert.equal(pair(358,2)[0].orb,4);
assert.equal(pair(0,65).length,0);
assert.equal(pair(0,64)[0].name,'六合');
assert.equal(pair(0,96)[0].name,'刑相');
assert.equal(pair(0,121)[0].name,'拱相');
assert.equal(pair(0,181)[0].name,'对冲');
const phase=(lon,speed)=>A.links([{id:0,lon,speed}],[{id:1,lon:0}])[0]?.phase;
assert.equal(phase(89,1),'靠近中');
assert.equal(phase(89,-1),'正在分离');
assert.equal(phase(90,1),'接近精确');
assert.equal(phase(86.9,1),undefined);
const dense=A.labelAngles([355,357,359,0,1,2,3,5,7,8].map((lon,id)=>({id,lon})),11);
assert.equal(dense.length,10);
for(let i=1;i<10;i++)assert(Math.abs(A.delta(dense[i].display-dense[i-1].display)-11)<1e-7);
for(const bad of [{date:'2001-02-29'},{date:'1899-12-31'},{time:'24:00'},{offset:'+14:01'},{offset:'+01:70'},{system:'constructor'},{system:'__proto__'},{city:'custom',lat:45,lon:0},{city:'custom',lat:90,lon:0,offset:'0'},{city:'custom',lat:0,lon:181,offset:'0'},{city:'custom',lat:null,lon:0,offset:'0'},{city:'<svg>'},{transit:1},{targetDate:'2101-01-01'}])assert.throws(()=>A.result({...trans,...bad}));
const attack='"><img src=x onerror=alert(1)>';
assert(!A.form({date:attack,city:attack,offset:attack,system:attack,targetDate:attack}).includes('<img'));
for(const v of [base,trans]){
 const result=A.result({...v,question:'事业'+attack});
 assert(result.visual.includes('<svg')&&result.visual.includes('十二宫'));
 assert.doesNotMatch(JSON.stringify(result),/NaN|undefined|Infinity|<img|onerror|2000-01-01|116\.4074/);
 assert(result.facts.length>=4&&result.paragraphs.join('').length>700);
 assert(result.paragraphs.at(-1).includes('第10宫'));
 assert.equal(result.visual.includes('行运对本命的相位'),v.transit);
 assert.deepEqual(A.result(v),A.result(JSON.parse(JSON.stringify(A.normalize(v)))));
}
console.log('Astrology OK: 60 longitudes, 72 Placidus cusps, max deviation (degrees)',{maxLon,maxCusp});
