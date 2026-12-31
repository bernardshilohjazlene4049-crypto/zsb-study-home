/* 128-page edition. Static files only, usable with file:/// and no account. */
(()=>{
'use strict';
const {units,subjects,details}=window.COURSE;
const book=new Map(units.map(x=>[x.id,x])),subject=new Map(subjects.map(x=>[x.id,x]));
const library=window.LIBRARY.items,binds=window.LIBRARY.units,all=Object.values(library);
const kinds={act:'分步演示',topic:'知识卡',review:'补充复习',exam:'对比练习',task:'操作任务'};
const get=id=>document.getElementById(id);
const h=(tag,props={},...kids)=>{
 const n=document.createElement(tag);
 for(const [key,v] of Object.entries(props)){
  if(v==null||v===false)continue;
  if(key.startsWith('on'))n.addEventListener(key.slice(2),v);
  else if(key==='value')n.value=v;
  else n.setAttribute(key,v===true?'':v);
 }
 n.append(...kids.flat(Infinity).filter(x=>x!==undefined&&x!==null&&x!==false&&x!==''));
 return n;
};
const btn=(label,click,cls='btn plain',extra={})=>h('button',{type:'button',class:cls,onclick:click,...extra},label);
const note=(...xs)=>h('p',{class:'quiet'},xs),text=(...xs)=>h('p',{class:'copy'},xs);
const section=(title,...xs)=>h('section',{class:'part'},h('h3',{},title),xs);
const more=(title,...xs)=>h('details',{class:'unfold'},h('summary',{},title),xs);
const controls=(...kids)=>h('div',{class:'kit-actions'},kids);
const line=(s)=>h('pre',{class:'sample-code'},h('code',{},s));
const link=(s,page)=>h('a',{href:'media/handbook.pdf#page='+page,target:'_blank',rel:'noopener',class:'page-link','aria-label':s+'，新窗口打开教材第 '+page+' 页'},s,' ↗');
const human=s=>s===undefined?'':s===null?'NULL':s===true?'真':s===false?'假':typeof s==='object'?JSON.stringify(s):String(s);
const list=xs=>h('ul',{class:'itemized'},xs.map(x=>h('li',{},human(x))));
const codeRow=xs=>h('div',{class:'code-row'},xs.map(x=>h('span',{},human(x))));
const PREFIX='qike128.revision4.';
const paper=window.QikePaperMerge;
const storageKey=k=>paper?.name(k)||PREFIX+k;
const cache=new Map();
const needsRetry=v=>v?.state==='retry'||v?.state==='draft'&&v.outcome==='retry';
function read(k,d=null){
 if(cache.has(k))return cache.get(k);
 try{const val=localStorage.getItem(storageKey(k));return val===null?d:JSON.parse(val);}catch{return d}
}
function put(k,v){
 try{localStorage.setItem(storageKey(k),JSON.stringify(v));cache.delete(k);dispatchEvent(new Event('qike:change'));return true}
 catch{cache.set(k,v);if(get('notice'))get('notice').textContent='浏览器存储不可用，练习记录仅在当前页面保留。';return false}
}
function keys(){
 let names=new Set(cache.keys());
 try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);const field=paper?.field(k);if(field)names.add(field);else if(k?.startsWith(PREFIX)&&!k.startsWith(PREFIX+'paper/'))names.add(k.slice(PREFIX.length))}}catch{}
 return Array.from(names);
}
const dayKey=ms=>{const d=new Date(ms);return new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime()};
let current=units[0],step='scene',dispose=null;
const modal=h('dialog',{id:'study-modal',class:'study-modal','aria-labelledby':'study-title'});
const content=h('div',{class:'reader-body'}),heading=h('h2',{id:'study-title',tabindex:-1}),trail=h('div',{class:'reader-crumb'}),back=btn('‹ 返回',()=>pop(),'back-to-list');
const shell=h('header',{class:'reader-heading'},back,h('div',{class:'headings'},trail,heading),btn('关闭',()=>modal.close(),'reader-close',{'aria-label':'关闭资料窗口'}));
modal.append(shell,content);document.body.append(modal);
let history=[],previous=null,launcher=null;
function pause(){
 modal.querySelectorAll('video').forEach(v=>{v.pause();v.removeAttribute('src');v.load()});
 if(dispose){dispose();dispose=null}
}
// A queued close event from an earlier card must not clear a newly opened one.
function finish(){if(modal.open)return;pause();content.replaceChildren();document.body.classList.remove('reading');history=[];previous=null;
 const t=launcher;launcher=null;if(t?.isConnected&&document.activeElement===document.body)t.focus({preventScroll:true})}
modal.addEventListener('close',finish);
modal.addEventListener('click',e=>{if(e.target===modal){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close()}});
modal.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation()});
function show(view,push=true){
 if(modal.open&&push&&previous)history.push({view:previous,scroll:content.scrollTop,focus:document.activeElement?.dataset?.key});
 if(!modal.open){launcher=document.activeElement;history=[];document.body.classList.add('reading')}
 modal.dataset.originHash=location.hash;
 pause();previous=view;content.replaceChildren();back.hidden=!history.length;
 const {title,sub,nodes}=view();
 heading.textContent=title;trail.textContent=sub;content.append(...nodes.flat(Infinity).filter(Boolean));
 if(!modal.open)modal.showModal();content.scrollTop=0;heading.focus({preventScroll:true});
}
function pop(){const e=history.pop();if(!e)return modal.close();show(e.view,false);content.scrollTop=e.scroll;
 if(e.focus){const b=Array.from(content.querySelectorAll('[data-key]')).find(x=>x.dataset.key===e.focus);b?.focus({preventScroll:true})}}
