(()=>{
'use strict';
const EVIDENCE_TABLE=Object.freeze([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 4, 2, 3, 3, 3, 3]);

// Immutable per-attempt projection. Nothing is written while opening a report.
const own=(obj,k)=>Object.prototype.hasOwnProperty.call(obj||{},k);
const cleanTime=n=>Number.isSafeInteger(n)&&n>0&&n<=4102444800000?n:0;
const byTime=(a,b)=>a.at-b.at||a.order-b.order;
const codes={none:'还没有作答',read:'课堂已看懂',practice:'普通练习通过',hint:'提示后答对',solo:'独立新题通过',transfer:'隔天换题通过',retry:'需要再练'};
const gate=(...flags)=>EVIDENCE_TABLE[flags.reduce((v,n)=>2*v+Number(!!n),0)];
const modes=['mock','first','repeat','exercise','paperlog','station','all'];
const monday=day=>day-((day+3)%7+7)%7;
function project(C){
 const {db,bank,units}=C,history=C.byPractice().reverse(),first=new Set(),taken=new Set(),events=[],seenAt=new Map(),touched=new Set();
 for(const r of history.filter(r=>r.mode==='mock').sort((a,b)=>a.start-b.start||a.end-b.end||a.id.localeCompare(b.id))){
  if(!taken.has(r.form)){taken.add(r.form);first.add(r.id)}
 }
 for(const r of history){
  const at=C.practiceEnd(r),day=C.day(at),begin=C.practiceStart(r),paper=r.mode==='paperlog',kind=r.mode==='mock'?'mock':r.mode==='station'?'station':paper?'paperlog':'exercise';
  const form=r.form&&C.forms[r.form];
  const mode=kind==='mock'&&first.has(r.id)?'first':kind==='mock'?'repeat':kind;
  let i=-1;
  for(const k of r.ids){
   i++;const q=bank[k],m=C.mark(r,k),pending=m.flag==='pending';
   const slot=q.slot&&C.forms[q.slot]?q.slot:null;
   const seen=!!(seenAt.has(k)&&seenAt.get(k)<=begin||touched.has(k)||own(db.itemReads,k)&&db.itemReads[k]<=begin||slot&&['keysRead','previewRead','declaredRead','paperClicks'].some(n=>own(db[n],slot)&&db[n][slot]<=begin));
   if(!seenAt.has(k))seenAt.set(k,at);
   touched.add(k);
   const aid=r.assist?.[k],help=aid==='hint'||aid==='outside';
   const flag=!!r.flags[k],pass=m.flag==='pass',did=C.answered(q,r.a[k]),clean=pass&&!flag;
   const allowed=!!(did&&!q.opts&&!m.archived&&!paper&&(!q.practical||r.performed?.[k])&&(q.recall||aid==='own'||r.closedBook===true));
   const value=gate(!pending,clean,help,allowed,seen);
   const cause=r.causes?.[k]||(!did?'漏答':m.flag==='plan'?'未完成实操':'未标错因');
   const ms=!paper&&did&&Number.isSafeInteger(r.spent?.[k])&&r.spent[k]>0?r.spent[k]:null;
   events.push({at,day,startDay:C.startDay(r),run:r.id,index:i,order:events.length,mode,form:form?.id,group:q.g,key:k,unit:q.u,area:q.z,type:kind==='station'?'station':q.kind,
    pass,flag,seen,pending,kind:value===4?'recall':value===3?'hint':'practice',help,value,answered:did,manual:!!m.manual,earned:m.points,max:m.max,waiting:pending?m.waiting??m.max:0,ms,cause});
  }
 }
 return events;
}
function classroom(C){
 const out=[],shelf=window.studyShelf?.learningRecords?.()||{};
 for(const [id,rec] of Object.entries(shelf)){
  if(!rec||typeof rec!=='object')continue;
  const push=(unit,at,kind,pass,key,title)=>{
   if(!C.units.has(unit)||!at)return;
   out.push({unit,at,day:C.day(at),kind,pass,key,title,flag:false,pending:false,order:out.length,seen:true,source:'class'});
  };
  if(id.startsWith('progress/unit/')){
   const u=Number(id.split('/')[2]),a=cleanTime(rec.understoodAt),b=Math.max(cleanTime(rec.done),cleanTime(rec.mix));
   if(a)push(u,a,'read',true,id,'课堂 · 看懂了');
   if(b)push(u,b,'practice',true,id,'课堂 · 自评完成');
  }else if(id.startsWith('practice/')){
   const v=window.LIBRARY.items[id.slice(9,id.lastIndexOf('/'))];
   if(!v)continue;
   const result=rec.outcome||rec.state,at=cleanTime(rec.tried);
   if(['pass','self','retry'].includes(result)&&at){
    const helped=cleanTime(rec.helpAt)>0&&cleanTime(rec.helpAt)<=at;
    push(v.unit,at,helped?'hint':'practice',result!=='retry',id,v.title);
   }
  }
 }
 return out.sort(byTime);
}
function mastery(C,events=project(C)){
 const byGroup=new Map(),byUnit=new Map(),zones=new Map(),outside=classroom(C);
 for(const u of C.units.values())byUnit.set(u.id,{u,groups:[],classes:[],events:[]});
 for(const [g,keys] of Object.entries(C.groups)){
  const q=C.bank[keys[0]],obj={g,unit:q.u,topic:q.topic,area:q.z,keys,events:[],source:q.slot?'模拟考点':q.recall?'独立复测':q.written?'专业手写':'日常练习'};
  byGroup.set(g,obj);byUnit.get(q.u).groups.push(obj);zones.set(q.u,q.z);
 }
 for(const e of events){
  const a=byGroup.get(e.group);if(!a)continue;
  a.events.push(e);byUnit.get(e.unit).events.push(e);
 }
 for(const e of outside)byUnit.get(e.unit)?.classes.push(e);
 const pick=seq=>window.LearningEvidence.level(seq);
 for(const v of byGroup.values()){
  v.level=pick(v.events);v.last=v.events.at(-1);v.due=v.events.find(e=>e.pending);
 }
 const list=[...byUnit.values()];
 for(const v of list){
  v.area=zones.get(v.u.id);
  v.solo=v.groups.find(t=>C.bank[t.keys[0]].recall);
  v.all=[...v.classes,...v.events].sort(byTime);
  v.last=v.all.at(-1);
  v.wait=v.events.find(e=>e.pending);
  v.count=v.groups.filter(t=>t.events.some(e=>!e.pending&&e.answered)).length;
  v.weak=v.groups.filter(t=>t.level.code==='retry');
  v.needs=v.weak.length;
  v.classResult=pick(v.classes);
  v.helped=v.classResult.helped+v.groups.reduce((n,k)=>n+k.level.helped,0);
  v.independent=v.groups.filter(t=>t.level.code==='solo'||t.level.code==='transfer').length;
  v.transfer=v.groups.filter(t=>t.level.code==='transfer').length;
  v.pending=v.groups.reduce((n,k)=>n+k.level.pending,0);
  // The displayed course milestone belongs to its own recall group, never to a mean of unrelated items.
  v.stage=v.solo.level.code!=='none'?v.solo.level.code:v.transfer?'transfer':v.independent?'solo':v.needs?'retry':
    v.helped?'hint':v.count?'practice':v.classResult.code;
  v.qualified=v.groups.reduce((n,t)=>n+t.level.independent,0);
 }
 return {list,byGroup,byUnit,events,classes:outside};
}
function trend(C,{mode='first',area='',span=8,until=C.today(),events=project(C),offset=0}={}){
 if(!modes.includes(mode))mode='first';
 if(![4,8,12].includes(span))span=8;
 const rows=events.filter(e=>e.day<=until&&(!area||area===e.area)&&(mode==='all'||mode==='mock'&&(e.mode==='first'||e.mode==='repeat')||e.mode===mode));
 const start=monday(until),earliest=rows.reduce((n,e)=>Math.min(e.day,n),until);
 const back=Math.min(Math.max(0,Math.floor((start-monday(earliest))/7)),Math.max(0,Math.trunc(offset)||0));
 const end=start-7*back;
 const weeks=window.LearningEvidence.weeks(rows,Math.min(until,end+6),span);
 for(const week of weeks){
  const group=rows.filter(e=>monday(e.day)===week.start),graded=group.filter(e=>!e.pending);
  week.rows=group;week.runs=new Set(group.map(e=>e.run)).size;
  week.timed=graded.filter(e=>e.answered&&e.ms>0).length;
  week.waitMax=group.filter(e=>e.pending).reduce((n,e)=>n+e.waiting,0);
  week.held=group.filter(e=>e.pending).reduce((n,e)=>n+e.earned,0);
  week.known=graded.filter(e=>e.seen).length;
  week.doubt=graded.filter(e=>e.flag).length;
  week.ratio=week.max>0?week.earned/week.max:null;
  week.assisted=graded.filter(e=>e.help).length;
  week.lost=week.max-week.earned;
  week.empty=graded.filter(e=>!e.answered).length;
  week.scored=graded.length;
 }
 return {rows,weeks,mode,area,span,until,earliest,start,back,end};
}
function changes(cur,prev){
 const was=new Map((prev?.units||[]).map(u=>[u.unit,u]));
 return cur.units.map(u=>{
  const p=was.get(u.unit);const change=p?.max&&u.max?(u.earned/u.max-p.earned/p.max)*100:null;
  const loss=u.max-u.earned;
  return {...u,prev:p,loss,change};
 }).sort((a,b)=>b.loss-a.loss||a.unit-b.unit);
}
window.QStudyStats=Object.freeze({project,mastery,trend,changes,gate,codes,monday});
})();

