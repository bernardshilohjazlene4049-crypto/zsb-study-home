/* Practice evidence is separate from exam marks. All student text stays in the existing draft store. */
(function(root){
 'use strict';
 const pointData=root.QikePoints,compare=root.QikeCompare;
 const key=(id,kind)=>'drafts/'+id+'/ws-'+kind;
 const split=k=>/^drafts\/([1-9]\d*)\/ws-([a-z0-9._]+)$/.exec(k);
 const empty=kind=>kind==='write'?{v:1,text:'',checked:false,marks:[],at:0}:{v:1,answers:[-1,-1],round:0,at:0};
 const pairOK=n=>n===-1||n===0||n===1;
 function valid(k,v){
  if(k.endsWith('/ws-guide'))return !!root.QikeCBGuide?.valid(k,v);
  if(root.QikeCBRecords?.byKey.has(k))return root.QikeCBRecords.valid(k,v);
  const m=split(k);
  if(!m||typeof v!=='string'||v.length>22000)return false;
  const id=Number(m[1]),kind=m[2],d=compare[id];
  if(kind==='duo'||kind==='write'){if(!d)return false}
  else if(!Object.hasOwn(pointData,kind)||pointData[kind].id!==id)return false;
  try{
   const x=JSON.parse(v),defaults=empty(kind);
   if(!x||x.v!==1||!Number.isSafeInteger(x.at)||x.at<0||x.at>8640000000000000||Object.keys(x).length!==Object.keys(defaults).length||!Object.keys(defaults).every(f=>Object.hasOwn(x,f)))return false;
   if(kind==='write')return typeof x.text==='string'&&x.text.length<=3000&&typeof x.checked==='boolean'&&Array.isArray(x.marks)&&
    (x.checked?!!x.text.trim()&&x.marks.length===d.steps.length&&x.marks.every(z=>typeof z==='boolean'):x.marks.length===0);
   return Array.isArray(x.answers)&&x.answers.length===2&&x.answers.every(pairOK)&&Number.isSafeInteger(x.round)&&x.round>=0&&x.round<=1000000;
  }catch{return false}
 }
 function describe(k,v){
  if(k.endsWith('/ws-guide'))return root.QikeCBGuide?.describe(k,v)||null;
  if(root.QikeCBRecords?.byKey.has(k))return root.QikeCBRecords.describe(k,v);
  const m=split(k);if(!m||!valid(k,v))return null;
  const kind=m[2],x=JSON.parse(v),label=kind==='write'?'独立作答':kind==='duo'?'本课对照':pointData[kind].title;
  let summary=kind==='write'?(x.checked?'自评 '+x.marks.filter(Boolean).length+' / '+x.marks.length:'草稿')+' · '+(x.text||'空白'):
   ['甲','乙'].map((n,j)=>n+' '+(x.answers[j]<0?'未答':x.answers.includes(-1)?'已答':x.answers[j]===j?'答对':'待复习')).join(' · ');
  return {label,summary};
 }
 function pairState(answers){
  if(answers.includes(-1))return answers.every(n=>n===-1)?'未作答':'已答一项';
  return answers.every((n,i)=>n===i)?'两项答对':'待再练';
 }
 const api={valid,describe,empty,pairState};root.QikeWorkshopReview=api;
 const F=root.QikeFigures;if(!F)return;
 const {node,box,span,symbol}=F,shelf=root.studyShelf;
 const units=root.ExamCore.units;
 const base=d=>'#/labs/'+d.slug;
 const a=(url,cls,...kids)=>node('a',{href:url,class:cls},kids);
 const button=(label,fn,cls='xp-btn',other={})=>{
  const el=node('button',{type:'button',class:cls,...other},label);
  el.addEventListener('click',fn);return el;
 };
 const p=(label,cls='')=>node('p',cls,label);
 const reportTitle=(txt)=>node('h2',{tabindex:'-1'},txt);
 const paper=(d,answer=false)=>a('实验记录.html#'+(answer?'key':'sheet')+'-'+d.id,'xp-paper',answer?'纸笔参考与评分点':'打印本课记录单',' ↗');
 function record(id,kind){
  const k=key(id,kind),raw=shelf.workshop(k);
  return {k,raw,x:valid(k,raw)?JSON.parse(raw):empty(kind)};
 }
 function channel(id,kind){
  const r=record(id,kind),notice=node('div',{class:'ws-storage',role:'status'});
  function save(x){
   if(shelf.workshop(r.k)!==r.raw){
    notice.replaceChildren('另一页已更新这条记录。请保留本页内容后再载入。',button('载入新记录',()=>location.reload(),'xp-text'));
    return false;
   }
   const next={...x,at:Date.now()},raw=JSON.stringify(next);
   if(!valid(r.k,raw)){notice.textContent='内容暂时无法保存，请检查后再试。';return false}
   const ok=shelf.workshop(r.k,raw);
   r.x=next;r.raw=raw;
   notice.textContent=ok?'':'浏览器无法持久保存，关闭页面前请导出本机学习记录。';
   return true;
  }
  return {r,notice,save};
 }
 function card(d,kind){
  if(kind==='duo'){
   const q=compare[d.id];
   return q?{title:q.title,prompt:q.setup,cases:[q.a,q.b],why:'换一个条件后，先说出推理中哪一步必须改，再独立做下面的新题。'}:null;
  }
  return Object.hasOwn(pointData,kind)&&pointData[kind].id===d.id?pointData[kind]:null;
 }
 function state(d,kind){
  const {x}=record(d.id,kind);
  if(kind==='write')return x.checked?(x.marks.every(Boolean)?'已自评':'待补步骤'):x.text.trim()?'有草稿':'未作答';
  return pairState(x.answers);
 }
 const ids=d=>[...(compare[d.id]?['duo']:[]),...units.get(d.id).topics.map(t=>t.id)];
 const nextUrl=(d,k)=>base(d)+'/point/'+k;
 function modes(d,view){
  const n=ids(d).length;
  const nav=node('nav',{class:'ws-modes','aria-label':'本课实验与复习'});
  for(const [id,label,path]of [['main','动手实验',''],['point','条件对照 · '+n,'/point'],['write','独立作答','/write']]){
   if((id==='write'&&!compare[d.id])||(id==='point'&&!n))continue;
   const link=a(base(d)+path,'ws-mode',label);
   if(view===id)link.setAttribute('aria-current','page');
   nav.append(link);
  }
  return nav;
 }
 function repair(d,open=false){
  const u=units.get(d.id),area=node('details','ws-repair',node('summary','','按错因回补',span('','本课 '+u.fixes.length+' 条')));
  area.open=open;
  const rows=u.fixes.map(f=>{
   const bac=units.get(f.target)||u;
   return box('ws-repair-row',node('b','',f.error),p(f.inspect),box('ws-small',f.review,' → ',f.retry),a('#/lesson/'+bac.id+'/first','ws-action',bac.id===d.id?'回看本课例题':'补看 · '+bac.title,symbol('next')));
  });
  area.append(box('ws-repairs',rows));return area;
 }
 function comparePanel(d,requested){
  const list=ids(d),kind=list.includes(requested)?requested:list.find(k=>state(d,k)==='待再练')||list.find(k=>state(d,k)==='已答一项')||list.find(k=>state(d,k)==='未作答')||list[0];
  const info=card(d,kind),idx=list.indexOf(kind),{r,save,notice}=channel(d.id,kind);
  const holder=box('ws-practice'),left=box('ws-reference'),right=box('ws-current'),menu=box('ws-items');
  const score=node('b','ws-total');
  const selector=node('select',{'aria-label':'选择对照知识点',class:'ws-select'});
  selector.onchange=()=>{location.hash=nextUrl(d,selector.value)};
  list.forEach(k=>{
   const op=node('option',{value:k},card(d,k).title);selector.append(op);
   const link=a(nextUrl(d,k),'ws-item',span('',card(d,k).title),node('small','',state(d,k)));
   if(k===kind){link.setAttribute('aria-current','page');op.selected=true}
   menu.append(link);
  });
  left.append(score,selector,menu);
  const stamp=()=>{
   const statuses=list.map(k=>state(d,k));
   score.textContent='两项答对 '+statuses.filter(v=>v==='两项答对').length+' / '+list.length+' 组';
   const label=statuses[idx];
   menu.children[idx].lastElementChild.textContent=label;
   for(const [i,s]of statuses.entries())selector.options[i].textContent=(i+1)+'. '+card(d,list[i]).title+' · '+s;
  };
  const main=box('ws-task'),pairStatus=node('div',{role:'status',class:'ws-feedback'});
  const title=reportTitle(info.title);
  right.append(span('xp-kicker','第 '+(idx+1)+' 组 · '+(kind==='duo'?'本课对照':'专题对照')),title,p(info.prompt,'ws-setup'),notice,main,pairStatus);
  function draw(focus=false){
   const {answers,round}=r.x,done=answers.every(n=>n!==-1),hit=answers.filter((n,i)=>n===i).length;
   const rows=info.cases.map(([condition],i)=>{
    const current=answers[i],choices=box('ws-options');
    const order=(d.id+idx+round*3+i*7)%4<2?[1,0]:[0,1];
    for(const j of order){
     const choice=button(info.cases[j][1],()=>{
      if(done)return;
      const next=answers.slice();next[i]=j;
      if(save({...r.x,answers:next})){
       draw();
       const to=next.includes(-1)?main.querySelectorAll('.ws-options')[next.indexOf(-1)].querySelector('button'):pairStatus.querySelector('h3');
       if(to){
        to.focus({preventScroll:true});
        const rect=to.getBoundingClientRect();
        if(rect.top<70||rect.bottom>root.innerHeight-40){
         (to.closest('fieldset')||to).scrollIntoView({block:'center',behavior:'instant'});
        }
       }
      }
     },'ws-option'+(done?(j===i?' is-right':current===j?' is-wrong':''):''),{'aria-pressed':String(j===current),'data-choice':j});
     if(done){choice.disabled=true;if(j===i)choice.prepend('✓ ');else if(j===current)choice.prepend('× ')}
     choices.append(choice);
    }
    return node('fieldset','ws-case',node('legend','',span('ws-tag',i?'乙':'甲'),condition),choices);
   });
   if(focus)title.focus();
   stamp();
   main.replaceChildren(...rows);
   pairStatus.replaceChildren();
   if(!done){pairStatus.append(p(answers.every(n=>n===-1)?'两种条件各选一次，再看差异和理由。':'还差一项，选完再核对。','ws-guide'));return}
   pairStatus.append(node('h3',{tabindex:'-1'},hit===2?'两项都对了':hit===1?'有一项需要回看':'两项都需要回看'),
    ...info.cases.map((q,i)=>p((i?'乙':'甲')+' · '+q[1]+(q[2]?'　'+q[2]:''),'ws-answer')),
    p(info.why,'ws-why'));
   const follow=list.slice(idx+1).concat(list.slice(0,idx)).find(k=>state(d,k)!=='两项答对');
   pairStatus.append(box('xp-actions',
    button('再判一次',()=>{if(save({...empty('duo'),round:(round+1)%1000000}))draw(true)},'xp-btn',{'data-ws':'retry'}),
    follow&&a(nextUrl(d,follow),'xp-btn xp-primary','下一组',symbol('next')),
    compare[d.id]&&a(base(d)+'/write','xp-btn'+(follow?'':' xp-primary'),'脱离选项写一题')));
   if(!hit||hit===1)pairStatus.append(repair(d));
  }
  draw();
  if(kind!=='duo')right.append(box('ws-return',a('#/topic/'+encodeURIComponent(kind),'ws-action','回原知识卡',symbol('next')),a('#/exam/unit/'+d.id,'ws-action','本课分项训练',symbol('next'))));
  holder.append(left,right);return holder;
 }

 function writePanel(d){
  const q=compare[d.id],{r,notice,save}=channel(d.id,'write'),u=units.get(d.id);
  const draft=node('textarea',{class:'ws-draft',maxlength:3000,rows:7,id:'ws-draft',spellcheck:'false',placeholder:'写出条件、关键步骤和结果，或记下纸上作答的要点。'});
  const form=box('ws-writing'),review=box('ws-marking'),info=span('ws-draft-status',''),footer=box('ws-write-bar');
  const lead=box('ws-paper',span('xp-kicker','无选项 · 自评不计入模考'),reportTitle('独立写一题'),p(q.ask,'ws-setup'),
   node('label',{for:'ws-draft',class:'ws-draft-label'},'我的作答',info),draft,notice,footer);
  draft.value=r.x.text;
  const confirm=button('写完，核对评分点',()=>{
   if(!draft.value.trim()){draft.focus();return}
   if(save({...r.x,checked:true,text:draft.value,marks:q.steps.map(()=>false)})){
    draw();review.querySelector('h2').focus();
   }
  },'xp-btn xp-primary',{'data-ws':'check'});
  const stats=()=>{info.textContent=draft.value.length+' / 3000';confirm.disabled=!draft.value.trim()||draft.value!==r.x.text};
  draft.oninput=()=>{
   if(r.x.checked)return;
   save({...r.x,text:draft.value});stats();
  };
  function draw(){
   stats();draft.readOnly=r.x.checked;
   if(!r.x.checked){
    footer.replaceChildren(confirm,p('作答随输入保存，先写再看答案。','ws-guide'));
    review.replaceChildren(span('ws-count',symbol('science')),node('h3','','先合上讲解'),p('像在考场一样独立写出过程。写完后逐条勾选自己确实写到的步骤。'),p('看过参考后再修改，也只算自评。','ws-guide'),paper(d));
    return;
   }
   footer.replaceChildren(button('收起参考，继续修改',()=>{
    if(save({...r.x,checked:false,marks:[]})){draw();draft.focus()}
   },'xp-btn',{'data-ws':'edit'}));
   const score=node('p',{class:'ws-score',role:'status'});
   const update=()=>{const n=r.x.marks.filter(Boolean).length;score.textContent='已自评 '+n+' / '+q.steps.length+' 项'+(n===q.steps.length?' · 现在可以换题检验':' · 没写到的步骤留空')};
   const list=q.steps.map((text,i)=>{
    const ck=node('input',{type:'checkbox'});ck.checked=r.x.marks[i];
    ck.onchange=()=>{
     const marks=r.x.marks.slice();marks[i]=ck.checked;
     if(save({...r.x,marks}))update();else ck.checked=!ck.checked;
    };
    return node('label','ws-mark',ck,span('',text));
   });
   update();
   review.replaceChildren(span('xp-kicker','自评参考'),reportTitle('逐项核对'),score,...list,p(q.trap,'ws-why'),p('本课要求　'+u.check,'ws-guide'),box('xp-actions',a('#/exam/unit/'+d.id,'xp-btn xp-primary','去本课训练',symbol('next')),paper(d,true)),repair(d));
  }
  draw();form.append(lead,review);return form;
 }
 function route(d,view,k){
  if(view==='point'&&ids(d).length)return comparePanel(d,k);
  if(view==='write'&&compare[d.id])return writePanel(d);
  return null;
 }
 const lessonStatus=d=>{
  const pairs=ids(d).map(k=>{
   const {x}=record(d.id,k);
   return {state:pairState(x.answers),at:x.at,url:nextUrl(d,k)};
  });
  const sum=pairs.filter(p=>p.state==='两项答对').length,writing=state(d,'write');
  const newest=(a,b)=>b.at-a.at;
  const missed=pairs.filter(p=>p.state==='待再练').sort(newest);
  const partial=pairs.filter(p=>p.state==='已答一项').sort(newest);
  const pending=missed.concat(partial);
  if(writing==='有草稿'||writing==='待补步骤')pending.push({state:writing,at:record(d.id,'write').x.at,url:base(d)+'/write'});
  return {sum,miss:missed.length,total:pairs.length,writing,started:pairs.some(p=>p.state!=='未作答')||writing!=='未作答',
   resume:pending.sort(newest)[0],retryURL:missed[0]?.url,partialURL:partial[0]?.url,partial:partial.length};

 };
 Object.assign(api,{modes,route,repair,lessonStatus,paper,ids,nextUrl});
})(globalThis);
