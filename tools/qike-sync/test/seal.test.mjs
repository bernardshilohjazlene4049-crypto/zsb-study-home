import test from 'node:test';
import assert from 'node:assert/strict';
import '../../../study/qike/sync-seal.js';

const seal = globalThis.QikeSeal;
test('配对码与恢复密钥用途隔离，凭证不能代替密钥', async()=>{
  const master=seal.create(), code=seal.create('pair');
  assert.match(master,/^[\w-]{43}$/);
  assert.match(code,/^[\w-]{22}$/);
  assert.notEqual(seal.create(),master);
  const a=await seal.keys(master), b=await seal.keys(master), p=await seal.keys(code,'pair');
  assert.equal(a.token,b.token);
  assert.notEqual(a.token,master);
  assert.notEqual(a.token,p.token);
  assert.equal(a.key.extractable,false);
  const offer=await seal.wrap(p.key,'pair',master);
  assert.equal(await seal.open(p.key,'pair',offer),master);
  assert.ok(!offer.includes(master));
  await assert.rejects(seal.open((await seal.keys(p.token)).key,'pair',offer));
  await assert.rejects(seal.keys(master,'pair'));
  await assert.rejects(seal.keys(code));
  await assert.rejects(seal.keys('1'.repeat(43)));
});
test('每次加密使用独立随机数，密钥、版本、内容不符时拒绝读取', async()=>{
  const {key}=await seal.keys(seal.create()), other=await seal.keys(seal.create());
  const data={values:{'drafts/12/练习':'中文与表情 🦀\n<test>'},exam:{plan:{minutes:45}}};
  const one=await seal.wrap(key,'vault/3',data), two=await seal.wrap(key,'vault/3',data);
  assert.match(one,/^1\.[\w-]{16}\.[\w-]+$/);
  assert.notEqual(one,two);
  assert.deepEqual(await seal.open(key,'vault/3',one),data);
  await assert.rejects(seal.open(key,'vault/4',one));
  await assert.rejects(seal.open(other.key,'vault/3',one));
  await assert.rejects(seal.open(key,'vault/3',one.slice(0,22)+(one[22]==='Z'?'Q':'Z')+one.slice(23)));
  await assert.rejects(seal.open(key,'vault/3','not a box'));
});
test('本机密钥不可导出，批量历史能往返并限制解压后的大小',async()=>{
  const key=await seal.device(), batch={text:'专升本真题'.repeat(270000)};
  assert.equal(key.extractable,false);
  const box=await seal.wrap(key,'local',batch);
  assert.ok(box.length<4500000);
  assert.deepEqual(await seal.open(key,'local',box),batch);
  await assert.rejects(seal.wrap(key,'local',{text:'A'.repeat(9*1024*1024)}));
});
test('不同载荷不能通过嵌套属性污染对象',async()=>{
  const key=await seal.device();
  const box=await seal.wrap(key,'local',JSON.parse('{"ok":[{"__proto__":{}}]}'));
  await assert.rejects(seal.open(key,'local',box));
});
