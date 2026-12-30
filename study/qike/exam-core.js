/* 双击即可用。题库为只读，记录以一次交卷为单位，随时可重新计算。 */
(() => {
'use strict';
const initial=window.EXAM_CONTENT, {areas,papers}=initial, map=window.REVIEW_STEPS;
const mock=window.MOCK_CONTENT||{groups:{},bank:{},forms:{},passages:{}},forms=mock.forms;
const solo=window.SOLO_CONTENT||{groups:{},bank:{}};
const seven=window.SEVEN_CONTENT||{bank:{},groups:{}};
const written=window.WRITTEN_CONTENT||{groups:{},bank:{},sets:{}};
const groups={...initial.groups,...mock.groups,...solo.groups,...written.groups},bank={...initial.bank,...mock.bank,...solo.bank,...written.bank,...seven.bank};
for(const [g,id] of Object.entries(seven.groups))groups[g]=[...solo.groups[g],id];
const mainGroups=Object.keys(initial.groups);
const zoneNames=Object.keys(areas), seed=['m12','m26','m38','m51','m73','m59','m84','m43'];
const units=new Map(window.COURSE.units.map(u=>[u.id,u]));
const sched=[0,0,1,3,7,14,30];
const key='qi.review.exams.4', classPrefix='qike128.revision4.';
const day=t=>Math.floor((t+28800000)/86400000);
const today=()=>day(Date.now());
const dateStr=d=>new Date(d*86400000).toISOString().slice(0,10);
const cnDay=d=>dateStr(d).slice(5).replace('-',' 月 ')+' 日';
const stamp=t=>new Date(t+28800000).toISOString().slice(0,16).replace('T',' ');
const number=x=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=0&&x<=4102444800000;
const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const dict=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const safeMap=(o,ids,valid)=>dict(o)&&Object.entries(o).every(([k,v])=>ids.includes(k)&&valid(v,k));
const clean=s=>String(s??'').normalize('NFKC').replace(/[−–]/g,'-').trim().replace(/\s+/g,' ');
const norm=(q,s)=>{
 let t=clean(s);
 if(q.short)return t.toLowerCase().replace(/[.!?。]+$/,'').trim();
 if(q.ans[0].startsWith('='))return t.replace(/\s*([=+*])\s*/g,'$1').toUpperCase();
 if(q.u===80||q.u===82||q.u===55||q.id==='m35bb')return t;
 if(q.z==='english'||q.z==='database'||q.u===35)return t.toLowerCase();
 return t;
};
// Compare integer, decimal and rational input exactly. Never parse it as code.
function ratio(s){
 s=s.replace(/\s*\/\s*/g,'/');
 if(s.length>200||!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:\/[+-]?\d+)?$/.test(s))return null;
 const [frac,den='1']=s.split('/'),scale=frac.includes('.')?frac.split('.')[1].length:0;
 const d=BigInt(den)*10n**BigInt(scale);
 if(!d)return null;
 return [BigInt(frac.replace('.','')),d];
}
// A fraction prompt requires integer components. Reduce only if the question asks for it.
function fractionShape(text){
 if(text.length>200)return null;
 let value=text.replace(/[⁄∕]/g,'/').replace(/([+-])\s+/g,'$1');
 const wrapped=value.match(/^([+-]?)\(\s*([^()]*\/[^()]*)\s*\)$/);
 if(wrapped)value=wrapped[2];
 const pieces=value.split('/');
 if(pieces.length!==2)return null;
 const numbers=pieces.map(p=>p.trim().replace(/^\(\s*([+-]?\d+)\s*\)$/,'$1'));
 if(!numbers.every(p=>/^[+-]?\d+$/.test(p)))return null;
 let [a,b]=numbers.map(p=>BigInt(p));
 if(wrapped&&wrapped[1]==='-')a=-a;
 let x=a<0n?-a:a,y=b<0n?-b:b;
 while(y)[x,y]=[y,x%y];
 return {a,b,zeroDen:b===0n,reducible:x>1n};
}
function fractionMatch(ref,text,simplest){
 const shape=fractionShape(text),expected=ratio(ref);
 if(!shape||shape.zeroDen||!expected||simplest&&shape.reducible)return false;
 return shape.a*expected[1]===shape.b*expected[0];
}
const shortWordCount=s=>{
 const t=clean(s).toLowerCase().replace(/[.!?。]+$/,'').trim();
 return t?t.split(' ').length:0;
};
const isSingleBitParity=q=>q.kind==='input'&&q.stem.includes('校验位')&&q.ans.every(a=>/^[01]$/.test(a));
function formatHint(q){
 if(q.kind!=='input')return '';
 if(q.stem.includes('最简分数'))return '用 / 写分数，分子与分母要约到互质。';
 if(q.stem.includes('写分数'))return '用 / 写分数。分母不能为 0，等值分数也可。';
 if(q.stem.includes('写小数')||q.stem.includes('十进制小数'))return '按题意写十进制小数，保留准确值。';
 if(isSingleBitParity(q))return '只填一个二进制位。';
 if(q.stem.includes('只写 0 和 1'))return '只写 0 和 1，不加空格或进制标记。';
 if(q.stem.includes('不写空格')&&q.stem.includes('逗号'))return '用英文逗号分隔，不要加空格。';
 if(q.ans[0].startsWith('='))return '从 = 开始，单元格地址要连写，保留原公式的运算顺序。';
 return '';
}
function formatFeedback(q,answer){
 const hint=formatHint(q);
 if(!hint)return '';
 const text=norm(q,answer).replace(/[⁄∕]/g,'/');
 const ref=norm(q,q.ans[0]);
 if(q.stem.includes('最简分数')&&fractionMatch(ref,text,false)&&!fractionMatch(ref,text,true))return '分数的值正确，但还可以约分。题目要求写最简分数，请将分子和分母同时除以最大公约数。';
 if(/\/\s*\(?[+-]?0+\)?$/.test(text)&&q.stem.includes('分数'))return '分母不能为 0。请检查代入和化简的步骤。';
 const a=ratio(text),b=ratio(ref);
 if(a&&b&&a[0]*b[1]===a[1]*b[0])return '数值相等，作答格式与题目要求不同。'+hint;
 return hint;
}
// Pre-submit format & completeness checks rely strictly on prompt rules and learner input, never comparing against answer keys.
// 仅对题面明确写出的附加要求启用新判分，普通数值题仍接受等值写法。
function strictLayout(q){
 return q.kind==='input'&&/不写最前面的 0|负号写在最前面|以等号开头，不写空格/.test(q.stem);
}
function inspectAnswer(q,a,r=null){
 if(!q||!answered(q,a))return null;
 const mode=r?.mode||'';
 if(q.practical&&mode!=='station'&&mode!=='paperlog'&&!r?.performed?.[q.id]){
  return {code:'unverified',message:'未勾选“已完成并核验成品”，交卷按 0 分计'};
 }
 if(q.kind!=='input')return null;
 const text=clean(a);
 if(q.short){
  const words=shortWordCount(text);
  if(words>3)return {code:'short_words',message:'简答超过 3 词上限（当前 '+words+' 词）'};
  return null;
 }
 if(q.ans[0].startsWith('=')&&!text.startsWith('=')){
  return {code:'formula_eq',message:'公式需以 = 开头'};
 }
 if(q.stem.includes('以等号开头，不写空格')&&/\s/.test(text)){
  return {code:'formula_space',message:'本题要求公式中不写空格'};
 }
 if(isSingleBitParity(q)&&!/^[01]$/.test(text)){
  return {code:'single_bit',message:'本题只需填单个二进制位（0 或 1）'};
 }
 if(q.stem.includes('只写 0 和 1')&&!/^[01]+$/.test(text)){
  return {code:'bits_only',message:'只写 0 和 1，不要带空格或其他字符'};
 }
 if(q.stem.includes('不写最前面的 0')&&/^0[01]/.test(text)){
  return {code:'leading_zero',message:'本题要求省略二进制数最前面的 0'};
 }
 if(q.stem.includes('发送的 8 位')&&!/^[01]{8}$/.test(text)){
  return {code:'bit_length',message:'请写完整的 8 位二进制数据'};
 }
 if(q.stem.includes('不写空格')&&q.stem.includes('逗号')&&/\s/.test(text)){
  return {code:'comma_space',message:'逗号前后不要留空格'};
 }
 if((q.stem.includes('写小数')||q.stem.includes('十进制小数'))&&/[\/⁄∕]/.test(text)){
  return {code:'decimal_format',message:'题目要求写十进制小数，不要写分数'};
 }
 if(q.stem.includes('最简分数')||q.stem.includes('写分数')){
  const slash=text.replace(/[⁄∕]/g,'/');
  if(/\/\s*\(?[+-]?0+\)?$/.test(slash))return {code:'zero_den',message:'分母不能为 0'};
  const shape=fractionShape(slash);
  if(shape?.zeroDen)return {code:'zero_den',message:'分母不能为 0'};
  if(q.stem.includes('最简分数')&&shape?.reducible)return {code:'reduce_fraction',message:'分数还可以继续约分'};
  if(q.stem.includes('负号写在最前面')&&text.includes('-')&&!text.startsWith('-')){
   return {code:'sign_position',message:'按题意把负号写在分数最前面'};
  }
  if(!shape)return {code:'fraction_format',message:'题目要求用 / 写成 a/b 分数形式'};
 }
 return null;
}
function inspectRun(r){
 if(!r||!Array.isArray(r.ids))return null;
 const form=r.form&&has(forms,r.form)?forms[r.form]:r.mode==='paperlog'&&r.paperId&&has(forms,r.paperId)?forms[r.paperId]:null;
 const partsMap=form?form.parts.map(p=>({name:p.name,start:p.start,count:p.count,blank:0,flagged:0,alerts:0,blankPoints:0})):[];
 const blank=[],flagged=[],alerts=[];
 let blankPoints=0,flaggedPoints=0,alertPoints=0,totalPoints=0;
 r.ids.forEach((id,index)=>{
  const q=bank[id];if(!q)return;
  const pts=r.mode==='station'?20:q.pts;
  totalPoints+=pts;
  const partRow=form?partsMap.find(p=>index>=p.start&&index<p.start+p.count):null;
  const base={index,no:index+1,id,pts,area:areas[q.z]||'',z:q.z,topic:q.topic,part:partRow?partRow.name:''};
  if(!answered(q,r.a?.[id])){
    blank.push(base);blankPoints+=pts;
    if(partRow){partRow.blank++;partRow.blankPoints+=pts}
  }else{
    const issue=inspectAnswer(q,r.a?.[id],r);
    if(issue){
      alerts.push({...base,code:issue.code,message:issue.message});
      alertPoints+=pts;
      if(partRow)partRow.alerts++;
    }
  }
  if(r.flags?.[id]){
    flagged.push(base);flaggedPoints+=pts;
    if(partRow)partRow.flagged++;
  }
 });
 const firstAttention=blank[0]?.index??alerts[0]?.index??flagged[0]?.index??-1;
 const firstLabel=blank[0]?'去未答第 '+blank[0].no+' 题':alerts[0]?'去核对第 '+alerts[0].no+' 题':flagged[0]?'去存疑第 '+flagged[0].no+' 题':'';
 return {
  total:r.ids.length,answered:r.ids.length-blank.length,totalPoints,
  blank,flagged,alerts,blankPoints,flaggedPoints,alertPoints,
  parts:partsMap.filter(p=>p.blank||p.flagged||p.alerts),
  needsReview:blank.length>0||flagged.length>0||alerts.length>0,
  firstAttention,firstLabel
 };
}
// Only newly started runs use the extended reading key. Imported records retain their original score.
const shortReplies={"r4_1a":["twelve volunteers","12 volunteers","twelve persons","12 persons"],"r4_3a":["the eastern gate","eastern gate","the east one"],"r4_4a":["one pencil","1 pencil"],"r4_3b":["to walk"],"r4_4b":["2 min","two min","120 seconds","120 sec"],"fxe36a":["just one","only one","just one item","only one item","one small item","1 small item","one item each","1 item each","one each","1 each"],"fxe37a":["for two hours","for 2 hours","for 2 hrs","two hours each","2 hours each","120 minutes","120 mins","120 min","for 120 minutes","for 120 mins"],"fxe37b":["the greenhouse","greenhouse","in the greenhouse","the glass house","glass house"],"fxe38b":["a picture","picture","a plant photograph","a plant picture","plant photograph","plant picture","its picture","its photo","its photograph","a snapshot","snapshot"],"fxe39b":["four seed packets","4 seed packets","up to four","up to 4","four per person","4 per person","four each","4 each"],"fxe36t":["on Thursdays","on every Thursday","each Thursday"],"fxe37t":["Mill St","from Mill St"],"fxe38t":["40 min","forty min","for forty minutes","for 40 minutes","for 40 mins","for forty mins"],"fxe39t":["eight people","8 people","eight persons","8 persons","up to eight","up to 8","eight per tour","8 per tour"],"fxe40t":["at the shop","in the shop"]};
const passageKeys={"r1a":["11","12","13","14","15","21","22","23","24","25","31","32","33","34","35","41","42","43","44"],"r1b":["11","12","13","14","15","21","22","23","31","32","33","34","41","42","43","51","52","53","54"],"r2a":["11","12","13","14","21","22","23","24","25","31","32","33","34","41","42","43","44","51","52","53","54"],"r2b":["11","12","13","14","15","21","22","23","24","25","31","32","33","34","35","41","42","43","51","52","53","54"],"r3a":["11","12","13","14","21","22","23","24","31","32","33","34","41","42","43","44","51","52"],"r3b":["11","12","13","14","15","21","22","23","24","31","32","33","34","35","41","42","43","51","52","53"],"r4a":["11","12","13","14","15","16","21","22","23","24","25","31","32","33","34","35","41","42","43","44","45"],"r4b":["11","12","13","14","15","21","22","23","24","31","32","33","34","41","42","43","44","45"],"x1a":["11","12","13","14","15","21","22","23","24","25","26","31","32","33","34","35","41","42","43","44","45","46"],"x1b":["11","12","13","14","15","21","22","23","24","25","26","31","32","33","34","35","41","42","43","44","45"],"x1t":["11","12","13","14","21","22","23","31","32","33","34","35"],"x2a":["11","12","13","14","21","22","23","24","25","31","32","33","34","35","36","41","42","43","44","45"],"x2b":["11","12","13","14","15","21","22","23","24","25","31","32","33","34","35","41","42","43","44","45","46"],"x2t":["11","12","13","14","21","22","23","24","25","31","32","33"],"x3a":["11","12","13","14","21","22","23","24","25","31","32","33","34","41","42","43","44","45","46","47"],"x3b":["11","12","13","14","21","22","23","24","25","31","32","33","34","41","42","43","44","45"],"x3t":["11","12","13","21","22","23","24","25","31","32","33"],"x4a":["11","12","13","14","15","21","22","23","24","31","32","33","34","35","41","42","43","44","45","46","47"],"x4b":["11","12","13","14","21","22","23","24","25","31","32","33","34","35","41","42","43","44","45","46","47","48"],"x4t":["11","12","13","21","22","23","24","25","31","32","33","34"]};
Object.assign(passageKeys,{"x1c":["11","12","13","14","21","22","23","24","25","31","32","33","34","35","41","42","43","44","45"],"x2c":["11","12","13","21","22","23","24","25","31","32","33","34","41","42","43","44"],"x3c":["11","12","13","14","21","22","23","24","31","32","33","34","41","42","43","44","45","46"],"x4c":["11","12","13","21","22","23","31","32","33","41","42","43","51"],"x1d":["11","12","13","21","22","23","24","31","32","33","34","35","41","42","43","44","51","52"],"x2d":["11","12","13","14","21","22","23","24","25","31","32","33","34","41","42","43","44","45"],"x3d":["11","12","13","14","21","22","23","24","31","32","33","34","35","41","42","43","44","45","46"],"x4d":["11","12","13","21","22","23","31","32","33","41","42","51","52"]});
Object.assign(shortReplies,{fxe39c:['3 long whistles'],fxe40c:['30 days','within 30 days'],fxe36c:['on Tuesday']});
function acceptableLines(v,k){
 const name=bank[k].passage,allowed=passageKeys[name];
 return !!allowed&&Array.isArray(v)&&v.length<=3&&new Set(v).size===v.length&&v.every(x=>typeof x==='string'&&allowed.includes(x));
}
function variantsFor(q){return q.short&&has(shortReplies,q.id)?shortReplies[q.id]:[]}


function objective(q,a,expanded=true,legacy=false){
 if(!legacy&&strictLayout(q)&&inspectAnswer(q,a))return false;
 if(q.opts)return Array.isArray(a)&&q.ans.length===a.length&&q.ans.every(s=>a.includes(s));
 const text=norm(q,a);
 if(!text||q.short&&text.split(' ').length>3)return false;
 return (q.short&&expanded?q.ans.concat(variantsFor(q)):q.ans).some(ans=>{
  const ref=norm(q,ans);if(ref===text)return true;
  if(q.id==='m35bb'||q.u===80||q.u===82||q.short||q.z==='c_language'||q.ans[0].split('.').length===4&&q.z==='network')return false;
  if((q.stem.includes('写小数')||q.stem.includes('十进制小数'))&&text.includes('/'))return false;
  if(q.stem.includes('校验位'))return false;
  if(q.stem.includes('最简分数')||q.stem.includes('写分数'))return fractionMatch(ref,text,q.stem.includes('最简分数'));
  const val=ratio(ref),sub=ratio(text);
  return !!(val&&sub&&val[0]*sub[1]===sub[0]*val[1]);
 });
}
function answered(q,a){
 if(q.opts)return Array.isArray(a)&&a.length>0;
 return typeof a==='string'&&a.trim()!==''&&(!q.template||clean(a)!==clean(q.template));
}
const isLab=q=>['sql','c'].includes(q.kind);
const SEVEN_TABLE=Object.freeze([0, 0, 5, 0, 0, 5, 0, 0, 5, 0, 0, 5, 0, 0, 5, 0, 0, 5, 0, 0, 5, 0, 0, 5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 5, 0, 0, 5, 0, 0, 5, 0, 0, 5, 0, 0, 5, 0, 0, 5, 0, 0, 5, 0, 0, 5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 5, 2, 2, 5, 2, 2, 5, 2, 2, 5, 2, 2, 5, 2, 2, 5, 2, 2, 5, 3, 4, 5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]);

// Each C prompt is a protected independent check. Its first attempt can only start here.
// A & B keep the original transition table and IDs. A later submission cannot erase a first sight.
function seventhStatus(at=today()){
 const rows=Object.keys(seven.groups).map(g=>{
  const c=seven.groups[g],q=bank[c];
  return {g,c,u:q.u,z:q.z,ids:solo.groups[g],first:{},attempts:[],pending:[],due:0,at,success:false};
 });
 const map=Object.fromEntries(rows.map(x=>[x.g,x]));
 for(const r of byPractice().reverse()){
  for(const k of r.ids){
   const q=bank[k],v=map[q.g];if(!v||!q.recall)continue;
   const m=mark(r,k),d=day(practiceEnd(r));
   if(m.flag==='pending')v.pending.push({r,k});
   if(q.seventh){
    const prevSight=v.attempts.length>0||has(db.itemReads||{},k)&&db.itemReads[k]<=practiceStart(r);
    const spaced=v.ids.every(id=>has(v.first,id))&&startDay(r)>=v.latest+7;
    const pass=m.flag==='pass'&&!r.flags[k]&&!m.archived;
    const e={r,m,d,pass,spaced,prevSight,qualified:!prevSight&&spaced&&pass};
    v.attempts.push(e);
   }else if(m.flag!=='pending'&&!m.archived&&answered(q,r.a[k])&&(!q.practical||r.performed[k])){
     v.first[k]??=d;
     v.latest=Math.max(v.latest??d,d);
   }
  }
 }
 for(const v of rows){
  v.count=Object.keys(v.first).length;
  v.last=v.attempts.at(-1);v.original=v.attempts[0];
  v.success=!!v.original?.qualified;
  v.due=v.count===2?(v.latest+7):0;
  const gap=v.due?Math.min(7,Math.max(0,at-v.latest)):0;
  const seen=v.last?2:(has(db.itemReads||{},v.c)?1:0);
  v.code=SEVEN_TABLE[((v.count*2+Number(!!v.pending.length))*8+gap)*3+seen];
  v.ready=v.code===3||v.code===4;
  v.protected=v.code===2||v.ready;
 }
 const due=rows.filter(x=>x.ready).sort((a,b)=>a.due-b.due||a.u-b.u);
 return {rows,map,due,passed:rows.filter(x=>x.success).length};
}
function startSeventh(g){
 if(db.current)return null;
 const v=seventhStatus().map[g];
 if(!v?.ready&&v?.code!==5)return null;
 return create([v.c],units.get(v.u).title+' · 七日复测','solo');
}
function protectedStart(ids,mode){
 if(!ids.some(k=>bank[k]?.seventh))return true;
 const view=seventhStatus();
 return ids.every(k=>{
   if(!bank[k].seventh)return true;
   const t=view.map[bank[k].g];
   return t.code===5||(t.ready&&mode==='solo'&&ids.length===1);
 });
}


// Dedicated hands-on records share local backup, clock, exit and resume but never a mock slot.
// On-device evaluation stores only boolean evidence for files. No names or binary data.
const stationSpecs={
 wform:{minutes:8,pts:4,checks:['GET 的方法与目的页','文本框与标签关联','必填与字段名','复选框键值和标签','提交按钮及勾选前后的参数'],self:[],hint:['核对 form 的 method 和 action。','检查 for 与 id 或包裹关系，实际点标签。','检查可输入、必填和 name。','复选框的 name、value 和标签缺一不可。','核对提交类型、按钮文字，以及选中和取消后的参数。']},
 wlayout:{minutes:12,pts:4,checks:['语义结构和内容','宽屏三列等宽','断点和窄屏排布','间距、内边距和圆角','四个宽度均可用'],self:[],hint:['检查 section.tiles、3 个 article、每个标题及说明。','核对 960 像素和断点右侧的列宽。','检查断点处和 375 像素的列数。','逐个检查间隙 12、内距 16、四角 14 像素。','检查固定宽度、裁切、溢出和相互遮挡。']},
 wwp:{minutes:14,pts:2,checks:['封面题名与正文','独立封面节','页码域和起点','六个标题层级','两级自动目录','更新后的标题'],self:['重开成品，封面单独一页且无页码','正文首页可见页码 1，后续连续','各目录链接均能定位到对应标题','已保存可编辑版，打印预览没有意外空页或溢出'],hint:['核对素材标题并替换分页占位文字。','插入下一页分节符。','断开页脚链接，正文页码由 1 开始。','更新标题名，同时应用两级标题样式。','插入自动目录，限制为前两级。','修改后更新整个目录并保存显示结果。']},
 wsheet:{minutes:14,pts:2,checks:['编号按文本保存','六行原始数据','六行公式','逐行引用和方向','显示格式与结果类型','逐行结果复算','两组合计','筛选列、边界与条件'],self:['重新打开，修改一项输入后相应公式结果正确联动，已恢复原值','在软件中逐个核对可见编号，确认筛选前后分组总数均正确'],hint:['导入时把编号列设为文本。','核对每个编号对应的类别和数值。','填满 E2 到 E7，保留公式。','逐行核对 C、D 列引用。','避免把数字和百分比存为文本。','全表重算后另存，核对是否保存了六个公式结果。','按题目给定的分组顺序，把数值写入 G1、G2。','在完整区域的 E 列使用数字筛选，核对是否包含等号。']},
 wshow:{minutes:12,pts:3,checks:['页数和文字顺序','共用图像及位置','动画触发标记','第三页返回首页'],self:['重开后核对实际会标图案，覆盖页面和位置正确','实际放映，三项逐个出现且单击次数正确','单击第三页的返回按钮后到达首页','已导出 PDF 并重开，三页文字清晰、版面无截断'],hint:['核对三页的顺序与逐页素材。','使用同一张会标，检查覆盖范围。','核对动画窗格中的单击与自动开始顺序。','为第三页对象设置到第一页的内部链接。']}
};
const stationTime=k=>stationSpecs[bank[k].g].minutes;
const stationIds=letter=>Object.keys(stationSpecs).map(g=>g+letter);
const stationOffice=k=>!!stationSpecs[bank[k].g].self.length;
const stationFileAnswer='已提交可编辑副本，保留检查结果';
function stationValid(r,active){
 if(r.mode!=='station')return !has(r,'product');
 if(!dict(r.product)||r.form!==undefined||r.paperId!==undefined||r.ids.length!==1&&r.ids.length!==5)return false;
 const which=r.ids[0].slice(-1);
 if(!['a','b'].includes(which)||r.ids.some(k=>!stationIds(which).includes(k)))return false;
 if(r.ids.length===5&&r.ids.join(':')!==stationIds(which).join(':'))return false;
 if(r.limit!==r.ids.reduce((a,k)=>a+stationTime(k),0))return false;
 for(const k of r.ids){
   const v=stationSpecs[bank[k].g],office=stationOffice(k),present=answered(bank[k],r.a[k]);
   if(office&&(present!==has(r.product,k)||present&&r.a[k]!==stationFileAnswer))return false;
   if(!office&&active&&has(r.product,k))return false;
   if(has(r.self,k)&&(!Array.isArray(r.self[k])||!office||!has(r.product,k)||r.self[k].some(j=>!number(j)||j>=v.self.length)))return false;
   if(has(r.performed,k))return false;
 }
 return safeMap(r.product,r.ids,(bits,k)=>answered(bank[k],r.a[k])&&Array.isArray(bits)&&bits.length===stationSpecs[bank[k].g].checks.length&&bits.every(v=>typeof v==='boolean'));
}
function stationGrade(r,k){
 const q=bank[k],v=stationSpecs[q.g],bits=r.product[k],max=20;
 const manualMax=v.self.length*2,autoMax=max-manualMax,base={max,autoMax,manualMax,manual:!!manualMax,autoPoints:0,selfPoints:0,points:0,waiting:0};
 if(!answered(q,r.a[k]))return {...base,flag:'blank',label:'未交成品'};
 if(!bits)return {...base,flag:'pending',waiting:autoMax,label:'待检测'};
 const autoPoints=bits.filter(Boolean).length*v.pts,selfPoints=(r.self[k]?.length||0)*2;
 const points=autoPoints+selfPoints,wait=manualMax&&!has(r.self,k);
 return {...base,flag:wait?'pending':points===max?'pass':'part',waiting:wait?manualMax:0,points,autoPoints,selfPoints,
  label:wait?'已核 '+autoPoints+' / '+autoMax+' · 待自查 '+manualMax:points+' / '+max+' 分'};
}
function startStation(ids){
 if(db.current||!Array.isArray(ids)||![1,5].includes(ids.length)||ids.some(k=>!bank[k]||!stationSpecs[bank[k].g]))return null;
 const t=ids[0].slice(-1).toUpperCase(),title=(ids.length===1?bank[ids[0]].topic:'五项成品')+' · 限时上机 '+t;
 return create(ids,title,'station',ids.reduce((a,k)=>a+stationTime(k),0));
}


function liveMark(r,k){
 if(r.mode==='station')return stationGrade(r,k);
 const q=bank[k],a=r.a[k],max=q.pts,actual=answered(q,a);
 if(!actual)return {label:'未作答',points:0,max,flag:'blank'};
 if(q.rules||isLab(q)&&r.manual[k]){
   if(!has(r.self,k))return {label:'待自评',points:0,max,flag:'pending',manual:true};
   let score=scorePart(q,r.self[k]);
   if(q.practical&&!r.performed[k])return {label:'仅写思路 · 0 分',points:0,max,flag:'plan',manual:true};
   return {label:'自评 '+score+' / '+max,points:score,max,flag:score===max?'pass':'part',manual:true};
 }
 if(isLab(q)){
   let v=r.tests[k];if(!v)return {label:'待核验',points:0,max,flag:'pending'};
   const ok=v.ok===v.all;
   return {label:ok?'用例通过':v.ok+' / '+v.all+' 组通过',points:ok?max:0,max,flag:ok?'pass':'miss'};
 }
 // 旧版无评分快照的已交卷导入记录保留当时接受的小数。新交卷先创建 marks。
 const legacy=!!r.end&&(!r.marks||!!r.importMarks);
 const oldDecimal=legacy&&
   ((k==='fxm11d'&&clean(a)==='-3.75')||(k==='fxm14d'&&clean(a)==='4.5'));
 let ok=oldDecimal||objective(q,a,r.shortRule===1,legacy);
 return {label:ok?'正确':'答错',points:ok?max:0,max,flag:ok?'pass':'miss'};
}
function summary(r,keys=r.ids){
 const s={max:0,earned:0,auto:0,autoMax:0,manual:0,manualMax:0,pending:0,pass:0,plan:0,blank:0,wrong:0,flagged:0};
 for(const k of keys){
   const m=mark(r,k),q=bank[k];
   s.max+=m.max;
   s.earned+=m.points;
   if(r.flags[k])s.flagged++;
   if(r.mode==='station'&&!m.archived){s.manualMax+=m.manualMax;s.manual+=m.selfPoints;s.autoMax+=m.autoMax;s.auto+=m.autoPoints}
   else if(m.manual||!m.archived&&q.rules){s.manualMax+=m.max;s.manual+=m.points}
   else {s.autoMax+=m.max;s.auto+=m.points}
   if(m.flag==='pending')s.pending++;
   else if(m.flag==='blank')s.blank++;
   else if(m.flag==='pass')s.pass++;
   else if(m.flag==='plan')s.plan++;
   else s.wrong++;
 }
 return s;
}
const fresh=()=>({schema:1,rev:0,plan:{target:'',minutes:20},current:null,history:[],notes:{},stars:{}});
const PAIR_RESULTS=[[[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], [[0, 0, 0], [1, 1, 1], [1, 1, 1], [1, 1, 1]], [[0, 0, 0], [1, 1, 1], [2, 2, 2], [2, 2, 2]], [[0, 0, 0], [1, 1, 1], [2, 2, 2], [3, 4, 5]]];
// Only exact form IDs are tracked. A click on a booklet is a request, not proof of reading.
// Record the earliest event for each source. Events after the timed start cannot taint the attempt.
const trailKeys=['previewRead','paperClicks','declaredRead'];
function noteExposure(id,prop='previewRead',when=Date.now()){
 if(!has(forms,id)||!trailKeys.includes(prop)||!number(when)||!when)return false;
 if(db.current?.form===id)return false;
 const cache=db[prop]??={};
 if(cache[id]&&cache[id]<=when)return false;
 cache[id]=when;save();return true;
}
function priorContact(p,r){
 const t=r?practiceStart(r):Infinity;
 const reasons=[];
 if(!p||!p.id)return reasons;
 const first=key=>db[key]?.[p.id]??Infinity;
 if(priorItems(p.id,r))reasons.push('预览过其中的题');
 if(first('keysRead')<=t&&has(db.keysRead||{},p.id))reasons.push('打开过本卷答案');
 if(first('previewRead')<=t&&has(db.previewRead||{},p.id))reasons.push('预览过空白题卷');
 if(first('declaredRead')<=t&&has(db.declaredRead||{},p.id))reasons.push('自行标记看过卷');
 const attempts=db.history.filter(v=>v.id!==r?.id&&practiceEnd(v)<=t&&v.ids.some(k=>p.ids.includes(k)));
 if(attempts.some(v=>v.mode==='paperlog'))reasons.push('已有同卷登记（纸笔）');
 if(attempts.some(v=>v.mode!=='paperlog'))reasons.push('交过含同题的练习');
 if(first('paperClicks')<=t&&has(db.paperClicks||{},p.id))reasons.push('点过本卷 PDF 链接');
 return reasons;
}
function knownBefore(p,r){return priorContact(p,r).length>0}
function comparable(a=roundInfo('a'),b=roundInfo('b')){
 const status=u=>!u.r?0:u.t.pending?1:knownBefore(u.p,u.r)?2:3;
 const rows=a.slots.map((left,i)=>{
   const right=b.slots[i];
   const timing=!left.r||!right.r||right.r.start<left.r.end?0:day(right.r.start)===day(left.r.end)?1:2;
   const verdict=PAIR_RESULTS[status(left)][status(right)][timing];
   return {left,right,timing,verdict};
 });
 const ok=rows.filter(v=>v.verdict===5);
 const sum=(what,field)=>ok.reduce((n,v)=>n+v[what].t[field],0);
 const left=sum('left','earned'),right=sum('right','earned');
 return {rows,n:ok.length,max:sum('left','max'),left,right,delta:ok.length?right-left:null};
}
// Conflicting attempts share a stable ID but diverge after an offline copy. Never overwrite either draft.
function differences(x){
 if(!x||!validate(x))throw Error('备考记录格式不正确');
 const local=new Map(db.history.map(r=>[r.id,r]));
 if(db.current)local.set(db.current.id,db.current);
 const stable=v=>Array.isArray(v)?'['+v.map(stable).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+stable(v[k])).join(',')+'}':JSON.stringify(v);
 const mismatch=(a,b)=>stable(a)!==stable(b);
 const runs=[],notes=[],stars=[];
 for(const b of [...x.history,...(x.current?[x.current]:[])]){
   const a=local.get(b.id);
   if(!a)continue;
   const changes=[];
   const sameIds=!mismatch(a.ids,b.ids);
   if(!sameIds)changes.push('题目顺序或内容');
   if(Boolean(a.end)!==Boolean(b.end))changes.push('交卷状态');
   if(a.end&&b.end&&a.end!==b.end)changes.push('交卷时间');
   if(Boolean(a.closedBook)!==Boolean(b.closedBook))changes.push('闭卷声明');
   if(a.mode!==b.mode||a.title!==b.title||a.start!==b.start||a.limit!==b.limit)changes.push('卷名、类型或计时');
   if(a.paperDate!==b.paperDate||a.paperClock!==b.paperClock)changes.push('实际作答日期');
   if(a.paperMins!==b.paperMins)changes.push('纸笔用时');
   const fields=[['a','原稿'],['self','自评分'],['flags','存疑'],['performed','实操'],['product','成品检查'],['tests','程序得分'],['manual','核分方式'],['lines','阅读依据'],['assist','提示与独立作答'],['causes','本题失分原因']];
   const diff=[];
   if(sameIds)a.ids.forEach((k,i)=>{
    const labels=fields.filter(([f])=>mismatch(a[f]?.[k],b[f]?.[k])).map(t=>t[1]);
    if(labels.length)diff.push({i,k,labels});
   });
   if(diff.length||changes.length)runs.push({a,b,diff,changes});
 }
 for(const k of Object.keys(x.notes))if(has(db.notes,k)&&mismatch(db.notes[k],x.notes[k]))notes.push(k);
 for(const k of Object.keys(x.stars))if(has(db.stars,k)&&db.stars[k]!==x.stars[k])stars.push(k);
 const plan=!!(db.plan.target||db.plan.minutes!==20)&&mismatch(db.plan,x.plan);
 return {runs,notes,stars,plan};
}
// Registered time controls original paper scores. Actual work dates drive the revision sequence.
// For a date with no time, place the entry at the end of that Beijing date, never in the future.
function validDay(value){
 return typeof value==='string'&&/^20\d\d-\d\d-\d\d$/.test(value)&&Number.isFinite(Date.parse(value))&&dateStr(Date.parse(value)/86400000)===value;
}
function validPaperDate(r){
 if(!has(r,'paperDate'))return !has(r,'paperClock');
 if(r.mode!=='paperlog'||!validDay(r.paperDate))return false;
 const cap=r.end||Math.max(r.start,Date.now());
 if(r.paperDate>dateStr(day(cap)))return false;
 return !has(r,'paperClock')||typeof r.paperClock==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(r.paperClock)&&Date.parse(r.paperDate+'T'+r.paperClock+':00+08:00')<=cap;
}
function practiceEnd(r){
 if(r.mode!=='paperlog'||!r.paperDate)return r.end;
 const clock=r.paperClock?r.paperClock+':00':'23:59:59.999';
 return Math.min(r.end||Date.now(),Date.parse(r.paperDate+'T'+clock+'+08:00'));
}
function practiceStart(r){
 if(r.mode!=='paperlog')return r.start;
 if(!r.paperDate)return r.start;
 return practiceEnd(r)-(r.paperClock?(r.paperMins||0)*60000:0);
}
function startDay(r){return day(practiceStart(r))}
function byPractice(){
 // Keep the registration order visible in history, and break ties by the existing order.
 return db.history.slice().sort((a,b)=>practiceEnd(b)-practiceEnd(a)||b.end-a.end);
}
function seenBefore(k,r){
 const before=r?practiceStart(r):Infinity;
 if(has(db.itemReads||{},k)&&db.itemReads[k]<=before)return true;
 const q=bank[k],check=q?.slot&&has(forms,q.slot)?q.slot:null;
 if(check&&['keysRead',...trailKeys].some(name=>has(db[name]||{},check)&&db[name][check]<=before))return true;
 return db.history.some(h=>h.id!==r?.id&&practiceEnd(h)<=before&&h.ids.includes(k));
}
function paperWhen(r){
 if(r.mode!=='paperlog')return '';
 return r.paperDate?'纸笔完成于 '+r.paperDate+(r.paperClock?' '+r.paperClock:'（未填时刻，同日按日末排序，最晚到登记时）'):'实际日期未填，复习顺序按登记时间估算';
}
function earnedStats(r,keys=r.ids){
 const t=summary(r,keys);
 let waitMax=0,auto=0,manual=0;
 for(const k of keys){
  const m=mark(r,k);
  if(m.flag==='pending'){
    if(r.mode==='station'&&!m.archived){waitMax+=m.waiting;if(m.manual)manual+=m.waiting;else auto+=m.waiting;continue}
    waitMax+=m.max;if(m.manual||bank[k].rules)manual+=m.max;else auto+=m.max;
  }
 }
 return {...t,waitMax,gradedMax:t.max-waitMax,autoDone:t.autoMax-auto,manualDone:t.manualMax-manual};
}

function noteSet(ids){
 if(db.current&&db.current.ids.some(k=>ids.includes(k)))return;
 let dirty=false;
 for(const k of ids){
  if(!has(bank,k)||has(db.itemReads||{},k))continue;
  db.itemReads??={};db.itemReads[k]=Date.now();dirty=true;
 }
 if(dirty)save();
}
function priorItems(id,r){
 const p=forms[id];if(!p)return false;
 const t=r?practiceStart(r):Infinity;
 return p.ids.some(k=>has(db.itemReads||{},k)&&db.itemReads[k]<=t);
}
// Content change detector, not an authentication mechanism. No user input is fingerprinted.
const rubricEdition='20261226.4';
// These exact versions only clarify wording or worked answers. Preserve the
// existing mark ID for this pair alone. A later change to the prompt, rubric
// or variants still receives a new ID and follows the normal archive path.
const compatibleReadings=Object.freeze({
 fxb23b:["1910lm3","1odbd65"],
 fxe11d:["1nhtjjq","1i68871"],
 fxe44b:["17675t5","shmfom"],
 fxm05d:["1nkk8g5","i6bbdf"],
 fxm16c:["15hbmzx","17d6w97"],
 fxm16d:["1rbyyod","w15erv"],
 fxm18a:["1ai27qe","1o0khzd"],
 fxm19a:["1hyffsy","3qu9kx"],
 fxm19b:["1jdh0hz","1gytl4y"],
 fxm19t:["t1eu0m","jcyfcm"],
 fxs10d:["13ulo2v","141rfjk"],
 solo17a:["x848wi","1lx2dle"],
 solo17b:["ktzxwk","7ilguf"],
 solo18b:["1b0eaj0","1s8jwe9"],
 solo24c:["1mk7rvu","nlu6au"],
 solo28b:["1ywtuiz","1t6r4k8"],
 solo34b:["1o1fvpi","1utgv02"],
 solo37a:["k4xw79","1s5jl7j"],
 solo41b:["1eu9jcz","2g7ykb"],
 solo42c:["gnm320","winvmc"],
 solo46b:["a5rgah","t8oucz"],
 solo52b:["r8arg","1m4mndx"],
 solo81a:["1ng2ui7","rg139s"],
 solo85c:["1dkqksv","15o8cir"],
 solo86c:["mi118b","1f5oao5"],
 wmaila:["1bhdux8","1neetha"]
});
const itemTags=new WeakMap();
function itemTag(q){
 if(!itemTags.has(q)){
  const edition=strictLayout(q)?rubricEdition+'-layout-1':rubricEdition;
  const text=JSON.stringify([edition,q,variantsFor(q)]);let x=2166136261;
  for(let i=0;i<text.length;i++)x=Math.imul(x^text.charCodeAt(i),16777619);
  const tag=(x>>>0).toString(36),prior=compatibleReadings[q.id];
  itemTags.set(q,prior&&tag===prior[0]?prior[1]:tag);
 }
 return itemTags.get(q);
}
function validMarks(r){
 if(!has(r,'marks'))return !has(r,'importMarks');
 if(!r.end||has(r,'importMarks')&&r.importMarks!==true)return false;
 return safeMap(r.marks,r.ids,m=>Array.isArray(m)&&m.length===5
   &&typeof m[0]==='string'&&/^[a-z0-9]{1,10}$/.test(m[0])
   &&['blank','part','miss','plan','pass','pending'].includes(m[1])
   &&number(m[2])&&number(m[3])&&m[3]>0&&m[3]<=100&&m[2]<=m[3]&&typeof m[4]==='boolean'
   &&(m[1]==='pass'?m[2]===m[3]:m[1]==='part'?m[2]<m[3]:m[1]==='pending'&&r.mode==='station'?m[2]<m[3]:m[2]===0));
}
function archived(r,k){
 const m=r.marks?.[k];
 return !!m&&m[0]!==itemTag(bank[k]);
}
function mark(r,k){
 if(!archived(r,k))return liveMark(r,k);
 const [,flag,points,max,manual]=r.marks[k];
 return {flag,points,max,manual,archived:true,label:flag==='pending'?'旧题待核':'原计分 '+points+' / '+max};
}
function sealMarks(r,k){
 if(!r?.end)return;
 r.marks??={};
 for(const id of k?[k]:r.ids){
   if(archived(r,id))continue;
   const m=liveMark(r,id);
   r.marks[id]=[itemTag(bank[id]),m.flag,m.points,m.max,!!m.manual];
 }
}
function imported(r){
 if(!r.end||r.marks)return r;
 const copy={...r,importMarks:true};sealMarks(copy);return copy;
}

function validRun(r,active){
 if(!dict(r)||typeof r.id!=='string'||!/^[a-z0-9-]{5,60}$/.test(r.id)||r.expired!=null&&typeof r.expired!=='boolean'||typeof r.title!=='string'||r.title.length>86||!r.title.trim()||!['exam','practice','retest','plan','diagnostic','mock','paperlog','solo','sprint','station'].includes(r.mode))return false;
 let ids=r.ids;
 if(!Array.isArray(ids)||!ids.length||ids.length>100||new Set(ids).size!==ids.length||ids.some(k=>typeof k!=='string'||!has(bank,k)))return false;
 if(!matchesForm(r)||!validPaperDate(r)||!validMarks(r))return false;
 if(!number(r.start)||r.start<1||!number(r.limit)||r.limit>240||!number(r.pos)||r.pos>=ids.length)return false;
 if(active?r.end!==0:(!number(r.end)||r.end<r.start))return false;
 if(r.shortRule!==undefined&&(r.shortRule!==1||!ids.some(k=>bank[k].short)))return false;
 if(r.lines!==undefined&&(r.mode==='paperlog'||!safeMap(r.lines,ids,acceptableLines)))return false;
 if(r.spent!==undefined&&(!safeMap(r.spent,ids,v=>number(v))||Object.values(r.spent).reduce((t,n)=>t+n,0)>(r.limit?r.limit*60000:4102444800000)))return false;
 if(!safeMap(r.a,ids,(v,k)=>{
    const q=bank[k];return q.opts?Array.isArray(v)&&new Set(v).size===v.length&&v.length<=(q.kind==='choice'?1:q.opts.length)&&v.every(o=>q.opts.includes(o)):typeof v==='string'&&v.length<=8000;
 }))return false;
 if(!safeMap(r.flags,ids,v=>typeof v==='boolean')||!safeMap(r.performed,ids,(v,k)=>typeof v==='boolean'&&!!bank[k].practical)||!safeMap(r.manual,ids,(v,k)=>typeof v==='boolean'&&isLab(bank[k])))return false;
 if(!safeMap(r.self,ids,(v,k)=>Array.isArray(v)&&new Set(v).size===v.length&&v.every(n=>number(n)&&n<(bank[k].rules?.length??bank[k].pts))&&answered(bank[k],r.a[k])&&(bank[k].rules||isLab(bank[k])&&r.manual[k])))return false;
 if(!safeMap(r.tests,ids,(v,k)=>dict(v)&&isLab(bank[k])&&answered(bank[k],r.a[k])&&v.all===bank[k].cases.length&&number(v.ok)&&v.ok<=v.all&&typeof v.msg==='string'&&v.msg.length<1200))return false;
 if(r.mode==='paperlog'&&!active&&r.ids.some(k=>isLab(bank[k])&&answered(bank[k],r.a[k])&&(!r.manual[k]||r.tests[k])))return false;
 if(!stationValid(r,active))return false;
 if(has(r,'closedBook')&&(r.mode!=='mock'||typeof r.closedBook!=='boolean'))return false;
 if(has(r,'assist')&&(!safeMap(r.assist,ids,(x,k)=>['hint','own','outside'].includes(x)&&!bank[k].recall&&!['mock','station','paperlog'].includes(r.mode)&&!(x==='hint'&&r.limit))))return false;
 if(has(r,'causes')&&(active||!safeMap(r.causes,ids,x=>['概念不清','条件看漏','运算出错','语法或格式','步骤不完整','时间不足','猜对了','其他'].includes(x))))return false;
 return !active||[r.self,r.tests,r.manual].every(t=>!Object.keys(t).length);
}
function validate(x){
 if(!dict(x)||x.schema!==1||!number(x.rev)||!dict(x.plan)||![10,20,30,45,60,90].includes(x.plan.minutes)||typeof x.plan.target!=='string'||x.plan.target&&(!/^(20\d\d)-\d\d-\d\d$/.test(x.plan.target)||!Number.isFinite(Date.parse(x.plan.target))||dateStr(Date.parse(x.plan.target)/86400000)!==x.plan.target))return false;
 for(const prop of trailKeys)if(has(x,prop)&&!safeMap(x[prop],Object.keys(forms),v=>number(v)&&v>0))return false;
 if(has(x,'itemReads')&&!safeMap(x.itemReads,Object.keys(bank),v=>number(v)&&v>0))return false;
 if(x.keysRead!==undefined&&!safeMap(x.keysRead,Object.keys(forms),v=>number(v)&&v>0))return false;
 if(!Array.isArray(x.history)||x.history.length>5000||!x.history.every(r=>validRun(r,false))||(x.current!==null&&!validRun(x.current,true)))return false;
 const ids=x.history.concat(x.current||[]).map(r=>r.id);
 return new Set(ids).size===ids.length&&safeMap(x.notes,Object.keys(groups),v=>dict(v)&&typeof v.text==='string'&&v.text.length<=500&&typeof v.cause==='string'&&v.cause.length<=26)&&safeMap(x.stars,Object.keys(groups),v=>typeof v==='boolean');
}
let db=fresh(),raw=null,warning='',locked=false,offline=false;
function init(){
 try{
   raw=localStorage.getItem(key);
   if(raw!=null){
     let x=JSON.parse(raw);
     if(!validate(x))throw new Error('bad format');
     db=x;
   }
   localStorage.setItem(key+'.probe','1');localStorage.removeItem(key+'.probe');
 }catch(e){
   if(raw!=null&&db.rev===0){warning='已有备考记录格式异常，已保护原记录。当前修改仅在本页保留，请导出备份。';locked=true;}
   else {offline=true;warning='浏览器暂时不能保存。关闭页面前请导出备份，否则本次记录会丢失。'}
 }
}
init();
function warn(){
 document.querySelectorAll('.ex-save-alert').forEach(n=>{n.hidden=!warning;n.textContent=warning});
 document.querySelectorAll('[data-save]').forEach(n=>n.textContent=warning?'仅本页保留':'已保存到本机');
}
function save(){
 db.rev++;
 if(locked||offline){warn();return false;}
 try{
   if(localStorage.getItem(key)!==raw){
     warning='其他标签页已修改记录。已暂停写入以保护两份进度，请先导出本页再刷新。';locked=true;warn();return false;
   }
   const text=JSON.stringify(db);
   localStorage.setItem(key,text);raw=text;warning='';warn();
   window.dispatchEvent?.(new Event('qike:change'));return true;
 }catch(e){warning='写入失败，可能是空间不足。请先导出备份，本页可以继续作答。';warn();return false;}
}
addEventListener('storage',e=>{
 if(e.key!==key&&e.key!==null)return;
 if(e.newValue===raw)return;
 // The paper desk mounts validation only. It has no editable exam form or
 // exam draft and can adopt a fully validated change from the classroom.
 if(window.QikePaperPage&&!locked&&!offline&&!warning&&e.key===key&&e.newValue!==null){
   try{
     const updated=JSON.parse(e.newValue);
     if(validate(updated)&&localStorage.getItem(key)===e.newValue){
       for(const k of Object.keys(db))delete db[k];
       Object.assign(db,updated);raw=e.newValue;return;
     }
   }catch{}
 }
 locked=true;warning='另一页的备考记录有更新。当前页只在内存中保留，请导出后刷新。';warn();
});
addEventListener('beforeunload',e=>{if(!window.QikePaperPage&&warning&&db.rev){e.preventDefault();e.returnValue='';}});
// Keep the shared db reference used by the exam screens. The sync controller
// checks for a safe view, local edits and competing tabs before replacing it.
function readyForSync(){
 return !locked&&!offline&&!warning&&localStorage.getItem(key)===raw&&
   (raw===null?JSON.stringify(db)===JSON.stringify(fresh()):JSON.stringify(db)===JSON.stringify(JSON.parse(raw)));
}
function replaceForSync(x){
 if(!readyForSync()||!validate(x)||x.rev!==db.rev)throw Object.assign(Error('CHANGED'),{code:'CHANGED'});
 const next={...x,rev:db.rev+1};
 if(!validate(next))throw Error('invalid revision');
 const text=JSON.stringify(next);
 localStorage.setItem(key,text);
 for(const k of Object.keys(db))delete db[k];
 Object.assign(db,next);raw=text;
}
function merge(x){
 if(!x)return 0;
 if(!validate(x))throw Error('备考记录格式不正确');
 let n=0;
 const old=new Set(db.history.map(z=>z.id));if(db.current)old.add(db.current.id);
 if(db.history.length+x.history.filter(r=>!old.has(r.id)).length>5000)throw Error('备考记录数量超出限制');
 for(const r of x.history)if(!old.has(r.id)){db.history.push(imported(r));n++}
 db.history.sort((a,b)=>b.end-a.end);
 if(!db.current&&x.current&&!old.has(x.current.id)){db.current=x.current;n++}
 for(const prop of ['stars','notes'])for(const [k,v]of Object.entries(x[prop]))if(!has(db[prop],k)){db[prop][k]=v;n++}
 for(const prop of [...trailKeys,'itemReads'])if(x[prop])for(const [id,t]of Object.entries(x[prop])){
   db[prop]??={};
   if(!db[prop][id]||db[prop][id]>t){db[prop][id]=t;n++}
 }
 if(x.keysRead)for(const [id,t]of Object.entries(x.keysRead)){
   db.keysRead??={};if(!db.keysRead[id]||db.keysRead[id]>t){db.keysRead[id]=t;n++}
 }
 if(!db.plan.target&&db.plan.minutes===20){db.plan=x.plan;}
 save();return n;
}
function create(ids,title,mode='practice',limit=0,form){
 if(db.current)return null;
 if(!ids.length||ids.some(k=>!has(bank,k))||ids.length>100||new Set(ids).size!==ids.length)throw Error('题单异常');
 if(!Number.isInteger(limit)||limit<0||limit>240)throw Error('时间范围');
 const r={id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9),ids:[...ids],title,mode,start:Date.now(),limit,pos:0,end:0,flags:{},a:{},self:{},tests:{},manual:{},performed:{}};
 if(!protectedStart(ids,mode))return null;
 if(mode==='station'){r.product={};if(!stationValid(r,true))return null}
 if(ids.some(k=>bank[k].short))r.shortRule=1;
 if(mode==='paperlog'){r.paperId=form;r.paperMins=0}
 else if(form!==undefined)r.form=form;
 if(!matchesForm(r))throw Error('模拟卷数据与原卷不符');
 db.current=r;save();return r;
}
function remaining(r,now=Date.now()){return r.limit>0?Math.max(0,Math.ceil((r.start+r.limit*60000-now)/1000)):Infinity}
function finish(r,now=Date.now()){
 if(!r||db.current!==r||r.end)return;
 r.expired=remaining(r,now)<=0;
 r.end=r.expired?r.start+r.limit*60000:Math.max(now,r.start);
 if(r.mode==='paperlog')for(const k of r.ids)if(isLab(bank[k])&&answered(bank[k],r.a[k]))r.manual[k]=true;
 sealMarks(r);db.history.unshift(r);db.current=null;save();return r;
}
function historyStats(){
 const result={},now=today();let todayCount=0;
 const ordered=byPractice();
 for(let i=ordered.length-1;i>=0;i--){
   const r=ordered[i],d=day(practiceEnd(r)),online=r.mode!=='paperlog';
   for(const k of r.ids){
     const q=bank[k],m=mark(r,k);
     if(m.flag==='pending'){if(online&&d===now&&answered(q,r.a[k]))todayCount++;continue;}
     const s=result[q.g]??={level:0,due:0,last:'',misses:0,count:0,pass:0,seen:{},attempts:0};
     const ok=m.flag==='pass'&&!r.flags[k], prev=s.level;
     // A flagged correct answer is due too. Self-rated progress is recorded independently.
     const event=!ok?0:k===s.last?1:startDay(r)>=s.due?3:2;
     s.level=map[prev][event];
     if(!ok){s.misses++;s.error=k;s.cause=m.flag==='pass'?'答对但存疑':m.label;s.missedAt=r.id}
     if(s.level===1)s.due=d;
     else if(s.level!==prev||event===3)s.due=d+sched[s.level];
     s.last=k;s.run=r.id;s.date=d;s.seen[k]=(s.seen[k]||0)+1;s.count++;
     if(m.flag==='pass')s.pass++;
     if(m.flag!=='blank'){s.attempts++;if(online&&d===now)todayCount++}
   }
 }
 const all=Object.entries(result);
 const errors=all.filter(([,s])=>s.level===1).sort((a,b)=>a[1].date-b[1].date||b[1].misses-a[1].misses).map(([g])=>g);
 const due=all.filter(([,s])=>s.level>1&&s.due<=now).sort((a,b)=>a[1].due-b[1].due).map(([g])=>g);
 const open=db.history.filter(h=>h.ids.some(k=>mark(h,k).flag==='pending'));
 const guarded=new Set(seventhStatus(now).rows.filter(t=>t.protected).map(t=>t.g));
 return {states:result,errors,due,open,todayCount,guarded};
}
function next(g,stats=historyStats(),exclude=''){
 const state=stats.states[g], ids=available(g,stats), last=state?.last;
 let candidates=ids.filter(k=>k!==exclude&&k!==last);
 if(!candidates.length)candidates=ids.filter(k=>k!==exclude);
 if(!candidates.length)return ids[0];
 const seen=k=>(state?.seen?.[k]||0)+(has(db.itemReads||{},k)?0.5:0);
 return candidates.sort((a,b)=>seen(a)-seen(b))[0];
}
// Exclude previously submitted or previewed items. Check the variants themselves, not their siblings.
function freshSet(s=historyStats()){
 const options=Object.entries(initial.groups).filter(([,ids])=>ids.length>2);
 const unused=new Set(exposure(options.flatMap(([,ids])=>ids.slice(2))).fresh.filter(k=>!has(db.itemReads||{},k)));
 const choices=Object.fromEntries(options.map(([g,ids])=>[g,ids.slice(2).filter(k=>unused.has(k))]));
 const valid=Object.keys(choices).filter(g=>choices[g].length);
 const chosen=balanced(valid,8,s).map(g=>choices[g][0]);
 return {ids:chosen,left:unused.size,choices};
}
const eligible=(g,kind)=>{const x=bank[groups[g][0]];return kind==='auto'?!x.rules&&!isLab(x):kind==='write'?!!x.rules:kind==='lab'?isLab(x):true;};
function pool(area='',u=0,kind='all'){
 return mainGroups.filter(g=>{
   const q=bank[groups[g][0]];
   return (!area||q.z===area)&&(!u||q.u===+u)&&eligible(g,kind);
 });
}
function ordered(gs,stats){
 const tier=g=>{const s=stats.states[g];return s?.level===1?0:s?.due<=today()?1:!s?2:3;};
 const rank=g=>[tier(g),stats.states[g]?.count||0,stats.states[g]?.date||0];
 const counters={};
 return gs.map((g,i)=>({g,k:rank(g),i})).sort((a,b)=>a.k[0]-b.k[0]||a.k[1]-b.k[1]||a.k[2]-b.k[2]||a.i-b.i).map(({g})=>g);
}
function balanced(gs,n,stats){
 const recent=zoneNames.map((z,i)=>({z,i,v:gs.filter(g=>bank[groups[g][0]].z===z).reduce((a,g)=>a+(stats.states[g]?.attempts||0),0)}));
 const buckets=recent.sort((a,b)=>a.v-b.v||a.i-b.i).map(({z})=>ordered(gs.filter(g=>bank[groups[g][0]].z===z),stats));
 let out=[];
 for(let r=0;r<gs.length&&out.length<n;r++){
   for(let b of buckets)if(b[r]&&out.length<n)out.push(b[r]);
 }
 return out;
}
function daily(stats=historyStats()){
 const available=pool('','','auto'),weak=stats.errors.concat(stats.due).filter(g=>eligible(g,'auto'));
 const n=Math.max(4,Math.min(28,Math.floor(db.plan.minutes/2)));
 const gs=[...new Set([...weak,...balanced(available,n,stats)])].slice(0,n);
 return gs.map(g=>next(g,stats));
}
function diagnostic(stats=historyStats()){
 const gs=zoneNames.map((z,i)=>{
   const rows=pool(z,0,'auto').filter(g=>!bank[groups[g][0]].passage);
   return ordered([seed[i],...rows.filter(g=>g!==seed[i])],stats)[0];
 });
 return gs.map(g=>next(g,stats));
}
function fromLessons(){
 const list=new Set();
 try{
  for(const k of Object.keys(localStorage).filter(k=>k.startsWith(classPrefix))){
   const s=k.slice(classPrefix.length);if(!/^(repairs|practice|progress\/unit)\//.test(s))continue;
   let v;try{v=JSON.parse(localStorage.getItem(k))}catch{continue}
   if(!v)continue;
   if(s.startsWith('repairs/')&&v.state!=='ok'&&units.has(v.unit))list.add(v.unit);
   if(s.startsWith('practice/')&&(window.studyShelf?.needsRetry?.(v)??(v.state==='retry'||v.state==='draft'&&v.outcome==='retry'))){
    const ref=window.LIBRARY.items[s.slice(9,s.lastIndexOf('/'))];
    if(ref&&units.has(ref.unit))list.add(ref.unit);
   }
   if(s.startsWith('progress/unit/')&&v.done&&!v.mix&&day(v.done)<today())list.add(+s.split('/')[2]);
  }
 }catch{}
 return [...list].filter(id=>units.has(id));
}
// Time budgets are practice-volume estimates. No focus monitoring or time tracking.
const effort=q=>(q.recall||q.written)?q.minutes:isLab(q)?12:q.practical?15:q.counter?14:q.rules?8:q.passage?3:2;
function exposure(ids,until=null){
 const prior=new Set();
 for(const r of db.history)if(!until||practiceEnd(r)<=practiceStart(until)&&r.id!==until.id)for(const k of r.ids)prior.add(k);
 const seen=ids.filter(k=>prior.has(k)),fresh=ids.filter(k=>!prior.has(k));
 return {seen,fresh};
}
function studyWeek(s=historyStats()){
 const start=today(),target=db.plan.target?Date.parse(db.plan.target)/86400000:null;
 const activeTarget=target!=null&&target>=start?target:null,minutes=db.plan.minutes;
 const size=activeTarget===null?7:Math.min(7,activeTarget-start+1);
 const spent=db.history.filter(r=>r.mode!=='paperlog'&&day(r.end)===start).reduce((v,r)=>v+r.ids.reduce((n,k)=>n+(answered(bank[k],r.a[k])?(r.mode==='station'?stationTime(k):effort(bank[k])):0),0),0);
 const plan=[],reserved=new Set(),gs=[...mainGroups,...Object.keys(mock.groups).filter(g=>s.states[g]),...Object.keys(solo.groups),...Object.keys(written.groups).filter(g=>s.states[g])],qof=g=>bank[groups[g][0]];
 const allWeak=new Set(s.errors);
 const exposureCount=Object.fromEntries(zoneNames.map(z=>[z,0]));
 for(const r of db.history)if(day(practiceEnd(r))>=start-6)for(const k of r.ids)if(answered(bank[k],r.a[k]))exposureCount[bank[k].z]++;
 const pending=new Set(s.open.flatMap(r=>r.ids.filter(k=>mark(r,k).flag==='pending').map(k=>bank[k].g)));
 const lessonSet=new Set(fromLessons());
 const stageFor=d=>activeTarget===null?'轮换训练':activeTarget-d===0?'目标日轻练':activeTarget-d<=2?'考前回顾':activeTarget-d<=7?'考前巩固':'轮换训练';
 const rotation=[
  ['math','computer_basics'],['english','network'],['c_language','database'],
  ['web_design','office'],['math','english'],['network','computer_basics'],
  ['database','c_language','office','web_design']
 ];
 const first=(start+3)%7;
 const attempted=g=>s.states[g]?.count||0;
 for(let i=0;i<size;i++){
   const d=start+i,phase=stageFor(d),end=activeTarget!==null&&activeTarget-d<=2;
   const focus=rotation[(first+i)%7];
   const max=d===activeTarget?Math.min(12,minutes):minutes;
   const used=i?0:Math.min(max,spent),left=max-used;
   const training=[],why={},byReason={},inPlan=new Set();
   let cost=0;
   const dist=activeTarget===null?3:Math.min(3,activeTarget-d);
   const room=g=>!s.guarded?.has(g)&&admit(dist,!s.states[g],qof(g))&&!reserved.has(g)&&!pending.has(g)&&!inPlan.has(g)&&cost+effort(bank[next(g,s)])<=left;
   const push=(g,reason)=>{
    if(!room(g))return false;
    inPlan.add(g);reserved.add(g);training.push(next(g,s));cost+=effort(bank[next(g,s)]);
    exposureCount[qof(g).z]++;
    why[g]=reason;byReason[reason]=(byReason[reason]||0)+1;
    return true;
   };
   const nextDue=gs.filter(g=>s.states[g]?.level>1&&s.states[g].due<=d).sort((a,b)=>s.states[a].due-s.states[b].due);
   const debt=[...s.errors,...nextDue].filter(g=>!s.guarded?.has(g)&&!reserved.has(g)&&!pending.has(g));
   for(const g of debt)push(g,allWeak.has(g)?'待订正':'到期复习');
   const long=gs.filter(g=>!eligible(g,'auto')&&!s.states[g]);
   // Leave the final two days for previously attempted groups. The student can still opt into a separate test.
   const activeIds=new Set(gs.filter(g=>s.states[g]?.level===1).map(g=>qof(g).u));
   if(!end&&left-cost>=8){
    const candidates=long.filter(g=>room(g)&&(max>10||focus.includes(qof(g).z))).sort((a,b)=>Number(!(qof(a).recall&&activeIds.has(qof(a).u)))-Number(!(qof(b).recall&&activeIds.has(qof(b).u)))||
      Number(!focus.includes(qof(a).z))-Number(!focus.includes(qof(b).z))||
      Number(!lessonSet.has(qof(a).u))-Number(!lessonSet.has(qof(b).u))||
      ((gs.indexOf(a)+d)%gs.length)-((gs.indexOf(b)+d)%gs.length));
    if(candidates[0])push(candidates[0],qof(candidates[0]).recall?'独立作答':isLab(qof(candidates[0]))?'编程实测':qof(candidates[0]).practical?'实操核验':'分步作答');
   }
   const short=gs.filter(g=>eligible(g,'auto')&&room(g)&&!qof(g).passage);
   const priority=short.filter(g=>!s.states[g]&&lessonSet.has(qof(g).u));
   for(const g of priority.slice(0,2))push(g,'课堂回补');
   const focusOrder=[...focus,...zoneNames.filter(z=>!focus.includes(z))].sort((a,b)=>Number(exposureCount[a]>0)-Number(exposureCount[b]>0));
   // Never bring a recently passed group forward just to fill time.
   const queues=focusOrder.map(z=>short.filter(g=>qof(g).z===z&&!s.states[g]&&room(g)));
   if(!end){
    let index=0;
    while(left-cost>=2&&queues.some(q=>q.length>index)){
      for(let j=0;j<queues.length;j++){
       const g=queues[j][index];
       if(g)push(g,end?'基础回顾':'新考点');
      }
      index++;
    }
   }
   if(!training.length&&left>=3&&!end){
     for(const g of gs.filter(g=>qof(g).passage&&!attempted(g)))push(g,'英语阅读');
   }
   plan.push({d,phase,max,used,cost,training,focus,why,byReason,waiting:debt.filter(g=>!reserved.has(g)).length});
 }
 return {rows:plan,expired:target!==null&&target<start,spent,minutes,activeTarget};
}

// Only a complete timed form creates a rehearsal record. Ordinary drills and printed work cannot fill a slot.
function matchesForm(r){
 if(r.mode==='paperlog'){
   const p=paperSource(r.paperId);
   return !!p&&!has(r,'form')&&r.limit===0&&!r.expired&&r.title===paperName(r.paperId)
     &&(!has(r,'paperMins')||number(r.paperMins)&&r.paperMins<=600)
     &&!has(r,'spent')&&r.ids.length===p.ids.length&&r.ids.every((k,i)=>p.ids[i]===k);
 }
 if(has(r,'paperId')||has(r,'paperMins'))return false;
 if(r.mode==='solo'&&r.ids.some(k=>!bank[k].recall))return false;
 if(r.mode!=='mock')return !has(r,'form');
 if(typeof r.form!=='string'||!has(forms,r.form))return false;
 const p=forms[r.form];
 return p.title===r.title&&r.limit===p.min&&p.ids.length===r.ids.length&&r.ids.every((k,i)=>k===p.ids[i]);
}
function beginForm(code){
 if(db.current||!has(forms,code))return null;
 const m=forms[code];return create(m.ids,m.title,'mock',m.min,code);
}
// A retry can select only the correction task or a question already returned to this learner.
// On the first correction prefer the separate T item. A new form is excluded even after a refresh.
function available(g,s){
 const row=groups[g];
 if(has(seven.groups,g))return row.filter(k=>!bank[k].seventh||s?.states[g]?.seen?.[k]>0);
 if(!has(mock.groups,g))return row;
 const state=s?.states[g];
 return row.filter(k=>bank[k].side===2||state?.seen?.[k]>0);
}
function sourceTask(k){
 const q=bank[k];
 if(q.seventh)return db.history.some(r=>r.ids.includes(k));
 return !q.slot||q.side===2||db.history.some(r=>r.ids.includes(k));
}
function scorePart(q,points){return points.reduce((s,i)=>s+(q.weights?.[i]??1),0)}
function sections(r){
 const p=forms[r.form];
 if(!p)return [];
 return p.parts.map(t=>{
  const ids=r.ids.slice(t.start,t.start+t.count),totals=summary(r,ids);
  return {...t,ids,totals,minutesUsed:ids.reduce((z,k)=>z+(r.spent?.[k]||0),0)/60000};
 });
}
function roundInfo(key='a'){
 const form=['a','b','c','d'].includes(key)?key:'a';
 const slots='mebps'.split('').map(c=>{
   const p=forms[c+form],all=db.history.filter(r=>r.mode==='mock'&&r.form===p.id)
     .sort((a,b)=>a.start-b.start||a.end-b.end||a.id.localeCompare(b.id));
   const r=all[0]||null, t=r?summary(r):null;
   const live=db.current?.form===p.id?db.current:null;
   const pendingIndex=r?r.ids.findIndex(k=>mark(r,k).flag==='pending'):-1;
   return {p,r,t,live,trials:all.length,pendingIndex};
 });
 const submitted=slots.filter(u=>u.r).length;
 const waiting=slots.filter(u=>u.t?.pending);
 const pending=waiting.length,unmarked=waiting.reduce((a,u)=>a+u.t.pending,0);
 const phase=window.MOCK_PHASE[submitted][pending];
 const total=phase===3?slots.reduce((n,u)=>n+u.t.earned,0):null;
 const active=slots.find(u=>u.live),todo=slots.find(u=>!u.r),check=waiting[0];
 const auto=phase===3?slots.reduce((n,u)=>n+u.t.auto,0):null;
 const manual=phase===3?slots.reduce((n,u)=>n+u.t.manual,0):null;
 return {form,slots,submitted,pending,unmarked,phase,total,auto,manual,active,todo,check};
}
function priorities(round,s){
 const tasks=[],now=today();
 for(const {p,r} of round.slots)if(r)r.ids.forEach((k,i)=>{
  const q=bank[k],m=mark(r,k);
  if(m.flag==='pending'||m.flag==='pass'&&!r.flags[k])return;
  const state=s.states[q.g];if(!state)return;
  const lost=m.max-m.points;
  const action=state.level===1?'wrong':state.due<=now?'due':'later';
  tasks.push({p,r,q,k,i,m,lost,action,when:state.due,again:state.misses>1,variant:next(q.g,s)});
 });
 const rank={wrong:0,due:1,later:2};
 return tasks.sort((x,y)=>rank[x.action]-rank[y.action]||Number(y.again)-Number(x.again)||y.lost-x.lost||x.i-y.i);
}
function comparison(left,right){
 const groups={again:[],lost:[],gain:[],both:[],waiting:[]};
 for(let pos=0;pos<left.slots.length;pos++){
  const a=left.slots[pos],b=right.slots[pos];
  if(!a.r||!b.r)continue;
  a.r.ids.forEach((ak,i)=>{
   const bk=b.r.ids[i],ar=mark(a.r,ak),br=mark(b.r,bk);
   const passA=ar.flag==='pass'&&!a.r.flags[ak],passB=br.flag==='pass'&&!b.r.flags[bk];
   const label=ar.flag==='pending'||br.flag==='pending'?'waiting':passA?(passB?'both':'lost'):passB?'gain':'again';
   groups[label].push({a,b,ak,bk,i,ar,br});
  })
 }
 return groups;
}

// The solo bank is separate from routine questions and fixed mock pairs.
// A graded event receives credit on its submission day. No credit from reading a solution.
function recalled(s=historyStats()){
 const rows=Object.entries(solo.groups).map(([g,ids])=>{
  const u=bank[ids[0]].u;
  return {g,ids,u,topic:bank[ids[0]].topic,z:bank[ids[0]].z,state:0,days:{},count:0,open:[],hold:false,weak:0,due:0};
 });
 const byGroup=Object.fromEntries(rows.map(t=>[t.g,t]));
 const byUnit=Object.fromEntries(rows.map(t=>[t.u,t]));
 const firstSight=new Map();
 for(const g of [...s.errors,...s.due]){
  if(!groups[g])continue;
  const row=byUnit[bank[groups[g][0]].u];
  if(row&&row.g!==g)row.weak++;
 }
 const ordered=byPractice();
 for(let i=ordered.length-1;i>=0;i--){
  const r=ordered[i],d=day(practiceEnd(r));
  for(const k of r.ids){
   const q=bank[k];if(!q.recall||q.seventh)continue;
   const a=byGroup[q.g],m=mark(r,k);
   const unseen=!firstSight.has(k)&&!(has(db.itemReads||{},k)&&db.itemReads[k]<=practiceStart(r));
   firstSight.set(k,true);
   if(m.flag==='pending'){a.open.unshift({r,k,i:r.ids.indexOf(k)});continue}
   const clean=m.flag==='pass'&&!r.flags[k];
   const other=a.ids.find(t=>t!==k);
   const event=!clean?0:a.days[other]<startDay(r)?2:1;
   const was=a.state;
   a.state=window.RECALL_STEPS.transition[was][event];
   if(!clean)a.freshSpaced=false;
   else if(a.state===3&&was!==3)a.freshSpaced=unseen&&a.at<startDay(r);
   if(!clean)a.days={};else a.days[k]=Math.min(a.days[k]??d,d);
   a.last=k;a.at=d;a.count++;a.record=r;
  }
 }
 for(const a of rows){
   a.hold=!!a.open.length;
   a.due=s.states[a.g]?.due??0;
   a.ready=a.state===2&&a.at<today()||a.state===3&&a.due<=today();
   a.type=a.hold?'pending':a.state===1?'repair':a.ready?'due':a.state===3?'spaced':a.state===2?'first':'new';
   a.next=next(a.g,s,seven.groups[a.g]||'');
   const pending=s.open.filter(r=>r.ids.includes(seven.groups[a.g])&&mark(r,seven.groups[a.g]).flag==='pending');
   if(pending.length){
    a.open.unshift(...pending.map(r=>({r,k:seven.groups[a.g],i:r.ids.indexOf(seven.groups[a.g])})));a.type='pending';a.hold=true;
   }
 }
 return {rows,byUnit,byGroup};
}
function sprintPlan(s=historyStats(),minutes=20,z='',kind='mix'){
 const soloRows=recalled(s),blocked=new Set(s.open.flatMap(r=>r.ids.filter(k=>mark(r,k).flag==='pending').map(k=>bank[k].g)));
 const taskOf=g=>bank[groups[g][0]];
 const target=db.plan.target?Date.parse(db.plan.target)/86400000-today():null;
 const days=target===null||target<0?3:Math.min(3,target);
 const max=days===0?Math.min(12,minutes):minutes;
 const selected=[],already=new Set(),why={},skipped=[],reasons={};
 const usedZones={};let spent=0;
 const allow=g=>!z||taskOf(g).z===z;
 function add(g,reason){
  if(s.guarded?.has(g)||already.has(g)||!allow(g)||blocked.has(g))return false;
  const q=taskOf(g),a=soloRows.byGroup[g],state=s.states[g];
  if(a&&a.type==='first')return false;
  if(kind==='solo'&&!a||kind==='due'&&!state||kind==='skill'&&!['office','web_design'].includes(q.z))return false;
  if(!admit(days,!state,q))return false;
  const k=next(g,s),amount=effort(bank[k]);
  if(amount>max-spent){skipped.push(g);return false}
  spent+=amount;selected.push(k);already.add(g);why[g]=reason;
  reasons[reason]=(reasons[reason]||0)+1;
  usedZones[q.z]=(usedZones[q.z]||0)+1;
  return true;
 }
 const weight=g=>{
    const x=s.states[g],q=taskOf(g),k=x?.error,r=k&&db.history.find(t=>t.id===x.missedAt);
    const lost=r?mark(r,k).max-mark(r,k).points:0;
    return [(x?.misses||0)>1?1:0,lost,Math.min(x?.misses||0,6),x?.due?today()-x.due:0,Number(!!db.stars[g])];
 };
 const ranked=list=>{
  const rows=list.map(g=>({g,v:weight(g)}));
  return rows.sort((a,b)=>{for(let i=0;i<a.v.length;i++)if(a.v[i]!==b.v[i])return b.v[i]-a.v[i];return 0}).map(x=>x.g);
 };
 const debt=ranked(s.errors),due=ranked(s.due);
 const all=[...debt,...due].filter(g=>allow(g)&&!s.guarded?.has(g)&&!blocked.has(g));
 const poolRows=soloRows.rows.filter(t=>t.type==='new').sort((a,b)=>b.weak-a.weak||a.u-b.u);
 function chooseLoose(){
  const free=poolRows.filter(a=>!already.has(a.g)&&allow(a.g)&&effort(bank[next(a.g,s)])<=max-spent&&(kind!=='skill'||['office','web_design'].includes(a.z)));
  free.sort((a,b)=>(usedZones[a.z]||0)-(usedZones[b.z]||0)||b.weak-a.weak||a.u-b.u);
  return free[0]&&add(free[0].g,free[0].weak?'薄弱课独立写':'独立作答');
 }
 for(const g of all){
    if(spent===max)break;
    if(kind==='mix'&&debt.length&&due.length&&spent>0&&spent>=max*.66&&!already.has(g)&&s.states[g].level===1)continue;
    add(g,s.states[g].level===1?'待订正':'到期复测');
 }
 if(kind==='mix')for(const g of debt)if(spent<max)add(g,'待订正');
 if(days>=3&&kind!=='due'){
  while(spent<max&&chooseLoose()){}
  if(kind!=='solo'){
   const fresh=mainGroups.filter(g=>!s.states[g]&&allow(g)&&!blocked.has(g)&&eligible(g,'auto')&&!taskOf(g).passage);
   while(spent+2<=max){
    const valid=fresh.filter(g=>!already.has(g)&&(kind!=='skill'||['office','web_design'].includes(taskOf(g).z)));
    valid.sort((a,b)=>(usedZones[taskOf(a).z]||0)-(usedZones[taskOf(b).z]||0));
    if(!valid.length||!add(valid[0],'基础补练'))break;
   }
  }
 }
 return {ids:selected,why,byReason:reasons,cost:spent,max,days,waiting:all.filter(g=>!already.has(g)).length,blocked:blocked.size,skipped:[...new Set(skipped)]};
}
// Four day buckets and two binary inputs. Gate generated from recall_gate/src/main.rt.
function admit(d,fresh,q){
 const long=!!(q.rules||isLab(q)||q.practical);
 return !!window.RECALL_STEPS.days[Math.min(3,d)][Number(fresh)*2+Number(long)];
}
function paperSource(id){
 if(typeof id!=='string')return null;
 return has(forms,id)?forms[id]:has(papers,id)?papers[id]:has(written.sets,id)?written.sets[id]:null;
}
function paperName(id){return '纸卷 · '+paperSource(id).title}
function beginLog(code){
 const p=paperSource(code);
 if(!p||db.current)return null;
 return create(p.ids,paperName(code),'paperlog',0,code);
}
function paperHistory(code){
 return db.history.filter(r=>r.mode==='paperlog'&&r.paperId===code).sort((a,b)=>a.end-b.end||a.start-b.start||a.id.localeCompare(b.id));
}
function paperRound(side='a'){
 const slots='mebps'.split('').map(c=>{
  const p=forms[c+side],list=paperHistory(p.id),r=list[0]||null,t=r?summary(r):null;
  return {p,list,r,t,live:db.current?.paperId===p.id?db.current:null,trials:list.length,pendingIndex:r?r.ids.findIndex(k=>mark(r,k).flag==='pending'):-1};
 });
 const submitted=slots.filter(x=>x.r).length,waiting=slots.filter(x=>x.t?.pending),pending=waiting.length;
 const phase=window.MOCK_PHASE[submitted][pending];
 const total=phase===3?slots.reduce((n,u)=>n+u.t.earned,0):null;
 return {slots,submitted,pending,phase,total,form:side,unmarked:waiting.reduce((a,b)=>a+b.t.pending,0)};
}

function noteKey(id){
 if(!has(forms,id)||db.current||has(db.keysRead||{},id))return;
 db.keysRead??={};db.keysRead[id]=Date.now();save();
}
function paperTime(r){
 if(r.mode!=='paperlog')return Math.max(1,Math.ceil((r.end-r.start)/60000))+' 分钟';
 return r.paperMins?'纸笔自记 '+r.paperMins+' 分钟':'纸笔用时未记';
}

const kindLabels={choice:'单选',multi:'多选',input:'填空',write:'分步自评',c:'C 编程',sql:'SQL 查询'};
window.ExamCore={stationSpecs,stationTime,stationIds,stationOffice,stationFileAnswer,startStation,admit,seventhStatus,startSeventh,comparable,earnedStats,archived,sealMarks,byPractice,practiceEnd,practiceStart,startDay,paperWhen,seenBefore,priorContact,noteExposure,noteSet,differences,variantsFor,recalled,sprintPlan,paperSource,paperName,beginLog,paperHistory,paperRound,knownBefore,noteKey,paperTime,forms,available,sourceTask,beginForm,scorePart,sections,roundInfo,priorities,comparison,db,key,units,bank,groups,areas,papers,zoneNames,kindLabels,sched,day,today,dateStr,cnDay,stamp,clean,
 validate,merge,save,readyForSync,replaceForSync,alert:()=>warning,answered,objective,shortWordCount,formatHint,formatFeedback,inspectAnswer,inspectRun,isLab,mark,summary,create,remaining,finish,historyStats,next,eligible,pool,ordered,balanced,daily,diagnostic,fromLessons,studyWeek,exposure,effort,freshSet};
})();
