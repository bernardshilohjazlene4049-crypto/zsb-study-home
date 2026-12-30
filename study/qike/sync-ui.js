/* Seven subjects, one optional private vault. No personal content is interpreted as HTML. */
(()=>{
  'use strict';
  const site='https://bernardshilohjazlene4049-crypto.github.io/zsb-study-home/study/qike/';
  const paper=window.QikePaperPage,checks=window.QikePaperMerge;
  const err={
    PAPER_UNSAVED:'有操作题未能写入本机，已暂停同步。请留出浏览器空间，重新核对后再同步。',
    PAPER_INVALID:'有一条操作题记录格式异常，已保留原数据并暂停同步。请在操作题记录中重新核对异常题目。',
    CONFIG:'此版本还没有连接云端服务。你可以照常在本机学习或用文件备份。',
    LOCAL:'请在浏览器打开在线版使用云同步。离线文件仍可导出和导入学习记录。',
    ASSET:'同步组件未加载完整。请先保留本页草稿，联网刷新后重试。',
    UNSUPPORTED:'请使用支持加密和本地存储的新版浏览器，并允许保存网站数据。',
    UPGRADE:'这份记录使用了压缩。请更新浏览器再试。',
    NETWORK:'暂时连不上云端。请保留此浏览器的数据，联网后会重试。',
    SERVER:'服务暂时不可用，本机作答不受影响。稍后请再同步。',
    REFUSED:'请从七科自习室的官方学习网址重新打开云同步。',
    PAIR:'配对码无效、已用过或已过期。请在原设备上重新生成。',
    KEY:'恢复密钥格式不对。请核对完整的 43 个字符和大小写。',
    MISSING:'没有找到这个学习空间。请检查恢复密钥或在原设备重新配对。',
    RETIRED:'这个学习空间已停用。请先备份本机记录，再断开连接。',
    CONCURRENT:'另一台设备刚保存过。请先同步最新内容，再继续操作。',
    LIMIT:'操作较频繁，请稍后重试。本机记录仍保留。',
    UNSAVED:'这页有未写入本机的内容，或另一标签页已修改。请先导出本页备份，再刷新。',
    STORAGE:'无法在此浏览器保存配对信息。请检查可用空间和网站存储权限。',
    QUOTA:'本机空间不足，未能合并。请先导出备份并留出空间。',
    INTERRUPTED:'上次写入中断。请先导出下方两份副本并核对，再继续合并。',
    CHANGED:'你刚刚又有新输入，稍后会重新核对。',
    SIZE:'记录较大，超出了同步容量。请先导出文件备份，原记录继续保存在这里。',
    TAB:'另一个标签页已更新同步状态。请先备份本页，再刷新查看。',
    OFF:'请先完成同步，再生成配对码。',
    ALREADY:'已连接一个空间。更换前请先备份并断开。',
    FORMAT:'这份记录未通过校验。请保留原始备份，确认两台设备都使用最新版。',
    VALUES_LIMIT:'合并后的课堂记录超过 6000 条，已停止写入。请分别导出备份。',
    HISTORY_LIMIT:'合并后的试卷超过 5000 份，已停止写入。请分别导出备份。'
  };
  const labels={off:'云同步',loading:'云同步',synced:'已同步',busy:'同步中',pending:'待同步',
    offline:'离线',conflict:'待核对',defer:'有更新',error:'需处理',saved:'已留副本'};
  const paths={
    cloud:'M6 17a4.5 4.5 0 0 1-.7-8.94A7 7 0 0 1 18.8 9a4 4 0 0 1-.5 8H17 M12 21V10m-4 4 4-4 4 4',
    check:'M5 12l4 4L19 6', close:'M6 6l12 12M6 18 18 6',
    back:'m14 6-6 6 6 6', arrow:'m10 6 6 6-6 6',
    key:'M14 4a5 5 0 1 1-3.7 8.4L4 18.7V21h4v-3h3l2.2-2.2M16 8.5h.01',
    copy:'M9 9h11v12H9zM15 5V3H4v12h1',
    lock:'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4M12 15v2',
    phone:'M7 2h10a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1M11 18h2',
    qr:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h2v3h-2M20 14v3M14 21h3M21 19v2',
    refresh:'M4 10a8 8 0 0 1 14-3l2 3M20 5v5h-5M20 14a8 8 0 0 1-14 3l-2-3M4 19v-5h5',
    history:'M3 5v5h5M4 10a8 8 0 1 1 1 7M12 7v5l3 2'
  };
  function icon(name){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    const p=document.createElementNS(svg.namespaceURI,'path');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
    p.setAttribute('d',paths[name]);svg.append(p);return svg;
  }
  function el(tag,cls,...kids){
    const n=document.createElement(tag);if(cls)n.className=cls;
    n.append(...kids.flat(Infinity).filter(x=>x!=null&&x!==false));return n;
  }
  const txt=s=>el('p','ck-note',s),title=s=>el('h3','ck-title',s),row=(...items)=>el('div','ck-row',items);
  const flag=(content,mood='soft')=>el('p','ck-flag ck-'+mood,icon(mood==='good'?'check':'lock'),el('span','',content));
  const when=ms=>ms?new Date(ms).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}):'尚未同步';
  const button=(name,action,style='line',glyph)=>{
    const b=el('button','ck-btn ck-'+style,glyph&&icon(glyph),name);
    b.type='button';b.addEventListener('click',()=>{if(!busy || style==='close')action()});
    return b;
  };
  const big=(name,action,glyph)=>button(name,action,'primary',glyph);
  let dlg,panel,heading,notice,trigger,triggerLabel,api,dbReady;
  let mode='main',status='loading',issue='',busy=false,dirty=false,seen=0,changedAt=0,clock=0,invitation,ticket;
  let timer=0,offerCheck=0,codeInput='',latest=0,warning='',details=null,decisions={},exposed='',currentPage=0;
  let blocked=false,notified=false,previousFocus;
  const connected=()=>!!api?.info().connected;
  const activeOffer=()=>ticket && ticket.until>Date.now();
  function safeView(){
    if(paper)return !document.querySelector('dialog[open]:not(#qike-cloud)');
    return !document.querySelector('dialog[open]:not(#qike-cloud)') &&
      /^(?:#?\/?(?:home|courses|library|mistakes|labs)?|#\/exam\/?(?:history)?)$/.test(location.hash) &&
      !document.querySelector('#sn-page input:focus,#sn-page textarea:focus,[contenteditable=true]:focus');
  }
  function setStatus(s){
    status=s;if(!trigger)return;
    trigger.dataset.state=s;
    triggerLabel.textContent=labels[s];
    paper?.display(s,labels[s]);
    const label='云同步'+(labels[s]==='云同步'?'':'，'+labels[s]);
    trigger.title=label;trigger.setAttribute('aria-label',label);
  }
  function clearPair(){
    clearInterval(clock);clock=0;
    ticket=null;
  }
  function close(){
    if(!dlg?.open)return;
    dlg.close();
  }
  function go(newMode){
    if(mode==='key')exposed='';
    if(mode==='join'||mode==='restore')codeInput='';
    mode=newMode;issue='';warning='';render(true);
  }
  function changeBusy(value){
    busy=value;dlg.dataset.busy=String(value);
    panel.toggleAttribute('inert',busy);
    if(busy){notice.className='ck-message';notice.textContent='正在核对记录，请稍候…'}
  }
  function flash(s){
    notice.className='ck-message';notice.textContent=s;
  }
  function after(result){
    if(result?.status==='conflict'){
      details=result;decisions={};currentPage=0;setStatus('conflict');
      if(dlg.open)mode='conflict';
    }else if(result?.status==='defer'){
      details=null;setStatus('defer');if(dlg.open)mode='main';
    }else if(result?.status==='again'){
      dirty=true;setStatus('pending');
    }else if(result?.status==='synced'){
      details=null;decisions={};latest=Date.now();seen=latest;
      if(result.archived)notified=true;
      setStatus(notified?'saved':'synced');
    }
  }
  function handleError(e){
    issue=err[e?.code]?e.code:'FORMAT';
    if(api?.info().prepared)issue='INTERRUPTED';
    if(['TAB','PAPER_INVALID','PAPER_UNSAVED','UNSAVED','STORAGE','INTERRUPTED','FORMAT','MISSING','RETIRED','SIZE','QUOTA','HISTORY_LIMIT','VALUES_LIMIT'].includes(issue))blocked=true;
    setStatus(connected()?(issue==='NETWORK'?'offline':'error'):'off');
  }
  function lock(job){
    return navigator.locks?.request?navigator.locks.request('qike-study-sync-v1',job):job();
  }
  async function run(work,success,auto=false){
    if(busy||!api)return;
    clearTimeout(timer);
    issue='';warning='';dirty=false;changedAt=0;blocked=false;seen=Date.now();
    changeBusy(true);setStatus('busy');
    try{
      const data=await lock(work);
      if(success)await success(data);else after(data);
      if(status==='busy')setStatus(connected()?'synced':'off');
    }catch(e){handleError(e)}
    finally{
      changeBusy(false);
      if(dirty&&connected()&&!details&&!blocked)schedule();
      if(dlg.open&&(!auto||mode==='main'||mode==='conflict'))render(!auto);
    }
  }
  function now(auto=false){
    if(!api||!connected()||busy)return;
    if(auto&&(blocked||details||document.visibilityState==='hidden'||(dlg.open&&mode!=='main')))return;
    if(!navigator.onLine){issue='NETWORK';setStatus('offline');if(dlg.open)render();return}
    if(auto&&status==='defer'&&!safeView())return;
    return run(()=>api.sync(),null,auto);
  }
  function schedule(){
    if(!connected()||details||blocked)return;
    dirty=true;
    if(busy)return;
    if(!navigator.onLine){setStatus('offline');return}
    if(status==='defer'&&!safeView())return;
    if(!changedAt)changedAt=Date.now();
    setStatus('pending');clearTimeout(timer);
    timer=setTimeout(()=>now(true),Math.max(150,Math.min(2800,11000-(Date.now()-changedAt))));
  }
  function fileBackup(){
    close();
    if(paper){paper.backup();return}
    window.studyShelf.journal();
  }
  async function copyText(s){
    try{await navigator.clipboard.writeText(s);flash('已复制。请妥善保管，用完后清除剪贴板。')}
    catch{flash('浏览器不允许复制。请长按上方文字，手动复制。')}
  }
  function plainKey(value,name){
    const pre=el('code','ck-code',value);
    pre.dir='ltr';pre.setAttribute('translate','no');
    return [pre,button(name,()=>copyText(value),'line','copy')];
  }
  function beginPair(){
    return run(()=>api.offer(),receiveCode);
  }
  function receiveCode(data){
    clearPair();ticket={code:data.code,until:Date.now()+1000*data.ttl};
    mode=dlg.open?'pair':'main';offerCheck=0;
    setStatus('synced');
    if(!dlg.open){api.cancel(ticket.code).catch(()=>{});clearPair()}
  }
  function create(){
    run(()=>api.create(),async result=>{
      mode='main';after(result);
      if(result.status==='synced'&&dlg.open)receiveCode(await api.offer());
    });
  }
  async function loadQR(){
    if(typeof window.qrcode==='function')return;
    await new Promise((ok,no)=>{
      const asset=el('script');asset.src=(paper?'../qike/':'')+'vendor/qrcode.js';asset.onload=ok;asset.onerror=no;document.head.append(asset);
    });
  }
  async function showQR(slot,pair){
    try{
      await loadQR();if(ticket!==pair||!slot.isConnected)return;
      const qr=window.qrcode(0,'M');
      qr.addData(site+'#pair='+pair.code,'Byte');qr.make();
      const quiet=4,size=qr.getModuleCount(),side=(size+quiet*2)*8;
      const canvas=el('canvas','ck-qr');
      canvas.width=canvas.height=side;
      canvas.setAttribute('aria-label','五分钟内有效的一次性配对二维码');canvas.setAttribute('role','img');
      const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,side,side);
      ctx.fillStyle='#071635';
      for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(qr.isDark(y,x))ctx.fillRect((x+quiet)*8,(y+quiet)*8,8,8);
      slot.replaceChildren(canvas);
    }catch{slot.replaceChildren(txt('二维码暂时未加载，请展开下方的手动配对码。'))}
  }
  function pairPage(){
    if(!activeOffer())return [title('二维码已失效'),big('重新生成',beginPair,'qr')];
    const slot=el('div','ck-slot',txt('正在生成二维码…'));
    const remaining=el('strong','ck-timer');
    const current=ticket;
    showQR(slot,current);
    const tick=async()=>{
      if(ticket!==current||mode!=='pair'||!dlg.open)return;
      const left=Math.max(0,Math.ceil((current.until-Date.now())/1000));
      remaining.textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
      if(!left){clearPair();render();return}
      if(Date.now()>offerCheck&&document.visibilityState==='visible'&&navigator.onLine){
        offerCheck=Date.now()+12000;
        try{
          if(!await api.offered(current.code)&&ticket===current&&mode==='pair'){
            clearPair();mode='main';warning='配对码已经使用或撤销。请在另一台设备确认同步结果。';render(true);
          }
        }catch{/* The code still expires on the server. */}
      }
    };
    clearInterval(clock);offerCheck=Date.now()+12000;tick();clock=setInterval(tick,1000);
    const fallback=el('details','ck-details',el('summary','','相机无法扫码？使用配对码'),
      txt('在另一台设备选择「连接已有设备」，输入下面的 22 个字符。'),plainKey(current.code,'复制配对码'));
    return [txt('用手机相机扫码，在常用浏览器中打开，点「确认配对并合并」。'),slot,
      el('div','ck-pairtime','剩余 ',remaining,' · 仅限一次'),fallback,
      txt('只给自己的设备扫码。拿到配对码的人可以读取和修改学习记录。'),
      row(button('撤销配对码',()=>run(()=>api.cancel(current.code),()=>{clearPair();mode='main';warning='这次配对码已失效。'})),
          big('完成',()=>{mode='main';render(true);now()}))];
  }
  function inputPage(recover){
    const label=recover?'恢复密钥':'配对码', field=el('input','ck-input');
    field.type=recover?'password':'text';field.placeholder=recover?'输入 43 位恢复密钥':'输入另一台设备上的 22 位配对码';
    field.autocomplete='off';field.autocapitalize='none';field.spellcheck=false;field.maxLength=90;
    field.setAttribute('autocorrect','off');field.setAttribute('aria-label',label);
    field.setAttribute('data-private','');field.value=codeInput;
    field.oninput=()=>{codeInput=field.value};
    const scanned=mode==='scanned'&&invitation&&invitation!=='invalid';
    const submit=()=>{
      const v=scanned?invitation:field.value.replace(/\s+/g,'');
      if(!v||!(recover?/^[\w-]{43}$/:/^[\w-]{22}$/).test(v)){
        flash(err[recover?'KEY':'PAIR']);if(!scanned)field.focus();return;
      }
      run(()=>api.join(v,recover?'vault':'pair'),res=>{
        invitation=undefined;codeInput='';mode='main';after(res);
        if(res.status==='synced')warning='已连接，两台设备的学习记录已合并。';
      });
    };
    return [scanned?flag('已识别一次性配对码。请确认这是你自己设备上的二维码。','good'):
      [txt(recover?'使用原设备保存的恢复密钥连接旧空间。请勿在公共电脑上使用。':'在已开启云同步的设备上选择「配对新设备」。可以用相机扫码，或在这里输入配对码。'),field],
      txt('确认后，本机已有的课堂进度、原稿、笔记、考试记录和操作题记录会与云端合并。操作题的临时草稿不会上传。冲突由你选择。'),
      flag('记录在浏览器加密后发送到 Netlify。此浏览器会保存配对信息并自动同步。'),
      big(recover?'恢复并合并':'确认配对并合并',submit,recover?'key':'phone'),
      !recover&&button('改用恢复密钥',()=>go('restore'),'text')];
  }
  function uploadPage(){
    return [title('先从常用设备开始'),txt('开启后，浏览器会自动同步这些内容。'),
      el('ul','ck-list',el('li','','复习计划、课堂进度、互动实验、草稿和练习代码'),el('li','','未交卷、成绩、错题、收藏和笔记'),el('li','','操作题练习位置、已核对进度、漏项和重练清单')),
      flag('在浏览器加密后，密文保存在 Netlify。配对信息保存在本机。不会上传操作题的临时草稿或 Office 原文件。'),
      txt('请在自己的设备上开启。保留恢复密钥或另一台已配对设备，避免清除浏览器数据后失去访问能力。'),
      big('创建并显示二维码',create,'qr'),button('我已有学习空间',()=>go('join'),'text')];
  }
  function disconnectPage(remove){
    return [title(remove?'让全部设备停止同步？':'只断开这台设备？'),
      txt(remove?'会移除云端当前加密记录，并使原来的恢复密钥和所有配对设备失效。其他设备上的本机记录不变。':
        '这台设备会保留学习记录并停止同步。其他设备和云端记录不变。再次连接需要配对或恢复密钥。'),
      flag('这台设备保存的配对信息和合并副本会清除。请先导出重要内容。','warn'),
      button('先导出学习记录',fileBackup),
      button(remove?'确认停用云端空间':'确认断开本机',()=>run(async()=>{
        if(activeOffer())await api.cancel(ticket.code);
        if(remove)await api.retire();else await api.forget();
      },()=>{
        clearPair();mode='main';exposed='';latest=0;details=null;invitation=undefined;notified=false;
        warning=remove?'云端空间已停用，本机学习记录仍然保留。':'已断开这台设备，本机学习记录仍然保留。';
        setStatus('off');
      }),'danger')];
  }
  async function download(index,side){
    try{
      const data=await api.backup(index,side), time=api.info().copies[index].at;
      const doc={format:'qike128-local-1',saved:new Date(time).toISOString(),...data};
      const blob=new Blob([JSON.stringify(doc)],{type:'application/json'});
      const url=URL.createObjectURL(blob),link=el('a');
      link.href=url;link.download='七科自习室_'+(side==='local'?'本机':'云端')+'合并前_'+time+'.json';
      link.click();setTimeout(()=>URL.revokeObjectURL(url),15000);flash('已请求导出。请妥善保管这份未加密的 JSON 备份。');
    }catch{flash('此副本未能打开。当前学习记录没有改动。')}
  }
  function copies(){
    const items=api.info().copies;
    return [txt('保留最近一次普通合并和最多三次冲突处理前的内容。文件包含原稿，请妥善保管。'),
      ...items.map((item,i)=>el('section','ck-copy',el('h3','',when(item.at),item.protectedCopy?' · 冲突副本':' · 同步前'),
        row(button('导出本机原稿',()=>download(i,'local')),button('导出云端原稿',()=>download(i,'remote'))))),
      txt('可在「我的学习记录」导入并查看差异。文件导入只补充缺失记录，已有内容优先。'),
      button('打开备份与导入',fileBackup,'line','history'),
      api.info().prepared&&button('已核对副本，继续合并',()=>run(()=>api.resume(),r=>{mode='main';after(r)}),'primary')];
  }
  function conflictName(c){
    const kind={notes:'错题笔记',stars:'收藏状态',plan:'复习计划',history:'已交试卷',current:'未交试卷',exam:'备考记录'};
    if(c.kind==='paper')return '操作题 · '+checks.label(c.field);
    if(c.kind==='values'){
      const [type,id,sub]=c.field.split('/');
      const unit=window.ExamCore.units.get(Number(type==='progress'?sub:id));
      if(type==='drafts'&&sub?.startsWith('ws-')){
        const label=sub==='ws-guide'?'学习路线 · 已读材料':sub==='ws-write'?'独立作答':sub==='ws-duo'?'本课对照':window.QikeCBRecords?.byKey.get(c.field)?.name||window.QikePoints?.[sub.slice(3)]?.title;
        return (label||'实验练习')+' · '+(unit?.title||'课堂');
      }
      return ({progress:'课堂进度',drafts:'课堂原稿',practice:'随堂练习',lab:'上机代码',experiment:'互动实验',repairs:'错因回补'})[type]+
        ' · '+(unit?.title||c.field.slice(0,55));
    }
    const group=window.ExamCore.groups[c.field];
    return (kind[c.kind]||'学习记录')+(group?' · '+window.ExamCore.bank[group[0]].topic:'');
  }
  function preview(c,side){
    const v=c[side];
    if(c.missing===side)return '已移除';
    if(c.kind==='paper')return v.date+' · '+(v.missed.length?'漏写第 '+v.missed.map(i=>i+1).join('、')+' 项':v.next?'主动重练':'已核对通过')+
      (v.next?' · '+v.next+' 重练':'');
    if(v==null)return '没有未交卷';
    if(typeof v==='boolean')return v?'已收藏':'未收藏';
    if(typeof v==='string')return (c.kind==='values'&&window.QikeWorkshopReview?.describe(c.field,v)?.summary)||v||'空白';
    if(c.kind==='plan')return '每天 '+v.minutes+' 分钟 · '+(v.target||'未设考试日期');
    if(c.kind==='notes')return [v.cause,v.text].filter(Boolean).join(' · ')||'未填写';
    if(c.kind==='current'||c.kind==='history'){
      const other=c[side==='remote'?'local':'remote'];
      const different=(v.ids||[]).flatMap((id,i)=>!window.QikeRecords.same(v.a[id],other?.a?.[id])?[i+1]:[]);
      return [v.title,when(v.end||v.start),'已作答 '+Object.keys(v.a||{}).length+' / '+v.ids.length+' 题',
        different.length?'答案有差异的题号 '+different.slice(0,15).join('、')+(different.length>15?'…':''):'标记、时间或评分有变化'].join('\n');
    }
    if(c.kind==='values'&&c.field.startsWith('experiment/')){
      const id=Number(c.field.split('/')[1]);
      return [window.QikeLabs?.caption(v)||'互动实验',window.QikeExperimentModels.format(id,v.params),
        '换题答对 '+v.hits+' / '+v.attempts+' 次',when(v.at)].join(' · ');
    }
    if(v.code)return v.code;
    if(v.draft)return Array.isArray(v.draft)?v.draft.join('、'):v.draft;
    if(v.error)return v.error+' · '+({todo:'待补',ok:'已补',retry:'再练'}[v.state]||'');
    if(v.step||v.done||v.mix){
      const step={scene:'看情境',link:'搭联系',first:'写一步',fade:'撤提示',independent:'独立做',mix:'换材料'};
      return [step[v.step],v.done?'独立完成 '+when(v.done):'',v.mix?'换材料完成 '+when(v.mix):'',v.fix].filter(Boolean).join(' · ');
    }
    return JSON.stringify(v);
  }
  function resolvePage(){
    if(!details)return mainPage();
    const items=details.conflicts,step=5,from=currentPage*step;
    const commit=big('确认合并',()=>{
      if(!safeView()){homeAndSync();return}
      run(()=>api.sync(decisions),r=>{mode='main';after(r);if(r.status==='synced')warning='已按你的选择合并，原稿已在本机保留副本。'});
    },'check');
    const count=el('span','ck-count');
    const update=()=>{
      const done=items.filter(c=>decisions[c.key]).length;
      commit.disabled=done!==items.length;
      count.textContent='已选 '+done+' / '+items.length;
    };
    if(!safeView())return [txt('两台设备修改了同一条记录，已暂停自动合并。回首页核对原稿，不会提前交卷，限时仍会继续。'),big('回首页核对',homeAndSync)];
    const groups=items.slice(from,from+step).map((c,i)=>{
      const section=el('fieldset','ck-choice',el('legend','',(from+i+1)+'. '+conflictName(c)));
      for(const side of ['local','remote']){
        const radio=el('input');radio.type='radio';radio.name='ck-pick-'+i;radio.value=side;radio.checked=decisions[c.key]===side;
        const label=side==='local'?'保留本机':'保留云端';
        radio.setAttribute('aria-label',label);
        radio.onchange=()=>{decisions[c.key]=side;update()};
        const value=preview(c,side);
        const text=el('span','ck-excerpt',value.slice(0,640));
        section.append(el('label','',radio,el('span','',el('strong','',label),text)));
        if(value.length>640)section.append(el('details','ck-details',el('summary','',label.slice(2)+'完整内容'),el('pre','ck-excerpt',value)));
      }
      return section;
    });
    update();
    const move=delta=>{currentPage+=delta;render(true)};
    return [txt('同一项在两台设备上都改过。请选择要保留的版本，两份原稿会在本机留存。'),
      details.stale&&flag('刚刚又有更新，请重新核对。','warn'),groups,
      items.length>step&&row(currentPage>0&&button('上一页',()=>move(-1)),from+step<items.length&&button('下一页',()=>move(1))),
      el('div','ck-commit',count,commit)];
  }
  function homeAndSync(){
    if(paper){close();return}
    location.hash='#/home';
    setTimeout(()=>{if(details){mode='conflict';render(true)}else now()},100);
  }
  const linkItem=(label,glyph,action)=>button([el('span','',label),icon('arrow')],action,'item',glyph);
  function paperSummary(){
    if(!checks)return null;
    let s;
    try{s=checks.summary(localStorage)}catch{return null}
    if(!s.checked&&!s.resume&&!s.invalid.length&&!paper)return null;
    const counts=el('div','ck-paper-counts');
    const panel=el('section','ck-paper',el('strong','','操作题 · 已核对 '+s.checked+' / '+checks.keys().length),counts);
    const list=(id,kind,text)=>{
      if(!id){counts.append(el('span','',text));return}
      const a=el('a','',text);
      a.href=(paper?'':'../originals/index.html')+'#train/'+id+'/write/'+kind;
      if(paper)a.addEventListener('click',event=>{
        if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
        event.preventDefault();close();
        window.PaperDesk.showQueue(kind==='wrong'?'wrong':'all');
      });
      counts.append(a);
    };
    list(s.firstWrong,'wrong','错题 '+s.wrong+' 道');
    list(s.firstPending,'queue','重练清单 '+s.pending+' 道');
    const add=(hash,label)=>{
      const a=el('a','',label);
      a.href=(paper?'':'../originals/index.html')+hash;
      a.addEventListener('click',()=>{
        close();
        if(paper&&location.hash===hash)window.PaperDesk?.enter(...hash.split('/').slice(1,4));
      });
      panel.append(a);
    };
    if(s.invalid.length){
      const k=s.invalid[0];
      if(k===checks.cursor)panel.append(txt('上次位置异常，请在操作题中切换一步，重新记下位置。'));
      else add('#train/'+k.slice(checks.prefix.length)+'/write','重新核对异常记录 · '+checks.label(k));
    }
    if(s.resume){
      const v=s.resume;
      add(checks.route(v),'接着练 · '+checks.label(checks.prefix+v.id)+(v.mode==='write'?' · 自己写':' · 第 '+(v.step+1)+' 步'));
    }else if(!s.invalid.length){
      add('#train/excel/25/learn','打开操作题练习');
    }
    return panel;
  }
  function mainPage(){
    if(!api)return [txt(err[issue]||'正在检查本机存储…'),
      issue==='LOCAL'&&el('a','ck-online','打开在线学习站'),button('文件备份与导入',fileBackup,'line','history')];
    if(!connected()){
      const hero=el('div','ck-hero',el('div','ck-headline','随时换设备，接着学'),
        txt('电脑起笔，手机接着写。'),el('div','ck-devices',el('span','ck-screen',icon('check')),el('i',''),el('span','ck-phone',icon('check'))));
      hero.querySelector('.ck-devices').setAttribute('aria-hidden','true');
      return [hero,paperSummary(),txt('当前仅保存在本机。在常用设备上开启一次，另一台用相机扫码连接。'),
        big('开启云同步',()=>go('create'),'cloud'),button('连接已有设备',()=>go('join'),'line','phone'),
        row(button('用恢复密钥连接',()=>go('restore'),'text'),button('文件备份与导入',fileBackup,'text'))];
    }
    const data=api.info();
    const label=status==='synced'?'学习记录已同步':status==='defer'?'另一台设备有更新':status==='conflict'?'需要核对两份记录':
      status==='saved'?'已交卷，另有草稿副本':status==='pending'?'本机已保存，等待同步':status==='offline'?'离线学习中':status==='error'?'同步已暂停':'正在核对学习记录';
    const meta=el('div','ck-summary',el('div','ck-badge',icon(status==='synced'?'check':'cloud')),el('div','',title(label),
      txt('上次同步 · '+when(latest||data.when)+(data.rev?'  ·  第 '+data.rev+' 版':''))));
    const content=[meta,paperSummary()];
    if(details)content.push(big('核对不同的记录',()=>go('conflict')));
    else if(status==='defer')content.push(txt('当前页面原稿已保留。回首页后再合并，限时考试仍会计时。'),big('回首页并同步',homeAndSync));
    else if(!data.prepared)content.push(row(big('立即同步',()=>now(),'refresh'),
      data.rev&&button(activeOffer()?'查看配对码':'配对新设备',()=>activeOffer()?go('pair'):beginPair(),'line','qr')));
    if(notified)content.push(flag('另一个设备已交卷，你在本机多写的内容保存在合并副本里。','warn'));
    if(!data.prepared&&!details)content.push(txt('换设备前先确认「已同步」。限时练习沿用原截止时间，请避免两端同时答同一份卷。'));
    content.push(el('div','ck-items',
      data.rev&&linkItem('查看恢复密钥','key',async()=>{
        try{exposed=await api.recovery();if(dlg.open)go('key');else exposed=''}catch{flash(err.STORAGE)}
      }),
      data.copies.length>0&&linkItem('合并前的副本','history',()=>{notified=false;go('copies')}),
      linkItem('文件备份与导入','copy',fileBackup)));
    content.push(row(button('断开本机',()=>go('disconnect'),'text'),data.rev&&button('停用云端空间',()=>go('retire'),'text')));
    return content;
  }
  const names={main:'云同步',create:'开启云同步',scanned:'连接这台设备',join:'连接已有设备',restore:'用密钥恢复',
    key:'恢复密钥',pair:'用手机扫码',copies:'合并前的副本',disconnect:'断开本机',retire:'停用云端空间',conflict:'核对不同的记录'};
  function render(focus=false){
    if(!dlg?.open)return;
    const screens={main:mainPage,create:uploadPage,pair:pairPage,copies,conflict:resolvePage,
      scanned:()=>inputPage(false),join:()=>inputPage(false),restore:()=>inputPage(true),
      key:()=>[flag('任何获得密钥的人都可以读取和修改记录，请勿发给他人。','warn'),
        txt('请保存到自己的密码管理器。所有已配对设备和密钥都丢失后，无法从云端恢复。'),
        plainKey(exposed,'复制恢复密钥'),big('我已妥善保存',()=>go('main'),'check')],
      disconnect:()=>disconnectPage(false),retire:()=>disconnectPage(true)};
    if(connected()&&['join','scanned','create','restore'].includes(mode))mode='main';
    heading.textContent=names[mode];
    dlg.dataset.view=mode;
    dlg.querySelector('.ck-back').hidden=mode==='main';
    notice.className='ck-message'+(issue?' ck-error':'');
    notice.textContent=api&&issue?err[issue]||err.FORMAT:warning;
    panel.replaceChildren(...screens[mode]().flat(5).filter(Boolean));
    const online=panel.querySelector('.ck-online');if(online)online.href=site;
    if(focus){dlg.scrollTop=0;heading.focus({preventScroll:true})}
  }
  let following;
  function followPairing(){
    if(following)return following;
    if(!api?.followPairing||connected()||busy||blocked||invitation||dlg.open)return;
    following=lock(()=>api.followPairing()).then(linked=>{
      if(linked){issue='';setStatus('pending');now(true)}
    }).catch(()=>handleError({code:'STORAGE'})).finally(()=>{following=null});
    return following;
  }
  async function open(){
    await dbReady;
    await followPairing();
    if(!dlg?.isConnected)return;
    const token=window.takeStudyPair?.();
    if(token)invitation=token;
    warning='';codeInput='';exposed='';
    mode=details?'conflict':'main';
    if(invitation&&api){
      if(connected()){warning='这台设备已有同步空间。如需切换，请先备份并断开。';invitation=undefined}
      else if(invitation==='invalid'){mode='join';issue='PAIR';invitation=undefined}
      else mode='scanned';
    }
    if(!dlg.open){previousFocus=document.activeElement;dlg.showModal()}
    render(true);
  }
  async function setup(){
    try{
      if(location.protocol==='file:'){issue='LOCAL';return}
      if(!window.QIKE_SYNC_URL||location.origin!==new URL(site).origin){issue='CONFIG';return}
      if(!window.isSecureContext||!window.crypto?.subtle||!window.indexedDB||!window.QikeSeal||
        !window.QikeRecords||!window.QikeMerge||!window.QikeSync){issue='UNSUPPORTED';return}
      if(!checks){issue='ASSET';return}
      const records=window.QikeRecords.connect(localStorage,window.ExamCore,window.studyShelf);
      const store=paper?.store||await window.QikeSync.storage(),send=window.QikeSync.transport(window.QIKE_SYNC_URL);
      api=await window.QikeSync.start({records,store,send,canApply:safeView,onApply:()=>dispatchEvent(new Event('qike:applied'))});
      if(api.info().prepared){issue='INTERRUPTED';blocked=true}
    }catch{issue='STORAGE'}
    finally{setStatus(!connected()?'off':blocked?'error':'pending')}
  }
  function init(){
    const anchor=paper?.trigger||document.querySelector('#top .sn-avatar');
    if(!anchor||!window.ExamCore||!window.studyShelf)return;
    triggerLabel=paper?anchor.querySelector('span'):el('span','','云同步');
    trigger=paper?anchor:el('button','ck-trigger',icon('cloud'),triggerLabel,el('i',''));
    trigger.type='button';trigger.id='qike-cloud-button';
    trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-controls','qike-cloud');
    if(!paper){trigger.addEventListener('click',open);anchor.before(trigger)}
    heading=el('h2','','云同步');heading.id='ck-heading';heading.tabIndex=-1;
    const back=button('',()=>go('main'),'back','back'),dismiss=button('',close,'close','close');
    back.setAttribute('aria-label','云同步首页');dismiss.setAttribute('aria-label','关闭云同步');
    notice=el('p','ck-message');notice.setAttribute('role','status');
    panel=el('div','ck-panel');
    dlg=el('dialog','ck-dialog',el('div','ck-bar',back,heading,dismiss),notice,panel);
    dlg.id='qike-cloud';dlg.dataset.busy='false';dlg.setAttribute('aria-labelledby',heading.id);
    dlg.addEventListener('close',()=>{
      exposed='';codeInput='';invitation=undefined;clearInterval(clock);panel.replaceChildren();
      if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
      if(dirty)schedule();
    });
    dlg.addEventListener('keydown',e=>e.stopPropagation());
    document.body.append(dlg);
    invitation=window.takeStudyPair?.();
    dbReady=setup();
    dbReady.then(()=>{
      if(!paper&&new URLSearchParams(location.search).get('panel')==='backup'&&!invitation){
        history.replaceState(null,'',location.pathname+location.hash);fileBackup();return;
      }
      if(invitation)open();
      else if(connected()&&!blocked)now(true);
    });
    const check=()=>{
      if(document.visibilityState==='hidden')return;
      if(!connected()){followPairing();return}
      if(dirty||status==='offline'||Date.now()-seen>15000)now(true);
    };
    addEventListener('qike:link',open);
    if(paper)document.addEventListener('close',ev=>{
      if(ev.target!==dlg&&status==='defer'&&!dlg.open&&safeView())now(true);
    },true);
    addEventListener('qike:change',()=>{
      if(issue==='PAPER_INVALID'||issue==='PAPER_UNSAVED'){blocked=false;issue=''}
      schedule();
    });
    addEventListener('storage',e=>{
      if(checks?.field(e.key))schedule();
    });
    addEventListener('online',check);
    addEventListener('offline',()=>{if(connected()){issue='NETWORK';setStatus('offline');if(dlg.open&&mode==='main')render()}});
    addEventListener('focus',check);addEventListener('pageshow',check);
    addEventListener('qike:view',()=>{
      if(status==='defer'&&safeView()&&!dlg.open)setTimeout(()=>now(true),50);
    });
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden&&dlg.open&&mode==='key')go('main');
      if(!document.hidden)check();
    });
    setInterval(()=>{if(document.visibilityState==='visible'&&Date.now()-seen>75000)check()},90000);
  }
  window.QikeCloud=Object.freeze({open,connected});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
