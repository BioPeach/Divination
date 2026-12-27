'use strict';
const assert=require('node:assert/strict');
global.Astronomy=require('../web/vendorAstro.js');
const T=require('../web/astro.js');
const AE=require('../web/astroExtra.js');
const day=86400000;
const diff=(a,b)=>Math.abs(T.delta(a-b));
const same=(a,b,e=1e-8)=>assert(diff(a,b)<e,a+' and '+b);
const base={city:'北京',date:'2000-01-01',time:'20:00',offset:'+08:00',transit:false,system:'placidus'};
const v={...base,transit:true,targetDate:'2025-01-01',targetTime:'08:00',targetOffset:'+08:00'};
const b={...base,city:'伦敦',date:'1993-09-08',time:'10:00',offset:'+01:00'};
const a0=T.calculate(base),b0=T.calculate(b);
const check=(mode,first=v,second=b)=>{
  const old=JSON.stringify([first,second]);
  const r=AE.compute(mode,first,second,T), d=r.data;
  assert.equal(old,JSON.stringify([first,second]),'inputs mutated');
  assert.equal(d.natal.length,10);
  assert.equal(d.current.length,d.v.transit?10:0);
  assert.equal(d.cusps.length,12);
  assert.equal(T.house(d.asc,d.cusps),1);
  assert.equal(T.house((d.asc+180.00001)%360,d.cusps),7);
  if(d.v.system==='placidus'){same(d.cusps[9],d.mc);same(d.cusps[0],d.asc)}
  let widths=0;
  d.cusps.forEach((x,i)=>{
    assert(x>=0 && x<360);
    same(x+180,d.cusps[(i+6)%12]);
    widths+=(d.cusps[(i+1)%12]-x+360)%360;
  });
  assert(Math.abs(widths-360)<1e-7,'house order');
  for(const p of d.natal.concat(d.current)){
    assert(p.lon>=0 && p.lon<360 && Number.isFinite(p.speed));
    assert.equal(p.sign,Math.floor(p.lon/30));
    assert.equal(p.house,T.house(p.lon,d.cusps));
  }
  for(const list of [d.aspects,d.transits]){
    list.forEach((a,i)=>{
      assert.equal(typeof a.phase,'string');
      assert(a.a.id>=0 && a.a.id<10);
      assert(a.b.id>=0 && a.b.id<12);
      assert.equal(a.orb,Math.abs(diff(a.a.lon,a.b.lon)-a.angle));
      assert(i===0||a.orb>=list[i-1].orb);
    });
  }
  assert(r.facts.length>=3 && r.paragraphs.join('').length>=280 && r.footer);
  assert(!/undefined|NaN|Infinity/.test(JSON.stringify(r)));
  const html=T.wheel(d)+T.tables(d);
  assert(html.includes('<svg') && html.includes('<table'));
  assert(!/undefined|NaN|Infinity/.test(html));
  return d;
};
const syn=check('synastry',base,b);
assert(syn.v.transit && syn.transits.length);
syn.current.forEach((p,i)=>{
  same(p.lon,b0.natal[i].lon);
  assert.equal(p.house,T.house(p.lon,a0.cusps));
  assert.equal(syn.reciprocal[i].house,T.house(a0.natal[i].lon,b0.cusps));
});
assert(syn.transits.every(a=>!a.phase && a.orb<=3+1e-8));
const opposite=check('synastry',b,base);
assert.deepEqual(syn.reciprocal,opposite.current);
for(const system of ['placidus','whole','equal']){
  // Includes opposite hemispheres, a cusp infinitesimally below MC, near
  // 0° longitudes and combinations that require the alternate ASC midpoint.
  for(const k of [0,1,2,3,5,7,9,11,14,18,23]){
    const x={...base,system,time:String(k).padStart(2,'0')+':31'};
    const y={...b,system,city:'custom',lat:-61,lon:27,time:String((5*k+7)%24).padStart(2,'0')+':03',date:(1981+k)+'-05-06'};
    const d=check('composite',x,y), swapped=check('composite',y,x);
    const ax=T.calculate(x),by=T.calculate(y);
    d.cusps.forEach((c,i)=>same(c,swapped.cusps[i]));
    d.natal.forEach((p,i)=>{
      same(p.lon,swapped.natal[i].lon);
      const l=ax.natal[i].lon,r=by.natal[i].lon;
      assert(Math.abs(diff(l,p.lon)-diff(l,r)/2)<1e-8);
      assert(Math.abs(diff(r,p.lon)-diff(l,r)/2)<1e-8);
    });
    if(system==='whole') assert.equal(d.cusps[0],30*Math.floor(d.asc/30));
    if(system==='placidus'){
      assert.equal(d.cusps[9],d.mc);
      assert.equal(d.cusps[0],d.asc);
    }
  }
}
const sameChart=check('composite',base,base);
sameChart.natal.forEach((p,i)=>same(p.lon,a0.natal[i].lon));
sameChart.cusps.forEach((l,i)=>same(l,a0.cusps[i]));
const progress=check('progressed'),arc=check('arc');
const days=(Date.UTC(2025,0,1)-a0.ms)/day/365.2422;
assert.equal(progress.progressionMs,a0.ms+Math.round(days*day));
assert.equal(arc.progressionMs,progress.progressionMs);
assert(arc.arc>25.4 && arc.arc<25.5);
assert(arc.transits.concat(progress.transits).every(t=>t.orb<=1+1e-8));
for(let i=0;i<10;i++){
  same(progress.current[i].lon,T.longitude(i,progress.progressionMs));
  same(arc.current[i].lon-a0.natal[i].lon,arc.arc);
}
same(progress.current[0].lon,arc.current[0].lon);
assert(diff(progress.current[1].lon,arc.current[1].lon)>1);
same(arc.directedAsc-a0.asc,arc.arc);same(arc.directedMc-a0.mc,arc.arc);
const birth={...base,transit:true,targetDate:base.date,targetTime:base.time,targetOffset:base.offset};
assert.equal(check('arc',birth).arc,0);
const future=check('arc',{...v,date:'1900-01-01',targetDate:'2100-01-01'});
assert(future.arc>190 && future.arc<205,'arc over 180 degrees must move forward');
for(const [mode,id,max] of [['solar',0,367],['lunar',1,29]]){
  const d=check(mode);
  const t0=Date.UTC(2025,0,1);
  assert(d.ms>t0 && d.ms<t0+max*day);
  same(d.natal[id].lon,a0.natal[id].lon,1e-6);
  assert(T.delta(T.longitude(id,d.ms-1000)-a0.natal[id].lon)<0);
  assert(T.delta(T.longitude(id,d.ms+1000)-a0.natal[id].lon)>0);
  const moved=check(mode,{...v,returnLat:-33.9,returnLon:151.2});
  assert.equal(moved.ms,d.ms);
  assert(diff(moved.asc,d.asc)>1);
  assert.equal(check(mode,birth).ms,a0.ms);
  const nearZero=check(mode,{...v,date:'2000-03-20',time:'15:35'});
  same(nearZero.natal[id].lon,T.longitude(id,Date.UTC(2000,2,20,7,35)),1e-6);
  assert.throws(()=>AE.compute(mode,{...v,returnLat:95,returnLon:0},null,T));
  assert.throws(()=>AE.compute(mode,{...v,returnLat:10},null,T));
}
for(const m of ['progressed','arc','solar','lunar']){
  assert.throws(()=>AE.compute(m,{...v,targetDate:'1999-01-01'},null,T));
  assert.throws(()=>AE.compute(m,{...v,targetTime:'25:00'},null,T));
}
assert.throws(()=>AE.compute('synastry',base,{},T));
assert.throws(()=>AE.compute('nonsense',base,null,T));
console.log('OK · six chart methods, three house systems, reciprocal overlays, midpoint and return invariants');
