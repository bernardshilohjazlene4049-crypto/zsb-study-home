// Exercise the shipped validators, exam core, study shelf and sync adapter together.
// All records are synthetic. The map and inert elements stand in for browser APIs only.
'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const src=path.resolve(__dirname,'../../../study/qike');
const prefix='qike128.revision4.', guide='drafts/35/ws-guide';
const copy=x=>JSON.parse(JSON.stringify(x));
function memory(){
 const data=new Map();
 let hook=()=>{};
 return {data,get length(){return data.size},key:i=>[...data.keys()][i]??null,
  getItem:k=>data.get(k)??null,
  setItem(k,v){hook(k,v);data.set(k,String(v))},
  removeItem(k){hook(k,null);data.delete(k)},
  inject:f=>{hook=f}};
}
function device(store=memory()){
 const noop=()=>{};
 const el=()=>({addEventListener:noop,setAttribute:noop,append:noop,appendChild:noop,querySelector:el});
 const doc={...el(),body:el(),createElement:el,getElementById:el,querySelectorAll:()=>[]};
 const env=vm.createContext({document:doc,localStorage:store,addEventListener:noop});
 env.window=env;
 for(const id of ['course','library','materials','exam-bank','review-steps','mock-bank','mock-phase','solo-bank',
   'recall-steps','written-bank','seven-bank','exam-core','workshop-compare','workshop-points',
   'computer-data','computer-records','computer-paths','computer-guide','workshop-review','sync-merge','sync-records']){
  const f=id+'.js';
  vm.runInContext(fs.readFileSync(path.join(src,f),'utf8'),env,{filename:f});
 }
 const core=env.ExamCore;
 const records=env.QikeRecords.connect(store,core,env.studyShelf);
 const steps=Array.from(env.QikeCBPaths.plans[35].steps,t=>t.id).filter(env.QikeCBGuide.reading);
 const entries=Array.from(env.QikeCBRecords.entries.values());
 const record=e=>[env.QikeCBRecords.key(e),JSON.stringify({v:1,at:512,...env.QikeCBRecords.record(e)})];
 return {core,store,steps,records,entries,record,env};
}
function mark(ids,at){return JSON.stringify({v:1,at,seen:[...ids].sort()})}
function withMark(base,ids,at){
 const next=copy(base);
 next.values[guide]=mark(ids,at);
 return next;
}
const state=(n,keys)=>keys.filter((_,i)=>n&(1<<i));

test('同一课两端标记不同阅读材料时，两条记录都能留到重载后',()=>{
 const {steps:[a,b],records,store}=device();
 assert.ok(a&&b&&a!==b);
 const base=records.capture(),left=withMark(base,[a],2),right=withMark(base,[b],3);
 records.apply(base,left);
 const m=records.merge(base,left,right);
 assert.equal(m.conflicts.length,0,'两条独立已读标记不应要求整课二选一');
 assert.equal(m.snapshot.values[guide],mark([a,b],3));
 records.apply(left,m.snapshot);
 assert.equal(device(store).records.capture().values[guide],mark([a,b],3));
});
test('已读标记按材料逐条合并，取消标记、并发增加和设备互换均可回放',()=>{
 const {steps,records}=device(),ids=steps.slice(0,3);
 assert.equal(ids.length,3);
 const empty=records.capture();
 for(let b=0;b<8;b++)for(let l=0;l<8;l++)for(let r=0;r<8;r++){
  const base=withMark(empty,state(b,ids),3),left=withMark(base,state(l,ids),4),right=withMark(base,state(r,ids),5);
  // Independent bit-set oracle. New marks combine, old marks require both copies to retain them.
  const want=state(((~b)&(l|r))|(b&l&r),ids).sort();
  const m=records.merge(base,left,right);
  assert.equal(m.conflicts.length,0,[b,l,r].join('/'));
  assert.deepEqual(JSON.parse(m.snapshot.values[guide]).seen,want);
  assert.equal(records.merge(base,right,left).snapshot.values[guide],m.snapshot.values[guide]);
  assert.equal(records.merge(m.snapshot,m.snapshot,m.snapshot).snapshot.values[guide],m.snapshot.values[guide]);
 }
});

