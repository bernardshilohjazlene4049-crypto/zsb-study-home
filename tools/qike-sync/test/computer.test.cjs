// Public curriculum checks. No browser credentials or real learning records.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../..'),src=path.join(root,'study/qike');
const text=file=>fs.readFileSync(path.resolve(src,file),'utf8');
const parse=f=>JSON.parse(text(f).slice(text(f).indexOf('=')+1).trim().replace(/;$/,''));
globalThis.LIBRARY=parse('library.js');
require(path.join(src,'computer-data.js'));
require(path.join(src,'computer-records.js'));
const R=globalThis.QikeCBRecords,D=globalThis.QikeCBData;
const list=[...R.entries.values()];
test('计基按原目录的 17 个主题分配到 12 课，实操、题目、视频分别编号',()=>{
 const original=JSON.parse(text('../../data/topics.json')).topics.filter(t=>t.subject_id==='computer_basics');
 assert.equal(original.length,17);
 assert.equal(R.units.size,12);
 assert.equal(R.entries.size,178);assert.equal(R.byKey.size,R.entries.size);
 for(const t of original){
  const x=D.topics[t.id];assert.equal(x.name,t.title);
  assert.equal(x.lesson,LIBRARY.items[t.id].unit);assert.ok(D.units[x.lesson].topics.includes(t.id));
  assert.ok(x.doc.length>1);assert.ok(fs.existsSync(path.resolve(root,'jsj',x.original.split('#')[0])));
 }
 for(const [id,u]of R.units){
  assert.ok(id>=33&&id<=44);assert.ok(u.topics.length+u.tasks.length);
  for(const key of u.more)assert.ok(LIBRARY.items[key],key);
  for(const key of u.topics)assert.ok(D.topics[key],key);
  for(const x of u.tasks)assert.ok(R.entries.has('o.'+x+'.0'));
 }
 for(const [mode,n]of Object.entries({video:46,excel:47,steps:35,paper:26,office:24})){
  assert.equal(list.filter(e=>e.mode===mode).length,n,mode);
 }
 for(const x of D.tasks)for(const variant of [0,1]){
  const y=R.entries.get('o.'+x.id+'.'+variant);
  assert.equal(y.variant,variant);assert.ok(D.units[y.unit].tasks.includes(x.id));
 }
});
test('讲义、视频和操作题的对应关系，原题卷与答案卷分别查页码',()=>{
 const srcs=new Set();
 for(const [key,f]of R.videos){
  assert.ok(f.duration>1&&isFinite(f.duration));assert.ok(!srcs.has(f.src));srcs.add(f.src);
  if(key.startsWith('q'))assert.match(f.src,/^https:\/\/bernardshilohjazlene4049-crypto\.github\.io\/zsb-excel-videos\/videos\/q[0-9]+[ab]?\.mp4$/);
  else for(const file of [f.src,f.poster])assert.ok(fs.statSync(path.resolve(src,file)).size>100,file);
 }
 assert.equal(srcs.size,46);
 for(const v of D.ops){
  assert.equal(v.path.length,5);assert.equal(R.entries.get('q'+v.n).op,v.id);
  assert.equal(R.entries.get('q'+v.n).topic,v.topic);
 }
 for(const s of D.scenes)assert.equal(R.entries.get(s.op).topic,s.topic);
 for(const s of D.samples){
  assert.ok(s.page>=1&&s.page<=5&&s.key>=1&&s.key<=5);
  assert.ok(R.entries.get(s.op)?.mode==='excel');assert.ok(s.explanation.trim());
  if(s.options.length)assert.ok(s.options[s.answer]);
 }
 assert.equal(D.samples.filter(s=>s.options.length).length,5);
 assert.deepEqual(D.samples.filter(s=>+s.n===25).map(s=>[s.page,s.key]),[[5,4]]);
 for(const s of D.steps)assert.ok(s.ask&&s.steps.length>=2&&s.steps.every(x=>typeof x==='string'&&x.trim()));
});
test('模拟器在沙盒中按需运行，不读取原站草稿、外部存储或发起远程请求',()=>{
 for(const name of ['computer-excel.js','computer-office.js']){
  const frame=text(name);
  assert.doesNotMatch(frame,/localStorage\.|sessionStorage\.|navigator\.serviceWorker|\bfetch\s*\(|window\.open\(/);
  assert.equal(frame.split('QIKE_REQUEST_HERE').length,2);assert.match(frame,/default-src 'none'/);
 }
 assert.match(text('computer.js'),/sandbox:'allow-scripts'/);
 assert.doesNotMatch(text('index.html'),/<script[^>]+computer-(?:office|excel)\.js/);
});
test('所有计基记录类型都能识别，拒绝越界、错课、额外字段、假分数与损坏的备份',()=>{
 for(const e of list){
  const k=R.key(e),v={v:1,at:1234,...R.record(e)},good=JSON.stringify(v);
  assert.match(k,/^drafts\/\d+\/ws-origin\./);assert.equal(R.valid(k,good),true,k);assert.ok(R.describe(k,good));
  for(const x of [null,'','{','{"v":1}',JSON.stringify({...v,v:2}),JSON.stringify({...v,at:-1}),JSON.stringify({...v,grade:100})])assert.ok(!R.valid(k,x));
  assert.ok(!R.valid(k.replace(/\/\d+\//,'/1/'),good));
  const bad=e.mode==='video'?{pos:Math.ceil(e.clip.duration)+1}:e.mode==='steps'?{step:e.item.steps.length+1}:e.mode==='paper'?{review:'ok',answer:''}:{attempts:0,pass:true};
  assert.ok(!R.valid(k,JSON.stringify({...v,...bad})),k);
  if(e.mode==='paper'&&e.item.options.length)assert.ok(!R.valid(k,JSON.stringify({...v,review:'ok',answer:'伪造答案'})));
 }
});
test('另一页面先更新记录后，不覆盖该版本',()=>{
 const map=new Map(),e=R.entries.get('q5'),notice={};
 globalThis.studyShelf={workshop(k,v){if(v===undefined)return map.get(k);map.set(k,v);return true}};
 const a=R.channel(e,notice),b=R.channel(e,notice);
 assert.ok(a.save({pos:5}));assert.ok(!b.save({pos:4}));assert.match(notice.textContent,/另一页/);
 assert.equal(R.get(e).pos,5);
});

require(path.join(src,'computer-paths.js'));
require(path.join(src,'computer-guide.js'));
const P=globalThis.QikeCBPaths,H=globalThis.QikeCBGuide;
test('12 条路线逐项检查真实课堂归属与变式，讲义和视频不替代动手',()=>{
 assert.equal(Object.keys(P.plans).length,12);
 const planKeys=new Set();
 for(const [unit,u]of R.units){
  const p=P.plans[unit],ids=p.steps.map(s=>s.id);
  assert.ok(p.focus&&ids.length>=3&&ids.length<=5);assert.equal(new Set(ids).size,ids.length);
  for(const s of p.steps){
   assert.ok(s.label&&s.check);
   const key=s.id;planKeys.add(key);
   if(['lab','exam'].includes(key))continue;
   if(H.reading(key)){
    assert.ok(u.more.includes(key)||u.topics.includes(key),unit+' '+key);assert.ok(LIBRARY.items[key]);
   }else{
    const e=R.entries.get(key.replace(/^play:/,''));assert.ok(e,unit+' '+key);
    assert.ok(e.task?u.tasks.includes(e.task):u.topics.includes(e.topic),unit+' '+key);
   }
  }
  const hands=ids.find(i=>!H.reading(i)&&!i.startsWith('play:')&&i!=='exam');assert.ok(hands);
  assert.equal(P.next(unit,[]).id,ids[0]);
  const rows=Object.freeze([{id:hands,state:'partial',at:3},{id:ids[0],state:'retry',at:2},{id:'noise',state:'retry',at:20}]);
  assert.equal(P.next(unit,rows).id,ids[0]);assert.equal(P.next(unit,[...rows,{id:ids[0],at:5,state:'done'}]).id,hands);
  assert.notEqual(P.next(unit,ids.map(id=>({id,state:'seen',at:3}))).id,'exam');
  assert.equal(P.next(unit,ids.map(id=>({id,state:'done',at:5}))).id,'exam');
 }
 assert.ok(P.plans[37].steps.some(s=>s.id==='exam:field'));
 assert.ok(P.plans[44].steps.some(s=>s.id==='exam:show'));
 assert.ok(planKeys.has('s13'));
 for(const id of ['constructor','__proto__',null,'1',1000,{}])assert.equal(P.next(id,[]),null);
});
test('132 个实操或纸笔条目的错后建议、短片与重练链接可以逐项解析',()=>{
 let paired=0,n=0;
 for(const e of list.filter(e=>e.mode!=='video')){
  const fix=P.repair(e.id),related=P.related(e.id);
  n++;assert.ok(fix.why?.length>=7&&fix.retry?.length>=7,e.id);
  if(e.topic)assert.equal(related.topic,e.topic,e.id);
  if(related.topic)assert.ok(D.topics[related.topic],e.id);
  if(related.practice){
   const peer=R.entries.get(related.practice);assert.ok(peer&&peer!==e&&peer.mode!=='video',e.id);paired++;
  }
  if(related.video)assert.equal(R.entries.get(related.video)?.mode,'video',e.id);
  if(e.mode==='paper'||e.mode==='excel'){
   const op=e.mode==='excel'&&e.id.startsWith('v')?e.id:e.item.op;
   assert.equal(R.entries.get(related.video).op,op,e.id);
  }
 }
 assert.equal(n,132);assert.equal(paired,103);
 for(const key of ['__proto__','xyz','o.hours.2','a27','p36','s17','v30']){assert.equal(P.repair(key),null);assert.equal(P.related(key),null)}
 assert.match(P.repair('o.sequence.0').why,/结束后/);
 assert.match(P.repair('o.cards.1').why,/上方是学号/);
 assert.match(P.repair('o.fill.0').why,/B4/);
 assert.match(P.repair('o.fill.1').why,/C3/);
 assert.match(P.repair('o.motion.1').why,/3 秒/);
 assert.match(P.repair('a25').why,/G8/);
});
test('学习路线只接收本课的已读标记，防止跨课自动完成或覆盖冲突',()=>{
 const map=new Map();globalThis.studyShelf={workshop(k,v){if(v===undefined)return map.get(k);map.set(k,v);return true},experiment:()=>null};
 const first=H.context(37),other=H.context(37),key='drafts/37/ws-guide',notice={};
 assert.ok(!first.toggle('o.page.1',notice));assert.ok(!first.toggle('act:levels',notice));
 assert.ok(first.toggle('exam:field',notice));assert.ok(H.valid(key,map.get(key)));assert.ok(H.describe(key,map.get(key)));
 assert.equal(first.state().active.id,'o.outline.0');assert.ok(!other.toggle('exam:field',notice));
 assert.match(notice.textContent,/另一页/);
 for(const seen of [['exam:export'],['exam:field','exam:field'],['o.outline.0'],[3],['__proto__']])
  assert.ok(!H.valid(key,JSON.stringify({v:1,seen,at:1})));
 assert.ok(!H.valid('drafts/44/ws-guide',map.get(key)));
 assert.ok(first.toggle('exam:field',notice));assert.equal(first.state().active.id,'exam:field');
});
