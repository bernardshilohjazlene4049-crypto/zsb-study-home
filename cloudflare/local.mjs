import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {dir,stage,pages,objects,source,pool,hash} from './release.mjs';
import {readFileSync as read,mkdtempSync,cpSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const persist=process.env.PAGES_LOCAL_STATE || join(stage,'local-state');
// An optional scratch directory keeps Wrangler's local middleware outside the source tree.
const work=process.env.PAGES_DEV_TMP?mkdtempSync(join(process.env.PAGES_DEV_TMP,'qike-')):stage;
const served=join(work,'public');
if(work!==stage) cpSync(pages,served,{recursive:true});
const mf=new Miniflare(convertV4MiniflareOptions({
  modules:true,script:'export default {fetch(){return new Response("local")}}',
  resourcePersistencePath:join(persist,'v3'),
  d1Databases:{SYNC:'SYNC'},r2Buckets:{MEDIA:'MEDIA'}
}));
try {
  const db=await mf.getD1Database('SYNC');
  for(const sql of read(join(dir,'schema.sql'),'utf8').split(';').map(x=>x.trim()).filter(Boolean)) await db.prepare(sql).run();
  const bucket=await mf.getR2Bucket('MEDIA');
  const keys=Object.keys(objects);
  let n=0;
  await pool(keys,async sha=>{
    const key='v1/'+sha;
    const existing=await bucket.head(key);
    if(existing&&existing.size===objects[sha].size&&process.argv.includes('--reuse')) {n++;return}
    if(!existing) await bucket.put(key,read(source(sha)));
    const obj=await bucket.get(key);
    assert.equal(hash(Buffer.from(await obj.arrayBuffer())),sha);
    if(++n%250===0) console.log(n,'objects verified');
  },3);
  console.log(process.argv.includes('--reuse')?'Local R2 loaded (reuse)':'Local R2 verified:',n);
}finally{await mf.dispose()}
const port=process.env.PORT||'8788';
const server=spawn(process.execPath,[join(dir,'node_modules/wrangler/bin/wrangler.js'),'pages','dev',served,
  '--ip','127.0.0.1','--port',port,'--r2','MEDIA','--d1','SYNC','--persist-to',persist,
  '--compatibility-date','2026-12-01','--compatibility-flag','nodejs_compat','--no-show-interactive-dev-session'],
  {cwd:work,stdio:'inherit',env:{...process.env,WRANGLER_SEND_METRICS:'false',WRANGLER_HIDE_BANNER:'true'}});
server.on('exit',code=>{process.exitCode=code||0});
