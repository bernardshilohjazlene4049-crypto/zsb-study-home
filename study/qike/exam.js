/* 七科自习室 / 备考。DOM 节点插入文本，保存的学生输入绝不按 HTML 执行。 */
(() => {
'use strict';
const C=window.ExamCore,{db,units,bank,groups,areas,papers,zoneNames,kindLabels,day,today,dateStr,cnDay,stamp,save,answered,isLab,mark,summary,remaining,historyStats,next,pool,ordered,balanced,daily,diagnostic}=C;
const passages={...window.EXAM_CONTENT.passages,...window.MOCK_CONTENT.passages}, Lab=window.ExamLab;
const find=id=>document.getElementById(id), all=sel=>[...document.querySelectorAll(sel)];
const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
const dual=n=>String(n).padStart(2,'0');
const fmtTime=s=>s===Infinity?'不限时':(s>=3600?Math.floor(s/3600)+':':'')+dual(Math.floor(s/60)%60)+':'+dual(Math.floor(s%60));
const bounds=(n,hi)=>Math.max(0,Math.min(hi,Math.round(Number(n)||0)));
function h(t,attrs,...kids){
 const el=document.createElement(t);
 if(typeof attrs==='string')attrs={class:attrs};
 for(const [key,v] of Object.entries(attrs||{})){
  if(v==null||v===false)continue;
  if(key.startsWith('on'))el.addEventListener(key.slice(2),v);
  else if(key==='value')el.value=v;
  else el.setAttribute(key,v===true?'':v);
 }
 el.append(...kids.flat(Infinity).filter(x=>x!==null&&x!==undefined&&x!==false));
 return el;
}
const box=(cls,...kids)=>h('div',cls,...kids);
const span=(cls,...kids)=>h('span',cls,...kids);
const strong=(...kids)=>h('strong','',...kids);
const note=(...s)=>h('p','ex-note',...s);
const bt=(name,onclick,cls='',attrs={})=>h('button',{type:'button',class:'ex-btn '+cls,onclick,...attrs},name);
const to=(url,text,cls='',attrs={})=>h('a',{href:url.startsWith('#')?url:'#/exam'+(url?'/'+url:''),class:cls,...attrs},text);
const nextLink=(url,text,cls='')=>to(url,[text,ic('go')],'ex-btn '+cls);
const label=(text,control)=>h('label','ex-field',span('',text),control);
const info=(name,description,...kids)=>box('ex-section-title',box('',h('h2','',name),description&&note(description)),...kids);
const detail=(title,...kids)=>h('details','ex-more',h('summary','',title),...kids);
const tag=(s,cls='')=>span('ex-chip '+cls,s);
const chips=(...c)=>box('ex-tags',...c);
const row=(...kids)=>box('ex-row',...kids);
const heading=(title,sub)=>box('ex-heading',h('h1',{tabindex:'-1'},title),sub&&note(sub));
const urls={lead:'https://jyt.ln.gov.cn/jyt/gk/zxtz/2026122510144051194/index.shtml',leadTable:'https://jyt.ln.gov.cn/jyt/gk/zxtz/2026122510144051194/2026122510121097402.pdf',school:'https://zs.neusoft.edu.cn/24142/',common:'https://jyt.ln.gov.cn/jyt/gk/zxtz/2025122418441497914/2025122418432720764.pdf',annual:'https://jyt.ln.gov.cn/jyt/gk/zxtz/2026012916351291714/',profile:'https://jyt.ln.gov.cn/jyt/gk/zxtz/2024103110170844786/2024103110063482259.pdf',guide:'https://bkzsxxw.lntu.edu.cn/news/detail/6b435538c0fa2afc.html'};
const ref=(url,text)=>h('a',{href:url,target:'_blank',rel:'noopener noreferrer'},text,' ↗');
const syms={
 go:'M5 12h14m-6-6 6 6-6 6',back:'M19 12H5m6 6-6-6 6-6',
 clock:'M12 7v5l3 2M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0',
 target:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0m5 0a5 5 0 1 0 10 0 5 5 0 1 0-10 0m5 0h.1',
 flag:'M5 21V4c5-4 8 4 15 0v10c-6 4-9-4-15 0',check:'m4 13 5 5L20 6',
 page:'M5 3h10l4 4v14H5zM14 3v5h5M9 12h6m-6 4h5',
 list:'M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11',
 again:'M3 12a9 9 0 1 1 3 7m-3-7V5m0 7h6',
 star:'m12 3 3 6 6 1-4.5 4.5 1 6.5L12 18l-5.5 3 1-6.5L3 10l6-1z',
 note:'m5 15 11-11 4 4L9 19l-6 2zM14 6l4 4',
 print:'M7 8V3h10v5M7 17H3V8h18v9h-4M7 14h10v7H7zM17 11h1',
 book:'M12 6C9 4 6 4 2 5v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1v14',
 bars:'M4 20v-6h3v6zM10.5 20V9h3v11zM17 20V4h3v16z',
 calendar:'M4 5h16v16H4zM4 10h16m-12-7v4m8-4v4M8 14h2m4 3h2',
 play:'M6 4v16l13-8z',
 arrow:'M5 19 19 5M6 5h13v13'
};
function ic(k){
 const sv=document.createElementNS('http://www.w3.org/2000/svg','svg'),pa=document.createElementNS(sv.namespaceURI,'path');
 sv.setAttribute('class','ex-ic');sv.setAttribute('viewBox','0 0 24 24');sv.setAttribute('aria-hidden','true');
 pa.setAttribute('d',syms[k]);sv.append(pa);return sv;
}
const palette=['#2456ea','#b95934','#13745b','#7847b1','#0d7796','#b94663','#3868a7','#896414'];
const tiny={math:'高数',english:'英语',computer_basics:'计基',c_language:'C',network:'网络',database:'数据库',web_design:'网页',office:'办公'};
const areaTag=z=>span('ex-area',h('i',{style:'--dot:'+palette[zoneNames.indexOf(z)],'aria-hidden':'true'}),areas[z]);
const groupsOf=(r,z)=>r.ids.filter(k=>bank[k].z===z);
const titleOf=k=>bank[k].short?'简答':kindLabels[bank[k].kind];
function nav(url,mode='hash'){
 const path='#/exam'+(url?'/'+url:'');
 if(location.hash===path)return repaint();
 if(mode==='replace'){history.replaceState(null,'',path);moveToTop();}
 else location.hash=path;
}
const here=()=>location.hash.split('/').slice(2);
const nowPage=()=>here()[0]||'';
const isExam=()=>/^#\/exam(?:\/|$)/.test(location.hash);
function moveToTop(){scrollTo(0,0);find('exam-app')?.querySelector('h1')?.focus({preventScroll:true});}
function repaint(top=true){
 if(!isExam())return;
 let app=find('exam-app');if(!app)return;
 app.replaceWith(render());document.title=find('exam-app').querySelector('h1').textContent+' · 七科自习室';
 if(top)moveToTop();
}
function select(name,options,selected){
 const el=h('select',{name,'aria-label':name},options.map(([v,label])=>h('option',{value:String(v)},label)));
 el.value=String(selected);
 return el;
}
function maths(s,cls=''){
 const el=box('ex-rich '+cls);
 for(const [i,line]of String(s).split('\n').entries()){
  if(i)el.append(h('br'));
  for(const part of line.split(/(\\\(.*?\\\))/g)){
    if(part.startsWith('\\(')&&part.endsWith('\\)')&&window.katex){
     const mount=span('');
     try{window.katex.render(part.slice(2,-2),mount,{throwOnError:true,trust:false,strict:'ignore',maxExpand:250});el.append(mount)}catch{el.append(part)}
    } else el.append(part);
  }
 }
 return el;
}
const numWords=s=>(s.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g)||[]).length;
const showAnswer=(q,a)=>{
 if(!answered(q,a))return '（未作答）';
 return q.opts?q.opts.filter(s=>a.includes(s)).map(o=>String.fromCharCode(65+q.opts.indexOf(o))+'　'+o).join('\n'):a;
};
const correctText=q=>q.opts?showAnswer(q,q.ans):q.ans[0];
function table(headers,rows){
 return box('ex-table-wrap',h('table','ex-table',h('thead','',h('tr','',headers.map(t=>h('th',{scope:'col'},t)))),h('tbody','',rows.map(r=>h('tr','',r.map(t=>h('td','',t??'NULL')))))));
}
function confirmBox(title,body,action,yes,alt=null){
 const d=h('dialog',{class:'ex-dialog','aria-labelledby':'ex-confirm-title'});
 const close=()=>d.close();
 d.append(h('h2',{id:'ex-confirm-title'},title),...[body].flat(Infinity).filter(Boolean),row(bt('返回',close,'light'),alt&&bt(alt[0],()=>{close();alt[1]()},'line'),bt(action,()=>{close();yes()},'primary')));
 d.addEventListener('close',()=>d.remove(),{once:true});document.body.append(d);d.showModal();
}
function empty(title,s,url='',action='回到今日复习'){
 return box('ex-empty',ic('book'),h('h2','',title),note(s),nextLink(url,action,'line'));
}
// Original modules are kept in Devin/. Use a read-only view of one history for all classifications.
function evidenceView(){
 const snapshot=historyStats(),index=new Map();
 for(const r of db.history){
   const end=C.practiceEnd(r);
   for(const k of r.ids){
     const h=index.get(k)||[];
     h.push({id:r.id,time:end});index.set(k,h);
   }
 }
 const seenBefore=(k,r)=>{
   const t=r?C.practiceStart(r):Infinity;
   const slot=bank[k]?.slot;
   if(['keysRead','previewRead','paperClicks','declaredRead'].some(name=>slot&&own(db[name]||{},slot)&&db[name][slot]<=t))return true;
   if(own(db.itemReads||{},k)&&db.itemReads[k]<=t)return true;
   return index.get(k)?.some(a=>a.id!==r?.id&&a.time<=t)||false;
 };
 return {...C,historyStats:()=>snapshot,seenBefore};
}
function reservePrompt(ids,title,mode,limit,begin){
 if(!['practice','plan','solo','sprint','retest','exam'].includes(mode))return false;
 const keep=window.QAftercare.reserve(evidenceView(),ids);
 if(!keep.length)return false;
 const rest=mode==='exam'?[]:ids.filter(k=>!keep.includes(k));
 const explain='今天练过的 '+keep.length+' 组各只剩一道新题。现在做掉，隔天只能再做熟题。';
 const hint=rest.length?'先练其余 '+rest.length+' 题，可以留下这 '+keep.length+' 道新题。':'点“返回”保留新题。今天可以先核对原稿，隔天再来换题。';
 confirmBox('给隔天复测留一道新题？',[h('p','ex-confirm-line',explain),note(hint),note('同日练习会正常保存，不计为隔天通过。')],'今天仍要练',()=>begin(ids),rest.length?['先练其余 '+rest.length+' 题',()=>begin(rest)]:null);
 return true;
}
function aftercare(r){
 const view=evidenceView(),ac=window.QAftercare;
 const panel=ac.panel(view,r);
 panel.classList.add('v4-follow');
 const split=ac.mixPanel(view,r);
 return [panel,split];
}
function mixCompare(a,b){
 const view=evidenceView(),ac=window.QAftercare;
 const pairs=a.slots.map((x,i)=>[x,b.slots[i]]).filter(([u,v])=>u.r&&v.r);
 if(!pairs.length)return null;
 const total=side=>{
  const data=['first','group','same'].map(()=>({count:0,max:0,points:0,pending:0,pendingMax:0}));
  for(const pair of pairs){
   const raw=ac.mix(view,pair[side].r).kinds;
   ['first','group','same'].forEach((kind,j)=>{for(const k of Object.keys(data[j]))data[j][k]+=raw[kind][k]});
  }
  return data;
 };
 const l=total(0),r=total(1);
 const show=x=>!x.count?'—':box('v4-score',strong(x.count+' 题'),span('',x.count>x.pending?'已核 '+x.points+' / '+x.max:'未核'),x.pending>0&&span('','待核 '+x.pending+' 题 · '+x.pendingMax+' 分'));
 return box('ex-pane v4-exposure',h('h2','','同一考点，考前练过吗？'),note('只汇总两轮都交过卷的 '+pairs.length+' 场。按每场开考前的本机记录归类，先看有没有见过同一道题，再看同组。'),
   table(['接触情况',a.form.toUpperCase()+' 卷',b.form.toUpperCase()+' 卷'],['首次接触','见过同组题','见过原题'].map((t,i)=>[t,show(l[i]),show(r[i])])),
   note('题卷预览、按卷打开 PDF 的记录也作为接触线索。想看某一场的分布，点上表中的分数。'));
}

// Choose from real records using the same budget and date rules as 复习安排.
function homePlan(s=historyStats()){
 const day0=today(),week=C.studyWeek(s),t=week.rows[0],challenge=C.seventhStatus(),solo=C.recalled(s);
 const left=Math.max(0,t.max-t.used),options=[],answeredToday=new Set();
 const until=week.activeTarget==null?Infinity:week.activeTarget-day0;
 const add=(kind,key,group,area,cost,priority,days,title,why,ids=[],action='开始练习',url='')=>{
  options.push({key,kind,group,area,cost:Math.max(1,Math.ceil(cost)),priority,days:Math.max(0,days),title,why,ids,action,url});
 };
 const r=db.current;
 for(const h of db.history){
  if(day(C.practiceEnd(h))!==day0)continue;
  for(const k of h.ids)answeredToday.add(bank[k].g);
 }
 const grade=s.open[0];
 if(r){
  const st=statusRun(r),resume=r.limit?Math.max(1,Math.ceil(remaining(r)/60)):r.ids.reduce((sum,k)=>sum+(answered(bank[k],r.a[k])?0:C.effort(bank[k])),0);
  add('resume','resume-'+r.id,r.id,'',resume,0,0,r.title,'已答 '+st.count+' / '+r.ids.length+' 题。'+(r.limit?'倒计时仍在继续。':'已保留上次填写的内容。'),[],r.mode==='paperlog'?'继续录入':'继续作答','run');
 }else if(grade){
  const i=grade.ids.findIndex(k=>mark(grade,k).flag==='pending'),q=bank[grade.ids[i]];
  add('grade','grade-'+grade.id+'-'+i,q.g,q.z,3,1,day0-day(C.practiceEnd(grade)),q.topic,'第 '+(i+1)+' 题待核。按原稿给分后，才能准确安排下一题。',[],'核对原稿','report/'+grade.id+'/'+i);
 }else{
  const cost=ids=>ids.reduce((sum,k)=>sum+C.effort(bank[k]),0);
  const untested=diagnostic(s).filter(k=>!db.history.some(h=>h.ids.some(id=>bank[id].z===bank[k].z&&answered(bank[id],h.a[id]))));
  if(!db.history.length&&until>2&&!C.fromLessons().length){
   let ids=[];for(const k of untested){if(cost([...ids,k])<=left)ids.push(k)}
   if(ids.length)add('diagnose','diagnose','diagnose','',cost(ids),2,0,ids.length===8?'八项入门诊断':ids.length+' 项快速诊断','先各做一题，交卷后根据实际失分选练习。',ids,'开始诊断');
  }else{
   if(until>2)for(const v of challenge.due){
    const q=bank[v.c];
    add('seven',v.c,v.g,q.z,C.effort(q),2,day0-v.due,units.get(q.u).title,'前两题已完成，间隔满七天。'+(v.code===3?'用新材料检验能否独立完成。':'这道题有提前接触记录。'),[v.c],'七日复测');
   }
   const debt=[...s.errors,...s.due,...solo.rows.filter(v=>v.type==='due').map(v=>v.g)];
   for(const g of new Set(debt)){
    const st=s.states[g],q=bank[next(g,s)],w=challenge.map[g];
    if(!st||w?.protected||w?.pending.length||answeredToday.has(g)&&st.level!==1)continue;
    if(!C.admit(Math.min(until,3),false,q))continue;
    const fix=st.level===1,reason=fix?(st.cause||'需要订正'):'已到复习日';
    const ids=[q.id],spent=cost(ids),same=answeredToday.has(g);
    if(same&&q.recall)continue;
    const station=C.stationSpecs[g]&&db.history.find(h=>h.id===st.run&&h.mode==='station');
    if(station){
     if(same){
      const prev=bank[st.last],idx=station.ids.indexOf(st.last);
      add('fix','revise-'+station.id+'-'+idx,g,prev.z,3,3,0,prev.topic,'先看本次成品的失分项，另一份素材留到以后。',[],'看成品报告','report/'+station.id+'/'+idx);
     }else add('skill','skill-'+q.id,g,q.z,C.stationTime(q.id),fix?3:4,day0-st.due,q.topic,(fix?'上次有失分或存疑。':'已到复测日。')+'换一组材料，限时做出成品。',[q.id],'上机复测');
     continue;
    }
    add(fix?'fix':'due',q.id,g,q.z,spent,fix?3:4,day0-st.due,q.topic,reason+' · '+(same?'今天先核对方法，再换题练。':(st.misses?'累计失分或存疑 '+st.misses+' 次。':'换个条件，检验是否还记得。')),ids,fix?'去订正':'到期复测');
   }
   if(until>2){
    const lessons=C.fromLessons();
    for(const u of lessons){
     const v=solo.byUnit[u];if(!v||challenge.map[v.g]?.protected||answeredToday.has(v.g)||v.type!=='new')continue;
     const q=bank[v.next];
     add('lesson',q.id,q.g,q.z,C.effort(q),5,0,units.get(u).title,'课堂记录显示这节课还要补练。先试着独立写一遍。',[q.id],'课后检测');
    }
    if(untested.length){
     const ids=[];for(const k of untested)if(cost([...ids,k])<=left&&!options.some(v=>v.group===bank[k].g)&&!answeredToday.has(bank[k].g))ids.push(k);
     if(ids.length)add('diagnose','diagnose-more','diagnose','',cost(ids),6,0,'再测 '+ids.length+' 个方向','补齐还没有练习记录的方向。',ids,'继续诊断');
    }
    const previous=db.history.filter(h=>h.mode==='station');
    if(!previous.some(h=>day(h.end)===day0)){
      const order=['wform','wlayout','wwp','wsheet','wshow'];
      const series=['a','b'].flatMap(v=>order.map(k=>k+v));
      const k=series.find(k=>!previous.some(h=>h.ids.includes(k))&&!answeredToday.has(bank[k].g)&&!options.some(x=>x.group===bank[k].g)&&!s.states[bank[k].g]);
      if(k){const q=bank[k];add('skill','skill-'+k,q.g,q.z,C.stationTime(k),7,0,q.topic,'在电脑上实际制作，交卷后看成品检查结果。',[k],'开始实操')}
    }
   }
   for(const k of t.training){
    const q=bank[k],g=q.g;
    if(answeredToday.has(g)||challenge.map[g]?.protected||options.some(a=>a.group===g)||s.states[g]?.level===1)continue;
    const why=t.why[g]||'日常复习';
    add('new',k,g,q.z,C.effort(q),8,0,q.topic,why+' · '+areas[q.z]+'，按今天的时间安排。',[k],q.recall?'独立作答':'开始练习');
   }
  }
 }
 const chosen=window.DayPlan.pick(options,left);
 return {...chosen,stamp:day0,rev:db.rev,left,t,week,challenge,first:chosen.items[0],candidates:options.length};
}
function doHomeTask(v){
 const now=homePlan(),m=now.items.find(t=>t.key===v.key&&t.kind===v.kind);
 if(!m){refreshHomeCard();return}
 if(m.url)return nav(m.url);
 if(m.kind==='seven')return askSeventh(m.group);
 if(m.kind==='skill')return confirmStation(m.ids);
 start(m.ids,m.title+' · 今日复习',m.kind==='diagnose'?'diagnostic':m.kind==='fix'||m.kind==='due'?'retest':m.kind==='lesson'?'solo':'plan');
}
function dayCard(s=historyStats()){
 const p=homePlan(s),v=p.first,t=p.t;
 const nowLabels={resume:'接着做',grade:'待核分',seven:'七日复测',fix:'先订正',due:'到期题',lesson:'课堂回补',skill:'成品实操',new:'今日练习',diagnose:'初次诊断'};
 const content=box('study-today');
 content.dataset.state=v?.kind||'rest';content.dataset.day=String(today());content.dataset.rev=String(db.rev);
 const more=box('study-list'),sum=h('button',{type:'button',class:'study-list-button','aria-expanded':'false','aria-controls':'home-schedule'},'今日安排',span('study-arr','⌄'));
 more.id='home-schedule';more.hidden=true;sum.onclick=()=>{more.hidden=!more.hidden;sum.setAttribute('aria-expanded',String(!more.hidden))};
 const budget=select('首页每日时间',[10,20,30,45,60,90].map(n=>[n,n+' 分钟']),db.plan.minutes);
 const target=h('input',{type:'date','aria-label':'首页目标日期',min:'2000-01-01',max:'2099-12-31',value:db.plan.target});
 const apply=bt('更新安排',()=>{if(!target.reportValidity())return;db.plan={minutes:+budget.value,target:target.value};save();refreshHomeCard(true)},'line small');
 const rowTask=(m,i)=>box('study-item',span('study-seq',dual(i+1)),box('ex-grow',strong(m.title),note((areas[m.area]?areas[m.area]+' · ':'')+m.cost+' 分钟　'+m.why)),bt(m.action,()=>doHomeTask(m),'line small'));
 const extra=p.deferred;
 const why=!p.left?'已达到今天的预计题量。记得保留休息时间。':extra?'剩余时间放不下这道题。可以调整时间或查看原稿。':t.phase==='目标日轻练'||t.phase==='考前回顾'?'不加新考点，翻看错因和易忘步骤就好。':'现在没有需要安排的题，可以接着学课程。';
 const title=!p.left?'今日练习已达标':extra?'下一个任务约需 '+extra.cost+' 分钟':'今天先练到这里';
 const warning=h('p',{class:'ex-save-alert',role:'status',hidden:!C.alert()},C.alert());
 more.append(box('study-drawer',box('study-bar',label('每天可用',budget),label('目标日期（可选）',target),apply),
   note(dates()+' · 今日在线作答估算 '+p.week.spent+' / '+t.max+' 分钟。'+(p.week.spent>t.max?'已超出今天的建议量。':'')+'先续答、再核分，新练习不超出剩余时间。'),
   p.items.length>1&&note('接下来还可以做 '+(p.items.length-1)+' 项。完成一项后会自动重排。'),p.items.slice(1).map((m,i)=>rowTask(m,i+1)),p.week.expired&&note('目标日期已过，已恢复常规练习。可在上方改成下次考试日期。'),extra&&note('暂缓「'+extra.title+'」 · 约 '+extra.cost+' 分钟。'+(p.left<extra.cost?'可增加每日时间。':'先完成前面的任务。')),
   row(to('week','七天安排','ex-under'),to('seven','七日复测','ex-under'),to('station/a','限时上机','ex-under'),to('history','成绩记录','ex-under'))));
 const primary=v?bt([v.action,ic('go')],()=>doHomeTask(v),'primary study-primary',{'data-task':v.key}):nextLink('book/notes','看错因笔记','line study-primary');
 content.append(box('study-lead',box('study-date',span('','今天'),strong(cnDay(today()).replace(/ /g,''))),
   box('study-description',box('study-headline',span('study-pill',v?nowLabels[v.kind]:'休息一下'),strong(v?v.title:title)),
    note(v?(v.kind==='resume'&&db.current?.limit?'剩余约 ':'约 ')+v.cost+' 分钟 · '+v.why:why)),
   box('study-tools',primary,sum)),more,warning);
 return content;
}
function refreshHomeCard(expand=false){
 const node=document.querySelector('.study-today');if(!node)return;
 const next=dayCard();
 if(expand||!node.querySelector('.study-list').hidden){next.querySelector('.study-list').hidden=false;next.querySelector('.study-list-button').setAttribute('aria-expanded','true')}
 node.replaceWith(next);
 if(expand&&document.activeElement===document.body)next.querySelector('.study-list-button')?.focus({preventScroll:true});
}


const activeReads=new Map(),checkingWeb=new Set();
function confirmStation(ids){
 if(db.current)return nav('run');
 const total=ids.reduce((n,k)=>n+C.stationTime(k),0);
 const repeat=ids.filter(k=>C.seenBefore(k)).length;
 confirmBox('开始限时上机？',[
  h('p','ex-confirm-line',ids.length+' 项 · '+total+' 分钟 · '+(20*ids.length)+' 分'),
  note('先打开需要的软件，准备好空白文件夹。离开页面或关闭浏览器仍然计时。到时自动收卷，不会保留尚未读完的文件。'),
  repeat?note('其中 '+repeat+' 项已有接触记录。成绩用于练习，不代表首次制作。'):null,
  ids.some(C.stationOffice)?note('仅选择本题的练习文件。交卷前可以更换，完成读取才算已交。只保存检测项，不保存文件内容和文件名。'):note('可以粘贴代码或导入 HTML 文件。原稿随学习记录保存，不要写入私人内容。')
 ],'开始计时',()=>{if(C.startStation(ids))nav('run')});
}
function stationPage(path,s){
 const side=path==='b'?'b':'a',letters=side.toUpperCase(),ids=C.stationIds(side);
 const logs=db.history.filter(r=>r.mode==='station'&&r.ids[0].endsWith(side));
 const full=logs.find(r=>r.ids.length===5);
 return [box('mk-header',heading('限时上机','网页与办公成品 · 单独记分'),h('nav',{class:'mk-tabs','aria-label':'选择限时上机套题'},['a','b'].map(k=>to('station/'+k,'上机 '+k.toUpperCase(),k===side?'active':'')))),
   db.current&&resumePanel(s),
   box('stn-hero',box('ex-grow',span('p0-label','成品练习　/　'+letters+' 卷'),h('h2','','五项作品，60 分钟'),
    note('每项 20 分，整组 100 分。网页检查实际布局与表单，办公题选交可编辑副本。交卷后再逐项查看检测结果。'),
    chips(tag('可检测 80 分','blue'),tag('人工确认 20 分'),tag('独立于五场模拟'))),
    bt([ic('clock'),'整组开考'],()=>confirmStation(ids),'primary',{'data-station-start':side})),
   box('ex-pane stn-ready',strong('开考前'),note('在电脑上准备网页编辑器和 WPS 或兼容的文字、表格、演示工具。只用练习素材。交卷前确认每份文件都显示“已收件”。'),
     detail('怎样核分？',note('两道网页题各 5 项，每项 4 分。文字检查 6 项、演示检查 4 项，各占 12 分，另各有 8 分由本人核实。表格检查 8 项计 16 分，另有 4 分由本人核实。'),
       note('网页采用本地受限环境，只支持静态 HTML 和基础 CSS。办公题只读可辨认的文件结构，核对表格中的保存结果。不会运行宏和用户公式。无法识别的等价写法可能失分，请核对后再试。'),
       note('成绩反映本站检查项。使用旧版练习的同组素材，预习或自检过要按熟题看待。真实软件的播放、分页和联动效果需本人实测。')),
     full&&row(strong('最近整卷 · '+C.summary(full).earned+' 分'+(C.summary(full).pending?'，有待核项':'')),to('report/'+full.id,'看成品报告','ex-under'))),
   info('也可以单项练','每一项单独计时。',to('workshop/'+side,'去不限时练习 ›','ex-under')),
   box('ex-pane stn-table',projects.map(([g,title,ext],i)=>{
    const k=g+side,prev=logs.find(h=>h.ids.includes(k));
    return box('p0-week-line',span('study-seq',dual(i+1)),box('ex-grow',strong(title),note(ext+'　'+C.stationTime(k)+' 分钟　'+(prev?mark(prev,k).label:'未参加限时检查'))),
     row(prev&&to('report/'+prev.id+'/'+prev.ids.indexOf(k),'回看','ex-under'),bt('开始单项',()=>confirmStation([k]),'line small',{'aria-label':'限时练习 · '+title,'data-station':k})));
   })),logs.length?detail('本组上机记录（'+logs.length+'）',logs.map(r=>row(to('report/'+r.id,r.title+' · '+stamp(r.end),'ex-under'),tag(C.summary(r).pending?'待核项':C.summary(r).earned+' / '+20*r.ids.length)))):null];
}
function stationPrompt(q){
 // In timed mode a file supersedes the legacy written description of the operation.
 const copy={
   wwp:q.stem.split('写下')[0],
   wsheet:q.stem.split('写出')[0],
   wshow:q.stem.split('，写出')[0]+'。'
 };
 return prompt(copy[q.g]?{...q,stem:copy[q.g]}:q);
}
function stationAdvice(q){
 if(q.g==='wsheet')return note('上机要求　提交工作簿即可。把明细放在首张工作表 A1:E7，把'+(q.side?'东厅和西厅':'青组和白组')+'的合计按顺序写进 G1、G2。在 E 列用数字筛选并保留条件，重算后另存。');
 if(q.g==='wlayout')return note('只写静态 HTML 和内嵌样式。交卷后实测 375、'+(q.side?'600、601':'640、641')+'、960 像素。');
 if(q.g==='wform')return note('只在本机核对参数，不真实提交。文本框与控件都需能操作。');
 return note(q.g==='wshow'?'提交三页可编辑演示文稿。放映与 PDF 另在软件里检查，交卷后核对。':'只交可编辑文档。先更新整个自动目录，再保存并重开检查。');
}
function stationPicker(q,r,field){
 const k=q.id,office=C.stationOffice(k),ext=office?window.OfficeCheck.extension(q):'html',fileKey=r.id+'#'+k;
 const input=h('input',{type:'file',class:'ex-sr',accept:office?'.'+ext:'.html,.htm','aria-label':'提交 '+ext.toUpperCase()+' 成品',tabindex:'-1'});
 const status=h('p',{class:'stn-receipt',role:'status','aria-live':'polite'});
 const choose=bt('选择 .'+ext+' 副本',()=>input.click(),'line small');
 const forget=bt('撤回这份副本',()=>{
   if(db.current!==r||expired()||activeReads.has(fileKey))return;
   delete r.product[k];delete r.a[k];save();updateCard(r);show();
 },'subtle small');
 const show=(reason='')=>{
   const taken=!!r.product[k],busy=activeReads.has(fileKey);
   choose.disabled=busy;forget.hidden=!office||!taken||busy;
   status.dataset.ready=String(taken);
   status.textContent=reason+(busy?'正在读取，请在确认收件后再交卷。':taken?'已收件 · 只保存检查项。可在交卷前替换。':office?'尚未收件。选择可编辑副本并等待读取完成。':'导入会替换当前代码，也可以直接在下方编写。');
   if(office)choose.textContent=(taken?'更换':'选择')+' .'+ext+' 副本';
 };
 const pick=async file=>{
  if(!file||db.current!==r||expired()||activeReads.has(fileKey))return;
  const before=!office&&field?.value;
  let reason='';
  try{
    const read=async()=>{
     if(office){
      const report=await window.OfficeCheck.inspect({...q,station:true},file);
      const bits=report.items.map(x=>x.ok===true);
      if(bits.length!==C.stationSpecs[q.g].checks.length)throw Error('此格式无法完成检查。');
      if(db.current!==r||expired())return;
      r.product[k]=bits;r.a[k]=C.stationFileAnswer;save();updateCard(r);
     }else{
      if(!/\.html?$/i.test(file.name)||file.size>65536)throw Error('选择小于 64 KB 的 UTF-8 网页文件。');
      const code=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
      if(!code.trim()||code.length>8000||code.includes('\0'))throw Error('请提供 1 到 8000 字符的 UTF-8 网页代码。');
      if(db.current!==r||expired())return;
      if(!field.isConnected||field.value!==before)throw Error('页面或代码已变动，请重新选择。');
      field.value=code;field.dispatchEvent(new Event('input',{bubbles:true}));reason='代码已载入。';
     }
    };
    const task=read();activeReads.set(fileKey,task);show();await task;
   }catch(e){reason=(e instanceof TypeError?'文件编码或格式不兼容。':e.message||'读取失败。')+(r.product[k]?'仍保留上一次的副本。':'')+' '}
   finally{activeReads.delete(fileKey);input.value='';show(reason);window.dispatchEvent(new CustomEvent('stnread',{detail:fileKey}))}
 };
 input.onchange=()=>{const f=input.files?.[0];if(!f)return;
   if(!office&&field.value.trim()){confirmBox('替换当前代码？',note('确认后将用所选 HTML 文件内容替换本题原稿。'),'载入新代码',()=>pick(f));input.value='';return}
   pick(f)
 };
 show();
 const pending=activeReads.get(fileKey);
 if(pending)pending.then(()=>show(),()=>show('读取未成功。'));
 return box('stn-upload',stationAdvice(q),row(input,choose,forget),status,office&&note('上限 16 MB。只读取本地练习副本，不保存文件、文件名或路径。无法读取时请另存为标准格式后重试。'));
}
async function gradeProducts(){
 let changed=false;
 for(const r of db.history){
   if(r.mode!=='station')continue;
   for(const k of r.ids){
    if(C.stationOffice(k)||!answered(bank[k],r.a[k])||r.product[k]||C.archived(r,k))continue;
    const key=r.id+'#'+k;
    if(checkingWeb.has(key))continue;
    checkingWeb.add(key);
    try{
     const report=await window.WebCheck.inspect(bank[k],r.a[k]);
     if(!report||report.incomplete||!Array.isArray(report.items)||report.items.length!==5||!report.items.every(x=>typeof x.ok==='boolean'))throw Error('检查项不完整');
     if(!r.product[k]&&!C.archived(r,k)){r.product[k]=report.items.map(x=>x.ok);C.sealMarks(r,k);save();changed=true}
    }catch(e){changed=true}
    finally{checkingWeb.delete(key)}
   }
 }
 if(changed){
  if(isExam()&&['','history','report','station','week'].includes(nowPage())){
   const live=db.history.find(x=>x.id===here()[1]);
   if(nowPage()!=='report'||live?.mode==='station'&&(!here()[2]||!C.stationOffice(live.ids[+here()[2]]||live.ids[0])))repaint(false);
  }else refreshHomeCard();
 }
}
function stationScore(r,s){
 const a=C.earnedStats(r),i=r.ids.findIndex(k=>mark(r,k).flag==='pending'),other=r.ids[0].slice(-1);
 return [box('stn-hero',box('ex-grow',span('p0-label',r.expired?'计时结束 · 自动交卷':'已交卷 · 独立实操成绩'),h('h2','',a.earned+' / '+a.gradedMax+' 分'+(a.waitMax?'　另有 '+a.waitMax+' 分待核':'')),
  note('成品检测 '+a.auto+' / '+a.autoDone+' 分 · 本人核对 '+a.manual+' / '+a.manualDone+' 分 · 满分 '+a.max+' 分。'),note('限时 '+r.limit+' 分钟，实际 '+Math.ceil((r.end-r.start)/60000)+' 分钟。'+(r.ids.some(k=>C.seenBefore(k,r))?'含练过的题目。':'按本站记录首次入卷。'))),
  i>=0?nextLink('report/'+r.id+'/'+i,'继续核对','primary'):nextLink('station/'+other,'返回上机','line')),
  info('逐项复查','点开查看命中项和改进办法。补练另存，不覆盖这份记录。'),
  box('ex-pane',r.ids.map((k,n)=>to('report/'+r.id+'/'+n,[span('study-seq',dual(n+1)),box('ex-grow',strong(bank[k].topic),note(mark(r,k).label)),ic('go')],'p0-week-line stn-recap'))),
  note('自动检查依据填写的静态网页和交卷前读到的办公文件。等价做法可能需要人工复核。实际放映、打印预览和联动结果须在软件中确认。'),
  row(to('workshop/'+other,'回到不限时实操','ex-under'),to('history','成绩记录','ex-under'),to('#/home','今日安排','ex-under'))];
}
function webAdvice(q,r,bits){
 const into=box('stn-recheck');
 const status=h('p',{role:'status',class:'ex-note'},'可按交卷时的原稿查看每个检查点的具体结果，不会更改成绩。');
 const action=bt('查看网页实测详情',async()=>{
   action.disabled=true;status.textContent='正在用保存的原稿复测…';into.replaceChildren();
   try{
    const check=await window.WebCheck.inspect(q,r.a[q.id]);
    if(!check||check.incomplete||check.items?.length!==bits.length)throw Error();
    if(!into.isConnected)return;
    const changed=check.items.some((a,i)=>a.ok!==bits[i]);
    status.textContent=changed?'本次浏览器结果与交卷时不同。原成绩已保留。':'当前结果与交卷记录一致。';
    check.items.forEach((a,i)=>into.append(box('stn-proof',span('stn-badge '+(a.ok?'good':'fix'),a.ok?'通过':'复查'),box('ex-grow',strong(a.label),note(a.detail)))));
   }catch{status.textContent='本次检查没有完成。请重新打开页面再试，原成绩与代码已保留。'}
   finally{action.disabled=false}
 },'line small');
 return box('stn-upload',action,status,into);
}
function stationBreakdown(q,r){
 const k=q.id,spec=C.stationSpecs[q.g],bits=r.product[k],m=mark(r,k);
 if(!bits)return m.flag==='blank'?note('本题没有提交可核对的成品，按 0 分记录。'):box('stn-upload',strong('网页检测待完成'),note('本项暂不计入已核分。若没有自动更新，可重新检查保存的代码。'),bt('重新检测',gradeProducts,'line small'));
 const given=r.self[k]||[],checked=spec.self.map((x,i)=>h('input',{type:'checkbox',name:'hand-'+i,checked:given.includes(i)}));
 const saveGrade=()=>{r.self[k]=checked.flatMap((n,i)=>n.checked?[i]:[]);C.sealMarks(r,k);save();repaint(false)};
 const more=r.ids.findIndex(id=>mark(r,id).flag==='pending'&&id!==k);
 return box('stn-review',h('h3','','成品检测　'+m.autoPoints+' / '+m.autoMax+' 分'),
   bits.map((ok,i)=>box('stn-proof',span('stn-badge '+(ok?'good':'fix'),ok?'✓ '+spec.pts+' 分':'0 分'),box('ex-grow',strong(spec.checks[i]),!ok&&note(spec.hint[i])))),
   !C.stationOffice(k)&&webAdvice(q,r,bits),
   checked.length>0&&box('stn-manual',strong('在软件中核对　每项 2 分'),note('请打开当时交的成品逐项验证。没完成的不要勾。'),
     checked.map((x,i)=>h('label','ex-check',x,spec.self[i])),row(bt(own(r.self,k)?'更新人工核对':'保存人工核对',saveGrade,'primary small'),more>=0&&to('report/'+r.id+'/'+more,'下一项待核','ex-under'))),
   to('report/'+r.id,'回到成品报告','ex-under'));
}
function stationQuestion(q,r,seq,main){
 const k=q.id,v=mark(r,k);
 return [seq,main,box('ex-review-grid',box('ex-pane',row(areaTag(q.z),tag(v.label)),h('h2','',q.topic),
   stationBreakdown(q,r),detail('原题与要求',stationPrompt(q),stationAdvice(q)),!C.stationOffice(k)&&detail('本次提交的代码',h('pre','ex-code-text',showAnswer(q,r.a[k]))),
   detail('参考做法',keyLine(q))),box('ex-feedback-col',box('ex-pane',strong('下一步'),note(v.points===20?'可以换一组材料，检验能否独立完成。':'先补没有通过的检查项。交卷后重新制作，须另开一份练习。'),to('station/'+k.slice(-1),'返回限时上机','ex-btn line full'),to('workshop/'+k.slice(-1),'不限时自检','ex-under'),to('#/lesson/'+q.u+'/first','回到课堂','ex-under')),box('ex-pane',storeNote(q,r)))),seq];
}


function askSeventh(g){
 if(db.current)return nav('run');
 const v=C.seventhStatus().map[g];if(!v)return;
 if(v.pending.length){const {r,k}=v.pending[0];return nav('report/'+r.id+'/'+r.ids.indexOf(k))}
 if(!v.ready&&v.code!==5)return nav('seven');
 const run=()=>{const r=C.startSeventh(g);if(r)nav('run');else nav('seven')};
 const q=bank[v.c],seen=v.code!==3;
 confirmBox(seen?'重练这道题？':'准备好独立做新题了吗？',[
   h('p','ex-confirm-line',units.get(q.u).title+' · 约 '+q.minutes+' 分钟'),
   note(seen?'这道题已有接触记录。这次重练保存分数，不会改写首次结果。':'请合上资料。进入后可以暂离并续答，空白交卷也会记为已见。'),
   q.practical?note('先准备好能实际操作的电脑，再开始。'):null
 ],seen?'开始重练':'开始七日复测',run);
}
function weekLabel(v){
 if(v.pending.length)return '先核对原稿';
 if(v.code===0)return '还需完成 '+(2-v.count)+' 道基础题';
 if(v.code===2)return dateStr(v.due)+' 开放';
 if(v.code===3)return '可以做新题';
 if(v.code===4)return '已预览 · 可练';
 if(v.success)return '七日新题通过';
 if(v.original?.prevSight)return '首次已有接触';
 if(v.original?.pass&&!v.original?.spaced)return '未满足间隔';
 return v.last?.pass?'重练通过':'需要订正';
}
function weekInfo(v){
 if(v.pending.length)return '有未核定的原稿，先核分再练习。';
 if(v.code===0)return '先独立完成 A、B 两题。漏答、只写操作思路不计入完成数。';
 if(v.code===2)return '距开放还有 '+(v.due-today())+' 天。此时重做 A、B 会重新计时。';
 if(v.code===3)return '站内还没有这道题的接触记录。建议闭卷完成。';
 if(v.code===4)return '有提前接触记录，成绩按熟题练习保留。';
 const f=v.original,l=v.last;
 return '首次 '+f.m.points+' / '+f.m.max+(f.r.flags[v.c]?' · 存疑':'')+(f.prevSight?' · 已见过':!f.spaced?' · 间隔不足':' · 七日新题')+
   (v.attempts.length>1?'　最近重练 '+l.m.points+' / '+l.m.max+(l.r.flags[v.c]?' · 存疑':''):'');
}
function sevenSummary(view,z=''){
 const earliest=view.rows.filter(v=>v.code===2).sort((a,b)=>a.due-b.due)[0];
 return box('p0-highlight',box('ex-grow',span('p0-label','每课第 3 题'),h('h2','','七日复测',span('p0-number','　'+view.due.length+' 课可练')),
   note('首次用新材料独立通过 '+view.passed+' / 68 课。'+(earliest?'下一批于 '+dateStr(earliest.due)+' 开放。':'每课前两题作答并核分后，第三题单独留七天。'))),
   nextLink('seven/all'+(z?'/'+z:''),'查看七日复测','line small'));
}
function weekEntry(v,t){
 if(!v)return null;
 return box('p0-mini',box('ex-grow',strong('第 3 题 · '+weekLabel(v)),note(weekInfo(v))),v.ready&&bt(v.code===3?'做七日新题':'做已见题',()=>askSeventh(v.g),'primary small',{'data-week':v.u}),
   v.last&&to('report/'+v.last.r.id+'/'+v.last.r.ids.indexOf(v.c),'看第三题原稿','ex-under'),
   !v.ready&&!v.last&&to('seven/all/'+bank[t.ids[0]].z,'查看安排','ex-under'));
}
function sevenPage(kind,z,s){
 const view=C.seventhStatus(),base=C.recalled(s),region=zoneNames.includes(z)?z:'';
 const cats=[['all','全部'],['ready','可做'],['pending','待核'],['wait','等待中'],['base','先练前两题'],['done','已交卷']];
 if(!cats.some(x=>x[0]===kind))kind='all';
 const match=v=>v.pending.length?'pending':v.ready?'ready':v.code===2?'wait':v.code===0?'base':'done';
 const set=view.rows.filter(v=>!region||v.z===region);
 const active=set.filter(v=>kind==='all'||match(v)===kind).sort((x,y)=>['pending','ready','wait','base','done'].indexOf(match(x))-['pending','ready','wait','base','done'].indexOf(match(y))||x.due-y.due||x.u-y.u);
 const drop=select('七日复测方向',[['','全部方向'],...Object.entries(areas)],region);
 drop.onchange=()=>nav('seven/'+kind+'/'+drop.value);
 return [heading('七日复测','隔一周，合上资料，换一份材料独立完成。'),db.current&&resumePanel(s),
  box('p0-highlight',box('ex-grow',span('p0-label','首次独立通过'),h('h2','',view.passed+' / 68 课'),note('七日复测单独统计。第三题不会被日常组卷提前用掉。')),
    nextLink('solo'+(region?'/all/'+region:''),'前两题进度','line small')),
  detail('哪一天能做？怎么算通过？',note('完成并核定同一课的 A、B 两道题后，从最近一次有效作答日算起，过 7 个北京时间日期开放 C 题。例如 3 月 1 日做完 A、3 月 3 日做完 B，3 月 10 日可做。主动重做 A、B 会推迟日期。'),
    note('不要求前两题都满分，但不能空白，实操还需做出成品。核分前暂不开放。等待期间建议练其他组，自动安排会留出间隔。'),
    note('C 题第一次开练前满足七天间隔，站内没有预览或交卷记录，按原稿核满分且未标存疑，才记为七日新题通过。请据实勾选独立完成。重练另列，不能覆盖首次表现。线下看过的内容需要自己判断。')),
  box('ex-toolbar',drop,note('当前 '+active.length+' 课'),to('week','七天安排','ex-under')),
  box('ex-filters st-filter',cats.map(([k,label])=>to('seven/'+k+(region?'/'+region:''),label+' '+(k==='all'?set.length:set.filter(x=>match(x)===k).length),k===kind?'selected':''))),
  active.length?box('ex-pane p0-week-list',active.map(v=>{
    const t=base.byGroup[v.g],q=bank[v.c],pending=v.pending[0];
    return box('p0-week-line',box('ex-grow',chips(areaTag(v.z),tag(weekLabel(v),v.ready?'blue':v.success?'ok':''),q.practical&&tag('需实操'),span('ex-note',q.minutes+' 分钟')),
       h('h3','',to('unit/'+v.u,units.get(v.u).title)),note(weekInfo(v))),
      row(pending?to('report/'+pending.r.id+'/'+pending.r.ids.indexOf(pending.k),'去核分','ex-btn line small'):
       v.ready?bt(v.code===3?'做七日新题':'练已见题',()=>askSeventh(v.g),'primary small',{'data-week':v.u}):
       v.last?[to('report/'+v.original.r.id+'/'+v.original.r.ids.indexOf(v.c),'首次原稿','ex-under'),bt('再练一次',()=>askSeventh(v.g),'line small')]:
       v.code===2?to('unit/'+v.u,'回到本课','ex-under'):
       bt(v.count===0?'做第一题':'做剩余题',()=>startSolo(t),'line small',{'data-base':v.u})));
  })):empty('这个分类暂时没有任务','可以换一个方向，或者查看前两题进度。','solo','查看独立复测')];
}
function thirdNotice(q,r){
 const v=C.seventhStatus().map[q.g];if(!v)return null;
 const e=v.attempts.find(a=>a.r.id===r.id);
 return box('p0-mini',box('ex-grow',strong(q.seventh?(e===v.original?'七日复测 · 首次':'七日复测 · 重练'):'第 3 题 · '+weekLabel(v)),note(weekInfo(v))),
 to('seven/all/'+q.z,'七日进度','ex-under'));
}


function start(ids,title,mode='practice',limit=0){
 if(db.current)return confirmBox('还有一份练习没有交卷',note('先完成「'+db.current.title+'」。打开其他练习不会覆盖已写的内容。'),'继续上一份',()=>nav('run'));
 if(!ids.length)return;
 const begin=chosen=>{if(!db.current&&chosen.length&&C.create(chosen,title,mode,limit))nav('run')};
 const waiting=C.seventhStatus().map;
 const delayed=ids.filter(k=>bank[k].recall&&!bank[k].seventh&&waiting[bank[k].g]?.protected);
 if(delayed.length){
   const left=ids.filter(k=>!delayed.includes(k));
   return confirmBox('留出七天再做新题？',[note('这份练习包含 '+delayed.length+' 道已经做完前两题的独立题。重做会从最近一次完成日重新计算七天。'),note('可以先返回，在七日复测里查看开放日期。')],'仍要重做',()=>begin(ids),left.length?['先做其余题',()=>start(left,title,mode,limit)]:null);
 }
 if(reservePrompt(ids,title,mode,limit,begin))return;
 begin(ids);
}
function resumePanel(s){
 if(db.current){
  const r=db.current;
  return box('ex-resume',ic('clock'),box('ex-grow',strong('继续 · '+r.title),note((r.mode==='paperlog'?'已录 ':'已答 ')+r.ids.filter(k=>answered(bank[k],r.a[k])).length+' / '+r.ids.length+'　',r.limit?['倒计时继续　',h('b',{'data-ex-timer':'',class:'ex-digits'},fmtTime(remaining(r)))]: '不限时，可稍后继续')),nextLink('run','继续作答','primary'));
 }
 if(s.open.length){
  const r=s.open[0],n=r.ids.findIndex(k=>mark(r,k).flag==='pending');
  return box('ex-resume',ic('note'),box('ex-grow',strong('还有 '+s.open.length+' 份练习待核对'),note('按原稿逐项给分，未核对的题不计入已通过。')),nextLink('report/'+r.id+'/'+n,'继续核对','line'));
 }
 return null;
}
const P1=window.QStudyStats;
const p1Round=['a','b','c','d'];
const labSide=letter=>letter==='b'||letter==='d'?'b':'a';
const defaultCompare=c=>({a:'a/b',b:'a/b',c:'b/c',d:'c/d'}[c]||'a/b');
const eye=(url,text,icon)=>to(url,[ic(icon),span('',text),ic('go')],'ev-go');
function progressLinks(){
 return box('ev-links',eye('mastery','知识点掌握度','target'),eye('trends','考试成绩分析','bars'));
}
function studyMode(q,r){
 if(r.mode==='paperlog'||r.mode==='station'||r.form||q.recall||q.slot&&q.side!==2)return null;
 const k=q.id,u=units.get(q.u),canHint=!r.limit&&!q.written&&['practice','plan','retest'].includes(r.mode);
 if(!canHint&&q.opts)return null;
 const el=box('ev-help');
 const update=v=>{
  if(db.current!==r||expired())return;
  r.assist??={};
  if(v)r.assist[k]=v;else delete r.assist[k];
  save();paint();
 };
 function paint(){
  const a=r.assist?.[k];
  if(a==='hint'){
   el.replaceChildren(strong('起步提示'),h('p','',u.first||u.tip||u.need),note('本题按提示练习记录，正常计分。'));return;
  }
  const options=[['','未注明'],['own','我独立完成'],['outside','我查过资料或请人提示']];
  const input=select('这道题怎样完成的',options,a||'');
  input.onchange=()=>{update(input.value);el.querySelector('select')?.focus({preventScroll:true})};
  const help=canHint&&bt('看起步提示',()=>{update('hint');el.querySelector('strong')?.focus()},'plain small',{'data-help':k});
  el.replaceChildren(row(!q.opts&&label('作答方式（可选）',input),help),note(q.opts?'使用提示后会记为提示练习。选择题不作为独立写出步骤的证据。':'仅影响掌握度记录，不改变本题分数。'));
 }
 paint();return el;
}
function badgeCode(code){return span('ev-stage ev-'+code,P1.codes[code]||P1.codes.none)}
const evMetric=(name,num,sub)=>box('ev-stat',span('',name),strong(String(num)),sub&&span('ev-sub',sub));
const evMeter=(n,total,title)=>h('progress',{class:'ev-meter',value:Math.min(n,total),max:total||1,'aria-label':title+' '+n+' / '+total});
function itemEffect(e){
 if(e.pending)return '待核分';
 if(e.flag)return '标记存疑';
 if(!e.answered&&!e.source)return '漏答';
 if(!e.pass&&e.kind!=='read')return '未通过';
 if(e.kind==='read')return '看懂了';
 if(e.kind==='hint')return '提示后通过';
 if(e.kind==='recall')return '独立新题通过';
 return e.seen&&!e.source?'熟题通过':'普通通过';
}
function eventLink(e){
 if(e.source)return box('ev-event',span('',dateStr(e.day)),span('ev-grow',e.title),strong(itemEffect(e)));
 return to('report/'+e.run+'/'+e.index,[span('',dateStr(e.day)),span('ev-grow',bank[e.key].topic),span('ev-result',e.pending?'待核':e.earned+' / '+e.max),strong(itemEffect(e)),ic('go')],'ev-event');
}
function masteryPage(id,filter,s){
 const data=P1.mastery(C),u=data.byUnit.get(Number(id));
 if(u)return unitEvidence(u,data,s);
 const count=test=>data.list.filter(test).length;
 const groups=[...data.byGroup.values()];
 const starts=groups.filter(t=>t.events.some(x=>x.answered&&!x.pending)).length;
 const chapters=count(v=>v.count>0),waiting=data.events.filter(e=>e.pending);
 const modes=[['all','全部课程'],['needs','有待练考点'],['pending','有待核题'],['hint','提示后答对'],['read','只看懂，未核题'],['first','有独立通过记录'],['moved','隔天换题通过'],['none','还没练过']];
 const area=select('训练方向',[['','全部方向'],...zoneNames.map(z=>[z,areas[z]])],zoneNames.includes(id)?id:'');
 const state=select('掌握情况',modes,modes.some(m=>m[0]===filter)?filter:'all');
 const q=h('input',{type:'search',placeholder:'课程或考点，如 极限','aria-label':'查找课程或考点',maxlength:56});
 const num=h('p',{class:'ev-sum','aria-live':'polite'}),list=box('ev-units');
 const predicates={all:()=>true,needs:v=>v.needs||v.classResult.code==='retry',pending:v=>v.pending,hint:v=>v.helped,read:v=>v.stage==='read'&&!v.count,first:v=>v.qualified,moved:v=>v.transfer,none:v=>!v.all.length};
 function paint(){
  const phrase=q.value.trim().toLowerCase(),z=area.value;
  const matched=data.list.filter(v=>(!z||z===v.area)&&predicates[state.value](v)&&(!phrase||[v.u.title,v.u.label,...v.groups.map(g=>g.topic)].join(' ').toLowerCase().includes(phrase)));
  num.textContent='显示 '+matched.length+' / '+data.list.length+' 课';
  list.replaceChildren(...matched.map(v=>{
   const n=v.u.id,score=v.count+' / '+v.groups.length+' 组做过并核分';
   const level=v.stage;
   const foremost=v.pending?v.pending+' 题待核':v.needs?v.needs+' 组要再练':v.helped&&!v.independent?'可以试试不看提示':v.transfer?'保持间隔，检查其他题型':v.qualified?'下次换一道新题':level==='read'?'下一步写出解题过程':'从课堂或练习开始';
   const text=phrase?v.groups.find(g=>g.topic.toLowerCase().includes(phrase))?.topic:null;
   return to('mastery/'+n,[box('ev-title',span('ev-area',areas[v.area]+'　·　'+v.u.label),badgeCode(level)),h('h2','',v.u.title),text&&text!==v.u.title?note(text):null,
     box('ev-cov',span('',score),span('','独立 '+v.independent+' 组')),evMeter(v.count,v.groups.length,v.u.title+' 已答并核分'),
     box('ev-edge',span(v.pending||v.needs?'ev-warn':'',foremost),ic('go'))],'ev-unit',{'data-unit':n});
  }));
  if(!matched.length)list.append(box('ev-no',strong('没有符合条件的课程'),note('可以更换筛选条件或缩短关键词。'),bt('清除筛选',reset,'line small')));
 }
 function reset(){area.value='';state.value='all';q.value='';persist();q.focus()}
 const persist=()=>{history.replaceState(null,'','#/exam/mastery/'+(area.value||'all')+'/'+state.value);paint()};
 area.onchange=state.onchange=persist;q.oninput=paint;paint();
 return [heading('知识点掌握度','按课程和考点查看学习记录。点开一课，能找到上次原稿和下一道练习。'),
  box('ev-overline',box('ev-stats',
    evMetric('做过并核分',starts+' / '+groups.length,'覆盖 '+chapters+' 课'),
    evMetric('提示后答对',count(v=>v.helped)+' 课','含已记录提示的随堂题'),
    evMetric('独立新题通过',count(v=>v.qualified)+' 课','累计，有新失分仍需复习'),
    evMetric('隔天换题通过',count(v=>v.transfer)+' 课','至少一组当前达成')),
   row(waiting.length?to('report/'+waiting[0].run+'/'+waiting[0].index,'核对 '+waiting.length+' 道待核题','ex-btn line small'):to('solo','去独立复测','ex-btn line small'),to('seven','查看七日新题','ex-under'),to('trends','查看成绩变化','ex-under'))),
  detail('这些记录怎样判断？',note('“看懂”来自课堂的明确确认。用过提示、看过讲解或先答错再按提示改对，会保留这些线索。普通答对、做熟题和选择题不会直接算作独立写出。'),note('首次遇到的非选择题，完成闭卷声明或按独立复测规则核满分，且没有存疑，才会留下独立证据。隔天在同一考点完成另一道陌生题，才可能显示隔天换题通过。主观题按本人原稿核分。'),note('课程卡优先显示该课独立复测组的状态。其他组失分会单列。每课可能同时有多种记录，数量不可相加。旧记录没有提示或闭卷信息时不补猜。未核分题暂不参与结论。')),
  box('ev-filter',label('训练方向',area),label('掌握情况',state),label('查找课程或考点',q),num),list];
}
function unitEvidence(v,data,s){
 const u=v.u,id=u.id,solo=C.recalled(s).byUnit[id],week=C.seventhStatus().map[v.solo.g];
 const previous=v.all.slice().reverse();
 const move=()=>{
  if(db.current)return nextLink('run','回到未交卷','primary small');
  if(v.wait)return nextLink('report/'+v.wait.run+'/'+v.wait.index,'先核对原稿','primary small');
  if(week.ready)return bt('开始七日复测',()=>askSeventh(week.g),'primary small');
  if(week.protected)return nextLink('seven','查看开放日期','line small');
  if(solo.type==='first')return nextLink('unit/'+id,'今天先练其他考点','line small');
  if(week.last)return nextLink('unit/'+id,'回本课训练','line small');
  return bt(week.count?'做下一道独立题':'试一道独立题',()=>startSolo(solo),'primary small');
 };
 const why=week.protected&&!week.ready?'保留新题，'+dateStr(week.due)+' 开放七日复测。':v.helped&&!v.qualified?'提示帮助你完成了练习。合上资料，另做一道题试试。':solo.type==='first'?'今天已经练过，建议隔天再换题。':v.needs?'下方按考点列出需要重做的题，先找出漏掉的条件。':'一组通过只说明这类题有作答证据。其余考点仍需分别练习。';
 const weight=t=>t.due?0:t.level.code==='retry'?1:t.level.code==='hint'?2:t.last?3:4;
 const ordered=v.groups.slice().sort((a,b)=>weight(a)-weight(b));
 const link=t=>{
  if(t.due)return to('report/'+t.due.run+'/'+t.due.index,'去核分','ex-btn line small');
  if(db.current)return to('run','续答','ex-under');
  const q=bank[t.keys[0]];
  if(q.recall)return to('solo/all/'+q.z,'独立复测','ex-under');
  if(q.slot&&!t.events.length)return to('mock/'+suggestRound().form,'整卷中练','ex-under');
  if(t.last?.mode==='station')return to('station/'+(t.last.key.endsWith('a')?'b':'a'),'换组上机','ex-under');
  if(q.written&&!t.events.length)return to('written/a','去手写','ex-under');
  return bt(t.last?'同组复测':'练一题',()=>start([next(t.g,s)],t.topic+' · 考点复测','retest'),'line small');
 };
 const renderGroup=t=>{
  const count=t.events.length;const e=t.last;
  const high=t.level.independent+' 次独立新题通过';
  const role=e&&e.source!=='class'&&e.seen?' · 最近为熟题':'';
  return box('ev-group',box('ev-title',box('ev-grow',span('ev-area',t.source),h('h3','',t.topic)),badgeCode(t.level.code)),
   note(count?count+' 次交卷 · '+high+' · 提示后答对 '+t.level.helped+' 次'+(t.level.pending?' · 待核 '+t.level.pending+' 题':'')+role:'暂无本组的核分证据。'),
   row(e&&to('report/'+e.run+'/'+e.index,'最近原稿','ex-under'),link(t)),
   count>1&&detail('查看历次记录',t.events.slice().reverse().map(eventLink)));
 };
 const next7=week.success?'首次七日新题通过':week.last?'已做过七日题':week.ready?'已到开放日期':week.count===2?'等待复测':'先完成前两题';
 return [to('mastery',[ic('back'),'全部课程掌握度'],'ex-back'),heading(u.title,areas[v.area]+' · 教材第 '+u.page+' 页'),
  box('ev-overline',box('ev-title',h('h2','','本课独立复测'),badgeCode(v.solo.level.code)),
    box('ev-cov',span('','已有 '+v.count+' / '+v.groups.length+' 组作答并核分'),span('','仍需练习 '+v.needs+' 组')),evMeter(v.count,v.groups.length,u.title+' 覆盖'),
    h('p','ev-why',next7+'。'+why),row(move(),to('unit/'+id,'分项训练','ex-under'),to('#/lesson/'+id+'/first','回到课堂','ex-under'))),
  info('作答记录','含随堂题与正式练习。时间按北京时间计算。'),
  previous.length?box('ex-pane ev-history',previous.slice(0,4).map(eventLink),previous.length>4?detail('另有 '+(previous.length-4)+' 条记录',previous.slice(4).map(eventLink)):null):box('ex-pane',note('暂时没有本课的确认或作答记录。单纯浏览不计入进度。')),
  info('本课 '+ordered.length+' 个考点','先显示待核和需要再练的考点。模拟题只列考点，未交卷的题目保留给考试。'),box('ev-groups',ordered.map(renderGroup))];
}


function trendPage(path,scope,s){
 const modes=[['first','限时模拟 · 各卷首考'],['repeat','限时模拟 · 重做'],['mock','限时模拟 · 全部'],['exercise','日常与独立练习'],['paperlog','纸卷登记'],['station','限时上机'],['all','全部作答（含重做）']];
 const source=modes.some(v=>v[0]===path)?path:'first';
 const [area0,n0,offset0]=(scope||'').split('~');
 const area=zoneNames.includes(area0)?area0:'';
 const spanN=[4,8,12].includes(+n0)?+n0:8;
 const task=select('成绩来源',modes,source);
 const subject=select('训练方向',[['','全部方向'],...zoneNames.map(z=>[z,areas[z]])],area);
 const windowSize=select('趋势范围',[[4,'近 4 周'],[8,'近 8 周'],[12,'近 12 周']],spanN);
 const events=P1.project(C);
 const data=P1.trend(C,{mode:source,area,span:spanN,offset:Number(offset0)||0,events});
 const key=(v=0)=>'trends/'+task.value+'/'+(subject.value||'all')+'~'+windowSize.value+'~'+v;
 const change=()=>nav(key());
 for(const el of [task,subject,windowSize])el.onchange=change;
 const current=data.weeks.at(-1),previous=data.weeks.at(-2);
 const pct=(n,d)=>d?Math.round(1000*n/d)/10+'%':'—';
 const rate=w=>pct(w.earned,w.max);
 const delta=(cur,prev)=>cur==null||prev==null?'无可比样本':diff((cur-prev)*100);
 const diff=n=>{const d=Math.round(10*n)/10;return !d?'持平':(d>0?'+':'−')+Math.abs(d)+' 个百分点'};
 const median=values=>{if(!values.length)return null;const o=values.slice().sort((a,b)=>a-b),j=Math.floor(o.length/2);return o.length%2?o[j]:(o[j]+o[j-1])/2};
 const speed=ms=>!ms?'—':ms<1000?'不足 1 秒':ms<60000?Math.round(ms/1000)+' 秒':Math.floor(ms/60000)+' 分'+(Math.floor(ms/1000)%60)+' 秒';
 const weekLabel=s=>dateStr(s).slice(5).replace('-','/');
 const labelFor=w=>dateStr(w.start)+' 至 '+dateStr(Math.min(w.start+6,today()));
 const section=box('ev-drill'),bars=box('ev-bars'),chartCaption=span('ev-sub','');
 const rangeTitle=h('h2','','每周得分率');
 const goWeek=(w,i)=>{
  const prev=i>0?data.weeks[i-1]:P1.trend(C,{mode:source,area,span:4,offset:Math.max(0,Math.trunc((data.start-w.start)/7)+1),events}).weeks.find(v=>v.start===w.start-7);
  for(const el of bars.children)el.setAttribute('aria-pressed',String(Number(el.dataset.week)===w.start));
  const details=box('ev-body'),subset=box('ev-filtered');
  chartCaption.textContent='正在查看 '+labelFor(w);
  const header=box('ev-overline',box('ev-title',h('h2','',w.start===data.start?'本周复盘':weekLabel(w.start)+' 这一周'),span('ev-area',labelFor(w))),
   box('ev-stats',evMetric('已核得分',w.max?w.earned+' / '+w.max:'—',w.scored+' 题已核'),
    evMetric('得分率',rate(w),prev&&prev.max&&w.max?'较前周 '+delta(w.ratio,prev.ratio):'前后两周需都有已核分'),
    evMetric('每题用时中位数',speed(w.medianMs),w.timed+' 道有有效记录'),
    evMetric('待核分',w.pending+' 题',w.pending?'另有 '+w.waitMax+' 分待确认':'没有待核项')),
    note(w.rows.length?'共 '+w.runs+' 份作答，含 '+w.known+' 道熟题、'+w.doubt+' 道存疑、'+w.empty+' 道未答。'+(w.pending?'待核整题暂不计入分母和失分，即便部分分数已知。':''):'没有这周的作答记录，不按零分计。'));
  const queue=w.rows.filter(e=>e.pending),scored=w.rows.filter(e=>!e.pending);
  const slow=w.rows.filter(e=>!e.pending&&e.ms&&e.answered).sort((a,b)=>b.ms-a.ms);
  const low=scored.filter(e=>e.earned<e.max).sort((a,b)=>(b.max-b.earned)-(a.max-a.earned));
  const display=(items,title)=>{
   subset.replaceChildren(box('ev-title',h('h3','',title+' · '+items.length+' 题'),bt('查看本周全部',()=>display(w.rows,'全部作答'),'plain small')),
    ...items.slice(0,12).map(detailLine));
   if(items.length>12){
    let last=12;const more=bt('再看 12 题',()=>{
     const n=items.slice(last,last+12);last+=n.length;more.before(...n.map(detailLine));if(last>=items.length)more.remove();
    },'line small');subset.append(more);
   }
  };
  function detailLine(e){
   const title=bank[e.key].topic;
   const kind=e.pending?'待核分':e.earned<e.max?e.cause:e.flag?'存疑':e.seen?'已练过':'已通过';
   return to('report/'+e.run+'/'+e.index,[box('ev-grow',strong(title),note((e.form?C.forms[e.form].title+'　':'')+dateStr(e.day)+' · 第 '+(e.index+1)+' 题 · '+kind)),span('',speed(e.ms)),span('ev-result',e.pending?'待核':e.earned+' / '+e.max),ic('go')],'ev-line');
  }
  function reveal(items,title){
   display(items,title);subset.setAttribute('tabindex','-1');subset.focus({preventScroll:true});subset.scrollIntoView({block:'start'});
  }
  if(!w.rows.length){
   section.replaceChildren(header,box('ex-pane ev-no',strong('这一周还没有符合条件的记录'),note('空周不表示退步。可以选择有记录的柱，或换一个成绩来源。'),
    row(source==='first'&&to('mock/'+suggestRound().form,'开始五场模拟','ex-btn primary small'),to('trends/all/all~'+spanN+'~0','查看所有作答','ex-under'),to('history','查看原稿','ex-under'))));return;
  }
  const loss=box('ex-pane ev-panel',info('失分原因',w.lost?'本周共失 '+w.lost+' 分。点原因查看对应原稿。':'本周没有已核失分。'));
  for(const t of w.losses){
   const show=low.filter(e=>e.cause===t.cause);
   loss.append(h('button',{class:'ev-loss',type:'button',onclick:()=>reveal(show,t.cause)},span('',t.cause),evMeter(t.points,w.lost,t.cause),span('',t.points+' 分 · '+t.count+' 题'),ic('go')));
  }
  loss.append(note('按交卷记录中的单题错因统计。漏答或只写思路会单列。旧版只有题组笔记时不推断当时的原因。'));
  const rates=box('ex-pane ev-panel',info('答题速度','只计已答且核完、在题页有有效用时的题。点题型找出最耗时的题。'));
  for(const t of [...new Set(slow.map(e=>e.type))]){
   const group=slow.filter(e=>e.type===t),label=t==='station'?'上机成品':kindLabels[t]||'其他';
   const before=prev?.rows.filter(e=>!e.pending&&e.answered&&e.type===t&&e.ms)||[];
   const n=median(group.map(e=>e.ms)),old=median(before.map(e=>e.ms));
   rates.append(h('button',{class:'ev-speed',type:'button',onclick:()=>reveal(group,label+' · 用时从长到短')},
    box('ev-grow',strong(label+' · '+group.length+' 题'),note('前周 '+(old?speed(old)+'，'+before.length+' 题':'无用时样本'))),strong(speed(n)),ic('go')));
  }
  if(!slow.length)rates.append(note('未采集到逐题用时。纸卷总用时不平摊到每题。'));
  const changes=P1.changes(w,prev),missed=prev?.units.filter(t=>!changes.some(v=>v.unit===t.unit))||[];
  const unitsBox=box('ex-pane ev-panel',info('薄弱章节变化','按本周失分从多到少排列。仅同时有已核分的课计算前周差值。'));
  const chapterLine=t=>{
   const u=units.get(t.unit);const same=scored.filter(e=>e.unit===u.id);
   return box('ev-chapter',box('ev-grow',to('mastery/'+u.id,u.title,'ev-lesson-name'),note(areas[bank[same[0].key].z]+' · '+t.count+' 题 · 已核 '+t.earned+' / '+t.max)),
    box('ev-rate',strong(pct(t.earned,t.max)),note(t.change==null?'前周无样本':diff(t.change))),
    bt(t.loss?'查失分 '+t.loss+' 分':'看本课原稿',()=>reveal(t.loss?same.filter(e=>e.earned<e.max):same,u.title),'line small'));
  };
  unitsBox.append(...changes.slice(0,5).map(chapterLine));
  if(changes.length>5)unitsBox.append(detail('其余 '+(changes.length-5)+' 课',changes.slice(5).map(chapterLine)));
  if(!changes.length)unitsBox.append(note('先核分，再判断章节变化。'));
  if(missed.length)unitsBox.append(detail('前周做过，本周暂无可比得分 · '+missed.length+' 课',row(missed.map(t=>to('mastery/'+t.unit,units.get(t.unit).title,'ex-under')))));
  const prep=queue.length?box('ev-prompt',box('ev-grow',strong('还有 '+queue.length+' 道题待核'),note('核完后，得分会回到实际作答的那一周。')),nextLink('report/'+queue[0].run+'/'+queue[0].index,'核对原稿','primary small')):null;
  display(queue.length?queue:low.length?low:w.rows,queue.length?'待核分':low.length?'已核失分':'全部作答');
  details.append(box('ev-grid',loss,rates),unitsBox,box('ex-pane ev-panel',subset));
  section.replaceChildren(...[header,prep,details].filter(Boolean));
 };
 for(const [i,w]of data.weeks.entries()){
  const desc=labelFor(w)+'，'+(w.max?'得分率 '+rate(w):w.pending?'仅有待核题':'没有记录')+'，'+w.runs+' 份作答';
  const col=h('button',{type:'button',class:'ev-bar'+(!w.max?' is-empty':''),'aria-description':desc,title:desc,'data-week':w.start,onclick:()=>goWeek(w,i)},
    strong(w.max?rate(w):w.pending?'待核':'—'),box('ev-bar-track',span('ev-bar-fill','')),span('',weekLabel(w.start)),span('ev-count',w.runs?w.runs+' 份':'空周'));
  col.querySelector('.ev-bar-fill').style.height=(w.ratio||0)*100+'%';
  bars.append(col);
 }
 bars.style.setProperty('--n',spanN);
 const active=data.weeks.findLast(w=>w.rows.length)||current;
 goWeek(active,data.weeks.indexOf(active));
 const earlier=data.earliest<current.start-7*(spanN-1);
 return [heading('考试成绩分析','按实际作答日期归周。首考、重做、纸卷、日常和上机可以分别查看。'),
  box('ev-filter ev-filter-3',label('成绩来源',task),label('训练方向',subject),label('趋势范围',windowSize)),
  box('ex-pane ev-chart',box('ev-title',rangeTitle,row(earlier?to(key(data.back+spanN),'更早记录','ex-under'):null,data.back?to(key(Math.max(0,data.back-spanN)),'更新记录','ex-under'):null,data.back?to(key(0),'回到本周','ex-under'):null)),
   note('每周一开始，按已核得分合计除以对应满分。选择一周看详情。'+(source==='first'?'每张模拟卷只取站内第一次限时交卷。重做单列。':'')),bars,box('ev-title',chartCaption,to('mastery','看知识点掌握度 ›','ex-under'))),
  section,detail('统计范围与限制',note('只看已经交卷且有记录的题。默认选中范围内最近有记录的一周，空周显示横线，实际得零分显示 0%。本周尚未结束，前后两周题目难度、数量和科目可能不同，变化不能直接当作提分幅度。'),note('用时取已记录的可见停留时间中位数，整场倒计时在离开后仍继续。纸卷按所填实际日期归周，没填时按登记日估计。作答和成绩保存在当前浏览器，换设备前先导出。')),row(to('history','成绩记录','ex-under'),to('contrast','两轮对照','ex-under'),to('focus','按错因复习','ex-under'))];
}


function suggestRound(){
 const list=p1Round.map(c=>C.roundInfo(c));
 return list.find(r=>r.active)||list.find(r=>r.unmarked)||list.find(r=>r.submitted&&r.phase!==3)||list.find(r=>r.phase!==3)||list.at(-1);
}
function roundPicker(a,b){
 const opts=p1Round.map(c=>[c,c.toUpperCase()+' 卷']);
 const one=select('前一轮',opts,a.form),two=select('后一轮',opts,b.form);
 const switchTo=which=>{
  if(one.value===two.value){if(which===1)two.value=a.form;else one.value=b.form}
  nav('contrast/'+one.value+'/'+two.value);
 };
 one.onchange=()=>switchTo(1);two.onchange=()=>switchTo(2);
 const tiles=box('ev-board',p1Round.map(c=>{
  const r=C.roundInfo(c),inPair=c===a.form||c===b.form;
  return to('mock/'+c,[span('',c.toUpperCase()+' 卷首考'),strong(r.phase===3?r.total+' / 740':r.submitted+' / 5 场'),span('ev-area',r.unmarked?r.unmarked+' 题待核':r.phase===3?'五场已核完':r.active?'计时中':'查看本轮 ›')],inPair?'ev-in-pair':'');
 }));
 return [tiles,box('ev-compare',label('前一轮',one),label('后一轮',two),bt('交换顺序',()=>nav('contrast/'+b.form+'/'+a.form),'line')),
  row(to('trends','按周查看成绩与薄弱章节 ›','ex-under'),to('mastery','查看知识点掌握度 ›','ex-under'))];
}


function dashboardTabs(name,s){
 const top=['mock','contrast','brief','workshop','station','sheets','lookup'].includes(name)?'mock':name==='focus'?'book':name==='sprint'?'week':['drill','unit','solo','seven','written','method'].includes(name)?'map':name==='paper'?'papers':name==='report'?'history':name;
 const options=[['','今日复习'],['week','复习安排'],['map','分项训练'],['papers','限时组卷'],['mock','五场模拟'],['book','错题复测'],['mastery','掌握度'],['trends','成绩分析'],['history','成绩记录'],['guide','考纲说明']];
 return h('nav',{class:'ex-tabs','aria-label':'备考导航'},options.map(([key,value])=>to(key,[value,key==='book'&&s.errors.length?span('ex-badge',s.errors.length):null],top===key?'current':'',{'aria-current':top===key?'page':null})));
}
function dates(){
 let days=db.plan.target?Date.parse(db.plan.target)/86400000-today():null;
 return days===null?'设置目标日期':days>0?'距目标日 '+days+' 天':days===0?'今天是目标日':'目标日期已过';
}
function planSettings(){
 const minutes=select('每日时间',[10,20,30,45,60,90].map(n=>[n,n+' 分钟']),db.plan.minutes);
 const date=h('input',{name:'examDate',type:'date',min:'2000-01-01',max:'2099-12-31',value:db.plan.target,autocomplete:'off'});
 const apply=bt('保存计划',()=>{if(date.reportValidity()){db.plan={target:date.value,minutes:+minutes.value};save();repaint(false)}},'primary');
 return detail([ic('calendar'),dates(),' · 每天 '+db.plan.minutes+' 分钟'],note('按北京时间。时间决定建议题量，目标日前两天只排已练组，目标日只复测短题。'),row(label('目标日期（可选）',date),label('每日时间',minutes),apply));
}
function subStats(z,s){
 const gs=pool(z),history=gs.map(g=>s.states[g]).filter(Boolean),count=history.reduce((n,v)=>n+v.count,0),pass=history.reduce((n,v)=>n+v.pass,0);
 return {size:gs.length,seen:history.filter(v=>v.attempts>0).length,count,pass,todo:history.filter(v=>v.level===1).length};
}
function areaCard(z,s){
 const a=subStats(z,s),cover=a.seen/a.size*100;
 return to('map/'+z,[row(areaTag(z),ic('arrow')),box('ex-progress',h('i',{style:'width:'+cover+'%;background:'+palette[zoneNames.indexOf(z)]})),box('ex-card-meta','已练 '+a.seen+' / '+a.size+' 组',a.todo?strong('待改 '+a.todo):'')],'ex-area-card');
}
function home(s){
 const hasHistory=db.history.length>0||!!(db.plan.target&&[0,1,2].includes(Date.parse(db.plan.target)/86400000-today())),urgent=s.errors.concat(s.due),r=db.current,open=s.open[0];
 const week=C.studyWeek(s),t=week.rows[0],done=s.todayCount,lessonList=C.fromLessons();
 const recommended=homePlan(s).first,priority=recommended&&!r&&!open&&!(recommended.kind==='diagnose'&&recommended.ids.length===8&&!hasHistory);
 const must=urgent.length,full=!t.training.length;
 const title=priority?recommended.title:r?'接着完成这份练习':open?'先把得分点核清楚':!hasHistory?'先看看哪一科需要补':full&&must?'还有几处需要回顾':full?t.phase==='目标日轻练'||t.phase==='考前回顾'?'留时间回看原稿':'今天先练到这里':must?'先练薄弱题，再换题检验':t.phase==='轮换训练'?'从今天的练习开始':t.phase;
 const action=()=>priority?doHomeTask(recommended):r?nav('run'):open?nav('report/'+open.id+'/'+open.ids.findIndex(k=>mark(open,k).flag==='pending')):!hasHistory?start(diagnostic(s),'八项诊断','diagnostic'):full?nav(must?'book/'+(s.errors.length?'wrong':'due'):['目标日轻练','考前回顾'].includes(t.phase)?'book/notes':'papers'):startPlan(t);
 const sub=priority?'约 '+recommended.cost+' 分钟 · '+recommended.why:r?r.title+'　已答 '+statusRun(r).count+' / '+r.ids.length:open?open.title+' · 对照原稿核分':!hasHistory?'八个方向各一题。交卷后，按失分点选下一课。':full?(must?'待改 '+s.errors.length+' 组，到期 '+s.due.length+' 组。可以逐组重练。':t.phase==='目标日轻练'||t.phase==='考前回顾'?'今天不加新考点。检查存疑题，核对材料和考试安排。':'可以翻看错因笔记，也可以多做一份卷。'):t.training.length+' 题，约 '+t.cost+' 分钟。'+(must?s.errors.length+' 组待改，'+s.due.length+' 组到期。':mixHint(t)+'。');
 const name=priority?recommended.action:r?'继续作答':open?'核对答案':!hasHistory?'开始八项诊断':full?must?'查看复测':['目标日轻练','考前回顾'].includes(t.phase)?'看错因笔记':'选一份卷子':must?'开始复习':'开始今日练习';
 const pending=urgent.slice(0,4);
 const dailyStatus=box('ex-today',box('ex-day-top',span('ex-kicker',ic('calendar'),cnDay(today())),to('week','查看安排 ›')),
     h('h2','','今日在线已答 ',span('ex-figure',done),' 题'),
     h('progress',{value:t.used,max:t.max,'aria-label':'按题型估算的今日练习进度'}),
     note('在线练习估算 '+t.used+' / '+t.max+' 分钟 · 近七天已练 '+new Set(db.history.filter(t=>t.mode!=='paperlog'&&day(t.end)>today()-7&&t.ids.some(k=>answered(bank[k],t.a[k]))).map(t=>day(t.end))).size+' 天'),
     planSettings());
 return [
  box('ex-hero-grid',h('section','ex-hero',span('ex-overline',ic('target'),'辽宁专升本　/　计算机组'),h('h1',{tabindex:'-1'},title),h('p','',sub),
   row(bt([name,ic('go')],action,'bright'),to(full&&hasHistory?'week':'papers',full&&hasHistory?'看安排':'选一份卷子','ex-pale-link')),h('img',{class:'ex-illustration',src:'art/exam.svg',alt:'',width:284,height:236})),dailyStatus),
   r&&r.limit?resumePanel(s):null,progressLinks(),studyShortcuts(),focusLink(s),mockIntro(),writtenLink(),
   info('分项训练','七科课程分成八个训练方向，办公技能单独练。',nextLink('drill','自由组卷','line')),
   box('ex-areas',zoneNames.map(z=>areaCard(z,s))),
   box('ex-split',box('ex-pane',info('接下来练什么',null,to('book','全部复测 ›')),
    pending.length?pending.map(g=>groupRow(g,s)):box('ex-steps',[
      ['01','先独立做一轮','不查讲义，拿不准的题点“存疑”。'],
      ['02','回课补第一处卡点','核对原稿，记录错因，只补不会的那一步。'],
      ['03','换题后隔天再测','通过变式后，隔 1、3、7、14、30 天再检验。']
    ].map(([n,t,d])=>box('ex-step',span('',n),box('',strong(t),note(d)))))),
    box('ex-pane',info('练习与讲义',null,to('guide','考纲说明 ›')),
      lessonList.slice(0,3).map(i=>nextLink('unit/'+i,units.get(i).title+' · 课堂待补','plain')),
      nextLink('paper/majorA',[ic('page'),'专业综合 · A 卷'],'plain'),nextLink('paper/englishA',[ic('book'),'英语阅读、翻译与写作'],'plain'),
      nextLink('station/a',[ic('clock'),'限时上机 · 成品评分'],'plain'),nextLink('seven',[ic('calendar'),'七日复测'],'plain'),
      nextLink('workshop/a',[ic('check'),'网页和 WPS 上机实操'],'plain'),
      nextLink('paper/labA',[ic('play'),'动手写 C 和 SQL'],'plain'),
      bt([ic('list'),'学习记录与备份'],()=>window.studyShelf.journal(),'plain'))),
   note('练习卷由本站编排，题量、时长和分值用于练习。答题记录保存在当前浏览器。')
 ];
}

function mixHint(t){
 return Object.entries(t.byReason).map(([word,n])=>word+' '+n).join(' · ');
}
function startPlan(t){
 if(t.d!==today())return repaint();
 if(t.training.length)start(t.training,cnDay(t.d)+' · '+t.phase,'plan');
}
function weekPage(s){
 const week=C.studyWeek(s);
 const t=week.rows[0],goal=week.activeTarget,stage=t.phase;
 const tip=week.expired?'目标日期已过。已恢复轮换训练，可以重新设置日期。':goal===null?'未设置截止日，按天轮换。':dates()+'。从考前两天起只排错题和到期组，目标日只排短题。';
 const detailList=(t)=>t.training.map(k=>{
   const q=bank[k];
   return box('ex-program-item',tag(t.why[q.g]),box('ex-grow',strong(q.topic),note(areas[q.z]+' · '+titleOf(k)+' · 约 '+C.effort(q)+' 分钟')),
      to('unit/'+q.u,'回课 ›','ex-under'));
 });
 const dots=(row)=>Array.from(new Set(row.training.map(k=>bank[k].z))).map(areaTag);
 return [to('',[ic('back'),'今日复习'],'ex-back'),heading(goal===null?'七天复习安排':'到目标日的复习安排','每天按实际错题、复测日期和已交卷内容重排。未来只预排已经知道的任务。'),
  resumePanel(s),studyShortcuts(),sevenSummary(C.seventhStatus()),
  box('ex-split ex-week-grid',box('ex-pane',span('ex-kicker',ic('calendar'),cnDay(t.d)+'　/　'+stage),
   h('h2','',t.training.length?'今天还可以练 '+t.training.length+' 题':t.used+1>=t.max?'今天的建议量已完成':'今天先核对与回顾'),
   note(t.training.length?mixHint(t)+'，约 '+t.cost+' 分钟。':'本日没有合适的新安排。可核对待评原稿、看错因笔记。'),
   t.waiting>0&&note('还有 '+t.waiting+' 组没有排进今天的剩余时间，仍会保留在复测清单。'),
   t.training.length?bt(['开始今天的安排',ic('go')],()=>startPlan(t),'primary'):nextLink('book','打开复测清单','line')),
   box('ex-pane',info('我的计划',tip),h('p','','每天 '+db.plan.minutes+' 分钟 · 今日已答 '+s.todayCount+' 题'),
    note('时间用来估算题量。短题按 2 分钟，分步、代码和实操按 5 至 15 分钟估算。建议任务不限时。'),planSettings())),
   t.training.length?box('ex-pane ex-program',info('今天的题单','先独立完成，遇到不会的地方再回课。'),detailList(t)):null,
   week.rows.length>1&&info('接下来几天','到期题会优先进入当天的练习，未预支今天的成绩。'),
   week.rows.length>1&&box('ex-pane ex-days',week.rows.slice(1).map(d=>box('ex-program-day',box('ex-date',strong(cnDay(d.d)),note('周'+'日一二三四五六'[(d.d+4)%7])),
    box('ex-grow',strong(d.phase+'　'+(d.cost?'约 '+d.cost+' 分钟':'预留复盘')),note(mixHint(d)||'留给错题与到期回顾'),chips(dots(d))),
    d.training.length?detail('查看 '+d.training.length+' 题',detailList(d)):null))),
   note('错题仍可在“错题复测”中单独重练。已通过的组不会为了凑题量而提前重复。若单道实操超出每日时间，可单练或调整计划。')
 ];
}
function exposurePanel(ids,r=null){
 const {fresh,seen}=C.exposure(ids,r);
 const previewed=fresh.filter(k=>own(db.itemReads||{},k)&&(!r||db.itemReads[k]<=C.practiceStart(r)));
 if(!r&&previewed.length)return note('其中 '+seen.length+' 题已交过卷，另有 '+previewed.length+' 题曾预览或点过题卷链接。其余 '+(fresh.length-previewed.length)+' 题没有站内接触记录。');
 if(!seen.length)return note('按本机已交卷记录，这 '+ids.length+' 题此前均未编入已交的练习。');
 if(!r)return note('其中 '+seen.length+' 题曾编入已交卷的练习，另有 '+fresh.length+' 题首次入卷。');
 const a=summary(r,fresh),b=summary(r,seen);
 const ratio=n=>n.pending?'待核对':n.earned+' / '+n.max+' 分';
 return box('ex-seen',strong('首次入卷 '+fresh.length+' 题'+(fresh.length?' · '+ratio(a):'')),span('','曾入卷 '+seen.length+' 题 · '+ratio(b)),
   note('只按本机交卷历史区分，课堂预习、线下翻阅和未登记的纸卷无法识别。'));
}

function groupRow(g,s,full=false){
 const k=next(g,s),q=bank[k],st=s.states[g],m=db.notes[g],flag=db.stars[g];
 const word=!st?'还没练':st.level===1?st.cause:st.due<=today()?'今天复测':cnDay(st.due)+' 复习';
 const target=st?db.history.find(r=>r.id===st.run):null;
 return box('ex-group-line',
  box('ex-grow',chips(areaTag(q.z),tag(word,st?.level===1?'hot':''),flag&&tag('收藏')),strong(q.topic),
   full&&note(units.get(q.u).title+' · '+titleOf(k)+' · '+C.available(g,s).length+' 题可轮换'+(st?' · 通过 '+st.pass+' / '+st.count+' 次':'')),
   full&&m&&(m.text||m.cause)?note([m.cause,m.text].filter(Boolean).join(' · ')):null),
  row(full&&target&&to('report/'+target.id+'/'+target.ids.indexOf(st.last),'看原稿','ex-under'),
    full&&to('#/lesson/'+q.u+'/first','回课堂','ex-under'),
    bt(st?'换题练':'练这题',()=>start([k],q.topic,st?'retest':'practice'),'line small')));
}
function mapPage(path,s){
 const z=zoneNames.includes(path)?path:'';
 const search=h('input',{type:'search',name:'复习考点',autocomplete:'off',placeholder:'搜考点，如「极限」「VLAN」「连接」…','aria-label':'搜索训练考点'});
 const dest=box('ex-group-list'),status=h('p',{role:'status',class:'ex-note'});
 function update(){
   const q=search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
   const keys=pool(z).concat(q.length?wrGroups.filter(g=>!z||bank[groups[g][0]].z===z):[]).filter(g=>{
     const v=bank[groups[g][0]],u=units.get(v.u);
     const text=[v.topic,u.title,u.scene,areas[v.z],tiny[v.z],u.sequence,groups[g].map(k=>bank[k].stem).join(' ')].join(' ').toLowerCase();
     return q.every(w=>text.includes(w));
   });
   status.textContent='找到 '+keys.length+' 组，共 '+keys.reduce((n,g)=>n+groups[g].length,0)+' 题';
   const buckets=new Map();
   keys.forEach(g=>{const q=bank[groups[g][0]],id=q.u;if(!buckets.has(id))buckets.set(id,[]);buckets.get(id).push(g)});
   dest.replaceChildren(...[...buckets].sort((a,b)=>a[0]-b[0]).map(([id,gs])=>{
    const u=units.get(id),v=bank[groups[gs[0]][0]],n=gs.filter(g=>s.states[g]?.level===1).length;
    return box('ex-index-line',box('ex-grow',chips(areaTag(v.z),tag(gs.length+' 组'),n&&n>0?tag(n+' 组待改','hot'):''),
      h('h3','',to('unit/'+u.id,u.title)),note(gs.slice(0,4).map(g=>bank[groups[g][0]].topic).join(' · ')+(gs.length>4?' 等':''))),
      row(to('#/lesson/'+u.id+'/scene','回课堂','ex-under'),q.length?bt('练搜索结果',()=>start(ordered(gs,s).slice(0,12).map(g=>next(g,s)),u.title+' · 考点练习'),'line small'):null,nextLink('unit/'+u.id,'分组练','light small')));
   }));
   if(!keys.length)dest.append(empty('没有找到相关考点','换个短词，或选择全部方向。','map','查看全部'));
 }
 search.addEventListener('input',update);
 update();
 return [heading('分项训练','按课程选一个考点。先独立练习，再用同考点的另一道题检查。'),resumePanel(s),
  box('ex-filters',to('map','全部',!z?'selected':''),zoneNames.map(v=>to('map/'+v,areas[v],v===z?'selected':''))),
  box('ex-toolbar',search,status,to('solo/all/'+z,'独立复测','ex-btn line'),nextLink('drill/'+z,'自由组卷','primary')),writtenLink(),dest];
}
function unitPage(id,s,step){
 const u=units.get(+id);if(!u)return mapPage('',s);
 const gs=pool('',u.id),z=bank[groups[gs[0]][0]].z;
 const applicable=ordered(gs,s).slice(0,12);
 const from=window.QikeRecall?.examPoint(id,step);
 const match=from&&gs.includes(from.drill)?from:null;
 return [to('map/'+z,[ic('back'),areas[z]],'ex-back'),heading(u.title,'教材第 '+u.page+' 页 · '+gs.length+' 组训练'),
  resumePanel(s),
  match&&box('rc-match',row(strong('本课加练'),to(match.href,'‹ 回到自查 · '+match.title,'ex-under')),
    groupRow(match.drill,s,true)),
  to('mastery/'+u.id,'本课掌握度与历次记录 ›','ex-under'),box('ex-unit-intro',box('ex-grow',h('h2','','独立完成的标准'),h('p','',u.check||u.independent)),
   row(to('#/lesson/'+u.id+'/scene','回到课堂','ex-btn light'),window.QikeLabs?.entry(u.id,true),window.QikeComputer?.entry(u.id,'exam')||window.QikeGuide?.entry(u.id,'exam'),bt('练本课 '+applicable.length+' 题',()=>start(applicable.map(g=>next(g,s)),u.title+' · 课后测验'),'primary'))),
  (s.errors.concat(s.due).some(g=>bank[groups[g][0]].u===u.id)&&to('focus/all/'+z,'查看本方向错题和模拟失分 ›','ex-under')),box('ex-pane st-unit',info('独立复测','基础题和独立题分开记录。隔天换题，检验能否自己写出步骤。',to('solo/all/'+z,'查看本方向 ›','ex-under')),soloLine(C.recalled(s).byUnit[u.id],true),weekEntry(C.seventhStatus().map['solo'+u.id],C.recalled(s).byUnit[u.id])),
  box('ex-group-list',gs.filter(g=>g!==match?.drill).map(g=>groupRow(g,s,true))),writtenUnit(u.id,s),
  detail('做完后再看 · 检查思路',note(u.retry),to('#/lesson/'+u.id+'/fixes','按课堂错因回补'))];
}
const labels={math:'高数',english:'英语',basic:'计算机基础',major:'专业综合',skill:'技能综合',lab:'代码实操',all:'八项联练'};
function freshPanel(s){
 const {ids,left}=C.freshSet(s);
 if(!left)return box('ex-fresh',ic('check'),box('ex-grow',strong('加练题均已做过或预览过'),note('可以在复测清单中挑错题重做，或查看各次分析。')),nextLink('book','错题复测','line'));
 return box('ex-fresh',ic('target'),box('ex-grow',strong('换条件短测 · '+ids.length+' 题'),note('已排除本机交卷或预览过的加练题，剩 '+left+' 题。每组一题，优先补弱项。')),
  bt(['限时 '+(ids.length*2)+' 分钟',ic('go')],()=>start(ids,'换条件短测 · '+ids.length+' 题','exam',ids.length*2),'primary'));
}
function paperList(s){
 return [heading('限时组卷','A、B 卷考查同一组能力。可以先做 A 卷，订正后隔天用 B 卷复测。'),resumePanel(s),
  box('ex-toolbar',note('以下为站内练习卷，时长和给分方式可在开卷前查看。'),to('workshop/a','上机实操','ex-btn line'),nextLink('drill','自由组卷','primary')),
  mockIntro(),studyShortcuts(),freshPanel(s),
  box('ex-paper-list',Object.entries(labels).map(([id,text],n)=>{
   const a=papers[id+'A'],b=papers[id+'B'],latest=r=>db.history.find(h=>h.title===r.title);
   return box('ex-paper-pair',box('ex-cover',span('',dual(n+1)),ic(n===5?'play':'page')),box('ex-grow',h('h2','',text),note(a.note),chips(tag(a.ids.length+' 题'),tag('建议 '+a.min+' 分钟'),tag(a.ids.reduce((v,k)=>v+bank[k].pts,0)+' 练习分'))),
    box('ex-pair-btns',[a,b].map(r=>to('paper/'+r.id,[r.id.slice(-1)+' 卷',latest(r)?span('ex-done',ic('check'),'做过'):ic('go')],'ex-btn line'))));
  })),
  box('ex-pane',info('纸笔练习','两册 PDF 均有目录，按目录中的页码范围可单独打印一卷。'),
   row(ref('打印试卷/01_空白练习卷.pdf','空白卷合集'),!db.current&&ref('打印试卷/02_参考答案与给分点.pdf','参考答案与给分点')),
   note('英语阅读按篇编题。专业综合含 C、网络和数据库。技能综合含网页和办公。联练仅用作短测，不估算录取分。'))];
}
function settings(min){
 const toggle=h('input',{type:'checkbox',name:'timer',checked:min>0});
 const n=h('input',{type:'number',min:1,max:240,step:1,required:true,inputmode:'numeric',name:'duration',autocomplete:'off',value:min||20,'aria-label':'限时分钟数'});
 const help=note('');
 function sync(){
  n.disabled=!toggle.checked;help.textContent=toggle.checked?'开始后按实际时间倒计时，切页、关闭或刷新都不暂停。到时自动收卷，关闭期间到时则下次打开收卷。':'不限时。换页或刷新后可以继续。';
 }
 toggle.onchange=sync;sync();
 return {panel:box('ex-duration',row(h('label','ex-check',toggle,'开启限时'),n,'分钟'),help),
   get:()=>toggle.checked?(n.reportValidity()?+n.value:-1):0};
}
function paperPage(id,s){
 if(!own(papers,id))return paperList(s);
 const x=papers[id],cfg=settings(x.min),qs=x.ids.map(k=>bank[k]),ave=qs.reduce((t,q)=>t+q.pts,0);
 const tip=qs.some(q=>q.rules||isLab(q));
 const last=db.history.find(h=>h.title===x.title);
 return [to('papers',[ic('back'),'全部试卷'],'ex-back'),heading(x.title,x.note),resumePanel(s),
  box('ex-split',box('ex-pane',info('试卷结构',x.ids.length+' 题 · '+ave+' 练习分'),
  table(['题型','题数','练习分'],Object.entries(kindLabels).map(([kind,name])=>{
    const list=qs.filter(q=>q.kind===kind);return [name,list.length,list.reduce((a,q)=>a+q.pts,0)];
  }).filter(a=>a[1])),
  id.startsWith('english')&&note('阅读共 4 篇，约 '+[...new Set(qs.map(q=>q.passage).filter(Boolean))].reduce((n,k)=>n+passages[k].words,0)+' 词。前 3 篇选择，末篇简答。'),
  exposurePanel(x.ids),last&&to('report/'+last.id,'查看上一次作答与分析 ›','ex-under')),
  box('ex-pane',info('准备作答'),cfg.panel,note('可前后翻题、标记存疑。交卷之前不展示解析。漏答按零分计。'),
  tip&&note('主观题按得分点自评。代码只按离线测试结果核验，可单独申请自评。'),
  row(bt(['开始作答',ic('go')],()=>{const m=cfg.get();if(m>=0)start(x.ids,x.title,'exam',m)},'primary'),to('print/'+id,[ic('print'),'打印空卷'],'ex-btn line')),
  row(to('sheets/sets','登记纸上作答 ›','ex-under')),!db.current&&to('answers/'+id,'另看参考答案与给分点 ›','ex-under')))];
}
function custom(z,s){
 const area=select('训练方向',[['','八项混合'],...Object.entries(areas)],zoneNames.includes(z)?z:'');
 const kind=select('选择题型',[['all','全部题型'],['auto','客观题与填空'],['write','分步题与操作题'],['lab','C 或 SQL 上机']], 'all');
 const num=h('input',{type:'number',min:1,max:60,step:1,required:true,autocomplete:'off',inputmode:'numeric',value:10,name:'items','aria-label':'抽取题数'});
 const how=select('选择范围',[['smart','错题与未练优先'],['new','未入卷的考点组'],['fresh','仅未交卷且未预览的加练题'],['flag','仅收藏的组'],['random','随机抽取']], 'smart');
 const meter=h('p',{class:'ex-note',role:'status'});
 const timer=settings(20),make=bt('生成并开始',()=>{
   if(!num.reportValidity())return;
   const mins=timer.get();if(mins<0)return;
   const keys=choose();if(!keys.length)return;
   if(how.value==='random'){
     for(let i=keys.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[keys[i],keys[j]]=[keys[j],keys[i]]}
   }
   let seq=how.value==='random'?keys.slice(0,+num.value):area.value?ordered(keys,s).slice(0,+num.value):balanced(keys,+num.value,s);
   const ids=seq.map(g=>how.value==='fresh'?set.choices[g][0]:how.value==='random'?groups[g][Math.floor(Math.random()*groups[g].length)]:next(g,s));
   start(ids,(areas[area.value]||'混合')+' · 自选 '+ids.length+' 题','exam',mins);
 },'primary');
 const set=C.freshSet(s);
 const visited=new Set(db.history.flatMap(r=>r.ids.map(k=>bank[k].g)));
 function choose(){return pool(area.value,0,kind.value).filter(g=>how.value==='new'?!visited.has(g):how.value==='fresh'?set.choices[g]?.length:how.value==='flag'?!!db.stars[g]:true)}
 function update(){
  const cap=choose().length;
  meter.textContent=cap?'共 '+cap+' 组可用，这次将抽 '+Math.min(60,cap,bounds(num.value,60))+' 题。每组最多一题。':'当前条件没有可用的题，试试切换方向或题型。';
  make.disabled=!cap;
 }
 [area,kind,num,how].forEach(x=>x.addEventListener('input',update));update();
 return [heading('自由组卷','可自己决定题数与时间。要连做整篇英语阅读，请用英语 A 或 B 卷。'),resumePanel(s),
   box('ex-pane ex-config',box('ex-input-grid',label('训练方向',area),label('题型',kind),label('范围',how),label('题数 · 1 至 60',num)),meter,timer.panel,
   row(make,to('papers','回到试卷','ex-btn line')))];
}
function paperReview(gs,s){
 const gs10=gs.slice(0,10);
 const previous=gs10.map(g=>s.states[g]?.last||groups[g][0]);
 const exercises=gs10.map(g=>next(g,s));
 const left=window.QAftercare.reserve(evidenceView(),exercises);
 return detail([ic('print'),'打印复习单'],note((gs.length>10?'取当前筛选的前 10 组。':'按当前筛选取 '+gs.length+' 组。')+'不会印出错因笔记或上次作答。试卷与答案分开，可先在纸上写。'),
  left.length>0&&note('今天有 '+left.length+' 组各只剩一道新题。打开变式卷会留下预览记录，想保留隔天自测机会，可以先打印上次原题。'),
  row(to('print/prev~'+previous.join('~'),'打印上次原题','ex-btn line small'),to('print/swap~'+exercises.join('~'),'打印同组变式','ex-btn line small')));
}
function bookPage(flag,area,s){
 const z=zoneNames.includes(area)?area:'',all=Object.keys(groups);
 const lists={wrong:s.errors,due:s.due,star:all.filter(g=>db.stars[g]),past:all.filter(g=>s.states[g]?.misses&&s.states[g].level>1),notes:all.filter(g=>db.notes[g]?.text||db.notes[g]?.cause),next:all.filter(g=>s.states[g]?.level>1&&s.states[g].due>today()).sort((a,b)=>s.states[a].due-s.states[b].due)};
 const type=own(lists,flag)?flag:'wrong',gs=lists[type].filter(g=>!z||bank[groups[g][0]].z===z);
 const titles={wrong:'待订正',due:'今日到期',star:'收藏',past:'已订正',notes:'错因笔记',next:'后续复习'};
 const areaFilter=select('错题方向',[['','全部方向'],...Object.entries(areas)],z);
 areaFilter.onchange=()=>nav('book/'+type+'/'+areaFilter.value);
 const spare=C.fromLessons();
 return [heading('错题复测','错题、漏答和存疑题都在这里。通过另一道变式再移到已订正，提前重复原题不延后复习。'),
  resumePanel(s),focusLink(s),box('ex-filters',Object.entries(lists).map(([k,arr])=>to('book/'+k+'/'+z,titles[k]+' '+arr.length,type===k?'selected':''))),
  box('ex-toolbar',areaFilter,note(gs.length+' 组'),gs.length?bt('换题练 '+Math.min(10,gs.length)+' 题',()=>start(gs.slice(0,10).map(g=>next(g,s)),titles[type]+' · 重练','retest'),'primary'):null),
  gs.length?box('ex-print-review',paperReview(gs,s)):null,
  gs.length?box('ex-group-list',gs.map(g=>groupRow(g,s,true))):empty('这里暂时没有题目','可以先做一组短测。提交后在解析页记录错因、收藏或选择换一道题。','map','去分项训练'),
  spare.length?box('ex-pane',info('课堂里还需要复习的课','原有课堂回补记录独立保留。'),spare.map(id=>nextLink('unit/'+id,units.get(id).title,'plain'))):null,
  row(bt('查看课堂记录与备份',()=>window.studyShelf.journal(),'line'),to('history','查看所有试卷 ›','ex-under'))];
}
function historyPage(s){
 let sample=C.byPractice().filter(r=>!summary(r).pending).slice(0,8).reverse();
 const singles=zoneNames.map(z=>{let d=subStats(z,s);return [areaTag(z),d.seen+' / '+d.size,d.count?d.pass+' / '+d.count:'—',String(d.todo),to('map/'+z,'再练 ›','ex-under')]});
 const list=db.history.map(r=>{
   const v=C.earnedStats(r);
   return to('report/'+r.id,[box('ex-grow',strong(r.title),note((r.mode==='paperlog'?C.paperWhen(r)+' · 登记于 ':'')+stamp(r.end)+' · '+C.paperTime(r)+(r.expired?' · 到时收卷':''))),
    box('ex-result-metric',strong(v.pending?'暂得 '+(v.gradedMax?v.earned+' / '+v.gradedMax:'待核'):v.earned+' / '+v.max),span('',v.pending?'待核 '+v.pending+' 题 · '+v.waitMax+' 分':v.manualMax?'含自评':'练习分')),ic('go')],'ex-log-line');
 });
 return [heading('成绩记录','按北京时间记录。每卷难度和题量不同，站内得分只用于对照自己的练习。'),
   resumePanel(s),progressLinks(),focusLink(s),mockIntro(),studyShortcuts(),db.history.length?box('ex-split',box('ex-pane',info('分项训练记录','只统计基础题库的已练组数与历次通过题数。'),table(['方向','已练组','通过题','待改','入口'],singles)),
    box('ex-pane',info(sample.length?'最近 '+sample.length+' 份已核卷':'暂无已核卷','仅显示已核完的练习得分率。待核卷请到下方存档继续核分。'),
      box('ex-spark',sample.map((r,i)=>{const a=summary(r),n=Math.round(100*a.earned/a.max);return to('report/'+r.id,[span('',n+'%'),box('ex-bar',h('i',{style:'height:'+n+'%'})),span('',(r.mode==='paperlog'?'纸卷':r.mode==='mock'?'模拟':'练习')+(i+1))],'',{title:r.title})})),
      nextLink('book','查看错题与笔记','plain'))):empty('完成第一份练习后再来看','保留每次原稿、分项结果与错题记录。','','去做诊断'),
   info('试卷存档','共 '+list.length+' 份',box('ex-actions',bt('备份与导入',()=>window.studyShelf.journal(),'line'),window.QikeCloud&&bt('云同步',()=>window.QikeCloud.open(),'line'))),
   box('ex-history',list)];
}
function guide(){
 const data=[
  ['数学','函数和极限、微积分、空间向量、二重积分','公共课 2–10 页','math','120'],
  ['英语','词汇语法、阅读、英译汉、应用文','公共课 32–36 页','english','120'],
  ['计基','信息表示、Windows 10、Office 2016、网络','公共课 20–31 页','computer_basics','100'],
  ['专业综合','C 语言、计算机网络、数据库','试行 49–51 页','c_language','合计 300'],
  ['技能','网页设计与制作、文档编辑与数据处理','试行 52–54 页','web_design','合计 100']
 ];
 return [heading('考纲与训练边界','辽宁专升本 · 计算机组 · 普通考生 · 外语选英语'),
  box('ex-pane',chips(tag('2027 备考','blue'),tag('核对至 2026 年 12 月 26 日')),h('h2','','计算机组专业考核牵头院校为大连东软信息学院'),
   h('p','','省教育厅 12 月 25 日发布的通知附件第 7 行列出了计算机组和牵头院校。具体科目、题型、分值、机考软件与时间，仍需看 2027 年考试文件和院校安排。'),
   row(ref(urls.lead,'省教育厅通知'),ref(urls.leadTable,'名单第 7 行'),ref(urls.school,'院校招生动态'))),
  box('ex-pane',h('h2','','往年科目与训练范围'),h('p','','本站按 2026 年专业科目表、公共课纲要和专业试行纲要设置训练方向。'),
   table(['科目','训练重点','PDF 对照','2026 参考分值'],data.map(([n,d,ref,z,v])=>[to('map/'+z,n),d,ref,v])),
   note('上表为往年参考。八项训练把两门综合考核拆开练，专项分数不折算为总分。办公技能在原站计算机基础课程下另设 WPS 实操。'),
   row(nextLink('map/database','数据库','line'),nextLink('map/network','网络','line'),nextLink('map/office','办公技能','line'))),
  box('ex-pane',info('这套训练能检查什么'),
   h('p','','五场模拟共 895 题、179 组。每组含 A、B、C、D 四轮的卷内题和一道订正题。只合计同一轮五场首考成绩，不作录取预测。技能场采用书面步骤题，未测试实际办公软件操作。'),to('mock/a','五场模拟与两轮对照 ›','ex-under'),
   h('p','','独立复测每课三道，共 204 题。前两题完成后，第三题保留七天。依据个人原稿核分，换题隔天通过才单独标记。纸卷录入和站内限时模拟分开保存，重录不覆盖第一次。'),studyShortcuts(),
   h('p','','分项训练共 710 题、259 组。基础题库含 400 道新编题和 118 道资料库变式。另给 32 组考点增加了 192 道换条件题。四轮卷均为本站自编，适合限时练习和换条件重测。英语每套阅读 4 篇，3 篇选择和 1 篇简答，另有约 100 词的段落翻译和一题应用文。'),
   h('p','','限时练习到时收卷。单选、填空和多选按题核对，多选需全部选对且不多选。公式题会忽略空格与字母大小写，简答按列出的常见写法核对。遇到合理的其他译法或写法，可以标注在错因笔记。'),
   h('p','','分步题按自评点计分。技能专项与上机实操中的作品题，只写方案记 0 分并留在待复测。五场模拟技能卷按书面步骤自评。C 和 SQL 在本地教学引擎中按测试用例核验，全部通过才得本题分。遇到解释器限制可单独自评。前端练习适合个人自测，没有监考和防篡改功能。'),
   note('备考覆盖课堂主线，未覆盖每个细分考点、完整词表或所有题型。可打开原课堂与 128 页教材补习。日期和复习间隔为个人计划，允许提前重练。')),
  box('ex-pane',info('查看往年文件','查看往年文件需要联网。学习记录默认存到本机，换设备前请同步或导出备份。'),
    row(ref(urls.annual,'省教育厅 2026 科目表 · 附件 2 第 7 行'),ref(urls.common+'#page=2','公共课考试纲要'),ref(urls.profile+'#page=49','专业考试试行纲要'),ref(urls.guide,'2026 招生简章')),
    row(ref('media/handbook.pdf','教材 PDF'),ref('使用说明.html','使用说明与备份')))];
}

// A visible question is not proof of attention. Only accumulate wall time while
// the question stays on screen. Never use it to inflate a score or pause a test.
let timeEntry=null;
function collectTime(now=Date.now()){
 const data=timeEntry;
 if(!data||data.r!==db.current){timeEntry=null;return false}
 const {r,id}=data;
 const until=Math.min(now,r.limit?r.start+r.limit*60000:Number.MAX_SAFE_INTEGER);
 const credit=Math.max(0,until-Math.max(data.since,r.start));
 data.since=Math.max(data.since,now);
 if(!credit)return false;
 r.spent??={};
 const used=Object.values(r.spent).reduce((a,b)=>a+b,0);
 const real=Math.min(credit,Math.max(0,until-r.start-used));
 if(real)r.spent[id]=(r.spent[id]||0)+real;
 return real>0;
}
function syncTime(){
 const r=db.current;
 const k=isExam()&&nowPage()==='run'&&r&&r.mode!=='paperlog'&&document.visibilityState!=='hidden'?r.ids[r.pos]:null;
 if(timeEntry&&timeEntry.r===r&&k===timeEntry.id)return;
 const changed=collectTime();
 timeEntry=k?{id:k,since:Date.now(),r}:null;
 if(changed)save();
}
function watchTime(){
 const record=()=>{if(collectTime())save()};
 window.addEventListener('pagehide',()=>{record();timeEntry=null});
 window.addEventListener('pageshow',syncTime);

 document.addEventListener('visibilitychange',syncTime);
 setInterval(()=>{if(timeEntry)record()},15000);
 syncTime();
}
window.addEventListener('hashchange',syncTime,true);
const visibleTime=ms=>ms<1000?'不足 1 秒':fmtTime(Math.floor(ms/1000));
function timePanel(r){
 if(!r.spent||!Object.keys(r.spent).length||r.ids.length<2)return null;
 const entries=r.ids.map((k,i)=>({k,i,t:r.spent[k]||0})).filter(x=>x.t>0).sort((a,b)=>b.t-a.t);
 if(!entries.length)return null;
 const high=entries[0],sum=entries.reduce((n,a)=>n+a.t,0),total=r.end-r.start;
 return box('ex-pane ex-over-time',info('用时回顾','只统计答题页可见时长。暂离、切到后台和关页不计入单题，限时仍会继续。'),
  chips(tag('全程 '+visibleTime(total),'blue'),tag('在题页 '+visibleTime(sum)),tag('用时最多 · 第 '+(high.i+1)+' 题')),
  box('ex-clocks',entries.slice(0,3).map(({k,i,t})=>{
    const m=mark(r,k);
    return to('report/'+r.id+'/'+i,[span('ex-index',dual(i+1)),box('ex-grow',strong(bank[k].topic),box('ex-progress',h('i',{style:'width:'+Math.max(2,100*t/high.t)+'%;background:'+(r.flags[k]||!['pending','pass'].includes(m.flag)?'#cb7226':'#2459ef')}))),
      span('ex-count',visibleTime(t)),ic('arrow')],'ex-clock-link');
  })),note(visibleTime(sum)===visibleTime(total)?'阅读文章、检查原稿和交卷确认的时间均算在当前题。':'阅读、复查和交卷确认也会计入当前题。切到 WPS 或编辑器的用时不会分摊到题目。'));
}
function pairedReport(r,other){
 if(!other||!own(papers,other))return null;
 const t=papers[other],before=db.history.find(h=>h.end<=r.start&&h.id!==r.id&&h.ids.length===t.ids.length&&h.ids.every((v,i)=>v===t.ids[i])&&h.title===t.title);
 if(!before||!r.ids.every((k,i)=>bank[k].g===bank[before.ids[i]].g))return null;
 const out={again:[],lost:[],gain:[],both:[],waiting:[]};
 const solid=(run,k)=>mark(run,k).flag==='pass'&&!run.flags[k];
 r.ids.forEach((k,i)=>{
  const past=before.ids[i],a=solid(before,past),b=solid(r,k);
  const wait=mark(before,past).flag==='pending'||mark(r,k).flag==='pending';
  out[wait?'waiting':a?(b?'both':'lost'):(b?'gain':'again')].push({i,k,past});
 });
 const tags=[['again','两卷都需补'],['lost','换题后需补'],['gain','这次做对'],['both','两卷都通过'],['waiting','待核对']];
 const lines=([code,label])=>out[code].length?detail(label+'　'+out[code].length+' 组',out[code].map(({k,past,i})=>{
    const outcome=(one,j)=>one.flags[j]?'存疑':mark(one,j).label;
    return box('ex-paired-detail',box('ex-grow',strong((i+1)+'　'+bank[k].topic),note(areas[bank[k].z]+' · '+outcome(before,past)+' → '+outcome(r,k))),
     row(to('report/'+before.id+'/'+i,'上次原稿','ex-under'),to('report/'+r.id+'/'+i,'本次原稿','ex-under')));
 })):null;
 return box('ex-pane ex-paired',info('换题后，还能做对吗？','对照 '+stamp(before.end).slice(0,10)+' 的「'+before.title+'」。两卷按同一组考点对齐。'),
  box('ex-pair-summary',tags.slice(0,4).map(([code,t])=>box('ex-pair-count '+code,strong(out[code].length),span('',t)))),
  note('答对但存疑也列入需补。未完成核对的题单列，不计为失分。包含自评的题按各次确认结果对照。'),
  tags.map(lines));
}

// A / B timed rehearsals share the existing immutable question IDs and the local notebook.
const formGuides={
 m:['高数','先把能直接拿到的分写全','填空按题目要求只写结果。解答题写出依据、中间计算与结论，交卷后分步核对。','map/math'],
 e:['英语','给阅读和写作留出完整时间','先读题再定位原文。简答不超过三个英文单词，段落翻译和应用文按原稿核分。','map/english'],
 b:['计基','看清单选、多选和单位','多选题需完全符合答案。进制、存储量和电子表格题请按题干给定的格式填写。','map/computer_basics'],
 p:['专业','C 语言、计算机网络与数据库各 100 分','代码题按笔试作答，写全必要的声明与条件。网络计算写清单位。数据库围绕 SQL，交卷后可回分项题上机验证。','paper/labA'],
 s:['技能','把每一步操作和核验方法写清楚','本卷用书面题练网页制作和办公应用。写清选择器、公式、操作步骤或预期结果。另做上机练习，检查作品是否真的符合要求。','paper/skillA']
};
const slotScore=u=>!u.r?'— / '+u.p.max:u.t.pending?'待核 '+u.t.pending+' 题':u.t.earned+' / '+u.p.max;
const jumpCheck=u=>'report/'+u.r.id+(u.pendingIndex>=0?'/'+u.pendingIndex:'');
const firstMark=(r,k)=>mark(r,k).flag==='pending'?'待核':mark(r,k).points+' / '+mark(r,k).max+(r.flags[k]?' · 存疑':'');
function mockTabs(key){
 return h('nav',{class:'mk-tabs','aria-label':'切换模拟轮次'},[['a','第一轮 A'],['b','第二轮 B'],['c','第三轮 C'],['d','第四轮 D'],['pair','两轮对照']].map(([v,label])=>to(v==='pair'?(key==='pair'?'contrast':'contrast/'+defaultCompare(key)):'mock/'+v,label,key===v?'active':'',{'aria-current':key===v?'page':null})));
}
function mockTop(key,title,sub){
 return box('mk-header',heading(title,sub),mockTabs(key));
}
function mockIntro(){
 const x=suggestRound();
 const n=x.form.toUpperCase();
 return to('mock/'+x.form,[span('mk-symbol',ic('bars')),box('ex-grow',strong('五场模拟 · '+n+' 卷'),note(x.phase===3?'查看首考结果和两轮对照':x.unmarked?'还有 '+x.unmarked+' 道主观题待核对':'按科计时，交卷后按给分点逐项复盘')),span('mk-intro-end',x.submitted+' / 5 场',ic('go'))],'mk-intro');
}
function mockCall(round){
 const {todo:u,check:v,active:t,form}=round;
 if(t)return ['继续作答',t.p.name+' · 倒计时仍在继续。','run','回到答题卡'];
 if(v)return ['先核对原稿',v.p.name+'还有 '+v.t.pending+' 道待核题。按实际写出的步骤给分。',jumpCheck(v),'去核对'];
 if(!u)return ['五场已核完','首考总分已出。现在可以回看丢分最多的题，和另一轮对照。','contrast/'+defaultCompare(form),'查看两轮对照'];
 if(!round.submitted)return [form==='a'?'先做一场，摸清起点':'换一套题，再独立做一轮','每场单独计时，可以分天完成。看完题型和用时再开始。','brief/'+u.p.id,'查看高数卷'];
 return ['下一场 · '+u.p.name,'这场有 '+u.p.ids.length+' 道题，预留 '+u.p.min+' 分钟。也可以按自己的安排选考。','brief/'+u.p.id,'查看卷面安排'];
}
function mockHero(round){
 const [title,hint,url,action]=mockCall(round),total=round.total;
 return box('mk-hero',box('mk-hero-info',
   span('mk-overline',ic('clock'),round.form.toUpperCase()+' 卷　/　'+(round.submitted-round.pending)+' 场已核完'),
   h('h2','',title),h('p','',hint),nextLink(url,action,'bright')),
   box('mk-summary',span('mk-small',total===null?'首考进度':'本轮首考总分'),box('mk-stat',strong(total??round.submitted),total===null?' / 5 场':' / 740 分'),
    box('mk-steps',round.slots.map(({p,r,t,live})=>span(r?t.pending?'review':'done':live?'working':'',h('i',''),formGuides[p.subject][0]))),
    span('mk-footnote',total===null?round.unmarked?round.unmarked+' 题待核对，暂不合计。':'交齐五场并核完后显示总分。':'自动判分 '+round.auto+'　·　原稿自评 '+round.manual)));
}
function mockSlot(u,i){
 const {p,t,r,live,trials}=u;
 const state=live?r?'重做中':'作答中':!r?'未开考':t.pending?'待核对':'已核完';
 const status=live?'blue':t?.pending?'hot':r?'ok':'';
 const action=live?nextLink('run','继续','primary small'):!r?nextLink('brief/'+p.id,'看试卷','line small'):
    nextLink(jumpCheck(u),t.pending?'核对':'复盘',t.pending?'primary small':'line small');
 return box('mk-row',span('mk-index',dual(i+1)),box('mk-name',to('brief/'+p.id,p.name),C.knownBefore(p,r)&&span('st-known','已接触同卷'),note(p.ids.length+' 题　·　'+p.min+' 分钟　·　'+p.max+' 分')),tag(state,status),
   box('mk-result',strong(slotScore(u)),trials>1&&note('首次 · 已做 '+trials+' 次')),box('mk-action',r&&to('brief/'+p.id,'安排','ex-under'),action));
}
function mockQueue(round,s){
 const list=C.priorities(round,s),unresolved=list.filter(t=>t.action!=='later');
 if(!list.length)return round.submitted?box('mk-notice',ic('check'),round.unmarked?'核完剩余的题，失分项会加入复习。':'已核的题目前没有失分或存疑。'):null;
 const focus=unresolved.slice(0,5);
 function line(t){
  return box('mk-loss',box('ex-grow',chips(tag(t.p.name),t.again&&tag('多次未过','hot'),t.r.flags[t.k]&&tag('存疑','hot'),tag(t.action==='later'?dateStr(t.when)+' 复习':t.action==='wrong'?'待订正':'已到期','blue')),
   strong(t.q.topic),note('首考第 '+(t.i+1)+' 题 · '+(t.lost?'少得 '+t.lost+' 分':'得分但存疑'))),
   row(to('report/'+t.r.id+'/'+t.i,'看原稿','ex-under'),to('#/lesson/'+t.q.u+'/first','回课堂','ex-under'),
   t.action!=='later'&&bt('练一题',()=>start([t.variant],t.q.topic+' · 同组复测','retest'),'line small')));
 }
 return [info('先补哪几题','先看仍未过和已到期的题，同一状态优先多次未过、失分较多的考点。首考分数保留。',focus.length>0&&bt('复测前 '+focus.length+' 组',()=>start(focus.map(v=>v.variant),'五场模拟 '+round.form.toUpperCase()+' · 重点复测','retest'),'primary small')),
  box('ex-pane mk-losses',focus.length?focus.map(line):note('需要立即订正的题已处理。到期后在今日复习再独立试一次。'),
    list.length>focus.length&&detail('其余 '+(list.length-focus.length)+' 处失分或存疑',list.slice(focus.length).map(line)))];
}
function mockPage(key,s){
 const x=C.roundInfo(key);
 return [mockTop(x.form,'五场模拟','辽宁专升本 · 计算机组 · 自编训练'),db.current&&!x.active&&resumePanel(s),mockHero(x),
   info('本轮试卷','只取每场第一次交卷的成绩。重做另存，可在成绩记录查看。',to('guide','考纲说明 ›','ex-under')),
   box('mk-rows',x.slots.map(mockSlot)),skillBanner(x),
   writtenLink(),to('sheets/'+x.form,[span('mk-symbol',ic('page')),box('ex-grow',strong('纸上做完，回填答题卡'),note('纸笔成绩单列。失分、漏答和存疑题都能再练。')),span('mk-intro-end','纸卷录入',ic('go'))],'mk-intro'),to('workshop/'+labSide(x.form),[span('mk-symbol',ic('check')),box('ex-grow',strong('另外练一次上机实操'),note('制作网页和 WPS 文件，在本机检查成品。')),span('mk-intro-end','实操 '+labSide(x.form).toUpperCase(),ic('go'))],'mk-intro'),mockQueue(x,s),
   box('ex-pane v4-uncovered',h('h2','','整卷之外，再查两课'),note('本轮 179 题对应 68 课里的 66 课。运算基础和基本句型没有单独设题，不要只靠整卷判断这两课。每课可先做两道独立题，再等七日新题开放。'),
    row(to('unit/10','高数 · 运算基础','ex-btn line small'),to('unit/24','英语 · 基本句型','ex-btn line small'))),
   box('ex-pane mk-source',h('h2','','纸上练习与核分'),note('每轮 179 题，五场合计 740 分。题型和各题分值由本站编排。公共课时长参照 2026 年安排，专业综合 150 分钟、技能 60 分钟为训练建议。2027 年以当年文件为准。'),
    note('纸卷成绩不计入站内首考。只打印本轮对应页，避免提前看到下一轮的新题。技能卷按书面步骤给分，另需真实上机操作。'),
    row(to('sheets/'+x.form,'按场次取卷与答题卡'),!db.current&&detail('核对本轮答案',x.slots.map(({p})=>to('answers/'+p.id,p.name,'ex-under v4-answer-link')),note('打开后会标记此卷已看答案。想保留自测机会，请先做卷。')),to('papers','分项练习卷 ›')))];
}
function briefPage(code,s){
 if(!own(C.forms,code))return [heading('找不到这份模拟卷'),nextLink('mock/a','选择试卷','primary')];
 const p=C.forms[code],x=C.roundInfo(p.form),u=x.slots.find(v=>v.p.id===code);
 const [,title,hint]=formGuides[p.subject];
 const manual=p.ids.filter(k=>bank[k].rules).reduce((n,k)=>n+bank[k].pts,0);
 const closed=h('input',{type:'checkbox',name:'closedBook'});
 const seen=h('input',{type:'checkbox',name:'paperSeen',checked:!!db.declaredRead?.[code],disabled:!!db.declaredRead?.[code]});
 const enter=()=>{
   if(db.current)return nav('run');
   if(seen.checked)C.noteExposure(code,'declaredRead');
   const r=C.beginForm(code);if(r){if(closed.checked){r.closedBook=true;save()}nav('run')}
 };
 return [to('mock/'+p.form,[ic('back'),'本轮五场'],'ex-back'),heading(p.title,'本站自编 · 独立限时 · 提交后分析'),db.current&&resumePanel(s),
  box('ex-pane mk-brief',box('mk-brief-main',chips(tag(p.ids.length+' 题','blue'),tag(p.min+' 分钟','blue'),tag(p.max+' 分','blue')),
    h('h2','',title),h('p','',hint),
    note('自动判分 '+(p.max-manual)+' 分'+(manual?'，按原稿自评 '+manual+' 分':'')+'。未答记 0 分。存疑题即使得分也将安排复测。'),
    contactHint(p,u.r,true),
    p.subject==='s'&&to('workshop/'+labSide(p.form),'下载素材与核对上机成品 ›','ex-under'),
    u.r&&box('mk-notice',ic('page'),'首考'+(u.t.pending?'还需核对 '+u.t.pending+' 题':' '+slotScore(u)+' 分')+'，重做不替换首考。',to(jumpCheck(u),u.t.pending?'接着核分':'查看首考','ex-under'))),
   box('mk-start',strong('准备好再开始'),note('首次点开始后倒计时。离开页面仍计时，时间用完自动交卷。只能同时作答一份，请保持在同一个浏览器标签页。'),
    !db.current&&!u.r&&h('label','ex-check v4-check',seen,span('','我已在别处看过这份卷或答案',note('可选。开始计时后保留标记，分数照常记录。'))),
    !db.current&&h('label','ex-check v4-check',closed,span('','本场闭卷，独立作答',note('可选。首次作答的非选择题核满分且无存疑时，计作独立新题证据。'))),
    !db.current?bt([ic('play'),u.r?'重新计时练习':'开始计时'],enter,'primary full'):nextLink('run',u.live?'继续这场':'完成上一份','primary full'),
    !u.live&&to('print/'+code,[ic('print'),'查看空白纸卷'],'ex-btn line full'),row(bookletLink(code,true),to('sheets/'+p.form,'录入纸卷 ›','ex-under')),note('预览会标记已看卷。想保留第一次自测，请只打开答题卡。'))),
   info('时间怎么分配','各部分共用一个倒计时，可以来回切换。下表为建议用时。'),
   box('mk-parts',p.parts.map(t=>box('mk-part',span('mk-num',t.count===1?'第 '+(t.start+1)+' 题':(t.start+1)+'–'+(t.start+t.count)+' 题'),strong(t.name),span('',t.count+' × '+t.pts+' 分'),span('',t.minutes+' 分钟')))),
   note((p.subject==='p'||p.subject==='s'?'本场时长为自定练习值。':'本场时长参照 2026 年公共课安排。')+'题型、题量和分值分配用于自测，2027 年安排请看当年通知。')];
}

function mockReport(r,s){
 const p=C.forms[r.form],round=C.roundInfo(p.form),u=round.slots.find(t=>t.p===p);
 const sections=C.sections(r);
 const slow=sections.filter(v=>v.minutesUsed>v.minutes).sort((a,b)=>b.minutesUsed-b.minutes-(a.minutesUsed-a.minutes));
 const weak=sections.filter(v=>!v.totals.pending&&v.totals.earned<v.totals.max).sort((a,b)=>(b.totals.max-b.totals.earned)-(a.totals.max-a.totals.earned));
 const link=p.subject==='s'?'workshop/'+labSide(p.form):formGuides[p.subject][3];
 const skill=p.subject==='s';
 return [box('mk-report-line',box('ex-grow',strong(u.r.id===r.id?'本次为首考':'本次为重做，首考成绩保留'),note(p.form.toUpperCase()+' 卷已交 '+round.submitted+' / 5 场'+(round.total!==null?' · 首考总分 '+round.total+' / 740':round.unmarked?' · 待核 '+round.unmarked+' 题':' · 五场核完后计总分'))),
   row(to('mock/'+p.form,'本轮五场','ex-btn line small'),to('contrast/'+defaultCompare(p.form),'两轮对照','ex-under'))),
  info('分段复盘','在题页用时只统计网页可见时的停留。离开也会消耗整场时间。'),
  box('ex-pane mk-report',weak.length>0&&h('p','',strong('先补「'+weak[0].name+'」'),'，这部分少得 '+(weak[0].totals.max-weak[0].totals.earned)+' 分。',to('report/'+r.id+'/'+(weak[0].start+weak[0].ids.findIndex(k=>mark(r,k).flag!=='pass')),' 看第一处失分 ›','ex-under')),
    slow.length>0&&note('「'+slow[0].name+'」比建议多用了约 '+Math.ceil(slow[0].minutesUsed-slow[0].minutes)+' 分钟。下次遇到卡题先存疑，留出后面题目的时间。'),
    sections.map(t=>to('report/'+r.id+'/'+t.start,[box('ex-grow',strong(t.name),note((t.start+1)+(t.count>1?'–'+(t.start+t.count):'')+' 题 · '+t.totals.blank+' 题未答')),
      box('mk-part-time',note('建议 '+t.minutes+' 分钟'),strong(t.minutesUsed?visibleTime(t.minutesUsed*60000):'无停留记录')),
      span('mk-points',t.totals.pending?'待核 '+t.totals.pending+' 题':t.totals.earned+' / '+t.totals.max+' 分'),ic('go')],'mk-part-link')),
    row(to(link,skill?'另练网页与办公操作 ›':p.subject==='p'?'另练 C 与 SQL 上机题 ›':'回分项训练 ›','ex-under'),to('mock/'+p.form,'查看首考订正建议 ›','ex-under')))];
}
function contactHint(p,r,brief=false){
 const reasons=C.priorContact(p,r);
 if(!reasons.length)return null;
 const onlyClick=reasons.length===1&&reasons[0].includes('PDF');
 return box('mk-notice v4-evidence',ic('note'),box('ex-grow',strong(onlyClick?'曾请求本卷 PDF':brief?'开考前有同卷记录':'本场开始前已接触同卷'),
   note(reasons.join('、')+'。'+(onlyClick?'无法确认是否阅读。':'')+'保留首考分数，隔天对照时单独标明。')));
}
function pairPanel(a,b){
 const result=C.comparable(a,b),pair=result.rows.filter(t=>t.verdict!==0);
 const issues=['尚未交齐','先核对原稿','有同卷记录',(''+b.form.toUpperCase()+' 卷开考较早'),'同日连做','隔天可对照'];
 const explain=[(''+a.form.toUpperCase()+'、'+b.form.toUpperCase()+' 卷都交齐后再判断。'),'先按保留的原稿核完自评分。','开考前有查看、登记或同题记录。',(''+b.form.toUpperCase()+' 卷开始时 '+a.form.toUpperCase()+' 卷尚未完成。'),'同一天练两套，可能还记得刚用过的解题方法。',('两场都核完，'+b.form.toUpperCase()+' 卷在 '+a.form.toUpperCase()+' 卷交完次日或更晚开始，站内未记录提前看卷。')];
 const diff=n=>n>0?'多得 '+n+' 分':n<0?'少得 '+Math.abs(n)+' 分':'得分相同';
 const word=result.n?result.n+' 场可做隔天对照':'暂时没有适合隔天对照的场次';
 const headline=result.n?'同场合计 '+result.max+(' 分，'+a.form.toUpperCase()+' 卷得 ')+result.left+(' 分，'+b.form.toUpperCase()+' 卷得 ')+result.right+(' 分。'+b.form.toUpperCase()+' 卷')+diff(result.delta)+'。':!pair.length?('建议先做一场 '+a.form.toUpperCase()+' 卷，核分并订正，隔天再独立做同科 '+b.form.toUpperCase()+' 卷。'):'原分数保留在下表。核完待评原稿后会重新判断。';
 const details=result.rows.map(({left:l,right:r,verdict:v})=>{
   let why=explain[v];
   if(v===2)why=[l,r].map(x=>{const seen=C.priorContact(x.p,x.r);return seen.length?x.p.form.toUpperCase()+' 卷'+seen.join('、'):''}).filter(Boolean).join('，')+'。';
   if(v===2&&why.includes('PDF'))why+='点击链接不代表已阅读。';
   const check=[l,r].find(x=>x.r&&x.t.pending),target=[l,r].find(x=>!x.r);
   return box('v4-pair-row',box('ex-grow',strong(l.p.name),note(why)),box('v4-pair-side',tag(issues[v],v===5?'ok':v===1?'hot':''),check?to(jumpCheck(check),'去核分','ex-under'):target?to('brief/'+target.p.id,'看 '+target.p.form.toUpperCase()+' 卷安排','ex-under'):null));
 });
 return box('ex-pane v4-pair',span('ex-kicker',ic('calendar'),'隔天对照'),h('h2','',word),h('p','',headline),
    detail('查看 5 场判断依据',details,note('按北京时间的日期比较，未要求相隔满 24 小时。站内记录未覆盖自行打开的文件、其他设备和旧版预览。两套练习难度有差别，分差仅供复盘。')));
}

function contrastPage(s,path,step){
 const letter=p1Round.includes(path)?path:'a',other=p1Round.includes(step)&&step!==letter?step:letter==='b'?'c':'b';
 const a=C.roundInfo(letter),b=C.roundInfo(other),paired=a.slots.filter((u,i)=>u.r&&b.slots[i].r).length;
 const g=C.comparison(a,b);
 const diff=(v,w)=>w>v?'+'+(w-v):w===v?'持平':'−'+(v-w);
 const both=a.total!==null&&b.total!==null;
 const details=[['again','两轮都要补','两轮都存在失分或存疑。'],['lost',(''+b.form.toUpperCase()+' 卷需回看'),(''+a.form.toUpperCase()+' 卷通过，'+b.form.toUpperCase()+' 卷失分或存疑。')],['gain',(''+b.form.toUpperCase()+' 卷已通过'),(''+a.form.toUpperCase()+' 卷有失分或存疑，'+b.form.toUpperCase()+' 卷拿满且没有存疑。')],['waiting','待核原稿','至少一份原稿还没核完，暂不判断。'],['both','两轮都通过','两轮都拿满且无存疑。']];
 function items([key,title,desc]){
  const list=g[key];
  if(!list.length)return null;
  const opts=[...new Set(list.map(v=>v.a.p.subject))].map(c=>[c,C.forms[c+'a'].name]);
  const filter=select(title+'科目',[['','全部科目'],...opts],'');
  const wrap=box('mk-pair-list');
  const refresh=()=>{
   const subset=list.filter(v=>!filter.value||v.a.p.subject===filter.value);
   wrap.replaceChildren(note(desc+'　共 '+subset.length+' 组。'),...subset.map(v=>box('mk-pair',box('ex-grow',note(v.a.p.name+' · 第 '+(v.i+1)+' 题'),strong(bank[v.ak].topic)),
    row(to('report/'+v.a.r.id+'/'+v.i,(''+a.form.toUpperCase()+'　')+firstMark(v.a.r,v.ak),'ex-under'),to('report/'+v.b.r.id+'/'+v.i,(''+b.form.toUpperCase()+'　')+firstMark(v.b.r,v.bk),'ex-under'),
    ['again','lost'].includes(key)&&bt('再练',()=>start([next(bank[v.bk].g,s)],bank[v.bk].topic+' · 复测','retest'),'line small')))));
  };
  filter.onchange=refresh;
  const node=detail([title,'　',strong(list.length+' 组')],filter,wrap);
  node.addEventListener('toggle',()=>{if(node.open&&!wrap.childElementCount)refresh()});
  return node;
 }
 return [mockTop('pair','两轮对照','任选两轮，按同一场的首考成绩对照。'),roundPicker(a,b),db.current&&resumePanel(s),
  pairPanel(a,b),box('ex-pane mk-compare',info('每场得分','已有 '+paired+(' / 5 场可对照原始分数。下表含同日和已接触的卷，差值为 '+b.form.toUpperCase()+' 减 '+a.form.toUpperCase()+'，两卷难度可能不同。')),
    table(['场次',(''+a.form.toUpperCase()+' 卷首考'),(''+b.form.toUpperCase()+' 卷首考'),'差值'],[...a.slots.map((u,i)=>{
     const v=b.slots[i];const cell=x=>to(x.r?jumpCheck(x):'brief/'+x.p.id,x.r?slotScore(x)+(C.knownBefore(x.p,x.r)?' · 曾见':''):x.live?'进行中':'未开考','ex-under');
     return [span('mk-chart-name',span('mk-wide',u.p.name),span('mk-short',formGuides[u.p.subject][0])),cell(u),cell(v),u.r&&v.r&&!u.t.pending&&!v.t.pending?diff(u.t.earned,v.t.earned):'—'];
    }),[strong('合计'),strong(a.total===null?'未齐':a.total+' / 740'),strong(b.total===null?'未齐':b.total+' / 740'),strong(both?diff(a.total,b.total):'—')]]),
    note('每一轮都需交齐五场并核完原稿才合计。单击表中的分数打开初次作答，核对后这里会更新。')),
   mixCompare(a,b),!paired?empty('先完成同一场的两套试卷',('例如，做完高数 '+a.form.toUpperCase()+' 卷并订正，隔天再独立做高数 '+b.form.toUpperCase()+' 卷。'),'mock/'+a.form,'查看前一轮'):
    [info('按考点对照',('只比较已交齐 '+a.form.toUpperCase()+'、'+b.form.toUpperCase()+' 的场次。存疑的题仍要复测，单次通过不能说明已经掌握。')),
    box('ex-pane mk-compare',details.map(items))]];
}
function mockPace(r){
 const p=C.forms[r.form],q=bank[r.ids[r.pos]],t=p.parts[q.section];
 const selector=select('跳到题型',p.parts.map((x,i)=>[i,(x.start+1)+(x.count>1?'–'+(x.start+x.count):'')+'　'+x.name]),q.section);
 selector.onchange=()=>switchPos(r,p.parts[Number(selector.value)].start);
 const live=h('span',{'data-mk-budget':'',class:'mk-time'});
 const line=box('mk-pace',selector,live);
 paintBudget(r,live);return line;
}
function paintBudget(r,el){
 if(!r.form||!el)return;
 const q=bank[r.ids[r.pos]],part=C.forms[r.form].parts[q.section];
 const active=timeEntry&&timeEntry.r===r&&timeEntry.id===q.id?Math.max(0,Date.now()-timeEntry.since):0;
 const n=(r.ids.slice(part.start,part.start+part.count).reduce((t,k)=>t+(r.spent?.[k]||0),0)+active)/60000;
 const value='本段已用 '+Math.floor(n)+' / 建议 '+part.minutes+' 分钟';
 if(el.textContent!==value)el.textContent=value;
 el.classList.toggle('over',n>part.minutes);
}
function jumpTools(r,close){
 const buttons=[['跳到未答',k=>!answered(bank[k],r.a[k])],['跳到存疑',k=>r.flags[k]]];
 const msg=h('span',{role:'status','aria-live':'polite',class:'mk-jump-status'});
 return box('mk-jumps',buttons.map(([label,match])=>bt(label,()=>{
  if(db.current!==r||expired())return;
  for(let n=1;n<r.ids.length;n++){
   const j=(r.pos+n)%r.ids.length;
   if(match(r.ids[j])){if(close)close();switchPos(r,j);return}
  }
  msg.textContent=match(r.ids[r.pos])?'当前已是唯一'+label.slice(2)+'的题':'没有'+label.slice(2)+'的题';
 },'line small')),msg);
}

function setReading(frame,mode){
 const big=mode==='big',collapsed=mode==='closed';
 frame.setAttribute('data-mode',mode);
 const toggle=frame.querySelector('[data-fold]'),expand=frame.querySelector('[data-expand]');
 toggle.setAttribute('aria-expanded',String(!collapsed));toggle.textContent=collapsed?'显示原文':'只看题目';
 expand.textContent=big?'恢复阅读区':'放大阅读';expand.hidden=collapsed;
 frame.querySelector('.ex-passage').hidden=collapsed;
}
function readerView(q,r){
 const article=activeArticle(q,r);
 article.setAttribute('id','mk-passage');article.setAttribute('tabindex','0');
 article.setAttribute('aria-label','阅读原文 · '+passages[q.passage].title);
 const frame=box('mk-reader',box('mk-reading-head',
   span('mk-passage-no','阅读 '+q.passage[1]),
   bt('放大阅读',()=>setReading(frame,frame.dataset.mode==='big'?'normal':'big'),'line small',{'data-expand':'','aria-controls':'mk-passage'}),
   bt('只看题目',()=>setReading(frame,frame.dataset.mode==='closed'?'normal':'closed'),'line small',{'data-fold':'','aria-controls':'mk-passage','aria-expanded':'true'})),article);
 setReading(frame,'normal');return frame;
}

const projects=[['wform','表单与提交','HTML'],['wlayout','响应式页面','HTML + CSS'],['wwp','长文档与目录','DOCX'],['wsheet','公式、汇总与筛选','XLSX'],['wshow','动画与导航','PPTX']];
function artifactPanel(q){
 const ext=window.OfficeCheck.extension(q);
 if(!ext)return null;
 const slot=h('div',{class:'mk-evidence','aria-live':'polite'});
 const picker=h('input',{class:'ex-sr',type:'file',accept:'.'+ext,'aria-label':'选择本题 '+ext.toUpperCase()+' 成品',tabindex:'-1',autocomplete:'off'});
 const choose=bt([ic('page'),'选择 .'+ext+' 副本'],()=>picker.click(),'line small');
 const clear=bt('清除本次检查',()=>{slot.replaceChildren();clear.hidden=true;picker.value='';choose.focus()},'subtle small',{hidden:true});
 picker.addEventListener('change',async()=>{
  const file=picker.files?.[0];if(!file)return;
  choose.disabled=true;clear.hidden=true;picker.value='';
  slot.replaceChildren(note('正在读取文档结构…'));
  try{
   const res=await window.OfficeCheck.inspect(q,file);if(!slot.isConnected)return;
   const lines=res.items.map(entry=>box('mk-proof-row',tag(entry.ok?'找到线索':'请核对',entry.ok?'ok':'hot'),box('ex-grow',strong(entry.label),note(entry.detail))));
   slot.replaceChildren(h('h3','','本地检查 · 找到 '+res.found+' / '+res.total+' 项线索'),...lines,box('mk-todo',strong('接下来亲自核对'),note(res.manual)));
  }catch(e){slot.replaceChildren(h('p',{class:'mk-issue',role:'alert'},e.message||'这份文件暂不能读取。请按步骤人工核对。'))}
  finally{choose.disabled=false;clear.hidden=false}
 });
 return box('mk-artifact',h('h3','',ic('page'),'用成品核对'),note('只在本页读取所选副本的结构，最大 16 MB。不会运行宏、公式或动画，也不会把文件写入学习记录。'),row(picker,choose,clear),slot,
  note('检测结果仅供核对，不改变分数。软件保存方式或等价做法不同都可能影响识别。离开本页后结果消失。'));
}
function workshopPeek(q,...parts){
 const panel=detail(...parts);
 const remember=()=>{if(panel.open&&!db.current)C.noteSet([q.id])};
 panel.addEventListener('toggle',remember);
 panel.addEventListener('click',e=>{if(e.target.closest('summary')&&!panel.open&&!e.defaultPrevented&&!db.current)C.noteSet([q.id])});
 return panel;
}
function workshopPage(key,s){
 const letter=key==='b'?'b':'a',upper=letter.toUpperCase(),ids=projects.map(([g])=>g+letter);
 const rounds=ids.map(k=>db.history.find(r=>r.mode!=='station'&&r.ids.includes(k)));
 const done=rounds.filter((r,i)=>r&&r.performed[ids[i]]&&mark(r,ids[i]).flag==='pass').length;
 return [box('mk-header',heading('上机实操','网页制作与 WPS 办公 · 用自己的作品核对'),
   h('nav',{class:'mk-tabs','aria-label':'选择实操组'},['a','b'].map(k=>to('workshop/'+k,'实操 '+k.toUpperCase(),k===letter?'active':'',{'aria-current':k===letter?'page':null})))),
  db.current&&resumePanel(s),
  box('p0-highlight',box('ex-grow',strong('需要像考试一样做一遍？'),note('60 分钟交五项成品。网页按实际排布检查，办公题交可编辑副本，成绩单独保存。')),nextLink('station/'+letter,'进入限时上机','primary')),
  box('ex-pane mk-work-intro',box('ex-grow',chips(tag('本组 5 项','blue'),tag('最近自评通过 '+done+' 项','ok')),h('h2','','先做成品，再查漏项'),
    note('在电脑上用自己的编辑器和 WPS 操作。网页题可预览临界宽度，办公题请另存可编辑副本。下面直接自检不记成绩。要保存练习记录，请进入单项或整组练习，写下实际操作，再交卷自评。')),
    bt([ic('play'),'练整组 '+upper],()=>start(ids,'上机实操 '+upper+' · 五项作品','practice'),'primary')),
  info('选一项动手做','取自技能专项训练。不限时，与五场模拟的书面成绩分开记录。',to('mock/'+letter,'返回五场模拟 ›','ex-under')),
  box('mk-rows',projects.map(([g,name,ext],i)=>{
   const q=bank[g+letter],r=rounds[i],k=q.id,m=r&&mark(r,k),checkFile=q.files&&!db.current;
   return box('mk-task',box('mk-task-head',span('mk-index',dual(i+1)),box('ex-grow',strong(name),note(ext+'　·　'+(m?m.label+(r.performed[k]?' · 已勾选实操':''):'尚未提交作品说明'))),
    row(r&&to('report/'+r.id+'/'+r.ids.indexOf(k),'上次原稿','ex-under'),bt('单项练习',()=>start([k],name+' · 实操 '+upper,'practice'),'line small'))),
    !db.current&&workshopPeek(q,q.files?'看任务、取素材与检查成品':'看任务与验收要求',prompt(q),q.preview&&note('点“单项练习”后可输入自己的 HTML，选择不同宽度预览。'),
      row(to('#/lesson/'+q.u+'/first','回课堂练基础 ›','ex-under')),checkFile&&artifactPanel(q)));
  })),
  note('文件检查兼容常见的 .docx、.xlsx、.pptx 结构。若保存为 .wps、.et、.dps 等格式，先在 WPS 另存一份对应副本。加密文件、宏文件及旧格式请人工核对。'),
  db.current&&note('正在作答时，自检入口暂时收起。交卷后可以在对应题目的解析页检查。')];
}

const soloLabels={new:'未独立写',repair:'待订正',first:'首次通过',due:'到期再写',spaced:'隔天通过',pending:'待核原稿'};
const wrData=window.WRITTEN_CONTENT||{groups:{},bank:{},sets:{}};
const wrGroups=Object.keys(wrData.groups);
function methodLink(g,side,label='看例题'){
 const q=bank[groups[g][side==='b'?1:0]];
 return to('method/'+g+'/'+side,label,'wr-learn',{'aria-label':q.topic+' · '+label});
}
function methodPage(g,side,s){
 const catalog=window.WRITTEN_METHODS||{};
 if(!own(catalog,g))return writtenPage('a',s);
 const variant=side==='b'?'b':'a',q=bank[groups[g][variant==='b'?1:0]];
 const v=catalog[g],qset=wrData.sets[q.wset],num=qset.ids.indexOf(q.id)+1;
 const back=to('written/'+variant,[ic('back'),'返回专业手写 · '+variant.toUpperCase()+' 套'],'ex-back');
 if(db.current)return [back,heading('先保留独立作答的机会','交卷后可查看例题讲解。当前的作答、计时和草稿都会继续保留。'),resumePanel(s)];
 const picture='written-diagrams/'+g+'-guide.svg';
 const graphic=['wrflow','wrer'].includes(g)?h('figure','wr-drawing',h('a',{href:picture,target:'_blank',rel:'noopener','aria-label':'放大例图'},h('img',{src:picture,alt:g==='wrflow'?'取桶和停止判断示例':'讲座报名的多对多关系'})),h('figcaption','','点击放大例图')):null;
 const follow=h('p',{role:'status',class:'wm-feedback','aria-live':'polite'},'选择一个答案，看看判断依据。');
 const choices=v.choices.map(([label,reply],i)=>{
   const name=String.fromCharCode(65+i);
   return h('button',{type:'button',class:'wm-choice','aria-pressed':'false',onclick:()=>{
    choices.forEach((button,j)=>{button.setAttribute('aria-pressed',String(i===j));button.classList.toggle('right',i===j&&i===v.correct);button.classList.toggle('retry',i===j&&i!==v.correct)});
    follow.className='wm-feedback '+(i===v.correct?'right':'retry');
    follow.replaceChildren(strong(i===v.correct?'判断正确。':'再想一步。'),document.createTextNode(reply));
   }},span('wm-letter',name),span('',label));
 });
 const go=bt(['合上例题，独立写',ic('go')],()=>start([q.id],q.src+' · '+q.topic,'practice'),'primary');
 return [back,box('wm-hub',
  box('wm-top',box('ex-grow',chips(areaTag(q.z),tag('方法短讲')),heading(q.topic,v.goal)),
    label('换个考点',h('select',{class:'wm-select','aria-label':'换个考点',onchange:e=>nav('method/'+e.target.value+'/'+variant)},
     ['c_language','database','network'].map(z=>h('optgroup',{label:areas[z]},wrGroups.filter(k=>bank[groups[k][0]].z===z).map(k=>h('option',{value:k,selected:k===g},bank[groups[k][0]].topic))))))),
  box('wm-layout',
   box('ex-pane wm-example',
     span('wm-eyebrow','用另一份材料学方法'),h('p','wm-scene',v.scene),h('pre','wr-code',v.material),graphic,
     h('ol','wm-steps',v.steps.map(([name,note],i)=>h('li','',span('wm-index',dual(i+1)),box('',h('h3','',name),h('p','',note))))),
     box('wm-trap',strong('容易丢分的地方'),h('p','',v.trap))),
   box('wm-side',box('ex-pane wm-check',
      span('wm-eyebrow','随堂检查 · 不计分'),h('h2','',v.ask),box('wm-choices',choices),follow),
    box('ex-pane wm-ready',h('h2','',qset.title+' · 第 '+num+' 题'),note('约 '+q.minutes+' 分钟。练习中收起讲解，交卷后对照原稿。'),
     go,row(to('#/lesson/'+q.u+'/first','回基础课','ex-under'),to('written/'+variant,'选其他题','ex-under')))))),
   note('短讲用的是另一份材料。随堂选择只在当前页反馈，不改错题本、已练题数和考试成绩。')];
}
function writtenLink(){
 return to('written',[span('mk-symbol',ic('page')),box('ex-grow',strong('专业手写 · 6 套闭卷练习'),note('画流程图、写 SQL、算网络题。可以只做一题，也能整套计时。')),span('mk-intro-end','按科选题',ic('go'))],'mk-intro wr-entry');
}
function writtenUnit(id,s){
 const lines=wrGroups.filter(g=>bank[groups[g][0]].u===id);
 return lines.length?box('ex-pane wr-unit',info('闭卷手写','补充题按原稿逐步自评。',to('written','整套练习 ›','ex-under')),lines.map(g=>{
 const item=groupRow(g,s,true);
 if(!db.current)item.querySelector('.ex-row')?.prepend(methodLink(g,bank[next(g,s)].side?'b':'a'));
 return item;
})):null;
}
function writtenBlocks(text){
 const out=box('wr-text'),lines=text.split('\n');
 const cells=l=>l.trim().slice(1,-1).split('|').map(s=>s.trim());
 for(let n=0;n<lines.length;){
   const ln=lines[n++];
   if(!ln.trim())continue;
   if(/^\s*\|.*\|\s*$/.test(ln)&&/^\s*\|[-:| ]+\|\s*$/.test(lines[n]||'')){
     const fields=cells(ln),rows=[];n++;
     while(n<lines.length&&/^\s*\|.*\|\s*$/.test(lines[n]))rows.push(cells(lines[n++]));
     const tab=table(fields,rows);tab.setAttribute('tabindex','0');tab.setAttribute('aria-label','数据表，可左右滑动');
     out.append(tab);continue;
   }
   if(/^(#include|int i =|CREATE |ALTER |EXEC |UPDATE |INSERT INTO |开始$)/.test(ln)){
     const code=[ln],c=ln.startsWith('#include'),flow=ln==='开始';
     while(n<lines.length&&lines[n].trim()&&(c||flow||code[code.length-1]!=='GO')){
       if(!c&&!flow&&/^[一-龥]|\d+\. /.test(lines[n]))break;
       code.push(lines[n++]);
     }
     out.append(h('pre','wr-code',code.join('\n')));continue;
   }
   const type=/^\d+\. |^作答要求$/.test(ln)?'wr-step':ln.startsWith('- ')?'wr-bullet':'';
   out.append(h('p',type,ln.replace(/^- /,'• ')));
 }
 return out;
}
function writtenDrawing(q){
 if(!['flow','er'].includes(q.written))return null;
 const path='written-diagrams/'+q.id+'.svg',name=q.written==='flow'?'流程图':'实体与联系图';
 return h('figure','wr-drawing',h('a',{href:path,target:'_blank',rel:'noopener','aria-label':'单独打开'+name},h('img',{src:path,alt:name+'，下方另有文字说明'})),h('figcaption','',name,' · 点图放大，下方有文字说明'));
}
function wrPaperToggle(q,r,el,store,meter,updated){
 const tick=h('input',{type:'checkbox',name:'paperWritten',checked:r.a[q.id]===paperWritten});
 if(tick.checked)el.value='';
 const show=()=>{
  el.disabled=tick.checked;tick.disabled=el.value.length>0;
  updated();
  if(tick.checked)meter.textContent='已记为纸上作答。交卷后按纸上原稿逐项自评。';
  else if(tick.disabled)meter.textContent+=' · 已有文字，保留当前作答。';
 };
 tick.onchange=()=>{
  if(db.current!==r||expired())return;
  if(el.value.length>0){tick.checked=false;show();return}
  store(tick.checked?paperWritten:'');show();
 };
 el.addEventListener('input',show);show();
 return box('wr-paper',h('label','ex-check',tick,strong('已写在纸上')),note('纸上和输入框任选一种。只勾选不会得分，请保留原稿。'));
}
function writtenPage(path,s){
 const side=path==='b'?'b':'a';
 const sets=Object.values(wrData.sets).filter(set=>set.id.endsWith(side));
 const ever=k=>db.history.some(r=>r.ids.includes(k));
 const blocked=!!db.current;
 const byDate=[...db.history].sort((a,b)=>C.practiceEnd(b)-C.practiceEnd(a)||b.end-a.end);
 const unscored=k=>byDate.find(r=>r.ids.includes(k)&&mark(r,k).flag==='pending');
 function pdf(set,answer){
   const suffix=answer?'核对':'题本';
   if(blocked||answer&&!set.ids.every(ever))return null;
   return h('a',{class:'ex-under wr-pdf',href:'打印试卷/按套手写/'+set.id+'-'+suffix+'.pdf',target:'_blank',rel:'noopener',
     'aria-label':set.title+' · '+suffix+' PDF',
     onauxclick:e=>{if(e.button===1)C.noteSet(set.ids)},onclick:()=>{C.noteSet(set.ids);setTimeout(()=>{if(here()[0]==='written')repaint(false)},0)}},ic(answer?'check':'page'),suffix+' PDF');
 }
 function card(set){
   const submitted=set.ids.filter(ever).length;
   const seen=set.ids.filter(k=>C.seenBefore(k)).length;
   const prior=byDate.find(r=>r.ids.length===5&&set.ids.every((k,i)=>r.ids[i]===k));
   const pending=byDate.find(r=>set.ids.some(k=>r.ids.includes(k)&&mark(r,k).flag==='pending'));
   const jump=pending||prior;
   const where=pending?pending.ids.findIndex(k=>set.ids.includes(k)&&mark(pending,k).flag==='pending'):null;
   const total=prior&&summary(prior);
   const take=()=>start(set.ids.slice(),set.title+' · 限时','exam',set.min);
   const go=blocked?nextLink('run',db.current.mode==='paperlog'?'继续录入':'继续正在做的练习','line small'):bt(['开始计时',ic('go')],take,'primary',{'data-wr':set.id,'aria-label':set.title+' · 开始计时'});
   return h('section',{class:'ex-pane wr-card','data-set':set.id},
     box('wr-cap',span('wr-symbol',set.id[0]==='c'?'C':set.id[0]==='d'?'SQL':'IP'),box('ex-grow',h('h2','',areas[set.z]),note('5 题 · 20 分 · '+set.min+' 分钟')),tag(pending?'待核分':submitted?'已交 '+submitted+'/5':seen?'预览过':'未练',pending?'hot':submitted===5?'ok':'')),
     h('ol','wr-items',set.ids.map((k,i)=>{
       const q=bank[k],waiting=unscored(k),last=waiting||byDate.find(r=>r.ids.includes(k)),m=last&&mark(last,k);
       const grade=!!waiting&&!blocked;
       const state=last?m.flag==='pending'?'去核分':m.flag==='blank'?'漏答':m.points+' / 4':C.seenBefore(k)?'见过':'单练';
       return h('li','',h('button',{type:'button',class:'wr-one','data-question':k,'aria-label':q.topic+(grade?' · 去核分':' · '+q.minutes+' 分钟 · 单题练习'),
          onclick:()=>grade?nav('report/'+waiting.id+'/'+waiting.ids.indexOf(k)):start([k],q.src+' · '+q.topic,'practice')},
         span('wr-num',dual(i+1)),box('ex-grow',strong(q.topic),span('wr-min',q.minutes+' 分钟')),span('wr-status',state,ic('go'))),!blocked&&methodLink(q.g,side));
     })),
     box('wr-cta',go,!blocked&&bt('登记纸卷',()=>startLog(set.id),'line small',{'aria-label':set.title+' · 登记纸卷'})),
     row(pdf(set,false),pdf(set,true),jump&&to('report/'+jump.id+(where===null?'':'/'+where),pending?'继续核分 ›':'整套复盘 ›','ex-under')),
     prior&&note('最近一次整套 · ',prior.mode==='paperlog'?'纸笔 · ':'限时 · ',total.pending?'还有 '+total.pending+' 题待核对':total.earned+' / '+total.max+' 分'),
     !prior&&seen>0&&note('有 '+seen+' 题在本站交过卷或打开过题本。'));
 }
 return [heading('专业手写','先合上资料，在空白纸上完成。每题 4 分，交卷后按原稿给分。'),resumePanel(s),
 box('wr-hub',
  box('wr-band',box('ex-grow',span('wr-eyebrow','专项练习　/　'+(side==='a'?'独立作答':'隔天换题')),h('h2','',side==='a'?'从一张白纸开始':'换一组条件，再写一次'),h('p','',side==='a'?'点题目可单练。不会时先看例题。整套计时期间关闭页面，时间仍会继续。':'建议隔天再做 B 套。当天重做会留下记录，隔天通过单独统计。')),
    h('nav',{class:'wr-switch','aria-label':'手写套题'},['a','b'].map(t=>to('written/'+t,t.toUpperCase()+' 套',t===side?'current':'',{'aria-current':t===side?'page':null})))),
  box('wr-grid',sets.map(card)),
  box('wr-foot',h('h3','','怎样用纸笔练？'),note('打印单套题本，按题号写下推导或代码。做完后点“登记纸卷”，按实际日期和用时录入，逐题勾选“纸上已写”。空白题请留空。'),
    note('本站记录按套打开题本的操作，5 题均交过卷后显示该套核对册。自行打开的文件无法自动识别。'),
    note('这 6 套均为自编专项，建议时间只用于训练。自评成绩不并入 740 分模拟。'),
    blocked&&note('有练习进行中，交卷后可打开打印材料。'),row(to('map','按课堂找考点','ex-under'),to('history','成绩与备份','ex-under'),to('book','看错题复测','ex-under'))))];
}
function studyShortcuts(){
 const items=[['solo','独立复测','隔天换题，七日再测','note'],['sprint','冲刺练习','按空余时间和弱项选题','clock'],['sheets/a','纸卷录入','按纸上原稿核分和订正','page']];
 return box('st-links',items.map(([url,t,sub,id])=>to(url,[span('st-symbol',ic(id)),box('ex-grow',strong(t),note(sub)),ic('arrow')],'st-link')));
}
function soloState(t){
 const rank=t.type==='pending'?'blue':t.type==='repair'?'hot':t.type==='spaced'?'ok':'';
 return tag(soloLabels[t.type],rank);
}
function startSolo(t){
 const w=C.seventhStatus().map[t.g];
 if(t.hold){const {r,i}=t.open[0];return nav('report/'+r.id+'/'+i)}
 const k=w?.count===1?w.ids.find(id=>!own(w.first,id)):t.next;
 start([k],units.get(t.u).title+' · 独立复测','solo');
}
function soloLine(t,short=false){
 const q=bank[t.next],unit=units.get(t.u);
 const feedback=t.hold?'还有 '+t.open.length+' 份原稿未核对':t.type==='first'?'留到 '+dateStr(t.at+1)+' 换题再写':t.type==='spaced'?'下次复习 '+dateStr(t.due):t.type==='due'?'换一道题，合上讲义再做':t.type==='repair'?'先补最早出错的步骤':t.weak?t.weak+' 组练习需要复测':'独立写出关键步骤';
 const text=t.hold?'去核对':t.type==='first'||t.type==='spaced'?'提前练':t.type==='new'?'独立写':'换题写';
 return box('st-line',box('ex-grow',chips(!short&&areaTag(q.z),soloState(t),!t.hold&&t.state===3&&tag(t.freshSpaced?'隔天新题':'隔天熟题',t.freshSpaced?'ok':''),q.practical&&tag('需实操','blue'),q.practical&&window.OfficeCheck.extension(q)&&tag('可检查副本'),span('ex-note','约 '+q.minutes+' 分钟')),
   h('h3','',short?q.topic:to('unit/'+t.u,unit.title)),note((short?'':q.topic+' · ')+feedback)),
   row(t.record&&to('report/'+t.record.id+'/'+t.record.ids.indexOf(t.last),'看上次','ex-under'),
    to('#/lesson/'+t.u+'/first','回课堂','ex-under'),
    bt(text,()=>startSolo(t),t.type==='pending'||t.type==='due'||t.type==='repair'?'primary small':'line small',{'aria-label':text+' · '+unit.title})));
}
function soloPage(status,area,s){
 const z=zoneNames.includes(area)?area:'';
 const sevenView=C.seventhStatus(),{rows}=C.recalled(s),kind=own(soloLabels,status)?status:'all';
 const region=rows.filter(v=>!z||v.z===z);
 const passed=rows.filter(r=>!r.hold&&r.state===3),total=passed.length;
 const unexposed=passed.filter(r=>r.freshSpaced).length;
 const options=[['all','全部'],['pending','待核'],['repair','待订正'],['due','到期'],['new','未独立写'],['first','首次通过'],['spaced','隔天通过']];
 const level=Object.fromEntries(options.map(([k],i)=>[k,i]));
 const list=region.filter(v=>kind==='all'||v.type===kind).sort((a,b)=>level[a.type]-level[b.type]||b.weak-a.weak||a.u-b.u);
 const drop=select('独立复测方向',[['','全部方向'],...Object.entries(areas)],z);
 drop.onchange=()=>nav('solo/'+kind+'/'+drop.value);
 const picks=list.filter(t=>!['spaced','first'].includes(t.type)),first=picks[0];
 const formula=detail('怎样算“隔天通过”？',note('先独立写完，再按原稿勾选给分点。首次满分且未标存疑，记为首次通过。到下一个北京时间日期或以后，换另一题再次满分且不存疑，才记为隔天通过。间隔按日期计算。'),
 note('首次达到隔天通过时，若那道换题从未在本站交卷或预览，且比上次作答晚一天或更多，记作“隔天新题”。其他情况标为“隔天熟题”。每课另有一道七日复测，首次表现单独记录。'),
 note('漏答、失分或存疑会重置本组的独立复测进度，后续仍可补回。有待核原稿时，先按提交顺序核对。实操还需要完成并核验作品。这个标记只针对本组的前两道自评题。'));
 const onTime=rows.filter(x=>['pending','due','repair'].includes(x.type)).length;
 return [heading('独立复测','合上讲义，从空白开始。先做两题，七天后再用陌生材料检验一次。'),resumePanel(s),
   box('st-hero',box('ex-grow',span('st-caption','七科　/　68 节主课'),h('h2','',first?units.get(first.u).title:kind==='all'?'这一轮先练到这里':'当前筛选已查看完'),note(first?first.topic+' · '+(first.hold?'先核原稿':'约 '+bank[first.next].minutes+' 分钟'):'切换方向或查看全部课的独立复测。'),
    row(first&&bt(first.hold?'核对这份原稿':first.type==='new'?'从这课开始':'换题再做',()=>startSolo(first),'bright'),to('sprint','按时间选题 ›','st-soft'))),
   box('st-progress',span('','已隔天通过'),box('st-total',strong(total),' / 68 课'),h('progress',{value:total,max:68,'aria-label':'隔天通过的课数'}),total>0&&span('','其中 '+unexposed+' 课隔天用新题通过，'+(total-unexposed)+' 课用熟题通过。'),span('',onTime+' 课需订正、核分或复测'))),
   sevenSummary(sevenView),formula,box('ex-toolbar',drop,note('当前 '+list.length+' 课 · 本页按独立复测记录统计。'),nextLink('map','基础题库','line small')),
   box('ex-filters st-filter',options.map(([k,t])=>to('solo/'+k+(z?'/'+z:''),t+' '+(k==='all'?region.length:region.filter(v=>v.type===k).length),k===kind?'selected':'',{'aria-current':k===kind?'page':null}))),
   list.length?box('ex-pane st-lines',list.map(t=>[soloLine(t),weekEntry(sevenView.map[t.g],t)])):empty('这里暂时没有对应的课','可改看其他练习状态，基础选择题和课堂自评各自保留。','solo','查看全部课')];
}
function soloBadge(q,r,s){
 const a=C.recalled(s).byUnit[q.u];
 return box('ex-pane st-after',row(h('h3','','这课的独立复测'),soloState(a)),note(a.hold?'核对每个步骤，最后一项只在全程独立完成时勾选。':a.type==='first'?'留到 '+dateStr(a.at+1)+' 再换题。当天反复作答只作练习。':a.state===3?(a.freshSpaced?'上次隔天验证时，换的题没有站内接触记录。':'上次隔天验证用的是熟题，建议回课堂换材料，再独立做一遍。'):a.record?.flags?.[a.last]?'这道题标了存疑。先说清理由，再换题验证。':'先看自己漏了哪一步。换题重练，隔天再验证。'),to('solo/all/'+q.z,'回到本方向进度 ›','ex-under'));
}
function sprintPage(s){
 const mins=select('这次能练多久',[5,10,15,20,30,45,60,90].map(n=>[n,n+' 分钟']),db.plan.minutes);
 const z=select('这次练习方向',[['','全部方向'],...Object.entries(areas)],'');
 const kind=select('重点练什么',[['mix','综合补弱'],['due','仅错题和到期题'],['solo','只练独立作答'],['skill','只练网页与办公']],'mix');
 const target=box('st-result');
 const choose=()=>{
  const t=C.sprintPlan(s,+mins.value,z.value,kind.value);
  const urgent=t.days<3;
  const lead=urgent?(t.days===0?'目标日轻练 · 只做短题，最多 12 分钟。':'考前回顾 · 不引入新的考点组。'):'优先安排反复出错、失分多和到期的题。余下时间可补独立作答和基础题。';
  const cost=t.cost,ids=t.ids;
  const startNow=()=>start(ids,'冲刺练习 · '+cost+' 分钟','sprint',+mins.value===t.max?t.max:Math.min(+mins.value,t.max));
  const mini=h('div',{class:'st-minutes'},strong(cost+' / '+t.max),span('','分钟'));
  target.replaceChildren(box('st-kick',box('ex-grow',span('ex-kicker',ic('clock'),dates()),h('h2','',ids.length?'这次练 '+ids.length+' 题':urgent?'不再加新题':'当前没有合适的题'),note(lead)),mini),
    ...[ids.length?row(bt('开始计时 '+t.max+' 分钟',startNow,'primary'),bt('不限时练习',()=>start(ids,'冲刺练习 · 自主作答','sprint'),'line')):null,
     note(ids.length?'题量按预计用时安排。计时按本次上限，核分单独进行。':'可以先核对待评原稿、看错因笔记，或调整方向和时长。'),
     t.waiting?note('当前方向还有 '+t.waiting+' 组待订正或到期，保留在复测清单。'):null,
     t.skipped.length?detail('本次放不下的题',t.skipped.slice(0,6).map(g=>{const k=next(g,s);return box('st-mini-item',box('ex-grow',strong(bank[k].topic),note(areas[bank[k].z]+' · 约 '+C.effort(bank[k])+' 分钟')),bt('单独练',()=>start([k],bank[k].topic,'retest'),'line small'))})):null,
     !ids.length?row(nextLink('book','查看复测清单','line'),nextLink('history','查看待核','line')):null,
     ids.length&&box('st-lines',ids.map((id,i)=>{const q=bank[id];return box('st-mini-item',span('mk-index',dual(i+1)),box('ex-grow',strong(q.topic),note(areas[q.z]+' · '+(q.practical?'需要操作':titleOf(id))+' · 约 '+C.effort(q)+' 分钟')),tag(t.why[q.g],q.recall?'blue':''))}))
    ].filter(Boolean));
 };
 kind.onchange=()=>{if(kind.value==='skill'){z.value='';z.disabled=true;}else z.disabled=false;choose()};
 mins.onchange=z.onchange=choose;choose();
 return [heading('冲刺练习','有多少时间，就先做放得下的题。不会提前抽取未交的模拟卷。'),resumePanel(s),
 box('ex-pane st-config',box('ex-input-grid',label('空余时间',mins),label('练习重点',kind),label('训练方向',z)),target),
 row(to('week','设置目标日期与每日安排 ›','ex-under'),to('solo','查看 68 课独立复测 ›','ex-under'),to('mock/a','完整模拟 ›','ex-under'))];
}

const pageRefs={"mathA": [2, 6, 28, 30], "mathB": [7, 11, 31, 33], "englishA": [12, 23, 34, 35], "englishB": [24, 35, 36, 37], "basicA": [36, 39, 38, 38], "basicB": [40, 43, 39, 39], "majorA": [44, 50, 40, 42], "majorB": [51, 57, 43, 45], "skillA": [58, 62, 46, 48], "skillB": [63, 67, 49, 51], "labA": [68, 75, 52, 55], "labB": [76, 83, 56, 59], "allA": [84, 87, 60, 60], "allB": [88, 91, 61, 61], "ma": [2, 6, 2, 4], "ea": [7, 19, 5, 6], "ba": [20, 25, 7, 7], "pa": [26, 35, 8, 11], "sa": [36, 40, 12, 14], "mb": [41, 45, 15, 17], "eb": [46, 58, 18, 19], "bb": [59, 64, 20, 20], "pb": [65, 74, 21, 24], "sb": [75, 79, 25, 27]};
Object.assign(pageRefs,{"mc":[2,9,2,4],"ec":[10,22,5,6],"bc":[23,29,7,7],"pc":[30,46,8,11],"sc":[47,54,12,14],"md":[55,62,15,17],"ed":[63,75,18,19],"bd":[76,82,20,20],"pd":[83,99,21,24],"sd":[100,107,25,27]});
const paperWritten='已在纸上作答，请对照保留的纸质原稿。';
const paperUrl=code=>own(wrData.sets,code)?'written/'+code.slice(-1):'sheets/'+(own(C.forms,code)?C.forms[code].form:'sets');
function bookletLink(code,card=false){
 const entry=pageRefs[code],a=entry[card?2:0],b=entry[card?3:1];
 if(!a)return null;
 if(!card&&db.current&&C.paperSource(code).ids.some(k=>db.current.ids.some(i=>bank[i].g===bank[k].g)))return span('ex-note','交卷后可取题卷');
 const book=['c','d'].includes(C.forms[code]?.form)?(card?'10_模拟CD答题卡.pdf':'08_模拟CD空白卷.pdf'):card?'05_纸笔答题卡.pdf':own(C.forms,code)?'03_五场模拟空白卷.pdf':'01_空白练习卷.pdf';
 const log=()=>{if(!card)own(C.forms,code)?C.noteExposure(code,'paperClicks'):C.noteSet(C.paperSource(code).ids)};
 return h('a',{onclick:log,onauxclick:e=>{if(e.button===1)log()},href:'打印试卷/'+book+'#page='+a,target:'_blank',rel:'noopener',class:'st-pdf','aria-label':(card?'答题卡 ':'题卷 ')+a+(a!==b?'–'+b:'')+' 页 · '+C.paperSource(code).title},ic(card?'note':'print'),(card?'答题卡 ':'题卷 ')+a+(a!==b?'–'+b:'')+' 页');
}
function startLog(id){
 if(db.current)return confirmBox('还有未交的记录',note('先完成「'+db.current.title+'」。已写的内容将继续保留。'),'继续上一份',()=>nav('run'));
 const f=C.paperSource(id);
 confirmBox('录入「'+f.title+'」？',[note('请准备好原答题卡，确认科目和卷别一致。全卷 '+f.ids.length+' 题。错题、漏答和存疑题会加入复测。'),
 note('纸卷不会占用限时首考名额。以后再做同一卷会标注曾见，便于区分练习成绩。')],'开始录入',()=>{if(C.beginLog(id))nav('run')});
}
function paperListLine(p){
 const list=C.paperHistory(p.id),first=list[0],current=db.current?.paperId===p.id;
 const v=first&&summary(first),pending=first&&first.ids.findIndex(k=>mark(first,k).flag==='pending');
 const done=first?(v.pending?'待核 '+v.pending+' 题':v.earned+' / '+v.max+' 分'):'未登记';
 const later=list.slice(1);
 return box('st-record',box('ex-grow',h('h3','',p.title.replace(/^五场模拟 /,'')),row(bookletLink(p.id),bookletLink(p.id,true)),
   later.length?detail('其余 '+later.length+' 次登记',later.map(r=>to('report/'+r.id,stamp(r.end)+' · '+(summary(r).pending?'待核对':summary(r).earned+' 分'),'ex-under'))):null),
   box('st-log-actions',box('st-record-grade',strong(current?'录入中':done),note(p.ids.length+' 题 · '+p.min+' 分钟')),
    row(first&&to('report/'+first.id+(pending>=0?'/'+pending:''),v.pending?'去核分':'看复盘','ex-under'),
     current?nextLink('run','继续录入','primary small'):bt(first?'再录一次':'录入纸卷',()=>startLog(p.id),'line small',{'aria-label':(first?'再录一次':'录入纸卷')+' · '+p.title}))));
}
function sheetsPage(key,s){
 const tab=['a','b','c','d','sets'].includes(key)?key:'a',x=tab==='sets'?null:C.paperRound(tab);
 const items=x?x.slots.map(t=>t.p):Object.values(papers);
 const nextCheck=x?.slots.find(t=>t.t?.pending);
 const submit=x?.slots.find(t=>!t.r);
 return [heading('纸卷录入','用纸卷独立完成，按原稿登记，再按同一份标准核分。'),resumePanel(s),
  h('nav',{class:'mk-tabs st-tabs','aria-label':'纸卷类型'},[['a','模拟 A'],['b','模拟 B'],['c','模拟 C'],['d','模拟 D'],['sets','专项卷']].map(([k,name])=>to('sheets/'+k,name,k===tab?'active':'',{'aria-current':k===tab?'page':null}))),
  box('st-hero',box('ex-grow',span('st-caption',ic('print'),'纸笔训练'),h('h2','',x?nextCheck?'还有 '+x.unmarked+' 题要核对':x.total===null?'做完一场，就登记一场':'五场纸卷都核完了':'专项练习 · 按卷归档'),note(x?'每场第一次登记计入纸卷汇总。五场都核完才合计，和站内限时首考分开。':'14 份专项卷分开记录，代码按纸面步骤核对，办公与网页作品还要实际验证。'),
   row(db.current?.mode==='paperlog'?nextLink('run','继续录入','bright'):nextCheck?nextLink(jumpCheck(nextCheck),'继续核分','bright'):submit?bt('录入'+submit.p.name,()=>startLog(submit.p.id),'bright'):nextLink('history','查看成绩记录','bright'),to('book','错题复测 ›','st-soft'))),
   box('st-progress',span('',x?'本轮纸笔自测':'专项卷登记'),box('st-total',strong(x?x.total??x.submitted:items.filter(t=>C.paperHistory(t.id).length).length),x?x.total!==null?' / 740 分':' / 5 场':' / 14 份'),span('',x?'已核完 '+(x.submitted-x.pending)+' 场　·　待核 '+x.unmarked+' 题':'各卷可分别打印'))),
   !db.current&&lookupLink(items[0].id),
   detail('如何使用答题卡和纸卷？',note('先打印相应卷别的题卷和答题卡，也可直接写在题卷上。要保留另一套卷的自测机会，只印当前卷别。登记前不要看答案。'),note('选择题按纸上的字母逐项点选。填空写原值。解答题勾“纸上已写”，交卷后拿出原稿，逐题按给分点自评。未答留空。计时填实际分钟，未记录可留空。'),note('首次成绩按登记顺序保留。补录旧卷可填做完日期，复测按实际日期排序，空白则用登记日估算。站内无法检查是否阅读了离线文件或按时停笔。重新登记保留旧记录，不能把纸卷分数替换为限时成绩。')),
   info('按卷打印和录入','页码对应各自的 PDF。打开后请在打印预览选择指定范围。',to('mock/'+(tab==='sets'?'a':tab),'限时模拟 ›','ex-under')),
   box('ex-pane st-lines',items.map(paperListLine)),x&&skillBanner(x),x&&paperQueue(x,s)];
}
function paperQueue(x,s){
 const rows=C.priorities(x,s).filter(a=>a.action!=='later');
 if(!rows.length)return null;
 const top=rows.slice(0,5);
 return [info('本轮纸卷先补这些','按重复失分、少得的分值和复习日期，先选最多 5 组。',bt('换题复测 '+top.length+' 组',()=>start(top.map(a=>a.variant),'纸卷订正 · '+x.form.toUpperCase(),'retest'),'primary small')),
   box('ex-pane st-lines',top.map(v=>box('st-mini-item',box('ex-grow',strong(v.q.topic),note(v.p.name+' · 第 '+(v.i+1)+' 题 · '+(v.lost?'少得 '+v.lost+' 分':'存疑'))),to('report/'+v.r.id+'/'+v.i,'回看原稿','ex-under'))))];
}
function logReport(r){
 const p=C.paperSource(r.paperId),list=C.paperHistory(r.paperId),idx=list.findIndex(t=>t.id===r.id);
 const text=r.paperMins?r.paperMins>p.min?'比建议用时多 '+(r.paperMins-p.min)+' 分钟':'建议 '+p.min+' 分钟，纸笔自记 '+r.paperMins+' 分钟':'没有记录用时，录入时长不作为答题用时';
 return box('mk-report-line',box('ex-grow',strong('纸笔自测 · 第 '+(idx+1)+' 次登记'),note(C.paperWhen(r)+'。'+text+'。不计入限时首考。纸上已写的题须对照原件自评。')),to(paperUrl(r.paperId),own(wrData.sets,r.paperId)?'返回专业手写':'返回纸卷录入','ex-btn line small'));
}
function logPage(r){
 const f=C.paperSource(r.paperId),form=own(C.forms,r.paperId);
 const st=()=>statusRun(r),grid=box('st-input-list'),meter=h('span',{role:'status',class:'st-meter'});
 const saveText=h('span',{'data-save':'',class:'ex-note'},C.alert()?'仅本页保留':'已保存到本机');
 const help=h('p',{role:'status',class:'ex-note'});
 const time=h('input',{name:'paperMins',type:'number',min:1,max:600,step:1,inputmode:'numeric',autocomplete:'off',placeholder:'如 90…',value:r.paperMins||'','aria-label':'纸笔用时，分钟，可不填'});
 const paperDate=h('input',{name:'paperDate',type:'date',min:'2000-01-01',max:dateStr(today()),value:r.paperDate||'','aria-label':'实际做完日期，可不填'});
 const paperClock=h('input',{name:'paperClock',type:'time',step:60,value:r.paperClock||'',disabled:!r.paperDate,'aria-label':'做完时刻，可不填'});
 const whenNote=note(C.paperWhen(r)+'。按北京时间填写，空白也能登记。');
 function saveDay(){
  if(db.current!==r)return false;
  paperDate.max=dateStr(today());paperClock.disabled=!paperDate.value;
  if(!paperDate.value)paperClock.value='';
  paperClock.setCustomValidity('');
  if(paperDate.value&&paperClock.value&&Date.parse(paperDate.value+'T'+paperClock.value+':00+08:00')>Date.now())paperClock.setCustomValidity('做完时间不能晚于现在');
  if(!paperDate.validity.valid||!paperClock.validity.valid){
    whenNote.textContent='请填写有效日期和时间，不能晚于当前北京时间。暂时保留上一次有效值。';
    return false;
  }
  if(paperDate.value)r.paperDate=paperDate.value;else delete r.paperDate;
  if(paperClock.value)r.paperClock=paperClock.value;else delete r.paperClock;
  whenNote.textContent=C.paperWhen(r)+'。按北京时间填写，空白也能登记。';
  update();return true;
 }
 paperDate.oninput=saveDay;paperClock.oninput=saveDay;
 const jump=(pos)=>{const target=grid.querySelector('[data-paper-index="'+pos+'"]');if(target){target.scrollIntoView({block:'center'});target.querySelector('input,button')?.focus({preventScroll:true});}};
 const firstOpen=()=>r.ids.findIndex(k=>!answered(bank[k],r.a[k]));
 const refresh=()=>{
   const t=st();meter.textContent='已录 '+t.count+' / '+r.ids.length+'　·　空 '+t.blank+'　·　存疑 '+t.marks;
 };
 function update(){
  if(db.current!==r)return;
  save();refresh();
 }
 time.oninput=()=>{if(!time.validity.valid){help.textContent='用时请填 1 至 600 的整数，或留空。暂时保留上次的有效值。';return}
   help.textContent='';r.paperMins=Number(time.value);update()};
 const rows=r.ids.map((k,i)=>{
   const q=bank[k],multi=q.kind==='multi',long=q.rules||isLab(q);
   const response=box('st-response'),tagName=q.short?'简答':multi?'多选':q.opts?'单选':long?'原稿':'填空';
   const flag=bt([ic('flag'),span('','存疑')],()=>{r.flags[k]=!r.flags[k];flag.setAttribute('aria-pressed',String(!!r.flags[k]));change()},'ex-flag small',{'aria-label':'第 '+(i+1)+' 题存疑','aria-pressed':String(!!r.flags[k])});
   const item=h('div',{class:'st-paper-item','data-paper-index':i},box('st-ordinal',strong(dual(i+1)),span('ex-note',tagName)),response,flag);
   const paint=()=>{item.classList.toggle('filled',answered(q,r.a[k]));item.classList.toggle('flagged',!!r.flags[k])};
   function change(){if(db.current!==r)return;paint();update()}
   if(q.opts){
    const choices=q.opts.map((option,j)=>{
      const key=String.fromCharCode(65+j);
      const b=bt(key,()=>{
       const was=r.a[k]||[];
       r.a[k]=was.includes(option)?was.filter(v=>v!==option):multi?[...was,option]:[option];
       choices.forEach((btn,index)=>btn.setAttribute('aria-pressed',String(r.a[k].includes(q.opts[index]))));
       change();
      },'st-bubble',{'aria-label':'第 '+(i+1)+' 题 '+key,'aria-pressed':String(!!r.a[k]?.includes(option))});
      return b;
    });
    response.append(...choices);
   }else if(long){
    const written=h('input',{type:'checkbox',name:'written-'+k,checked:answered(q,r.a[k]),'aria-label':'第 '+(i+1)+' 题纸上已写'});
    written.onchange=()=>{if(written.checked)r.a[k]=paperWritten;else delete r.a[k];change()};
    response.append(h('label','ex-check',written,'纸上已写'),span('ex-note',q.written?q.topic:q.practical?'需验作品':isLab(q)?'代码自评':'按原稿自评'));
   }else{
    const input=h('input',{type:'text',autocomplete:'off',autocapitalize:'off',spellcheck:'false',maxlength:200,name:'blank-'+k,value:r.a[k]||'',placeholder:q.short?'原文短答…':'照抄原答案…','aria-label':'第 '+(i+1)+' 题原答案'});
    input.oninput=()=>{r.a[k]=input.value;change()};
    input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();if(i+1<r.ids.length)jump(i+1)}};
    response.append(input);
   }
   paint();return item;
 });
 const sections=form?f.parts.map(t=>({...t})):r.ids.reduce((out,k,i)=>{
   const q=bank[k],type=q.short?'简答':titleOf(k),prior=out[out.length-1];
   if(prior&&prior.name===type)prior.count++;
   else out.push({name:type,start:i,count:1});
   return out;
 },[]);
 for(const t of sections){
  if(form||t.count>=3)grid.append(h('h2','st-paper-sub',t.name,span('ex-note','　'+(t.start+1)+(t.count>1?'–'+(t.start+t.count):'')+' 题')));
  grid.append(...rows.slice(t.start,t.start+t.count));
 }
 const confirmLog=()=>{
  if(db.current!==r||!time.reportValidity())return;
  if(!saveDay()){if(paperDate.reportValidity())paperClock.reportValidity();return}
  const long=r.ids.filter(k=>(bank[k].rules||isLab(bank[k]))&&answered(bank[k],r.a[k])).length;
  openSubmitCheck(r,{
   isLog:true,
   onJump:idx=>jump(idx),
   onConfirm:()=>complete(r),
   extraNotes:[
    long?note('还有 '+long+' 道主观或代码题，登记后按纸上原稿核分。'):null,
    note(C.paperWhen(r)+'。纸卷与站内限时首考分开保存。')
   ]
  });
 };
 const quit=()=>confirmBox('放弃这次纸卷录入？',note('仅清除这一份未登记的草稿，已有成绩和课堂记录会保留。'),'放弃草稿',()=>{
   if(db.current===r){db.current=null;save();nav(paperUrl(r.paperId),'replace');repaint()}
 });
 const jumpMenu=select('跳到纸卷题号',[['','跳到题号'],...r.ids.map((k,i)=>[i,'第 '+(i+1)+' 题'])],'');
 jumpMenu.onchange=()=>{if(jumpMenu.value!=='')jump(+jumpMenu.value);jumpMenu.value=''};
 refresh();
 return [box('st-log',row(to(paperUrl(r.paperId),[ic('back'),'保存并离开'],'ex-back'),saveText),heading(f.title,own(wrData.sets,r.paperId)?'按原稿逐题勾选，空白题留空。登记后再对照原稿逐项核分。':'纸卷录入 · 非计时。再点已选字母可取消。未答留空。纸面大题勾选后，登记完再对照原件核分。'),
  box('v4-paper-date',label('实际做完日期（可留空）',paperDate),label('做完时刻（可留空）',paperClock),whenNote),
  box('st-log-settings',label('纸笔用时（分钟，可留空）',time),jumpMenu,bt('定位空白',()=>{const i=firstOpen();if(i<0)help.textContent='所有题都已录入。';else jump(i)},'line small')),help,
  box('st-sticky',meter,bt('核对并登记',confirmLog,'primary small')),grid,
  box('st-actions',bt('放弃草稿',quit,'subtle small'),to(paperUrl(r.paperId),'保存并离开','ex-under'),bt('核对并登记',confirmLog,'primary')))];
}

