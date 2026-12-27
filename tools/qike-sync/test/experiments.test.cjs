// No DOM, network, external libraries or access to exam answers.
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../../../study/qike/experiment-models.js');
const {experiments,simulate,question,initial,valid,reduce,status}=globalThis.QikeExperimentModels;
const byUnit=id=>experiments.find(d=>d.id===id);
const set=(id,...params)=>simulate(id,params);
test('七个实验各用一课，每种条件均能复现，独立题不取自试卷',()=>{
 assert.deepEqual(experiments.map(d=>d.id),[13,26,34,54,62,74,85]);
 assert.equal(new Set(experiments.map(x=>x.slug)).size,7);
 for(const d of experiments){
  const cases=d.knobs.reduce((acc,k)=>acc.flatMap(arr=>k.values.map(v=>arr.concat(v))),[[]]);
  for(const params of cases){
   const result=simulate(d.id,params);
   assert.ok(result.headline.length&&result.trace.length>=2&&result.summary.length);
   assert.doesNotMatch(JSON.stringify(result),/NaN|undefined|Infinity/);
   assert.equal(valid(d.id,{...initial(d.id),params}),true);
  }
  const questions=new Set();
  for(let n=-1;n<5;n++){
   const q=question(d.id,n);
   assert.equal(q.options.length,3);
   assert.equal(new Set(q.options.map(x=>x.text)).size,3);
   assert.equal(q.options.filter(x=>x.right).length,1);
   assert.ok(q.options.every(o=>o.feedback.length>=8));
   questions.add(q.stem);
   assert.deepEqual(q,question(d.id,n));
  }
  assert.equal(questions.size,6);
 }
});
test('瞬时速度和区间平均速度分开表示，差商不取零作分母',()=>{
 for(const h of [-1,-0.5,-0.1,-0.01,0,0.01,0.1,0.5,1]){
  const r=set(13,h);
  assert.equal(r.slope,4+h);
  assert.equal(r.quotient,h===0?null:4+h);
  if(h)assert.ok(Math.abs((r.s-4)/h-r.slope)<1e-8);
  else assert.match(r.summary,/极限/);
 }
});
test('时态、语态和一致由事件决定，动词与新主语一致',()=>{
 assert.equal(set(26,1,'present','active').sentence,'Ms Li checks the report every Friday.');
 assert.equal(set(26,2,'present','active').sentence,'Ms Li checks the reports every Friday.');
 assert.equal(set(26,1,'past','passive').sentence,'The report was checked by Ms Li yesterday.');
 assert.equal(set(26,2,'present','passive').sentence,'The reports are checked by Ms Li every Friday.');
 assert.equal(set(26,2,'past','passive').sentence,'The reports were checked by Ms Li yesterday.');
});
test('未压缩像素的位深、像素量和二进制单位',()=>{
 const r=set(34,640,480,24);
 assert.deepEqual([r.colors,r.bits,r.bytes,r.kib],[16777216,7372800,921600,900]);
 assert.equal(set(34,320,240,1).bytes,9600);
 assert.equal(set(34,320,240,4).colors,16);
});
test('改指向不改值，解引用只改被指向的变量',()=>{
 const trace=[0,1,2,3].map(step=>set(54,'y',2,step));
 assert.deepEqual(trace.map(r=>[r.x,r.y,r.target]),[[3,7,null],[3,7,'x'],[3,7,'y'],[3,9,'y']]);
 assert.equal(set(54,'x',-2,3).x,1);
});
test('内连接、左连接、空行和重复匹配',()=>{
 for(const n of [0,1,2,3]){
  const left=set(62,'left',n),inner=set(62,'inner',n);
  assert.equal(left.countStar,Math.max(1,n)+2);
  assert.equal(left.countId,n+1);
  assert.equal(inner.countStar,n+1);
  assert.equal(inner.countStar,inner.countId);
  assert.equal(left.rows.filter(r=>r[1]===null).length,n?1:2);
 }
});
test('文档专用网段中的边界，保留网络地址和广播地址',()=>{
 for(const p of [25,26,27,28,29,30])for(const host of byUnit(74).knobs[1].values){
  const v=set(74,p,host),size=2**(32-p);
  assert.equal(v.low,host&(256-size));assert.equal(v.high,v.low+size-1);
  assert.equal(v.usable,size-2);
  assert.equal(v.kind,host===v.low?'网络地址':host===v.high?'广播地址':'可用主机');
 }
 assert.deepEqual([set(74,27,72).low,set(74,27,72).high],[64,95]);
});
test('弹性布局恰好放下和差一像素时，列数相差一',()=>{
 assert.equal(set(85,460,140,20).columns,3);
 assert.equal(set(85,459,140,20).columns,2);
 for(const w of byUnit(85).knobs[0].values)for(const card of [100,120,140,160]){
  const v=set(85,w,card,20);
  assert.ok(v.columns*card+(v.columns-1)*20<=w);
  assert.ok(v.columns===6||(v.columns+1)*card+v.columns*20>w);
  assert.equal(v.lines,Math.ceil(6/v.columns));
 }
});
test('必须单独交预测和迁移题，第一次判断被保留，错题换条件重练',()=>{
 for(const d of experiments){
  const id=d.id, start=initial(id), answer=question(id,0).options.findIndex(o=>o.right);
  assert.equal(valid(id,start),true);
  assert.equal(status(start),'new');
  const next=(s,type,value)=>reduce(id,s,{type,value});
  assert.deepEqual(next(start,'answer',answer),start);
  let s=next(start,'predict',-2);
  assert.equal(status(s),'open');
  s=next(s,'pin');assert.deepEqual(s.pin,s.params);
  const x=s.params.map((p,i)=>d.knobs[i].values.find(v=>v!==p));
  s=next(s,'adjust',x);assert.deepEqual(s.params,x);assert.deepEqual(s.pin,start.params);
  s=next(s,'test');assert.equal(s.step,2);
  s=next(s,'answer',(answer+1)%3);assert.equal(status(s),'retry');
  assert.equal(s.attempts,1);assert.equal(s.hits,0);
  assert.deepEqual(next(s,'answer',answer),s);
  s=next(s,'again');assert.equal(s.step,1);assert.equal(s.attempts,1);
  assert.equal(status(s),'retry');
  s=next(s,'test');s=next(s,'answer',question(id,1).options.findIndex(o=>o.right));
  assert.equal(status(s),'done');assert.equal(s.hits,1);assert.equal(s.attempts,2);
  assert.ok(valid(id,JSON.parse(JSON.stringify(s))));
  assert.notDeepEqual(s,start);assert.equal(start.step,0);
 }
});
test('拒绝越界、未定义内容、无效进度和错误迁移答案',()=>{
 for(const d of experiments){
  const s=initial(d.id);
  for(const patch of [{v:2},{params:[]},{step:2},{prediction:3},{params:[null]},{attempts:-1},{hits:5},{pin:['a']},{foo:1},{at:1.5},{answer:0},{last:'pass'}]){
   assert.equal(valid(d.id,{...s,...patch}),false,JSON.stringify(patch));
  }
 }
 assert.equal(valid(999,{}),false);
 assert.equal(valid(13,null),false);
 assert.throws(()=>set(74,31,72));
 assert.throws(()=>set(34,640,480,32));
});