function goto(id,to='scene'){modal.close();window.studyGo(id,to)}
function entry(it,withSubject=false){
 const sub=subject.get(it.subject),n=it.kind==='act'?it.steps.length+' 步':it.kind==='exam'?'2 道对比题':it.kind==='task'?'对照两次操作':(it.quizzes.length?it.quizzes.length+' 道自测':'查看讲解');
 return btn([h('span',{class:'kind'},withSubject?sub.short:kinds[it.kind]),h('span',{class:'entry-title'},it.title,h('small',{},withSubject?kinds[it.kind]+' · '+book.get(it.unit).title:n,it.videos?.length||window.QikeCBData?.topics[it.id]?.clip?' · 有视频':'')),h('span',{'aria-hidden':'true',class:'entry-arrow'},'›')],()=>open(it.id),'entry',{'data-key':it.id});
}
function catalog(startSubject='',initial=''){
 const state={query:initial,subject:startSubject,kind:''};
 const view=()=>{
  const results=h('div',{class:'entry-list'}),count=note();count.setAttribute('role','status');
  const filter=(title,choices,k)=>{
   const select=h('select',{'aria-label':title,onchange:e=>{state[k]=e.target.value;paint()}},h('option',{value:''},title),choices.map(([value,name])=>h('option',{value},name)));select.value=state[k];return select;
  };
  const input=h('input',{type:'search','aria-label':'搜资料',placeholder:'输入知识点、公式或操作名称',value:state.query,oninput:e=>{state.query=e.target.value;paint()}});
  const filters=h('div',{class:'filters'},filter('全部科目',subjects.map(x=>[x.id,x.name]),'subject'),filter('全部类型',[...Object.entries(kinds),['video','配有视频']],'kind'));
  const paint=()=>{
   const clean=s=>s.toLowerCase().replace(/[\s·，。]/g,'');
   const needle=clean(state.query);
   const matched=all.filter(x=>(!state.subject||x.subject===state.subject)&&(!state.kind||x.kind===state.kind||state.kind==='video'&&(x.videos?.length||window.QikeCBData?.topics[x.id]?.clip))&&(!needle||clean([x.title,x.goal,x.summary,x.keywords,x.trial?.prompt,book.get(x.unit).title,subject.get(x.subject).name].join(' ')).includes(needle)));
   count.textContent='找到 '+matched.length+' 项' + (matched.length?'':'。试试去掉筛选条件，或换个短一点的词。');
   const map=state.subject==='computer_basics'?window.QikeComputer?.banner():window.QikeGuide?.banner(state.subject);
   if(map)map.addEventListener('click',()=>modal.close());
   results.replaceChildren(...(map?[map]:[]),...matched.map(x=>entry(x,true)));
  };paint();
  return {title:'资料库',sub:'七科自习室 · 仅在本机搜索',nodes:[h('div',{class:'catalog-head'},input,filters,count),results]};
 };show(view);content.querySelector('input').focus();
}
function pageNotes(u){
 const view=()=>{
  let d=u.notes.map(n=>details[n]).filter(Boolean);
  const nodes=[h('div',{class:'book-sheet'},h('img',{src:'media/lessons/'+u.id+'.png',alt:u.scene,width:504,height:375}),h('div',{},h('h3',{},u.tip),text(u.worked),link('读第 '+u.page+' 页原文',u.page))),
   section('独立完成的标准',text(u.check),text(u.retry)),
   section('接下来怎么学',text(u.next))];
  if(d.length)nodes.push(section('遇到困难再翻看',note('按自己卡住的地方选择。补完后回到这课的原材料。'),d.map(x=>more('第 '+x.page+' 页　'+x.title,text(x.intro),link('看原页',x.page),
    x.items.map(z=>h('div',{class:'mini-chapter'},h('h4',{},z.name),text(z.focus),text(z.alone),note(z.retry),btn('配套知识卡',()=>open(z.id),'text-btn'))),text(x.advice)))));
  const s=subject.get(u.subject);nodes.push(more('本科导读与整书索引',link('本科导读',s.page),s.goals.map(t=>h('div',{class:'mini-chapter'},h('h4',{},t.label),text(t.text))),controls(link('使用方法',2),link('全书示范',3),link('知识点索引',117),link('回补示范',124))));
  return {title:u.title,sub:subject.get(u.subject).name+' · 教材第 '+u.page+' 页',nodes};
 };show(view);
}
function fill(u){
 const box=get('local-materials');if(!box)return;
 const rows=binds[u.id].map(k=>library[k]).sort((a,b)=>Object.keys(kinds).indexOf(a.kind)-Object.keys(kinds).indexOf(b.kind));
 const cells=h('div',{class:'entry-list'}),tabs=h('div',{class:'resource-filters',role:'group','aria-label':'按类型筛选本课资料'});
 const group=[...new Set(rows.map(x=>x.kind))];let active='',full=false;
 function render(){
  const matches=rows.filter(x=>!active||x.kind===active);
  [...tabs.children].forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.type===active)));
  const subset=full?matches:matches.slice(0,5);
  cells.replaceChildren(...subset.map(e=>entry(e)));
  if(matches.length>5)cells.append(btn(full?'收起部分资料':'展开其余 '+(matches.length-5)+' 项',()=>{const n=full;full=!full;render();(n?cells.firstElementChild:cells.children[5])?.focus()},'more-items'));
 }
 if(group.length>1)for(const k of ['',...group])tabs.append(btn((kinds[k]||'全部')+' '+rows.filter(x=>!k||x.kind===k).length,()=>{active=k;full=false;render()},'filter-btn',{'data-type':k}));
 render();
 const original=window.QikeComputer?.entry(u.id,'side')||window.QikeGuide?.entry(u.id,'side');
 const lab=['c_language','database'].includes(u.subject)?btn(u.subject==='database'?'SQL 试验台':'运行 C 程序',()=>practice(u),'btn lab-open'):null;
 box.replaceChildren(controls(link('教材第 '+u.page+' 页',u.page),btn('图示与回补指引',()=>pageNotes(u),'text-btn'),lab),original,tabs,cells,
   btn('查找本科其他资料',()=>catalog(u.subject),'text-btn all-subjects'),more('补完以后怎么检查',text(u.retry),text(u.check)));
}
if(!window.QikePaperPage){
get('shelf-open').addEventListener('click',()=>catalog());
get('notebook-open').addEventListener('click',()=>journal());
window.addEventListener('lessonchange',e=>{current=book.get(+e.detail.id);if(current)fill(current)});
window.addEventListener('studystep',e=>{step=e.detail.step});
document.addEventListener('keydown',e=>{
 if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!modal.open&&!document.body.classList.contains('locked')&&!e.target.closest('textarea,input,select,[contenteditable]')){e.preventDefault();catalog()}
});
}
function table(labels,rows){
 if(!Array.isArray(rows)||!rows.length)return note('没有记录。');
 let vals=rows.map(r=>Array.isArray(r)?r:Object.values(r));
 const col=labels?.length?labels:Array.from({length:vals[0].length},(_,i)=>'第 '+(i+1)+' 列');
 return h('div',{class:'table-box',tabindex:0},h('table',{class:'mini-table'},h('thead',{},h('tr',{},col.map(z=>h('th',{scope:'col'},human(z))))),h('tbody',{},vals.map(r=>h('tr',{},r.map(t=>h('td',{},human(t))))))));
}
function equation(latex){
 let n=h('div',{class:'equation',tabindex:0});
 try{window.katex.render(latex,n,{throwOnError:true,displayMode:true,trust:false,strict:'ignore',maxExpand:500});}catch{n.textContent=latex;n.classList.add('plain-math')}
 return n;
}
function activity(it){
 const box=h('div',{class:'walkthrough'}),body=h('div',{class:'action-content'}),where=h('p',{class:'step-count','aria-live':'polite'});
 let i=0;
 const sequence=h('select',{'aria-label':'选择演示步骤',onchange:e=>{i=+e.target.value;paint()}},it.steps.map((t,j)=>h('option',{value:j},(j+1)+' · '+t.title)));
 const prev=btn('上一步',()=>{if(i>0)i--;paint();if(prev.disabled)next.focus({preventScroll:true})});
 const next=btn('下一步',()=>{i=(i+1)%it.steps.length;paint()},'btn');
 const paint=()=>{
  const s=it.steps[i],a=[],b=[];
  where.textContent='第 '+(i+1)+' / '+it.steps.length+' 步';
  sequence.value=i;prev.disabled=i===0;next.textContent=i===it.steps.length-1?'从头再看':'下一步';
  switch(it.mode){
   case 'calculus':
    a.push(equation(s.before));b.push(equation(s.after),s.changed&&text(s.changed),s.condition&&note('适用条件 · '+s.condition));break;
   case 'trace':
    if(s.expression)a.push(line(s.expression));
    if(s.sourceLine)a.push(note('原程序第 '+s.sourceLine+' 行'));
    if(s.vars&&Object.keys(s.vars).length)b.push(codeRow(Object.entries(s.vars).map(([k,v])=>k+' = '+human(v))));
    if(s.result!==''&&s.result!=null)b.push(text('这一步得到 '+human(s.result)));
    if(s.memory?.length)b.push(line(s.memory.map(v=>human(v)).join('　')));
    if(s.output)b.push(line('输出　'+s.output));break;
   case 'table':
    if(s.sql)a.push(line(s.sql));
    if(s.before?.length)a.push(note(s.inputTable||'原表'),table(s.inputColumns,s.before));
    if(s.after?.length)b.push(note(s.outputTable||'执行后'),table(s.columns,s.after));
    if(s.error&&s.wrong)b.push(more('对比容易出错的写法',line(s.wrong),text(s.error)));break;
   case 'sentence':{
    const t=s.utterance||'',k=s.span?t.indexOf(s.span):-1;
    a.push(h('p',{class:'example-sentence',lang:'en'},k<0?t:[t.slice(0,k),h('mark',{},s.span),t.slice(k+s.span.length)]));
    if(s.roles?.length)b.push(codeRow(s.roles));if(s.translation)b.push(text(s.translation));if(s.error)b.push(more('对照错误写法',line(s.error)));break;}
   case 'browser':
    if(s.html)a.push(line(s.html));if(s.css)a.push(line(s.css));if(s.code)a.push(line(s.code));
    if(s.shot)b.push(h('img',{class:'actual-shot',src:s.shot,alt:'原浏览器效果 · '+s.title}));if(s.tree?.length)b.push(more('看元素层级',line(s.tree.join('\n'))));break;
   case 'sheet':a.push(line(s.cell));b.push(text('第 '+s.row+' 行，原值 '+s.value+'，计算结果 '+s.result+'。'));break;
   case 'bases':if(s.divisions?.length)a.push(table(['被除数','除以 '+s.radix+' 的商','余数'],s.divisions));b.push(line(human(s.result)));break;
   case 'signed':a.push(text('十进制数　'+s.data.decimal));b.push(line(human(s.data[s.field])));break;
   case 'binary':
    if(s.addr?.address)a.push(line(s.addr.address+'/'+s.addr.prefix));
    if(s.addr?.mask)b.push(table(['项目','数值'],[['掩码',s.addr.mask],['网络地址',s.addr.network],['末地址',s.addr.last]]));break;
   case 'header':if(s.fields?.length)a.push(table(['首部字段','位数'],s.fields));break;
   case 'messages':a.push(line([s.left,s.direction,s.packet,s.direction,s.right].filter(Boolean).join('  ')));if(s.fields?.length)b.push(codeRow(s.fields));break;
   case 'rules':a.push(line(s.left));b.push(line(s.right));break;
   case 'stack':if(s.blocks?.length)a.push(codeRow(s.blocks));break;
   default: if(s.part&&/[\u4e00-\u9fa5]/.test(s.part))a.push(text(s.part));
  }
  const result=h('div',{class:'step-explain'},text(s.detail||s.rule||it.goal),b);
  body.replaceChildren(h('h3',{},s.title),...a.filter(Boolean),result);
 };
 paint();box.append(text(it.goal));
 if(it.steps.length>1)box.append(h('div',{class:'paginator'},prev,sequence,next));
 box.append(where,body);return box;
}

