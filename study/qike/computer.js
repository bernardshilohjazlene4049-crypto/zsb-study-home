/* Lesson-aware entry points to the existing computer science library. Only explicit actions load media or simulators. */
(function(root){
 'use strict';
 const D=root.QikeCBData,R=root.QikeCBRecords,{node:h,box,span,symbol}=root.QikeFigures;
 const topics=Object.values(D.topics),entries=Array.from(R.entries.values()),all=R.units;
 const get=k=>R.entries.get(k);
 const title=(s,level=2)=>h('h'+level,level===1?{tabindex:'-1'}:'',s);
 const a=(url,name,cls='cb-btn')=>h('a',{href:url,class:cls},name);
 const button=(name,fn,cls='cb-btn',attr={})=>{
  const b=h('button',{type:'button',class:cls,...attr},name);
  b.addEventListener('click',fn);return b;
 };
 const p=(s,cls='')=>h('p',cls,s),bar=(...x)=>box('cb-actions',x);
 const pick=(items,label,go,value)=>{
  const sel=h('select',{'aria-label':label,class:'cb-select'},items.map(([k,s])=>h('option',{value:k},s)));
  sel.value=value;sel.onchange=()=>go(sel.value);return sel;
 };
 const row=(left,right)=>box('cb-row',left,right);
 const link=(url,label)=>h('a',{href:url,class:'cb-xt',target:'_blank',rel:'noopener noreferrer'},label,' ↗');
 const info=t=>span('cb-note',t);
 const basename='#/computer',url=(id,key='')=>basename+(id?'/'+id+(key?'/'+key:''):'');
 const target=(id,topic)=>all.get(id)?.topics.includes(topic)?id:D.topics[topic]?.lesson||id;
 const forward=(id,e)=>url(e.mode==='office'&&!all.get(id)?.tasks.includes(e.task)?e.unit:e.topic?target(id,e.topic):id,e.id)+(e.mode==='video'&&e.topic===e.id?'/play':'');
 const original='../../jsj/',exam='https://bernardshilohjazlene4049-crypto.github.io/excel-ops-exam/';
 const movieSource='https://bernardshilohjazlene4049-crypto.github.io/zsb-excel-videos/';
 const unitText=id=>all.get(id)?.title;
 const group={video:'视频',excel:'Excel 实操',office:'办公实操',steps:'演示文稿步骤',paper:'纸笔题'};
 const learn=id=>'#/lesson/'+id+'/scene',card=id=>'#/topic/'+encodeURIComponent(id);
 const status=e=>R.status(e);
 const badge=e=>{
  const s=status(e);return s?span('cb-flag'+(s==='待再练'?' cb-review':''),s):null;
 };
 const lineLink=(href,index,heading,caption,flag,extra='')=>a(href,[
  span('cb-num',index),span('cb-rowtext',h('b','',heading),caption&&h('small','',caption)),flag,span('cb-arrow','›')],'cb-link '+extra);
 const menuLink=(e,id)=>lineLink(forward(id,e),e.mode==='steps'?e.id.slice(1):e.mode==='paper'?e.item.n:e.mode==='video'?'▶':e.mode==='office'?e.variant?'乙':'甲':e.item.n,
  e.mode==='steps'?e.item.ask:e.mode==='paper'?e.item.question:e.id.startsWith('s')?e.item.question:e.name,
  (e.topic?D.topics[e.topic].short+' · ':'')+(e.mode==='video'?R.clock(e.clip.duration):e.mode==='steps'?e.item.steps.length+' 步':e.mode==='office'?group.office:e.mode==='paper'?(e.item.options.length?'客观题':'独立作答'):e.id.startsWith('s')?'情境题':'讲义操作'),badge(e));
 const kinds=[['read','考点自查'],['video','讲解视频'],['excel','Excel 实操'],['steps','PPT 步骤'],['office','办公实操'],['paper','纸笔题']];
 function tools(id){
  const lab=root.QikeExperimentModels.experiments.find(d=>d.id===id);
  return bar(a(learn(id),'回本课课堂'),a('#/labs/'+lab.slug,'动手实验'),a('#/exam/unit/'+id,'分项训练'));
 }
 function barNav(items,active,label='选择学习内容'){
  return h('nav',{class:'cb-nav','aria-label':label},items.map(([href,name,k])=>{
   const c=a(href,name,'cb-tab');if(k===active)c.setAttribute('aria-current','page');return c;
  }));
 }
 const related=(e,id)=>e.mode==='office'?all.get(id).tasks.includes(e.task):all.get(id).topics.includes(e.topic);
 function entry(id,place){
  const u=all.get(+id);if(!u)return null;
  const count=entries.filter(e=>e.mode==='video'&&related(e,+id)).length;
  const practice=['excel','steps','office'].find(m=>entries.some(e=>e.mode===m&&related(e,+id)));
  const text=practice?'考点与操作练习':'考点与讲义';
  if(place==='class')return box('cb-class cb-scene',a(url(id),'本课 '+points[id].length+' 个考点','cb-inline'),a(basename,'计基总目录','cb-inline'));
  if(place==='exam')return a(url(id),text,'ex-btn light cb-from-exam');
  if(place==='experiment')return a(url(id),[span('',text),span('cb-note',u.title),span('cb-arrow','›')],'cb-after');
  const links=[a(url(id),'本课考点','cb-inline')];
  if(count)links.push(a(url(id,'video'),count+' 段'+(u.topics.some(k=>D.topics[k].lesson!==id)?'参考':'')+'视频','cb-inline'));
  if(practice)links.push(a(url(id,practice),'操作题','cb-inline'));
  if(entries.some(e=>e.mode==='paper'&&related(e,+id)))links.push(a(url(id,'paper'),'纸笔题','cb-inline'));
  return box('cb-class cb-'+place,links);
 }
 function forCard(it,close){
  if(!all.has(it.unit))return null;
  const c=D.topics[it.id],mode=it.id.split(':')[0],task=it.id.slice(it.id.indexOf(':')+1);
  const links=[],push=(path,label)=>{
   const b=a(path,label,'cb-inline');b.onclick=ev=>{if(!ev.metaKey&&!ev.ctrlKey&&!ev.shiftKey&&!ev.altKey)close()};links.push(b);
  };
  if(c){
   push(url(it.unit,c.id),'原课讲义');
   if(c.clip)push(url(it.unit,c.id+'/play'),'▶ 本节视频');
   if(D.ops.some(o=>o.topic===it.id))push(url(it.unit,c.id+'/excel'),'本节实操');
   if(D.steps.some(o=>o.topic===it.id))push(url(it.unit,c.id+'/steps'),'练操作步骤');
   if(D.samples.some(o=>o.topic===it.id))push(url(it.unit,c.id+'/paper'),'本节原题');
  }else{
   if(get('o.'+task+'.0')&&mode==='task')push(url(it.unit,'o.'+task+'.0'),'进入原站实操');
   if(mode==='exam')for(const x of D.tasks.filter(q=>q.card===task))push(forward(it.unit,get('o.'+x.id+'.0')),x.title);
   push(url(it.unit),unitText(it.unit)+' · 配套资源');
  }
  return box('cb-class cb-cards',links);
 }
 function banner(){
  return a(basename,[span('cb-marker','计基'),box('cb-rowtext',h('b','','计算机基础 · 考点目录'),h('small','','按考点复习，查讲解视频和操作题')),span('cb-arrow','›')],'cb-banner');
 }
 const needle=e=>[e.name,e.topic?D.topics[e.topic].name:'',e.item?.ask,e.item?.question,e.item?.path?.join(' '),e.item?.steps?.join(' '),e.op?get(e.op).item.path.join(' '):'',e.id,e.mode==='office'?D.tasks.find(t=>t.id===e.task).keys:'',group[e.mode]].filter(Boolean).join(' ');
 function search(hit){
  const out=[];
  if(hit('计算机基础 计基 讲解视频 Excel 表格操作题 办公实操 选区总结'))out.push([basename,'计算机基础 · 考点目录','知识点自查、讲义与手写练习']);
  for(const t of targets){
   if(hit(t.text))out.push([t.href,t.name,'计基 · '+subject(t.id)]);
   if(out.length>=4)break;
  }
  for(const t of topics){
   if(out.length>=4||!t.recap||!hit(['Excel',t.name,...t.recap].join(' ')))continue;
   out.push([url(t.lesson,t.id+'/recap'),t.name+' · 速记','计基 · 思维导图与讲义']);
   if(out.length>=4)break;
  }
  for(const e of entries){
   if(!hit(needle(e)))continue;
   out.push([forward(e.unit,e),e.mode==='steps'?e.item.ask:e.mode==='paper'?e.item.question:e.name,'计基 · '+group[e.mode]]);
   if(out.length===10)break;
  }
  return out;
 }
 const {groups,points,hardware}=root.QikeCBMap;
 const order=groups.flatMap(g=>g[1]),total=order.reduce((s,id)=>s+points[id].length,0);
 const subject=id=>id===39?'Excel 数据与图表':unitText(id);
 const scope=id=>groups.find(g=>g[1].includes(id))[0];
 const labels={36:'操作系统 · 文件路径 · 快捷方式',41:'本地与远程 · DNS · 网络服务',
  33:'发展史 · 系统组成 · CPU',34:'内存与外存 · 容量 · 图像与音频',35:'位权 · 进制转换 · 补码 · 字符编码',
  37:'段落 · 目录 · 分节 · 页码与打印',38:'选区 · 格式 · 函数 · 混合引用',39:'排序 · 筛选 · 分类汇总 · 图表',40:'版式 · 母版 · 动画 · 放映',
  43:'导入 · 数据透视 · 导出',42:'目录更新 · 邮件合并',44:'图表核对 · 母版 · 输出'};
 const targets=order.flatMap(id=>points[id].map(([name,ask,check,...keys],i)=>{
  const topic=keys.find(k=>D.topics[k]);
  const course=subject(id)+' '+scope(id)+(id===40?' PPT 幻灯片':'');
  const relatedLabels=keys.map(k=>D.topics[k]?.short||root.LIBRARY.items[k]?.title||get(k)?.name);
  return {id,name,ask,href:url(id,'point/'+(i+1)),text:[course,name,ask,check,topic&&D.topics[topic].name,...relatedLabels].join(' ')};
 }));
 let query='',returnPoint;
 function directory(){
  const field=h('input',{class:'cb-query',type:'search','aria-label':'搜索计算机基础考点',placeholder:'搜考点，如补码、分节符、混合引用',maxlength:'64'});
  const status=h('p',{class:'cb-note',role:'status'}),items=box(''),search=box('cb-find',symbol('search'),field);
  const clear=button('清空搜索',()=>{field.value='';draw();field.focus()},'cb-small');
  const result=box('cb-results',row(status,clear),items);
  const grid=box('cb-grid',groups.map(([name,ids])=>
   h('section',{class:'cb-group'},title(name),ids.map(id=>
    a(url(id),[span('cb-rowtext',h('b','',subject(id)),h('small','',labels[id])),span('cb-n',points[id].length+' 项'),span('cb-arrow','›')],'cb-line')))));
  function draw(){
   query=field.value;const parts=query.trim().toLowerCase().split(/\s+/);
   grid.hidden=!!parts[0];result.hidden=!grid.hidden;
   if(result.hidden)return;
   const matches=targets.filter(t=>parts.every(w=>t.text.toLowerCase().includes(w)))
    .sort((a,b)=>Number(b.name.toLowerCase().includes(parts[0]))-Number(a.name.toLowerCase().includes(parts[0])));
   status.textContent=matches.length?'找到 '+matches.length+' 个考点':'没找到这个考点。试试“补码”或“页码”，也可清空搜索。';
   items.replaceChildren(...matches.map(t=>lineLink(t.href,'›',t.name,subject(t.id)+' · '+t.ask)));
  }
  field.oninput=draw;field.value=query;draw();
  return {search,grid,result};
 }
 function overview(active,last){
  const work=entries.map(e=>[e,R.get(e)]).filter(([e,x])=>x.at&&statusNeedsWork(e,x)).sort(([,x],[,y])=>y.at-x.at);
  const home=active==='home',map=home&&directory(),train=!home&&!['video','todo'].includes(active);
  const tabs=[['home','考点目录'],['train','操作题'],['video','讲解视频'],['todo','待复习 '+work.length]];
  const head=[box('cb-top',box('',title('计算机基础',1),p(all.size+' 课 · '+total+' 个考点　'+(home?'选一课，先回忆再核对。':'按需要选材料。'))),map&&map.search),
   barNav(tabs.map(([id,name])=>[id==='home'?basename:url('all',id),name,id]),train?'train':active)];
  if(home){
   const latest=work[0];
   const resume=latest&&lineLink(forward(latest[0].unit,latest[0]),'续',latest[0].name,status(latest[0]),null,'cb-latest');
   const back=all.has(last?.unit?.id)?a('#/lesson/'+last.unit.id+'/'+(last.step||'scene'),'继续课堂 · '+subject(last.unit.id)+' ›','cb-small'):null;
   return [...head,back,map.result,map.grid,resume,footer()];
  }
  if(train){
   head.push(barNav([['train','手写与原题'],...kinds.slice(2)].map(([k,t])=>[url('all',k),t,k]),active,'选择操作题类型'));
   if(active==='train'){
    const data=[['word','Word 练习','标题样式、分节与目录'],['excel','Excel 手写题','写公式、操作步骤与选区'],['ppt','PPT 阶段卷','版式、动画与放映'],['train/excel/25/learn','操作题分步训练','跟做一次，再独立写'],['handwrite/today','今日重练','回到需要再写的题'],['handwrite','考前整组手写','整组作答后核对'],['','按章查原题','找讲义、模板与原题'],['originals','打印与核对','下载纸笔练习材料']];
    return [...head,box('cb-list',data.map(([k,t,n],i)=>lineLink('../originals/index.html'+(k?'#'+k:''),String(i+1),t,n))),footer()];
   }
  }
  const list=active==='todo'?work.map(a=>a[0]):entries.filter(e=>e.mode===active);
  return [...head,active==='todo'&&p('包含操作失误、待补步骤和未核对的原题。独立于试卷与考试错题本。','cb-note'),
   filterList(list,null),active==='excel'&&simLinks(),footer()];
 }
 function statusNeedsWork(e,x){const s=R.status(e,x);return s==='待再练'||s==='有草稿'||s==='待自评'||s.startsWith('已排 ')}
 function filterList(list,unit){
  const q=h('input',{class:'cb-query',type:'search',maxlength:'80',placeholder:'搜标题、题干或操作命令','aria-label':'搜索本页资源'});
  const count=h('span',{class:'cb-note',role:'status'}),place=box('cb-list');
  const draw=()=>{
   const parts=q.value.trim().toLowerCase().split(/\s+/);
   const active=list.filter(e=>parts.every(w=>needle(e).toLowerCase().includes(w)));
   count.textContent=active.length+' 项';
   const items=active.map(e=>menuLink(e,unit||e.unit));
   place.replaceChildren(...(items.length?items:[p(!list.length?'现在没有待复习的项目。':'没找到匹配的项目，试试更短的关键词。','cb-empty')]));
  };
  q.oninput=draw;draw();
  return box('cb-filter',list.length>5&&row(q,count),place);
 }
 function footer(){
  return box('cb-footer',link(original+'index.html','原站计算机基础'),link(original+'qbank/Questions.pdf','原题 PDF'),link(original+'qbank/MarkScheme.pdf','参考答案 PDF'),link(exam,'原站 Excel 模考'),link(movieSource,'题号视频总表'));
 }
 function simLinks(){return bar(a(url(38,'area'),'选区总结与练习'),link(exam,'打开原模拟器与原记录'))}
 function chapterMenu(c,id){
  const main=url(id,c.id);
  return lineLink(main,c.name.slice(0,3),c.name.slice(3).trim(),[c.clip?'讲解视频':null,c.id.startsWith('cb.ch1.')?'遮挡背诵':c.id.startsWith('cb.ppt.')?'操作笔记':'手写笔记',D.ops.some(x=>x.topic===c.id)?'上机实操':null].filter(Boolean).join(' · '));
 }
 function routeLink(id,k,text,cls='cb-small'){
  if(k==='lab')return a('#/labs/'+root.QikeExperimentModels.experiments.find(t=>t.id===id).slug,text,cls);
  if(k==='exam')return a('#/exam/unit/'+id,text,cls);
  if(k.startsWith('cb.'))return a(url(target(id,k),k),text,cls);
  if(k.startsWith('act:')||k.startsWith('exam:'))return button(text,()=>root.studyShelf.open(k,undefined,id),cls);
  const e=get(k.replace(/^play:/,''));
  return e?a(forward(id,e),text,cls):null;
 }
 function road(id){
  const api=root.QikeCBGuide,guide=api.context(id),plan=guide.study;
  const notice=h('p',{class:'cb-notice',role:'status'}),head=box('cb-route-head'),steps=h('ol','cb-route-list');
  const toggle=h('summary','',plan.steps.length+' 步复习路线'),expand=h('details','cb-route-all',toggle,steps);
  function draw(){
   const {rows,active,reason}=guide.state();
   const current=rows.find(r=>r.id===active.id);
   const left=box('cb-route-copy',span('cb-kicker','本课目标'),title(plan.focus),p(active.check));
   const action=routeLink(id,active.id,reason+' · '+active.label+' ›','cb-btn primary');
   head.replaceChildren(left,action);
   const checkRead=(k)=>{
    const seen=rows.find(r=>r.id===k)?.state==='seen';
    return button(seen?'已读 ✓':'标为已读',()=>{
     if(guide.toggle(k,notice)){
      draw();
      notice.textContent=notice.textContent||(seen?'已取消标记。':'已记下读到的位置，不计入分数。');
      steps.querySelector('[data-mark-read="'+k+'"]')?.focus({preventScroll:true});
     }
    },'cb-mark-read',{'aria-label':(seen?'取消已读 · ':'标为已读 · ')+plan.steps.find(t=>t.id===k).label,'aria-pressed':String(seen),'data-mark-read':k});
   };
   steps.replaceChildren(...plan.steps.map((s,i)=>{
    const r=rows[i],here=active.id===s.id;
    const badge=api.reading(s.id)?checkRead(s.id):r.label?span('cb-flag'+(r.state==='retry'?' cb-review':''),r.label):null;
    return h('li',{'data-route-item':s.id,class:here?'cb-current':''},span('cb-route-n',String(i+1).padStart(2,'0')),
     box('cb-route-row',routeLink(id,s.id,s.label+' ›','cb-route-name'),p(s.check)),badge);
   }));
   toggle.textContent='查看 '+plan.steps.length+' 步复习路线'+(current?.label?' · '+current.label:'');
  }
  draw();
  return h('section',{'aria-label':'本课复习路线',class:'cb-route'},head,expand,notice);
 }
 // Reveal targeted help only once an attempt is actually checked.
 function follow(e,id,ok){
  const {repair,related}=root.QikeCBPaths,fix=repair(e.id),links=related(e.id);
  if(!fix||!links)return null;
  const clip=get(links.video),practice=get(links.practice);
  const buttons=bar();
  if(D.topics[links.topic])buttons.append(routeLink(id,links.topic,'回看本节'));
  if(clip?.mode==='video'&&e.mode!=='paper')buttons.append(a(forward(id,clip),'对应讲解','cb-small'));
  if(practice&&practice.id!==e.id&&practice.mode!=='video'&&!(e.mode==='paper'&&e.item.op===practice.id)){
   buttons.append(a(forward(id,practice),(ok?'换题练习':'同类练习')+' ›','cb-small'));
  }
  buttons.append(a(url(id),'本课路线','cb-small'));
  return h('section',{class:'cb-follow','data-fix':e.id},title(ok?'再换一个条件':'先查这一步',3),
    !ok&&p(fix.why),p(fix.retry),buttons);
 }
 function aid(id,k){
  if(k==='book')return button('翻教材',()=>root.studyShelf.book(id),'cb-small');
  const item=root.LIBRARY.items[k],e=get(k);
  if(D.topics[k]){
   const tab=url(id,k),c=D.topics[k];
   return [a(tab,'讲义 '+c.short,'cb-small'),c.clip&&a(tab+'/play','看讲解','cb-small')];
  }
  const label=item?(item.subject==='network'?'网络课 · ':k==='exam:import'&&id===42?'表格课 · ':item.kind==='act'?'演示 · ':'对比练习 · ')+item.title:k==='lab'?'动手验证':e.mode==='paper'?'纸笔题 '+e.item.n:
   e.mode==='steps'?'练步骤 · '+e.name:e.mode==='office'?'实操 · '+e.name:'练习 · '+e.item.title;
  return routeLink(id,k,label);
 }
 function checks(id,focus){
  const resume=returnPoint?.id===id?returnPoint.i:0;
  returnPoint=null;
  const list=points[id].map(([name,ask,check,...keys],i)=>{
   const caption=h('summary','',span('cb-index',String(i+1).padStart(2,'0')),span('cb-ask',h('b','',name),h('small','',ask)));
   const point=h('details',{class:'cb-point','data-point':i+1},caption,p(check),bar(keys.map(k=>aid(id,k))));
   point.addEventListener('click',e=>{
    if(e.target.closest('a')&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey)returnPoint={id,i:i+1};
   });
   if(resume===i+1)point.open=true;
   if((resume||focus)===i+1){
    point.classList.add('cb-picked');
    requestAnimationFrame(()=>{if(point.isConnected){caption.focus({preventScroll:true});caption.scrollIntoView({block:'center'})}});
   }
   return point;
  });
  return h('section','cb-checks',row(title('先试着回答'),info('展开核对思路和练习')),list);
 }
 function more(id,u){
  const items=u.more.map(k=>root.LIBRARY.items[k]).filter(t=>!D.topics[t.id]);
  const docs=u.topics.map(k=>D.topics[k]),extra=docs.some(c=>c.lesson!==id);
  return h('details','cb-more',h('summary','','解题示例与配套资料'),
   box('cb-aid',title('解题示例'),p(root.ExamCore.units.get(id).worked),
    bar(button('课本与图示',()=>root.studyShelf.book(id)),u.tasks.length>0&&a(url(id,'office'),'开始办公实操','cb-btn primary'),u.tasks.length>0&&a('#/exam/workshop/a','上机训练与素材'))),
   docs.length?[title(extra?'跨课参考讲义':'本课原讲义'),box('cb-list',docs.map(c=>chapterMenu(c,id)))]:null,
   items.length?[title('知识卡与练习'),box('cb-mini',items.map(t=>t.kind==='task'?a(card(t.id),t.title+' ›','cb-small'):routeLink(id,t.id,t.title+' ›')))]:null);
 }
 function lesson(id,active,focus){
  const u=all.get(id),items=entries.filter(e=>related(e,id));
  const head=[a(basename,'‹ 考点目录','cb-back'),row(title(subject(id),1),tools(id))];
  const tabs=kinds.filter(([k])=>k==='read'||items.some(e=>e.mode===k));
  if(!tabs.some(x=>x[0]===active))active='read';
  const shared=u.topics.some(k=>D.topics[k].lesson!==id);
  head.push(barNav(tabs.map(([k,label])=>[url(id,k==='read'?'':k),k==='read'?label:
   (k==='video'&&shared?'参考视频':label)+' '+items.filter(e=>e.mode===k).length,k]),active));
  if([42,43,44].includes(id))head.push(p('本课借用 Office 示例。按题目指定的 WPS 版本核对菜单、文件格式和输出。','cb-advice'));
  if(active==='read'){
   const ids=groups.find(g=>g[1].includes(id))[1],next=ids[ids.indexOf(id)+1];
   head.push(box('cb-study',checks(id,focus),box('cb-rail',road(id),root.QikeOriginals?.lesson(id))),
    more(id,u),row(a(basename,'‹ 全部考点','cb-small'),next?a(url(next),'下一课 · '+subject(next)+' ›','cb-small'):a('#/exam/unit/'+id,'本课训练 ›','cb-small')));
  }else head.push(filterList(items.filter(e=>e.mode===active),id));
  if(active==='excel')head.push(simLinks());
  return [...head,footer()];
 }
 function chapter(c,id,active){
  const path=url(id,c.id),sub=entries.filter(e=>e.topic===c.id||e.mode==='office'&&D.byPoint[c.id]?.includes(e.task));
  const tabs=[['read','原课讲义']];
  if(c.recap)tabs.push(['recap','考前速记']);
  if(c.clip)tabs.push(['play','看视频']);
  for(const [k,text]of kinds.slice(1)){
   const n=sub.filter(e=>e.mode===k&&e.id!==c.id).length;
   if(n)tabs.push([k,(k==='video'?'按题看':text)+' '+n]);
  }
  if(!tabs.some(x=>x[0]===active))active='read';
  const head=[a(url(id),'‹ '+unitText(id),'cb-back'),row(title(c.name,1),bar(a(card(c.id),'知识卡'),a(learn(id),'回课堂'))),
   barNav(tabs.map(([k,label])=>[path+(k==='read'?'':'/'+k),label,k]),active)];
  if(active==='play')head.push(player(get(c.id),id));
  else if(active==='recap'&&c.recap){
   const recap=box('cb-doc cb-recap',span('cb-kicker','Excel 2016 · 原站导图整理'),title(c.short+'怎么考'),
    h('ol','',c.recap.map(r=>h('li','',r))),
    p('先回想，再展开原课核对。软件版本或默认设置有差异时，以题干和实际文件为准。','cb-note'),
    bar(a(path,'回原课讲义'),a(path+'/play','看本节讲解'),a('#/exam/unit/'+id,'独立练习','cb-btn primary')));
   head.push(recap);
  }
  else if(active==='read'){
   const gaps=[];
   function block(item){
    if(typeof item==='string')return item;
    const [kind,...parts]=item;
    if(kind==='gap'){
     const [answer,from]=parts;
     const b=button('揭晓',()=>flip(b,b.getAttribute('aria-pressed')!=='true'),'cb-gap',{'aria-pressed':'false','aria-label':'揭晓第 '+(gaps.length+1)+' 空'});
     function flip(b,on){
      b.textContent=on?(from==='补注'?'补注 · ':'')+answer:'揭晓';
      b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',on?b.textContent+'，再次遮挡':'揭晓第 '+(gaps.findIndex(v=>v.b===b)+1)+' 空');
     }
     gaps.push({b,flip});return b;
    }
    if(kind==='flow'){
     const e=get(parts[0]);
     return box('cb-stepnote',h('b','',e.item.ask),a(forward(id,e),'练 '+e.item.steps.length+' 步 ›','cb-small'),
      h('details','',h('summary','','核对操作路径'),h('ol','',e.item.steps.map(x=>h('li','',x)))));
    }
    const tag=kind==='h3'?'h2':kind==='h4'?'h3':kind;
    const numbered=kind==='ol'&&parts.every(r=>typeof r[1]==='string'&&/^(?:[（(]\d+[）)]|[a-z]\.)/i.test(r[1]));
    const el=h(tag,numbered?'cb-labeled':'',parts.map(block));return tag==='table'?h('div',{class:'cb-table',tabindex:'0',role:'region','aria-label':'讲义表格，可横向滚动'},el):el;
   }
   const doc=box('cb-doc',block(c.doc));
   const originalLink=link(original+c.original,'查看原页');
   const actions=bar(originalLink,c.id.startsWith('cb.excel.')&&link(original+'mm.html','Excel 思维导图'),
    gaps.length>0&&button('遮住全部',()=>gaps.forEach(g=>g.flip(g.b,false))),
    gaps.length>0&&button('展开全部 '+gaps.length+' 空',()=>gaps.forEach(g=>g.flip(g.b,true))));
   if(c.id==='cb.ch1.14')actions.append(info('含 3 处补注，原页留空。'));
   if(c.id.startsWith('cb.ppt.'))actions.append(info('原模板中的可变项已换成示例条件。不同中文版菜单可能略有差别。'));
   if(c.id==='cb.ch1.14'){
    for(const li of doc.querySelectorAll(':scope>div>ul>li')){
     const note=hardware[li.textContent];
     if(note)li.append(p('复习补充 · '+note,'cb-note'));
    }
   }
   if(c.id==='cb.excel.42'){
    const body=doc.firstChild;
    body.querySelector('p').replaceChildren('原稿缺页，以下补充来自本节速记和工作表操作练习。');
    const start=body.querySelector('h2');
    start.replaceChildren('工作表操作');
    start.after(p(c.recap[0]),bar(D.ops.slice(0,7).map(op=>a(url(id,op.id),op.title.split('；')[0],'cb-small'))));
   }
   const sections=[...doc.querySelectorAll(c.id.startsWith('cb.ch1.')?':scope>div>ul>li':'h2')];
   if(sections.length>1){
    const options=sections.map((node,i)=>{
     const text=node.firstChild.textContent.split(/[：:]/)[0]||node.textContent;
     return [i,text.slice(0,28)];
    });
    const jump=pick([['','定位讲义小节'],...options],'定位讲义小节',key=>{
     if(key==='')return;
     const part=sections[+key];part.tabIndex=-1;part.focus({preventScroll:true});part.scrollIntoView({block:'start'});jump.value='';
    },'');
    actions.prepend(jump);
   }
   head.push(actions,doc);
   const originals=root.QikeOriginals?.topic(id,c.id);
   if(originals)head.push(originals);
   if(c.id.startsWith('cb.excel.')){
    const pic=original+'mindmap.png';
    const map=h('details','cb-cues cb-map',h('summary','','展开 Excel 章节思维导图'));
    map.addEventListener('toggle',()=>{
     if(map.open&&!map.querySelector('img'))map.append(h('a',{href:pic,target:'_blank',rel:'noopener noreferrer'},
      h('img',{alt:'Excel 知识结构，点开查看原图',src:pic,loading:'lazy'})),link(pic,'放大看原图'));
    });
    head.push(map);
   }
   const others=tabs.filter(([n])=>n!=='read');
   if(others.length)head.push(bar(others.map(([key,name])=>a(path+'/'+key,name+' ›'))));
  }else{
   const list=sub.filter(e=>e.mode===active&&e.id!==c.id);
   head.push(filterList(list,id));if(active==='excel')head.push(simLinks());
  }
  const choices=all.get(id).topics,i=choices.indexOf(c.id);
  head.push(row(i>0?a(url(id,choices[i-1]),'‹ '+D.topics[choices[i-1]].short,'cb-small'):a(url(id),'本课目录','cb-small'),
   i+1<choices.length?a(url(id,choices[i+1]),D.topics[choices[i+1]].short+' ›','cb-small'):a('#/exam/unit/'+id,'本课训练 ›','cb-small')));
  return head;
 }
 const notices=()=>h('p',{class:'cb-notice',role:'status'});
 const clear=[];
 function dispose(){while(clear.length)clear.pop()()}
 function pathHelp(op){
  const labels=['任务','选项卡或入口','组','命令','参数'];
  return h('details','cb-cues cb-path',h('summary','','查看原站操作路径与参数'),
   h('dl','',op.path.map((v,i)=>v&&v!=='—'&&box('',h('dt','',labels[i]),h('dd','',v)))),
   op.memo&&p('原模板备注 · '+op.memo,'cb-advice'));
 }
 function player(e,id){
  const v=e.clip,notice=notices(),ch=R.channel(e,notice);
  const media=h('video',{class:'cb-video',controls:'',playsinline:'',preload:'metadata','aria-label':v.title});
  if(v.poster)media.poster=v.poster;
  const resume=ch.current.pos,now=span('cb-now','读入视频信息…');
  const fine=box('cb-fine',now),buttons=bar();
  let last=resume,closed=false,seeking=false,ready=false,dirty=false;
  function jump(t,play=true){
   if(ready)media.currentTime=Math.max(0,Math.min(t,media.duration));
   else media.addEventListener('loadedmetadata',()=>jump(t,play),{once:true});
   if(play)media.play().catch(()=>{notice.textContent='请点播放器的播放键继续。'});
  }
  function paint(){
   now.textContent=R.clock(media.currentTime||0)+' / '+R.clock(ready?media.duration:v.duration)+' · 仅记录位置';
  }
  function save(force){
   if(!ready||closed||!dirty||seeking||media.seeking)return;
   const pos=Math.min(Math.round(media.currentTime),Math.ceil(v.duration));
   if(pos!==last&&(force||Math.abs(pos-last)>=8)){
    if(ch.save({pos})){last=pos;dirty=false}
   }
  }
  media.onloadedmetadata=()=>{
   ready=true;
   if(resume>=3&&resume<media.duration-2){
    seeking=true;media.currentTime=resume;
    buttons.append(button('从头开始',()=>jump(0)));
   }
   paint();
  };
  media.onseeked=()=>{seeking=false;dirty=true;paint();save(true)};
  media.ontimeupdate=()=>{paint();if(!media.paused)dirty=true;save(false)};
  media.onpause=()=>save(true);media.onended=()=>save(true);
  media.onerror=()=>{
   if(closed)return;
   notice.textContent='这段视频暂时没有加载成功。可重试，也可以先看讲义或到原页播放。';
   buttons.replaceChildren(button('重新加载',()=>{notice.textContent='';ready=false;media.load()}));
  };
  const leave=()=>save(true),hidden=()=>{if(document.hidden)leave()};
  root.addEventListener('pagehide',leave);document.addEventListener('visibilitychange',hidden);
  clear.push(()=>{save(true);closed=true;media.pause();media.removeAttribute('src');media.load();root.removeEventListener('pagehide',leave);document.removeEventListener('visibilitychange',hidden)});
  const caption=p('','cb-subtitle'),side=box('cb-watch-side',title(v.title),fine,buttons,notice);
  if(e.op){
   const op=get(e.op);
   side.append(p('看完合上讲解，在模拟工作表里亲自完成。'),a(forward(id,op),'做讲义操作 '+op.item.n,'cb-btn primary'));
   const xs=D.scenes.filter(z=>z.op===op.id);
   if(xs.length)side.append(bar(xs.map(z=>a(forward(id,get(z.id)),'练情境题 '+z.n))));
   side.append(pathHelp(op.item),link(movieSource,'原站视频目录'));
   const extra=D.samples.filter(x=>x.op===op.id);
   if(extra.length)side.append(info('相关纸笔题'),bar(extra.map(x=>a(forward(id,get(x.id)),'第 '+x.n+' 题','cb-small'))));
  }else{
   const src=root.LIBRARY.items[e.topic],c=D.topics[e.topic];
   if(src.videos?.length){
    const cues=src.videos[0].cues;
    const tabs=bar(src.videos.slice(1).map(s=>button(R.clock(s.start)+' '+s.title,()=>jump(s.start),'cb-small')));
    if(tabs.childElementCount)side.append(tabs);
    side.append(h('details','cb-cues',h('summary','','逐句字幕 · 点时间跳转'),box('cb-transcript',cues.map(([sec,,label])=>button([span('',R.clock(sec)),label],()=>jump(sec),'cb-cue')))));
    media.addEventListener('timeupdate',()=>{caption.textContent=cues.find(a=>a[0]<=media.currentTime&&a[1]>=media.currentTime)?.[2]||''});
   }
   if(D.ops.some(x=>x.topic===e.topic)||D.steps.some(x=>x.topic===e.topic))side.append(a(url(id,e.topic+'/'+(e.topic.startsWith('cb.ppt')?'steps':'excel')),'练本节操作题','cb-btn primary'));
   side.append(link(original+(e.topic.startsWith('cb.excel.')?'index.html#video-4-'+e.topic.at(-1):c.original),'原课页面'));
  }
  media.src=v.src;
  return box('cb-watch',box('cb-screen',media,caption),side);
 }
 function sample(e,id){
  const x=e.item,notice=notices(),ch=R.channel(e,notice),panel=box('cb-prompt'),out=box('cb-result');
  const objective=!!x.options.length;
  function draw(){
   const v=ch.current,done=v.review!=='draft';
   panel.replaceChildren(span('cb-kicker','题库样本 '+x.n+' / 26 · '+(objective?'作答后判定':'先写后核对')),title(x.question));
   if(x.n>=24){
    panel.append(p('工作表 A1 为标题，A2:E2 为列标题。暂无数据的列用于计算。','cb-note'),box('cb-table cb-scores',h('table',{'aria-label':'各行姓名、性别与三科成绩'},h('thead','',h('tr','',['行','姓名','性别','数学','语文','英语'].map((s,i)=>h('th',{scope:'col'},i?span('cb-col',String.fromCharCode(64+i)):null,s)))),h('tbody','',D.scores.map((q,i)=>h('tr','',[i+3,...q].map(z=>h('td','',z))))))));
   }
   out.replaceChildren();
   if(objective){
    const opts=x.options.map((s,i)=>{
     const label=(done?(i===x.answer?'✓ ':s===v.answer?'× ':''):'')+String.fromCharCode(65+i)+'　'+s;
     const b=button(label,()=>{if(ch.save({answer:s,review:i===x.answer?'ok':'again'}))draw()},'cb-option'+(done&&i===x.answer?' good':done&&s===v.answer?' bad':''));
     b.disabled=done;return b;
    });panel.append(...opts);
   }else{
    const draft=h('textarea',{class:'cb-answer','aria-label':'我的回答',rows:5,maxlength:2000,placeholder:'写出选区、操作顺序、参数或公式，写完再核对。'});
    draft.value=v.answer;draft.readOnly=done;
    const show=button('写完了，核对步骤',()=>{if(draft.value.trim()&&ch.save({review:'check',answer:draft.value}))draw()},'cb-btn primary');
    show.disabled=!draft.value.trim();
    draft.oninput=()=>{const ok=ch.save({answer:draft.value});show.disabled=!ok||!draft.value.trim()};
    panel.append(draft);
    if(!done)panel.append(bar(show,info('自动保存草稿，不计入模考')));
   }
   panel.append(notice);
   if(!done){out.append(title('独立试一次'),p('先完成这道原题。提交后才会显示本题参考、原答案页和对应练习。'),link(original+'qbank/Questions.pdf#page='+x.page,'原题卷 · 第 '+x.page+' 页'));return}
   const focus=h('h2',{tabindex:'-1'},objective?v.review==='ok'?'答对了':'再看这个条件':'对照参考');
   out.append(focus,p(x.explanation),info('根据原答案整理，关键步骤已补充。'));
   if(!objective){
    const rate=review=>{if(ch.save({review}))draw()};
    out.append(bar(button('对照无遗漏',()=>rate('ok'),'cb-btn',{'aria-pressed':String(v.review==='ok')}),button('还要再练',()=>rate('again'),'cb-btn',{'aria-pressed':String(v.review==='again')})));
   }
   const op=get(x.op),list=D.samples.filter(s=>s.topic===e.topic),next=list[list.indexOf(x)+1];
   out.append(p(status(e),'cb-flag'),bar(button(objective?'再做一次':'继续修改',()=>{if(ch.save({answer:objective?'':v.answer,review:'draft'})){draw();panel.querySelector('button,textarea')?.focus()}}),
    next&&a(forward(id,get(next.id)),'本节下一题 ›','cb-btn primary')),
    bar(a(forward(id,get('q'+op.item.n)),'看相关操作视频'),a(forward(id,op),'练习同类操作')),
    bar(link(original+'qbank/Questions.pdf#page='+x.page,'题目 · 第 '+x.page+' 页'),link(original+'qbank/MarkScheme.pdf#page='+x.key,'答案 · 第 '+x.key+' 页')));
   if(objective||['again','ok'].includes(v.review))out.append(follow(e,id,v.review==='ok'));
   if(focus.isConnected)focus.focus();
  }
  draw();return box('cb-pair',panel,out);
 }

 function sequence(e,id){
  const item=e.item,notice=notices(),ch=R.channel(e,notice),panel=box('cb-prompt'),out=box('cb-result');
  const reset=()=>{if(ch.save({step:0,miss:0}))draw('重新开始，这次合上提示。')};
  function draw(message=''){
   const {step,miss}=ch.current,done=step===item.steps.length;
   const feedback=h('p',{role:'status',class:'cb-feedback',tabindex:'-1'},message);
   panel.replaceChildren(span('cb-kicker',(item.example?'原课例题':'模板应用')+' · '+item.title.split('：')[0]),title(item.ask),info('按指定的操作路径依次选取。其他方法可返回本节讲义查看。'));
   out.replaceChildren(title('你的路径 · '+step+' / '+item.steps.length),h('ol','cb-seq',item.steps.slice(0,step).map(s=>h('li','',s))));
   if(!done){
    const wanted=item.steps[step],choices=[...new Set(item.steps.slice(step))],seed=Number(e.id.slice(1))+step;
    const rest=choices.filter(s=>s!==wanted);
    const opts=rest.slice(0,2);
    const more=wanted.includes('选项卡')?['【审阅】选项卡','【视图】选项卡','【动画】选项卡','【开始】选项卡','【设计】选项卡']:
     wanted.endsWith('组')?['【段落】组','【插图】组','【字体】组','【绘图】组','【文本】组']:
     ['设置幻灯片大小','插入新节','切换到备注页视图','更改母版字体','设置幻灯片编号','录制旁白','导出讲义'];
    const norm=t=>t.replace(/单击|点击|[【】\s]/g,'');
    for(let j=0;j<more.length&&opts.length<3;j++){
     const v=more[(j+seed)%more.length];
     if(!item.steps.some(s=>norm(s).includes(norm(v)))&&!opts.includes(v))opts.push(v);
    }
    opts.splice((seed*3+1)%(opts.length+1),0,wanted);
    panel.append(p('第 '+(step+1)+' 步应该做什么？'),box('cb-choices',opts.map((text,i)=>button(text,()=>{
     if(text!==wanted){
      if(ch.save({miss:Math.min(99999,miss+1)})){
       feedback.textContent='这一步顺序不对。先看已完成的步骤，再选下一项。';
       feedback.classList.add('bad');
      }
     }else if(ch.save({step:step+1}))draw(step===item.steps.length-1?'已经完成整条路径。':'这一步正确，继续。');
    },'cb-option'))));
   }else panel.append(title(miss?'已走完整条路径，建议再练':'整条路径正确'),p('中途选错 '+miss+' 次。动作顺序练习不替代在软件中制作成品。'));
   panel.append(feedback,notice,bar(button('从头再练',reset),a(url(id,item.topic+'/steps'),'回本节步骤')));
   const next=D.steps[D.steps.indexOf(item)+1];
   if(done)out.append(follow(e,id,!miss));
   if(done&&next&&next.topic===item.topic)out.append(a(forward(id,get(next.id)),'下一道 ›','cb-btn primary'));
   if(done&&D.byPoint[e.topic]?.length)out.append(bar(a(url(id,e.topic+'/office'),'在模拟界面练一次')));
   if(message&&panel.isConnected)feedback.focus({preventScroll:true});
  }
  draw();return box('cb-pair',panel,out);
 }
 const components=new Map();
 function load(kind){
  const name=kind==='office'?'QikeOfficeDoc':'QikeExcelDoc';
  if(!components.has(kind))components.set(kind,new Promise((resolve,reject)=>{
   const script=h('script',{src:'computer-'+kind+'.js'});
   script.onload=()=>typeof root[name]==='string'?resolve(root[name]):reject(Error('missing'));
   script.onerror=()=>{components.delete(kind);reject(Error('offline'))};
   document.head.append(script);
  }));
  return components.get(kind);
 }
 function simulator(e,id){
  const kind=e.mode,office=kind==='office',area=e.id==='area',notice=notices();
  const actual=office?e.task:area?'area':e.id.startsWith('s')?Number(e.item.n):e.id;
  const heading=title(area?'选区总结与练习':e.name),state=span('cb-flag',area?'不计分':status(e)||'未检查');
  const ops=area?[]:entries.filter(x=>x.mode===kind&&(office?x.task===e.task:x.topic===e.topic&&x.id[0]===e.id[0]));
  const here=ops.indexOf(e),next=ops[here+1],previous=ops[here-1];
  const media=area||office?null:get('q'+(e.id.startsWith('s')?get(e.item.op).item.n:e.item.n));
  const wrap=box('cb-embed'),frame=h('iframe',{class:'cb-iframe',sandbox:'allow-scripts',title:area?'选区总结':e.name,referrerpolicy:'no-referrer'});
  const exit=url(id,office?'office':area?'excel':e.topic+'/excel');
  const watch=box('cb-popup'),tip=box('cb-simt'),after=box('cb-guidance');
  const showFix=(entry,ok)=>{
   const aside=follow(entry,id,ok);
   if(!aside)return;
   after.replaceChildren(aside);
   const action=button(ok?'换条件再练':'看失分提示',()=>{
    after.hidden=!after.hidden;action.setAttribute('aria-expanded',String(!after.hidden));
    if(!after.hidden)after.scrollIntoView({block:'nearest'});
   },'cb-small',{'aria-expanded':'false'});
   stateBox.replaceChildren(state,action);after.hidden=true;
  };
  const stateBox=bar(state);
  const mode=button('专注操作',()=>setWide(!wrap.classList.contains('cb-wide')));
  const skip=()=>{
   if(next)location.hash=forward(id,next);else location.hash=exit;
  };
  let clearPopup=()=>{};
  const replay=()=>{
   if(!media)return;
   if(watch.querySelector('video')){clearPopup();watch.replaceChildren();watch.hidden=true;frame.focus();return}
   const cut=clear.length;
   clearPopup=()=>{while(clear.length>cut)clear.pop()()};
   watch.hidden=false;
   watch.replaceChildren(row(title(media.name,3),button('收起，继续操作',replay)),player(media,id));
   watch.scrollIntoView({block:'nearest'});
  };
  let stopped=false,timer=0;
  function setWide(on){
   wrap.classList.toggle('cb-wide',on);document.body.classList.toggle('cb-busy',on);
   mode.textContent=on?'退出专注':'专注操作';
   if(on)mode.focus({preventScroll:true});
  }
  function open(){
   const req={id:actual,variant:e.variant||0};
   tip.textContent='正在载入操作界面…';
   load(kind).then(doc=>{
    if(stopped)return;
    frame.srcdoc=doc.replace('QIKE_REQUEST_HERE',JSON.stringify(req));
    timer=setTimeout(()=>{if(tip.textContent.includes('载入'))tip.textContent='载入较慢。可重试或用下方的原站入口。'},18000);
   }).catch(()=>{tip.textContent='未能载入模拟器。请联网重试，或使用原站入口。'});
  }
  const records=new Map((office?ops:[e]).filter(v=>!area).map(v=>[v.id,R.channel(v,notice)]));
  function receive(ev){
   if(stopped||ev.source!==frame.contentWindow||ev.origin!=='null'||ev.data?.scope!=='qike-computer-1')return;
   const {type,id:ref,ok}=ev.data;
   if(type==='ready'&&ref===actual){tip.textContent='';clearTimeout(timer);frame.dataset.ready='true';return}
   if(type==='close'){if(wrap.classList.contains('cb-wide'))setWide(false);return}
   if(type==='video'&&ref===actual){replay();return}
   if(type==='next'&&ref===actual){skip();return}
   if(type!=='grade'||typeof ok!=='boolean'||area)return;
   const entry=office?ops.find(x=>ref===x.task+':'+x.variant):ref===actual?e:null;
   if(!entry)return;
   const ch=records.get(entry.id);
   if(ch.save({attempts:Math.min(99999,ch.current.attempts+1),pass:ok})){
    state.textContent=(office?(entry.variant?'乙 · ':'甲 · '):'')+R.status(entry,ch.current);
    state.classList.toggle('cb-review',!ok);
    showFix(entry,ok);
   }
  }
  const keydown=event=>{if(event.key==='Escape')setWide(false)};
  root.addEventListener('message',receive);root.addEventListener('keydown',keydown);
  clear.push(()=>{stopped=true;clearTimeout(timer);setWide(false);root.removeEventListener('message',receive);root.removeEventListener('keydown',keydown)});
  watch.hidden=true;
  const restart=button('重做本题',()=>{
   after.hidden=true;stateBox.replaceChildren(state);frame.removeAttribute('data-ready');open();
   if(!area&&R.get(e).attempts)showFix(e,R.get(e).pass);
  });
  const tool=bar(a(exit,'‹ 目录'),previous&&a(forward(id,previous),'上一题'),media&&button('看配套视频',replay),!area&&restart,mode,
   !area&&a(next?forward(id,next):exit,next?'下一题 ›':'回到本节','cb-btn primary'));
  after.hidden=true;
  if(!area&&R.get(e).attempts)showFix(e,R.get(e).pass);
  wrap.append(row(heading,stateBox),tool,notice,tip,after,watch,frame);
  open();
  const source=office?'../exam.html#/task/'+e.task:exam;
  return [p(area?'选区练习使用原站题目，本页不记分。':(office?'在模拟界面完成操作，点检查判定结果。':e.id.startsWith('v')?'讲义跟练提供步骤提示，可随时收起。':'先独立操作，需要时再打开步骤提示。')+(office?'':'无误完成才记通过，查看答案会标记待再练。')+'未完成的操作退出后需重做。结果不计入模考。','cb-note'),wrap,
   media&&pathHelp(get(media.op).item),
   bar(link(source,office?'在原站打开这组操作':'原模拟器与原有记录'),!office&&!area&&a(url(id,'area'),'练选区'),a('#/exam/workshop/a','检查成品与上机训练'))];
 }
 function detail(e,id){
  const source=root.QikeOriginals?.material(e);
  // Keep a partly completed exercise and the learner's draft in this tab.
  const originalItem=source&&link(root.QikeOriginals.href(source,'class'),source.label);
  const paperDesk=source?.fragment?.startsWith('excel/')&&link('../originals/index.html#train/'+source.fragment+'/learn','分步学与手写');
  const c=D.topics[e.topic],to=c?url(id,c.id):url(id),from=e.mode==='video'?'video':e.mode;
  const head=[a(c?to+'/'+from:url(id,from),'‹ '+(c?c.short:unitText(id))+' · '+group[e.mode],'cb-back'),
   row(title(e.mode==='paper'?'Excel 纸笔原题':e.mode==='steps'?'PowerPoint 操作步骤':e.mode==='video'?e.name:group[e.mode],1),
    bar(c&&a(to,'本节讲义'),originalItem,paperDesk,a(learn(id),'回课堂')))];
  if(e.mode==='video')return [...head,player(e,id)];
  if(e.mode==='steps')return [...head,sequence(e,id)];
  if(e.mode==='paper')return [...head,sample(e,id)];
  return [...head,simulator(e,id)];
 }
 function render(last){
  const [,kind,n,k,m]=location.hash.split('/'),id=Number(n),u=all.get(id);
  const c=Object.hasOwn(D.topics,k)?D.topics[k]:null,e=get(k);
  let content;
  if(!u||returnPoint?.id!==id)returnPoint=null;
  if(!u)content=overview(n==='all'&&['train','video','excel','steps','office','paper','todo'].includes(k)?k:'home',last);
  else if(c&&u.topics.includes(k))content=chapter(c,id,m||'read');
  else if(k==='area')content=[a(url(id,'excel'),'‹ Excel 实操','cb-back'),title('选区怎么选',1),simulator({mode:'excel',id:'area'},id)];
  else if(e&&related(e,id))content=detail(e,id);
  else content=lesson(id,k||'read',k==='point'?Number(m):0);
  return box('cb-page',content);
 }
 root.QikeComputer={entry,banner,forCard,search,render,dispose};
})(globalThis);
