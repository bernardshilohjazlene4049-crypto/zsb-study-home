/* Same reading patterns as computer.js. Prompts, including HTML and C, are text nodes. */
(function(root){
 'use strict';
 const R=root.QikeRecall,desk=root.QikeReviewDesk,shelf=root.studyShelf;
 const {node:h,box,span,symbol}=root.QikeFigures;
 const labs=new Map(root.QikeExperimentModels.experiments.map(d=>[d.id,d]));
 const title=(s,n=2)=>h('h'+n,n===1?{tabindex:'-1'}:'',s);
 const text=(s,cls='')=>h('p',cls,s),note=s=>text(s,'cb-note');
 const link=(href,name,cls='cb-small',attrs={})=>h('a',{class:cls,href,...attrs},name);
 const button=(name,fn,cls='cb-btn',attr={})=>{
  const b=h('button',{type:'button',class:cls,...attr},name);b.addEventListener('click',fn);return b;
 };
 const actions=(...kids)=>box('cb-actions',kids),row=(...kids)=>box('cb-row',kids);
 const arrow=()=>h('span',{class:'cb-arrow','aria-hidden':'true'},'›');
 const label=(name,desc)=>span('cb-rowtext',h('b','',name),h('small','',desc));
 const pad=n=>String(n).padStart(2,'0');
 const questions=new Map(),sets=new Map();
 const nav=(url,active,items)=>h('nav',{class:'cb-nav','aria-label':'复习栏目'},
  items.map(([key,name])=>link(url+(key?'/'+key:''),name,'cb-tab',key===active?{'aria-current':'page'}:{})));
 const kinds={topic:'原讲义',exam:'对比练习',act:'分步演示',review:'补充复习',task:'操作任务'};
 function entry(id,place){
  const l=R.lessons.get(+id);if(!l)return null;
  if(place==='exam')return link(l.url,'考点自查','ex-btn light cb-from-exam');
  if(place==='experiment')return link(l.url,[span('','考点自查'),span('cb-note',l.u.title),arrow()],'cb-after');
  return box('cb-class cb-'+(place==='class'?'scene':place),
   link(l.url,'本课 '+l.points.length+' 个考点','cb-inline'),link(l.guide.home,'学科目录','cb-inline'));
 }
 function forCard(it,close){
  const l=R.lessons.get(+it.unit);if(!l)return null;
  const t=l.points.find(t=>t.refs.includes(it.id));
  const a=link(t?t.href:l.url,t?'回忆一下 · '+t.title:'本课考点自查','cb-inline');
  a.addEventListener('click',ev=>{if(!ev.altKey&&!ev.ctrlKey&&!ev.shiftKey&&!ev.metaKey)close()});
  return box('cb-class cb-cards',a);
 }
 function banner(subject){
  const g=R.guides.get(subject);if(!g)return null;
  return link(g.home,[span('cb-marker','复习'),label(g.name+' · 考点目录',g.lead),arrow()],'cb-banner');
 }
 function allSubjects(){
  return [title('按科目复习',1),note('先选一科，再按章节回忆、核对和重练。'),
   box('rc-subjects',root.COURSE.subjects.map(x=>x.id==='computer_basics'?root.QikeComputer.banner():banner(x.id)))];
 }
 function directory(g){
  const q=h('input',{type:'search',class:'cb-query',maxlength:80,placeholder:'搜考点，如'+g.examples,'aria-label':'搜索'+g.name+'考点'});
  const grid=box('cb-grid',g.groups.map(([name,ids])=>h('section','cb-group',title(name),ids.map(id=>{
   const l=R.lessons.get(id);
   return link(l.url,[label(l.u.title,l.outline),span('cb-n',l.points.length+' 项'),arrow()],'cb-line');
  }))));
  const status=h('p',{role:'status',class:'cb-note'}),list=box('cb-list');
  const clear=button('清空搜索',()=>{q.value='';update();q.focus()},'cb-small');
  const results=box('cb-results',row(status,clear),list);
  function update(){
   const term=q.value.trim();questions.set(g.subject,q.value);
   results.hidden=!term;grid.hidden=!!term;
   const matches=R.find(g,term);
   status.textContent=!term?'':matches.length?'找到 '+matches.length+' 个考点，点开后先自己做。':'没找到这个考点。可换用课名或更短的词。';
   list.replaceChildren(...matches.map(t=>link(t.href,[label(t.title,t.unit+' · '+t.ask),arrow()],'cb-link')));
  }
  q.value=questions.get(g.subject)||'';update();q.addEventListener('input',update);
  q.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing)list.querySelector('a')?.click()});
  return {field:box('cb-find',symbol('search'),q),body:[grid,results]};
 }
 function media(g){
  return [note('按课打开图解和自测。有讲解的章节会列出视频数量，自己的资料可从「二轮补充」接入。'),
   box('rc-media',g.lessons.map(l=>h('section','',link(l.url,l.u.label+' · '+l.u.title+' ›','cb-xt'),root.QikeShelf.entry(l.id))))];
 }
 function todo(g,l,rows,build){
  const where=l?'本课':g.name;
  return box('rd-desk rc-todo',row(title(where+'待复习'),link('#/mistakes','全部错题 ›')),
   rows.length?[note('含手动加入的考点和已有练习中待处理的项目。只移出自查标记，原题的订正和复测安排不变。'),
    h('ul',{class:'rd-list','aria-label':where+'复习任务'},rows.map(t=>desk.taskRow(build,t)))]:
    box('cb-aid',text(where+'当前没有待复习项。核对时点「加入重练」，就能在这里找到它。'),
     actions(link(l?l.url:g.home,'回考点自查'),link(l?'#/exam/unit/'+l.id:g.home+'/practice',l?'做本课测验':'按题型练'))));
 }
 const marked=t=>shelf.recall(t.key)==='retry';
 function mark(t,keep,refresh){
  if(keep===marked(t))return '';
  const saved=shelf.recall(t.key,keep?'retry':'cleared');
  refresh();
  return (keep?'已加入重练':'已移出重练')+(saved?'。':'。浏览器存储不可用，标记仅在本页有效。');
 }
 function lab(l){
  const d=labs.get(l.id);return d&&link('#/labs/'+d.slug,'实验 · '+d.title);
 }
 function aid(l,key){
  if(key==='book')return button('教材第 '+l.u.page+' 页',()=>shelf.book(l.id),'cb-small');
  if(key==='lab')return lab(l);
  if(key==='mix')return link('#/lesson/'+l.id+'/mix','闭卷换题');
  const it=root.LIBRARY.items[key];
  const name=(it.subject===l.guide.subject?'':'跨科 · ')+kinds[it.kind]+' · '+it.title;
  return button(name,()=>shelf.open(key,undefined,l.id),'cb-small',{'data-card':key});
 }
 function road(l){
  const lang=({database:'SQL',c_language:'C'})[l.guide.subject];
  return h('aside','cb-rail',
   h('section','cb-route',box('cb-route-head',
    title('考场怎么写'),text(l.method),
    actions(link('#/lesson/'+l.id+'/scene','回课堂'),aid(l,'book'),lab(l)),
    lang&&actions(button(lang+' 代码练习',()=>shelf.practice(l.u),'cb-small'),
     note(lang==='SQL'?'使用内置示例表练习查询，方言以考题要求为准。':'可在示例上改写并运行。')),
    root.QikeShelf.entry(l.id))),
   root.QikeOriginals?.lesson(l.id));
 }
 function train(t){
  if(!t.drill)return null;
  const C=root.ExamCore,q=C.bank[C.groups[t.drill][0]];
  return link('#/exam/unit/'+t.id+'/from-'+t.no,'加练 · '+q.topic+' ›','cb-small rc-train');
 }
 function checks(l,focus,refresh){
  const list=l.points.map(t=>{
   const tag=span('rc-retry','已加重练');
   const summary=h('summary','',span('cb-index',pad(t.no)),
    span('cb-ask',h('b','',t.title,tag),h('small','rc-copy',t.ask)));
   const status=h('span',{class:'rc-status',role:'status'});
   function paint(){
    const active=marked(t);tag.hidden=!active;
    toggle.setAttribute('aria-pressed',String(active));
    toggle.textContent=active?'移出重练':'加入重练';
   }
   const toggle=button('',()=>{status.textContent=mark(t,!marked(t),refresh);paint()},'cb-btn rc-toggle');
   paint();
   const point=h('details',{class:'cb-point','data-point':t.no},summary,text(t.answer,'rc-copy'),
    actions(toggle,train(t),t.refs.map(key=>aid(l,key)),status));
   if(focus===t){
    point.classList.add('cb-picked');
    requestAnimationFrame(()=>{if(point.isConnected){summary.focus({preventScroll:true});summary.scrollIntoView({block:'center'})}});
   }
   return point;
  });
  return h('section','cb-checks',row(title('先试着回答'),note('在纸上写，再展开核对')),list);
 }
 function notes(l){
  const keys=root.LIBRARY.units[l.id]||[];
  const groups=Object.keys(kinds).map(kind=>{
   const list=keys.filter(k=>root.LIBRARY.items[k].kind===kind);
   return list.length?h('section','rc-links',title(kinds[kind]+' · '+list.length),actions(list.map(k=>aid(l,k)))):null;
  });
  const [method,worked,warning]=l.u.keyExample;
  return box('rc-materials',box('cb-aid',title('原课例题'),text(method,'rc-copy'),
   h('details','cb-more',h('summary','','展开例题与易错点'),text(worked,'rc-copy'),
    h('h3','','容易错在哪'),text(warning,'rc-copy'))),
   h('section','rc-links',title('遮住例题再做'),text(l.u.independent,'rc-copy'),
    actions(link('#/lesson/'+l.id+'/independent','独立作答 ›'),link('#/lesson/'+l.id+'/fixes','按错因回补 ›'))),groups);
 }
 function lessonPage(l,tab,point,rows,refresh,count,build){
  const g=l.guide,i=g.lessons.indexOf(l),prev=g.lessons[i-1],next=g.lessons[i+1];
  const exam=link('#/exam/unit/'+l.id,'本课测验','cb-btn primary');
  return [link(g.home,'‹ '+g.name+' · 考点目录','cb-back'),
   box('cb-top',box('',title(l.u.title,1),text(l.u.label+' · '+l.outline)),actions(aid(l,'mix'),exam)),
   nav(l.url,tab,[['','考点自查'],['notes','讲义与例题'],['todo',count]]),
   tab==='todo'?todo(g,l,rows,build):box('cb-study',tab==='notes'?notes(l):checks(l,point,refresh),road(l)),
   row(prev?link(prev.url,'‹ '+prev.u.title):link(g.home,'‹ 全部考点'),next?link(next.url,next.u.title+' ›'):link(g.home+'/practice','按题型练习 ›'))];
 }
 // A set belongs to this tab only. Repainting the page after a sync must not reshuffle it.
 function practice(g,kind,refresh){
  const menu=g.tags.map((tag,i)=>{
   const pool=g.items.filter(t=>t.kind===i),count=new Set(pool.map(t=>t.id)).size;
   return link(g.home+'/practice/'+i,[label(tag,count+' 课 · '+pool.length+' 项'),arrow()],'cb-link',
    i===kind?{'aria-current':'page'}:{});
  });
  if(kind==null)return [title('选一种题型，闭卷练 5 题'),note('优先抽取不同章节。每次先手写，再对照答案决定要不要重练。自查不计考试成绩。'),box('cb-list rc-kinds',menu)];
  const key=g.subject+'/'+kind,pool=g.items.filter(t=>t.kind===kind);
  const body=h('section',{class:'rc-drill','aria-label':g.tags[kind]+'自测'});
  function reset(){
   const prev=sets.get(key)?.draw||[],fresh=pool.filter(t=>!prev.includes(t));
   const draw=R.sample(fresh.length>=5?fresh:pool);
   if(draw.length>1&&draw[0]===prev[0])draw.push(draw.shift());
   sets.set(key,{draw,index:0,revealed:false,warn:''});
  }
  if(!sets.has(key))reset();
  function paint(focus){
   const state=sets.get(key),{draw,index,revealed}=state,t=draw[index];
   const status=h('span',{class:'rc-status',role:'status'},state.warn);
   const heading=h('h2',{tabindex:-1},g.tags[kind]+(t?' · '+(index+1)+' / '+draw.length:' · 本组已核对'));
   function next(again){
    const message=mark(t,again,refresh);
    if(message.includes('本页'))state.warn=message;
    state.index++;state.revealed=false;paint(true);
   }
   const change=button('再抽一组',()=>{reset();paint(true)},'cb-btn primary');
   if(!t){
    const repeat=draw.filter(marked);
    body.replaceChildren(heading,text('本组 '+draw.length+' 题，有 '+repeat.length+' 题留在重练清单。自查不计考试成绩。'),
     actions(change,link(g.home+'/todo','查看待复习'),link(g.home+'/practice','换题型')),
     actions(repeat.map(t=>link(t.href,t.title+' ›'))),status);
   }else{
    const question=box('rc-problem',span('cb-kicker',t.unit+' · '+t.title),text(t.ask,'rc-copy'));
    const nodes=[heading,question];
    if(!revealed){
     nodes.push(note('先用纸笔独立完成。这组自查不计考试成绩。'),actions(button('核对答案',()=>{state.revealed=true;paint(true)},'cb-btn primary')));
    }else{
     nodes.push(box('cb-aid',h('b','','核对要点'),text(t.answer,'rc-copy')),
      actions(button('需要再练',()=>next(true)),button(marked(t)?'能独立作答，移出重练':'能独立作答，继续',()=>next(false),'cb-btn primary'),link(t.href,'回本课补习'),train(t)));
    }
    body.replaceChildren(...nodes,status);
   }
   if(focus){heading.focus({preventScroll:true});body.scrollIntoView({block:'nearest'})}
  }
  paint(false);
  return [link(g.home+'/practice','‹ 其他题型','cb-xt'),body,
   h('details','cb-more',h('summary','','按章选题 · '+pool.length+' 项'),box('cb-list',pool.map(t=>link(t.href,[label(t.title,t.unit),arrow()],'cb-link'))))];
 }
 function render(last,build){
  const {guide:g,lesson:l,tab,kind,point}=R.route(location.hash);
  if(!g)return box('cb-page rc-page',allSubjects());
  const count=span('rc-count');
  function refresh(){
   const rows=desk.select(desk.collect(root).rows,{area:g.subject}).filter(t=>!l||Number(t.unit)===l.id);
   count.textContent=(l?'本课待复习':'待复习')+(rows.length?' '+rows.length:'');
   return rows;
  }
  const rows=refresh();
  if(l)return box('cb-page rc-page',lessonPage(l,tab,point,rows,refresh,count,build));
  const map=!tab&&directory(g);
  const active=last?.unit.subject===g.subject&&R.lessons.get(last.unit.id);
  const head=box('cb-top',box('',title(g.name,1),text(g.lessons.length+' 课 · '+g.items.length+' 个考点　'+g.lead)),map&&map.field);
  const tabs=nav(g.home,tab,[['','考点目录'],['practice','题型训练'],['media','图解与视频'],['todo',count]]);
  const main=map?map.body:tab==='practice'?practice(g,kind,refresh):tab==='media'?media(g):todo(g,null,rows,build);
  return box('cb-page rc-page',head,tabs,main,box('cb-footer',link('#/review','全部科目','cb-xt'),link('#/courses','课堂目录','cb-xt'),
   active&&link('#/lesson/'+active.id+'/'+(last.step||'scene'),'继续课堂 · '+active.u.title+' ›')));
 }
 root.QikeGuide=Object.freeze({render,entry,forCard,banner});
})(globalThis);
