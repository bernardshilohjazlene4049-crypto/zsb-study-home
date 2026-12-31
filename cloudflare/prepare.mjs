import {build} from 'esbuild';
import {sources,cache,verified} from './library.mjs';
import {readFileSync as read, writeFileSync as write, readdirSync, mkdirSync, lstatSync, mkdtempSync, renameSync, existsSync} from 'node:fs';
import {dirname,extname,join,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const dir = dirname(fileURLToPath(import.meta.url)), repo=dirname(dir);
const src=join(repo,'_site'),out=join(repo,'_site-cloudflare');
const git=(...args)=>execFileSync('git',args,{cwd:repo,encoding:'utf8',maxBuffer:8000000}).trim();
const allowed=new Set(git('ls-files','-z').split('\0'));
const hash=b=>createHash('sha256').update(b).digest('hex');
const head=git('rev-parse','HEAD');
const sw=read(join(src,'sw.js'),'utf8');
assert(sw.includes('const VERSION = "'+head.slice(0,12)+'";'),'Rebuild GitHub _site at current HEAD first');
const shell=new Set(JSON.parse(sw.match(/const PRECACHE = (.*);/)[1]));
assert(existsSync(join(src,'pagefind/pagefind.js')));
mkdirSync(out,{recursive:true});
for(const d of [src,out]) assert(lstatSync(d).isDirectory()&&!lstatSync(d).isSymbolicLink());
const staging=mkdtempSync(join(out,'release-')), pages=join(staging,'public');
const office='study/qike/练习素材/office16/';
const gh='https://bernardshilohjazlene4049-crypto.github.io/zsb-study-home/';
const releaseURL='https://github.com/bernardshilohjazlene4049-crypto/zsb-study-home/releases/download/';
const excelURL='https://bernardshilohjazlene4049-crypto.github.io/zsb-excel-videos/';
const project=process.env.CF_PAGES_NAME || 'zsb-study-home';
assert(/^[a-z0-9][a-z0-9-]{0,54}$/.test(project));
const base='https://'+project+'.pages.dev/';
const mime={mp4:'video/mp4',mp3:'audio/mpeg',webp:'image/webp',gif:'image/gif',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',pdf:'application/pdf',
  docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'};
const media={}, objects={}, files={}, html={};
const paths=readdirSync(src,{recursive:true,withFileTypes:true});
const templates=JSON.parse(read(join(src,office,'manifest.json'),'utf8'));
assert.equal(templates.length,13);
function addFile(key,data) {
  assert(!Object.hasOwn(files,key));
  const target=join(pages,key);
  mkdirSync(dirname(target),{recursive:true});
  write(target,data);
  assert(data.length<25*1024*1024);
  files[key]=[hash(data),data.length];
}
function putMedia(key,path,bytes){
  const sha=hash(bytes);
  const type=mime[extname(key).toLowerCase().slice(1)];
  assert(type&&bytes.length>0&&!Object.hasOwn(media,key));
  media[key]=[sha,bytes.length,type];
  objects[sha]??={file:relative(repo,path).replaceAll('\\','/'),size:bytes.length};
}
for(const [key,[,digest]] of Object.entries(sources)) {
  const path=join(cache,digest);
  const bytes=verified(key,read(path));
  if(key.endsWith('.vtt')) addFile(key,bytes);
  else putMedia(key,path,bytes);
}
for(const key of allowed) {
  if(!/^lesson-plates\/[a-f0-9]{20}\.png$/.test(key)) continue;
  const path=join(repo,key);
  assert(lstatSync(path).isFile());
  const bytes=read(path);
  assert.equal(hash(bytes).slice(0,20),key.split('/')[1].slice(0,20));
  putMedia(key,path,bytes);
}
for(const {file} of templates) {
  const key=office+file;
  assert(allowed.has(key)&&!file.includes('/')&&!file.includes('\\'));
  const path=join(repo,key);
  assert(lstatSync(path).isFile());
  putMedia(key,path,read(path));
}
function replace(s,old,value) {
  assert(s.includes(old),'Source changed, review migration of '+old.slice(0,58));
  return s.replace(old,value);
}
for(const entry of paths){
  assert(!entry.isSymbolicLink());
  if(!entry.isFile())continue;
  const path=join(entry.parentPath,entry.name);
  const key=relative(src,path).replaceAll('\\','/');
  if(key==='.nojekyll')continue;
  assert(allowed.has(key)||key==='data/search-index.json'||/^data\/topic-cards-(computer_basics|c_language|english|math|network|web_design)\.json$/.test(key)||key.startsWith('pagefind/'),'Extra file: '+key);
  assert(!/^(?:tools|tests|docs|cloudflare|node_modules|\.github|shots)\//.test(key)&&!/(?:^|\/)\.|\.env|\.log$/.test(key),'Non-public file '+key);
  const ext=extname(key).slice(1).toLowerCase();
  let data=read(path);
  if(mime[ext]&&!shell.has(key)&&!/^assets\/(?:icons|og)\//.test(key)){
    putMedia(key,path,data);continue;
  }
  if(['html','xml','txt','js'].includes(ext)){
    let s=data.toString('utf8');
    if(key==='assets/js/videos-v1.js'){
      s=replace(s,'const downloadBase = section.dataset.downloadBase || script.dataset.downloadBase;',
        'const downloadBase = new URL(section.dataset.downloadBase || script.dataset.downloadBase,site).href;');
    } else if(key==='study/qike/chapter-media.js') {
      s=replace(s,"'https://github.com/' + project + '/releases/download/'","'/media-library/'");
      s=replace(s,"'https://' + owner + '.github.io/zsb-excel-videos/videos/'","'/media-library/excel/videos/'");
      s=replace(s,"'https://raw.githubusercontent.com/' + project + '/main/'","'/'");
    } else if(key==='study/qike/computer-records.js'){
      s=replace(s,"'"+excelURL+"'","'/media-library/excel/'");
    } else if (key==='study/qike/sync-config.js') {
      s="window.QIKE_SYNC_URL = location.origin + '/api/qike-sync';\n";
    } else if(key==='study/qike/sync.js') {
      const line=s.split('\n').find(x=>x.includes('netlify') && x.includes("fail('CONFIG')"));
      assert(line);
      s=replace(s,line,"    if (!location.origin || !window.isSecureContext || url !== location.origin + '/api/qike-sync') fail('CONFIG');");
    } else if(key==='study/qike/sync-ui.js') {
      s=replace(s,"const site='"+gh+"study/qike/';","const site=location.origin+'/study/qike/';");
      s=replace(s,'当前仅保存在本机。在常用设备上开启一次，另一台用相机扫码连接。',
        '新站和旧站的记录分开保存。换站前，请在旧站导出学习记录，在这里用「文件备份与导入」核对导入。新站开启同步后，再扫码配对另一台设备。');
      s=replace(s,'使用原设备保存的恢复密钥连接旧空间。','仅使用本云站生成的恢复密钥。原 GitHub 站的密钥请在原站使用。');
    } else if(key==='study/originals/paper-cloud.js'){
      s=replace(s,"const site='"+gh+"';","const site=location.origin+'/';");
      s=replace(s,"location.pathname.startsWith('/zsb-study-home/')","window.isSecureContext && location.pathname.startsWith('/study/originals/')");
    } else if(key===office+'index.html'){
      let links=0;
      s=s.replace(/href="https:\/\/raw\.githubusercontent\.com\/[^"]+\/office16\/([^"]+)"/g,(_,name)=>{
        const file=decodeURIComponent(name);
        assert(Object.hasOwn(media,office+file)); links++;
        return 'href="'+encodeURIComponent(file)+'"';
      });
      assert.equal(links,templates.length);
    } else if(key==='404.html') {
      s=replace(s,'<base href="/zsb-study-home/">','<base href="/">');
    }
    s=s.replaceAll(releaseURL,'/media-library/').replaceAll(excelURL+'videos/','/media-library/excel/videos/');
    if(key==='study/originals/index.html'){
      s=replace(s,"connect-src 'self' https://qike-sync-d3c7edd94d.netlify.app/.netlify/functions/qike-sync","connect-src 'self'");
    }
    if(key==='study/qike/sync-ui.js'||key==='study/qike/使用说明.html'||key==='study/originals/paper-cloud.js'){
      s=s.replaceAll('Netlify','Cloudflare D1');
    }
    if(ext!=='js')s=s.replaceAll(gh,base);
    assert(!s.includes('qike-sync-d3c7edd94d.netlify.app'),key);
    data=Buffer.from(s);
    if(ext==='html')html[key]=hash(data);
  }
  addFile(key,data);
}
const codes=await build({
  entryPoints:[join(dir,'worker.mjs')],format:'esm',bundle:true,platform:'neutral',target:'es2022',write:false,
  external:['node:crypto'],plugins:[{name:'media',setup(b){
    b.onResolve({filter:/^virtual:media$/},()=>({path:'media',namespace:'qike'}));
    b.onLoad({filter:/.*/,namespace:'qike'},()=>({contents:JSON.stringify(media),loader:'json'}));
  }}]
});
addFile('_worker.js',codes.outputFiles[0].contents);
const routes={version:1,include:['/api/*','/*.html',...Object.keys(mime).map(x=>'/*.'+x)],exclude:['/assets/icons/*','/assets/og/*']};
addFile('_routes.json',Buffer.from(JSON.stringify(routes)));
const sum=obj=>Object.values(obj).reduce((n,x)=>n+x[1],0);
const summary={head,project,pages:Object.keys(files).length,html:Object.keys(html).length,pagesBytes:sum(files),mapped:Object.keys(media).length,objects:Object.keys(objects).length,r2Bytes:Object.values(objects).reduce((n,x)=>n+x.size,0),videos:Object.keys(media).filter(x=>x.endsWith('.mp4')).length,office:templates.length};
assert(summary.videos>=468&&summary.html>=183&&files['index.html']&&summary.pages<20000);
assert.equal(Object.keys(media).filter(p=>p.startsWith('lesson-plates/')).length,42);
write(join(staging,'manifest.json'),JSON.stringify({summary,files,media,objects,html},null,2));
write(join(out,'pending'),staging.split(/[\\/]/).pop());
renameSync(join(out,'pending'),join(out,'current'));
console.log(summary,staging);
