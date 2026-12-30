'use strict';
// Independent fixtures use the original catalog and literal expected order, never a second call to the selector.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dir=path.join(__dirname,'../study/originals');
const env=vm.createContext({});
env.window=env;
for(const file of ['catalog','train-data','paper-plan','paper-round']){
 vm.runInContext(fs.readFileSync(path.join(dir,file+'.js'),'utf8'),env,{filename:file});
}
const P=env.PaperRound,T=env.PaperTraining;
const today='2026-12-30',yesterday='2026-12-29',later='2026-12-31',time=1798620000000;
const ids=['word/1','excel/25','ppt/2.2'];
const saved=(next,missed,date='2026-12-28')=>({date,next,missed});
const edit=(r,action,now=time)=>P.change(r,action,now);
const plain=val=>JSON.parse(JSON.stringify(val));
const open=(minutes=10)=>P.start(ids,{scope:'mix',minutes,now:time});
const select=(scope,records={},n=9,offset=0,day=today)=>Array.from(P.choose(scope,n,day,offset,records));
const exam=Object.fromEntries(T.list.map(q=>[T.key(q),q]));
const practical=t=>!t.method&&!t.objective&&!['模板默写','简答'].includes(t.type);
const at=(minute,ms=0)=>time+minute*60000+ms;
test('整组手写保留原始 107 项。原题、模板和自查选项各自对应',()=>{
 assert.equal(Object.keys(exam).length,107);
 assert.equal(new Set(P.pool.map(t=>t.id)).size,107);
 for(const t of P.pool){
  const q=exam[t.id];assert(q);
  assert.equal(t.app,({ops:'excel',method:'ppt'})[q.kind]||q.kind);
  assert.equal(t.group,practical(q)?'paper':q.method||q.type==='模板默写'?'template':'other');
  const n=q.objective?1:q.steps.length;
  assert.equal(P.steps(t.id).length,n);
  for(const i of P.steps(t.id))assert(q.steps[i]);
 }
 assert.deepEqual([...P.steps('excel/17')],[2]);
 assert.deepEqual([...P.steps('excel/20')],[0]);
 assert.deepEqual([...P.steps('word/1')],[0,1,2,3]);
});
test('只依照到期日期安排今日题。逾期优先，同日错题先于主动重练',()=>{
 const data={
  'word/3':saved(later,[1]),'ppt/1.1':saved(yesterday,[]),'ops/23a':saved(today,[0]),
  'word/1':saved(today,[]),'word/2':saved(today,[2,1]),'ppt/2.2':saved(null,[]),
  'method/1':saved('2026-02-30',[0]),'fake/1':saved(yesterday,[0])
 };
 assert.deepEqual(select('today',data),['ppt/1.1','word/2','ops/23a','word/1']);
 assert.deepEqual(select('wrong',data),['word/2','ops/23a','word/3']);
 assert.deepEqual(select('today'),[]);assert.deepEqual(select('wrong'),[]);
 const before=JSON.stringify(data);
 select('mix',data);assert.equal(JSON.stringify(data),before);
});
test('使用独立排序真值表穷举 4 道跨软件题的 1296 种状态，不能误取未来、无记录或已通过项',()=>{
 const names=['word/1','excel/25','ppt/2.2','method/1'];
 const variants=[null,saved(null,[]),saved(yesterday,[0]),saved(today,[]),saved(today,[0]),saved(later,[0])];
 for(let n=0;n<1296;n++){
  let a=n;const records={};
  for(const k of names){const v=variants[a%6];if(v)records[k]=v;a=Math.floor(a/6)}
  const order=(group,day)=>names.filter(k=>records[k]?.next===day&&!!records[k].missed.length===group);
  const expected=[...order(true,yesterday),...order(true,today),...order(false,today)];
  assert.deepEqual(select('today',records),expected);
  assert.deepEqual(select('today',records,3),expected.slice(0,3));
  assert.deepEqual(select('wrong',records),[...order(true,yesterday),...order(true,today),...order(true,later)]);
 }
});
test('非闰年、闰日、跨月跨年及换题，组内不重复，不混入其他软件',()=>{
 assert.equal(T.day(new Date(2028,1,28),1),'2028-02-29');
 assert.equal(T.day(new Date(2026,1,28),1),'2026-03-01');
 assert.equal(T.day(new Date(2026,11,31),1),'2027-01-01');
 for(const scope of ['mix','word','excel','ppt','templates']){
  const matches=Object.entries(exam).filter(([id,t])=>scope==='templates'?t.method||t.type==='模板默写':practical(t)&&(scope==='mix'||t.kind===scope));
  for(const n of [3,6,9]){
   const all=new Set();
   for(let offset=0;offset<48;offset++){
    const out=select(scope,{},n,offset);assert.equal(out.length,Math.min(n,matches.length));
    assert.equal(new Set(out).size,out.length);
    for(const id of out){assert(matches.some(([k])=>k===id));all.add(id)}
    if(scope==='mix')for(const k of ['word','excel','ppt'])assert.equal(out.filter(id=>id.startsWith(k+'/')).length,n/3);
   }
   assert.equal(all.size,matches.length,scope+' must reach all items');
  }
 }
});
test('组卷和中断恢复只允许规范的题号、状态及时间，不接受藏入的草稿和越界项',()=>{
 const s=open();assert(P.valid(plain(s)));assert.deepEqual(plain(P.restore(JSON.stringify(s))),plain(s));
 for(const bad of [null,'{}','not json','[]','"x"',JSON.stringify({...s,draft:'private'}),JSON.stringify({...s,ids:['word/1','word/1','word/2']}),JSON.stringify({...s,at:9}),JSON.stringify({...s,minutes:-1}),JSON.stringify({...s,phase:'result'}),JSON.stringify({...s,phase:'review'}),JSON.stringify({...s,flags:[true,1,false]})]){
  assert.equal(P.restore(bad),null);
 }
 for(const k of [[],['word/999'],['ops/23a','ops/23a'],Array(10).fill('word/3')])assert.throws(()=>P.start(k,{scope:'mix',minutes:10,now:time}));
 assert.throws(()=>P.start(ids,{scope:'mix',minutes:15,now:time}));
 assert.throws(()=>select('wrong',{},100));
});
test('倒计时依据截止时间，刷新、页面后台和计时器暂停不会延长。到时只封卷，不显示答案或产生练习记录',()=>{
 let s=open();
 assert.equal(P.seconds(s,time),600);assert.equal(P.seconds(s,at(10,-1)),1);
 assert.equal(P.seconds(s,at(10)),0);assert.equal(P.seconds(s,at(12)),0);
 assert.equal(P.seconds(s,time-5000),600);
 s=edit(s,{type:'write',value:true});s=edit(s,{type:'flag'});s=edit(s,{type:'go',at:2});
 s=P.restore(JSON.stringify(s));
 assert.equal(edit(s,{type:'tick'},at(10,-1)).phase,'write');
 const expired=edit(s,{type:'write',value:true},at(13));
 assert.equal(expired.phase,'sealed');assert.equal(expired.ended,at(10));
 assert.deepEqual(plain(expired.written),[true,false,false]);assert.deepEqual(plain(expired.flags),[true,false,false]);
 assert(expired.results.every(x=>x===null));assert.equal(expired.at,2);
 assert.equal(edit(open(0),{type:'tick'},at(120)).phase,'write');
 assert.equal(P.seconds(open(0),at(23)),null);
});
test('不能在作答中写入核对结果。未做题不能自动通过，已写、错题、跳过分别统计',()=>{
 let s=open(20),snapshot=plain(s);
 assert.throws(()=>edit(s,{type:'mark',result:{kind:'pass',missed:[]}}));
 assert.throws(()=>edit(s,{type:'go',at:-1}));assert.throws(()=>edit(s,{type:'go',at:3}));
 s=edit(s,{type:'write',value:true});s=edit(s,{type:'go',at:1});
 s=edit(s,{type:'write',value:true});s=edit(s,{type:'seal'},at(4));
 assert.equal(s.phase,'sealed');assert.deepEqual(snapshot.written,[false,false,false]);
 s=edit(s,{type:'review'},at(5));assert.equal(s.at,0);assert.equal(s.phase,'review');
 s=edit(s,{type:'mark',result:{kind:'pass',missed:[]}});assert.equal(s.at,1);
 for(const result of [{kind:'pass',missed:[0]},{kind:'miss',missed:[]},{kind:'miss',missed:[4]},{kind:'miss',missed:[0,0]},{kind:'retry',missed:[],draft:'x'}]){
  assert.throws(()=>edit(s,{type:'mark',result}));
 }
 s=edit(s,{type:'mark',result:{kind:'miss',missed:[1,2]}});assert.equal(s.at,2);
 assert.throws(()=>edit(s,{type:'mark',result:{kind:'pass',missed:[]}}));
 s=edit(s,{type:'mark',result:{kind:'skip',missed:[]}});
 assert.equal(s.phase,'result');assert(P.valid(s));
 assert.deepEqual(plain(P.stats(s)),{pass:1,miss:1,retry:0,skip:1,pending:0});
 assert.equal(P.seconds(s,at(80)),960);
 assert.equal(P.restore(JSON.stringify({...s,results:[null,...s.results.slice(1)]})),null);
});
test('未作答需要手动确认纸上已经完成，延迟重练不能抹去旧漏项，跳过不改记录',()=>{
 let s=P.start(['excel/17'],{scope:'wrong',minutes:0,now:time});
 s=edit(edit(s,{type:'seal'}),{type:'review'});
 assert.throws(()=>edit(s,{type:'mark',result:{kind:'miss',missed:[0]}}));
 const old=saved(yesterday,[2]);
 assert.deepEqual(plain(P.record({kind:'retry',missed:[]},old,new Date(2026,11,31))),{date:later,next:'2027-01-01',missed:[2]});
 assert.equal(P.record({kind:'skip',missed:[]},old,new Date()),null);
 s=edit(s,{type:'confirmWritten'});
 assert.throws(()=>edit(s,{type:'mark',result:{kind:'miss',missed:[0]}}));
 assert.equal(edit(s,{type:'mark',result:{kind:'miss',missed:[2]}}).phase,'result');
 assert.equal(edit(s,{type:'mark',result:{kind:'pass',missed:[]}}).phase,'result');
});
test('换一组真的换题，清单到头能回绕，换题不会混入未来任务或写对的题',()=>{
 const names=['word/1','word/2','word/3','excel/1','ppt/1.1','ops/1','method/1'];
 const a=Object.fromEntries(names.map(k=>[k,saved(today,[0])]));
 a['excel/25']=saved(later,[0]);a['ppt/1.2']=saved(null,[]);
 for(const scope of ['today','wrong']){
  const eligible=scope==='today'?names:names.concat('excel/25');
  const seen=new Set(),first=select(scope,a,3);
  assert.notDeepEqual(select(scope,a,3,1),first);
  for(let i=0;i<30;i++){
   const out=select(scope,a,3,i);
   assert.equal(new Set(out).size,3);
   out.forEach(x=>seen.add(x));
  }
  assert.deepEqual([...seen].sort(),eligible.slice().sort());
 }
 const priority=Object.fromEntries(P.pool.filter(q=>q.group==='paper'&&q.app==='word').slice(0,4).map((q,i)=>[q.id,saved(i<3?today:later,[0])]));
 assert.deepEqual(select('word',priority,3).sort(),['word/1','word/2','word/3']);
 const all=new Set();
 for(let i=0;i<20;i++)select('word',priority,3,i).forEach(x=>all.add(x));
 assert.equal(all.size,7,'主动换组时不能总被同一批逾期题锁住');
});
test('组题器对缺科、空题库、同主题的补位和原始顺序保持稳定',()=>{
 const pick=(pool,n,scope='mix',offset=0)=>Array.from(env.PaperRoundPick.select(pool,Object.freeze(Object.create(null)),{scope,limit:n,today,offset}));
 const pool=Object.freeze(['目录','目录','目录','页码','分节','合并'].map((topic,i)=>Object.freeze({group:'paper',app:'word',id:'t/'+i,topic})));
 assert.deepEqual(pick([],3),[]);
 assert.equal(new Set(pick(pool,9)).size,6);
 assert.equal(new Set(pick(pool,3,'word').map(id=>pool.find(t=>t.id===id).topic)).size,3);
 assert.deepEqual(pick(pool,3),pick(pool,3));
 assert.deepEqual(pick(pool,6,'templates'),[]);
 assert.deepEqual(pick(pool,6,'today'),[]);
});
