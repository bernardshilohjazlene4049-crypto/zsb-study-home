'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {test}=require('node:test');
const assert=require('node:assert/strict');
const root={addEventListener(){}};
root.window=root;
const load=file=>vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../study/qike',file+'.js'),'utf8'),root,{filename:file});
for(const f of ['course','library','exam-bank','recall-data','recall-model','workshop-core','workshop-math','workshop-english','workshop-office','workshop-c','workshop-sql','workshop-network','workshop-web','experiment-models','review-desk'])load(f);
const r=root.QikeRecall;
const counts={math:[12,81],english:[9,59],c_language:[10,62],database:[10,55],network:[8,58],web_design:[7,54]};
test('every non-computer lesson, original topic and self-check has a valid destination',()=>{
 const src=root.COURSE.units.filter(u=>u.subject!=='computer_basics');
 assert.equal(r.guides.size,6);
 assert.equal(r.lessons.size,src.length);
 assert.equal(r.byKey.size,369);
 const labels=new Set(),prompts=new Set();
 for(const u of src){
  const m=r.lessons.get(u.id);
  assert.equal(m.guide.subject,u.subject);assert.equal(m.u,u);
  const list=root.LIBRARY.units[u.id];
  const refs=m.points.flatMap(p=>p.refs);
  for(const k of list)assert.ok(refs.includes(k),u.id+' '+k);
  for(const t of u.topics)assert.ok(refs.includes(t.id),t.id);
  assert.ok(root.QikeExperimentModels.experiments.find(l=>l.id===u.id));
  for(const point of m.points){
   assert.equal(r.byKey.get(point.key),point);
   assert.equal(r.route(point.href).point,point);
   assert(!prompts.has(point.ask));prompts.add(point.ask);
   assert(!labels.has(u.id+point.title));labels.add(u.id+point.title);
   assert.ok(point.answer.length>=10&&point.refs.length);
   assert.ok(!/todo|undefined|待填写/i.test(point.answer));
   assert.ok(point.kind>=0&&point.kind<4);
   for(const k of point.refs){
    if(['lab','book','mix'].includes(k))continue;
    assert.ok(list.includes(k)&&root.LIBRARY.items[k],u.id+' '+k);
   }
  }
 }
 for(const [id,g] of r.guides){
  assert.deepEqual([g.lessons.length,g.items.length],counts[id]);
  assert.equal(g.tags.length,4);
  for(let i=0;i<4;i++)assert.ok(g.items.filter(p=>p.kind===i).length>=5,id+' '+g.tags[i]);
 }
});
test('normalized search stays in one subject and supports multiple terms, punctuation and markup',()=>{
 for(const [s,q,id]of [['math','换序 分段',21],['english','定语从句',27],['c_language','ＳＣＡＮＦ 地址',49],['database','not in NULL',63],['network','片偏移',75],['web_design','<iframe',80],['web_design','rowspan',81]]){
  const g=r.guides.get(s),rows=r.find(g,q);
  assert(rows.some(x=>x.id===id),q);
  assert(rows.every(x=>x.subject===s));
 }
 for(const [,g]of r.guides){
  assert.equal(r.find(g,'　 ').length,0);
  assert.equal(r.find(g,'<img onerror=1>').length,0);
  assert.equal(r.find(g,'__proto__').length,0);
  for(const t of g.items)assert(r.find(g,t.title).some(v=>v.key===t.key),t.title);
 }
});
test('misdirected deep links never open a different subject or disclose the answer',()=>{
 for(const q of ['constructor','__proto__','toString','%E0%A4%A',''])assert(!r.route('#/review/'+q).guide);
 for(const q of ['01','0','1.1','-1','/2','999','__proto__','2/3','1e0'])assert(!r.route('#/review/english/25/point/'+q).point);
 for(const q of ['10','37','58','0x19','25.0'])assert(!r.route('#/review/english/'+q).lesson);
 assert.equal(r.route('#/review/english/25/point/1').point.no,1);
 assert.equal(r.route('#/review/c_language/practice/3').kind,3);
 assert.equal(r.route('#/review/math/practice/4').kind,undefined);
});
test('a self-test draws up to five unique prompts, with different lessons first',()=>{
 for(const [,g] of r.guides){
  const order=g.items.map(t=>t.key).join(',');
  for(const pool of [g.items,...[0,1,2,3].map(k=>g.items.filter(t=>t.kind===k))]){
   for(const random of [()=>0,()=>.9999999999]){
    const set=r.sample(pool,5,random),n=Math.min(5,new Set(pool.map(t=>t.id)).size);
    assert.equal(new Set(set.map(t=>t.key)).size,5);
    assert.equal(new Set(set.slice(0,n).map(t=>t.id)).size,n);
   }
  }
  assert.equal(g.items.map(t=>t.key).join(','),order);
  assert.equal(r.sample(g.items.slice(0,2)).length,2);
 }
 assert.equal(r.sample([]).length,0);
});
test('review marks are explicit and isolated from exam and classroom scores',()=>{
 const task=r.lessons.get(12).points[0],desk=root.QikeReviewDesk;
 assert(r.valid(task.key,'retry'));assert(r.valid(task.key,'cleared'));
 assert(!r.valid(task.key,'pass'));assert(!r.valid('drafts/12/recall-999','retry'));
 const collect=entries=>desk.collect({QikeRecall:r,studyShelf:{reviewRecords:()=>entries},ExamCore:{db:{history:[]},today:()=>0,seventhStatus:()=>({map:{}}),historyStats:()=>({open:[],states:{}})}}).rows;
 const rows=collect([[task.key,'retry']]);assert.equal(rows.length,1);assert.equal(rows[0].href,task.href);
 assert.equal(desk.select(rows,{area:'math'}).length,1);
 assert.equal(desk.select(rows,{area:'english'}).length,0);
 assert.equal(collect([[task.key,'cleared']]).length,0);
 assert.equal(collect([['drafts/12/recall-999','retry']]).length,0);
});

