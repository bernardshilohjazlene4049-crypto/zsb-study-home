import {test, before,after} from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {readFileSync as read} from 'node:fs';
import {join} from 'node:path';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {dir,pages,media,source,files,html} from './release.mjs';
const origin='https://test.local';
const mf=new Miniflare(convertV4MiniflareOptions({
  modules:true,scriptPath:join(pages,'_worker.js'),compatibilityDate:'2026-12-01',
  compatibilityFlags:['nodejs_compat'],r2Buckets:['MEDIA'],d1Databases:['SYNC']
}));
const get=(path,options)=>mf.dispatchFetch(new URL(path,origin).href,options);
const random=()=>randomBytes(32).toString('base64url');
const mockBox=()=>'1.'+random().slice(0,16)+'.'+random();
async function post(token,data,extra={}){
  const res=await get('/api/qike-sync',{method:'POST',headers:{origin,authorization:'Bearer '+token,'content-type':'application/json',...extra},body:JSON.stringify(data)});
  const text=await res.text();
  return {status:res.status,...(text?JSON.parse(text):{})};
}
let db,bucket;
before(async()=>{
  db=await mf.getD1Database('SYNC');
  for(const sql of read(join(dir,'schema.sql'),'utf8').split(';').map(x=>x.trim()).filter(Boolean)) await db.prepare(sql).run();
  bucket=await mf.getR2Bucket('MEDIA');
});
after(()=>mf.dispose());

test('Every chapter media and caption reference resolves, including the original external clips',()=>{
  const data=read(join(pages,'study/qike/media-index.js'),'utf8');
  const index=JSON.parse(data.slice(data.indexOf('{'),data.lastIndexOf('}')+1));
  const path=p=>p.replace(/^\^(\d+)\//,(_,n)=>index.dirs[n]).replace(/^!/,'media-library/')
    .replace(/^~/,'media-library/excel/videos/').replace(/^@/,'');
  assert.equal(Object.keys(index.cards).length,68);
  const seen=new Set();
  for(const row of index.rows) {
    for(const value of [row[4],row[7]].filter(Boolean)){
      const key=path(value);
      assert(Object.hasOwn(media,key)||Object.hasOwn(files,key),key);
    }
    if(row[2]==='v') {
      const [sha]=media[path(row[4])];
      assert(sha.startsWith(row[0]),row[0]);
      seen.add(sha);
    }
  }
  assert(seen.size>=460);
  for(const k of Object.keys(html)){
    const body=read(join(pages,k),'utf8');
    assert(!/qike-sync-[\w-]+\.netlify\.app|github\.com\/[^/]+\/zsb-study-home\/releases\/download\//.test(body),k);
  }
});

test('Local sync rejects wrong origins, absent credentials, unsealed input and oversized bodies',async()=>{
  const t=random(), data={op:'create',box:mockBox()};
  assert.equal((await post(t,data,{origin:'https://evil.invalid'})).status,403);
  assert.equal((await post(t,data,{origin:''})).status,403);
  assert.equal((await post('',data)).status,401);
  assert.equal((await post(t,{...data,box:'明文'})).status,400);
  assert.equal((await post(t,{...data,box:'x'.repeat(4500001)})).status,413);
  assert.equal((await post(t,{op:'read',known:0})).status,404);
});
test('Encrypted 4.49 MB vault, simultaneous writes and safe retirement',async()=>{
  const t=random(), box=mockBox()+'a'.repeat(4499700);
  const data={op:'create',box};
  assert.deepEqual(await post(t,data),{status:200,rev:1});
  assert.equal((await post(t,{op:'create',box:mockBox()})).status,409);
  const copy=await post(t,{op:'read',known:0});
  assert.equal(copy.status,200);
  assert(copy.box===box);
  const writes=Array.from({length:6},()=>({op:'save',rev:1,box:mockBox()}));
  const results=await Promise.all(writes.map(row=>post(t,row)));
  assert.equal(results.filter(r=>r.status===200).length,1);
  assert.equal(results.filter(r=>r.status===409).length,5);
  assert.equal((await post(t,{op:'read',known:0})).box,writes[results.findIndex(r=>r.status===200)].box);
  assert.deepEqual(await post(t,{op:'read',known:2}),{status:200,rev:2,same:true});
  assert.equal((await post(t,{op:'retire',rev:1})).status,409);
  assert.equal((await post(t,{op:'retire',rev:2})).status,200);
  assert.equal((await post(t,{op:'read',known:0})).status,410);
});
test('Pair claims race once only and cancel works',async()=>{
  for(const cancel of [false,true]){
    const t=random(),box=mockBox();
    assert.equal((await post(t,{op:'offer',box})).ttl,300);
    assert.equal((await post(t,{op:'status'})).active,true);
    if(cancel)assert.equal((await post(t,{op:'cancel'})).cancelled,true);
    const results=await Promise.all(Array.from({length:4},()=>post(t,{op:'claim'})));
    assert.equal(results.filter(x=>x.box===box).length,cancel?0:1);
    assert.equal((await post(t,{op:'status'})).active,false);
  }
});
test('Bilingual R2 media paths, conditional requests, stream offsets and content types',async()=>{
  for(const suffix of ['补-1.mp4','.docx','.pptx','.xlsx','.pdf','.jpg']){
    const key=Object.keys(media).find(p=>p.endsWith(suffix));
    assert(key,suffix);
    const [sha,size,mime]=media[key], bytes=read(source(sha)), path='/'+key;
    assert.equal((await get(path)).status,503);
    await bucket.put('v1/'+sha,bytes);
    const head=await get(path,{method:'HEAD'});
    assert.equal(head.status,200);
    assert.equal((await head.arrayBuffer()).byteLength,0);
    assert.equal(+head.headers.get('content-length'),size);
    assert.equal(head.headers.get('content-type'),mime);
    if(/x$/.test(key))assert.match(head.headers.get('content-disposition'),/attachment;/);
    for(const [range,start,end] of [['bytes=0-0',0,0],['bytes=9-26',9,26],['bytes=-7',size-7,size-1],['bytes='+(size-8)+'-',size-8,size-1],['bytes=12-'+(size+7),12,size-1]]){
      const r=await get(path,{headers:{range}});
      assert.equal(r.status,206);
      assert.equal(r.headers.get('content-range'),'bytes '+start+'-'+end+'/'+size);
      assert(bytes.subarray(start,end+1).equals(Buffer.from(await r.arrayBuffer())));
    }
    for(const range of ['bytes=-0','bytes=3-2','bytes='+size+'-','bytes=','bytes=0-1,3-4']){
      const r=await get(path,{headers:{range}});
      assert.equal(r.status,416);
      assert.equal(r.headers.get('content-range'),'bytes */'+size);
    }
    assert.equal((await get(path,{headers:{'if-none-match':head.headers.get('etag')}})).status,304);
    const r=await get(path,{headers:{range:'bytes=0-3','if-range':'"old"'}});
    assert.equal(r.status,200);
    assert(bytes.equals(Buffer.from(await r.arrayBuffer())));
    assert.equal((await get(path,{method:'POST'})).status,405);
  }
});