// Return only textbook/lesson references, never the question, the key or its paired mock.
function lookupNumbers(value,last){
 const input=String(value).normalize('NFKC').trim().replace(/[–—−~至到]/g,'-').replace(/\s*-\s*/g,'-');
 if(!input||input.length>240)return {error:'请填要复习的题号，最多 240 个字符。'};
 if(!/^[0-9,、;，；\s-]+$/.test(input))return {error:'只填数字，用逗号、空格或顿号隔开。连续题号可以写成 3-6。'};
 const nums=new Set();
 for(const term of input.split(/[,、;，；\s]+/).filter(Boolean)){
  if(!/^\d{1,3}(-\d{1,3})?$/.test(term))return {error:'“'+term+'”的范围看不清，请按 3-6 的格式填写。'};
  const [first,limit=first]=term.split('-').map(Number);
  if(first<1||limit<1||first>last||limit>last)return {error:'本卷共 '+last+' 题，“'+term+'”超出题号范围。请核对卷别。'};
  if(first>limit)return {error:'请把“'+term+'”改为从小到大的范围。'};
  for(let k=first;k<=limit;k++)nums.add(k);
 }
 if(!nums.size)return {error:'请至少填一个题号。'};
 return {items:[...nums].sort((a,b)=>a-b)};
}
function lookupLink(code='ma'){
 return to('lookup/'+code,[span('mk-symbol',ic('book')),box('ex-grow',strong('按题号找课'),note('只想订正几道纸卷题？输入题号回课堂，不登记成绩。')),span('mk-intro-end','找课',ic('go'))],'mk-intro');
}
function lookupPage(code,step,s){
 if(db.current)return [heading('按题号找课'),resumePanel(s),note('先完成本次练习或纸卷登记，再按卷别查找课堂。')];
 const all=[...Object.values(C.forms),...Object.values(papers)];
 const source=C.paperSource(code);
 if(code&&!source)return [heading('没有这份试卷'),nextLink('lookup/ma','重新选择','primary')];
 const p=source||C.forms.ma;
 const pick=select('选择已做过的纸卷',all.map(item=>[item.id,(own(papers,item.id)?'专项 · ':'')+item.title+'　'+item.ids.length+' 题']),p.id);
 const back=to(paperUrl(p.id),[ic('back'),'返回纸卷录入'],'ex-back');
 const raw=step||'';
 const input=h('input',{name:'numbers',type:'text',maxlength:240,placeholder:'例如 3，7，12-15',value:raw,autocomplete:'off',spellcheck:'false','aria-describedby':'lk-help lk-error'});
 const message=h('p',{id:'lk-error',class:'lk-error',role:'alert'});
 const tip=h('p',{id:'lk-help',class:'ex-note'});
 const result=h('section',{class:'lk-results','aria-label':'本次订正清单'});
 function clear(){
  result.replaceChildren();message.textContent='';input.removeAttribute('aria-invalid');
  tip.textContent='本卷共 '+C.paperSource(pick.value).ids.length+' 题。可填多个题号或范围，重复题号会合并。';
 }
 function search(move){
  const target=C.paperSource(pick.value);
  if(!target)return;
  const {items,error}=lookupNumbers(input.value,target.ids.length);
  if(error){result.replaceChildren();message.textContent=error;input.setAttribute('aria-invalid','true');if(move)input.focus();return}
  message.textContent='';input.removeAttribute('aria-invalid');
  const byUnit=new Map();
  for(const number of items){
    const q=bank[target.ids[number-1]];
    if(!byUnit.has(q.u))byUnit.set(q.u,[]);
    byUnit.get(q.u).push({n:number,q});
  }
  const cards=[...byUnit].map(([uid,entries])=>{
    const u=units.get(uid);
    const topics=[...new Set(entries.map(g=>g.q.topic))];
    const grid=entries.map(g=>span('lk-num',g.n));
    return h('article',{class:'lk-card','data-lesson':uid},
       box('lk-card-top',areaTag(entries[0].q.z),span('ex-note','教材第 '+u.page+' 页')),
       h('h3','',u.title),box('lk-tags',h('span','ex-note','题号'),grid),
       h('p','lk-topics',topics.join(' · ')),note('回课先做这一步　'+u.first),
       box('lk-actions',to('#/lesson/'+uid+'/first',[ic('book'),'回课堂'],'ex-btn primary small'),nextLink('unit/'+uid,'练本课','line small')),
       box('lk-print-only','错因 _____________________　订正日期 _________　□ 隔天换题'));
  });
  const label=h('h2',{tabindex:'-1'},items.length+' 道题，回看 '+byUnit.size+' 课');
  result.replaceChildren(box('lk-head',box('ex-grow',span('ex-kicker',target.title),label,note('同一课的题放在一起。先把卡住的步骤写清楚，隔天再做一道。')),bt([ic('print'),'打印订正清单'],()=>window.print(),'line small')),box('lk-grid',cards));
  if(move){
   history.replaceState(null,'','#/exam/lookup/'+target.id+'/'+items.join(','));
   label.focus({preventScroll:true});label.closest('.lk-head').scrollIntoView({block:'start'});
  }
 }
 clear();
 if(raw)search(false);
 function resetURL(){history.replaceState(null,'','#/exam/lookup/'+pick.value)}
 pick.onchange=()=>{back.setAttribute('href','#/exam/'+paperUrl(pick.value));input.value='';clear();resetURL();input.focus()};
 input.oninput=()=>{clear();resetURL()};
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();search(true)}};
 return [box('lk-start',back,
   heading('按题号找课','用手上已经做完的卷子查课。只显示本课入口和复习建议，不生成成绩，也不把其余题当漏答。'),
   box('ex-pane lk-picker',box('lk-box',label('选卷别',pick),label('要订正的题号',input),bt([ic('book'),'生成订正清单'],()=>search(true),'primary')),tip,message),
   note('请用试卷上印的连续题号。准备计整卷分时，再到“纸卷录入”完整登记。找课不会修改错题本。')),result];
}

