'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../../../study');
const ns='qike.paper.selfcheck.v1/',prefix='paper/selfcheck/',cursor='qike.paper.cursor.v1';
const base='2026-12-29',next='2026-12-30';
const copy=o=>JSON.parse(JSON.stringify(o));
const result=(missed=[],retry=!!missed.length)=>({date:base,next:retry?next:null,missed});
const resume=(id='word/1',at=17)=>({id,at,mode:'learn',step:1});
function device(old=false){
 const data=new Map();let fail='';
 const store={get length(){return data.size},key:i=>[...data.keys()][i]??null,getItem:k=>data.get(k)??null,
  setItem(k,s){if(k===fail)throw Error('quota');data.set(k,s)},removeItem:k=>data.delete(k)};
 const noop=()=>{},el=()=>({addEventListener:noop,setAttribute:noop,append:noop,appendChild:noop,querySelector:el});
 const doc={...el(),body:el(),createElement:el,getElementById:el,querySelectorAll:()=>[]};
 const c=vm.createContext({document:doc,localStorage:store,addEventListener:noop});c.window=c;
 for(const name of [...(old?[]:['originals/paper-sync-merge']),...['course','library','materials','exam-bank','review-steps','mock-bank',
   'mock-phase','solo-bank','recall-steps','written-bank','seven-bank','exam-core','sync-merge','sync-records'].map(s=>'qike/'+s)]){
  vm.runInContext(fs.readFileSync(path.join(root,name+'.js'),'utf8'),c,{filename:name});
 }
 const r=c.QikeRecords.connect(store,c.ExamCore,c.studyShelf);
 return {r,data,c,put:(k,v)=>data.set(k,JSON.stringify(v)),fail:k=>fail=k};
}
test('全部 107 项在原浏览器键和云端白名单间双向读写，保留课堂、考试和非同步字段',()=>{
 const a=device(),b=device();
 const keys=a.c.QikePaperMerge.keys();assert.equal(keys.length,107);
 keys.forEach((id,i)=>a.put(ns+id,result(i%2?[0]:[])));
 a.put(cursor,resume());a.put(ns+'excel/027',{draft:'PRIVATE'});a.put('other','PRIVATE');
 a.put('qike128.revision4.paper/selfcheck/word/1',result([1]));
 a.put('qike128.revision4.drafts/37/first','课堂记录');
 const snap=copy(a.r.capture());
 assert.equal(Object.keys(snap.values).length,109);
 assert.equal(JSON.stringify(snap).includes('PRIVATE'),false);
 assert.deepEqual(snap.values['paper/last'],resume());
 assert.deepEqual(snap.values[prefix+'word/1'],JSON.parse(a.data.get(ns+'word/1')));
 assert.equal(Object.entries(snap.values).every(([k,v])=>a.c.studyShelf.validRecord(k,v)),true);
 b.r.apply(b.r.capture(),snap);
 assert.deepEqual(copy(b.r.capture()),snap);
 for(const id of keys)assert.equal(b.data.get(ns+id),a.data.get(ns+id));
 assert.equal(b.data.get(cursor),a.data.get(cursor));
 assert.equal(b.data.has('qike128.revision4.paper/selfcheck/word/1'),false);
 assert.equal(a.data.has(ns+'excel/027'),true);
});
test('旧云端缺少整组操作题时保留本机，旧版校验拒绝读写新版字段',()=>{
 const a=device(),old=device(true);a.put(ns+'ppt/2.2',result([1]));
 const s=copy(a.r.capture()),v=copy(old.r.capture());
 assert.ok(s.values[prefix+'ppt/2.2']);
 for(const base of [null,v])for(const [l,r] of [[s,v],[v,s]]){
  const m=a.r.merge(base,l,r);assert.equal(m.conflicts.length,0);
  assert.deepEqual(copy(m.snapshot.values),s.values);
 }
 assert.throws(()=>old.r.validate(s),{code:'FORMAT'});
});
test('只承认题库允许的元数据，坏记录不可被上传或覆盖',()=>{
 const a=device(),ok=copy(a.r.capture()),key=prefix+'excel/25';
 for(const [k,v] of [[key,{...result(),draft:'不要传'}],[key,{...result(),file:'不要传'}],[key,result([3])],
  ['paper/last',{...resume(),answer:'不要传'}],['paper/last',{...resume(),mode:'check'}],['paper/last',resume('ops/030')],
  ['paper/last',{...resume(),step:4}],['paper/last',{...resume(),at:1.5}],['paper/selfcheck/constructor',result()],
  ['paper/selfcheck/word/0',result()],['paper/hidden',{}],['paper/selfcheck/schema',1]]){
  assert.equal(a.c.studyShelf.validRecord(k,v),false,k);
  assert.throws(()=>a.r.validate({...ok,values:{[k]:v}}),{code:'FORMAT'});
 }
 const bad=ns+'word/1';a.data.set(bad,'{');
 assert.throws(()=>a.r.capture(),{code:'PAPER_INVALID'});assert.equal(a.data.get(bad),'{');
 a.put(bad,{...result([1]),answer:'私人内容'});
 assert.throws(()=>a.r.capture(),{code:'PAPER_INVALID'});assert.equal(JSON.parse(a.data.get(bad)).answer,'私人内容');
});
test('学习位置与答题分开，同时间两端换位也收敛，重练通过后不复活旧错',()=>{
 const a=device();a.put(ns+'word/1',result([1]));const b=copy(a.r.capture());
 const l=copy(b),r=copy(b);l.values['paper/last']=resume('word/1');r.values['paper/last']=resume('excel/25');
 r.values[prefix+'word/1']=result();
 const m=a.r.merge(b,l,r),n=a.r.merge(b,r,l);
 assert.deepEqual(copy(m.snapshot.values),copy(n.snapshot.values));assert.equal(m.conflicts.length,0);
 assert.deepEqual(copy(m.snapshot.values[prefix+'word/1']),result());
 r.values['paper/last'].at=20;assert.equal(a.r.merge(b,l,r).snapshot.values['paper/last'].id,'excel/25');
});
test('同题纯增加合并，冲突和课堂草稿并存、按用户选择重算，不能用错误命名空间跳过',()=>{
 const a=device(),b=copy(a.r.capture()),l=copy(b),r=copy(b);
 const one=prefix+'excel/25',two=prefix+'ops/23b',draft='drafts/37/first';
 l.values[one]=result([0]);r.values[one]=result([2]);
 l.values[two]=result();r.values[two]=result([1]);
 l.values[draft]='本机';r.values[draft]='对端';
 const m=a.r.merge(b,l,r);
 assert.equal(m.conflicts.length,2);
 const paper=m.conflicts.find(c=>c.kind==='paper'),other=m.conflicts.find(c=>c.kind==='values');
 assert.equal(paper.field,two);assert.equal(paper.reason,'PASS_PENDING');assert.equal(other.field,draft);
 const done=a.r.merge(b,l,r,{[paper.key]:'remote',[other.key]:'local'});
 assert.equal(done.conflicts.length,0);assert.deepEqual(copy(done.snapshot.values),{[one]:result([0,2]),[two]:result([1]),[draft]:'本机'});
 assert.equal(a.r.merge(b,l,r,{[other.key]:'local'}).conflicts[0].kind,'paper');
 assert.equal(a.r.merge(b,l,r,{[paper.key]:'local'}).conflicts[0].kind,'values');
});
test('第 1 到 107 题逐个模拟空间不足，保留本机原始内容和后来写入的答案',()=>{
 const d=device();d.put(ns+'word/1',result([2]));d.put('other','local');
 const before=copy(d.r.capture()),after=copy(before),initial=[...d.data];
 const keys=d.c.QikePaperMerge.keys();
 for(const k of keys)after.values[prefix+k]=result([0]);
 for(const k of keys){
  d.fail(ns+k);assert.throws(()=>d.r.apply(before,after),{code:'QUOTA'});assert.deepEqual([...d.data],initial);
 }
 d.fail('');d.put(ns+'excel/25',result([1]));assert.throws(()=>d.r.apply(before,after),{code:'CHANGED'});
 assert.deepEqual(JSON.parse(d.data.get(ns+'excel/25')),result([1]));
});
