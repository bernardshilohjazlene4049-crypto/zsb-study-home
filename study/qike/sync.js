/* Pairs two browsers without an account. No network request before opt-in.
   Each write has an expected revision, and each local checkpoint has a CAS tag. */
(function(root){
  'use strict';
  const fail=code=>{throw Object.assign(Error(code),{code})};
  const knownError=e=>{if(typeof e?.code==='string')throw e;fail('FORMAT')};
  function transport(url,fetcher=fetch){
    if (!/^https:\/\/[a-z0-9][a-z0-9-]{0,62}\.netlify\.app\/\.netlify\/functions\/qike-sync$/.test(url)) fail('CONFIG');
    return async (token,data)=>{
      if(data.box?.length>4499872)fail('SIZE');
      const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),22000);
      try{
        const result=await fetcher(url,{
          method:'POST', credentials:'omit', cache:'no-store', referrerPolicy:'no-referrer', redirect:'error',
          signal:ctrl.signal, headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},
          body:JSON.stringify(data)
        });
        if(!result.ok){
          if([404,410].includes(result.status)&&['claim','cancel'].includes(data.op))fail('PAIR');
          fail(({401:'REFUSED',403:'REFUSED',404:'MISSING',409:'CONCURRENT',410:'RETIRED',
            413:'SIZE',429:'LIMIT'})[result.status] || 'SERVER');
        }
        const json=await result.json();
        if(!json || typeof json!=='object')fail('SERVER');
        return json;
      }catch(e){if(typeof e?.code==='string')throw e;fail('NETWORK')}
      finally{clearTimeout(timer)}
    };
  }
  async function storage(){
    const db=await new Promise((ok,no)=>{
      const req=indexedDB.open('qike-study-sync-v1',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('session');
      req.onerror=req.onblocked=()=>no(Error('storage'));
      req.onsuccess=()=>ok(req.result);
    });
    db.onversionchange=()=>db.close();
    function transact(mode,row,tag){
      return new Promise((resolve,reject)=>{
        const tx=db.transaction('session',mode), table=tx.objectStore('session');
        let previous,stale=false;
        const read=table.get('active');
        read.onsuccess=()=>{
          previous=read.result;
          if(mode==='readonly')return;
          if(previous?.tag!==tag){stale=true;tx.abort();return}
          if(row)table.put(row,'active');else table.delete('active');
        };
        tx.oncomplete=()=>resolve(previous);
        tx.onabort=()=>reject(Object.assign(Error('storage'),{code:stale?'TAB':'STORAGE'}));
      });
    }
    return {load:()=>transact('readonly'),write:(next,tag)=>transact('readwrite',next,tag)};
  }
  async function start({store,records,send,canApply=()=>true,onApply=()=>{}}){
    const seal=root.QikeSeal,recordsApi=root.QikeRecords;
    let state=await store.load(), sessionKey, lastConflict;
    // A companion training tab can advance the same checkpoint. Only follow
    // an intact, newer tag in this very pairing, never a replacement vault.
    async function refreshTab(){
      const next=await store.load();
      if(next?.tag===state?.tag)return;
      if(!state?.rev||!next?.rev||next.rev<state.rev||!state.secret||
         state.secret!==next.secret||state.prepared||next.prepared||next.initial||!next.base)fail('TAB');
      state=next;lastConflict=null;
    }
    // An already-open but unpaired tab may have missed the browser's first
    // completed pairing. Never switch an existing session, accept an unfinished
    // checkpoint or send a request from this read-only check.
    async function followPairing(){
      if(state)return false;
      const next=await store.load();
      if(state||!next?.rev||!next.secret||!next.device||!next.base||!next.tag||
         next.initial||next.prepared)return false;
      state=next;sessionKey=null;lastConflict=null;
      return true;
    }
    async function checkTab(){
      if((await store.load())?.tag!==state?.tag)fail('TAB');
    }
    async function put(changes){
      const row=changes?{...state,...changes,tag:seal.create('pair')}:null;
      try{await store.write(row,state?.tag)}
      catch(e){if(e.code==='TAB')throw e;fail('STORAGE')}
      state=row;
    }
    const info=()=>({connected:!!state,rev:state?.rev||0,when:state?.when||0,prepared:!!state?.prepared,
      copies:(state?.copies||[]).map(({at,protectedCopy})=>({at,protectedCopy}))});
    async function recovery(){
      if(!state)fail('OFF');
      return seal.open(state.device,'device',state.secret);
    }
    async function auth(){
      if(!sessionKey)sessionKey=await seal.keys(await recovery());
      return sessionKey;
    }
    async function reserve(secret,initial){
      const device=await seal.device();
      const sealed=await seal.wrap(device,'device',secret);
      await put({device,secret:sealed,rev:0,when:0,base:null,initial,copies:[],prepared:false});
      // Make sure this browser can persist and restore a non-extractable CryptoKey.
      const saved=await store.load();
      if(saved?.tag!==state.tag || await seal.open(saved.device,'device',saved.secret)!==secret)fail('STORAGE');
      sessionKey=await seal.keys(secret);
    }
    async function decode(key,n,box){
      try{return records.validate(await seal.open(key,'vault/'+n,box))}
      catch(e){knownError(e)}
    }
    async function remote(keys,n){
      const reply=await send(keys.token,{op:'read',known:n});
      if(!Number.isSafeInteger(reply.rev)||reply.rev<1||reply.rev<n||
        (reply.same && (!n||reply.rev!==n)) || (!reply.same && !reply.box))fail('FORMAT');
      return {rev:reply.rev,box:reply.same?state.base:reply.box};
    }
    async function create(){
      if(state)fail('ALREADY');
      const first=records.capture(), secret=seal.create(), keys=await seal.keys(secret);
      const initial=await seal.wrap(keys.key,'vault/1',first);
      if(initial.length>4499872)fail('SIZE');
      await reserve(secret,initial);
      return sync();
    }
    async function join(input,kind){
      if(state)fail('ALREADY');
      records.capture();await checkTab();
      let secret=input;
      if(kind==='pair'){
        let pair;
        try{pair=await seal.keys(input,'pair')}catch{fail('PAIR')}
        const reply=await send(pair.token,{op:'claim'});
        try{secret=await seal.open(pair.key,'pair',reply.box)}catch{fail('PAIR')}
      }
      let keys;
      try{keys=await seal.keys(secret)}catch{fail('KEY')}
      const value=await remote(keys,0);
      await decode(keys.key,value.rev,value.box);
      await reserve(secret,null);
      return sync();
    }
    async function offer(){
      if(!state?.rev)fail('OFF');
      await refreshTab();
      const code=seal.create('pair'), pair=await seal.keys(code,'pair');
      const box=await seal.wrap(pair.key,'pair',await recovery());
      const offered=await send(pair.token,{op:'offer',box});
      if(offered.ttl!==300)fail('SERVER');
      return {code,ttl:offered.ttl};
    }
    async function offered(code){
      const pair=await seal.keys(code,'pair');
      const status=await send(pair.token,{op:'status'});
      return status.active===true;
    }
    async function cancel(code){
      const pair=await seal.keys(code,'pair');
      try{await send(pair.token,{op:'cancel'})}catch(e){if(e.code!=='PAIR')throw e}
    }
    async function forget(){
      await put(null);sessionKey=null;lastConflict=null;
    }
    async function retire(){
      if(!state?.rev)fail('OFF');
      await checkTab();
      const keys=await auth();
      const reply=await send(keys.token,{op:'retire',rev:state.rev});
      if(reply.closed!==true)fail('SERVER');
      await forget();
    }
    async function backup(index,side){
      const item=state?.copies[index];
      if(!item)fail('OFF');
      if(side==='local') return records.validate(await seal.open(state.device,'checkpoint',item.local));
      const {key}=await auth();
      return decode(key,item.rev,item.remote);
    }
    async function checkpoint(before,incoming,protectedCopy,prepared){
      const entry={at:Date.now(),protectedCopy,local:await seal.wrap(state.device,'checkpoint',before),
        rev:incoming.rev,remote:incoming.box};
      // Keep the most recent normal import and three protected conflict pairs.
      const keep=[entry,...state.copies];
      const normal=keep.find(x=>!x.protectedCopy);
      const copies=keep.filter(x=>x.protectedCopy).slice(0,3);
      if(normal)copies.push(normal);
      copies.sort((a,b)=>b.at-a.at);
      await put({copies,prepared});
    }
    async function resume(){
      if(state?.prepared)await put({prepared:false});
      return sync();
    }
    async function sync(choices){
      if(!state)fail('OFF');
      if(state.prepared)fail('INTERRUPTED');
      await refreshTab();
      const keys=await auth(), {key,token}=keys;
      if(state.initial){
        await checkTab();
        const initial=state.initial;
        try{
          const reply=await send(token,{op:'create',box:initial});
          if(reply.rev!==1)fail('SERVER');
        }catch(e){
          // A lost response after a successful creation is safe to retry.
          if(e.code!=='CONCURRENT')throw e;
          const created=await remote(keys,0);
          if(created.rev!==1 || created.box!==initial)fail('CONCURRENT');
        }
        await put({rev:1,base:initial,initial:null,when:Date.now()});
        if(recordsApi.equal(records.capture(),await decode(key,1,initial)))return {status:'synced'};
      }
      const base=state.base?await decode(key,state.rev,state.base):null;
      for(let attempt=0;attempt<3;attempt++){
        const incoming=await remote(keys,state.rev);
        const remoteDoc=incoming.box===state.base?base:await decode(key,incoming.rev,incoming.box);
        if(!remoteDoc)fail('FORMAT');
        const before=records.capture();
        const validChoices=choices && lastConflict && incoming.rev===lastConflict.rev &&
          recordsApi.same(before,lastConflict.before);
        const resolved=validChoices?choices:{};
        const merged=records.merge(base,before,remoteDoc,resolved);
        if(merged.conflicts.length){
          lastConflict={rev:incoming.rev,before};
          return {status:'conflict',conflicts:merged.conflicts,stale:!!choices&&!validChoices};
        }
        const target=merged.snapshot, apply=!recordsApi.equal(before,target), upload=!recordsApi.equal(remoteDoc,target);
        if(apply&&!canApply())return {status:'defer'};
        const protect=!!validChoices || !!merged.archived.length;
        const rev=incoming.rev+Number(upload);
        const box=upload?await seal.wrap(key,'vault/'+rev,target):incoming.box;
        if(box.length>4499872)fail('SIZE');
        if(!recordsApi.same(before,records.capture()))continue;
        if(apply||protect)await checkpoint(before,incoming,protect,false);
        await checkTab();
        if(!recordsApi.same(before,records.capture()))continue;
        if(upload){
          try{
            const reply=await send(token,{op:'save',rev:incoming.rev,box});
            if(reply.rev!==rev)fail('SERVER');
          }catch(e){if(e.code==='CONCURRENT')continue;throw e}
        }
        if(apply){
          if(!canApply())return {status:'defer'};
          if(!recordsApi.same(before,records.capture()))continue;
          await put({prepared:true});
          if(!canApply()){await put({prepared:false});return {status:'defer'}}
          try{records.apply(before,target)}
          catch(e){
            if(e.code!=='INTERRUPTED')await put({prepared:false});
            if(e.code==='CHANGED')continue;
            throw e;
          }
        }
        lastConflict=null;
        if(rev!==state.rev||apply||protect||!state.when)await put({rev,base:box,when:Date.now(),prepared:false});
        if(apply)onApply();
        const changedAgain=!recordsApi.equal(records.capture(),target);
        return {status:changedAgain?'again':'synced',archived:merged.archived.length,protectedCopy:protect,applied:apply,uploaded:upload};
      }
      return {status:'again'};
    }
    return Object.freeze({info,followPairing,create,join,offer,offered,cancel,forget,retire,recovery,backup,sync,resume});
  }
  root.QikeSync=Object.freeze({start,transport,storage});
})(typeof window==='undefined'?globalThis:window);
