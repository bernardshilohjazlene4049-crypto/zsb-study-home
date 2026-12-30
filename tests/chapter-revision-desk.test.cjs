'use strict';
// node --test tests/chapter-revision-desk.test.cjs tests/neon-exam.test.cjs
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');

function room(){
 const records=[],cache=new Map();
 const w={
  localStorage:{getItem:k=>cache.get(k)??null,setItem:(k,v)=>cache.set(k,v),removeItem:k=>cache.delete(k)},
  studyShelf:{reviewRecords:()=>records,needsRetry:v=>v.state==='retry'||v.state==='draft'&&v.outcome==='retry'},
  document:{querySelectorAll:()=>[]},addEventListener(){},console
 };
 w.window=w;
 vm.createContext(w);
 for(const f of ['course','library','review-steps','recall-steps','mock-phase',
  'exam-bank','mock-bank','solo-bank','written-bank','seven-bank','exam-core','../originals/paper-sync-merge','review-desk']){
  const src=fs.readFileSync(path.join(__dirname,'..','study','qike',f+'.js'),'utf8');
  vm.runInContext(src,w,{filename:f+'.js'});
 }
 const C=w.ExamCore,D=w.QikeReviewDesk;
 return {C,D,w,records,collect:(time)=>D.collect(w,time)};
}
const {C}=room();
test('全题库每种参考输入与可接受的阅读简答均不触发格式警告',()=>{
 let total=0;
 for(const q of Object.values(C.bank)){
  if(q.kind!=='input')continue;
  for(const a of [...q.ans,...C.variantsFor(q)]){
   assert.equal(C.inspectAnswer(q,a,{performed:{[q.id]:true}}),null,q.id+' '+a);
   assert(C.objective(q,a),q.id+' '+a);
   total++;
  }
 }
 assert(total>250);
});
test('只核对格式，不使用正确性提示，兼容分数全角斜杠及符号',()=>{
 const q=C.bank.m14b;
 for(const a of ['1//2','/3','1.2/3','2/','1 3/4'])assert.equal(C.inspectAnswer(q,a).code,'fraction_format',a);
 for(const a of ['(+2) / (-5)','-(2/5)','２／５','- 2∕5','1/7'])assert.equal(C.inspectAnswer(q,a),null,a);
 assert.equal(C.inspectAnswer(q,'3/(-0)').code,'zero_den');
 assert.equal(C.inspectAnswer(q,'-(-6/9)').code,'reduce_fraction');
 const b=C.bank.fxp30c;
 for(const a of ['1','0011001','001101010'])assert.equal(C.inspectAnswer(b,a).code,'bit_length');
 assert.equal(C.inspectAnswer(b,'1100 001').code,'bits_only');
 for(const a of ['00000000','11010010','11111111'])assert.equal(C.inspectAnswer(b,a),null);
 assert(!C.objective(b,'00000000'));
 assert(C.objective(b,'11010010'));
});
test('A 到 D 四轮共 20 场模拟与纸卷，空题题号、卷面分、分段题量独立校验',()=>{
 const expected={m:[24,120],e:[47,120],b:[40,100],p:[54,300],s:[14,100]};
 let n=0;
 for(const side of 'abcd')for(const [area,[length,max]] of Object.entries(expected)){
  const form=C.forms[area+side];
  assert.equal(form.ids.length,length,form.id);
  for(const mode of ['mock','paperlog']){
   const r={ids:form.ids,mode,[mode==='mock'?'form':'paperId']:form.id,flags:{[form.ids.at(-1)]:true},a:{}};
   const frozen=JSON.stringify(r);
   const check=C.inspectRun(r);
   assert.equal(check.totalPoints,max,form.id);
   assert.equal(check.blankPoints,max,form.id);
   assert.equal(check.parts.reduce((s,t)=>s+t.blank,0),length,form.id);
   assert.equal(check.parts.reduce((s,t)=>s+t.blankPoints,0),max,form.id);
   assert.equal(check.answered,0);
   assert.equal(check.flagged.length,1);
   assert.deepEqual(Array.from(check.blank,x=>x.no),Array.from({length},(_,i)=>i+1));
   assert.equal(check.flagged[0].no,length);
   assert.equal(JSON.stringify(r),frozen);
   n++;
  }
 }
 assert.equal(n,40);
});
test('专项卷及独立上机的题号连续，限时上机按成品每题 20 分',()=>{
 assert.equal(Object.keys(C.papers).length,14);
 for(const p of Object.values(C.papers)){
  const ck=C.inspectRun({ids:p.ids,mode:'exam'});
  assert.equal(ck.blankPoints,p.ids.reduce((s,k)=>s+C.bank[k].pts,0));
  assert.equal(ck.blank.length,p.ids.length);
  assert.equal(ck.firstAttention,0);
 }
 for(const side of ['a','b']){
  const ids=C.stationIds(side);
  assert.equal(C.inspectRun({ids,mode:'station'}).blankPoints,100);
  for(const k of ids)assert.equal(C.inspectRun({ids:[k],mode:'station'}).blankPoints,20);
 }
});
test('D 卷两道最简分数题：新卷遵守题面，旧版封存分和旧版无快照成绩均不重算',()=>{
 const {C}=room(),r=C.beginForm('md');
 assert.equal(C.alert(),'');
 r.a.fxm11d='−3.75';r.a.fxm14d='4.5';
 C.finish(r);
 // 2a3b803 版本对上述两条原稿生成的评分快照。
 const old={...r,marks:{...r.marks,fxm11d:['19vnf9p','pass',3,3,false],fxm14d:['1db9asx','pass',3,3,false]}};
 for(const [key,correct] of [['fxm11d','-15/4'],['fxm14d','9/2']]){
  assert.equal(C.mark(r,key).points,0);
  assert(C.objective(C.bank[key],correct));
  assert.equal(C.mark(old,key).points,3);
  assert(C.archived(old,key));
  assert.equal(C.mark({...old,marks:undefined},key).points,3);
  assert.equal(C.inspectAnswer(C.bank[key],r.a[key]).code,'fraction_format');
 }
 assert(C.validate({...C.db,history:[old]}));
});
test('诊断卷 8 个方向各进 1 次，存疑答对仍待订正，查看清单不写进度或暴露新卷',()=>{
 const {C,collect,D}=room(),ids=C.diagnostic();
 const r=C.create(ids,'第一次诊断','diagnostic');
 const q=C.bank[ids[0]];r.a[q.id]=q.opts?q.ans:q.ans[0];r.flags[q.id]=true;
 C.finish(r);
 const before=JSON.stringify(C.db),out=collect(),tasks=D.select(out.rows);
 assert.equal(out.invalid,0);
 assert.equal(tasks.length,8);assert.equal(new Set(tasks.map(t=>t.area)).size,8);
 assert.equal(D.select(out.rows,{state:'wrong',kind:'exam'}).length,8);
 assert.equal(D.select(out.rows,{area:'network'}).length,1);
 assert.equal(D.select(out.rows,{kind:'office'}).length,0);
 assert.match(tasks.find(t=>t.group===q.g).note,/答对但存疑/);
 assert.equal(JSON.stringify(C.db),before);
 const newRun=C.create([ids[1]],'进行中');
 assert(newRun);
 assert(collect().rows.every(t=>t.locked));
});
test('旧错题同组出现待核分只列当前待核题，核分后恢复重练',()=>{
 const {C,collect}=room(),k='wlimitsa';
 const bad=C.create([k],'空题');C.finish(bad);
 const run=C.create([k],'先自评');run.a[k]='草稿';C.finish(run);
 let rows=collect().rows;
 assert.equal(rows.length,1);assert.equal(rows[0].state,'grade');
 assert.equal(rows[0].href,'#/exam/report/'+run.id+'/0');
 run.self[k]=[0];C.sealMarks(run,k);
 rows=collect().rows;
 assert.equal(rows.length,1);assert.equal(rows[0].state,'wrong');
 assert.equal(rows[0].previous,'#/exam/report/'+run.id+'/0');
});
test('课堂草稿只保留尚未通过的重做，自评已过与从未提交都不是错题',()=>{
 const {records,collect}=room();
 const k='practice/exam:loop/0';
 for(const [state,outcome,count] of [['draft',undefined,0],['retry',undefined,1],['draft','retry',1],['pass','pass',0],['self','self',0]]){
  records[0]=[k,{state,outcome,draft:'1'}];
  assert.equal(collect().rows.length,count);
 }
 records.push(['practice/exam:loop/999',{state:'retry'}]);
 assert.equal(collect().rows.length,0);
});
test('操作题当地跨天、漏项、主动约练和坏记录分开，失效数据不改写',()=>{
 const {records,collect,D}=room();
 const paper='paper/selfcheck/',date='2026-12-29',next='2026-12-30';
 records.push([paper+'word/1',{date,next,missed:[2,0]}],[paper+'excel/1',{date,next,missed:[]}],
  [paper+'ppt/1.1',{date,next:null,missed:[]}],[paper+'word/3',null],[paper+'word/2',{date,next,missed:[99]}]);
 const before=JSON.stringify(records);
 const early=collect(new Date(2026,11,29,23,59,59).getTime()),today=collect(new Date(2026,11,30).getTime());
 assert.equal(early.invalid,2);assert.equal(early.rows.length,2);assert.equal(D.select(early.rows).length,0);
 assert.equal(D.select(early.rows,{state:'later'}).length,2);
 assert.equal(D.select(today.rows).length,2);
 assert.equal(D.select(today.rows,{state:'wrong'})[0].previous,'../originals/index.html#train/word/1/learn/1');
 assert.equal(D.select(today.rows,{state:'due'})[0].href,'../originals/index.html#train/excel/1/write');
 assert.equal(JSON.stringify(records),before);
});
test('明确写法约束参与判分，旧版已交卷的得分保持原样',()=>{
 const cases=[
  ['bc','fxb31c','202222/2','bits_only','1kchtsc'],
  ['bc','fxb31c','0101111','leading_zero','1kchtsc'],
  ['bc','fxb36c','= $B7 + F$1','formula_space','1ukysj8'],
  ['bd','fxb36d','= $A4 + B$2','formula_space','1ee29t4'],
  ['md','fxm16d','2/-9','sign_position','1hnywe8'],
  ['md','fxm11d','15/-4','sign_position','19vnf9p']
 ];
 const {C}=room();
 for(const [code,k,a,err,tag] of cases){
  const q=C.bank[k],r=C.beginForm(code);r.a[k]=a;
  assert.equal(C.objective(q,a),false,k+' '+a);
  assert.equal(C.inspectAnswer(q,a).code,err);
  C.finish(r);assert.equal(C.mark(r,k).points,0);
  const old={...r,marks:{...r.marks,[k]:[tag,'pass',3,3,false]}};
  assert.equal(C.mark(old,k).points,3);
  assert.equal(C.mark({...old,marks:undefined},k).points,3);
 }
});
test('课堂离线补存的页面范围、媒体排除及目录入口',async()=>{
 const handlers={},seen=[],scope='https://example.invalid/zsb-study-home/';
 const source=fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8');
 const self={registration:{scope},addEventListener:(t,f)=>{handlers[t]=f}};
 const cache={match:async()=>null,add:async req=>seen.push(req.url)};
 vm.runInNewContext(source,{self,caches:{open:async()=>cache},URL,Request});
 const origin=scope+'study/qike/',index=origin+'index.html';
 const html=fs.readFileSync(path.join(__dirname,'../study/qike/index.html'),'utf8');
 const scripts=[...html.matchAll(/<script [^>]*src="([^"]+)"|<link rel="stylesheet" href="([^"]+)"/g)].map(m=>new URL(m[1]||m[2],index).href);
 const required=[index,...scripts.filter(s=>!s.endsWith('sw-register.js'))];
 assert(required.length>=70&&required.length<96);
 const invalid=[origin+'a.mp4',origin+'video.webm',origin+'media/handbook.pdf',origin+'exam.js?answer=1',origin+'../test.js',origin+'exam.js#test',
  scope+'study/originals/train.js',scope+'study/wrong/index.js','https://foreign.invalid/exam.js'];
 async function send(from){
  seen.length=0;
  let task;
  handlers.message({data:{type:'cache-view',resources:[...required,...invalid,...required]},source:{url:from},waitUntil:t=>{task=t}});
  await task;
 }
 for(const from of [origin,index+'#/mistakes']){
  await send(from);
  assert.deepEqual([...seen].sort(),[...new Set(required)].sort());
 }
 await send(scope+'index.html');
 assert.equal(seen.length,0);
});
test('升级前缓存的片段不影响就绪判断，新缓存不保留课堂路由或配对片段',async()=>{
 const scope='https://example.invalid/zsb-study-home/',index=scope+'study/qike/index.html';
 const handlers={},keys=[],states=[];
 const cache={keys:async()=>[{url:index+'#/home'}],match:async()=>({ok:true}),put:async k=>keys.push(k.url||k)};
 const env={self:{registration:{scope},addEventListener:(k,cb)=>handlers[k]=cb},URL,Request,caches:{open:async()=>cache}};
 vm.createContext(env);
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8'),env);
 for(const required of [[index],[index,scope+'study/qike/missing.js']]){
  let task;
  handlers.message({source:{url:index+'#/mistakes'},ports:[{postMessage:m=>states.push(m.ready)}],
   data:{type:'cache-view',resources:required,required},waitUntil:p=>{task=p}});
  await task;
 }
 assert.deepEqual(states,[true,false]);
 for(const fragment of ['#/home','#pair=synthetic-example','#/exam/run']){
  let task;
  env.saveResponse({waitUntil:p=>{task=p}},cache,new Request(index+fragment),{ok:true,type:'basic',status:200,clone:()=>({})});
  await task;
 }
 assert.deepEqual(keys,[index,index,index]);
});
