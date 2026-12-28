/* Bridge the lesson plan to existing, opt-in study records. Does not score an exam. */
(function(root){
 'use strict';
 const D=root.QikeCBData,book=root.QikeCBRecords,paths=root.QikeCBPaths;
 const reading=id=>/^(?:cb\.|act:|exam:)/.test(id);
 const key=unit=>'drafts/'+unit+'/ws-guide';
 const recordId=k=>/^drafts\/([1-9]\d*)\/ws-guide$/.exec(k)?.[1];
 function valid(k,value){
  const unit=recordId(k),u=book.units.get(Number(unit));
  if(!u||typeof value!=='string'||value.length>1500)return false;
  try{
   const x=JSON.parse(value);
   return !!x&&Object.keys(x).sort().join(',')==='at,seen,v'&&x.v===1&&Number.isSafeInteger(x.at)&&x.at>=0&&x.at<=8640000000000000&&
    Array.isArray(x.seen)&&x.seen.length<=u.topics.length+u.more.length&&new Set(x.seen).size===x.seen.length&&
    x.seen.every(id=>typeof id==='string'&&reading(id)&&(u.topics.includes(id)||u.more.includes(id)));
  }catch{return false}
 }
 // A guide is a set of independent reading flags. Never auto-resolve a
 // missing copy (whole-record deletion), invalid format, or answer record.
 function mergeReading(k,base,left,right){
  if(!valid(k,left)||!valid(k,right)||(base!==undefined&&!valid(k,base)))return null;
  const a=JSON.parse(left),b=JSON.parse(right);
  const prior=new Set(base===undefined?[]:JSON.parse(base).seen);
  const l=new Set(a.seen),r=new Set(b.seen);
  const seen=[...new Set([...l,...r])].filter(id=>!prior.has(id)||(l.has(id)&&r.has(id))).sort();
  const value=JSON.stringify({v:1,at:Math.max(a.at,b.at),seen});
  return valid(k,value)?value:null;
 }
 function describe(k,value){
  if(!valid(k,value))return null;
  const x=JSON.parse(value);
  return {label:'学习路线 · 已读材料',summary:x.seen.map(id=>D.topics[id]?.name||root.LIBRARY.items[id].title).join('、')||'暂未标记'};
 }
 function context(unit){
  const k=key(unit),shelf=root.studyShelf,study=paths.plans[unit];
  let prior=shelf.workshop(k);
  const seen=new Set(valid(k,prior)?JSON.parse(prior).seen:[]);
  function toggle(id,notice){
   if(!reading(id)||!study.steps.some(t=>t.id===id))return false;
   if(prior!==shelf.workshop(k)){
    notice.textContent='另一页已更新已读材料，刷新后再标记。';return false;
   }
   const next=new Set(seen);
   if(next.has(id))next.delete(id);else next.add(id);
   const raw=JSON.stringify({v:1,at:Date.now(),seen:[...next].sort()});
   if(!valid(k,raw))return false;
   const stored=shelf.workshop(k,raw);
   if(shelf.workshop(k)!==raw){notice.textContent='未能保存标记，请检查浏览器存储。';return false}
   prior=raw;
   if(next.has(id))seen.add(id);else seen.delete(id);
   notice.textContent=stored?'':'暂存于本页，离开前请导出学习记录。';return true;
  }
  function evidence(id){
   const info=(state,label,at=0)=>({id,state,label,at});
   if(reading(id))return seen.has(id)?info('seen','已读'):info('','');
   if(id==='exam')return info('','');
   if(id==='lab'){
    const trial=shelf.experiment(unit);
    if(!trial?.at)return info('','');
    if(trial.step===3)return trial.last==='done'?info('done','练习通过',trial.at):info('retry','再试一次',trial.at);
    return info('partial','进行中',trial.at);
   }
   const e=book.entries.get(id.replace(/^play:/,''));if(!e)return info('','');
   const x=book.get(e),label=book.status(e,x);
   if(!x.at||!label)return info('','');
   if(e.mode==='video')return info(x.pos>=Math.floor(e.clip.duration)-1?'seen':'partial',label,x.at);
   if(e.mode==='paper')return info(x.review==='ok'?'done':x.review==='again'?'retry':'partial',label,x.at);
   if(e.mode==='steps')return info(x.step!==e.item.steps.length?'partial':x.miss?'retry':'done',label,x.at);
   return info(x.pass?'done':'retry',label,x.at);
  }
  function state(){
   const rows=study.steps.map(t=>evidence(t.id));
   const recommended=paths.next(unit,rows.filter(r=>r.state));
   const active=study.steps.find(t=>t.id===recommended?.id)||{id:'exam',label:'做本课分项训练',check:'换一组材料，合上提示独立完成。'};
   const row=rows.find(r=>r.id===active.id);
   return {rows,active,reason:row?.state==='retry'?'先重练':row?.state==='partial'?'接着学':active.id==='exam'?'独立检查':'下一步'};
  }
  return {study,state,toggle};
 }
 root.QikeCBGuide={reading,context,valid,describe,mergeReading};
})(globalThis);
