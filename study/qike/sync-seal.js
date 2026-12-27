/* Web Crypto for the opt-in study vault. Only derived request tokens and sealed
   objects leave this browser. Context strings and the revision are authenticated. */
(function(root){
  'use strict';
  const utf8 = new TextEncoder();
  const maxBytes = 8 * 1024 * 1024 - 2048; // also fits the existing JSON importer
  const label = s => utf8.encode('qike-sync/v1/' + s);
  const bytes = n => crypto.getRandomValues(new Uint8Array(n));
  const sizeError = () => Object.assign(new Error('size'), {code:'SIZE'});
  function encode(a) {
    let binary = '';
    for (let i=0; i<a.length; i+=16384) binary += String.fromCharCode(...a.subarray(i,i+16384));
    return btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  }
  function decode(s) {
    if (typeof s !== 'string' || !/^[\w-]+$/.test(s) || s.length > 12000000) throw Error('format');
    const binary = atob(s.replace(/-/g,'+').replace(/_/g,'/'));
    const output = new Uint8Array(binary.length);
    for(let i=0; i<output.length; ++i) output[i] = binary.charCodeAt(i);
    if (encode(output) !== s) throw Error('encoding');
    return output;
  }
  const create = kind => encode(bytes(kind === 'pair' ? 16 : 32));
  const device = () => crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  async function keys(secret, purpose = 'vault') {
    const raw = decode(secret);
    if (raw.length !== (purpose === 'pair' ? 16 : 32)) throw Error('key length');
    const rootKey = await crypto.subtle.importKey('raw',raw,'HKDF',false,['deriveKey','deriveBits']);
    const args = usage => ({name:'HKDF',hash:'SHA-256',salt:label('salt'),info:label(purpose+'/'+usage)});
    const key = await crypto.subtle.deriveKey(args('cipher'),rootKey,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
    const token = encode(new Uint8Array(await crypto.subtle.deriveBits(args('request'),rootKey,256)));
    return {key,token};
  }
  async function transform(input, codec) {
    const reader = new Blob([input]).stream().pipeThrough(codec).getReader();
    const chunks = [];
    let total = 0;
    for(;;) {
      const {value,done} = await reader.read();
      if(done) break;
      total += value.length;
      if(total > maxBytes) { await reader.cancel(); throw sizeError(); }
      chunks.push(value);
    }
    const result = new Uint8Array(total);
    let at = 0;
    for (const q of chunks) {result.set(q,at); at += q.length;}
    return result;
  }
  const params = (context,iv) => ({name:'AES-GCM',iv,tagLength:128,additionalData:label(context)});
  async function wrap(key, context, value) {
    const plain = utf8.encode(JSON.stringify(value));
    if (plain.length > maxBytes) throw sizeError();
    const gzip = plain.length > 8192 && typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';
    const body = gzip ? await transform(plain,new CompressionStream('gzip')) : plain;
    const packet = new Uint8Array(body.length+1), iv = bytes(12);
    packet[0] = Number(gzip);
    packet.set(body,1);
    const sealed = await crypto.subtle.encrypt(params(context,iv),key,packet);
    return '1.' + encode(iv) + '.' + encode(new Uint8Array(sealed));
  }
  async function open(key, context, box) {
    if (typeof box !== 'string' || box.length > 12000000 || !/^1\.[\w-]{16}\.[\w-]+$/.test(box)) throw Error('box');
    const [,iv,data] = box.split('.');
    const packet = new Uint8Array(await crypto.subtle.decrypt(params(context,decode(iv)),key,decode(data)));
    if (packet[0] > 1 || packet.length < 2 || packet.length > maxBytes+1) throw Error('version');
    let body = packet.subarray(1);
    if (packet[0]) {
      if (typeof DecompressionStream !== 'function') throw Object.assign(Error('gzip'),{code:'UPGRADE'});
      body = await transform(body,new DecompressionStream('gzip'));
    }
    return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(body), (k,v) => {
      if (k === '__proto__' || k === 'prototype' || k === 'constructor') throw Error('unsafe');
      return v;
    });
  }
  root.QikeSeal = Object.freeze({create,keys,wrap,open,device});
})(typeof window === 'undefined' ? globalThis : window);