// Give each unresolved group one row. The user may still open the exact original paper.
function trouble(s){
 const history=new Map(db.history.map(r=>[r.id,r]));
 const ready=new Set(s.errors);
 const unmarked=new Map();
 for(const r of s.open)for(const k of r.ids)if(mark(r,k).flag==='pending'&&!unmarked.has(bank[k].g))unmarked.set(bank[k].g,{r,k});
 const order={hold:0,repeat:1,wrong:2,blank:3,doubt:4,due:5};
 return [...new Set([...s.errors,...s.due,...unmarked.keys()])].map(g=>{
  const u=s.states[g],pending=unmarked.get(g);
  const k=pending?.k??(ready.has(g)?u.error:u.last),r=pending?.r||history.get(ready.has(g)?u.missedAt:u.run);
  if(!r||!k)return null;
  const m=mark(r,k),q=bank[k],repeat=!!(ready.has(g)&&u.misses>1&&!pending);
  const type=pending?'hold':!ready.has(g)?'due':m.flag==='blank'?'blank':m.flag==='pass'?'doubt':'wrong';
  const cause=db.notes[g]?.cause||'未标错因',loss=type==='hold'||type==='due'?0:m.max-m.points;
  return {g,q,k,r,i:r.ids.indexOf(k),cause,loss,type,repeat,rank:order[repeat?'repeat':type],m,tries:u?.misses||0,next:next(g,s)};
 }).filter(Boolean).sort((a,b)=>a.rank-b.rank||b.loss-a.loss||b.tries-a.tries||a.r.end-b.r.end);
}
const issueLabels={all:'全部',repeat:'反复卡住',blank:'漏答',doubt:'答对存疑',wrong:'答错或部分得分',hold:'待核原稿',due:'已到期'};
const causeGuide={'概念不清':'合上讲义，先复述定义，再写一个不满足条件的反例。','条件看漏':'重读题目，把限制、单位和范围各圈一次，再动笔。','运算出错':'保留中间值，最后把结果代回去。','语法或格式':'检查名称、大小写、符号和输出格式。','步骤不完整':'写下中间依据，再按给分点从头检查。','时间不足':'先做能拿到的步骤，卡住先标记，留出末尾检查时间。','猜对了':'遮住选项和答案，先自己说出理由。','其他':'记录第一处犹豫和下次能执行的一步。','未标错因':'打开原稿，在“我的错因”中记下第一处卡点。'};
function focusLink(s){
 if(!s.errors.length&&!s.due.length&&!s.open.length)return null;
 const repeat=s.errors.filter(g=>s.states[g].misses>1);
 return to('focus',[span('mk-symbol',ic('target')),box('ex-grow',strong('按错因复习'),note((repeat.length?'反复卡住 '+repeat.length+' 组 · ':'')+'把漏答、答错、存疑和待核分开看。')),span('mk-intro-end','找薄弱点',ic('go'))],'mk-intro');
}
function focusPage(type,area,s){
 const z=zoneNames.includes(area)?area:'',sel=own(issueLabels,type)?type:'all';
 const list=trouble(s),local=list.filter(t=>!z||t.q.z===z);
 const match=(t,name)=>name==='all'||(name==='repeat'?t.repeat:t.type===name);
 const subset=local.filter(t=>match(t,sel));
 const byCause=[...new Set(subset.map(a=>a.cause))].sort((a,b)=>subset.filter(t=>t.cause===b).length-subset.filter(t=>t.cause===a).length);
 const filter=select('复盘方向',[['','全部方向'],...Object.entries(areas)],z);
 filter.onchange=()=>nav('focus/'+sel+'/'+filter.value);
 const cause=select('按错因筛选',[['','全部错因'],...byCause.map(k=>[k,k+' · '+subset.filter(t=>t.cause===k).length+' 组'])],'');
 const result=box('st-focused');
 const refresh=()=>{
  const rows=subset.filter(t=>!cause.value||t.cause===cause.value);
  const batch=rows.filter(t=>t.type!=='hold').slice(0,6),hold=rows.find(t=>t.type==='hold');
  const choices=rows.filter(t=>!['hold','due'].includes(t.type));
  const top=cause.value||byCause.find(c=>c!=='未标错因'&&choices.some(t=>t.cause===c));
  const advice=top?causeGuide[top]||causeGuide['其他']:hold?'先核对未评的原稿，再决定练什么。':'每个考点只列一条。打开原稿，标记最早出错的一步。';
  const total=rows.length;
  let cap=20;
  const details=box('ex-pane st-lines');
  const more=bt('再显示 20 组',()=>{cap+=20;draw()},'line small');
  const draw=()=>{
    const rendered=rows.slice(0,cap).map(t=>{
     const label=t.type==='hold'?'核对原稿':t.type==='due'?'看上次':'看原稿';
     const noteText=db.notes[t.g]?.text;
     return box('st-line',box('ex-grow',chips(areaTag(t.q.z),tag(issueLabels[t.type],t.type==='hold'?'blue':t.type==='due'?'':'hot'),t.repeat&&tag('累计 '+t.tries+' 次未过','hot'),t.loss>0&&tag('当次少得 '+t.loss+' 分')),
      h('h3','',t.q.topic),note(t.r.title+' · 第 '+(t.i+1)+' 题 · '+t.cause),noteText&&note(noteText)),
      row(to('report/'+t.r.id+'/'+t.i,label,'ex-under'),to('#/lesson/'+t.q.u+'/first','回课堂','ex-under'),t.type!=='hold'&&bt('换题',()=>start([t.next],t.q.topic+' · 错因复测','retest'),'line small',{'aria-label':'换题 · '+t.q.topic})));
    });
    details.replaceChildren(...rendered);
    more.hidden=total<=cap;
   };
   draw();
   result.replaceChildren(...(total?[box('st-kick',box('ex-grow',span('ex-kicker','当前 '+total+' 组'),h('h2','',top?'先处理「'+top+'」':hold?'先核原稿':rows[0].q.topic),note(advice)),row(hold&&nextLink('report/'+hold.r.id+'/'+hold.i,'继续核分','line small'),batch.length>0&&bt('换题练 '+batch.length+' 组',()=>start(batch.map(t=>t.next),'按错因复习 · '+(top||issueLabels[sel]),'retest'),'primary small'))),details,more]:
    [empty('当前没有这样的题','换个训练方向，或者先做一次独立复测。','solo','去独立复测')]));
 };
 cause.onchange=refresh;refresh();
 return [to('book',[ic('back'),'全部错题'],'ex-back'),heading('按错因复习','按考点合并仍需处理的题，待核原稿优先。相同考点的错因以最近保存的笔记为准。'),
   box('ex-filters st-filter',Object.entries(issueLabels).map(([k,t])=>to('focus/'+k+(z?'/'+z:''),t+' '+local.filter(v=>match(v,k)).length,k===sel?'selected':'',{'aria-current':k===sel?'page':null}))),
   box('ex-toolbar st-focus-filter',label('训练方向',filter),label('失分原因',cause),nextLink('sprint','按时间练','line')),
   note('反复卡住指该组累计未过至少两次、目前仍待订正。它与漏答、答错、存疑有交集，不重复组卷。'),result];
}
function skillsCheck(r){
 const code=r?.form||r?.paperId;
 if(!r||!own(C.forms,code)||C.forms[code].subject!=='s')return null;
 const v=summary(r),side=C.forms[code].form;
 const weak=!v.pending&&v.earned<60;
 const parts=['web_design','office'].map(z=>{
   const data=summary(r,groupsOf(r,z));
   return {z,data};
 });
 const label=(part)=>part.data.pending?'待核 '+part.data.pending+' 题':part.data.earned+' / '+part.data.max+' 分';
 const first=parts.slice().sort((a,b)=>a.data.earned-b.data.earned)[0];
 return box('ex-pane st-check'+(weak?' st-check-warn':''),info('单独看技能',null,to('workshop/'+labSide(side),'上机核验 ›','ex-under')),
   box('st-skill-row',parts.map(part=>to('map/'+part.z,[areaTag(part.z),strong(label(part)),ic('go')],'st-skill-item'))),
   v.pending?note('技能还有 '+v.pending+' 题待核，核完再判断需要补的方向。'):
   weak?h('p','',strong('本次技能自测低于 60 分。'),'先补'+areas[first.z]+'，再去核对一次成品。'):note('技能自测 '+v.earned+' 分。仍需实际操作并检查成品。'),
   note('2026 年普通考生录取规则单列技能成绩，低于 60 分会取消录取资格。本站为自编练习，不能据此判断 2027 年录取结果。',ref(urls.guide,'查看 2026 年招生简章'))); 
}
function skillBanner(x){
 const slot=x.slots.find(t=>t.p.subject==='s');
 return slot?.r?skillsCheck(slot.r):null;
}
function paceNotice(r){
 const banner=h('div',{class:'st-clock-note',role:'status','aria-live':'polite','data-ex-final':'',hidden:true});
 paintFinal(r,banner);return banner;
}
function paintFinal(r,el){
 if(!r?.limit||!el)return;
 const sec=remaining(r);
 const warnSec=r.limit>=20?900:r.limit>=10?300:120;
 const urgentSec=r.limit>=20?300:120;
 const level=sec<=urgentSec?2:sec<=warnSec?1:0;
 el.hidden=level===0;
 if(!level)return;
 const ck=C.inspectRun(r);
 const lead=level===2?(urgentSec===300?'最后 5 分钟':'最后 2 分钟'):(warnSec===900?'最后 15 分钟':'最后 5 分钟');
 const task=ck.blank.length?'先查 '+ck.blank.length+' 道空白':ck.alerts.length?'核对 '+ck.alerts.length+' 道格式提醒':ck.flagged.length?'回看 '+ck.flagged.length+' 道存疑':'检查题号、单位和答案';
 const msg=lead+' · '+task+'。';
 if(el.textContent!==msg)el.textContent=msg;
 el.classList.toggle('urgent',level===2);
}

