import {handle} from '../tools/qike-sync/lib/service.mjs';
import {store, allow} from './store.mjs';
import media from 'virtual:media';

const failure = status => new Response(null,{status,headers:{'Cache-Control':'no-store'}});
function interval(value, size) {
  if (!value) return null;
  const match = /^bytes=(\d*)-(\d*)$/i.exec(value.trim());
  if (!match || !size) return false;
  const [,a,b] = match;
  const offset = a ? Number(a) : Math.max(0,size-Number(b));
  const last = a && b ? Math.min(size-1, Number(b)) : size-1;
  if (!Number.isSafeInteger(offset) || offset>last) return false;
  return {offset,length:last-offset+1};
}
async function asset(req, env, key, file) {
  if (!['GET','HEAD'].includes(req.method)) return failure(405);
  const [hash, size, mime] = file;
  const etag = '"'+hash+'"';
  const headers = new Headers({
    'content-type':mime,'cache-control':'public, max-age=0, must-revalidate',
    'accept-ranges':'bytes',etag,'x-content-type-options':'nosniff'
  });
  if (/\.(?:docx|xlsx|pptx)$/i.test(key))
    headers.set('content-disposition',"attachment; filename*=UTF-8''"+encodeURIComponent(key.split('/').pop()));
  const none = req.headers.get('if-none-match') || '';
  if (none==='*' || none.split(',').some(x=>x.trim().replace(/^W\//,'')===etag))
    return new Response(null,{status:304,headers});
  const ifRange = req.headers.get('if-range');
  const range = req.method==='GET' && (!ifRange || ifRange===etag) ?
    interval(req.headers.get('range'),size) : null;
  if (range===false) {
    headers.set('content-range','bytes */'+size);
    return new Response(null,{status:416,headers});
  }
  const obj = req.method==='HEAD' ? await env.MEDIA.head('v1/'+hash) :
    await env.MEDIA.get('v1/'+hash,range ? {range} : {});
  if (!obj || obj.size!==size) return failure(503);
  headers.set('content-length',String(range ? range.length : size));
  if(range) headers.set('content-range','bytes '+range.offset+'-'+(range.offset+range.length-1)+'/'+size);
  return new Response(req.method==='HEAD'?null:obj.body, {status:range?206:200,headers});
}
export default {
  async fetch(request,env) {
    const url = new URL(request.url);
    try {
      if(url.pathname==='/api/qike-sync') {
        const from = request.headers.get('origin');
        if(from && from!==url.origin) return failure(403);
        if(!env.SYNC) return failure(503);
        if(request.method==='POST') {
          if(!from) return failure(403);
          if(!(await allow(env.SYNC,request))) return failure(429);
        }
        return await handle(request,()=>store(env.SYNC),Date.now,url.origin);
      }
      let path;
      try {path=decodeURIComponent(url.pathname.slice(1))} catch {return failure(400)}
      if(Object.hasOwn(media,path)) return await asset(request,env,path,media[path]);
      // Preserve legacy .html locations, including search anchors and paired links.
      if (path.endsWith('.html')) {
        url.pathname = url.pathname.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '');
        return env.ASSETS.fetch(new Request(url, request));
      }
      return env.ASSETS.fetch(request);
    } catch { return failure(503) }
  }
};
