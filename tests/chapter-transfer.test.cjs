'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = n => fs.readFileSync(path.resolve(__dirname,'../study/qike',n+'.js'),'utf8');
const ctx = {};ctx.window=ctx;
for(const file of ['course','library','math-notes'])vm.runInNewContext(read(file),ctx,{timeout:3000});
const {COURSE,LIBRARY,ORIGINAL_MATH}=ctx;
const transfer=()=>{if(!ctx.QikeTransfer)vm.runInNewContext(read('transfer'),ctx,{timeout:2500});return ctx.QikeTransfer};
const content=s=>typeof s==='string'&&s.trim().length>1;
test('68 lessons provide a separate closed-book problem, reasoning and a way to check mistakes',()=>{
 assert.equal(COURSE.units.length,68);const prompts=new Set();
 for(const u of COURSE.units){
  const t=u.transfer;
  assert.equal(u.keyExample?.length,3,u.title);assert.ok(u.keyExample.every(content));
  assert.ok(t&&[t.prompt,t.first,t.answer,t.trap].every(content),u.title);
  assert.ok(t.steps.length>=2&&t.steps.every(content),u.title);
  assert.notEqual(t.prompt,u.mix);assert.notEqual(t.prompt,u.worked);
  assert.ok(!prompts.has(t.prompt));prompts.add(t.prompt);
 }
 assert.equal(prompts.size,68);
 for(const {transfer:t} of COURSE.units){
  const lines=t.prompt.split('\n');let prev=-1;
  for(const [start,end]of t.codeLines||[]){
   assert.ok(start>prev&&start<=end&&end<lines.length&&lines[start].trim()&&lines[end].trim());prev=end;
  }
 }
});
test('in-class examples do not simply repeat the self-test or give away the integral',()=>{
 const issues=[],ids=new Set();let n=0;
 for(const [k,it]of Object.entries(LIBRARY.items)){
  for(const q of it.quizzes||it.questions||[]){
   n++;if(q.id)ids.add(q.id);
   if(it.example?.q&&it.example.q.trim()===q.stem?.trim()||/核心判断自测|请复述其核心语法/.test(q.stem))issues.push(k);
   if(q.type==='self_check'&&it.subject==='web_design')assert.ok(q.answer&&q.explanation&&q.hint,k);
   if(q.options){const opts=q.options.map(x=>x.id);assert.equal(new Set(opts).size,opts.length,k);for(const correct of q.answers||[q.answer])assert.ok(opts.includes(correct),k)}
  }
 }
 assert.equal(n,404);assert.deepEqual(issues,[]);
 const all=Object.values(LIBRARY.items),links=Object.values(LIBRARY.units).flat();
 assert.equal(all.length,414);
 assert.deepEqual([...new Set(links)].sort(),Object.keys(LIBRARY.items).sort());
 for(const it of all)assert.ok(LIBRARY.units[it.unit].includes(it.id),it.id);
 assert(!LIBRARY.units[60].includes('task:sort'));
 assert.equal(LIBRARY.items['web.html.quiz'].quizzes.length,6);
 for(const it of all.filter(x=>x.id.startsWith('act:sql-')&&/^act:sql-\d+$/.test(x.id)))assert.match(it.goal,/SQLite/);
 const q=LIBRARY.items['math.p47'].quizzes[0];
 assert.doesNotMatch(q.stem+(q.formulaStem||''),/16\s*\/\s*15|>16</);
 assert.match(q.answer,/16\s*\/\s*15/);
 assert.doesNotMatch(ORIGINAL_MATH['math.p47'].find(t=>t[0]==='47-1')[1],/>16<\/span>|16\/15/);
});
test('no empty submission or unearned independent credit, including after reopening',()=>{
 const T=transfer(),now=1800000000000;
 const edit=(x,event,value='')=>T.advance(x,event,value,now);
 const empty=T.start();
 assert.ok(T.valid(empty));assert.throws(()=>edit(empty,'reveal'));
 assert.throws(()=>edit(empty,'pass'));
 const draft=edit(empty,'text','我的步骤');assert.equal(empty.text,'');
 const helped=edit(draft,'hint');assert.ok(helped.helped&&helped.pending);
 const seen=edit(JSON.parse(JSON.stringify(helped)),'reveal');assert.equal(seen.stage,'check');
 assert.throws(()=>edit(seen,'pass'));assert.throws(()=>edit(seen,'text','照抄'));
 const retry=edit(seen,'retry');assert.ok(retry.pending);
 const again=edit(retry,'restart');assert.ok(again.pending&&!again.helped&&!again.text);
 assert.equal(again.previous,'我的步骤');
 const fresh=edit(again,'text','换一种思路独立完成');const passed=edit(edit(fresh,'reveal'),'pass');
 assert.ok(T.valid(passed));assert.equal(passed.stage,'pass');assert.ok(!passed.pending);
 assert.ok(!T.valid({...passed,helped:true}));assert.ok(!T.valid({...passed,text:''}));
 assert.ok(!T.valid({...passed,at:Infinity}));assert.ok(!T.valid({...again,unknown:'123'}));
 assert.throws(()=>edit(empty,'text','a'.repeat(6001)));
 const paper=edit(edit(empty,'paper',true),'reveal');assert.equal(edit(paper,'pass').stage,'pass');
 assert.throws(()=>edit(edit(empty,'paper',false),'reveal'));
 assert.throws(()=>edit(paper,'restart'));assert.throws(()=>edit(draft,'restart'));
 assert.ok(edit(edit(paper,'retry'),'restart').pending);
});
test('new self-test preserves the old answer separately and carries a retry forward',()=>{
 const T=transfer(),v={state:'retry',outcome:'retry',draft:'旧题草稿',tried:17};
 const current=T.revise(v,'20261230');
 assert.deepEqual(current.previousAnswer.draft,v.draft);assert.equal(current.draft,'');
 assert.equal(current.state,'draft');assert.equal(current.outcome,'retry');
 assert.equal(v.draft,'旧题草稿');assert.equal(T.revise(current,'20261230'),current);
 assert.equal(T.revise(v),v);
 const seen=T.revise({...v,state:'self',outcome:'self'},'20261230');
 assert.notEqual(seen.state,'self');assert.equal(seen.outcome,undefined);
});