// Selections are indexed by question, since two questions on the same passage can use different evidence.
const readingCues={"r1_1a":["13","14"],"r1_2a":["22","23"],"r1_3a":["24"],"r1_4a":["35"],"r1_5a":["43","44"],"r1_1b":["14"],"r1_2b":["23"],"r1_3b":["34"],"r1_4b":["41"],"r1_5b":["53","54"],"r2_1a":["13"],"r2_2a":["23","24","25"],"r2_3a":["33"],"r2_4a":["42","43"],"r2_5a":["53","54"],"r2_1b":["13"],"r2_2b":["23","24","25"],"r2_3b":["32"],"r2_4b":["41","42"],"r2_5b":["53","54"],"r3_1a":["13"],"r3_2a":["22"],"r3_3a":["33"],"r3_4a":["44"],"r3_5a":["51","52"],"r3_1b":["14"],"r3_2b":["22"],"r3_3b":["34","35"],"r3_4b":["42","43"],"r3_5b":["52","53"],"r4_1a":["12"],"r4_2a":["13"],"r4_3a":["21"],"r4_4a":["25"],"r4_5a":["33"],"r4_1b":["12"],"r4_2b":["21"],"r4_3b":["24"],"r4_4b":["42"],"r4_5b":["43"],"fxe21a":["11","13"],"fxe22a":["26"],"fxe23a":["33","34"],"fxe24a":["41","42","43"],"fxe25a":["45","46"],"fxe21b":["13"],"fxe22b":["21","22"],"fxe23b":["25","26"],"fxe24b":["33","34"],"fxe25b":["45"],"fxe21t":["11","12","13"],"fxe22t":["14"],"fxe23t":["22"],"fxe24t":["31"],"fxe25t":["34","35"],"fxe26a":["12"],"fxe27a":["21","24"],"fxe28a":["25"],"fxe29a":["35","36"],"fxe30a":["41","42","43"],"fxe26b":["13"],"fxe27b":["21"],"fxe28b":["22","23"],"fxe29b":["32"],"fxe30b":["43","44","46"],"fxe26t":["11"],"fxe27t":["14"],"fxe28t":["22"],"fxe29t":["24","25"],"fxe30t":["31","32"],"fxe31a":["13","14"],"fxe32a":["22","23"],"fxe33a":["32"],"fxe34a":["43","44"],"fxe35a":["46","47"],"fxe31b":["11","12","13"],"fxe32b":["21","23"],"fxe33b":["25"],"fxe34b":["34"],"fxe35b":["44","45"],"fxe31t":["11"],"fxe32t":["13"],"fxe33t":["23"],"fxe34t":["24","25"],"fxe35t":["32","33"],"fxe36a":["13"],"fxe37a":["22"],"fxe38a":["31"],"fxe39a":["41"],"fxe40a":["44"],"fxe36b":["11"],"fxe37b":["13"],"fxe38b":["23","24"],"fxe39b":["32"],"fxe40b":["42"],"fxe36t":["11"],"fxe37t":["12"],"fxe38t":["21"],"fxe39t":["22"],"fxe40t":["31","32"]};
Object.assign(readingCues,{"fxe21c":["14"],"fxe22c":["25"],"fxe23c":["31"],"fxe24c":["42"],"fxe25c":["45"],"fxe26c":["24"],"fxe27c":["25"],"fxe28c":["33"],"fxe29c":["44"],"fxe30c":["42"],"fxe31c":["22"],"fxe32c":["24"],"fxe33c":["34"],"fxe34c":["42"],"fxe35c":["46"],"fxe36c":["12"],"fxe37c":["21"],"fxe38c":["33"],"fxe39c":["41"],"fxe40c":["43"],"fxe21d":["22"],"fxe22d":["23"],"fxe23d":["32"],"fxe24d":["44"],"fxe25d":["52"],"fxe26d":["13"],"fxe27d":["24"],"fxe28d":["34"],"fxe29d":["42"],"fxe30d":["41"],"fxe31d":["23"],"fxe32d":["34"],"fxe33d":["35"],"fxe34d":["24"],"fxe35d":["42"],"fxe36d":["13"],"fxe37d":["22"],"fxe38d":["31"],"fxe39d":["33"],"fxe40d":["41"]});
function readingLines(q){
 const p=passages[q.passage];
 return p.body.split('\n\n').map((paragraph,i)=>paragraph.split(/(?<=[.!?])\s+/).map((t,j)=>({key:String(i+1)+String(j+1),n:i+1,line:j+1,t})));
}
function readingArticle(q,rows){
 const p=passages[q.passage];
 return h('article',{class:'ex-passage',lang:'en'},span('ex-kicker','Reading '+q.passage[1]+'　/　'+p.words+' words'),h('h2','',p.title),rows);
}
function readingParagraphs(lines,paint){
 return lines.map((group,i)=>h('p',{'data-paragraph':i+1},group.map((v,j)=>[j?' ':'',paint(v)])));
}
function activeArticle(q,r){
 const k=q.id,lines=readingLines(q);
 const picks=new Set(r.lines?.[k]||[]);
 const status=h('span',{class:'rd-count',role:'status','aria-live':'polite'});
 const cues=bt('划依据',()=>{enabled=!enabled;refresh()},'line small',{'aria-pressed':'false'});
 const clear=bt('清除',()=>{if(!alive()||!picks.size)return;picks.clear();storeLines()},'subtle small',{'aria-label':'清除本题划线'});
 let enabled=false;
 function alive(){return db.current===r&&r.ids[r.pos]===k&&!expired()}
 function storeLines(){
   r.lines??={};
   if(picks.size)r.lines[k]=[...picks].sort();else delete r.lines[k];
   save();refresh();
 }
 function choose(code){
   if(!enabled||!alive())return;
   if(picks.has(code))picks.delete(code);
   else if(picks.size<3)picks.add(code);
   else {status.textContent='已划 3 句，先点原句取消';return}
   storeLines();
 }
 const nodes=[];
 const body=readingParagraphs(lines,v=>{
  const target=h('span',{'data-read-key':v.key,class:'rd-sentence',onclick:()=>choose(v.key),onkeydown:e=>{
    if(enabled&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();if(!e.repeat)choose(v.key)}
  }},v.t);
  nodes.push(target);return target;
 });
 function refresh(){
   cues.textContent=enabled?'结束划线':'划依据';
   cues.setAttribute('aria-pressed',String(enabled));
   clear.hidden=!picks.size;
   status.textContent=enabled?'点原句可选或取消 · '+picks.size+'/3':picks.size?'本题已划 '+picks.size+' 句':'可选 3 句，不计分';
   for(const node of nodes){
    const selected=picks.has(node.dataset.readKey);
    node.classList.toggle('rd-chosen',selected);
    if(enabled){node.setAttribute('role','button');node.setAttribute('tabindex','0');node.setAttribute('aria-pressed',String(selected))}
    else for(const attr of ['role','tabindex','aria-pressed'])node.removeAttribute(attr);
   }
 }
 refresh();
 return readingArticle(q,[box('rd-tools',cues,status,clear),body]);
}
function reviewArticle(q,r){
 const refs=readingCues[q.id]||[],selected=r.lines?.[q.id]||[],lines=readingLines(q);
 return readingArticle(q,readingParagraphs(lines,v=>{
   const chosen=selected.includes(v.key),source=refs.includes(v.key);
   if(!chosen&&!source)return v.t;
   const tip=chosen&&source?'我的划线与参考依据重合':chosen?'我的划线':'参考依据';
   return h('span',{class:'rd-sentence'+(chosen?' rd-chosen':'')+(source?' rd-source':''),title:tip},v.t);
 }));
}
function readingReview(q,r,m){
 const cues=readingCues[q.id],mine=r.lines?.[q.id]||[],dict=readingLines(q).flat();
 const common=mine.filter(v=>cues.includes(v));
 function quote(v){
  return box('rd-quote',span('rd-where','第 '+v.n+' 段 · 第 '+v.line+' 句',mine.includes(v.key)&&cues.includes(v.key)?'　与你所划相同':''),h('p',{lang:'en'},v.t));
 }
 const extra=mine.filter(v=>!cues.includes(v));
 const message=mine.length?(common.length?'你划的 '+mine.length+' 句里有 '+common.length+' 句和参考依据相同。':'你选的句子不同，试着找出题干和原文之间的对应词。')+'划线只供复盘，不计分。':'先读这里，再回原文检查前后关系。划线不计分。';
 const full=detail('看上下文',note('黄色为参考依据，蓝线为你选的句子。'),reviewArticle(q,r));
 full.addEventListener('toggle',()=>{
  if(!full.open)return;
  const el=full.querySelector('.ex-passage'),hit=el?.querySelector('.rd-source');
  if(el&&hit)el.scrollTop+=hit.getBoundingClientRect().top-el.getBoundingClientRect().top-Math.min(70,el.clientHeight*.22);
 });
 const variant=C.variantsFor(q);
 const raw=r.a[q.id],number=typeof raw==='string'&&C.clean(raw)?C.clean(raw).replace(/[.!?。]+$/,'').trim().split(' ').length:0;
 const oldKey=q.short&&m.flag==='miss'&&!r.shortRule&&C.objective(q,raw);
 const clarification=!q.short||!number?null:number>3?'原稿共 '+number+' 词，超出 3 词上限。保留问句要求的核心信息。':oldKey?'本次保留旧版判分。新开练习已接受这一写法。':m.flag==='miss'?'未匹配到收录的写法。请对照原句检查意思和词数，其他合理表达可能未被收录。':null;
 return box('rd-review',h('h3','','原文依据'),note(message),dict.filter(v=>cues.includes(v.key)).map(quote),
   clarification&&note(clarification),
   extra.length?detail('对照我的其他划线 · '+extra.length+' 句',dict.filter(v=>extra.includes(v.key)).map(quote)):null,
   full,variant.length?detail('其他可接受的写法',note('新开练习还接受下列短答，仍限制在三个英文词以内。'),h('p',{class:'rd-more',lang:'en'},variant.join(' / '))):null);
}

