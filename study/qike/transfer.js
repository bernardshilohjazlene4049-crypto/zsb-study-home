/* Closed-book transfer practice. An attempt is separate from original workbook drafts and exam scores. */
(function (root) {
'use strict';
const start=()=>({stage:'write',text:'',paper:false,helped:false,pending:false,previous:'',at:0});
const keys=Object.keys(start()).sort().join('|');
const nonempty=v=>v.paper||!!v.text.trim();
function valid(v){
 if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).sort().join('|')!==keys)return false;
 if(!['write','check','retry','pass'].includes(v.stage)||!Number.isSafeInteger(v.at)||v.at<0||v.at>8640000000000000)return false;
 if(!['text','previous'].every(k=>typeof v[k]==='string'&&v[k].length<=6000)||
    !['paper','helped','pending'].every(k=>typeof v[k]==='boolean'))return false;
 if(v.stage!=='write'&&(!nonempty(v)||!v.at))return false;
 if(v.stage==='pass')return !v.helped&&!v.pending;
 if(v.helped||v.stage==='check'||v.stage==='retry')return v.pending&&v.at>0;
 return !v.pending||v.at>0;
}
function advance(prev,action,value,at=Date.now()){
 const requireIt=ok=>{if(!ok)throw new Error('INVALID_TRANSFER_ACTION')};
 requireIt(valid(prev)&&Number.isSafeInteger(at)&&at>0);
 const v={...prev,at};
 if(action==='restart'){
  requireIt(['pass','retry'].includes(v.stage));
  return {...start(),at,pending:v.pending,previous:v.text.trim()?v.text:v.previous};
 }
 if(action==='pass'||action==='retry'){
  requireIt(v.stage==='check'&&(action==='retry'||!v.helped));
  v.stage=action;v.pending=action==='retry';
 }else{
  requireIt(v.stage==='write');
  if(action==='text')v.text=value;
  else if(action==='paper')v.paper=value;
  else if(action==='hint'){v.helped=true;v.pending=true}
  else if(action==='reveal'){requireIt(nonempty(v));v.stage='check';v.pending=true}
  else requireIt(false);
 }
 requireIt(valid(v));return v;
}
// Only persist a migration on a deliberate edit. Viewing an updated question never writes a record.
function revise(v,edition){
 if(!edition||v.edition===edition)return v;
 const prev=typeof v.draft==='string'?v.draft:Array.isArray(v.draft)?v.draft.join('、'):'';
 const retry=v.state==='retry'||(v.state==='draft'&&v.outcome==='retry');
 const changed={edition,state:'draft',draft:''};
 if(v.state)changed.previousAnswer={draft:prev,state:v.state,tried:v.tried||0};
 if(retry)changed.outcome='retry';
 return changed;
}
root.QikeTransfer=Object.freeze({start,valid,advance,revise});
})(window);
