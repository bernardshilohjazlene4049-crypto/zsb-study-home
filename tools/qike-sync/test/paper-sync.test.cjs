'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const originals=path.resolve(__dirname,'../../../study/originals');
const env={window:{}};
for(const name of ['catalog','train-data'])vm.runInNewContext(fs.readFileSync(path.join(originals,name+'.js'),'utf8'),env);
const bank=env.window.PaperTraining;
const expected=Object.fromEntries(bank.list.map(q=>[bank.key(q),q.steps.length]));
const context={};context.globalThis=context;
vm.runInNewContext(fs.readFileSync(path.join(originals,'paper-sync-merge.js'),'utf8'),context);
const api=context.QikePaperMerge;
const plain=v=>v==null?v:JSON.parse(JSON.stringify(v));
const day='2026-12-29',tomorrow='2026-12-30',later='2026-12-31';
const item=(missed=[],date=day,next=missed.length?tomorrow:null)=>({date,next,missed});
const bad=(v,code)=>assert.throws(v,e=>e.code===code);

test('107 个基线题号与逐题漏项上界；另有未知题号一律拒绝',()=>{
 assert.equal(api.keys().length,107);
 assert.deepEqual(Array.from(api.keys()).sort(),Object.keys(expected).sort());
 for(const [key,max] of Object.entries(expected)){
  const ok=api.validate({[key]:item([max-1])});assert.deepEqual(plain(ok[key]),item([max-1]));
  bad(()=>api.validate({[key]:item([max])}),'BAD_RECORD');
 }
 for(const key of ['word/0','word/8','word/01','excel/0','excel/27','ppt/2.5','ppt/1.10','ops/23c','method/36','drafts/word/1','paper/205','__proto__','constructor'])bad(()=>api.validate({[key]:item()}),'UNKNOWN_KEY');
});

test('旧格式规范化：三字段、零基索引、有效日期；不复制草稿和答案',()=>{
 const original={'ops/23b':item([2,0,2]),'excel/25':item([],day,tomorrow)};
 const frozen=JSON.stringify(original),normalized=plain(api.validate(original));
 assert.deepEqual(normalized['ops/23b'].missed,[0,2]);assert.equal(normalized['excel/25'].next,tomorrow);
 assert.equal(JSON.stringify(original),frozen);
 for(const invalid of ['2026-02-30','2025-02-29','2026-13-01','2026-1-01','not-a-date','2026-12-29T00:00:00Z'])bad(()=>api.validate({'word/1':item([],invalid)}),'BAD_RECORD');
 for(const r of [item([0],day,null),item([-1]),item([1.2]),item([null]),item(['0']),item([0],day,'2026-02-30'),{...item(),draft:'secret'},{...item(),answer:'x'},{...item(),file:'x'}, {date:day,next:null},[],new Date(),null])bad(()=>api.validate({'word/1':r}),'BAD_RECORD');
 const extra=item();extra.missed.x='draft';bad(()=>api.validate({'word/1':extra}),'BAD_RECORD');
 const sparse=item([]);sparse.missed=Array(2);bad(()=>api.validate({'word/1':sparse}),'BAD_RECORD');
 for(const side of ['base','local','remote']){const args=[{}, {}, {}];args[{base:0,local:1,remote:2}[side]]={'word/1':item([4])};bad(()=>api.merge(...args),'BAD_RECORD')}
 bad(()=>api.validate({['__proto__']:item()}),'UNKNOWN_KEY');
 bad(()=>api.validate(Object.assign(Object.create({inherited:item()}),{'word/1':item()})),'BAD_MAP');
});

test('首次配对：不同题并集，同日同题独立新增漏项安全并集',()=>{
 const l={'word/1':item([0]),'ops/23b':item([0])};
 const r={'excel/25':item([0]),'ops/23b':item([1])};
 const a=plain(api.merge(null,l,r)),b=plain(api.merge(null,r,l));
 assert.deepEqual(a,b);assert.deepEqual(a.records['ops/23b'].missed,[0,1]);
 assert.deepEqual(Object.keys(a.records).sort(),['excel/25','ops/23b','word/1']);assert.deepEqual(a.conflicts,[]);
 assert.deepEqual(plain(api.merge(null,{},{})),{records:{},conflicts:[]});
});

