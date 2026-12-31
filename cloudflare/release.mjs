import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {readFileSync as read, lstatSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
export const dir=dirname(fileURLToPath(import.meta.url)),repo=dirname(dir),root=join(repo,'_site-cloudflare');
const release=read(join(root,'current'),'utf8');
assert.match(release,/^release-[a-zA-Z0-9_-]+$/);
export const stage=join(root,release),pages=join(stage,'public');
export const {summary,objects,media,files,html}=JSON.parse(read(join(stage,'manifest.json'),'utf8'));
export const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
export function source(sha){
  const name=objects[sha].file;
  assert(/^(_site\/|_site-cloudflare\/library\/[0-9a-f]{40,64}$|lesson-plates\/|study\/qike\/练习素材\/office16\/)/.test(name)&&!name.includes('..')&&!name.includes('\\'));
  const path=join(repo,name);
  assert(lstatSync(path).isFile() && hash(read(path))===sha, 'Unexpected media change: '+name);
  return path;
}
export async function pool(list, fn, count=4){
  let i=0;
  await Promise.all(Array.from({length:count},async()=>{
    while(i<list.length) await fn(list[i++]);
  }));
}