test('drill links always lead to a real group within the same lesson, never a mock or scheduled retest',()=>{
 const bank=root.EXAM_CONTENT;
 let total=0;
 for(const [id,l] of r.lessons){
  assert.ok(l.points.some(p=>p.drill),l.u.title);
  for(const t of l.points){
   if(!t.drill){assert(!r.examPoint(id,'from-'+t.no));continue}
   total++;
   assert.equal(r.examPoint(String(id),'from-'+t.no),t);
   assert.ok(bank.groups[t.drill]?.length);
   for(const key of bank.groups[t.drill]){
    assert.equal(bank.bank[key].u,id);
    assert.equal(bank.bank[key].z,t.subject);
   }
  }
 }
 assert.equal(total,276);
 for(const v of ['from-0','from-3.1','from-01','from-99999','toString','__proto__','invalid',''])assert(!r.examPoint('12',v));
 assert(!r.examPoint('37','from-1'));
 assert(!r.examPoint('012','from-2'));
});
test('all original lesson examples and unique cards are reachable',()=>{
 const ids=new Set();
 for(const [,l]of r.lessons){
  assert.equal(l.u.keyExample.length,3);
  assert.ok(l.u.keyExample.every(s=>typeof s==='string'&&s.trim()));
  for(const t of l.points)for(const k of t.refs)if(root.LIBRARY.items[k])ids.add(k);
 }
 const six=Object.values(root.LIBRARY.items).filter(x=>x.subject!=='computer_basics');
 assert.equal(six.length,359);
 for(const x of six)assert.ok(ids.has(x.id),x.id);
 assert.equal(ids.size,360);
});

test('global search indexes titles only and every link opens the matching closed prompt',async()=>{
 const {recallIndex}=await import('../.github/scripts/search-index.mjs');
 const {createSearchMatcher,recallItems}=await import('../assets/js/site-search-format.js');
 const index=recallIndex(path.join(__dirname,'..'));
 assert.equal(index.length,56);
 assert.deepEqual(recallItems(undefined,createSearchMatcher('数组')),[]);
 const records=recallItems(index,()=>3);
 assert.equal(records.length,r.byKey.size);
 const seen=new Set();
 for(const row of records){
  const pt=r.route(row.href.split('html')[1]).point;
  assert.equal(row.type,'example');
  assert.equal(row.subject,pt.subject);
  assert.equal(row.title,pt.title);
  assert.equal(row.meta,'按章自查 · '+pt.unit);
  assert(!seen.has(pt.key));seen.add(pt.key);
  const hit=recallItems(index,createSearchMatcher(pt.title)).find(it=>it.href===row.href);
  assert.equal(hit?.score,46,pt.title);
 }
 for(const [subject,id,title,labels] of index){
  const lesson=r.lessons.get(id);
  assert.equal(subject,lesson.u.subject);
  assert.equal(title,lesson.u.title);
  assert.deepEqual(labels,Array.from(lesson.points,p=>p.title));
 }
});
