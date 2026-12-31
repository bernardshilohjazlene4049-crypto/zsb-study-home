/* Interactive workshops. Experiment results do not alter practice, test or lesson scores. */
(function(root){
 'use strict';
 const M=root.QikeExperimentModels,F=root.QikeFigures;
 const {node,box,span,symbol,cover,show,plane}=F,{experiments:labs,simulate,question,initial,valid,reduce,status,format}=M;
 const shelf=root.studyShelf,core=root.ExamCore,W=root.QikeWorkshopReview;
 const byUnit=id=>labs.find(l=>l.id===+id);
 const unit=d=>core.units.get(d.id);
 const subject=d=>core.areas[unit(d).subject]||root.COURSE.subjects.find(x=>x.id===unit(d).subject).name;
 const href=d=>'#/labs/'+d.slug;
 const p=(s,cls='')=>node('p',cls,s);
 const sheet='打印试卷/11_七科实验记录单.pdf',keySheet='打印试卷/12_七科实验参考与核对.pdf';
 const paperLink=(file,text)=>node('a',{class:'xp-paper',href:file,target:'_blank',rel:'noopener','aria-label':text+'，新窗口打开 PDF'},text+' ↗');
 const head=(text,level=2)=>node('h'+level,{tabindex:'-1'},text);
 const link=(to,cls,...kids)=>node('a',{href:to,class:cls},...kids);
 const get=d=>shelf.experiment(d.id)||initial(d.id);
 const captions={new:'未开始',open:'进行中',done:'换题答对',retry:'待再练'};
 const caption=s=>captions[status(s)];
 const progress=()=>{
  const results=labs.map(d=>status(get(d)));
  const count=x=>results.filter(k=>k===x).length;
  return '换题答对 '+count('done')+' / '+labs.length+' 组'+(count('retry')?'，待再练 '+count('retry')+' 组':'')+'。实验单独记录，不计入考试成绩。';
 };
 function button(cls,kids,fn,attrs={}){
  const btn=node('button',{class:cls,type:'button',...attrs},kids);
  btn.addEventListener('click',fn);
  return btn;
 }
 const act=(type,cls,kids,fn,attrs)=>button(cls,kids,fn,{'data-action':type,...attrs});
 function search(hit){
  const found=[];
  if(hit('互动实验 实验室 动手验证 换题练习 预测 调参数'))found.push(['#/labs','互动实验','七科 · 改条件再独立做']);
  labs.forEach(d=>{
   if(hit([subject(d),unit(d).title,d.title,d.aliases,'互动实验',root.QikeCompare[d.id].title].join(' ')))found.push([href(d),d.title,subject(d)+' · 互动实验']);
   for(const t of unit(d).topics)if(hit(t.name+' 条件对照')&&found.length<18)found.push([W.nextUrl(d,t.id),t.name,subject(d)+' · 条件对照']);
  });
  return found;
 }
 function homeLink(){
  const item=link('#/labs','xp-quick',symbol('science'),'互动实验');
  const retry=labs.filter(d=>status(get(d))==='retry').length;
  if(retry)item.append(span('xp-due',retry));
  return item;
 }
 function coursesLink(){
  return link('#/labs','xp-course-link',span('xp-symbol',symbol('science')),
   box('xp-course-info',node('b','','互动实验'),span('',progress())),symbol('next'));
 }
 function entry(id,compact=false){
  const d=byUnit(id);
  if(!d)return null;
  if(compact)return link(href(d),'ex-btn light xp-unit-btn','动手实验');
  return link(href(d),'xp-class-entry',symbol('science'),box('',node('b','','动手实验 · '+d.title),span('',caption(get(d))+'　约 '+d.minutes+' 分钟')),symbol('next'));
 }
 // 目录缩略图：先放同尺寸的空白底图，接近视口才画。画过的节点在筛选时直接复用。
 const printShelves=new WeakMap();
 root.addEventListener('beforeprint',()=>{
  for(const gallery of document.querySelectorAll('.xp-gallery'))printShelves.get(gallery)?.();
 });
 // 精选七课有专属底色，其余按科目取色。画图时会以 cover 的真实类名为准。
 const featured=new Set([13,26,34,54,62,74,85]);
 const coverTone=id=>featured.has(id)?'xp-color-'+id:'ws-theme-'+root.COURSE.subjects.findIndex(x=>x.id===core.units.get(id).subject);
 function coverShelf(gallery){
  const covers=new Map(),waiting=new Map();
  const paint=el=>{
   const id=waiting.get(el);
   if(id===undefined)return;
   waiting.delete(el);observer?.unobserve(el);
   const drawn=cover(id);
   el.className=drawn.className;
   el.replaceChildren(...drawn.childNodes);
  };
  const observer=typeof root.IntersectionObserver==='function'?new IntersectionObserver(entries=>{
   for(const e of entries)if(e.isIntersecting)paint(e.target);
  },{rootMargin:'400px 0px'}):null;
  // 只跟当前目录关联。离开实验时释放旧目录，重复筛选仍可复用同一批封面。
  printShelves.set(gallery,()=>{for(const el of waiting.keys())if(el.isConnected)paint(el)});
  gallery.addEventListener('focusin',e=>paint(e.target.closest('.xp-card')?.querySelector('.xp-cover')));
  return id=>{
   if(!observer)return cover(id);
   if(!covers.has(id)){
    const el=box('xp-cover '+coverTone(id),node(':svg',{viewBox:'0 0 300 142',focusable:'false','aria-hidden':'true'}));
    covers.set(id,el);waiting.set(el,id);observer.observe(el);
   }
   return covers.get(id);
  };
 }
 function catalog(missing){
  const data=labs.map(d=>({d,s:get(d),w:W.lessonStatus(d)})),stats=core.historyStats();
  const weak=new Set(stats.errors.map(g=>core.bank[core.groups[g][0]].u));
  const pending=[];
  for(const {d,s,w}of data){
   if(['retry','open'].includes(status(s)))pending.push({d,at:s.at,url:href(d),label:status(s)==='retry'?'再练实验':'接着上次'});
   if(w.resume){
    const labels={'有草稿':'接着写','待补步骤':'补全步骤','已答一项':'继续对照','待再练':'回看对照错题'};
    pending.push({d,at:w.resume.at,url:w.resume.url,label:labels[w.resume.state]});
   }
  }
  const recommend=pending.sort((a,b)=>b.at-a.at)[0]||data.find(({d,s})=>weak.has(d.id)&&status(s)!=='done');
  const gallery=box('xp-gallery'),info=span('xp-count','');
  const thumbnail=coverShelf(gallery);
  info.setAttribute('role','status');
  const switcher=box('xp-filters'),query=node('input',{type:'search',placeholder:'搜实验、课程或考点','aria-label':'筛选实验',maxlength:80});
  const filterList=[['all','全部'],['open','进行中'],['retry','待再练'],['done','换题答对'],['new','未开始']];
  if(data.some(r=>weak.has(r.d.id)))filterList.push(['weak','关联错题']);
  filterList.push(['pairs','对照有错']);
  if(data.some(r=>r.w.partial))filterList.push(['partial','对照未完']);
  filterList.push(['draft','作答未完']);
  const coursePicker=box('ws-subjects'),areaList=[...new Map(data.map(({d})=>[unit(d).subject,subject(d)])).entries()];
  const filterState=root.QikeLabFilters||(root.QikeLabFilters={area:'all',selected:'all',query:''});
  let {selected,area}=filterState;
  if(!filterList.some(([k])=>k===selected))selected='all';
  query.value=filterState.query;
  for(const [code,name] of [['all','全部科目'],...areaList]){
   coursePicker.append(button('ws-subject',name,()=>{area=code;draw()},{'data-subject':code}));
  }
  const reset=()=>{area=selected='all';query.value='';draw();query.focus()};
  function draw(){
   const words=query.value.trim().toLowerCase().split(/\s+/);
   Object.assign(filterState,{selected,area,query:query.value});
   const visible=data.filter(({d,s,w})=>(area==='all'||unit(d).subject===area)
    &&(selected==='all'||(selected==='weak'?weak.has(d.id):selected==='new'?status(s)==='new'&&!w.started:selected==='pairs'?w.miss>0:selected==='partial'?w.partial>0:selected==='draft'?['有草稿','待补步骤'].includes(w.writing):status(s)===selected))
    &&words.every(word=>[subject(d),unit(d).title,d.title,d.lead,d.aliases,root.QikeCompare[d.id].title,...unit(d).topics.map(t=>t.name)].join(' ').toLowerCase().includes(word)));
   for(const b of coursePicker.children)b.setAttribute('aria-pressed',String(b.dataset.subject===area));
   for(const b of switcher.children)b.setAttribute('aria-pressed',String(b.dataset.filter===selected));
   info.textContent='共 '+visible.length+' 组';
   gallery.replaceChildren(...visible.map(({d,s,w})=>{
    const match=query.value.trim()?unit(d).topics.find(t=>words.every(z=>(subject(d)+' '+t.name).toLowerCase().includes(z))):null;
    const specific=selected==='draft'?href(d)+'/write':selected==='pairs'?w.retryURL:selected==='partial'?w.partialURL:null;
    const dest=specific||(match?W.nextUrl(d,match.id):href(d));
    const report=box('xp-card-info',box('xp-card-meta',span('',subject(d)),span('xp-state is-'+status(s),w.started&&status(s)==='new'?'实验未做':caption(s))),
     node('h2','',d.title),p(d.lead),box('ws-card-status',match&&!specific?'直达 · '+match.name:
      w.started?'对照 '+w.sum+'/'+w.total+(w.miss?' · 错 '+w.miss+' 组':'')+(w.partial?' · 未完 '+w.partial+' 组':'')+' · '+w.writing:unit(d).title+' · '+w.total+' 组对照'),box('xp-card-end',symbol('clock'),span('','约 '+d.minutes+' 分钟'),
      weak.has(d.id)&&span('xp-error-label','本课有错题'),symbol('next')));
    return link(dest,'xp-card',thumbnail(d.id),report);
   }));
   if(!visible.length)gallery.append(box('xp-empty',p('没有符合条件的实验。'),button('xp-text','查看全部',reset)));
  }
  for(const [key,name]of filterList){
   switcher.append(button('xp-filter',name,()=>{selected=key;draw()},{'data-filter':key}));
  }
  query.oninput=draw;draw();
  const intro=box('xp-intro',box('xp-catalog-title',head('互动实验',1),plane()),
   p('七科 68 课 · 先预测，再改条件验证。最后收起提示，写出完整步骤。'));
  const resume=recommend?link(recommend.url||href(recommend.d),'xp-recommend',span('',recommend.label||'从本课错题开始'),
   node('b','',recommend.d.title),symbol('next')):null;
  return box('xp xp-catalog',link('#/courses','xp-back',symbol('back'),'全部课程'),
   missing&&p('没有找到这组实验，已列出所有可用内容。','xp-message'),
   box('xp-heading',intro,resume),
   box('xp-tally',progress()),coursePicker,
   box('xp-toolbar',switcher,box('xp-search',symbol('search'),query),info),gallery,
   box('xp-sheets',node('b','','纸笔练习'),link('实验记录.html','xp-paper','68 课记录单和参考 ↗'),paperLink(sheet,'七课精选记录单'),paperLink(keySheet,'七课精选答案')));
 }
 const indexLetter=i=>'ABC'[i];
 function choiceList(q,submit){
  const group=node('div',{class:'xp-choices',role:'group','aria-label':'选择一个答案'});
  q.options.forEach((o,i)=>group.append(button('xp-choice',[span('xp-letter',indexLetter(i)),span('',o.text)],()=>submit(i))));
  return group;
 }
 function lab(d){
  let s=get(d);
  const container=box('xp xp-view'),body=box('xp-body'),phase=box('xp-steps');
  const storage=p('','xp-storage');storage.setAttribute('role','status');
  const nav=box('xp-trail',link('#/labs','xp-back',symbol('back'),'互动实验'),span('','/'),
   link('#/lesson/'+d.id+'/scene','xp-unit',subject(d)+' · '+unit(d).title));
  container.dataset.lab=d.slug;
  const number=d.legacyPage,[,,,view,k]=location.hash.split('/');
  const other=W.route(d,view,k);
  container.append(nav,box('xp-heading',head(d.title,1),other?null:phase),W.modes(d,other?view:'main'),storage,body,
   box('xp-sheets',W.paper(d),number&&paperLink(sheet+'#page='+number,'七课精选 · 本课附加记录单'),link('#/lesson/'+d.id+'/scene','xp-paper','回到课堂'),link('#/labs','xp-paper','实验目录')));
  const original=window.QikeComputer?.entry(d.id,'experiment')||window.QikeGuide?.entry(d.id,'experiment');
  if(original)body.after(original);
  if(other){container.dataset.mode=view;body.append(other);return container}
  const review=()=>link('#/lesson/'+d.id+'/first','xp-text','回课堂看例题',symbol('next'));
  const drill=()=>link('#/exam/unit/'+d.id,'xp-btn xp-primary','去本课训练',symbol('next'));
  function commit(type,value){
   const next=reduce(d.id,s,{type,value});
   if(s===next)return false;
   // A second tab may have advanced the same lab. Never overwrite that newer attempt.
   const prior=shelf.experiment(d.id);
   if(prior&&!root.QikeRecords.same(prior,s)){
    storage.replaceChildren('另一个标签页已更新实验。',button('xp-text','载入新进度',()=>{s=get(d);storage.replaceChildren();update(true)}));
    return false;
   }
   s=next;
   storage.textContent=shelf.saveExperiment(d.id,s)?'':'当前浏览器无法保存。请先到「我的学习记录」导出，再关闭页面。';
   return true;
  }
  const go=(type,value)=>{if(commit(type,value))update(true)};
  function promptPanel(prediction){
   const quiz=question(d.id,prediction?-1:s.attempts),repeat=s.attempts>=5;
   const intro=box('xp-brief',cover(d.id),box('xp-scenario',node('b','',prediction?'实验条件':repeat?'回顾做过的题':'换一个情境'),
    p(prediction?d.scene:'每课 5 道题循环练习。先写下判断依据，再选答案。每次只记录第一次选择。'),
    span('xp-duration',symbol('clock'),'约 '+d.minutes+' 分钟 · 实验单独记录')));
   return box('xp-two xp-question',intro,box('xp-prompt',
    span('xp-kicker',prediction?'凭第一判断作答':'第 '+(1+Math.floor(s.attempts/5))+' 轮 · '+(1+s.attempts%5)+' / 5'+(repeat?' · 复练':' · 独立练习')),head(quiz.stem),
    choiceList(quiz,i=>go(prediction?'predict':'answer',i)),
    box('xp-actions',prediction?act('skip','xp-text','先看演示',()=>go('predict',-2)):
     act('back','xp-text',[symbol('back'),'回实验看看'],()=>go('back')),
     span('xp-fine',prediction?'选完即可验证':'不计入模考分数'))));
  }
  function feedback(){
   const q=question(d.id,s.attempts-1),chosen=q.options[s.answer],correct=q.options.find(x=>x.right);
   const repeat=s.attempts>5,note=chosen.right?(repeat?'复练答对了':'换题答对了'):'这一步再想想';
   const tip=chosen.right?(repeat?'这题已经做过。现在合上选项独立写一题，检验能否自己推导。':'这道题判断正确。可以回到分项训练，做一道完整题。'):'回实验只改一个条件，观察错误出现在哪一步。';
   return box('xp-two xp-result',box('xp-brief',cover(d.id),box('xp-scenario',
    node('b','','带进考场的方法'),p(d.rule),span('xp-duration','换题答对 '+s.hits+' / '+s.attempts+' 次 · 不计入模考'))),
    box('xp-prompt',span('xp-kicker'+(chosen.right?'':' is-miss'),note),head(q.stem),
     box('xp-review'+(chosen.right?'':' is-miss'),node('b','','你的选择　'+indexLetter(s.answer)+' · '+chosen.text),p(chosen.feedback)),
     !chosen.right&&box('xp-review',node('b','','正确答案　'+correct.text),p(correct.feedback)),
     p(tip,'xp-tip'),box('xp-actions',
       !chosen.right&&act('again','xp-btn xp-primary',[symbol('redo'),'回实验找原因'],()=>go('again')),
       chosen.right&&drill(),act('next','xp-btn',[symbol('swap'),s.attempts>=5?'下一道复练':'换一道题'],()=>go('next')),
       chosen.right?act('again','xp-text','再看实验',()=>go('again')):review()),
     box('xp-actions',link(href(d)+(chosen.right?'/write':'/point'),'ws-action',chosen.right?'合上选项，独立写一题':'改一个条件，再判断',symbol('next')),!chosen.right&&drill()),
     W.repair(d,!chosen.right)));
  }
  function workspace(){
   const chart=box('xp-stage'),readout=box('xp-reading'),compare=box('xp-comparison'),controls=box('xp-controls');
   const predicted=s.prediction>=0?question(d.id,-1).options[s.prediction]:null;
   const remark=predicted?box('xp-prediction'+(predicted.right?'':' is-miss'),
    node('b','',predicted.right?'预测正确':'原先的预测 · '+predicted.text),p(predicted.feedback)):null;
   const helper=box('xp-task',node('b','','试一试'),p(d.task));
   readout.setAttribute('aria-live','polite');readout.setAttribute('aria-atomic','true');
   function change(type,value){
    if(commit(type,value))refresh();
    else syncControls();
   }
   const sync=[];
   const syncControls=()=>sync.forEach(fn=>fn());
   d.knobs.forEach((knob,i)=>{
    const group=node('fieldset','xp-knob',node('legend','',knob.name));
    const at=()=>knob.values.indexOf(s.params[i]);
    const set=j=>{const values=[...s.params];values[i]=knob.values[j];change('adjust',values)};
    if(knob.slider){
     const result=span('xp-value','');
     const slider=node('input',{type:'range',min:0,max:knob.values.length-1,step:1,'aria-label':knob.name});
     const less=act('less','xp-step-control',symbol('minus'),()=>set(at()-1),{'aria-label':'减小'+knob.name});
     const more=act('more','xp-step-control',symbol('plus'),()=>set(at()+1),{'aria-label':'增大'+knob.name});
     slider.oninput=()=>set(Number(slider.value));
     sync.push(()=>{
      const index=at();
      slider.value=index;slider.setAttribute('aria-valuetext',knob.labels[index]);
      result.textContent=knob.labels[index];less.disabled=index<=0;more.disabled=index===knob.values.length-1;
      slider.style.setProperty('--pos',(index*100/(knob.values.length-1))+'%');
     });
     group.append(result,box('xp-range',less,slider,more));
    }else{
     const options=box('xp-segments');
     knob.labels.forEach((text,j)=>{
      const option=button('',text,()=>set(j));
      options.append(option);
      sync.push(()=>option.setAttribute('aria-pressed',String(at()===j)));
     });
     group.append(options);
    }
    controls.append(group);
   });
   const pin=act('pin','xp-text',[symbol('pin'),'记下这一组'],()=>change('pin'));
   const wipe=act('clear','xp-text',[symbol('close'),'移除对照'],()=>change('clear'));
   const swap=act('restore','xp-text',[symbol('swap'),'还原这组'],()=>change('adjust',s.pin));
   const pinned=box('xp-pinned'),current=box('xp-current');
   compare.append(pinned,current,box('ws-delta'),box('xp-actions',swap,wipe));
   const reset=act('reset','xp-text',[symbol('redo'),'重置条件'],()=>change('reset'));
   function refresh(){
    const v=simulate(d.id,s.params);
    syncControls();chart.replaceChildren(show(d.id,v,s.params),span('xp-instant',v.headline));
    readout.replaceChildren(node('h3','',v.headline),p(v.summary),
     node('dl','xp-trace',v.trace.map(([k,t])=>box('',node('dt','',k),node('dd','',t)))));
    compare.hidden=!s.pin;
    if(s.pin){
     const before=simulate(d.id,s.pin);
     const measure=(report,params)=>[span('',format(d.id,params)),node('b','',report.headline)];
     const changes=d.knobs.filter((k,i)=>s.pin[i]!==s.params[i]).map(k=>k.name);
     compare.querySelector('.ws-delta').textContent=!changes.length?'已记下。现在只改一个条件试试。':changes.length===1?'只改了「'+changes[0]+'」':('已改 '+changes.length+' 项。想分辨原因，可先还原再单独调整。');
     pinned.replaceChildren(node('small','','已记下'),...measure(before,s.pin));
     current.replaceChildren(node('small','','当前'),...measure(v,s.params));
     pin.replaceChildren(symbol('pin'),'更新对照');
    }else pin.replaceChildren(symbol('pin'),'记下这一组');
   }
   refresh();
   const context=node('details','xp-context',node('summary','','查看实验条件与方法'),p(d.scene),p(d.rule));
   const panel=box('xp-side',helper,controls,box('xp-actions xp-adjust',pin,reset),compare,readout,context,
    box('xp-go',act('test','xp-btn xp-primary',['收起演示，换题试试',symbol('next')],()=>go('test'))));
   return box('xp-workspace',box('xp-canvas',chart,remark),panel);
  }
  function update(focus){
   const active=Math.min(2,s.step);
   container.dataset.step=s.step;
   phase.replaceChildren(...['先预测','动手验证','换题练习'].map((name,i)=>{
    const mark=span('xp-step '+(active===i?'current':active>i?'finished':''),span('xp-n',active>i?symbol('check'):i+1),name);
    if(i===active)mark.setAttribute('aria-current','step');return mark;
   }));
   body.replaceChildren(s.step===1?workspace():s.step===3?feedback():promptPanel(s.step===0));
   if(focus){
    container.querySelector('h1').focus({preventScroll:true});
    root.scrollTo({top:0,behavior:'instant'});
   }
  }
  update(false);
  return container;
 }
 function render(){
  const slug=location.hash.split('/')[2],d=labs.find(x=>x.slug===slug);
  return d?lab(d):catalog(!!slug);
 }
 root.QikeLabs=Object.freeze({render,entry,search,homeLink,coursesLink,progress,caption});
})(window);
