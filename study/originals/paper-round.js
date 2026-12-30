/* A paper round is tab-local. Only explicitly saved checks go to the existing study vault. */
(function(root){
  'use strict';
  const {list,key,day,clean}=root.PaperTraining;
  const get=new Map(list.map(t=>[key(t),t]));
  const pool=list.map(t=>Object.freeze({
    id:key(t),app:t.kind==='ops'?'excel':t.kind==='method'?'ppt':t.kind,
    group:t.method||t.type==='模板默写'?'template':t.objective||t.type==='简答'?'other':'paper',
    topic:t.kind==='excel'?t.source.op:t.kind==='ppt'?t.source.refs.join('/'):t.group
  }));
  Object.freeze(pool);
  const scopes=['mix','today','wrong','templates','word','excel','ppt','repeat'];
  const phases=['write','sealed','review','result'];
  const minutes=[0,10,20,30];
  const timestamp=n=>Number.isSafeInteger(n)&&n>0&&n<=8640000000000000;
  const sequence=(arr,n,fn)=>Array.isArray(arr)&&arr.length===n&&Array.from(arr).every(fn);
  const exact=(obj,names)=>!!obj&&typeof obj==='object'&&!Array.isArray(obj)&&
    Object.keys(obj).length===names.length&&names.every(k=>Object.hasOwn(obj,k));
  const validIndex=(i,n)=>Number.isSafeInteger(i)&&i>=0&&i<n;
  function requireThat(ok){if(!ok)throw RangeError('无效的手写练习状态')}
  function choose(scope,limit,today,offset,values){
    requireThat(scopes.includes(scope)&&scope!=='repeat'&&Number.isSafeInteger(limit)&&limit>=1&&limit<=9);
    requireThat(typeof today==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(today)&&Number.isFinite(Date.parse(today))&&
      new Date(today).toISOString().slice(0,10)===today&&Number.isSafeInteger(offset)&&offset>=0&&offset<=1000000);
    const records=Object.create(null);
    for(const [id,t] of get){
      const r=clean(values?.[id],t);
      if(r)records[id]=r;
    }
    return root.PaperRoundPick.select(pool,records,{scope,limit,today,offset});
  }
  function due(today,records){
    return root.PaperRoundPick.select(pool,records,{scope:'today',limit:pool.length,today,offset:0});
  }
  function steps(id){
    const t=get.get(id);
    if(!t)return [];
    return t.objective?[{17:2,18:1,19:1,20:0,21:1}[t.n]]:t.steps.map((_,i)=>i);
  }
  function validResult(r,id,written){
    if(!exact(r,['kind','missed'])||!['pass','miss','skip','retry'].includes(r.kind))return false;
    if(!written&&(r.kind==='pass'||r.kind==='miss'))return false;
    const visible=steps(id),a=r.missed;
    return Array.isArray(a)&&a.length<=visible.length&&a.every(i=>visible.includes(i))&&
      new Set(a).size===a.length&&(a.length>0)===(r.kind==='miss');
  }
  const fields=['version','scope','phase','ids','minutes','started','ended','at','written','flags','results'];
  function valid(s){
    if(!exact(s,fields)||s.version!==1||!scopes.includes(s.scope)||!phases.includes(s.phase)||
       !minutes.includes(s.minutes)||!timestamp(s.started)||!Array.isArray(s.ids))return false;
    const n=s.ids.length,bool=v=>typeof v==='boolean';
    if(n<1||n>9||!validIndex(s.at,n)||!sequence(s.ids,n,id=>get.has(id))||new Set(s.ids).size!==n||
       !sequence(s.flags,n,bool)||!sequence(s.written,n,bool))return false;
    if(s.phase==='write'?s.ended!==null:!timestamp(s.ended)||s.ended<s.started||s.minutes&&s.ended>deadline(s))return false;
    if(!sequence(s.results,n,(r,i)=>r===null||validResult(r,s.ids[i],s.written[i])))return false;
    if(s.phase==='write'||s.phase==='sealed')return s.results.every(x=>x===null);
    return s.phase==='result'?s.results.every(Boolean):s.results[s.at]===null;
  }
  function restore(text){
    if(typeof text!=='string'||text.length>8192)return null;
    try{const s=JSON.parse(text);return valid(s)?s:null}catch{return null}
  }
  function start(ids,{scope,minutes,now}){
    const s={version:1,scope,phase:'write',ids:[...ids],minutes,started:now,ended:null,at:0,
      written:ids.map(()=>false),flags:ids.map(()=>false),results:ids.map(()=>null)};
    requireThat(valid(s));return s;
  }
  const deadline=s=>s.minutes?s.started+s.minutes*60000:Infinity;
  const seconds=(s,now)=>!s.minutes?null:Math.max(0,Math.ceil((deadline(s)-Math.max(s.started,s.ended??now))/1000));
  function change(s,event,now){
    requireThat(valid(s)&&timestamp(now));
    if(s.phase==='write'&&now>=deadline(s))return {...s,phase:'sealed',ended:deadline(s)};
    if(event.type==='tick')return s;
    const i=s.at;
    if(event.type==='go'){
      requireThat(validIndex(event.at,s.ids.length)&&(s.phase==='write'||s.phase==='review'&&!s.results[event.at]));
      return {...s,at:event.at};
    }
    if(s.phase==='write'){
      switch(event.type){
        case 'write':
          requireThat(typeof event.value==='boolean');
          return {...s,written:s.written.map((x,k)=>k===i?event.value:x)};
        case 'flag':return {...s,flags:s.flags.map((x,k)=>k===i?!x:x)};
        case 'seal':return {...s,phase:'sealed',ended:Math.max(s.started,now)};
      }
    }
    if(s.phase==='sealed'&&event.type==='review')return {...s,phase:'review',at:0};
    if(s.phase==='review'){
      if(event.type==='confirmWritten')return {...s,written:s.written.map((x,k)=>k===i||x)};
      if(event.type==='mark'){
        const r=event.result;
        requireThat(validResult(r,s.ids[i],s.written[i]));
        const results=s.results.map((x,k)=>k===i?{kind:r.kind,missed:[...r.missed]}:x);
        const j=results.findIndex((x,k)=>!x&&k>i),next=j<0?results.indexOf(null):j;
        return {...s,results,at:next<0?i:next,phase:next<0?'result':'review'};
      }
    }
    throw RangeError('不能在当前阶段执行此操作');
  }
  function record(r,prior,now){
    if(r.kind==='skip')return null;
    return {date:day(now),next:r.kind==='pass'?null:day(now,1),missed:r.kind==='retry'?[...(prior?.missed||[])]:[...r.missed].sort((a,b)=>a-b)};
  }
  function stats(s){
    const out={pass:0,miss:0,retry:0,skip:0,pending:0};
    for(const r of s.results)out[r?r.kind:'pending']++;
    return out;
  }
  root.PaperRound=Object.freeze({pool,choose,due,steps,start,seconds,valid,restore,change,record,stats});
})(window);
