/* Computer basics uses separate activity keys. Neither a video position nor a self-check is an exam mark. */
(function(root){
 'use strict';
 const D=root.QikeCBData;
 const units=new Map(D.order.map(id=>[id,D.units[id]]));
 const entries=new Map(),videos=new Map(),t=Object.values(D.topics),lessons=Object.fromEntries(t.map(u=>[u.id,u.lesson]));
 const add=(id,unit,mode,name,extra={})=>{
  if(entries.has(id)||!units.has(unit))throw Error('无效的课程索引 '+id);
  entries.set(id,{id,unit,mode,name,...extra});
 };
 for(const c of t){
  if(!c.clip)continue;
  videos.set(c.id,c.clip);
  add(c.id,c.lesson,'video',c.clip.title,{clip:c.clip,topic:c.id});
 }
 for(const op of D.ops){
  const id='q'+op.n,clip={src:'https://bernardshilohjazlene4049-crypto.github.io/zsb-excel-videos/'+op.media,title:op.title,duration:op.duration};
  videos.set(id,clip);
  add(id,lessons[op.topic],'video',op.title,{clip,topic:op.topic,op:op.id});
 }
 for(const p of D.steps)add(p.id,lessons[p.topic],'steps',p.title,{topic:p.topic,item:p});
 for(const p of D.samples)add(p.id,lessons[p.topic],'paper','原题 '+p.n,{topic:p.topic,item:p});
 for(const p of [...D.ops,...D.scenes])add(p.id,lessons[p.topic],'excel',(p.n&&p.id[0]==='v'?'讲义 '+p.n+' · ':'情境 '+p.n+' · ')+p.title,{topic:p.topic,item:p});
 for(const task of D.tasks){
  const unit=root.LIBRARY?.items['task:'+task.id]?.unit||D.order.find(i=>D.units[i].tasks.includes(task.id));
  for(const v of [0,1])add('o.'+task.id+'.'+v,unit,'office',v?task.other:task.title,{task:task.id,variant:v});
 }
 const key=e=>'drafts/'+e.unit+'/ws-origin.'+e.id;
 const byKey=new Map(Array.from(entries.values(),e=>[key(e),e]));
 const integer=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
 const exact=(v,names)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===names.split(' ').sort().join(',');
 const record=e=>e.mode==='video'?{pos:0}:e.mode==='paper'?{answer:'',review:'draft'}:e.mode==='steps'?{step:0,miss:0}:{attempts:0,pass:false};
 function valid(k,raw){
  const e=byKey.get(k);
  if(!e||typeof raw!=='string'||raw.length>18000)return false;
  try{
   const x=JSON.parse(raw);
   if(!exact(x,'v at '+Object.keys(record(e)).join(' '))||x.v!==1||!integer(x.at,8640000000000000))return false;
   if(e.mode==='video')return integer(x.pos,Math.ceil(e.clip.duration));
   if(e.mode==='paper'){
    if(typeof x.answer!=='string'||x.answer.length>2000||!['draft','check','again','ok'].includes(x.review))return false;
    if(e.item.options.length)return x.review==='draft'?x.answer==='':e.item.options.includes(x.answer)&&x.review===(e.item.options[e.item.answer]===x.answer?'ok':'again');
    return x.review==='draft'||!!x.answer.trim();
   }
   if(e.mode==='steps')return integer(x.step,e.item.steps.length)&&integer(x.miss,99999);
   return integer(x.attempts,99999)&&typeof x.pass==='boolean'&&(!x.pass||x.attempts>0);
  }catch{return false}
 }
 function get(e){
  const k=key(e),raw=root.studyShelf.workshop(k);
  return valid(k,raw)?JSON.parse(raw):{v:1,at:0,...record(e)};
 }
 const clock=secs=>String(Math.floor(secs/60)).padStart(2,'0')+':'+String(Math.floor(secs%60)).padStart(2,'0');
 function status(e,x=get(e)){
  if(!x.at)return '';
  if(e.mode==='video')return x.pos?'看到 '+clock(x.pos):'';
  if(e.mode==='steps')return x.step===e.item.steps.length?x.miss?'待再练':'步骤正确':x.step||x.miss?'已排 '+x.step+'/'+e.item.steps.length+' 步':'';
  if(e.mode==='paper')return x.review==='ok'?e.item.options.length?'答对':'自评已核对':x.review==='again'?'待再练':x.review==='check'?'待自评':x.answer?'有草稿':'';
  return !x.attempts?'':x.pass?'实操通过':'待再练';
 }
 function describe(k,raw){
  const e=byKey.get(k);
  if(!e||!valid(k,raw))return null;
  const x=JSON.parse(raw);
  return {label:e.name,summary:(status(e,x)||'未完成')+(x.answer?' · '+x.answer:'')+(x.attempts?' · '+x.attempts+' 次':'')};
 }
 function channel(e,notice){
  const k=key(e),api=root.studyShelf,log={current:get(e)};
  let was=api.workshop(k);
  log.save=changes=>{
   if(was!==api.workshop(k)){
    notice.textContent='另一页已更新这项记录。请保留当前内容，刷新后再操作。';return false;
   }
   const next={...log.current,...changes,at:Date.now()},raw=JSON.stringify(next);
   if(!valid(k,raw)){notice.textContent='未能保存本次结果，请检查输入。';return false}
   const saved=api.workshop(k,raw);
   if(api.workshop(k)!==raw){notice.textContent='没有保存成功，请先保留本页内容。';return false}
   log.current=next;was=raw;
   notice.textContent=saved?'':'暂存于本页，离开前请导出学习记录。';return true;
  };
  return log;
 }
 root.QikeCBRecords={entries,byKey,units,videos,record,key,get,describe,valid,status,clock,channel};
})(globalThis);
