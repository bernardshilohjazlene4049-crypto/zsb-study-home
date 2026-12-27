import test from 'node:test';
import assert from 'node:assert/strict';
import '../../../study/qike/sync-merge.js';
import '../../../study/qike/sync-records.js';
const records=globalThis.QikeRecords;
const prefix='qike128.revision4.';
function fixture() {
  const values = new Map(), put=(k,v)=>values.set(prefix+k,JSON.stringify(v));
  let fail=false;
  const store = {
    get length(){return values.size}, key:n=>Array.from(values.keys())[n],
    getItem:k=>values.get(k)??null,
    setItem(k,v){if(fail&&k===prefix+'drafts/2/z')throw Error('quota');values.set(k,v)},
    removeItem:k=>values.delete(k)
  };
  const core={db:{schema:1,rev:0,plan:{target:'',minutes:20},current:null,history:[],stars:{},notes:{}},
    readyForSync:()=>true, validate:x=>x.schema===1&&x.plan.minutes===20,
    replaceForSync(x){this.db=x;this.db.rev++}};
  const shelf={validRecord:(k,v)=>['drafts/1/a','drafts/2/z','progress/last','progress/unit/1'].includes(k)&&!!v,
    hasUnsaved:()=>false};
  const r=records.connect(store,core,shelf);
  return {r,values,put,core,shelf,fail(){fail=true}};
}
test('只读取白名单内的学习记录，拒绝无效数据和内存草稿',()=>{
  const {r,put,shelf,core,values}=fixture();
  values.set('other.site.private','not json');
  put('progress/trips',[1]);put('progress/mode','learn');put('progress/subject/math',1);put('drafts/1/a','课堂演算');
  assert.deepEqual(r.capture().values,{'drafts/1/a':'课堂演算'});
  assert.throws(()=>r.validate({...r.capture(),values:{'progress/trips':[1]}}));
  assert.throws(()=>r.validate({...r.capture(),values:{'other.site.private':'test'}}));
  core.readyForSync=()=>false;
  assert.throws(()=>r.capture());core.readyForSync=()=>true;
  shelf.hasUnsaved=()=>true;assert.throws(()=>r.capture());
  shelf.hasUnsaved=()=>false;put('drafts/1/a',null);assert.throws(()=>r.capture());
});
test('本机中途修改立即停止，第二条写失败后第一条恢复原值',()=>{
  const f=fixture();f.put('drafts/1/a','旧');
  const before=f.r.capture();
  const after=structuredClone(before);after.values={'drafts/1/a':'新','drafts/2/z':'新二'};
  after.exam.stars.g=true;
  f.put('drafts/1/a','手机新输入');
  assert.throws(()=>f.r.apply(before,after));
  assert.equal(f.r.capture().values['drafts/1/a'],'手机新输入');
  f.put('drafts/1/a','旧');f.fail();
  assert.throws(()=>f.r.apply(before,after));
  assert.deepEqual(f.r.capture(),before);
});
test('合并以业务字段为准，本机存储修订号不同不会触发重复上传',()=>{
  const {r}=fixture(), a=r.capture(), b=structuredClone(a);
  b.exam.rev=63;b.exam.plan={minutes:20,target:''};
  assert.ok(records.equal(a,b));
  b.values['drafts/1/a']='新';b.exam.stars.x=true;
  assert.ok(!records.equal(a,b));
  r.apply(a,b);
  assert.ok(records.equal(r.capture(),b));
  assert.equal(r.capture().exam.rev,1);
});
test('阅读位置取最近一次，草稿两边同时修改必须明确选择',()=>{
  const {r}=fixture(), base=r.capture();
  base.values['drafts/1/a']='原稿';
  const l=structuredClone(base),d=structuredClone(base);
  l.values={'progress/last':{id:3,step:'first',at:34},'drafts/1/a':'甲'};
  d.values={'progress/last':{id:4,step:'scene',at:35},'drafts/1/a':'乙'};
  const result=r.merge(base,l,d);
  assert.equal(result.conflicts.length,1);assert.equal(result.conflicts[0].field,'drafts/1/a');
  const picked=r.merge(base,l,d,{[result.conflicts[0].key]:'local'});
  assert.equal(picked.conflicts.length,0);
  assert.equal(picked.snapshot.values['drafts/1/a'],'甲');
  assert.equal(picked.snapshot.values['progress/last'].id,4);
});
