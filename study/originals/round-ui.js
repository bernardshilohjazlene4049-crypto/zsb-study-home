/* A hand-written set uses the same diagrams and self-checks as single training.
   Drafts never enter storage. A tab can restore its order, place and deadline. */
(function(root){
  'use strict';
  const P=root.PaperRound,T=root.PaperTraining;
  if(!P||!T)return;
  const labels={mix:'Office 综合',today:'今日重练',wrong:'错题重练',word:'Word',excel:'Excel',ppt:'PPT',templates:'模板默写',repeat:'本轮再练'};
  const storeKey='qike.paper.round.v1';
  const yesNo=v=>v?'true':'false';
  const count=arr=>arr.filter(Boolean).length;
  function create(tools){
    const {host,get,cloud,esc,icon,fileIcon,subject,route,pad,mmss,exercises,formatted,blankSheet,
      snapshot,saveChecked,remember,openDialog,closeDialog,raw,question,returnTo}=tools;
    const f=id=>exercises.get(id);
    let session=null,visible=false,restored=false,volatile=false,notice='',timer,dayTimer;
    let settings={scope:'mix',size:3,minutes:10,offset:0},proposal=[],snapshotDay,filterWrong=false;
    const drafts=new Map(),checks=new Map(),before=new Map();
    let stale=false,printing=false,desired='mix';
    const btn=(cmd,text,cls='',props='')=>'<button type="button" class="pt-button '+cls+'" data-hw="'+cmd+'" '+props+'>'+text+'</button>';
    const link=(href,text,cls='')=>'<a class="pt-button '+cls+'" href="'+esc(href)+'">'+text+'</a>';
    const goIcon=icon('next',18);
    const pretty=t=>subject[t.kind]+' · '+(t.method?'第 '+t.n+' 条':'第 '+t.n+' 题');
    function hydrate(){
      if(restored)return;
      restored=true;
      try{
        const text=sessionStorage.getItem(storeKey);
        if(!text)return;
        session=P.restore(text);
        if(!session)notice='上次的组卷信息不完整，请重新选题。已保存的核对记录仍然保留。';
      }catch{volatile=true}
    }
    function save(){
      try{
        if(session)sessionStorage.setItem(storeKey,JSON.stringify(session));
        else sessionStorage.removeItem(storeKey);
        volatile=false;
      }catch{
        volatile=true;
        // Do not resurrect an older, partially completed round on reload.
        try{sessionStorage.removeItem(storeKey)}catch{}
      }
    }
    function act(type,fields={}){
      session=P.change(session,{type,...fields},Date.now());save();
    }
    const progress=()=>session?count(session.written):0;
    const warn=()=>'<p class="hw-alert" role="status" id="hw-alert"'+(notice||volatile?'':' hidden')+'>'+
      esc(notice||(volatile?'无法保存本组位置。请留在本页完成练习。':''))+'</p>';
    function message(text){
      notice=text;
      const p=get('#hw-alert');
      if(p){p.hidden=false;p.textContent=text;p.scrollIntoView({block:'nearest'})}
    }
    function persistTime(){
      if(session?.phase!=='write')return false;
      const next=P.change(session,{type:'tick'},Date.now());
      if(next===session)return false;
      session=next;save();return true;
    }
    function title(){
      if(!session)return '考前整组手写';
      return {write:'手写作答',sealed:'本组已收卷',review:'逐题核对',result:'本组复盘'}[session.phase];
    }
    const printBtn=()=>btn('print',icon('print',18)+'<span>打印整组</span>','hw-print','aria-label="打印整组空白题纸"');
    function header(){
      const back=returnTo(session?.phase==='write'?f(session.ids[session.at]):null);
      return '<header class="pt-header hw-header"><a class="pt-brand" href="../qike/index.html">'+
        '<img src="../qike/art/logo.svg" width="38" height="36" alt="">七科自习室</a>'+
        '<nav class="pt-crumb" aria-label="当前位置"><a href="../qike/index.html#/computer">计算机基础</a>'+icon('more',14)+'<b>整组手写</b></nav>'+
        '<div class="pt-topright">'+(session?printBtn():'')+link(back,icon('back',17)+'返回单题','pt-return')+'</div></header>';
    }
    function options(field,entries,current,cls=''){
      return '<div class="hw-options '+cls+'">'+entries.map(([v,text])=>
        btn(field,text,'hw-choice','data-val="'+v+'" aria-pressed="'+yesNo(current===v)+'"')).join('')+'</div>';
    }
    function propose(){
      const snap=snapshot(),all=snap.values;
      const scope=settings.scope;
      snapshotDay=T.day();
      const due=P.due(snapshotDay,all),wrong=Object.values(all).filter(x=>x.next&&x.missed.length).length;
      const eligible=filterWrong&&scope==='today'?Object.fromEntries(Object.entries(all).filter(([,r])=>r.missed.length)):all;
      proposal=P.choose(scope,settings.size,snapshotDay,settings.offset,eligible);
      const poolSize=scope==='today'?due.filter(id=>!filterWrong||all[id].missed.length).length:scope==='wrong'?wrong:
        P.pool.filter(x=>scope==='templates'?x.group==='template':x.group==='paper'&&(scope==='mix'||x.app===scope)).length;
      return {due:due.length,wrong,poolSize,unavailable:snap.unavailable,all};
    }
    function setup(){
      const {due,wrong,poolSize,unavailable,all}=propose(),{scope,minutes,size}=settings;
      const scoped=scope==='today'||scope==='wrong';
      const group=scope==='today'&&filterWrong?'到期错题':labels[scope];
      const note={
        mix:'Word、Excel、PPT 轮流出题，优先练到期和还没核对的操作题。',word:'从第 37 课选题，练目录、分节、页码与邮件合并。',
        excel:'从第 38、39 课选题，练操作步骤、公式和汇总参数。',ppt:'从第 40 课阶段卷选题，保留原卷填空和手写步骤。',
        templates:'从 Excel 操作和 PPT 方法中选题，默写功能区命令与参数。',
        today:filterWrong?'只选已经到期的错题。主动安排和还没到期的题仍保留在清单中。':'逾期题在前，今天到期的题在后。未到期的题保留到原定日期。',
        wrong:'包含尚未到期的错题，可以提前重练。主动安排的题不计入错题。'
      }[scope];
      const sources=[['mix',icon('list',18)+'综合练习'],['today',icon('retry',17)+'今日重练 <b>'+due+'</b>'],['wrong',icon('checkList',17)+'错题重练 <b>'+wrong+'</b>']];
      const subjects=[['mix','全部'],['word',fileIcon('word')+'Word'],['excel',fileIcon('excel')+'Excel'],['ppt',fileIcon('ppt')+'PPT'],['templates','模板默写']];
      const sizes=[3,6,9].map(n=>[n,n+' 题']);
      const times=[10,20,30,0].map(n=>[n,n?n+' 分钟':'不限时']);
      const lines=proposal.map((id,i)=>{
        const t=f(id),r=all[id];
        let why='';
        if(scoped){
          const days=(Date.parse(snapshotDay)-Date.parse(r.next))/86400000;
          const due=days>0?'逾期 '+days+' 天':days===0?'今天到期':'原定 '+r.next.slice(5);
          why=due+' · '+(r.missed.length?'漏 '+r.missed.length+' 项':'主动重练');
        }
        return '<li><span class="hw-number">'+pad(i+1)+'</span>'+fileIcon(t.kind)+'<div><b>'+esc(t.objective?'读图作答':t.title)+'</b><small>'+esc(pretty(t))+(why?' · '+why:'')+'</small></div><span class="hw-type">'+esc(t.type)+'</span></li>';
      }).join('');
      const empty=scope==='wrong'?'暂时没有未改正的错题。':filterWrong?'今天没有到期的错题。':'今天没有到期的重练。';
      return '<div class="hw-intro"><div><h1>考前整组手写</h1><p>先在纸上写完整组，收卷后再逐题核对。</p></div>'+
        '<span class="hw-intro-tag">'+icon('book',18)+'Office 2016　·　'+P.pool.length+' 项练习</span></div>'+
        '<div class="hw-prep"><section class="hw-card hw-options-card" aria-label="组卷设置"><h2>选练习</h2>'+
        options('source',sources,scoped?scope:'mix','hw-source')+
        (scoped?(scope==='today'?btn('dueFilter',(filterWrong?icon('tick',16):'')+'只练到期错题','hw-due-filter','aria-pressed="'+yesNo(filterWrong)+'"'):''):
          '<h2>练什么</h2>'+options('subject',subjects,scope,'hw-apps'))+
        '<p class="hw-hint">'+note+'</p>'+
        '<h2>每组题量</h2>'+options('size',sizes,size)+
        '<h2>整组时间</h2>'+options('minutes',times,minutes)+
        '<p class="hw-hint">'+(minutes?'切换页面或刷新仍会计时。到时停止作答，由你核对。':'不设截止时间，收卷时显示实际用时。')+'</p>'+
        (unavailable?'<p class="hw-hint">本机存储不可用，已保存的清单可能不完整。</p>':'')+'</section>'+
        '<section class="hw-card hw-preview" aria-label="本组预览"><div class="hw-row"><h2>'+group+'</h2>'+
        (poolSize>proposal.length?btn('swap',icon('retry',17)+'换一组','hw-link'):'')+'</div>'+
        (proposal.length?'<p class="hw-meta" role="status">共 '+proposal.length+' 题　·　'+(minutes?minutes+' 分钟':'不限时')+
          (poolSize<size?'　·　已选全部可练题':scoped&&poolSize>size?'　·　从 '+poolSize+' 题中选取':'')+'</p><ol>'+lines+'</ol>'+
          '<div class="hw-start">'+btn('start','开始手写'+goIcon,'pt-primary pt-full')+printBtn()+'</div>'+
          '<p class="hw-muted">每题打印一张空白答题纸，不附答案。</p>':
          '<div class="hw-empty">'+icon('check',36)+'<p>'+empty+'</p>'+btn('mixed','去做综合练习','pt-secondary')+'</div>')+
        '</section></div>';
    }
function clock(){
      const left=P.seconds(session,Date.now());
      const elapsed=Math.max(0,Math.floor(((session.ended??Date.now())-session.started)/1000));
      return (left===null?'已用 ':'剩余 ')+mmss(left??elapsed);
    }
    function spent(){
      return mmss(Math.max(0,Math.floor((session.ended-session.started)/1000)));
    }
    function switcher(){
      const {ids,at,flags,written,results,phase}=session,writing=phase==='write';
      const goto=ids.map((id,i)=>{
        const done=writing?written[i]:!!results[i];
        const state=(done?writing?'已写':'已核对':writing?'待写':'待核对')+(flags[i]?'，标记回看':'');
        return btn('go',(done?icon('tick',14):'')+(i+1),'hw-no'+(flags[i]?' hw-flag':'')+(done?' hw-done':''),
          'data-idx="'+i+'" aria-label="第 '+(i+1)+' 题，'+state+'"'+(at===i?' aria-current="step"':'')+(!writing&&done?' disabled':''));
      }).join('');
      return '<section class="hw-bar" aria-label="本组进度"><div class="hw-row"><strong>'+
        esc(labels[session.scope])+'　'+(writing?'已写 '+progress():'已核对 '+count(results))+' / '+ids.length+'</strong>'+
        (writing?'<span class="hw-timer">'+icon('clock',19)+'<time id="hw-clock" role="timer">'+clock()+'</time></span>':
          '<span class="hw-muted">用时 '+spent()+'</span>')+'</div>'+
        '<nav class="hw-steps" aria-label="切换题目">'+goto+'</nav><div class="hw-actions">'+
        btn('reset','重新组卷','hw-link')+(writing?btn('submit','收卷','pt-secondary'):'')+'</div></section>';
    }
    function writing(){
      const {ids,at,written,flags}=session,id=ids[at],item=f(id);
      const need=written.some((v,i)=>!v&&i!==at);
      return switcher()+'<div class="pt-stage hw-writing"><div class="pt-content">'+question(item,false)+'</div>'+
        '<section class="pt-panel hw-pad" aria-label="答题操作"><div class="hw-row"><h2>'+fileIcon(item.kind)+'第 '+(at+1)+' 题</h2>'+
        btn('flag',icon('help',16)+(flags[at]?'取消回看':'标记回看'),'hw-link','aria-pressed="'+yesNo(flags[at])+'"')+'</div>'+
        '<p class="pt-guide">在纸上作答。暂时不会的题可以标记，收卷前再回来看。</p>'+
        '<div class="hw-paper"><label for="hw-draft">临时草稿（选填）</label>'+
        '<textarea id="hw-draft" maxlength="5000" placeholder="也可以在这里试写操作步骤…" autocomplete="off" spellcheck="false" aria-describedby="hw-draft-info">'+esc(drafts.get(id))+'</textarea></div>'+
        '<p class="hw-muted" id="hw-draft-info">草稿不上传，刷新或重新组卷后清空。</p>'+
        '<div class="pt-bottom">'+btn('written',(written[at]?'已写好':'写好了')+(need?'，下一题':'，准备收卷')+goIcon,'pt-primary pt-full')+
        '<div class="hw-nav">'+btn('go',icon('less',16)+'上一题','pt-soft','data-idx="'+(at-1)+'" '+(at===0?'disabled':''))+
        (at+1<ids.length?btn('go','下一题'+icon('more',16),'pt-soft','data-idx="'+(at+1)+'"'):btn('go','回到首题','pt-soft','data-idx="0" '+(at===0?'disabled':'')))+'</div>'+
        (written[at]?btn('unwrite','取消本题已写标记','hw-link'):'')+'</div></section></div>'+
        '<p class="hw-muted hw-foot">蓝色为当前题，勾号表示已写，橙色圆点表示要回看。作答进度仅在本标签页恢复。</p>';
    }
    function overview(interactive=false){
      const {written,flags}=session;
      const pick=a=>a.map((v,i)=>v?i:-1).filter(i=>i>=0);
      const missing=pick(written.map(x=>!x)),flagged=pick(flags);
      if(interactive&&session.phase==='write'&&(missing.length||flagged.length)){
        const group=(id,label,items,cls,note)=>items.length?'<div class="hw-revisit-group">'+
          '<span class="hw-revisit-label" id="'+id+'">'+label+'</span>'+
          '<div class="hw-revisit-list" role="group" aria-labelledby="'+id+'">'+
          items.map(i=>btn('revisit','第 '+(i+1)+' 题','hw-revisit'+cls,
            'data-idx="'+i+'" aria-label="回到第 '+(i+1)+' 题续写（'+note+'）"')).join('')+'</div></div>':'';
        return '<div class="hw-stats hw-check"><strong>已写完 '+progress()+' / '+written.length+' 题</strong>'+
          '<p class="hw-revisit-tip">点题号可直接回到原题续写。</p>'+
          group('hw-rev-missing','待写',missing,'','待写')+
          group('hw-rev-flagged','标记回看',flagged,' hw-revisit-flag','标记回看')+'</div>';
      }
      const text=a=>a.map(i=>i+1).join('、');
      return '<div class="hw-stats"><strong>已写完 '+progress()+' / '+written.length+' 题</strong>'+
        (missing.length?'<p>待写　'+text(missing)+' 题</p>':'')+
        (flagged.length?'<p>标记回看　'+text(flagged)+' 题</p>':'')+'</div>';
    }
    function confirmSeal(){
      if(session?.phase!=='write')return;
      if(persistTime()){paint();return}
      openDialog('现在收卷吗？',overview(true)+'<p>收卷后停止计时，可对照纸上答案逐题核对。收卷本身不计对错。</p>'+
        '<div class="pt-bottom">'+btn('seal','确认收卷','pt-primary pt-full')+btn('cancel','返回继续写','pt-soft pt-full')+'</div>');
    }
    function sealed(){
      const expired=P.seconds(session,session.ended)===0;
      return '<section class="hw-card hw-center">'+icon('check',35)+'<h1>'+(expired?'时间到，已收卷':'本组已收卷')+'</h1>'+
        '<p>用时 '+spent()+'　·　尚未记录对错</p>'+overview()+
        '<p class="pt-guide">拿出手写答案，再开始核对。每题确认后单独保存，跳过的题保留原记录。</p>'+
        '<div class="pt-bottom">'+btn('review','开始逐题核对'+goIcon,'pt-primary pt-full')+btn('reset','重新组卷','hw-link')+'</div></section>';
    }
    function priorOf(id){
      try{
        const value=raw(id);
        if(value===null)return {value,record:null};
        const data=JSON.parse(value);
        const record=tools.validRecord(id,data)&&T.clean(data,f(id));
        return record?{value,record}:{error:'原记录格式异常，已保留。可先跳过此题。'};
      }catch(e){
        return {error:e instanceof SyntaxError?'原记录无法读取，已保留。可先跳过此题。':'无法读取本机记录，请检查存储权限后重试。'};
      }
    }
    function reviewActions(){
      const id=session.ids[session.at],written=session.written[session.at],n=checks.get(id).size;
      return (written?btn('mark',n?'记下 '+n+' 项，明天重练':icon('tick',18)+'都写对了','pt-primary pt-full')+
        (n?'':btn('retry','明天再练一次','pt-soft pt-full')):
        '<p class="hw-hint">这题还没标记为已写。若在纸上写过，先点下方按钮再核对。</p>'+
        btn('confirmWritten','我已在纸上写过','pt-primary pt-full')+btn('retry','没写，明天再练','pt-soft pt-full'))+
        btn('skip','跳过，保留原记录','hw-link');
    }
    function review(){
      const {ids,at,flags,written}=session,id=ids[at],t=f(id);
      if(!before.has(id))before.set(id,priorOf(id));
      if(!checks.has(id))checks.set(id,new Set());
      const old=before.get(id),missed=checks.get(id),draft=drafts.get(id);
      const options=P.steps(id).map(i=>{
        const [label,answer,tip]=t.steps[i],checked=missed.has(i);
        return '<label class="pt-mark"><input type="checkbox" data-hw-miss="'+i+'" '+(checked?'checked ':'')+(!written[at]?'disabled':'')+'>'+
          '<span><strong>'+esc(t.objective?'卷面答案':label)+'</strong><span>'+formatted(answer)+'</span><small'+(checked?'':' hidden')+'>'+esc(tip)+'</small></span></label>';
      }).join('');
      return switcher()+'<div class="pt-stage hw-review"><div class="pt-content">'+question(t,true)+'</div>'+
        '<section class="pt-panel" aria-label="核对手写答案"><div class="pt-subhead">'+icon('checkList',21)+
        '<h2>核对第 '+(at+1)+' 题</h2>'+(flags[at]?'<span>标记回看</span>':'')+'</div>'+
        '<p class="pt-guide">只勾出漏写或写错的'+(t.objective?'答案。':'步骤。全部正确时直接确认。')+'</p>'+
        (draft?'<details class="hw-scratch" open><summary>本题草稿</summary><p>'+esc(draft)+'</p></details>':'')+
        '<div class="pt-list">'+options+'</div>'+
        (old.error?'<p class="hw-error">'+esc(old.error)+'</p>':old.record?.missed.length?
          '<p class="pt-recent">上次漏写了 '+old.record.missed.length+' 项</p>':'')+
        '<div class="pt-bottom" id="hw-review-actions">'+reviewActions()+'</div></section></div>';
    }
function unpassed(){
      return session.ids.filter((id,i)=>session.results[i].kind!=='pass');
    }
    function result(){
      const {ids,results}=session,stats=P.stats(session),again=unpassed().length;
      const rows=ids.map((id,i)=>{
        const t=f(id),r=results[i],miss=r.missed,part=miss.length?'/'+(miss[0]+1):'';
        const summary={pass:'已写对',miss:'漏 '+miss.length+' 项，明天重练',retry:'明天再练',skip:'已跳过，保留原记录'}[r.kind];
        const topics=miss.map(k=>t.objective?'卷面答案':t.steps[k][0]).join('、');
        return '<li>'+fileIcon(t.kind)+'<div><b>'+esc(t.title)+'</b><small class="hw-'+r.kind+'">'+esc(pretty(t)+'　'+summary)+'</small>'+
          (topics?'<small>漏项　'+esc(topics)+'</small>':'')+'</div>'+
          link(route(t,'learn')+part,(part?'看漏项':'看讲解')+icon('more',15),'hw-link')+'</li>';
      }).join('');
      const all=snapshot().values,due=P.due(T.day(),all);
      return '<div class="hw-intro"><div><h1>本组复盘</h1><p>用时 '+spent()+'　·　按你的自查记录统计。</p></div></div>'+
        '<div class="hw-report"><section class="hw-card hw-recap"><h2>逐题回看</h2><ol>'+rows+'</ol></section>'+
        '<section class="hw-card hw-score"><h2>这组写得怎么样</h2><dl>'+
        [['写对',stats.pass],['有漏项',stats.miss],['再练一次',stats.retry],['已跳过',stats.skip]].map(([name,n])=>'<div><dt>'+name+'</dt><dd>'+n+' <small>题</small></dd></div>').join('')+
        '</dl><p class="hw-hint">'+(again?'可以马上重写有漏项、约好再练和跳过的题。':'本组都写对了。可以换一组，也可回去复习单题。')+'</p>'+
        '<div class="pt-bottom">'+(again?btn('repeat','重写未通过的 '+again+' 题'+goIcon,'pt-primary pt-full'):'')+
        (due.length?btn('due','今日还有 '+due.length+' 题到期','pt-soft pt-full'):'')+
        btn('reset','重新组卷',again?'pt-secondary':'pt-primary')+
        '<button type="button" class="pt-button hw-link" data-action="queue">查看重练清单</button></div></section></div>';
    }
    function clearSheets(){
      host.querySelectorAll('.pt-printpage').forEach(x=>x.remove());
    }
    function prepareSheets(){
      if(!visible||get('.pt-printpage'))return;
      const ids=session?session.ids:proposal;
      if(!ids.length)return;
      const frag=document.createDocumentFragment();
      ids.forEach((id,i)=>{
        const sheet=document.createElement('section');
        sheet.className='pt-printpage hw-sheet';sheet.setAttribute('aria-hidden','true');
        sheet.innerHTML=blankSheet(f(id),'本组第 '+(i+1)+' / '+ids.length+' 题　');
        frag.append(sheet);
      });
      host.append(frag);
    }
    async function printSet(){
      if(printing)return;
      printing=true;prepareSheets();
      const sheet=get('.hw-sheet');
      try{
        if(!sheet)return;
        const images=Array.from(host.querySelectorAll('.hw-sheet img'));
        await Promise.all(images.map(img=>{img.loading='eager';return img.decode()}));
        if(visible&&sheet.isConnected)root.print();
      }catch{
        if(visible&&sheet?.isConnected)message('有题图还没载入，打印已取消。请联网重试。');
      }finally{clearSheets();printing=false}
    }
    function paint(top=true,selector=''){
      if(!visible)return;
      clearInterval(timer);clearTimeout(dayTimer);
      closeDialog();persistTime();
      const phase=session?.phase;
      const body=phase?({write:writing,sealed,review,result})[phase]():setup();
      host.innerHTML=header()+'<main class="hw-main" id="pt-main" tabindex="-1">'+warn()+body+
        '</main><dialog class="pt-popup" aria-labelledby="pt-pop-title"></dialog>';
      cloud?.mount();
      document.title=title()+' · 操作题训练 · 七科自习室';
      if(phase==='write')timer=setInterval(updateClock,500);
      if(!phase||phase==='result'){
        const d=new Date();
        dayTimer=setTimeout(refresh,Math.max(150,d.setHours(24,0,0,90)-Date.now()));
      }
      if(top){get('#pt-main').focus({preventScroll:true});root.scrollTo(0,0)}
      if(selector)get(selector)?.focus({preventScroll:true});
    }
    function updateClock(){
      if(!visible||session?.phase!=='write')return;
      if(persistTime()){
        document.querySelector('#viewer[open]')?.close();
        notice='';paint();return;
      }
      const el=get('#hw-clock');
      if(el){
        const v=clock();
        if(el.textContent!==v)el.textContent=v;
        el.parentNode.classList.toggle('hw-short',session.minutes!==0&&P.seconds(session,Date.now())<=60);
      }
    }
    function refresh(){
      if(!visible)return;
      if(session?.phase==='write')return updateClock();
      if(session&&session.phase!=='result')return;
      if(get('.pt-popup[open] .pt-queue-body'))tools.refreshQueue();
      if(get('.pt-popup[open]')||printing){stale=true;return}
      const el=document.activeElement?.closest('[data-hw]');
      const selector=el&&host.contains(el)?'[data-hw="'+el.dataset.hw+'"]'+(el.dataset.val?'[data-val="'+el.dataset.val+'"]':''):'';
      paint(false,selector);
    }
    function clearRound(){
      drafts.clear();checks.clear();before.clear();notice='';stale=false;
      session=null;save();
    }
    function config(mode){
      const scope=mode==='due-wrong'?'today':Object.hasOwn(labels,mode)&&mode!=='repeat'?mode:'mix';
      filterWrong=mode==='due-wrong';settings={...settings,scope,offset:0};
      desired=mode||'mix';
    }
    function reset(mode){
      clearRound();config(mode);
      const path=mode==='today'||mode==='wrong'||mode==='due-wrong'?'/'+mode:'';
      history.replaceState(history.state,'','#handwrite'+path);
      paint();
    }
    function begin(ids,scope){
      if(!ids.length)return;
      clearRound();
      session=P.start(ids,{scope,minutes:settings.minutes,now:Date.now()});
      save();remember(f(ids[0]),'write');paint();
    }
    function start(){
      const ids=proposal.join('|');
      propose();
      if(ids!==proposal.join('|')){
        notice='重练清单有更新，请确认这组题再开始。';paint();return;
      }
      begin(proposal,settings.scope);
    }
    function finishMark(result){
      act('mark',{result});
      notice='';paint();
    }
    function mark(cmd,expected){
      const id=session.ids[session.at],t=f(id),missed=cmd==='mark'?[...checks.get(id)]:[];
      const r={kind:cmd==='mark'?missed.length?'miss':'pass':cmd,missed};
      if(cmd==='skip')return finishMark(r);
      const previous=expected||before.get(id),live=priorOf(id);
      if(live.error)return message(live.error);
      const changed=()=>{
        const current=priorOf(id);
        if(current.error)return message(current.error);
        const old=current.record;
        const state=old?old.next?'定在 '+old.next+' 重练，漏 '+old.missed.length+' 项':'已写对':'目前没有核对记录';
        const change=r.kind==='pass'?'写对了，移出重练清单':r.kind==='miss'?'漏 '+missed.length+' 项，明天重练':'明天再练，保留原漏项';
        const dlg=openDialog('这题的记录已变化','<p>当前记录为「'+esc(state)+'」。本次选择为「'+esc(change)+'」。</p><div class="pt-bottom">'+
          btn('skip','保留当前记录，跳过','pt-secondary pt-full')+btn('replace','改用本次结果','pt-primary pt-full')+btn('cancel','返回核对','hw-link')+'</div>');
        dlg.querySelector('[data-hw="replace"]').onclick=()=>{closeDialog();mark(cmd,current)};
      };
      if(previous?.error||previous?.value!==live.value)return changed();
      const status=saveChecked(t,P.record(r,live.record,new Date()),live.value);
      if(status==='ok')return finishMark(r);
      if(status==='changed')return changed();
      message(status==='pending'?'这题在单题练习中有未能保存的记录，请先保留原记录并跳过。':
        status==='storage'?'未能保存，已保留当前勾选。请检查浏览器存储空间后重试，或跳过此题。':'无法验证本次核对结果，未保存。可以先跳过。');
    }
    function navigate(at){
      act('go',{at});
      if(session.phase==='write')remember(f(session.ids[at]),'write');
      paint();
    }
    function revisit(rawIdx){
      if(session?.phase!=='write')return;
      if(persistTime()){paint();return}
      if(!/^\d+$/.test(String(rawIdx??'')))return;
      const at=Number(rawIdx);
      if(!Number.isSafeInteger(at)||at<0||at>=session.ids.length)return;
      navigate(at);
    }
    function written(){
      act('write',{value:true});
      if(session.phase!=='write')return paint();
      const next=session.written.findIndex((x,i)=>!x&&i>session.at);
      const at=next<0?session.written.indexOf(false):next;
      if(at>=0)return navigate(at);
      paint(false);confirmSeal();
    }
    function resetPrompt(){
      if(session.phase==='result')return reset(desired);
      openDialog('重新选题吗？','<p>本组的临时草稿、未确认勾选和计时将清空。已保存的核对结果仍然保留。</p>'+
        '<div class="pt-bottom">'+btn('cancel','继续当前组','pt-primary pt-full')+
        btn('discard','结束本组，重新选题','pt-secondary pt-full')+'</div>');
    }
host.addEventListener('click',ev=>{
      const queue=ev.target.closest('a.pt-group-due');
      if(visible&&queue&&!ev.ctrlKey&&!ev.metaKey&&!ev.shiftKey&&!ev.altKey){
        ev.preventDefault();ev.stopPropagation();
        return reset(queue.hash.split('/')[1]);
      }
      const el=ev.target.closest('button[data-hw]');
      if(!visible||!el||el.disabled)return;
      const cmd=el.dataset.hw,val=el.dataset.val;
      if(cmd==='replace')return;
      if(persistTime()){paint();return}
      if(cmd==='print')return printSet();
      if(cmd==='cancel')return closeDialog();
      if(!session){
        if(cmd==='start')return start();
        if(cmd==='mixed')return reset('mix');
        if(cmd==='source'||cmd==='subject'){
          config(val);
          const suffix=val==='today'||val==='wrong'?'/'+val:'';
          history.replaceState(history.state,'','#handwrite'+suffix);
        }else if(cmd==='swap')settings.offset=(settings.offset+1)%1000000;
        else if(cmd==='dueFilter'){filterWrong=!filterWrong;settings.offset=0}
        else if(cmd==='size'){settings.size=Number(val);settings.offset=0}
        else if(cmd==='minutes')settings.minutes=Number(val);
        else return;
        notice='';
        paint(false,'[data-hw="'+cmd+'"]'+(val?'[data-val="'+val+'"]':''));
        return;
      }
      switch(cmd){
        case 'go':return navigate(Number(el.dataset.idx));
        case 'revisit':return revisit(el.dataset.idx);
        case 'reset':return resetPrompt();
        case 'discard':return reset(desired);
        case 'flag':act('flag');return paint(false,'[data-hw="flag"]');
        case 'unwrite':act('write',{value:false});return paint(false,'[data-hw="written"]');
        case 'written':return written();
        case 'submit':return confirmSeal();
        case 'seal':act('seal');return paint();
        case 'review':act('review');return paint();
        case 'confirmWritten':act('confirmWritten');return paint(false,'[data-hw-miss]');
        case 'mark':case 'retry':case 'skip':return mark(cmd);
        case 'due':return reset('today');
        case 'repeat':return begin(unpassed(),'repeat');
      }
    });
    host.addEventListener('input',ev=>{
      if(!visible||ev.target.id!=='hw-draft'||session?.phase!=='write')return;
      if(persistTime()){paint();return}
      drafts.set(session.ids[session.at],ev.target.value);
    });
    host.addEventListener('change',ev=>{
      if(!visible||!ev.target.matches('[data-hw-miss]')||session?.phase!=='review')return;
      const el=ev.target,missed=checks.get(session.ids[session.at]),index=Number(el.dataset.hwMiss);
      if(el.checked)missed.add(index);else missed.delete(index);
      el.closest('label').querySelector('small').hidden=!el.checked;
      get('#hw-review-actions').innerHTML=reviewActions();
    });
    host.addEventListener('close',ev=>{
      if(visible&&ev.target.matches('.pt-popup')&&stale){stale=false;refresh()}
    },true);
    root.addEventListener('storage',e=>{
      if(!e.key||e.key.startsWith('qike.paper.selfcheck.v1/'))refresh();
    });
    root.addEventListener('qike:applied',refresh);
    root.addEventListener('beforeprint',prepareSheets);
    root.addEventListener('afterprint',()=>{if(visible){clearSheets();if(stale){stale=false;refresh()}}});
    root.addEventListener('focus',refresh);
    root.addEventListener('pageshow',refresh);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
    function enter(mode){
      hydrate();config(mode);
      if(session)settings.minutes=session.minutes;
      if(session?.phase==='result'&&mode&&session.scope!==settings.scope)clearRound();
      if(session&&session.phase!=='result'&&mode&&(session.scope!==settings.scope||filterWrong)){
        notice='本标签页还有一组练习。可继续完成，或点“重新组卷”切换到'+(filterWrong?'到期错题':labels[settings.scope])+'。';
      }
      visible=true;host.hidden=false;document.body.classList.add('pt-on');paint();
    }
    function leave(){
      if(!visible)return;
      visible=false;clearTimeout(dayTimer);clearInterval(timer);closeDialog();
      host.hidden=true;host.replaceChildren();document.body.classList.remove('pt-on');
    }
    return {enter,leave};
  }
  root.PaperRoundUI=Object.freeze({create});
})(window);