test('未改的一端不能让旧错复活；并发漏项只在无删除且日期一致时合并',()=>{
 const base={'word/1':item([0])},passed={'word/1':item([],tomorrow,null)};
 for(const [a,b] of [[passed,base],[base,passed]]){
  const out=plain(api.merge(base,a,b));assert.deepEqual(out.records,passed);assert.equal(out.conflicts.length,0);
 }
 const left={'word/1':item([0,1],tomorrow,later)},right={'word/1':item([0,2],tomorrow,later)};
 const joined=plain(api.merge(base,left,right));assert.deepEqual(joined.records['word/1'].missed,[0,1,2]);
 assert.deepEqual(plain(api.merge(base,right,left)),joined);
 const conflicting=plain(api.merge(base,passed,right));
 assert.equal(conflicting.records,null);assert.equal(conflicting.conflicts[0].reason,'PASS_PENDING');
 assert.deepEqual(plain(api.merge(base,passed,right,{'word/1':'local'})).records,passed);
 assert.deepEqual(plain(api.merge(base,passed,right,{'word/1':'remote'})).records,right);
 // 只靠并集会把一端已清掉的旧漏项 0 错误复活，必须冲突。
 const removed={'word/1':item([1],tomorrow,later)};
 assert.equal(plain(api.merge(base,removed,right)).records,null);
});

test('删除语义：只删一端且另一端未改可删除；删改并发必须选择',()=>{
 const base={'ppt/2.2':item([0])},remote={'ppt/2.2':item([0,1],tomorrow,later)};
 assert.deepEqual(plain(api.merge(base,{},base)).records,{});
 assert.deepEqual(plain(api.merge(base,base,{})).records,{});
 assert.deepEqual(plain(api.merge(base,{},{})).records,{});
 const blocked=plain(api.merge(base,{},remote));assert.equal(blocked.records,null);
 assert.equal(blocked.conflicts[0].reason,'DELETE_EDIT');assert.equal(blocked.conflicts[0].local,null);
 assert.deepEqual(plain(api.merge(base,{},remote,{'ppt/2.2':'local'})).records,{});
 assert.deepEqual(plain(api.merge(base,{},remote,{'ppt/2.2':'remote'})).records,remote);
});

test('并发的时间/状态分歧返回双方快照；选择值必须针对当前冲突',()=>{
 const left={'excel/25':item([0],day,tomorrow)},right={'excel/25':item([1],later,'2027-01-01')};
 const r=plain(api.merge(null,left,right));assert.equal(r.records,null);
 assert.deepEqual(r.conflicts[0],{key:'excel/25',reason:'CONCURRENT',base:null,local:left['excel/25'],remote:right['excel/25']});
 assert.deepEqual(plain(api.merge(null,left,right,{'excel/25':'local'})).records,left);
 assert.deepEqual(plain(api.merge(null,right,left,{'excel/25':'remote'})).records,left);
 bad(()=>api.merge(null,left,right,{'excel/25':'union'}),'BAD_CHOICE');
 bad(()=>api.merge(null,left,{}, {'excel/25':'local'}),'STALE_CHOICE');
 bad(()=>api.merge(null,left,right,{'word/1':'remote'}),'STALE_CHOICE');
});

test('有限状态三方穷举：对称、幂等、原输入不变、冲突重试稳定',()=>{
 const states=[null,item(),item([0]),item([1]),item([0,1]),item([],tomorrow,null),item([0],tomorrow,later)];
 const asMap=x=>x===null?{}:{'word/1':x};let count=0;
 for(const b of states)for(const l of states)for(const r of states){
  const B=asMap(b),L=asMap(l),R=asMap(r),snapshot=JSON.stringify([B,L,R]);
  const forward=plain(api.merge(B,L,R)),reverse=plain(api.merge(B,R,L));
  assert.equal(JSON.stringify([B,L,R]),snapshot);
  assert.deepEqual(forward.records,reverse.records);
  assert.deepEqual(forward.conflicts.map(x=>[x.key,x.reason]),reverse.conflicts.map(x=>[x.key,x.reason]));
  assert.deepEqual(plain(api.merge(B,L,R)),forward);
  if(forward.records){
   assert.deepEqual(plain(api.merge(forward.records,forward.records,forward.records)).records,forward.records);
   assert.deepEqual(plain(api.validate(forward.records)),forward.records);
  }
  count++;
 }
 assert.equal(count,343);
});