test('删除整条阅读记录和双端改写答案仍需选择，越课材料及损坏数据不能进入记录',()=>{
 const {steps:[a,b],records,store}=device();
 const base=withMark(records.capture(),[a],1);
 const k='drafts/35/answer';
 base.values[k]='初稿';
 const left=copy(base),right=withMark(base,[a,b],3);
 delete left.values[guide];
 left.values[k]='电脑';right.values[k]='手机';
 const m=records.merge(base,left,right);
 assert.equal(m.conflicts.length,2);
 const reading=m.conflicts.find(c=>c.field===guide),answer=m.conflicts.find(c=>c.field===k);
 assert.equal(reading.missing,'local');
 const done=records.merge(base,left,right,{[reading.key]:'remote',[answer.key]:'local'});
 assert.equal(done.conflicts.length,0);
 assert.equal(done.snapshot.values[k],'电脑');
 assert.equal(done.snapshot.values[guide],right.values[guide]);
 for(const bad of ['{',mark(['act:cells'],2),mark([a,a],2),mark([a],-1),mark([a],8640000000000001)]){
  const before=records.capture(),after=copy(before);
  after.values[guide]=bad;
  assert.throws(()=>records.apply(before,after),{code:'FORMAT'});
  assert.equal(store.length,0);
 }
});
test('同一限时试卷两端分别答题，恰好到时间上限可合并，多一毫秒必须选择原卷',()=>{
 const {core,records,store}=device();
 const ids=Object.keys(core.bank).filter(k=>core.bank[k].kind==='choice'&&core.bank[k].opts.length>=2&&!core.bank[k].seventh).slice(0,2);
 assert.equal(ids.length,2);
 const [a,b]=ids;
 const paper=core.create(ids,'交错练习','exam',1);
 assert.ok(paper);
 const base=records.capture(),left=copy(base),right=copy(base);
 const l=left.exam.current,r=right.exam.current;
 l.a[a]=[core.bank[a].opts[0]]; l.spent={[a]:30000};
 r.a[b]=[core.bank[b].opts[1]]; r.spent={[b]:30000};
 const exact=records.merge(base,left,right);
 assert.equal(exact.conflicts.length,0);
 assert.deepEqual(copy(exact.snapshot.exam.current.a),{...l.a,...r.a});
 assert.equal(exact.snapshot.exam.current.start,paper.start);
 assert.equal(core.remaining(paper,paper.start+59999),1);
 assert.equal(core.remaining(paper,paper.start+60000),0);
 r.spent[b]++;
 const over=records.merge(base,left,right);
 assert.equal(over.conflicts.length,1);
 assert.equal(over.conflicts[0].kind,'current');
 for(const chosen of ['local','remote']){
  const m=records.merge(base,left,right,{current:chosen});
  assert.equal(m.conflicts.length,0);
  assert.deepEqual(copy(m.snapshot.exam.current),chosen==='local'?l:r);
 }
 records.apply(base,exact.snapshot);
 const again=device(store);
 assert.deepEqual(copy(again.records.capture().exam.current),copy(exact.snapshot.exam.current));
 assert.equal(again.core.remaining(again.core.db.current,paper.start+60001),0);
});
test('一端已交卷，另一端有新答案时保留草稿，不开第二份卷',()=>{
 const {core,records}=device();
 const id=Object.keys(core.bank).find(k=>core.bank[k].kind==='choice'&&!core.bank[k].seventh);
 const paper=core.create([id],'交卷与临时草稿','exam',1);
 const base=records.capture(),draft=copy(base);
 draft.exam.current.a[id]=[core.bank[id].opts[0]];
 core.finish(paper,paper.start+60000);
 const submitted=records.capture();
 for(const [l,r]of [[draft,submitted],[submitted,draft]]){
  const m=records.merge(base,l,r);
  assert.equal(m.snapshot.exam.current,null);
  assert.equal(m.snapshot.exam.history.length,1);
  assert.equal(m.snapshot.exam.history[0].expired,true);
  assert.equal(m.archived.length,1);
  assert.deepEqual(copy(m.archived[0]),draft.exam.current);
 }
});
test('178 项实操与视频记录共存，逐个注入写入失败，精确恢复原始值并支持重启重试',()=>{
 const {core,records,store,entries,record,steps}=device();
 assert.equal(entries.length,178);
 const keep='fixture.unrelated';
 store.setItem(keep,'unchanged');
 const origin=records.capture(),next=copy(origin);
 next.values=Object.fromEntries(entries.map(record));
 next.values[guide]=mark(steps,3);next.exam.plan.minutes=45;
 assert.equal(Object.keys(next.values).length,179);
 records.validate(next);
 const calls=[];
 store.inject(k=>calls.push(k));
 records.apply(origin,next);
 assert.equal(calls.length,180);assert.equal(calls.at(-1),core.key);
 store.inject(()=>{}); // Stop counting before the new tab performs its storage probe.
 const reboot=device(store);
 assert.ok(reboot.env.QikeRecords.equal(reboot.records.capture(),next));
 assert.equal(store.getItem(keep),'unchanged');
 // Check every position in the transaction, including the exam commit.
 const d=device();
 const previous=d.records.capture();
 for(let pos=0;pos<calls.length;pos++){
  let i=0;
  d.store.inject(()=>{if(i++===pos)throw Error('fixture quota')});
  assert.throws(()=>d.records.apply(previous,next),{code:'QUOTA'});
  assert.equal(d.store.length,0);
  assert.deepEqual(copy(d.records.capture()),copy(previous));
 }
 d.store.inject(()=>{});
 d.records.apply(previous,next);
 assert.ok(d.env.QikeRecords.equal(device(d.store).records.capture(),next));
});
test('回滚期间若另一个标签更新记录，保留新内容并给出中断信号',()=>{
 const {records,store}=device(),before=records.capture(),after=copy(before);
 const k='drafts/35/start',j='drafts/35/next';
 after.values[k]='1';after.values[j]='second';
 store.inject(key=>{
  if(key===prefix+j){store.data.set(prefix+k,JSON.stringify('另一页答题'));throw Error('quota')}
 });
 assert.throws(()=>records.apply(before,after),{code:'INTERRUPTED'});
 assert.equal(device(store).records.capture().values[k],'另一页答题');
 assert.equal(store.getItem(prefix+j),null);
});
