/* 从已确认的作答和已有课堂记录生成清单。列表筛选不改变进度，也不预览下一道题。 */
(function (root) {
'use strict';
const family = {exam:'试卷',classroom:'课堂',lab:'互动实验',office:'操作题'};
const stages = {grade:'待核分',wrong:'待订正',due:'到期复测',later:'稍后复习',fixed:'已补课堂'};
const dateNum = day => Date.parse(day+'T00:00:00Z')/86400000;
const localDate = ms => {
  const t = new Date(ms);
  return Date.UTC(t.getFullYear(),t.getMonth(),t.getDate())/86400000;
};
const byDate = (a,b) => a.order-b.order || (b.missed||0)-(a.missed||0) || a.seq-b.seq;
const dueText = d => d<0?'逾期 '+(-d)+' 天':d===0?'今天到期':d===1?'明天复习':d+' 天后';
const stateOf = (days,wrong) => days>0?'later':wrong?'wrong':'due';
const blocked = (r,exam) => !!exam.db.current && r.ids.some(id=>exam.db.current.ids.some(k=>exam.bank[k].g===exam.bank[id].g));
const paperPath = '../originals/index.html#';
function examTasks(C,add) {
  const s=C.historyStats(),seven=C.seventhStatus().map,today=C.today(),pending=new Set();
  const papers=new Map(C.db.history.map(r=>[r.id,r]));
  const report=(r,i)=>'#/exam/report/'+r.id+'/'+i;
  for(const r of s.open)r.ids.forEach((k,i)=>{
    const q=C.bank[k],m=C.mark(r,k);
    if(m.flag!=='pending')return;
    pending.add(q.g);
    add({kind:'exam',state:'grade',area:q.z,unit:q.u,title:q.topic,order:C.day(C.practiceEnd(r)),
      note:r.title+' · 第 '+(i+1)+' 题 · '+m.label,
      href:report(r,i),label:m.manual?'核对原稿':'查看进度',locked:blocked(r,C)});
  });
  for(const [g,t] of Object.entries(s.states)){
    if(pending.has(g))continue; // 同组先核完分，避免用旧分挑题。
    const r=papers.get(t.run),q=C.bank[t.last],v=seven[g];
    if(!r||!q)continue;
    const wait=!!v?.protected,when=wait?v.due:t.due,days=when-today;
    const state=stateOf(days,t.level===1&&!wait);
    const reason=wait?'七日复测':t.level===1?(t.cause||'待订正'):t.misses?'已订正，换题巩固':'间隔复习';
    const label=wait?(v.ready?'七日复测':'查看安排'):r.mode==='station'?'上机复测':days>0?'查看原稿':'同组重练';
    const previous=report(r,r.ids.indexOf(t.last));
    const row={kind:'exam',unit:q.u,area:q.z,group:g,state,title:q.topic,order:when,missed:t.misses,
      note:reason+' · '+(t.level===1&&!wait?'累计失分或存疑 '+t.misses+' 次':dueText(days)),
      label,previous,locked:blocked(r,C)};
    if(days>0)row.href=wait?'#/exam/seven':previous;
    add(row);
  }
}
function otherTasks(env,records,add,now) {
  const {ExamCore:C,QikePaperMerge:paper,studyShelf:shelf,QikeExperimentModels:M,
    QikeWorkshopReview:W,LIBRARY:lib}=env;
  const today=localDate(now),workshops=new Set();
  let invalid=0;
  for(const [k,v] of records){
    if(k.startsWith('paper/selfcheck/')){
      if(!paper?.valid(k,v)){invalid++;continue}
      if(!v.next)continue;
      const id=k.slice(paper.prefix.length),order=dateNum(v.next),days=order-today;
      const misses=new Set(v.missed).size;
      add({kind:'office',area:'office',state:stateOf(days,misses>0),order,
        missed:misses,title:paper.label(k),note:dueText(days)+' · '+(misses?'漏了 '+misses+' 项':'主动安排的重练'),
        href:paperPath+'train/'+id+'/write',label:days>0?'提前重写':'手写重练',
        previous:misses?paperPath+'train/'+id+'/learn/'+(Math.min(...v.missed)+1):''});
    }else if(k.startsWith('practice/')&&shelf.needsRetry(v)){
      const cut=k.lastIndexOf('/'),id=k.slice(9,cut),item=lib.items[id],n=Number(k.slice(cut+1));
      if(!item||!Number.isInteger(n)||!(item.quizzes||item.questions)?.[n])continue;
      add({kind:'classroom',area:item.subject,unit:item.unit,state:'wrong',title:item.title,
        order:v.tried?localDate(v.tried):today,note:'课堂自测 · 第 '+(n+1)+' 题',label:'重做自测',card:id,index:n});
    }else if(k.startsWith('repairs/')){
      const u=C.units.get(v.unit);if(!u)continue;
      add({kind:'classroom',area:u.subject,unit:u.id,state:v.state==='ok'?'fixed':'wrong',
        title:v.error,order:v.at?localDate(v.at):today,note:'课堂错因 · '+u.title,repair:v,
        label:v.state==='ok'?'查看回补':'回到错处'});
     }else if(k.startsWith('progress/unit/')&&v.transfer?.pending){
      const u=C.units.get(Number(k.slice('progress/unit/'.length)));
      if(!u?.transfer||!env.QikeTransfer?.valid(v.transfer))continue;
      const checking=v.transfer.stage==='check';
      add({kind:'classroom',unit:u.id,area:u.subject,state:'wrong',title:u.title,
        order:localDate(v.transfer.at),note:checking?'闭卷换题 · 待核对':'闭卷换题 · 还要再练',
        href:'#/lesson/'+u.id+'/mix',label:checking?'继续核对':'重新作答'});
    }else if(k.startsWith('progress/unit/')&&v.done&&!v.mix){
      const u=C.units.get(Number(k.slice('progress/unit/'.length)));
      if(!u?.mix)continue;
      const order=localDate(v.done)+1;
      add({kind:'classroom',unit:u.id,area:u.subject,state:stateOf(order-today,false),title:u.title,
        order,note:'独立完成后换材料 · '+dueText(order-today),href:'#/lesson/'+u.id+'/mix',label:'换材料练'});
    }else if(/^drafts\/\d+\/recall-/.test(k)){
      const point=env.QikeRecall?.byKey.get(k);
      if(point&&v==='retry')add({kind:'classroom',area:point.subject,unit:point.id,state:'wrong',
        title:point.title,order:today,note:'考点自查 · '+point.unit,href:point.href,label:'重新自查'});
    }else if(k.startsWith('experiment/')||k.startsWith('drafts/')){
      workshops.add(Number(k.split('/')[1]));
    }
  }
  for(const d of M?.experiments||[]){
    if(!workshops.has(d.id))continue;
    const u=C.units.get(d.id),s=shelf.experiment(d.id),w=W.lessonStatus(d);
    const task=(note,href,label,order=today)=>add({kind:'lab',area:u.subject,unit:u.id,state:'wrong',title:u.title,note,href,label,order});
    if(s&&M.status(s)==='retry')task('换题练习还没通过','#/labs/'+d.slug,'重练实验',localDate(s.at));
    if(w.miss)task('条件对照 · '+w.miss+' 组需要重做',w.retryURL,'重做对照');
    if(w.writing==='待补步骤')task('独立作答 · 有步骤待补','#/labs/'+d.slug+'/write','补全步骤');
  }
  return invalid;
}
function collect(env,now=Date.now()){
  const rows=[];
  const add=t=>rows.push({...t,seq:rows.length});
  examTasks(env.ExamCore,add);
  const invalid=otherTasks(env,env.studyShelf.reviewRecords(),add,now);
  const ranked=['grade','wrong','due','later','fixed'];
  rows.sort((a,b)=>ranked.indexOf(a.state)-ranked.indexOf(b.state)||byDate(a,b));
  return {rows,invalid};
}
function select(rows,filter={}){
  return rows.filter(t=>(!filter.area||t.area===filter.area)&&(!filter.kind||t.kind===filter.kind)&&
    (filter.state?t.state===filter.state:!['later','fixed'].includes(t.state)));
}
const countBy=(xs,k)=>xs.reduce((t,x)=>(t[x[k]]=(t[x[k]]||0)+1,t),{});
const countNote=xs=>{
  const totals=countBy(xs,'state');
  return ['grade','wrong','due'].filter(x=>totals[x]).map(x=>stages[x]+' '+totals[x]).join('  ·  ');
};
const action=(h,text,go,attrs={})=>typeof go==='string'
  ?h('a',{href:go,...attrs},text):h('button',{type:'button',onclick:go,...attrs},text);
const cacheText={
  checking:'正在准备离线答题，请保持联网',
  ready:'可以离线答题',
  online:'离线资源尚未备齐，请保持联网'
};
let cacheState='';
root.addEventListener('qike:offline',({detail})=>{
  if(!Object.hasOwn(cacheText,detail))return;
  cacheState=detail;
  document.querySelectorAll('.rd-offline').forEach(el=>{
    el.hidden=false;el.dataset.state=detail;el.querySelector('span').textContent=cacheText[detail];
  });
});
function offline(h){
  return h('details',{class:'rd-offline',hidden:!cacheState,'data-state':cacheState},
    h('summary',{},h('span',{role:'status'},cacheText[cacheState]||'')),
    h('p',{},'首次打开时请等到显示“可以离线答题”再断网。本站试卷和错题清单可离线打开。视频、讲义、操作题素材和部分图示需另行加载，跨设备同步需要联网。清除浏览器数据后要重新准备。'));
}
function home(h){
  const active=select(collect(root).rows,{});
  if(!active.length)return null;
  const n=active.filter(t=>t.kind==='office').length;
  return h('section',{class:'rd-strip','aria-label':'今日复习清单'},
    h('div',{},h('strong',{},'今天要回看的 '+active.length+' 项'),h('p',{},countNote(active))),
    h('div',{class:'rd-actions'},
      n?action(h,'操作题重练 · '+n,paperPath+'handwrite/today',{class:'rd-link'}):null,
      action(h,'打开错题本','#/mistakes',{class:'rd-main'})));
}
const filters={state:'',kind:'',area:''};
const chunk=12;
let limit=chunk;
function reset(){
  Object.assign(filters,{state:'',kind:'',area:''});
  limit=chunk;
}
function taskRow(h,t){
  const C=root.ExamCore,current=C.db.current;
  const sub=C.areas[t.area]||'综合',context=family[t.kind]+' · '+sub;
  const main=t.locked?'#/exam/run':t.href||(t.card?()=>root.studyShelf.open(t.card,t.index):
    t.repair?()=>root.studyRepair(t.repair):()=>root.QExam.practiceGroup(t.group));
  const label=t.locked?'返回答题':t.label;
  const earlier=t.previous&&t.previous!==t.href&&!t.locked&&!(t.kind==='exam'&&current);
  return h('li',{'data-review-kind':t.kind,'data-review-state':t.state},
    h('div',{class:'rd-content'},
      h('div',{class:'rd-where'},h('span',{},stages[t.state]),context),
      h('h3',{},t.locked?'当前练习涉及这个考点':t.title),
      h('p',{},t.locked?'交卷后再回看原稿。':t.note)),
    h('div',{class:'rd-actions'},
      earlier?action(h,t.kind==='office'?'看漏项':'上次原稿',t.previous,{class:'rd-link'}):null,
      action(h,label,main,{class:'rd-main','data-review-go':'',title:label+' · '+context})));
}
function render(h){
  const C=root.ExamCore,{rows,invalid}=collect(root);
  const summary=select(rows,{}),current=C.db.current;
  const heading=h('h1',{tabindex:-1},'错题本');
  const title=h('header',{class:'rd-top'},h('div',{},heading,
    h('p',{},summary.length?countNote(summary):'今天没有待办。可以查看后续安排，或选一个考点自测。')),
    h('div',{class:'rd-actions'},
      action(h,'我的学习记录',()=>root.studyShelf.journal(),{class:'rd-link'}),
      action(h,'成绩与原稿','#/exam/history',{class:'rd-link'})));
  const switches=h('div',{class:'rd-tabs',role:'group','aria-label':'按复习状态筛选'});
  const stagesList={'':'当前',...stages};
  function update(key,value){
    filters[key]=value;limit=chunk;refresh();
  }
  const tabs=Object.entries(stagesList).map(([key,label])=>{
    const total=h('span',{});
    const tab=h('button',{type:'button',onclick:()=>update('state',key),'data-review-filter':key},label,' ',total);
    switches.append(tab);
    return {key,tab,total};
  });
  function chooser(key,title,choices){
    return h('select',{'aria-label':title,'data-review-select':key,onchange:e=>update(key,e.target.value)},
      Object.entries({'':title,...choices}).map(([k,name])=>h('option',{value:k,selected:k===filters[key]},name)));
  }
  const area=chooser('area','全部科目',C.areas),kind=chooser('kind','全部来源',family);
  const status=h('p',{class:'rd-count',role:'status'});
  const list=h('ul',{class:'rd-list','aria-label':'复习任务'});
  const foot=h('div',{class:'rd-foot'});
  const clear=action(h,'清除筛选',()=>{
    reset();area.value='';kind.value='';refresh();tabs[0].tab.focus({preventScroll:true});
  },{class:'rd-link'});
  const toolbar=h('div',{class:'rd-toolbar'},area,kind,clear,status);
  function refresh(){
    const scope=select(rows,{...filters,state:''});
    const counts=countBy(rows.filter(t=>(!filters.area||t.area===filters.area)&&(!filters.kind||t.kind===filters.kind)),'state');
    for(const {key,tab,total} of tabs){
      tab.setAttribute('aria-pressed',String(filters.state===key));
      total.textContent=key?counts[key]||0:scope.length;
    }
    clear.hidden=!(filters.kind||filters.area||filters.state);
    const shown=select(rows,filters);
    status.textContent=shown.length>limit?'已列出 '+limit+' / '+shown.length+' 项':'共 '+shown.length+' 项';
    list.replaceChildren(...shown.slice(0,limit).map(t=>taskRow(h,t)));
    list.hidden=!shown.length;
    foot.replaceChildren();
    if(!shown.length){
      const narrow=filters.kind||filters.area||filters.state;
      foot.append(h('div',{class:'rd-empty'},
        h('h3',{},narrow?'没有符合筛选条件的记录':rows.length?'今天的任务已经处理完了':'做完第一组题，再回来看看'),
        h('p',{},narrow?'可以换个科目、来源或复习状态。':'交卷后，漏答、答错和标了存疑的考点都会出现在这里。'),
        narrow?action(h,'查看当前任务',()=>clear.click(),{class:'rd-main'}):
          action(h,'按考点练习','#/exam/map',{class:'rd-main'})));
    }else if(shown.length>limit){
      foot.append(action(h,'再看 '+Math.min(chunk,shown.length-limit)+' 项',()=>{
        const next=limit;limit+=chunk;refresh();
        list.children[next]?.querySelector('[data-review-go]')?.focus();
      },{class:'rd-link','data-review-more':''}));
    }
  }
  refresh();
  const shortcuts=h('nav',{class:'rd-tools','aria-label':'更多复习工具'},
    [['试卷订正与打印','#/exam/book'],['错因笔记','#/exam/book/notes'],['试卷收藏','#/exam/book/star'],
      ['试卷已订正','#/exam/book/past'],['七日复测','#/exam/seven'],['今日操作题',paperPath+'handwrite/today']]
      .map(([s,url])=>action(h,s,url,{class:'rd-link'})));
  return [h('div',{class:'rd-desk'},title,
    current&&h('aside',{class:'rd-alert'},'有一份练习尚未交卷。',action(h,'继续作答','#/exam/run',{class:'rd-link'})),
    invalid?h('p',{class:'rd-alert'},invalid+' 条操作题记录格式异常，已保留原记录，未计入任务。'):null,
    offline(h),
    C.alert()&&h('p',{class:'rd-alert',role:'alert'},C.alert()),
    h('section',{class:'rd-box','aria-label':'复习任务'},
      h('h2',{},'复习清单'),switches,toolbar,list,foot),
    h('p',{class:'rd-hint'},'同一试卷考点合并为一项，未核分的题逐题列出。课堂自测重新答对后移出清单，课堂错因可在“已补课堂”回看。'),
    shortcuts)];
}
root.QikeReviewDesk=Object.freeze({collect,select,taskRow,render,home,reset,offline});
})(window);
