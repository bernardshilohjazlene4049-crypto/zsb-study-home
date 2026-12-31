// Encrypted objects only. Never log request bodies, authorization headers or blob names.
import { createHash } from 'node:crypto';

const githubOrigin = 'https://bernardshilohjazlene4049-crypto.github.io';
const limit = 4500000;
const lifetime = 300;
const fields = new Map([
  ['read', ['known']], ['create', ['box']], ['save', ['rev','box']],
  ['retire', ['rev']], ['offer', ['box']], ['claim', []], ['cancel', []], ['status', []]
]);
const envelope = /^1\.[\w-]{16}\.[\w-]{24,}$/;
const version = n => Number.isSafeInteger(n) && n > 0 && n < Number.MAX_SAFE_INTEGER;
const objectKey = (kind, token) => kind + '/' + createHash('sha256')
  .update('qike-sync-v1/' + kind + '/' + token).digest('hex');

function valid(data) {
  if (!data || typeof data !== 'object' || !fields.has(data.op)) return false;
  const keys = fields.get(data.op);
  return Object.keys(data).length === keys.length + 1 && keys.every(k => {
    if (k === 'box') return typeof data.box === 'string' &&
      data.box.length <= (data.op === 'offer' ? 1024 : limit - 128) && envelope.test(data.box);
    return version(data[k]) || (k === 'known' && data[k] === 0);
  });
}

export async function handle(request, getStore, now = Date.now, origin = githubOrigin) {
  const headers = {
    'vary':'Origin', 'cache-control':'private, no-store', 'content-type':'application/json; charset=utf-8',
    'x-content-type-options':'nosniff', 'referrer-policy':'no-referrer'
  };
  const reply = (code, data) => new Response(code === 204 ? null : JSON.stringify(data || {code}), {status:code,headers});
  const from = request.headers.get('origin');
  if (new URL(request.url).search) return reply(400);
  if (from && from !== origin) return reply(403);
  if (from === origin) headers['access-control-allow-origin'] = origin;
  if (request.method === 'GET') return reply(200,{service:'qike-sync',version:1});
  if (from !== origin) return reply(403);
  if (request.method === 'OPTIONS') {
    headers['access-control-allow-methods']='POST, OPTIONS';
    headers['access-control-allow-headers']='authorization, content-type';
    headers['access-control-max-age']='600';
    return reply(204);
  }
  if (request.method !== 'POST') return reply(405);
  const auth = /^Bearer ([\w-]{43})$/.exec(request.headers.get('authorization') || '');
  if (!auth) return reply(401);
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) return reply(415);
  // Drain small overruns before replying so a rejected upload does not reset the
  // client's connection. Avoid allocating an unbounded body on chunked requests.
  if (Number(request.headers.get('content-length')) > limit+65536) return reply(413);
  let input;
  try {
    const reader = request.body?.getReader();
    if (!reader) return reply(400);
    let length = 0, text = '';
    const decoder = new TextDecoder('utf-8',{fatal:true});
    for (;;) {
      const {value,done} = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > limit+65536) {await reader.cancel().catch(()=>{});return reply(413)}
      if (length <= limit) text += decoder.decode(value,{stream:true});
    }
    if (length > limit) return reply(413);
    input = JSON.parse(text+decoder.decode());
    if (!valid(input)) return reply(400);
  } catch { return reply(400) }

  const {op,rev,known,box} = input;
  const pair = op === 'offer' || op === 'claim' || op === 'cancel' || op === 'status';
  const id = objectKey(pair ? 'pair' : 'vault', auth[1]);
  try {
    const store = getStore();
    if (op === 'offer' || op === 'create') {
      const first = pair ? {box,expires:now()+lifetime*1000} : {box,rev:1};
      const {modified} = await store.setJSON(id, first, {onlyIfNew:true});
      if (!modified) return reply(409);
      return reply(200, pair ? {ttl:lifetime} : {rev:1});
    }
    const entry = await store.getWithMetadata(id, {type:'json',consistency:'strong'});
    if (op === 'status') return reply(200,{active:!!(entry?.data?.box && entry.data.expires>now())});
    if (!entry) return reply(pair ? 410 : 404);
    const {etag,data} = entry;
    if (!etag || !data) return reply(503);
    if (data.closed) return reply(410);
    if (pair) {
      // Only the request that consumes this exact ETag may see the sealed key.
      const {modified} = await store.setJSON(id, {closed:true}, {onlyIfMatch:etag});
      if (!modified || !(data.expires > now())) return reply(410);
      return reply(200, op === 'cancel' ? {cancelled:true} : {box:data.box});
    }
    if (!version(data.rev) || !data.box) return reply(503);
    if (op === 'read') return reply(200, known === data.rev ? {rev:known,same:true} : {rev:data.rev,box:data.box});
    if (rev !== data.rev || !version(rev+1)) return reply(409);
    const next = op === 'retire' ? {closed:true} : {rev:rev+1,box};
    const {modified} = await store.setJSON(id,next,{onlyIfMatch:etag});
    if (!modified) return reply(409);
    return reply(200, op === 'retire' ? {closed:true} : {rev:next.rev});
  } catch {
    // Deliberately do not expose storage errors or misinterpret an outage as a missing record.
    return reply(503);
  }
}
