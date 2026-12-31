import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {writeFileSync,readFileSync} from 'node:fs';
import {join,resolve,sep} from 'node:path';
import {stage,summary,repo} from './release.mjs';
const base=new URL(process.argv[2]||'http://127.0.0.1:8788/');
const local=base.protocol==='http:'&&base.hostname==='127.0.0.1';
const preview=base.protocol==='https:'&&base.hostname.endsWith('.'+summary.project+'.pages.dev');
assert(local||preview,'This test must only use local or preview storage');
const root=base.origin+'/';
const app=root+'study/qike/';
const browser=await chromium.launch({channel:'chrome',headless:true});
const issues=[],ops=[];
async function page(width,sw='block'){
  const c=await browser.newContext({locale:'zh-CN',viewport:{width,height:880},isMobile:width<600,hasTouch:width<600,serviceWorkers:sw});
  const p=await c.newPage();
  p.setDefaultTimeout(24000);
  p.on('pageerror',e=>issues.push(e.message.slice(0,100)));
  p.on('response',r=>{if(r.status()>=400)issues.push([r.status(),new URL(r.url()).pathname])});
  p.on('request',req=>{
    const url=new URL(req.url());
    if(!/^https?:$/.test(url.protocol))return;
    if(url.origin!==base.origin)issues.push(url.hostname);
    if(url.pathname==='/api/qike-sync'&&req.method()==='POST'){
      const data=req.postDataJSON(); ops.push(data.op);
      if(/selfcheck|2026-12-29|classroom|qike\.paper|drafts\//.test(req.postData()))issues.push('unexpected plaintext');
    }
  });
  return p;
}
const button=(p,name)=>p.locator('dialog[open]').getByRole('button',{name,exact:true}).click();
const open=p=>p.locator('#qike-cloud-button').click();
try{
  // Serve the unmodified GitHub build at a different, synthetic origin. No
  // actual profile, old service or real backup is touched by the round trip.
  const old=await browser.newPage({serviceWorkers:'block'});
  const legacy='https://legacy.invalid/zsb-study-home/';
  const previous=resolve(repo,'_site');
  await old.route('**/*',route=>{
    const u=new URL(route.request().url());
    if(!u.href.startsWith(legacy))return route.abort();
    const file=resolve(previous,decodeURIComponent(u.pathname.slice('/zsb-study-home/'.length)));
    if(!file.startsWith(previous+sep))return route.abort();
    return route.fulfill({path:file});
  });
  await old.goto(legacy+'study/qike/index.html?panel=backup');
  await old.getByRole('button',{name:'导出学习记录'}).waitFor();
  await old.evaluate(()=>{
    for(const id of QikePaperMerge.keys())localStorage.setItem('qike.paper.selfcheck.v1/'+id,
      JSON.stringify({date:'2026-12-29',next:'2026-12-30',missed:[0]}));
  });
  const pending=old.waitForEvent('download');
  await old.getByRole('button',{name:'导出学习记录'}).click();
  const download=await pending;
  const backup=readFileSync(await download.path());
  const backupKeys=Object.keys(JSON.parse(backup).values);
  console.log('Exported extra keys:',backupKeys.filter(k=>!k.startsWith('paper/selfcheck/')));
  assert.equal(backupKeys.filter(k=>k.startsWith('paper/selfcheck/')).length,107);
  await old.context().close();
  const migrated=await page(390);
  await migrated.goto(app+'index.html?panel=backup');
  const pick=migrated.locator('[aria-label="选择学习记录备份"]');
  await pick.waitFor({state:'attached'});
  await migrated.evaluate(()=>localStorage.setItem('qike.paper.selfcheck.v1/word/1',
    JSON.stringify({date:'2026-12-30',next:null,missed:[]})));
  await pick.setInputFiles({name:'synthetic.json',mimeType:'application/json',buffer:backup});
  await migrated.getByText(/已补入 \d+ 条课堂记录/).first().waitFor();
  assert.equal(await migrated.evaluate(()=>QikePaperMerge.keys().filter(id=>
    JSON.parse(localStorage.getItem('qike.paper.selfcheck.v1/'+id))?.missed?.[0]===0).length),106);
  const preserved=await migrated.evaluate(()=>JSON.parse(localStorage.getItem('qike.paper.selfcheck.v1/word/1')));
  assert.deepEqual(preserved.missed,[]);
  await migrated.context().close();
  console.log('Old origin export and new origin import: 106 restored, 1 local edit preserved');
  const desktop=await page(1366),phone=await page(390);
  await phone.goto(root+'search.html?q='+encodeURIComponent('极限与连续'));
  const hit=phone.locator('.srch-item').filter({hasText:'数列极限'}).first();
  await hit.waitFor();
  assert((await hit.getAttribute('href')).includes('#/review/math/12/point/1'));
  await hit.click();
  await phone.locator('.cb-picked').waitFor();
  assert.equal(await phone.locator('.cb-picked>p').first().isVisible(),false);
  console.log('Search, deep link and hidden answers passed');
  await desktop.goto(root+'c/index.html');
  const card=desktop.locator('.v1-videos[data-release="published"]').first();
  await card.evaluate(el=>el.open=true);
  await card.locator('li[data-asset] button').first().click();
  const video=card.locator('video').first();
  await video.evaluate(v=>{v.muted=true;v.load()});
  await desktop.waitForFunction(()=>[...document.querySelectorAll('.v1-videos video')].some(v=>v.readyState>=1));
  const src=await video.evaluate(async v=>{v.muted=true;await v.play();v.currentTime=12;return v.currentSrc});
  assert(src.startsWith(root+'media-library/'));
  await desktop.waitForFunction(()=>[...document.querySelectorAll('.v1-videos video')].some(v=>v.currentTime>12&&!v.seeking));
  console.log('Published video playing and seeking on same origin');
  await desktop.goto(app+'index.html#/review/math/12/point/2');
  await desktop.locator('.cb-picked summary').first().click();
  await desktop.locator('.cb-picked .rc-toggle').first().click();
  await desktop.evaluate(()=>localStorage.setItem('qike.paper.selfcheck.v1/word/1',
    JSON.stringify({date:'2026-12-29',next:'2026-12-30',missed:[1]})));
  await desktop.goto(app+'index.html#/home');
  await open(desktop);
  assert.deepEqual(ops,[]);
  await button(desktop,'开启云同步');
  assert((await desktop.locator('#qike-cloud').innerText()).includes('Cloudflare D1'));
  await button(desktop,'创建并显示二维码');
  await desktop.locator('.ck-qr').waitFor();
  const code=await desktop.locator('.ck-code').textContent();
  assert(code.length===22);
  await phone.goto(app+'#pair='+code);
  await button(phone,'确认配对并合并');
  assert(!phone.url().includes(code));
  await phone.waitForFunction(()=>!!localStorage.getItem('qike.paper.selfcheck.v1/word/1'));
  const capture=()=>phone.evaluate(()=>QikeRecords.connect(localStorage,ExamCore,studyShelf).capture().values);
  const remote=await capture();
  assert.equal(remote['drafts/12/recall-2'],'retry');
  assert.deepEqual(remote['paper/selfcheck/word/1'].missed,[1]);
  await phone.reload();
  await phone.waitForFunction(()=>window.QikeCloud?.connected());
  assert.equal((await capture())['drafts/12/recall-2'],'retry');
  await phone.goto(root+'study/originals/index.html#train/word/1/write/learn');
  await open(phone);
  await phone.locator('dialog[open] .ck-summary').waitFor();
  assert(ops.includes('claim')&&ops.includes('create')&&ops.includes('read'));
  console.log('No pre-opt-in sync, code pairing, classroom retry, Word missed step, reopen and practice sync passed');
  const offline=await page(390,'allow');
  await offline.goto(root);
  await offline.waitForFunction(()=>navigator.serviceWorker.controller!==null,null,{timeout:45000});
  await offline.reload();
  await offline.context().setOffline(true);
  await offline.reload({waitUntil:'domcontentloaded'});
  assert((await offline.title()).length>0);
  await offline.context().setOffline(false);
  console.log('Offline reload passed');
  assert.deepEqual(issues,[]);
  writeFileSync(join(stage,local?'browser-local.json':'browser-preview.json'),JSON.stringify({summary,url:root,date:new Date(),ops,issues},null,2));
} catch(e) {
  console.error('Browser failures',issues.slice(0,8),'ops',ops);
  throw Error(String(e).replace(/#pair=[\w-]+/g,'#pair=[redacted]').slice(0,500));
} finally {await browser.close()}
