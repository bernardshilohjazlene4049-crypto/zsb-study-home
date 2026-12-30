import test from 'node:test';
import assert from 'node:assert/strict';
import {handle} from '../lib/service.mjs';
import '../../../study/qike/sync-merge.js';
import '../../../study/qike/sync-seal.js';
import '../../../study/qike/sync-records.js';
import '../../../study/qike/sync.js';

const sync=globalThis.QikeSync;
const copy=structuredClone;
const endpoint='https://qike-demo.netlify.app/.netlify/functions/qike-sync';
const origin='https://bernardshilohjazlene4049-crypto.github.io';
function cloud(){
  const data=new Map(),requests=[];
  let seq=0,online=true,after;
  const store={
    async getWithMetadata(name){return copy(data.get(name)||null)},
    async setJSON(name,value,opts){
      if(data.has(name)?opts.onlyIfMatch!==data.get(name).etag:!opts.onlyIfNew) return {modified:false};
      data.set(name,{data:copy(value),etag:String(++seq)});return {modified:true};
    }
  };
  const send=sync.transport(endpoint,async (url,options)=>{
    if(!online)throw Error('offline');
    assert.equal(url,endpoint);
    assert.equal(options.credentials,'omit');
    assert.equal(options.redirect,'error');
    const req=new Request(url,options);req.headers.set('origin',origin);
    requests.push(options.body);
    const res=await handle(req,()=>store);
    if(after) {const f=after;after=null;await f(JSON.parse(options.body).op);}
    return res;
  });
  return {requests,data,send,online(v){online=v},after(f){after=f}};
}
async function device(c){
  let session=null,safe=true,writes=0,failAt=-1,applied=0;
  let local={values:{},exam:{schema:1,rev:0,plan:{minutes:20,target:''},history:[],current:null,stars:{},notes:{}}};
  const store={
    async load(){return copy(session)},
    async write(row,tag){
      assert.equal(tag,session?.tag);
      if(++writes===failAt)throw Error('storage');
      session=copy(row);
    }
  };
  const records = globalThis.QikeRecords.connect(null,{validate:x=>x.schema===1},{validRecord:()=>true});
  records.capture=()=>copy(local);
  records.apply=(before,after)=>{assert.deepEqual(before,local);local=copy(after);applied++};
  const setup=()=>sync.start({store,records,send:c.send,canApply:()=>safe});
  const d={api:await setup(),anotherTab:setup,restart:async()=>{d.api=await setup()},safe:v=>{safe=v},get:()=>copy(local),
    change:f=>f(local),session:()=>copy(session),applied:()=>applied,failNext:()=>{failAt=writes+1}};
  return d;
}
test('已打开的练习标签可接入同一浏览器刚配好的空间，停用或换空间后不能继续发送',async()=>{
  const c=cloud(),a=await device(c),tab=await a.anotherTab();
  assert.equal(await tab.followPairing(),false);
  assert.equal(c.requests.length,0);
  await a.api.create();
  const sent=c.requests.length;
  assert.equal(await tab.followPairing(),true);
  assert.equal(await tab.followPairing(),false);
  assert.equal(c.requests.length,sent);
  await tab.sync();
  await a.api.sync();
  await a.api.retire();
  let count=c.requests.length;
  await assert.rejects(tab.sync(),e=>e.code==='TAB');
  assert.equal(c.requests.length,count);
  await a.api.create();
  count=c.requests.length;
  assert.equal(await tab.followPairing(),false);
  await assert.rejects(tab.sync(),e=>e.code==='TAB');
  assert.equal(c.requests.length,count);
});
test('未启用零请求，配对合并后两端重开一致，网络载荷没有原文或恢复密钥',async()=>{
  const c=cloud(),a=await device(c),b=await device(c);
  assert.equal(c.requests.length,0);assert.equal(a.api.info().connected,false);
  a.change(s=>s.values['drafts/1/a']='绝不传明文');
  b.change(s=>s.exam.stars.hidden=true);
  await a.api.create();
  const master=await a.api.recovery(), pair=await a.api.offer();
  assert.equal(pair.ttl,300);
  await b.api.join(pair.code,'pair');
  const extra=await device(c);
  await assert.rejects(extra.api.join(pair.code,'pair'),e=>e.code==='PAIR');
  await a.restart();await a.api.sync();await b.restart();await b.api.sync();
  assert.deepEqual(a.get(),b.get());assert.equal(a.get().exam.stars.hidden,true);
  assert.equal(b.get().values['drafts/1/a'],'绝不传明文');
  assert.equal(await b.api.recovery(),master);
  const logs=JSON.stringify([c.requests,[...c.data],a.session(),b.session()]);
  for(const s of ['绝不传明文',master,pair.code,'"hidden"'])assert.ok(!logs.includes(s));
  assert.equal(c.requests.filter(t=>JSON.parse(t).op==='save').length,1);
});
test('离线练习在联网后补传，答题页不被静默刷新，存档可导出',async()=>{
  const c=cloud(),a=await device(c),b=await device(c);
  await a.api.create();await b.api.join(await a.api.recovery(),'vault');
  c.online(false);a.change(s=>s.exam.history.push({id:'exam-01',start:10,end:500}));
  await assert.rejects(a.api.sync(),e=>e.code==='NETWORK');
  c.online(true);await a.api.sync();
  b.safe(false);assert.equal((await b.api.sync()).status,'defer');assert.equal(b.applied(),0);
  b.safe(true);await b.api.sync();
  assert.equal(b.get().exam.history.length,1);assert.equal(b.applied(),1);
  assert.equal((await b.api.backup(0,'local')).exam.history.length,0);
  assert.equal((await b.api.backup(0,'remote')).exam.history.length,1);
});
test('冲突出现后新版不能被过期的选择覆盖，决定前后均可恢复',async()=>{
  const c=cloud(),a=await device(c),b=await device(c);
  await a.api.create();await b.api.join(await a.api.recovery(),'vault');
  a.change(s=>s.exam.notes.g={text:'电脑'});b.change(s=>s.exam.notes.g={text:'手机'});
  await a.api.sync();
  const initial=await b.api.sync();
  assert.equal(initial.status,'conflict');assert.equal(initial.conflicts.length,1);
  const key=initial.conflicts[0].key;
  a.change(s=>s.exam.notes.g={text:'电脑更新'});await a.api.sync();
  const stale=await b.api.sync({[key]:'local'});
  assert.equal(stale.status,'conflict');assert.equal(stale.conflicts[0].remote.text,'电脑更新');
  assert.equal((await b.api.sync({[key]:'local'})).status,'synced');
  await a.api.sync();assert.equal(a.get().exam.notes.g.text,'手机');
  assert.equal((await b.api.backup(0,'remote')).exam.notes.g.text,'电脑更新');
  assert.equal((await b.api.backup(0,'local')).exam.notes.g.text,'手机');
});
test('读云端时本机继续答题，锁定的原稿决不能覆盖新输入',async()=>{
  const c=cloud(),a=await device(c),b=await device(c);
  await a.api.create();await b.api.join(await a.api.recovery(),'vault');
  a.change(s=>s.exam.stars.g=true);await a.api.sync();
  c.after(()=>b.change(s=>s.values['drafts/1/a']='继续输入'));
  await b.api.sync();await b.api.sync();
  assert.equal(b.get().values['drafts/1/a'],'继续输入');assert.equal(b.get().exam.stars.g,true);
  await a.api.sync();assert.deepEqual(a.get(),b.get());
});
test('禁止裸域名、重定向目标、未能保存本机密钥时上传，断开保留记录',async()=>{
  for(const x of ['http://qike.netlify.app/.netlify/functions/qike-sync',endpoint+'?key=A',endpoint.replace('.app/','.app.evil.example/'),''])assert.throws(()=>sync.transport(x));
  const c=cloud(),a=await device(c);
  a.change(s=>s.exam.stars.first=true);a.failNext();
  await assert.rejects(a.api.create());assert.equal(c.requests.length,0);
  await a.restart();await a.api.create();
  const recovery=await a.api.recovery();await a.api.forget();await a.restart();
  assert.equal(a.api.info().connected,false);assert.equal(a.get().exam.stars.first,true);
  await a.api.join(recovery,'vault');await a.api.retire();
  assert.equal(a.api.info().connected,false);
  await assert.rejects(a.api.join(recovery,'vault'),e=>e.code==='RETIRED');
  assert.equal(a.get().exam.stars.first,true);
});
