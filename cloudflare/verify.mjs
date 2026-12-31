import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {join} from 'node:path';
import {stage,html,media,summary,files,hash,pool,source} from './release.mjs';
const base=new URL(process.argv[2]||'http://127.0.0.1:8788/');
const local=base.hostname==='127.0.0.1'&&base.protocol==='http:';
const live=base.hostname===summary.project+'.pages.dev';
const preview=base.hostname.endsWith('.'+summary.project+'.pages.dev');
assert(local||((live||preview)&&base.protocol==='https:'));
assert.equal(base.href,base.origin+'/');
const errors=[];
async function request(path,opts={}){
  const u=new URL(path,base);
  assert.equal(u.origin,base.origin);
  const res=await fetch(u,{...opts,redirect:'manual',signal:AbortSignal.timeout(40000)});
  return res;
}
async function check(list,fn){
  await pool(list,async item=>{
    try {await fn(item)}catch(e){errors.push([item,String(e).slice(0,180)])}
  },local?5:3);
}
const bytes=async r=>Buffer.from(await r.arrayBuffer());
await check(Object.keys(html),async p=>{
  const r=await request(p);
  assert.equal(r.status,200);
  assert.match(r.headers.get('content-type'),/^text\/html/);
  assert.equal(hash(await bytes(r)),html[p]);
});
console.log('HTML',Object.keys(html).length,'errors',errors.length,errors.slice(0,3));
await check(Object.keys(media),async p=>{
  const [sha,size,mime]=media[p];
  const r=await request(p,{method:'HEAD'});
  assert.equal(r.status,200);
  assert.equal(+r.headers.get('content-length'),size);
  assert.equal(r.headers.get('content-type'),mime);
  assert.equal(r.headers.get('etag'),'"'+sha+'"');
  if (mime==='video/mp4'){
    const start=Math.floor(size/2), end=start+63;
    const part=await request(p,{headers:{range:'bytes='+start+'-'+end}});
    assert.equal(part.status,206);
    assert.equal(part.headers.get('content-range'),'bytes '+start+'-'+end+'/'+size);
    assert((await bytes(part)).equals(read(source(sha)).subarray(start,end+1)));
  } else if(/\.(docx|pptx|xlsx)$/.test(p)){
    assert.match(r.headers.get('content-disposition'),/^attachment;/);
    assert.equal(hash(await bytes(await request(p))),sha);
  }
});
console.log('Media routes',Object.keys(media).length,'errors',errors.length,errors.slice(-3));
await check(['sw.js','pagefind/pagefind.js','assets/js/videos-v1.js','study/qike/sync.js','study/qike/sync-config.js',
 'study/qike/sync-ui.js','study/originals/paper-cloud.js','study/qike/media-index.js','assets/js/sw-register.js',
 'study/qike/computer-records.js','study/qike/chapter-media.js','data/search-index.json','manifest.webmanifest','sitemap.xml',
 ...Object.keys(files).filter(k=>k.startsWith('media-library/')&&k.endsWith('.vtt'))],async p=>{
  const r=await request(p);
  assert.equal(r.status,200);
  assert.equal(hash(await bytes(r)),files[p][0]);
});
assert.equal((await request('')).status,200);
assert.equal((await request('study/qike/')).status,200);
assert.equal((await request('invalid-path/missing.mp4')).status,404);
assert.equal((await request('cloudflare/schema.sql')).status,404);
assert.equal((await request('v1/unknown')).status,404);
assert.deepEqual(await (await request('api/qike-sync')).json(),{service:'qike-sync',version:1});
assert.equal((await request('api/qike-sync',{headers:{origin:'https://unrelated.invalid'}})).status,403);
const kind=local?'local':live?'production':'preview';
write(join(stage,'checks-'+kind+'.json'),JSON.stringify({date:new Date(),summary,url:base.href,errors},null,2));
if(errors.length)throw Error('Verification failed: '+errors.length);
console.log(kind,'verified',summary);
