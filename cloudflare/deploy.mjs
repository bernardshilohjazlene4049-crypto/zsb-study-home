// No credentials are read from the repository or embedded in the Worker.
import {execFileSync,spawn} from 'node:child_process';
import {join,relative} from 'node:path';
import {readdirSync,readFileSync as read,writeFileSync as write,appendFileSync,existsSync} from 'node:fs';
import assert from 'node:assert/strict';
import {dir,repo,stage,pages,summary,files,objects,source,hash,pool} from './release.mjs';
const action=process.argv[2]||'check';
assert(['check','preview','production'].includes(action));
const {project,head}=summary;
const bucket=project+'-media';
const cli=join(dir,'node_modules/wrangler/bin/wrangler.js');
function git(...args){return execFileSync('git',args,{cwd:repo,encoding:'utf8'}).trim()}
function integrity(){
  const entries=readdirSync(pages,{recursive:true,withFileTypes:true});
  let n=0;
  for(const e of entries){
    assert(!e.isSymbolicLink());
    if(!e.isFile())continue;
    const f=join(e.parentPath,e.name), key=relative(pages,f).replaceAll('\\','/');
    assert.equal(hash(read(f)),files[key]?.[0],key);
    n++;
  }
  assert.equal(n,Object.keys(files).length);
  assert.equal(head,git('rev-parse','HEAD'));
  assert.equal(git('status','--porcelain'),'','Commit and rebuild before deployment');
}
function verified(kind){
  const check=JSON.parse(read(join(stage,'checks-'+kind+'.json'),'utf8'));
  const app=JSON.parse(read(join(stage,'browser-'+kind+'.json'),'utf8'));
  for(const report of [app,check])assert.deepEqual(report.summary,summary);
  assert.deepEqual(check.errors,[]);
  assert.deepEqual(app.issues,[]);
  assert.equal(check.url,app.url);
  if(kind==='preview'){
    const result=JSON.parse(read(join(stage,'preview.json'),'utf8'));
    assert.equal(check.url,result.url);
    assert.equal(result.head,head);
    assert.equal(result.config,hash(read(join(stage,'wrangler.json'))));
  }
}
function run(args,{quiet=false,cwd=stage}={}){
  return new Promise((ok,no)=>{
    const child=spawn(process.execPath,[cli,...args],{cwd,env:{...process.env,CI:'true',
      WRANGLER_HIDE_BANNER:'true',WRANGLER_SEND_METRICS:'false'},stdio:['ignore','pipe','pipe']});
    let text='';
    for(const s of [child.stdout,child.stderr])s.on('data',d=>{text+=d;if(!quiet)process.stdout.write(d)});
    child.on('error',no);
    child.on('close',code=>code===0?ok(text):no(Error(args.slice(0,3).join(' ')+' failed, exit '+code)));
  });
}
function config(){
  const prod=process.env.QIKE_D1_ID,preview=process.env.QIKE_PREVIEW_D1_ID;
  for(const id of [prod,preview])assert.match(id||'',/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i,'Missing D1 database ID');
  assert.notEqual(prod,preview,'Preview must not access real learning data');
  const resources=(id,suffix)=>({
    r2_buckets:[{binding:'MEDIA',bucket_name:bucket}],
    d1_databases:[{binding:'SYNC',database_name:project+suffix,database_id:id}]
  });
  const data={name:project,pages_build_output_dir:'./public',compatibility_date:'2026-12-01',
    compatibility_flags:['nodejs_compat'],...resources(prod,'-sync'),env:{preview:resources(preview,'-preview-sync')}};
  return JSON.stringify(data,null,2);
}
async function upload(){
  const ledger=join(stage,'uploaded.txt');
  const done=new Set(existsSync(ledger)?read(ledger,'utf8').trim().split('\n'):[]);
  const list=Object.keys(objects).filter(sha=>!done.has(sha));
  let i=0;
  await pool(list,async sha=>{
    const path=source(sha);
    await run(['r2','object','put',bucket+'/v1/'+sha,'--remote','--file',path,'--content-type','application/octet-stream'],
      {quiet:true,cwd:dir});
    appendFileSync(ledger,sha+'\n');
    if(++i%25===0||i===list.length)console.log('Uploaded',i,'/',list.length);
  },3);
}
integrity();
verified('local');
execFileSync(process.execPath,['--test',join(dir,'test.mjs')],{cwd:repo,stdio:'inherit'});
console.log('Local release checks passed:',head,project);
if(action==='check')process.exit(0);
const wrangler=join(stage,'wrangler.json');
const target=config();
assert(/^[a-f0-9]{32}$/i.test(process.env.CLOUDFLARE_ACCOUNT_ID||''),'Confirm Cloudflare account first');
if(action==='preview'){
  write(wrangler,target);
  await upload();
} else {
  assert.equal(read(wrangler,'utf8'),target);
  verified('preview');
}
integrity();
const branch=action==='preview'?'qa-'+head.slice(0,12):'main';
const output=await run(['pages','deploy','public','--project-name',project,'--branch',branch,'--commit-hash',head]);
const url=output.match(/https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.pages\.dev\b/)?.[0];
assert(url&&new URL(url).hostname.endsWith('.'+project+'.pages.dev'),'Check deployment URL in Cloudflare');
write(join(stage,action+'.json'),JSON.stringify({url:url+'/',head,config:hash(target),date:new Date()}));
console.log('Verify',action==='preview'?url:'https://'+project+'.pages.dev');
