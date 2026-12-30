/* Paper questions only. The tests compare every bound with train-data.js. */
(function(root){
 'use strict';
 const LIMITS={
  word:{"1":4,"2":3,"3":3,"4":3,"5":3,"6":3,"7":3},
  excel:{"1":3,"2":3,"3":3,"4":3,"5":3,"6":3,"7":3,"8":3,"9":3,"10":3,"11":3,"12":3,"13":3,"14":3,"15":3,"16":3,"17":3,"18":2,"19":2,"20":2,"21":2,"22":3,"23":5,"24":3,"25":3,"26":3},
  ppt:{"1.1":2,"1.2":2,"1.3":2,"1.4":3,"2.1":2,"2.2":2,"2.3":2,"2.4":3},
  ops:{"1":2,"2":2,"3":3,"4":3,"5":3,"6":2,"7":3,"8":3,"9":2,"10":3,"11":2,"12":3,"13":3,"14":3,"15":3,"16":3,"17":3,"18":3,"19":3,"20":3,"21":3,"22":3,"23":4,"24":3,"25":2,"26":3,"27":3,"28":2,"29":4,"23a":4,"23b":4},
  method:{"1":2,"2":2,"3":2,"4":2,"5":3,"6":3,"7":3,"8":3,"9":2,"10":2,"11":3,"12":3,"13":3,"14":3,"15":3,"16":3,"17":3,"18":3,"19":3,"20":3,"21":3,"22":3,"23":3,"24":3,"25":3,"26":3,"27":3,"28":3,"29":4,"30":4,"31":4,"32":3,"33":3,"34":2,"35":2}
 };
 const ABSENT=Symbol('absent');
 const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 const bounds=new Map();
 for(const [kind,questions] of Object.entries(LIMITS))for(const [n,steps] of Object.entries(questions))bounds.set(kind+'/'+n,steps);
 if(bounds.size!==107)throw Error('Question manifest mismatch');
 const ordered=[...bounds.keys()].sort();
 const isPlain=x=>{
  if(!x||typeof x!=='object'||Array.isArray(x))return false;
  const proto=Object.getPrototypeOf(x);
  return proto===null||Object.getPrototypeOf(proto)===null;
 };
 const fail=(code,key)=>{const error=Error(code+': '+key);error.code=code;throw error};
 const keysOf=(x,code)=>{
  if(!isPlain(x))fail(code,'object');
  const keys=Reflect.ownKeys(x);
  if(keys.some(k=>{const d=Object.getOwnPropertyDescriptor(x,k);return typeof k!=='string'||!d||!has(d,'value')}))fail(code,'property');
  return keys;
 };
 const date=x=>{
  if(typeof x!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(x))return false;
  const timestamp=Date.parse(x+'T00:00:00Z');
  return Number.isFinite(timestamp)&&new Date(timestamp).toISOString().slice(0,10)===x;
 };
 function record(input,key){
  const fields=keysOf(input,'BAD_RECORD');
  if(fields.length!==3||!['date','next','missed'].every(f=>has(input,f)))fail('BAD_RECORD',key);
  const {date:when,next,missed}=input;
  if(!date(when)||next!==null&&!date(next)||!Array.isArray(missed)||missed.length>107)fail('BAD_RECORD',key);
  if(Reflect.ownKeys(missed).length!==missed.length+1)fail('BAD_RECORD',key);
  const count=bounds.get(key),indices=new Set();
  for(let i=0;i<missed.length;i++){
   if(!has(missed,i)||!Number.isInteger(missed[i])||missed[i]<0||missed[i]>=count)fail('BAD_RECORD',key);
   indices.add(missed[i]);
  }
  if(indices.size&&next===null)fail('BAD_RECORD',key);
  return {date:when,next,missed:[...indices].sort((a,b)=>a-b)};
 }
 function validate(input){
  const keys=keysOf(input,'BAD_MAP');
  if(keys.length>107)fail('BAD_MAP','too many questions');
  const out={};
  for(const key of keys){
   if(!bounds.has(key))fail('UNKNOWN_KEY',key);
   out[key]=record(input[key],key);
  }
  return out;
 }
 const equal=(a,b)=>a===ABSENT||b===ABSENT?a===b:a.date===b.date&&a.next===b.next&&
  a.missed.length===b.missed.length&&a.missed.every((item,i)=>item===b.missed[i]);
 const clone=r=>r===ABSENT?null:{date:r.date,next:r.next,missed:[...r.missed]};
 function additive(base,local,remote){
  if(local===ABSENT||remote===ABSENT||local.next===null||remote.next===null||
     local.date!==remote.date||local.next!==remote.next)return false;
  const previous=base===ABSENT?[]:base.missed;
  if(previous.some(i=>!local.missed.includes(i)||!remote.missed.includes(i)))return false;
  return local.missed.some(i=>!previous.includes(i))&&remote.missed.some(i=>!previous.includes(i));
 }
 function merge(base,local,remote,choices={}){
  const B=base==null?{}:validate(base),L=validate(local),R=validate(remote);
  const picked=keysOf(choices,'BAD_CHOICE');
  for(const key of picked)if(!bounds.has(key)||!['local','remote'].includes(choices[key]))fail('BAD_CHOICE',key);
  const used=new Set(),out={},conflicts=[];
  for(const key of ordered){
   const b=has(B,key)?B[key]:ABSENT,l=has(L,key)?L[key]:ABSENT,r=has(R,key)?R[key]:ABSENT;
   let value;
   if(equal(l,r)||equal(r,b))value=l;
   else if(equal(l,b))value=r;
   else if(additive(b,l,r))value={date:l.date,next:l.next,missed:[...new Set([...l.missed,...r.missed])].sort((a,b)=>a-b)};
   else if(has(choices,key)){used.add(key);value=choices[key]==='local'?l:r;}
   else {
    const reason=l===ABSENT||r===ABSENT?'DELETE_EDIT':l.next===null||r.next===null?'PASS_PENDING':'CONCURRENT';
    conflicts.push({key,reason,base:clone(b),local:clone(l),remote:clone(r)});
    continue;
   }
   if(value!==ABSENT)out[key]=clone(value);
  }
  for(const key of picked)if(!used.has(key))fail('STALE_CHOICE',key);
  // Never expose a partial merge as a writable snapshot while conflicts remain.
  return {records:conflicts.length?null:out,conflicts};
 }
 // Reuse the original browser keys. In the encrypted snapshot, every
 // question is independent of the course, exam and navigation pointers.
 const prefix='paper/selfcheck/',cursor='paper/last';
 const local='qike.paper.selfcheck.v1/',last='qike.paper.cursor.v1';
 const fields=new Map(ordered.map(id=>[prefix+id,local+id]));
 fields.set(cursor,last);
 const names=new Map([...fields].map(([field,name])=>[name,field]));
 function valid(field,value){
  if(!fields.has(field))return false;
  try{
   if(field===cursor){
    return keysOf(value,'BAD_RECORD').length===4&&bounds.has(value.id)&&
      ['learn','write'].includes(value.mode)&&Number.isSafeInteger(value.at)&&value.at>0&&value.at<=8640000000000000&&
      Number.isInteger(value.step)&&value.step>=0&&value.step<(value.mode==='write'?1:bounds.get(value.id));
   }
   record(value,field.slice(prefix.length));
   return true;
  }catch{return false}
 }
 function project(s){
  const out={};
  for(const [field,v] of Object.entries(s?.values||{}))if(field.startsWith(prefix))out[field.slice(prefix.length)]=v;
  return out;
 }
 function integrate(result,base,localDoc,remoteDoc,choices){
  const answers={};
  for(const [k,v] of Object.entries(choices))if(k.startsWith(prefix))answers[k.slice(prefix.length)]=v;
  const joined=merge(project(base),project(localDoc),project(remoteDoc),answers);
  const values=result.snapshot.values;
  result.conflicts=result.conflicts.filter(c=>{
   if(c.kind!=='values')return true;
   if(c.field===cursor){
    // Navigation never settles a self-check. Even on an exact timestamp
    // tie both devices elect the same location, without comparing answers.
    const cmp=v=>v?[v.at,v.id,v.mode,v.step]:[0];
    const a=cmp(c.local),b=cmp(c.remote);
    const ix=a.findIndex((v,i)=>v!==b[i]);
    values[cursor]=ix<0||a[ix]>b[ix]?c.local:c.remote;
    return false;
   }
   return !c.field.startsWith(prefix);
  });
  if(joined.records){
   for(const field of Object.keys(values))if(field.startsWith(prefix))delete values[field];
   for(const [id,v] of Object.entries(joined.records))values[prefix+id]=v;
  }else{
   for(const c of joined.conflicts){
    const field=prefix+c.key;
    const row={kind:'paper',key:field,field,local:c.local,remote:c.remote,reason:c.reason};
    if(!c.local||!c.remote)row.missing=c.local?'remote':'local';
    result.conflicts.push(row);
   }
  }
 }
 function label(field){
  const [kind,num]=field.slice(prefix.length).split('/');
  const subject={word:'Word',excel:'Excel',ppt:'PPT',ops:'Excel 命令',method:'PPT 方法'}[kind];
  return subject+' · 第 '+num+(['ops','method'].includes(kind)?' 条':' 题');
 }
 function summary(store){
  let checked=0,wrong=0,pending=0,resume=null,firstWrong=null,firstPending=null;
  const invalid=[];
  for(const [field,key] of fields){
   const text=store.getItem(key);
   if(text===null)continue;
   let v;
   try{v=JSON.parse(text)}catch{}
   if(!valid(field,v)){invalid.push(field);continue}
   if(field===cursor){resume=v;continue}
   checked++;
   if(v.next){pending++;firstPending=firstPending||field.slice(prefix.length)}
   if(v.missed.length){wrong++;firstWrong=firstWrong||field.slice(prefix.length)}
  }
  return {checked,wrong,pending,resume,invalid,firstWrong,firstPending};
 }
 const route=v=>'#train/'+v.id+'/'+v.mode+(v.mode==='learn'?'/'+(v.step+1):'');
 root.QikePaperMerge=Object.freeze({validate,merge,keys:()=>[...ordered],valid,integrate,prefix,cursor,last,local,label,summary,route,
  name:field=>fields.get(field),field:name=>names.get(name)});
})(typeof window==='undefined'?globalThis:window);
