import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { handle } from '../lib/service.mjs';
const token = () => randomBytes(32).toString('base64url');
const box = () => '1.' + randomBytes(12).toString('base64url') + '.' + randomBytes(130).toString('base64url');
const origin = 'https://bernardshilohjazlene4049-crypto.github.io';
function fixture() {
  const values = new Map(), secret = token();
  let time = Date.now(), counter = 0;
  const store = {
    async getWithMetadata(name) {return structuredClone(values.get(name) || null)},
    async setJSON(name,data,options) {
      const current = values.get(name);
      const ok = current ? options.onlyIfMatch === current.etag : options.onlyIfNew;
      if (!ok) return {modified: false};
      const etag = 'test-' + ++counter;
      values.set(name,{data: structuredClone(data), etag});
      return {modified:true,etag};
    }
  };
  async function send(data, auth=secret, from=origin, method='POST') {
    const headers = {origin:from, 'content-type':'application/json'};
    if (auth) headers.authorization='Bearer '+auth;
    const req = new Request('https://sync.example/.netlify/functions/qike-sync',
      {method,headers,body:method==='POST'?JSON.stringify(data):undefined});
    const result = await handle(req,()=>store,()=>time);
    const raw = await result.text();
    return {code:result.status,headers:result.headers,reply:raw?JSON.parse(raw):null};
  }
  return {values,secret,send,elapse(ms){time+=ms}};
}
test('默认不允许外站、无凭证、非标准凭证、超限或明文请求',async()=>{
  const f=fixture(), r={op:'read',known:0};
  assert.equal((await f.send(r, f.secret, 'null')).code,403);
  const x = await f.send(r,f.secret,origin+'.example');
  assert.equal(x.headers.has('access-control-allow-origin'),false);
  assert.equal(x.code,403);
  assert.equal((await f.send(r,null)).code,401);
  assert.equal((await f.send(r,'short')).code,401);
  assert.equal((await f.send({op:'create',box:'我的试卷'})).code,400);
  assert.equal((await f.send({op:'create',box:box(),history:[]})).code,400);
  assert.equal((await f.send({op:'create',box:'a'.repeat(4600000)})).code,413);
  const cors=await f.send(null,null,origin,'OPTIONS');
  assert.equal(cors.code,204);
  assert.equal(cors.headers.get('access-control-allow-origin'),origin);
  assert.equal(f.values.size,0);
});
test('独立空间互不可见，凭证、明文和地址分离，读取不命中缓存',async()=>{
  const f=fixture(), a=box(), b=token();
  assert.equal((await f.send({op:'read',known:0})).code,404);
  assert.equal((await f.send({op:'create',box:a})).reply.rev,1);
  assert.equal((await f.send({op:'create',box:box()})).code,409);
  assert.equal((await f.send({op:'read',known:0},b)).code,404);
  assert.equal((await f.send({op:'save',rev:1,box:box()},b)).code,404);
  const read=await f.send({op:'read',known:0});
  assert.equal(read.reply.box,a);assert.match(read.headers.get('cache-control'),/no-store/);
  assert.ok(!JSON.stringify([...f.values]).includes(f.secret));
  const noop=await f.send({op:'read',known:1});assert.equal(noop.reply.same,true);assert.ok(!noop.reply.box);
});
test('并发提交只能有一个生效，旧版和过新版本不能覆盖原稿',async()=>{
  const f=fixture();await f.send({op:'create',box:box()});
  const data=Array.from({length:8},()=>({op:'save',rev:1,box:box()}));
  const attempts=await Promise.all(data.map(d=>f.send(d)));
  assert.equal(attempts.filter(a=>a.code===200).length,1);
  assert.equal(attempts.filter(a=>a.code===409).length,7);
  const newest=(await f.send({op:'read',known:0})).reply;
  assert.equal(newest.rev,2);assert.equal(newest.box,data[attempts.findIndex(a=>a.code===200)].box);
  for(const rev of [1,3])assert.equal((await f.send({op:'save',rev,box:box()})).code,409);
  assert.equal((await f.send({op:'save',rev:0,box:box()})).code,400);
  assert.equal((await f.send({op:'read',known:1})).reply.box,newest.box);
});
test('配对通过原子消费限一次，过期或取消均不能使用',async()=>{
  const f=fixture(), data=box(), a={op:'offer',box:data};
  const r=await f.send(a);
  assert.equal(r.reply.ttl,300);
  assert.deepEqual((await f.send({op:'status'})).reply,{active:true});
  assert.equal((await f.send(a)).code,409);
  assert.equal((await f.send({op:'read',known:0})).code,404);
  const winners=await Promise.all(Array.from({length:5},()=>f.send({op:'claim'})));
  assert.equal(winners.filter(w=>w.reply.box===data).length,1);
  assert.equal((await f.send({op:'claim'})).code,410);
  assert.deepEqual((await f.send({op:'status'})).reply,{active:false});
  assert.ok(!JSON.stringify([...f.values]).includes(data));
  const x=token();await f.send(a,x);await f.send({op:'cancel'},x);
  assert.equal((await f.send({op:'claim'},x)).code,410);
  const y=token();await f.send(a,y);f.elapse(300001);
  assert.equal((await f.send({op:'claim'},y)).code,410);
  assert.ok(!JSON.stringify([...f.values]).includes(data));
});
test('停用旧空间需匹配版本，不能用旧设备静默恢复',async()=>{
  const f=fixture(), encrypted=box();await f.send({op:'create',box:encrypted});
  assert.equal((await f.send({op:'retire',rev:2})).code,409);
  assert.equal((await f.send({op:'retire',rev:1})).code,200);
  assert.ok(!JSON.stringify([...f.values]).includes(encrypted));
  assert.equal((await f.send({op:'read',known:1})).code,410);
  assert.equal((await f.send({op:'create',box:box()})).code,409);
});
