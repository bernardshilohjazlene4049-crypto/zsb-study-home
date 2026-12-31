// Only the pinned, previously published files. The cache never becomes a public directory.
import {readFileSync as read, existsSync, mkdirSync,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
import {join,dirname} from 'node:path';
import assert from 'node:assert/strict';
const dir=dirname(fileURLToPath(import.meta.url));
export const sources=JSON.parse(read(join(dir,'sources.json'),'utf8'));
export const cache=join(dirname(dir),'_site-cloudflare','library');
export function verified(key,bytes) {
  const [len,sum]=sources[key];
  assert.equal(bytes.length,len,key);
  const git=sum.length===40;
  const hasher=createHash(git?'sha1':'sha256');
  if(git) hasher.update('blob '+len+'\0');
  assert.equal(hasher.update(bytes).digest('hex'),sum,key);
  return bytes;
}
async function ensure(key){
  assert(/^media-library\/(videos-v1|videos-c-v2|videos-gs45-v1|excel\/videos)\/[\w.-]+\.(mp4|vtt)$/.test(key));
  const [size,sum]=sources[key];
  const file=join(cache,sum);
  if(existsSync(file))return void verified(key,read(file));
  const remote=key.startsWith('media-library/excel/')?
    'https://bernardshilohjazlene4049-crypto.github.io/zsb-excel-videos/'+key.slice('media-library/excel/'.length):
    'https://github.com/bernardshilohjazlene4049-crypto/zsb-study-home/releases/download/'+key.slice('media-library/'.length);
  const {stdout}=await promisify(execFile)('curl',['-fsSL','--proto','=https','--proto-redir','=https','--max-filesize',String(size),'--max-time','120','--retry','2',remote],{encoding:'buffer',maxBuffer:size+4096});
  write(file,verified(key,stdout),{flag:'wx'});
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  mkdirSync(cache,{recursive:true});
  const queue=Object.keys(sources);
  await Promise.all(Array.from({length:3},async()=>{while(queue.length) await ensure(queue.pop())}));
  console.log('Verified external files:',Object.keys(sources).length);
}