function passageView(q){
 const p=passages[q.passage];if(!p)return;
 return h('article',{class:'ex-passage',lang:'en'},span('ex-kicker','Reading '+q.passage.slice(1,2)+'　/　'+p.words+' words'),h('h2','',p.title),p.body.split('\n\n').map(t=>h('p','',t)));
}
const attachedFiles={"会标.svg": "data:application/octet-stream;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMTIiIGhlaWdodD0iMTEyIiB2aWV3Qm94PSIwIDAgMTEyIDExMiI+PHJlY3QgeD0iNCIgeT0iNCIgd2lkdGg9IjEwNCIgaGVpZ2h0PSIxMDQiIHJ4PSIyNyIgZmlsbD0iIzFkNGFkZiIvPjxwYXRoIGZpbGw9IiNmZmYiIGQ9Ik0yMCAzMFEzOSAyNyA1MiAzOVY4NlEzOSA3NCAyMCA3N1pNNjAgMzlRNzMgMjcgOTIgMzBWNzdRNzMgNzQgNjAgODZaIi8+PHBhdGggZmlsbD0iI2UxZmM1NyIgZD0iTTU1IDMzUTUxIDEyIDc2IDE0UTc0IDMyIDU1IDMzIi8+PC9zdmc+DQo=", "放映备选.txt": "data:application/octet-stream;base64,77u/56ysIDEg6aG1ICAg6Ieq6KGM6L2m5a6J5YWo5qOA5p+lDQrlia/moIfpopggICDlkajkupTmlL7lrablkI7vvIzkvZPogrLppobpl6jliY0NCuesrCAyIOmhtSAgIOS4ieS4quajgOafpeeCuQ0K56ys5LiA6aG5ICAg56Gu6K6k5Yi56L2m54G15pWPDQrnrKzkuozpobkgICDop4Llr5/ova7og47mmK/lkKblrozlpb0NCuesrOS4iemhuSAgIOaguOWvueeBr+WFieS4juWPjeWFiei0tA0K56ysIDMg6aG1ICAg5b+X5oS/5pyN5Yqh5pe26Ze0DQrnrKzkuIDnu4QgICAxNTozMA0K56ys5LqM57uEICAgMTY6MDANCuesrOS4iee7hCAgIDE2OjMwDQo=", "放映素材.txt": "data:application/octet-stream;base64,77u/56ysIDEg6aG1ICAg5qCh5Zut5Y2I6Ze06ZiF6K+76K6h5YiSDQrlia/moIfpopggICDlj6rpnIDkuIDmnKzkuablkozljYHkupTliIbpkp8NCuesrCAyIOmhtSAgIOS4ieatpeWKoOWFpQ0K56ys5LiA5q2lICAg5Yiw5LiA5qW85pyN5Yqh5Y+w55m76K6wDQrnrKzkuozmraUgICDlnKjmjqjojZDkuabmnrbpgInkuIDmnKzkuaYNCuesrOS4ieatpSAgIOWGmeS4gOW8oOS4jei2hei/h+S6lOWNgeWtl+eahOS5puetvg0K56ysIDMg6aG1ICAg5LiL5ZGo5a6J5o6SDQrlkajkuowgICDnp5Hmma7pmIXor7sNCuWRqOWbmyAgIOWkluivreivu+S5puS8mg0K5ZGo5LqUICAg5paw5Lmm5Lqk5o2iDQo=", "春季借阅.csv": "data:application/octet-stream;base64,77u/5a2m5Y+3LOWwj+e7hCzmlbDph48s5Y2V5Lu3LOmHkeminQ0KMDAxNyzpnZIsMiwxMiwNCjAwMDQs55m9LDQsNSwNCjAwMzIs6Z2SLDMsMTUsDQowMTM2LOeZvSwxLDEwLA0KMDA1MizpnZIsNSw0LA0KMDAwOCznmb0sMiw4LA0K", "校园开放日.txt": "data:application/octet-stream;base64,77u/5qCh5Zut5byA5pS+5pelDQrlv5fmhL/mnI3liqHkuK3lv4MNCuOAkOWIhumhteOAkQ0K5LiA44CB6Lev57q/DQrvvIjkuIDvvInpm4blkIgNCjA5OjAwIOWcqOS4nOmXqOmbhuWQiO+8jOWQhOe7hOmihuWPlui3r+e6v+WNoeOAgg0K77yI5LqM77yJ5Y+C6KeCDQrlhYjliLDlrp7pqozmpbzvvIzlho3liLDkv6Hmga/kuK3lv4PvvIzmnIDlkI7lnKjpo5/loILkvJHmga/jgIINCuS6jOOAgeS/nemanA0K77yI5LiA77yJ6IGU57O7DQrmiYDmnInnu4Tplb/pnIDopoHlnKjmtLvliqjlvIDlp4vliY3noa7orqTntKfmgKXogZTns7vkurrjgIINCu+8iOS6jO+8ieaAu+e7kw0K5b2T5pelIDE2OjAwIOWJje+8jOWQhOe7hOS6pOWbnui3r+e6v+WNoeW5tua4heeCueiuvuWkh+OAgg0K", "校园读书节.txt": "data:application/octet-stream;base64,77u/5qCh5Zut6K+75Lmm6IqCDQrlrabnlJ/pmIXor7vljY/kvJoNCuOAkOWIhumhteOAkQ0K5LiA44CB5rS75Yqo5a6J5o6SDQrvvIjkuIDvvInml7bpl7TkuI7lnLDngrkNCuWRqOS4iSAxNDowMO+8jOWcqOWbvuS5pummhuS6jOWxguetvuWIsOOAguivt+W4puS4iuWAn+mYheWNoeOAgg0K77yI5LqM77yJ6K+75Lmm6KeSDQrmr4/kurrlh4blpIcgMSDliIbpkp/liIbkuqvkuIDmnKzmlrDkuabvvIzlubborrDlvZXkuIDmnaHlkIzkvLTmjqjojZDjgIINCuS6jOOAgeaKpeWQjemhu+efpQ0K77yI5LiA77yJ5oql5ZCN5pa55byPDQrlkajkuIAgMTc6MDAg5YmN5bCG5oql5ZCN5L+h5oGv5Lqk57uZ54+t6ZW/44CCDQrvvIjkuozvvInnjrDlnLrmj5DphpINCuivt+WwhuaJi+acuuiuvuS4uumdmemfs+OAguaVo+WcuuWQjuaKiuW6p+akheaUvuWbnuWOn+WkhOOAgg0K", "秋季活动.csv": "data:application/octet-stream;base64,77u/5rS75Yqo5Y+3LOWcuuWcsCzmiqXlkI0s5a6e5YiwLOWHuuWLpOeOhw0KMDAxLOS4nOWOhSw0MCwzMCwNCjAwMizopb/ljoUsMjAsMjAsDQowMDMs5Lic5Y6FLDUwLDQ1LA0KMDA0LOilv+WOhSwyNSwxNSwNCjAwNSzkuJzljoUsMTAsOCwNCjAwNizopb/ljoUsMjAsMTYsDQo="};
function prompt(q){
 if(q.written)return box('ex-ask',chips(tag('闭卷手写'),tag('建议 '+q.minutes+' 分钟')),writtenBlocks(q.stem));
 const i=q.stem.indexOf('\n'),code=['c_language','database'].includes(q.z)&&i>=0&&!isLab(q);
 return box('ex-ask',code?[maths(q.stem.slice(0,i)),h('pre','ex-code-text',q.stem.slice(i+1))]:maths(q.stem,'ex-maintext'),
  q.table&&table(q.table[0],q.table.slice(1)),
  q.files&&[row(q.files.map(f=>h('a',{class:'ex-btn light small',href:attachedFiles[f],download:f},'↓ ',f))),detail('在这里读原始材料',h('pre','ex-code-text',q.material))],
  q.preview==='tiles'&&box('ex-target',span('ex-kicker','宽屏参考'),box('ex-mini', [['借阅','查找图书'],['自习','预约座位'],['活动','查看日程']].map(([t,d])=>box('',strong(t),span('',d))))));
}
function statusRun(r){
 const count=r.ids.filter(k=>answered(bank[k],r.a[k])).length,marks=r.ids.filter(k=>r.flags[k]).length;
 return {count,blank:r.ids.length-count,marks};
}
function updateCard(r){
 if(!r||db.current!==r||!isExam()||nowPage()!=='run')return;
 const st=statusRun(r);
 if(r.limit)paintFinal(r,document.querySelector('[data-ex-final]'));
 for(const n of all('[data-ex-total]'))n.textContent=st.count+' / '+r.ids.length;
 for(const n of all('[data-ex-marks]'))n.textContent='未答 '+st.blank+' · 存疑 '+st.marks;
 for(const n of all('progress[data-ex-count]'))n.value=st.count;
 // A closed mobile dialog can remain in the DOM until its async close event fires.
 all('#exam-app [data-qnav],dialog[open] [data-qnav]').forEach(n=>{
   const i=Number(n.dataset.qnav),k=r.ids[i];
   if(!k||!bank[k])return;
   const done=answered(bank[k],r.a[k]);
   n.classList.toggle('is-done',done);
   n.classList.toggle('is-flagged',!!r.flags[k]);
   n.setAttribute('aria-label','第 '+(i+1)+' 题，'+(done?'已答':'未答')+(r.flags[k]?'，存疑':''));
 });
}
function switchPos(r,pos){
 if(db.current!==r||expired())return;
 const target=bounds(pos,r.ids.length-1);
 if(target===r.pos)return;
 collectTime();timeEntry=null;r.pos=target;save();
 const view=find('exam-app');
 const dist=view?.querySelector('.ex-passage')?.scrollTop||0;
  const readingMode=view?.querySelector('.mk-reader')?.getAttribute('data-mode');
 const oldkey=view?.querySelector('[data-ex-id]')?.getAttribute('data-ex-id');
 const newkey=r.ids[r.pos];
 repaint();
 if(bank[oldkey]?.passage&&bank[oldkey].passage===bank[newkey].passage){
   const pane=find('exam-app')?.querySelector('.ex-passage');
   if(pane){if(readingMode&&pane.closest('.mk-reader'))setReading(pane.closest('.mk-reader'),readingMode);pane.scrollTop=dist;}
 }
}
function sampleControls(q,field,r){
 const txt=h('pre',{class:'ex-code-text',role:'status',hidden:true});
 const action=bt([ic('play'),'试跑示例'],async()=>{
   if(expired()||db.current!==r)return;
   action.disabled=true;txt.hidden=false;txt.textContent='正在运行…';
   const val=field.value;
   try{let t=await Lab.test(q,val,true);txt.textContent=field.value===val?t.msg:'输入已修改，请重新试跑。'}
   catch{txt.textContent='示例暂未运行，请交卷后对照代码核验。'}finally{action.disabled=false;}
 },'line small');
 field.addEventListener('input',()=>{txt.hidden=true});
 return box('ex-lab',row(action,note('只跑可见示例。交卷后再测试其他数据。')),txt);
}
function designControls(q,field){
 const display=box('ex-preview');display.hidden=true;
 const frame=h('iframe',{sandbox:'',title:'静态网页预览',height:225,referrerpolicy:'no-referrer'});
 const dim=span('ex-kicker','');
 const view=n=>{display.hidden=false;frame.style.width=n+'px';frame.srcdoc=Lab.safePreview(field.value);dim.textContent='预览宽度 '+n+' 像素';};
 const sizes=q.recall&&q.u===86?[375,...(q.side?[600,601]:[640,641]),900]:q.preview==='tiles'?[375,...(q.side?[600,601]:[640,641]),900,960]:[375,720];
 display.append(dim,box('ex-frame',frame));
 return box('ex-lab',row(sizes.map(n=>bt(n+' px',()=>view(n),'line small'))),note('静态预览仅支持基础标签和 <style>，禁用脚本、外链和提交。修改后点尺寸刷新。'),display);
}
function answerControls(q,r){
 const k=q.id;
 const store=v=>{
  if(db.current!==r||expired())return;
  r.a[k]=v;save();updateCard(r);
 };
 if(r.mode==='station'&&C.stationOffice(k))return stationPicker(q,r,null);
 const meter=h('p',{class:'ex-note','aria-live':'polite'});
 const out=box('ex-answer');
 if(q.opts){
  const multi=q.kind==='multi';
  const list=h('fieldset',{class:'ex-pick'},h('legend','ex-sr',multi?'选择所有正确选项':'选择一个答案'));
  q.opts.forEach((text,i)=>{
    let ctrl=h('input',{type:multi?'checkbox':'radio',name:'answer-'+k,value:String(i),checked:r.a[k]?.includes(text)});
    ctrl.addEventListener('change',()=>{
     const values=[...list.querySelectorAll('input:checked')].map(t=>q.opts[Number(t.value)]);
     store(values);
    });
    list.append(h('label','ex-choice',ctrl,span('ex-letter',String.fromCharCode(65+i)),maths(text),ic('check')));
  });
  out.append(list,row(bt('清空选择',()=>{list.querySelectorAll('input').forEach(n=>n.checked=false);store([])},'subtle small'),note(multi?'可多选，少选或多选均不得分。':'单选题')));
 }else{
   const lab=isLab(q),long=lab||q.kind==='write';
   const help=q.seventh&&q.preview?'请把 HTML 写在前面，说明和计算过程可写在代码之后的 HTML 注释中':q.codeAnswer?'书面作答 · 写出代码和必要说明':lab?'输入代码':q.preview?'编写 HTML 与 CSS':q.short?'简答 · 不超过 3 个英文单词':q.counter==='words'?'用英语写在下方':q.practical?'写下操作与核验结果':long?(q.z!=='math'?'按题目要求写出完整作答':'写下推导过程与结果'):'填写答案';
   const el=h(long?'textarea':'input',{name:'response',id:'ex-response','aria-label':help,autocomplete:'off',autocapitalize:'off',spellcheck:'false',type:long?null:'text',rows:long?(lab||q.preview||q.codeAnswer?11:8):null,maxlength:long?8000:200,
    placeholder:lab?'在这里写代码…':q.short?'在此填写简短答案…':long?'按题目要求独立作答…':'只填写答案，不带单位…',class:'ex-response'+(lab||q.preview||q.codeAnswer?' ex-script':'')});
   el.value=r.a[k]??q.template??'';
   function updated(){
     const letter=q.seventh&&q.u===31;
     const shortCount=q.short?C.shortWordCount(el.value):0;
     let n=q.short?shortCount:numWords(letter?el.value.replace(/[（(]\s*[1-4]\s*[)）]/g,' ').replace(/\b([ap])\.\s*m\./gi,'$1m'):el.value);
     const issue=q.kind==='input'&&!q.short?C.inspectAnswer(q,el.value,r):null;
     const warn=q.short?shortCount>3:!!issue;
     meter.classList.toggle('ex-meter-warn',warn);
     meter.textContent=letter?'已写 '+n+' 词 · 建议 80–110 词，标号 (1)–(4) 不计':q.counter==='words'?'已写 '+n+' 词':q.short?(shortCount>3?'已超出 3 词上限（当前 '+shortCount+' 词），交卷将记 0 分，请精简。':'已写 '+shortCount+' / 3 词'):long?el.value.length+' / 8000 字符':issue?issue.message+'。':C.formatHint(q);
   }
   updated();
   el.addEventListener('input',()=>{updated();store(el.value)});
   out.append(h('label',{for:'ex-response',class:'ex-label'},help),el,meter);
   if(r.mode==='station')out.prepend(stationPicker(q,r,el));
   if(q.written)out.append(wrPaperToggle(q,r,el,store,meter,updated));
   if(q.practical&&r.mode!=='station'){
    const kind=q.recall&&window.OfficeCheck.extension(q);
    if(kind)out.append(note('请保留 .'+kind+' 可编辑副本。交卷后可在本题解析页选择文件，检查结构并按原稿核分。'));
    const check=h('input',{type:'checkbox',name:'performed',checked:r.performed[k]});
    check.addEventListener('change',()=>{if(db.current===r&&!expired()){r.performed[k]=check.checked;save();updateCard(r)}});
    out.append(h('label','ex-check',check,'我已实际制作并核验成品'),note('只写方案可以比对步骤。完成并核验成品后才计实操分。'));
   }
   if(lab)out.append(sampleControls(q,el,r));
   if(q.preview)out.append(designControls(q,el));
 }
 return out;
}
function openSubmitCheck(r,{isLog=false,onJump,onConfirm,extraNotes=[]}){
 if(db.current!==r||(!isLog&&expired()))return;
 const ck=C.inspectRun(r);
 if(!ck)return;
 let submitting=false;
 const d=h('dialog',{class:'ex-dialog ex-submit-dialog','aria-labelledby':'ex-submit-title','data-submit-check':''});
 const close=()=>d.close();
 const go=idx=>{
  close();
  if(db.current!==r||(!isLog&&expired()))return;
  onJump(idx);
 };
 const finishNow=()=>{
  if(submitting)return;
  submitting=true;
  close();
  if(db.current!==r)return;
  onConfirm();
 };
 const numBtn=(item,kind,label)=>h('button',{
  type:'button',
  class:'ex-check-num is-'+kind,
  'data-check-jump':String(item.index),
  'data-check-kind':kind,
  'aria-label':'回到第 '+item.no+' 题（'+label+(item.pts?'，'+item.pts+' 分':'')+'）',
  onclick:()=>go(item.index)
 },String(item.no));
 const numGrid=(items,kind,label,groupId)=>{
  const head=items.length>18?items.slice(0,12):items;
  const tail=items.length>18?items.slice(12):[];
  return [
   h('div',{class:'ex-check-nums',role:'group','aria-labelledby':groupId},head.map(it=>numBtn(it,kind,label))),
   tail.length?h('details','ex-check-more',h('summary','','展开其余 '+tail.length+' 题'),h('div',{class:'ex-check-nums',role:'group','aria-label':'其余'+label+'题号'},tail.map(it=>numBtn(it,kind,label)))):null
  ];
 };
 const titleText=isLog?(ck.needsReview?'登记前检查':'核对卷别后登记？'):(ck.needsReview?'交卷前检查':'确认交卷？');
 const headBar=box('ex-check-head',h('h2',{id:'ex-submit-title',tabindex:'-1',autofocus:true},titleText),
  !isLog&&r.limit?span('ex-check-clock',ic('clock'),h('b',{role:'timer','data-ex-timer':'',class:'ex-digits'+(remaining(r)<=120?' urgent':'')},fmtTime(remaining(r)))):null);
 const stats=box('ex-check-summary'+(ck.alerts.length?'':' three'),
  box('ex-check-stat',span('',isLog?'已录':'已答'),strong(ck.answered+' / '+ck.total)),
  box('ex-check-stat'+(ck.blank.length?' is-warn':''),span('',isLog?'未录':'未答'),strong(ck.blank.length+' 题'),ck.blankPoints?span('ex-check-sub','共 '+ck.blankPoints+' 分'):null),
  box('ex-check-stat'+(ck.flagged.length?' is-flag':''),span('','存疑'),strong(ck.flagged.length+' 题')),
  ck.alerts.length?box('ex-check-stat is-alert',span('','需核对'),strong(ck.alerts.length+' 题')):null);
 const body=h('div',{class:'ex-check-body',tabindex:0,role:'region','aria-label':'逐题检查'});
 if(ck.alerts.length){
  body.append(box('ex-check-group',
   h('h3',{id:'ex-ck-alerts'},'建议先核对这 '+ck.alerts.length+' 题（点条目直达）'),
   h('div',{class:'ex-check-alerts',role:'group','aria-labelledby':'ex-ck-alerts'},ck.alerts.map(it=>h('button',{
    type:'button',class:'ex-check-alert-item','data-check-jump':String(it.index),'data-check-kind':'alert',
    'aria-label':'回到第 '+it.no+' 题：'+it.message,onclick:()=>go(it.index)
   },span('ex-check-ord','第 '+it.no+' 题'),span('ex-check-reason',it.message),ic('go'))))));
 }
 if(ck.blank.length){
  let partInfo=ck.parts.filter(p=>p.blank).map(p=>p.name+' '+p.blank+' 题（'+p.blankPoints+' 分）').join(' · ');
  if(!partInfo){
   const byArea=new Map();
   for(const it of ck.blank){const cur=byArea.get(it.area)||{n:0,pts:0};cur.n++;cur.pts+=it.pts;byArea.set(it.area,cur)}
   if(byArea.size>1)partInfo=[...byArea].map(([name,v])=>name+' '+v.n+' 题（'+v.pts+' 分）').join(' · ');
  }
  body.append(box('ex-check-group',
   h('h3',{id:'ex-ck-blank'},(isLog?'未录入':'未作答')+' · '+ck.blank.length+' 题（共 '+ck.blankPoints+' 分，点题号直达）'),
   partInfo?h('details','ex-check-more ex-check-parts',h('summary','',isLog?'按部分查看未录分值':'按部分查看未答分值'),note(partInfo)):null,
   ...numGrid(ck.blank,'blank',isLog?'未录入':'未作答','ex-ck-blank')));
 }
 if(ck.flagged.length){
  body.append(box('ex-check-group',
   h('h3',{id:'ex-ck-flag'},'标记存疑 · '+ck.flagged.length+' 题（点题号回看）'),
   ...numGrid(ck.flagged,'flag','标记存疑','ex-ck-flag')));
 }
 body.append(
  note(ck.blank.length?(isLog?'未录入的 '+ck.blank.length+' 题会按未作答记零分，并加入错题复测。':'还有 '+ck.blank.length+' 题未答。交卷后按零分记录，并加入待订正。'):(isLog?'登记后保留本次原稿，不可修改已录入的选项。':'全部题目已作答。交卷后保存本次原稿，进入分项分析和核对。')),
  ...(!isLog&&r.limit?[note('检查期间倒计时继续，到时将自动收卷。')]:[]),
  ...extraNotes.filter(Boolean));
 const confirmText=isLog?(ck.needsReview?'仍要登记':'确认登记'):(ck.needsReview?'仍要交卷':'确认交卷');
 const actions=box('ex-row ex-check-actions',
  bt(ck.needsReview?'返回继续':'返回',close,'light',{'data-check-cancel':''}),
  ck.needsReview&&ck.firstAttention>=0?bt(ck.firstLabel,()=>go(ck.firstAttention),'primary',{'data-check-primary-jump':String(ck.firstAttention)}):null,
  bt(confirmText,finishNow,ck.needsReview?'line ex-danger-line':'primary',{'data-check-confirm':''}));
 d.append(headBar,stats,body,actions);
 d.addEventListener('close',()=>d.remove(),{once:true});
 document.body.append(d);d.showModal();
}
function submit(r){
 if(db.current!==r||expired())return;
 if(r.mode==='station'&&r.ids.some(k=>activeReads.has(r.id+'#'+k)))return confirmBox('正在读取成品',note('请等读完后再交卷。倒计时仍在继续，文件未读完时到时会按上次收件结果计分。'),'知道了',()=>{});
 openSubmitCheck(r,{
  isLog:false,
  onJump:idx=>{
   if(idx!==r.pos)return switchPos(r,idx);
   const control=find('ex-response')||find('exam-app')?.querySelector('.ex-pick input:checked, .ex-pick input, .ex-qa input, .ex-qa textarea, .ex-qa button');
   control?.focus?.({preventScroll:true});
   control?.scrollIntoView?.({block:'center'});
  },
  onConfirm:()=>complete(r)
 });
}
function complete(r){
 if(db.current!==r)return;
 all('.ex-dialog[open]').forEach(d=>d.close());
 collectTime();timeEntry=null;C.finish(r);
 if(isExam()&&nowPage()==='run')nav('report/'+r.id,'replace');
 else {
  if(isExam())repaint(false);
  let n=find('ex-expired');
  if(!n){n=box('ex-expired');n.id='ex-expired';n.setAttribute('role','status');document.body.append(n)}
  n.replaceChildren('已到时，原稿已收卷。',to('report/'+r.id,'查看分析','ex-under',{onclick:()=>n.remove()}),bt('关闭',()=>n.remove(),'subtle small'));
 }
 if(r.mode==='station')gradeProducts();refreshHomeCard();
 if(r.mode!=='paperlog'&&r.ids.some(k=>isLab(bank[k])&&answered(bank[k],r.a[k])))Lab.grade();
}
function expired(){
 const r=db.current;
 if(!r||remaining(r)>0)return false;
 complete(r);return true;
}
function tick(){
 const r=db.current;if(!r||expired())return;
 if(r.form)paintBudget(r,document.querySelector('[data-mk-budget]'));
 if(r.limit)paintFinal(r,document.querySelector('[data-ex-final]'));
 all('[data-ex-timer]').forEach(node=>{
   const left=remaining(r),t=fmtTime(left);
   if(node.textContent!==t)node.textContent=t;
   node.classList.toggle('urgent',left<=120);
 });
}
function quickGrid(r){
 return box('ex-grid-nums',r.ids.map((id,i)=>{
   const done=answered(bank[id],r.a[id]);
   const tags=[done?'is-done':'',r.flags[id]?'is-flagged':''].join(' ');
   return h('button',{type:'button',class:tags,'data-qnav':i,'aria-current':r.pos===i?'step':null,'aria-label':'第 '+(i+1)+' 题，'+(done?'已答':'未答')+(r.flags[id]?'，存疑':''),onclick:()=>switchPos(r,i)},i+1);
 }));
}
function runPage(){
 const r=db.current;
 if(!r)return [heading('当前没有未交卷的练习'),db.history[0]?nextLink('report/'+db.history[0].id,'查看最近一次结果','primary'):nextLink('','返回今日复习','primary')];
 if(r.mode==='paperlog')return logPage(r);
 if(remaining(r)<=0){
  setTimeout(()=>expired(),0);
  return [heading('已到时，正在收卷…','正在保存本次原稿并转入结果页。')];
 }
 const i=r.pos,k=r.ids[i],q=bank[k],st=statusRun(r);
 const flag=bt([ic('flag'),'存疑'],()=>{
   if(db.current!==r||expired())return;
   r.flags[k]=!r.flags[k];flag.setAttribute('aria-pressed',String(r.flags[k]));save();updateCard(r);
 },'ex-flag small',{'aria-pressed':String(!!r.flags[k])});
 const timer=h('b',{role:'timer','data-ex-timer':'',class:'ex-digits'},fmtTime(remaining(r)));
 const sidebar=box('ex-side-inner',row(h('h2','','答题卡'),span('ex-count',h('strong',{'data-ex-total':''},st.count+' / '+r.ids.length))),
  h('progress',{'data-ex-count':'',max:r.ids.length,value:st.count,'aria-label':'作答进度'}),
  r.ids.length>1&&jumpTools(r),quickGrid(r),box('ex-legend',span('','已答'),span('','存疑'),span('','未答')),
  h('p',{class:'ex-note','data-ex-marks':''},'未答 '+st.blank+' · 存疑 '+st.marks),
  bt('交卷并核对',()=>submit(r),'primary full'),to('','保存并离开','ex-back'),
  note(r.limit?'离开页面仍计时，时间用完自动交卷。':'不限时，可以稍后回来。'));
 const content=h('div',{class:'ex-qa','data-ex-id':k},box('ex-qmeta',chips(tag('第 '+(i+1)+' 题','blue'),areaTag(q.z),tag(titleOf(k)),tag((r.mode==='station'?20:q.pts)+' 分')),flag),
     r.form&&mockPace(r),r.limit>0&&paceNotice(r),q.recall&&note('独立复测 · 合上资料，写完再对照给分点。'+(q.practical?'需实际制作并核验成品。':'')),r.mode==='station'?stationPrompt(q):prompt(q),answerControls(q,r),studyMode(q,r),
     box('ex-action-bar',bt([ic('back'),'上一题'],()=>switchPos(r,i-1),'line',{disabled:i===0}),span('ex-note',dual(i+1)+' / '+dual(r.ids.length)),i<r.ids.length-1?bt(['下一题',ic('go')],()=>switchPos(r,i+1),'primary'):bt('检查并交卷',()=>submit(r),'primary')));
 const mobileNav=bt([ic('list'),'答题卡'],()=>{
   const tall=r.form||r.ids.length>15;
   const dialog=h('dialog',{class:'ex-dialog ex-mob-nav'+(tall?' mk-sheet-dialog':''),'aria-label':'题号导航'},h('h2','','答题卡'),r.ids.length>1&&jumpTools(r,()=>dialog.close()),quickGrid(r),note('蓝色为已答，橙角为存疑。'),row(bt('返回作答',()=>dialog.close(),'line'),bt('交卷',()=>{dialog.close();submit(r)},'primary')));
   dialog.querySelectorAll('[data-qnav]').forEach(b=>b.addEventListener('click',()=>dialog.close()));
   dialog.onclose=()=>dialog.remove();document.body.append(dialog);dialog.showModal();
   const active=dialog.querySelector('[aria-current=step]');
   if(active&&tall){active.focus({preventScroll:true});active.scrollIntoView({block:'nearest',inline:'nearest'})}
 },'line small ex-mobile');
 return [box('ex-running-top',to('',[ic('back'),span('','暂离')],'ex-back',{'aria-label':'保存并暂离'}),h('h1',{tabindex:'-1'},r.title),h('span',{'data-save':'',class:'ex-note'},C.alert()?'仅本页保留':'已保存到本机'),span('ex-clock',ic('clock'),timer),mobileNav),
   box('ex-work'+(r.form?' mk-running':'')+(q.passage?' reading':''),q.passage?h('section','ex-read-grid',r.form?readerView(q,r):activeArticle(q,r),content):content,h('aside','ex-side',sidebar))];
}
function keyboard(e){
 if(!isExam()||nowPage()!=='run'||!db.current||db.current.mode==='paperlog'||e.isComposing||document.querySelector('dialog[open]')||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
 if(['INPUT','TEXTAREA','SELECT','BUTTON','A'].includes(e.target.tagName)||e.target.isContentEditable)return;
 const r=db.current;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
  const nextPos=r.pos+(e.key==='ArrowLeft'?-1:1);
  if(nextPos<0||nextPos>=r.ids.length)return;
  e.preventDefault();switchPos(r,nextPos);
 }
 if(/^[a-fA-F]$/.test(e.key)){
   const input=find('exam-app')?.querySelectorAll('.ex-pick input')[e.key.toUpperCase().charCodeAt(0)-65];
   if(input){e.preventDefault();input.click()}
 }
}