function mathHtml(source){
 const div=h('div',{class:'math-original'});
 // This is the build-time allowlisted MathML from the local course. It has no active content.
 div.innerHTML=source;return div;
}
function quiz(it,q,j){
 const key='practice/'+it.id+'/'+j,multiple=q.answers?.length>1;
 const current=()=>window.QikeTransfer?.revise(read(key,{}),q.edition)||read(key,{});
 const prior=current();
 const options=q.options||q.choices?.map((v,z)=>({id:String(z),text:v}));
 const self=q.type==='self_check';
 const answer=q.answers||[q.answer];
 const result=h('div',{class:'feedback','aria-live':'polite'}),fields=h('div',{class:'answers'}),actions=controls(),title=h('legend',{},h('span',{},(j+1)+'　'+(self?'自己核对':options?(multiple?'多选':'单选'):'填空')),q.formulaStem?mathHtml(q.formulaStem):h('span',{class:'stem'},q.stem||q.text));
 const ask=h('fieldset',{class:'exercise'},title,fields,actions,result);
 const formName='ex-'+j;let draft=prior.draft??(options?[]:'');
 const save=extra=>put(key,{...current(),draft,...extra});
 if(prior.previousAnswer?.draft){
  const previous=h('details',{class:'previous-self'},h('summary',{},'查看改题前的旧草稿'),note('旧草稿单独保留，本题请重新作答。'),text(prior.previousAnswer.draft));
  ask.append(previous);
 }
 const draftState=()=>needsRetry(read(key))?{state:'draft',outcome:'retry'}:{state:'draft'};
 const changed=()=>{result.replaceChildren();save(draftState());buttons()};
 if(options){
  if(!Array.isArray(draft))draft=[];
  options.forEach((o,n)=>{
   const value=q.options?o.id:o.text;
   const input=h('input',{type:multiple?'checkbox':'radio',name:formName,value,checked:draft.includes(value),onchange:()=>{draft=[...fields.querySelectorAll('input:checked')].map(el=>el.value);changed()}});
   fields.append(h('label',{class:'choice'},input,h('span',{class:'choice-id'},q.options?o.id:String.fromCharCode(65+n)),h('span',{},o.text)));
  });
 }else{
  const area=h(self?'textarea':'input',{'aria-label':'第 '+(j+1)+' 题我的答案',placeholder:self?'先写出判断依据，再核对。':'输入答案',rows:3,maxlength:6000,value:typeof draft==='string'?draft:'',oninput:e=>{draft=e.target.value;changed()}});
  fields.append(area);
 }
 const standard=s=>String(s).trim().normalize('NFKC').replace(/\s+/g,' ');
 const same=(a,b)=>{
  if(options)return a===b;
  if(it.subject==='math'&&window.ExamCore){
   // 只让数值型数学自测复用试卷的精确判断；不执行表达式。
   return window.ExamCore.objective({kind:'input',stem:q.stem||q.text||'',u:it.unit,z:it.subject,ans:[String(a)]},b);
  }
  if(it.subject==='web_design')return standard(a)===standard(b);
  return standard(a).toLowerCase()===standard(b).toLowerCase();
 };
 function buttons(){
  actions.replaceChildren(btn(self?'写完了，核对答案':'检查答案',checkAnswer,'btn'));
  if(q.hint)actions.append(btn('给个提示',()=>{save({state:current()?.state||'draft',helpAt:Date.now()});result.replaceChildren(note(q.hint))},'text-btn'));
  if(needsRetry(read(key,{})))actions.append(btn('看解析',()=>explain(false),'text-btn'));
 }
 function explain(ok){
  const full=answer.map(a=>q.options?a+'　'+(options.find(o=>o.id===a)?.text||''):a).join('、');
  const reason=q.explanation||q.why;
  if(!self&&!ok)save({state:'retry',outcome:'retry',tried:Date.now(),helpAt:Date.now()});
  const parts=[h('b',{},self?'参考答案':ok?'答对了':'参考答案'),q.formulaAnswer?mathHtml(q.formulaAnswer):text(full)];
  if(!q.formulaAnswer&&reason&&reason!==full)parts.push(text(reason));
  if(self)parts.push(controls(['依据一致','还要再练'].map((s,i)=>btn(s,()=>{save({state:i?'retry':'self',outcome:i?'retry':'self',tried:Date.now()});result.replaceChildren(text(i?'已收入学习记录，稍后可以重试。':'已记下本次自评。'),btn('再做一次',reset,'text-btn'))},i?'btn plain':'btn'))));
  else parts.push(btn('再做一次',reset,'text-btn'));
  result.className='feedback '+(ok?'correct':'check');result.replaceChildren(...parts);actions.replaceChildren();
 }
 function checkAnswer(){
  if(!(Array.isArray(draft)?draft.length:draft.trim())){
   result.className='feedback';result.replaceChildren(note('先写下答案或选项，再核对。'));fields.querySelector('input,textarea')?.focus();return;
  }
  if(self)return explain(false);
  const values=Array.isArray(draft)?draft:[draft];
  const ok=values.length===answer.length&&answer.every(a=>values.some(b=>same(a,b)));
  const last=read(key,{});
  const at=Date.now();save({state:ok?'pass':'retry',outcome:ok?'pass':'retry',tried:at,attempts:(last.attempts||0)+1,helpAt:ok?last.helpAt:at});
  if(ok)return explain(true);
  result.className='feedback check';
  result.replaceChildren(text('再检查一下。'+(q.hint||it.rule||'回到材料，找出最早拿不准的一步。')));
  actions.replaceChildren(btn('再检查',checkAnswer,'btn'),btn('看解析',()=>explain(false),'btn plain'));
 }
 function reset(){
  draft=options?[]:'';fields.querySelectorAll('input,textarea').forEach(n=>{if(options)n.checked=false;else n.value=''});
  result.replaceChildren();result.className='feedback';save(draftState());buttons();fields.querySelector('input,textarea')?.focus();
 }
 buttons();
 if(prior.state==='pass'||prior.state==='self')result.append(note('上次'+(prior.state==='pass'?'核对正确':'已自评通过')+'。本次可清空重试。'),btn('清空这道题',reset,'text-btn'));
 return ask;
}
function trial(it){
 const r=it.trial,box=h('div',{class:'trial'}),p=h('div',{class:'pair-sample'});
 for(const [label,value,result] of [['甲',r.a,r.first],['乙',r.b,r.second]]){
  const t=h('div',{},h('small',{},'输入 '+label),line('x = '+human(value))),resultBox=h('div',{hidden:true},note('对应结果'),line(human(result)));
  const toggle=btn('查看结果',()=>{resultBox.hidden=!resultBox.hidden;toggle.textContent=resultBox.hidden?'查看结果':'收起结果';toggle.setAttribute('aria-expanded',String(!resultBox.hidden))},'text-btn',{'aria-expanded':'false'});
  t.append(toggle,resultBox);p.append(t);
 }
 box.append(text(r.prompt),p,more('为什么会不一样',text(r.why)),more('看原笔记的计算式',line(r.expr),note('这两组结果沿用原笔记预先算好的输出。下载后可交给 Livebook 查看。'),h('a',{href:'notebooks/'+it.slug+'.livemd',download:it.slug+'.livemd'},'下载 Livebook 笔记')));
 return section('换一个输入再对照',box);
}
function media(it){
 const box=h('div',{class:'watch'}),buttons=h('div',{class:'clip-list'}),player=h('div');
 function pick(v,n,play=false){
  player.querySelector('video')?.pause();
  [...buttons.children].forEach((a,i)=>a.setAttribute('aria-pressed',String(i===n)));
  const film=h('video',{controls:true,playsinline:true,preload:'metadata',poster:v.poster,'aria-label':v.title});
  const sub=h('div',{class:'subtitle'}),desc=h('div',{class:'transcript'});
  const sel=(time)=>{film.currentTime=time;film.play().catch(()=>{})};
  for(const [start,end,line] of v.cues){
   const t=Math.max(start,v.start);
   desc.append(btn([h('time',{},String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0')),h('span',{},line)],()=>sel(t),'cue'));
  }
  film.addEventListener('loadedmetadata',()=>{
   if(v.start>0&&v.start<film.duration)film.currentTime=v.start;
  });
  film.addEventListener('timeupdate',()=>{
   const t=film.currentTime;if(t>=v.end&&v.end<film.duration&&!film.paused)film.pause();
   sub.textContent=v.cues.find(([a,b])=>a<=t&&t<=b)?.[2]||'';
  });
  film.addEventListener('play',()=>{if(film.currentTime>=v.end-.03||film.currentTime<v.start-.05)film.currentTime=v.start});
  film.addEventListener('error',()=>{sub.textContent='找不到视频文件，仍可阅读下方字幕。'});
  film.src=v.src;
  player.replaceChildren(film,sub,more('读字幕，点时间定位',desc));
  if(play)film.play().catch(()=>{});
 }
 it.videos.forEach((v,n)=>buttons.append(btn([h('span',{},v.title),h('small',{},v.label)],()=>pick(v,n),'clip-btn')));
 const toggle=more('配套视频与字幕 · '+it.videos.length+' 段',box);box.append(buttons,player);
 toggle.addEventListener('toggle',()=>{if(toggle.open&&!player.firstElementChild)pick(it.videos[0],0);else if(!toggle.open)player.querySelector('video')?.pause()});
 return toggle;
}
// Reuse the concept without mixing Word/Excel/PowerPoint labels into a WPS lesson.
function inLesson(item,u){
 if(!item||!u||!binds[u.id]?.includes(item.id)||![42,43,44].includes(u.id))return item;
 const name=({42:'WPS 文字',43:'WPS 表格',44:'WPS 演示'})[u.id];
 const view={...item,unit:u.id};
 const switchName=s=>s?.replace(/(?:Word|PowerPoint|Excel) 2016/g,name);
 if(item.questions){
  view.rule=switchName(item.rule);
  view.questions=item.questions.map(q=>({...q,text:switchName(q.text),why:switchName(q.why)}));
 }
 return view;
}
function open(id,questionIndex,lesson){
 const it=inLesson(library[id],book.get(lesson)||current);if(!it)return;
 show(()=>{
  const u=book.get(it.unit),nodes=[];
  const related=window.QikeComputer?.forCard(it,()=>modal.close())||window.QikeGuide?.forCard(it,()=>modal.close());
  if(related)nodes.push(related);
  const point=window.QikePoints?.[it.id];
  if(point){
   const lab=window.QikeExperimentModels.experiments.find(d=>d.id===point.id);
   if(lab)nodes.push(btn('改一个条件，判断两次 →',()=>{modal.close();location.hash=window.QikeWorkshopReview.nextUrl(lab,it.id)},'btn plain ws-from-topic'));
  }
  if(it.kind==='act')nodes.push(activity(it));
  else{
   if(it.summary)nodes.push(h('p',{class:'reader-lead'},it.summary));
   const original=window.ORIGINAL_MATH?.[it.id];
   if(original){nodes.push(section('原讲义与例题',original.map(([name,stem,answer])=>more(name,mathHtml(stem),answer&&more('查看原讲义解析',mathHtml(answer))))))}
   if(!original&&it.explain?.intuition&&it.explain.intuition!==it.summary)nodes.push(text(it.explain.intuition));
   if(it.image)nodes.push(more('看配套图解',h('img',{src:it.image,alt:it.title+'图解',class:'topic-image',loading:'lazy'})));
   if(it.videos?.length)nodes.push(media(it));
   if((!original||it.id==='math.domain')&&it.must_know?.length)nodes.push(section('先记住这几处',list(it.must_know)));
   if(!original&&it.explain?.steps?.length)nodes.push(more('展开推导与步骤',list(it.explain.steps)));
   if(!original&&it.pitfalls?.length)nodes.push(more('容易忽略的条件',list(it.pitfalls)));
   if((!original||it.example?.variant)&&it.example?.q&&it.example?.a)nodes.push(section('例题',text(it.example.q),more('对照例题解析',text(it.example.a))));
   if(it.other)nodes.push(text('换个条件 · '+it.other));
   const qs=it.quizzes||it.questions;
   if(qs?.length){
    const fields=qs.map((q,j)=>quiz(it,q,j));
    nodes.push(section(it.kind==='exam'?'条件变了，结论会变吗':'自己做一遍',fields));
    if(Number.isInteger(questionIndex)&&fields[questionIndex]){
     const field=fields[questionIndex];
     requestAnimationFrame(()=>{
      if(!modal.open||!field.isConnected)return;
      field.scrollIntoView({block:'center'});
      field.querySelector('input,textarea')?.focus({preventScroll:true});
     });
    }
   }
   if(it.rule)nodes.push(more('对照这组题的规律',text(it.rule)));
   if(it.trial)nodes.push(trial(it));
  }
  nodes.push(controls(btn(current.id===it.unit?'回到当前课':'转到「'+u.title+'」',()=>current.id===it.unit?modal.close():goto(it.unit),'btn plain'),link('教材第 '+u.page+' 页',u.page)));
  return {title:it.title,sub:subject.get(it.subject).name+' · '+kinds[it.kind],nodes};
 });
}
function practice(u){
 const lang=u.subject==='c_language'?'c':'sql';
 show(()=>{
  const sql=lang==='sql',presets=sql?[
   ['按条件查学生','SELECT Sno, Sname, Sage\nFROM Student\nWHERE Sage >= 20\nORDER BY Sno;'],
   ['分组统计','SELECT Sdept, COUNT(*) AS cnt\nFROM Student\nGROUP BY Sdept;'],
   ['关联两张表','SELECT s.Sname, d.Dname\nFROM Student s JOIN Dept d ON s.Sdept = d.Dno;'],
   ['高于平均分','SELECT Sno, Cno, Grade FROM SC\nWHERE Grade > (SELECT AVG(Grade) FROM SC);']
  ]:[
   ['跟踪循环','#include <stdio.h>\nint main(void) {\n    int i, sum = 0;\n    for (i = 1; i <= 4; i++) {\n        sum += i;\n        printf("%d %d\\n", i, sum);\n    }\n    return 0;\n}'],
   ['比较两次除法','#include <stdio.h>\nint main(void) {\n    int a = 7, b = 2;\n    printf("%.1f %.1f\\n", (double)(a/b), (double)a/b);\n    return 0;\n}'],
   ['读取整数','#include <stdio.h>\nint main(void) {\n    int n;\n    scanf("%d", &n);\n    printf("%d\\n", n * 2);\n    return 0;\n}']
  ];
  const key='lab/'+u.id,index=sql?({61:1,62:2,63:3}[u.id]||0):({47:1,48:1,49:2}[u.id]||0);
  const last=read(key,{}),code=h('textarea',{'aria-label':'练习代码',class:'code-editor',rows:sql?7:11,spellcheck:'false',maxlength:12000,value:last.code??presets[index][1]});
  const stdin=h('input',{'aria-label':'程序输入',value:last.stdin??'8',maxlength:1000});
  const save=()=>put(key,{code:code.value,stdin:stdin.value});
  code.addEventListener('input',save);stdin.addEventListener('input',save);
  const state=h('div',{role:'status',class:'lab-out'});
  let old=null;
  const undo=btn('还原先前代码',()=>{if(old!=null){code.value=old;save();old=null;undo.hidden=true;}},'text-btn',{hidden:true});
  const examples=controls(presets.map(([s,c])=>btn(s,()=>{old=code.value;undo.hidden=false;code.value=c;save();state.replaceChildren();code.focus()},'btn plain')),undo);
  const run=btn('运行代码',()=>{
   if(run.disabled||!code.value.trim()){state.replaceChildren(note('先写入代码。'));return}
   run.disabled=true;state.replaceChildren(note('正在本机计算…'));
   const blob=new Blob([window.QIKE_INTERPRETERS[lang]],{type:'text/javascript'});
   const url=URL.createObjectURL(blob);
   let w;
   const stop=()=>{clearTimeout(timer);w?.terminate();URL.revokeObjectURL(url);run.disabled=false;dispose=null};
   const fail=msg=>{stop();state.replaceChildren(text(msg))};
   const timer=setTimeout(()=>fail('运行已停止。检查循环、条件或数据范围，再试一次。'),3000);
   try{
    w=new Worker(url);dispose=stop;
    w.onmessage=e=>{
     stop();const r=e.data;
     if(!r.ok){state.replaceChildren(text('没有运行成功。'),line(r.error||'语法暂不支持'));return}
     if(sql)state.replaceChildren(...r.results.flatMap(z=>[z.message&&text(z.message),z.kind==='table'&&table(z.columns,z.rows)]).filter(Boolean));
     else state.replaceChildren(note('标准输出'),line(r.output||'（无输出）'),note('返回值 '+r.exitCode+' · '+r.steps+' 步'));
    };
    w.onerror=()=>fail('本机解释器没有启动，请使用桌面版 Chrome 或 Edge 重试。');
    w.postMessage({code:code.value,stdin:stdin.value});
   }catch{fail('浏览器没有允许本地计算，请使用桌面版 Chrome 或 Edge 重试。')}
  },'btn run-code');
  return {title:sql?'SQL 试验台':'C 语言试验台',sub:u.title+' · 本机练习',nodes:[
    text(sql?'每次运行都重新载入教务示例表。可以在一次运行里写多条语句，结果不会改动真实数据库。':'这里使用教学解释器，支持常用 C 语法。执行结果用来核对过程，不代表已经过编译器验收。'),
    sql&&more('查看示例表的列',line('Dept (Dno, Dname, Office)\nStudent (Sno, Sname, Ssex, Sage, Sdept)\nCourse (Cno, Cname, Cpno, Ccredit)\nSC (Sno, Cno, Grade)')),
    note('载入示例会替换编辑区，可点“还原先前代码”。'),examples,code,!sql&&h('label',{class:'stdin'},'程序输入',stdin),controls(run),state,note('只支持原学习站解释器覆盖的语法。代码草稿保存在本机。')]};
 });
}

// Render conflicts in the existing local notebook; do not overwrite either copy.
function inspectBackup(source,actual){
 const C=window.ExamCore,now=C.db;
 const conflicts=source.exam?C.differences(source.exam):{runs:[],notes:[],stars:[],plan:false};
 const skipped=Object.keys(source.values).filter(k=>actual.has(k)&&JSON.stringify(read(k))!==JSON.stringify(source.values[k]));
 const {runs,notes,stars,plan}=conflicts;
 if(!runs.length&&!notes.length&&!stars.length&&!plan&&!skipped.length)return null;
 const wrap=h('div',{class:'v4-conflict',role:'region','aria-label':'导入差异'});
 const raw=(q,v)=>{
  if(v==null||v===''||Array.isArray(v)&&!v.length)return '未作答';
  return Array.isArray(v)?v.map(a=>String.fromCharCode(65+q.opts.indexOf(a))).join('、'):String(v);
 };
 const kind=r=>r.end?'已交':'未交';
 const noteText=(v)=>v?[v.cause,v.text].filter(Boolean).join(' · '):'无';
 const pair=(a,b)=>h('div',{class:'v4-compare'},h('div',{},h('b',{},'本机'),line(String(a??'无'))),h('div',{},h('b',{},'备份'),line(String(b??'无'))));
 const list=h('div',{class:'v4-change-list'});
 let n=0;
 const next=btn('再看 10 份差异',draw,'text-btn');
 const reading=!!(now.current||(source.exam?.current));
 function draw(){
  for(const {a,b,diff,changes} of runs.slice(n,n+10)){
    const title=a.title+' · 本机'+kind(a)+'，备份'+kind(b);
    const detail=more(title,note((changes.length?changes.join('、')+'不同。':'')+'共 '+diff.length+' 道题有差异。'));
    if(changes.includes('实际作答日期'))detail.append(pair(C.paperWhen(a),C.paperWhen(b)));
    if(changes.includes('纸笔用时'))detail.append(pair(a.paperMins||'未记',b.paperMins||'未记'));
    if(diff.length)detail.append(note('题号　'+diff.map(x=>x.i+1).join('、')));
    if(!reading){
     detail.addEventListener('toggle',()=>{
      if(!detail.open||detail.dataset.ready)return;detail.dataset.ready='1';
      for(const {i,k,labels} of diff){
       const q=C.bank[k],score=r=>{
        const v=C.mark(r,k);return (v.flag==='pending'?'待核':v.points+' / '+v.max+' 分')+(r.flags[k]?' · 存疑':'')+(r.performed?.[k]?' · 已实操':'');
       };
       const record=r=>score(r)+'\n'+raw(q,r.a[k])+(r.self[k]?'\n给分点 '+(r.self[k].map(x=>x+1).join('、')||'无'):'')+(r.lines?.[k]?'\n阅读依据 '+r.lines[k].join('、'):'');
       detail.append(more('第 '+(i+1)+' 题 · '+labels.join('、'),pair(record(a),record(b))));
      }
     });
    }
    list.append(detail);
  }
  n+=10;next.hidden=n>=runs.length;
 }
 draw();
 wrap.append(h('strong',{},'有不同版本，已保留本机内容'),note('同编号试卷 '+runs.length+' 份，错因笔记 '+notes.length+' 条，收藏 '+stars.length+' 组，课堂 '+skipped.length+' 条。'+(plan?'复习计划也有差异。':'')+'请保留原备份。差异对照在本次窗口内查看，不计为新成绩。'),list,next);
 if(reading)wrap.append(note('有未交卷，只显示差异题号。请在原设备各自完成作答，再对照已交卷备份。'));
 if(!reading&&notes.length)wrap.append(more('查看笔记差异',notes.map(g=>more(C.bank[C.groups[g][0]].topic,pair(noteText(now.notes[g]),noteText(source.exam.notes[g]))))));
 if(!reading&&stars.length)wrap.append(more('收藏状态不同',note(stars.map(g=>C.bank[C.groups[g][0]].topic).join('、'))));
 if(!reading&&plan)wrap.append(more('对照复习计划',pair((now.plan.target||'日期未定')+' · '+now.plan.minutes+' 分钟',(source.exam.plan.target||'日期未定')+' · '+source.exam.plan.minutes+' 分钟')));
 if(!reading&&skipped.length)wrap.append(more('课堂中内容不同的位置',note(skipped.map(k=>{if(k==='paper/last')return '操作题 · 继续练习';if(k.startsWith('paper/selfcheck/'))return paper.label(k);if(k.startsWith('experiment/'))return '互动实验 · '+book.get(+k.slice(11)).title;const num=k.match(/^(?:progress\/unit|drafts)\/(\d+)/)?.[1];return (num?book.get(+num)?.title+' · ':'')+k}).join('，'))));
 return wrap;
}

function journal(){
 show(()=>{
  const now=dayKey(Date.now()),states=units.map(u=>({u,r:read('progress/unit/'+u.id,{}),d:['first','fade','independent','mix','original'].map(x=>read('drafts/'+u.id+'/'+x,'')).filter(s=>typeof s==='string'&&s.trim())}));
  const done=states.filter(z=>z.r.done||z.r.mix),inProgress=states.filter(z=>!z.r.done&&!z.r.mix&&z.d.length),due=done.filter(z=>dayKey(z.r.done||z.r.mix)<now&&!z.r.mix);
  const repairs=keys().filter(k=>k.startsWith('repairs/')).map(k=>read(k)).filter(r=>r&&r.state!=='ok'&&book.has(r.unit));
  const listed=keys().filter(k=>k.startsWith('practice/')).map(k=>({id:k.slice(9,k.lastIndexOf('/')),q:read(k)})).filter(z=>library[z.id]&&z.q);
  const retries=[...new Set(listed.filter(z=>needsRetry(z.q)).map(z=>z.id))];
  const stat=note();stat.setAttribute('role','status');const review=h('div',{class:'v4-review-import'});
  const byLesson=(arr,step,empty)=>arr.length?arr.map(({u,r})=>btn(subject.get(u.subject).short+' · '+u.title+'　›',()=>goto(u.id,step||r.step||'first'),'journal-link')):note(empty);
  const file=btn('导出学习记录',()=>{
    const values=Object.fromEntries(keys().filter(allowedKey).map(k=>[k,read(k)]));
    if(Object.entries(values).some(([k,v])=>k.startsWith('paper/')&&!paper.valid(k,v))){
     stat.textContent='操作题记录异常，未导出。请重新核对异常的题目后再试。';return;
    }
    const blob=new Blob([JSON.stringify({format:'qike128-local-1',saved:new Date().toISOString(),values,exam:window.ExamCore.db},null,2)],{type:'application/json'});
    const href=URL.createObjectURL(blob),a=h('a',{href,download:'七科自习室_学习记录_'+new Date().toISOString().slice(0,10)+'.json'});a.click();setTimeout(()=>URL.revokeObjectURL(href),5000);
    stat.textContent='已请求导出 '+Object.keys(values).length+' 条课堂记录和 '+window.ExamCore.db.history.length+' 份已交练习，含操作题进度、错题、重练安排、备考计划、未交卷、笔记和代码，请妥善保管。';
  },'btn');
  const input=h('input',{type:'file',accept:'.json,application/json',hidden:true,'aria-label':'选择学习记录备份'});
  input.addEventListener('change',async()=>{
    const f=input.files[0];if(!f)return;input.value='';review.replaceChildren();
    try{
     if(f.size>8*1024*1024)throw Error();
     const x=JSON.parse(await f.text());
     if(x?.format!=='qike128-local-1'||!x.values||Array.isArray(x.values)||typeof x.values!=='object')throw Error();
     const rows=Object.entries(x.values);
     if(rows.length>6000||rows.some(([k,v])=>!validRecord(k,v)))throw Error();
     if(x.exam!==undefined&&!window.ExamCore.validate(x.exam))throw Error();
     const before=window.ExamCore.db.current,conflict=before&&x.exam?.current&&before.id!==x.exam.current.id;
     const existing=new Set(keys()),found=inspectBackup(x,existing);
     const examCount=window.ExamCore.merge(x.exam);
     if(found)review.append(found);
     let count=0;
     for(const [k,v] of rows){if(!existing.has(k)&&put(k,v))count++}
     stat.replaceChildren('已补入 '+count+' 条课堂记录及 '+examCount+' 条备考记录，原有记录优先。'+(found?'有同名或同编号内容不同，先看下方对照再刷新。':'')+(conflict?'备份中另有一份未交卷，本次未导入这份未交卷。完成本机练习后可再次导入。':'')+(window.ExamCore.alert()?'备考记录尚未写入，请先导出备份。不要直接刷新。':''),window.ExamCore.alert()?'':btn('刷新查看',()=>location.reload(),'text-btn'));
    }catch{stat.textContent='没有导入。请选择本版自习室导出的完整 JSON 文件。'}
  });
  return {title:'我的学习记录',sub:window.QikeCloud?.connected()?'本机优先保存 · 已连接云同步':'本机浏览器保存 · 可选云同步',nodes:[
   h('div',{class:'journal-stat'},h('b',{},done.length+' / '+units.length),text('课已自评完成，另有 '+inProgress.length+' 课留有草稿。')),
   note('阅读和查看答案不计为掌握。已核对正确的客观题 '+listed.filter(z=>z.q.state==='pass').length+' 道，自评通过 '+listed.filter(z=>z.q.state==='self').length+' 道。'),
   section('备考与错题',note('限时练习与课堂自评单独记录。导出同时包含两类记录，可导入上一版课堂备份。'),controls(btn('错题复测',()=>{modal.close();window.QExam.nav('book')},'btn'),btn('成绩记录',()=>{modal.close();window.QExam.nav('history')},'btn plain'))),
   section('互动实验',note(window.QikeLabs?.progress()||'先预测，再验证，最后独立做一道。'),btn('打开实验目录',()=>{modal.close();location.hash='#/labs'},'journal-link')),
   section('隔天复习',byLesson(due,'mix','独立完成一课后，次日会出现在这里。换材料完成后移出。')),
   section('还要再练',retries.length?retries.map(id=>entry(library[id],true)):note('需要再练的自测会留在这里。')),
   section('回补清单',repairs.length?repairs.map(r=>btn(book.get(r.unit).title+' · '+r.error,()=>{modal.close();window.studyRepair?.(r)},'journal-link')):note('暂无待补的错因。')),
   section('接着写',byLesson(inProgress,'','还没有写到一半的课程。')),
   done.length&&more('已自评完成的课',byLesson(done,'mix','')),
   section('备份与恢复',note('移动网站目录或更换浏览器前，请先导出。导入只补充缺失记录，不覆盖已有内容。'),controls(file,btn('选择备份导入',()=>input.click()),input,window.QikeCloud&&btn('云同步与手机配对',()=>{modal.close();window.QikeCloud.open()})),stat,review),h('a',{href:'使用说明.html',target:'_blank',rel:'noopener',class:'book-inline'},'查看离线使用说明 ↗')]};
 });
}
const allowedKey=k=>!!paper?.name(k)||/^(?:drafts|repairs|progress|practice|lab|experiment)\/[^<>]{1,240}$/.test(k)&&!/(?:__proto__|constructor|prototype)/.test(k)&&k!=='progress/trips';
function validRecord(k,v){
 if(k.startsWith('paper/'))return paper?.valid(k,v)===true;
 if(!allowedKey(k)||v==null||JSON.stringify(v).length>150000)return false;
 const obj=!!v&&typeof v==='object'&&!Array.isArray(v);
 const okStep=t=>['scene','link','first','fade','independent','mix',''].includes(t);
 const id=Number(k.split('/')[1]);
 if(/^drafts\/[^/]+\/recall-/.test(k))return !!window.QikeRecall?.valid(k,v);
 if(/^drafts\/[^/]+\/ws-/.test(k))return book.has(id)&&!!window.QikeWorkshopReview?.valid(k,v);
 if(k.startsWith('drafts/'))return book.has(id)&&typeof v==='string';
 if(k.startsWith('repairs/'))return obj&&book.has(v.unit)&&book.has(v.target)&&['todo','ok','retry'].includes(v.state)&&book.get(v.unit).fixes.some(f=>f.error===v.error);
 if(k.startsWith('practice/'))return obj&&(!('previousAnswer'in v)||v.previousAnswer&&typeof v.previousAnswer.draft==='string'&&['draft','retry','self','pass'].includes(v.previousAnswer.state))&&(!('helpAt'in v)||Number.isSafeInteger(v.helpAt)&&v.helpAt>0)&&(!('outcome'in v)||['pass','self','retry'].includes(v.outcome))&&!!library[k.slice(9,k.lastIndexOf('/'))]&&['pass','self','retry','draft'].includes(v.state)&&(typeof v.draft==='string'||(Array.isArray(v.draft)&&v.draft.every(z=>typeof z==='string')));
 if(k.startsWith('experiment/'))return k==='experiment/'+id&&book.has(id)&&!!window.QikeExperimentModels?.valid(id,v);
 if(k.startsWith('lab/'))return book.has(id)&&obj&&typeof v.code==='string'&&typeof v.stdin==='string'&&v.code.length<=12000;
 if(k==='progress/last')return obj&&book.has(v.id)&&okStep(v.step);
 if(k==='progress/mode')return ['learn','weak','sprint'].includes(v);
 if(k.startsWith('progress/subject/'))return book.has(v)&&book.get(v).subject===k.split('/')[2];
 if(k.startsWith('progress/unit/'))return obj&&(!('transfer'in v)||!!window.QikeTransfer?.valid(v.transfer))&&(!('understoodAt'in v)||Number.isSafeInteger(v.understoodAt)&&v.understoodAt>0)&&book.has(Number(k.split('/')[2]))&&(!v.step||okStep(v.step))&&['done','mix'].every(x=>v[x]==null||Number.isFinite(v[x]))&&(!v.fix||typeof v.fix==='string');
 return false;
}
const learningRecords=()=>Object.fromEntries(keys().filter(k=>k.startsWith('progress/unit/')||k.startsWith('practice/')).map(k=>[k,read(k)]));
function experiment(id){
 const k='experiment/'+id,value=read(k);
 return validRecord(k,value)?value:null;
}
function saveExperiment(id,value){
 const k='experiment/'+id;
 if(!validRecord(k,value))return false;
 return put(k,value);
}
function workshop(k,v){
 if(!/^drafts\/\d+\/ws-/.test(k))return null;
 if(arguments.length===1)return read(k);
 return validRecord(k,v)&&put(k,v);
}
// 投影已有记录，不另存一份错题库。保留因存储失败暂存在本页的自测。
function reviewRecords(){
 const rows=[];
 for(const k of keys()){
  if(!/^(practice|progress\/unit|repairs|experiment|paper\/selfcheck)\//.test(k)&&!/^drafts\/\d+\/(?:ws-|recall-)/.test(k))continue;
  const v=read(k);
  if(validRecord(k,v))rows.push([k,v]);
  else if(k.startsWith('paper/selfcheck/'))rows.push([k,null]);
 }
 return rows;
}
// A removed mark is a value as well, so paired devices can see the removal.
function recall(k,v){
 if(arguments.length===1)return window.QikeRecall?.byKey.has(k)?read(k):null;
 return !!window.QikeRecall?.valid(k,v)&&put(k,v);
}
window.studyShelf={recall,reviewRecords,needsRetry,experiment,saveExperiment,workshop,validRecord,hasUnsaved:()=>cache.size>0,learningRecords,open,book:id=>pageNotes(book.get(id)),journal,catalog,practice};
})();