function storeNote(q,r){
 const current=db.notes[q.g]||{cause:'',text:''};
 const kind=select('失分原因',[['','选择失分原因'],...['概念不清','条件看漏','运算出错','语法或格式','步骤不完整','时间不足','猜对了','其他'].map(s=>[s,s])],r.causes?.[q.id]||'');
 const text=h('textarea',{name:'reviewNotes',rows:2,maxlength:500,'aria-label':'错因笔记',placeholder:'哪一步开始没把握？下次要先检查什么？',value:current.text});
 const notice=h('span',{class:'ex-note',role:'status'});
 function update(isCause){
   if(isCause){
     r.causes??={};if(kind.value)r.causes[q.id]=kind.value;else delete r.causes[q.id];
   }
   db.notes[q.g]={cause:isCause?kind.value:db.notes[q.g]?.cause||'',text:text.value};
   notice.textContent=save()?'原因按本次作答保存，笔记与题组共用':'本页保留';
 }
 kind.onchange=()=>update(true);text.oninput=()=>update(false);
 const pin=bt([ic('star'),db.stars[q.g]?'已收藏':'收藏这组题'],()=>{
   db.stars[q.g]=!db.stars[q.g];pin.replaceChildren(ic('star'),db.stars[q.g]?'已收藏':'收藏这组题');
   pin.setAttribute('aria-pressed',String(db.stars[q.g]));save();
 },'line small',{'aria-pressed':String(!!db.stars[q.g])});
 return box('ex-recall',row(h('h3','','我的错因'),pin),kind,note('原因只记在本次作答。笔记与同组题共用。'+(current.cause&&!r.causes?.[q.id]?'原有题组标记为“'+current.cause+'”。':'')),text,notice);
}
function ruleSet(q){
 return q.rules|| (q.kind==='sql'?['只查询指定表和列，字段顺序正确','正确处理空值、重复行及等号边界','分组、比较和筛选的时机正确','逐组核对行数、值与排序']:['输入与输出格式正确','算法实现了题目要求','处理零、最小值和最大值等边界','程序可以终止并通过额外输入']);
}
// 按作答对象隔离临时勾选。切题可恢复，刷新或载入另一份记录不会串分。
const gradeDrafts=new WeakMap();
function evaluatePanel(q,r){
 const k=q.id,hasAnswer=answered(q,r.a[k]);
 if(!hasAnswer)return null;
 if(isLab(q)&&!r.manual[k]){
  const t=r.tests[k];
  if(!t)return box('ex-rubric',strong('正在运行离线用例…'));
  return box('ex-rubric',strong('测试结果 · '+t.ok+' / '+t.all+' 组'),h('pre','ex-code-text',t.msg),
    note('测试只核对这些数据。若教学引擎不支持你的等价写法，可按下方参考解人工核对。'),
    t.ok<t.all&&bt('切换到人工自评',()=>{r.manual[k]=true;C.sealMarks(r,k);save();repaint(false)},'line small'));
 }
 if(!q.rules&&!r.manual[k])return null;
 const rs=ruleSet(q),pts=r.self[k]||[],controls=[];
 const a=h('p',{class:'ex-note',role:'status'});
 let verified=q.practical?h('input',{type:'checkbox',name:'verified',checked:r.performed[k]}):null;
 const hasGrade=own(r.self,k);
 const savedPts=hasGrade?[...pts].sort((x,y)=>x-y).join(','):null;
 const savedVer=verified?!!r.performed[k]:null;
 let drafts=gradeDrafts.get(r);
 if(!drafts){drafts=new Map();gradeDrafts.set(r,drafts)}
 const baseline=JSON.stringify([savedPts,savedVer,!!r.manual[k]]);
 const draft=drafts.get(k);
 if(draft?.baseline!==baseline)drafts.delete(k);
 const checked=drafts.get(k)?.picked||pts;
 if(verified&&drafts.has(k))verified.checked=draft.verified;
 const syncRubric=()=>{
  const picked=controls.flatMap((c,i)=>c.checked?[i]:[]);
  const dirty=picked.join(',')!==(savedPts??'')||!!verified&&verified.checked!==savedVer;
  if(dirty)drafts.set(k,{baseline,picked,verified:verified?.checked});
  else drafts.delete(k);
  a.classList.toggle('ex-rubric-dirty',!!dirty);
  const points=verified&&!verified.checked?'尚未核验成品，实操计 0 分':'预计 '+C.scorePart(q,picked)+' 分';
  a.textContent=dirty?'已选 '+picked.length+' 项，'+points+'。尚未保存，请确认自评。切题保留勾选，刷新会清空。':'';
 };
 const list=rs.map((t,i)=>{
   const input=h('input',{type:'checkbox',name:'point-'+i,checked:checked.includes(i)});controls.push(input);
   input.onchange=syncRubric;
   return h('label','ex-check',input,span('',t,q.weights&&strong('　'+q.weights[i]+' 分')));
 });
 if(verified)verified.onchange=syncRubric;
 if(drafts.has(k))syncRubric();
 const nextOne=()=>r.ids.findIndex(id=>mark(r,id).flag==='pending');
 return box('ex-rubric',h('h3','',q.weights?'按原稿给分 · 满分 '+q.pts+' 分':'照原稿给分 · 每项 1 分'),note('只勾选原稿里已经写出的步骤。不同的正确做法可按同一标准核对。'),
  list,verified&&h('label','ex-check',verified,strong('我已经完成并核验实际成品')),verified&&note('只写思路可保留自评项，实操分记 0 并排入复测。完成成品后可回来勾选并更新自评。'),
  row(bt(hasGrade?'更新自评':'确认自评',()=>{
    r.self[k]=controls.map((c,i)=>c.checked?i:-1).filter(i=>i>=0);
    if(verified)r.performed[k]=verified.checked;
    drafts.delete(k);
    C.sealMarks(r,k);const saved=save();repaint(false);
    const region=find('ex-grade-status');if(region){region.textContent=(saved?'已保存自评，':'自评未写入本机，仅本页保留，')+'本题 '+mark(r,k).points+' / '+q.pts+' 分。';region.focus({preventScroll:true})}
   },'primary small'),
   hasGrade&&nextOne()>=0&&nextLink('report/'+r.id+'/'+nextOne(),'下一道待核题','line small'),
   isLab(q)&&r.tests[k]&&bt('恢复测试计分',()=>{drafts.delete(k);delete r.self[k];delete r.manual[k];C.sealMarks(r,k);save();repaint(false)},'line small')),
   a,h('span',{id:'ex-grade-status',tabindex:-1,role:'status',class:'ex-sr'}),r.manual[k]&&note(r.mode==='paperlog'?'纸面代码仅作人工核分，本次未运行程序。':'已切换为自评，本题将从自动核验成绩中分开。'));
}
function keyLine(q,explain=true){
 if(q.written)return box('ex-solution',h('h3','','参考作答'),writtenDrawing(q),writtenBlocks(q.ans[0]),explain&&h('p','ex-why',q.why),row(!db.current&&methodLink(q.g,q.side?'b':'a','补一遍方法'),to('written/'+(q.side?'b':'a'),'回到专业手写 ›','ex-under')));
 const full=q.short?q.ans.join(' / '):q.opts&&q.slot?q.opts.flatMap((v,i)=>q.ans.includes(v)?['选 '+String.fromCharCode(65+i)+'　'+v]:[]).join('\n'):correctText(q);
 return box('ex-solution',h('h3','',q.rules||isLab(q)?'参考作答':'参考答案'),
  isLab(q)||q.preview||q.codeAnswer?h('pre','ex-code-text',full):maths(full,'ex-correct'),
  explain&&maths(q.why,'ex-why'));
}
function overview(r,s){
 const report=C.earnedStats(r),first=r.ids.findIndex(k=>mark(r,k).flag==='pending');
 const lost=r.ids.filter(k=>mark(r,k).flag!=='pending'&&(mark(r,k).flag!=='pass'||r.flags[k]));
 const pendingGroups=[...new Set(lost.map(k=>bank[k].g))].filter(g=>s.states[g]?.level===1);
 const last=db.history.find(h=>h.end<r.end&&h.title===r.title);
 const same=last&&last.ids.length===r.ids.length&&last.ids.every((v,i)=>r.ids[i]===v);
 const related=Object.values(papers).find(x=>x.title===r.title);
 const counterpart=related?related.tag+(related.id.endsWith('A')?'B':'A'):null;
 const areaRows=zoneNames.map(z=>{const ks=groupsOf(r,z),t=C.earnedStats(r,ks);if(!ks.length)return null;return {z,ks,t}})
  .filter(Boolean).sort((a,b)=>b.t.gradedMax-b.t.earned-(a.t.gradedMax-a.t.earned));
 const hint=lost.find(k=>mark(r,k).flag!=='pending'&&s.states[bank[k].g]?.level===1);
 const subtitle=report.pending?'还有 '+report.pending+' 道题待核对。暂不当成最终分数。':hint?'先回看「'+bank[hint].topic+'」的原稿，再决定什么时候换题。':lost.length?'本卷有过失分或存疑。下方可查每题后来的补练情况。':'这份练习已完成，隔天再换题检验。';
 return [box('ex-scoreboard',
  box('ex-grade',span('ex-overline',report.pending?'已核题目得分':'本次练习分'),box('ex-total',strong(report.gradedMax?report.earned:'待核'),report.gradedMax?' / '+report.gradedMax:''),
   report.pending>0&&span('v4-waiting','另有 '+report.pending+' 题 · '+report.waitMax+' 分待核，全卷 '+report.max+' 分'),
   span('','自动 '+(report.autoDone?report.auto+' / '+report.autoDone:'—')+(report.manualMax?'　自评 '+(report.manualDone?report.manual+' / '+report.manualDone:'待核'):'')),
   same&&!report.pending&&!summary(last).pending&&note('上次同卷 '+summary(last).earned+' / '+summary(last).max)),
  box('ex-grow',h('h2','',r.expired?'已到时，已自动交卷':'已交卷'),h('p','',subtitle),
   chips(tag('通过 '+report.pass),tag('错题或部分得分 '+report.wrong,'hot'),tag('未答 '+report.blank),tag('存疑 '+report.flagged),report.plan>0&&tag('仅思路 '+report.plan)),
   row(first>=0&&nextLink('report/'+r.id+'/'+first,'去核对','primary'),
     pendingGroups.length>0&&first<0&&bt('看补练安排',()=>{const b=document.querySelector('.qac.v4-follow');if(b){b.tabIndex=-1;b.focus({preventScroll:true});b.scrollIntoView({block:'center'})}},'line small'),
     !pendingGroups.length&&first<0&&counterpart&&nextLink('paper/'+counterpart,'查看配套卷','line'),
     to('book','打开错题本','ex-under')))),
  r.ids.some(k=>C.archived(r,k))&&box('mk-notice',ic('note'),'题目或规则已更新。本卷保留原来核定的分数，变动题请使用对应旧版核对。'),
  r.form&&contactHint(C.forms[r.form],r),
  aftercare(r),
  r.form&&mockReport(r,s),r.mode==='paperlog'&&logReport(r),skillsCheck(r),pairedReport(r,counterpart),
  info('分项结果','未作答、存疑和仅写思路的题都会安排复测。'),
  table(['方向','题量','已得分','待核对','练习入口'],areaRows.map(({z,ks,t})=>[areaTag(z),ks.length,t.gradedMax?t.earned+' / '+t.gradedMax:'—',t.pending?t.pending+' 题 · '+t.waitMax+' 分':'—',to('map/'+z,'按项练 ›','ex-under')])),
  timePanel(r),
  info('逐题核对','点任意题目查看原稿、解析和课堂入口。',to('print/'+r.id,[ic('print'),'打印本次练习'],'ex-btn line small')),
  box('ex-log-list',r.ids.map((k,i)=>{const q=bank[k],m=mark(r,k);return to('report/'+r.id+'/'+i,[span('ex-index',dual(i+1)),box('ex-grow',strong(q.topic),note(areas[q.z]+' · '+titleOf(k)+(r.spent?.[k]?' · '+visibleTime(r.spent[k]):''))),r.flags[k]&&ic('flag'),tag(m.label,m.flag==='pass'?'ok':m.flag==='pending'?'blue':'hot'),span('ex-points',m.flag==='pending'?'—':m.points+' / '+m.max),ic('go')],'ex-log-line')}))];
}
function reportPage(id,pos,s){
 const r=db.history.find(v=>v.id===id);
 if(!r)return [heading('找不到这份试卷'),empty('这台浏览器中没有对应记录','请先导入备份，或者回到已有的成绩。','history','成绩记录')];
 if(db.current&&r.ids.some(k=>db.current.ids.some(id=>bank[id].g===bank[k].g)))return [heading('先完成正在作答的试卷'),note('本份记录含正在作答的同组题，交卷后再查看原稿与答案。'),nextLink('run','返回作答','primary')];
 const top='report/'+r.id;
 const main=heading(r.title,stamp(r.end)+(r.mode==='paperlog'?' 登记 · ':' 交卷 · ')+C.paperTime(r)+' · '+r.ids.length+' 题');
 if(pos==null||pos==='')return [main,...(r.mode==='station'?stationScore(r,s):overview(r,s)),progressLinks()];
 const i=bounds(pos,r.ids.length-1),k=r.ids[i],q=bank[k],m=mark(r,k),u=units.get(q.u);
 const seq=box('ex-turn',i?to(top+'/'+(i-1),[ic('back'),'上一题'],'ex-btn line small'):span('',''),to(top,'返回整卷分析','ex-under'),i<r.ids.length-1?nextLink(top+'/'+(i+1),'下一题','line small'):nextLink('history','成绩记录','line small'));
 if(m.archived)return [seq,heading('第 '+(i+1)+' 题 · 题目或规则已更新',r.title),box('ex-pane',strong(m.label),note('已保留旧卷计分。请在对应原版本中核对原题及评分点。'),h('h3','','我的原稿'),h('pre','ex-code-text ex-own',showAnswer(q,r.a[k]))),seq];
 if(r.mode==='station')return stationQuestion(q,r,seq,main);
 const more=q.opts?[h('ul','ex-options-check',q.opts.map((t,j)=>h('li',{class:q.ans.includes(t)?'positive':r.a[k]?.includes(t)?'negative':''},span('',String.fromCharCode(65+j)),maths(t),q.ans.includes(t)?'✓':r.a[k]?.includes(t)?'×':'')))]:null;
 return [r.form&&to('mock/'+C.forms[r.form].form,[ic('back'),'本轮五场'],'ex-back'),seq,heading('第 '+(i+1)+' 题 · '+q.topic,r.title+'　/　'+q.src+(r.spent?.[k]?'　/　在题页 '+visibleTime(r.spent[k]):'')),
   box('ex-review-grid',box('ex-pane',
      chips(areaTag(q.z),tag(titleOf(k)),tag(m.label,m.flag==='pass'?'ok':'hot'),r.assist?.[k]==='hint'&&tag('看过提示','hot'),r.assist?.[k]==='outside'&&tag('借助资料','hot'),r.flags[k]&&tag('存疑','hot')),
      prompt(q),more,h('h3','',r.mode==='paperlog'?'我的纸卷记录':'我的原稿'),
      h('pre','ex-code-text ex-own',showAnswer(q,r.a[k])),
      m.flag==='miss'&&C.formatHint(q)&&h('p','ex-note ex-format-feedback',C.formatFeedback(q,r.a[k])),
      keyLine(q),q.passage&&readingReview(q,r,m),(q.files||q.recall&&window.OfficeCheck.extension(q))&&!db.current&&artifactPanel(q),evaluatePanel(q,r)),
     box('ex-feedback-col',box('ex-pane',h('h2','','补这一步'),note('教材第 '+u.page+' 页 · '+u.title),note(u.first),
       to('#/lesson/'+q.u+'/first',[ic('book'),'回课堂写一步'],'ex-btn line full'),
       window.QikeLabs?.entry(q.u,true),
       q.ref&&bt('打开原资料',()=>window.studyShelf.open(q.ref),'plain'),
       bt(['换一道同组题',ic('go')],()=>start([next(q.g,s,q.id)],q.topic+' · 变式','retest'),'primary full'),
       s.states[q.g]?.level>1&&note('下次复习　'+dateStr(s.states[q.g].due))),
      q.recall&&[!q.seventh&&soloBadge(q,r,s),thirdNotice(q,r)],box('ex-pane',storeNote(q,r),to('mastery/'+u.id,'回看本课掌握度 ›','ex-under')))),seq];
}
function paperPrint(id,answer){
 const [form,...ids]=(id||'').split('~');
 const sheet=['prev','swap'].includes(form)&&ids.length>0&&ids.length<=10&&ids.every(k=>own(bank,k)&&C.sourceTask(k))&&new Set(ids).size===ids.length;
 const r=sheet?{ids,title:form==='prev'?'复习单 · 上次原题':'复习单 · 同组变式'}:(own(papers,id)?papers[id]:own(C.forms,id)?C.forms[id]:null)||db.history.find(h=>h.id===id);
 if(r?.mode==='station')return [heading('上机题需要在电脑上操作','请回到成品报告查看原稿与各项得分。'),nextLink('report/'+r.id,'查看成品报告','primary')];
 if(!r)return [heading('这份试卷不可用'),nextLink('papers','去选卷')];
 if(db.current&&(answer||r.ids.some(k=>db.current.ids.some(id=>bank[id].g===bank[k].g))))return [heading('先完成正在作答的试卷'),nextLink('run','返回作答','primary')];
 if(own(C.forms,id)){if(answer)C.noteKey(id);else C.noteExposure(id)}
 else if(sheet||own(papers,id))C.noteSet(r.ids);
 const seen=new Set();
 const title=r.title+(answer?' · 参考答案':' · 练习卷');
 const total=r.ids.reduce((n,k)=>n+bank[k].pts,0);
 const minutes=r.min||r.limit;
 const detail=[r.ids.length+' 题',total+' 练习分',minutes?'建议 '+minutes+' 分钟':'不限时'].join('　/　');
 const context=answer?'按原稿核对，允许等价解法。未答记 0 分。':r.note||(own(C.forms,id)?'自编训练。'+formGuides[r.subject][2]:'独立作答。多选需全部选对，不多选。');
 const sizing=q=>q.kind==='input'?'short':isLab(q)||q.preview||q.codeAnswer?'code':q.counter?'essay':q.practical?'project':'steps';
 return [box('ex-print-tools',to(sheet?'book':own(C.forms,id)?'brief/'+id:own(papers,id)?'paper/'+id:'report/'+id,[ic('back'),'返回'],'ex-back'),
    sheet&&!answer&&bt('在站内做',()=>start(r.ids,r.title,'retest'),'light'),
    (!db.current||answer)&&to((answer?'print/':'answers/')+id,answer?'空白题卷':'参考答案','ex-btn line'),bt([ic('print'),'打印或存为 PDF'],()=>window.print(),'primary')),
   h('div','ex-printed'+(answer?' ex-key-sheet':' ex-blank-sheet')+(r.tag==='lab'?' ex-lab-sheet':r.tag==='math'?' ex-math-sheet':''),
    box('ex-paper-top',span('ex-paper-brand','七科自习室　／　自编训练'),span('',detail)),
    heading(title,context),
    !answer&&box('ex-candidate','姓名 __________________　　日期 ______________　　用时 __________ 分钟'),
    !answer&&r.ids.some(k=>bank[k].files)&&note('办公素材请从上机练习或“使用说明”下载。实操作品须在软件中完成并核验。'),
    r.ids.map((k,i)=>{
      const q=bank[k],p=q.passage&&!seen.has(q.passage)&&!answer?passageView(q):null;
      if(q.passage)seen.add(q.passage);
      const z=span('ex-label',dual(i+1)+'　'+areas[q.z]+' · '+(q.practical?'实操':q.kind==='write'?'分步作答':titleOf(k))+(q.short?'（不超过 3 个英文单词）':'')+' · '+q.pts+' 分');
      return [p,box('ex-print-item ex-p-'+q.kind+(/^fxp5[34][cd]$/.test(k)?' ex-long-sql':/^fxs05[cd]$/.test(k)?' ex-long-web':''),z,answer?[strong(q.topic),keyLine(q),(q.rules||isLab(q))&&note(q.weights?'给分点　'+ruleSet(q).map((t,j)=>t+'（'+q.weights[j]+' 分）').join('。')+'。':'每项 1 分。'+ruleSet(q).join('。')+'。'),q.practical&&note('请依据实际完成的作品给分。')]:[
       maths(q.stem),q.table&&table(q.table[0],q.table.slice(1)),q.material&&h('pre','ex-code-text',q.material),q.preview==='tiles'&&note('三组文案为“借阅 / 查找图书”“自习 / 预约座位”“活动 / 查看日程”。'),
       q.opts?box('ex-opt-print'+(q.opts.every(o=>o.length<=10&&/^[\x20-\x7e]*$/.test(o))?' compact':q.opts.every(o=>o.length<=17&&!o.includes('\\(')||o.length<=35&&/^[\x20-\x7e]*$/.test(o))?' tight':''),q.opts.map((o,n)=>maths(String.fromCharCode(65+n)+'.  '+o))):box('ex-lines ex-write-'+sizing(q))])];
    }))];
}
function render(){
 syncTime();
 const [name,path,step]=here(),s=historyStats();
 let nodes;
 switch(name){
 case 'run':nodes=runPage();break;
 case 'method':nodes=methodPage(path,step,s);break;
 case 'written':nodes=writtenPage(path,s);break;
 case 'seven':nodes=sevenPage(path,step,s);break;
 case 'station':nodes=stationPage(path,s);break;
 case 'solo':nodes=soloPage(path,step,s);break;
 case 'sprint':nodes=sprintPage(s);break;
 case 'sheets':nodes=sheetsPage(path,s);break;
 case 'lookup':nodes=lookupPage(path,step,s);break;
 case 'focus':nodes=focusPage(path,step,s);break;
 case 'mock':nodes=mockPage(path,s);break;
 case 'workshop':nodes=workshopPage(path,s);break;
 case 'brief':nodes=briefPage(path,s);break;
 case 'contrast':nodes=contrastPage(s,path,step);break;
  case 'mastery':nodes=masteryPage(path,step,s);break;
  case 'trends':nodes=trendPage(path,step,s);break;
 case 'week':nodes=weekPage(s);break;
 case 'map':nodes=mapPage(path,s);break;
 case 'unit':nodes=unitPage(path,s,step);break;
 case 'book':nodes=bookPage(path,step,s);break;
 case 'papers':nodes=paperList(s);break;
 case 'paper':nodes=paperPage(path,s);break;
 case 'drill':nodes=custom(path,s);break;
 case 'history':nodes=historyPage(s);break;
 case 'report':nodes=reportPage(path,step,s);break;
 case 'guide':nodes=guide();break;
 case 'answers':case 'print':nodes=paperPrint(path,name==='answers');break;
 default:nodes=home(s);
 }
 const simple=['run','print','answers'].includes(name);
 const app=h('div',{id:'exam-app',class:'ex '+(name==='run'?'ex-taking':simple?'ex-printing':'')},
   !simple&&dashboardTabs(name||'',s),h('p',{class:'ex-save-alert',role:'status',hidden:!C.alert()},C.alert()),nodes);
 return app;
}
function homeTitle(){
 const s=historyStats();
 const active=db.current;
 return active?[active.mode==='paperlog'?'继续录入':'继续答题', (active.mode==='paperlog'?'已录 ':'已答 ')+statusRun(active).count+' / '+active.ids.length+' 题','run']:s.open.length?['核对得分','还有 '+s.open.length+' 份待核对','history']:C.seventhStatus().due.length&&(!db.plan.target||Date.parse(db.plan.target)/86400000-today()>2||Date.parse(db.plan.target)/86400000<today())?['七日复测','有新题可以独立完成','seven/ready']:s.errors.length||s.due.length?['错题复测',s.errors.length+' 组待改，'+s.due.length+' 组到期','book/'+(s.errors.length?'wrong':'due')]:['复习备考',db.history.length?'按计划练习，限时做卷':'八项诊断，限时练习',''];
}
function shortcut(){
 const [title,subtitle,url]=homeTitle();
 return bt([ic('target'),h('b','',title),span('',subtitle),h('i',{'aria-hidden':'true'},'›')],()=>nav(url),'ex-entry');
}
function lessonEntry(id){
 const g=pool('',id),back=historyStats();
 const count=back.errors.filter(k=>bank[groups[k][0]].u===+id).length;
 return to('unit/'+id,[ic('note'),span('','课后测验'),span('ex-lesson-count',count?count+' 组待改':g.length+' 组'),ic('go')],'ex-lesson-entry');
}
function startUI(){
 tick();watchTime();
 gradeProducts();
 const syncCard=()=>{const n=document.querySelector('.study-today');if(n&&(n.dataset.day!==String(today())||n.dataset.rev!==String(db.rev)))refreshHomeCard()};
 setInterval(syncCard,30000);addEventListener('focus',syncCard);
 addEventListener('examgraded',()=>refreshHomeCard());
 // A reload can capture /run just as the old document saves an expired run.
 if(!db.current&&isExam()&&nowPage()==='run'&&db.history[0]?.expired){
  nav('report/'+db.history[0].id,'replace');
 }
 if(db.current)setTimeout(tick,0);
 if(db.history.some(r=>r.ids.some(k=>isLab(bank[k])&&answered(bank[k],r.a[k])&&!r.tests[k]&&!r.manual[k])))Lab.grade();
 setInterval(()=>{if(db.current?.limit)tick()},1000);
 addEventListener('pageshow',tick);addEventListener('focus',tick);
 document.addEventListener('visibilitychange',tick);
 document.addEventListener('keydown',keyboard);
 window.addEventListener('examgraded',()=>{
  if(!isExam())return;
  if(nowPage()==='report'&&here()[2]!=null){
    const r=db.history.find(v=>v.id===here()[1]),k=r?.ids[+here()[2]];
    if(!k||!isLab(bank[k])||r.manual[k])return;
  }else if(!['','history','report','book','mastery','trends'].includes(nowPage()))return;
  repaint(false);
 });
}
// 从错题本仅传考点，不提前挑选或预览保留卷里的新题。
function practiceGroup(g){
 if(db.current)return nav('run');
 const s=historyStats(),st=s.states[g],v=C.seventhStatus().map[g];
 if(v?.protected||v?.pending.length)return askSeventh(g);
 if(!st||!(st.level===1||st.due<=today()))return nav('book');
 const k=next(g,s);
 if(!bank[k])return nav('book');
 const previous=db.history.find(r=>r.id===st.run);
 if(previous?.mode==='station'&&own(C.stationSpecs,g))return confirmStation([k]);
 return start([k],bank[k].topic+' · 错题复测','retest');
}
window.QExam={practiceGroup,dayCard,homePlan,refreshHomeCard,gradeProducts,render,shortcut,lessonEntry,homeTitle,nav};
// Let the classroom router restore the initial file URL before expiry redirects it.
document.addEventListener('DOMContentLoaded',()=>setTimeout(startUI,0),{once:true});
})();
