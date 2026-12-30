/* Only paired browsers (or a tap on the cloud button) need the classroom
   validators. A blank exercise keeps working if the network or storage fails. */
(()=>{
  'use strict';
  const site='https://bernardshilohjazlene4049-crypto.github.io/zsb-study-home/';
  const official=location.origin===new URL(site).origin&&location.pathname.startsWith('/zsb-study-home/');
  const trigger=document.createElement('button');
  trigger.type='button';trigger.id='qike-cloud-button';
  trigger.setAttribute('aria-haspopup','dialog');
  trigger.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 17a4.5 4.5 0 0 1-.7-8.94A7 7 0 0 1 18.8 9a4 4 0 0 1-.5 8H17 M12 21V10m-4 4 4-4 4 4"/></svg><span>云同步</span><i></i>';
  let store,boot,probe,started=false,launching=false;
  const name=trigger.querySelector('span');
  const script=file=>new Promise((resolve,reject)=>{
    const s=document.createElement('script');
    s.async=false;s.src='../qike/'+file+'.js';
    s.onload=resolve;s.onerror=()=>reject(Error('ASSET'));document.head.append(s);
  });
  function display(state,text){
    trigger.dataset.state=state;
    name.textContent=text;
    trigger.title='云同步'+(text==='云同步'?'':'，'+text);
    trigger.setAttribute('aria-label',trigger.title);
    const line=document.querySelector('#pt-cloud-status');
    if(line)line.textContent=text;
  }
  function status(){
    if(!window.QikeCloud?.connected())return '尚未配对时只保存在本机。';
    return '已配对，进度、错题和重练安排会同步。';
  }
  function backup(){
    window.open('../qike/index.html?panel=backup#/home','_blank','noopener,noreferrer');
  }
  function explain(text){
    const d=document.createElement('dialog');
    d.className='pt-cloud-help';d.setAttribute('aria-label','云同步');
    const close=document.createElement('button');close.textContent='知道了';
    close.onclick=()=>d.close();
    const p=document.createElement('p');p.textContent=text;
    const a=document.createElement('a');a.href=site+'study/qike/index.html#/home';a.target='_blank';a.rel='noopener noreferrer';
    a.textContent='打开在线自习室';
    d.append(p,a,close);document.body.append(d);d.onclose=()=>d.remove();d.showModal();
  }
  async function storage(){
    if(store)return store;
    if(!probe)probe=(async()=>{
      if(!window.QikeSync)await script('sync');
      store=await window.QikeSync.storage();
      return store;
    })().finally(()=>{probe=null});
    return probe;
  }
  async function prepare(){
    if(window.QikeCloud)return;
    if(!boot)boot=(async()=>{
      display('busy','连接中');
      await storage();
      // Replay the same validation rules as the classroom. No second vault,
      // duplicate quiz bank, application router, code runner or lesson renderer.
      const files=['course','library','workshop-core','workshop-math','workshop-english',
        'workshop-office','workshop-c','workshop-sql','workshop-network','workshop-web',
        'workshop-points','workshop-compare','experiment-models','materials','exam-bank',
        'review-steps','mock-bank','mock-phase','solo-bank','recall-steps','written-bank',
        'seven-bank','exam-core','computer-data','computer-records','computer-paths',
        'computer-guide','workshop-review','sync-config','sync-merge','sync-seal','sync-records'];
      await Promise.all(files.map(script));
      if(!window.ExamCore||!window.studyShelf||!window.QikeWorkshopReview||!window.QikePaperMerge||
         !window.QikeCBGuide||!window.QikeExperimentModels||!window.QikeRecords)throw Error('ASSET');
      await script('sync-ui');
      if(!window.QikeCloud)throw Error('ASSET');
    })();
    return boot;
  }
  async function check(){
    if(!official||window.QikeCloud||boot||!trigger.isConnected)return;
    try{
      // New browsers have no session. Don't load course data or call Netlify.
      if(indexedDB.databases&&!(await indexedDB.databases()).some(db=>db.name==='qike-study-sync-v1'))return;
      const db=await storage();
      if(await db.load()){
        if(navigator.onLine)await prepare();
        else display('offline','离线');
      }
    }catch{display('error','需处理')}
  }
  trigger.addEventListener('click',async()=>{
    if(launching)return;
    if(!official)return explain('离线文件可在本机练习。请在在线版打开云同步，使用同一个浏览器配对。');
    if(!navigator.onLine&&!window.QikeCloud)return explain('当前离线。请先保留本机记录，联网后会尝试同步。');
    launching=true;
    try{
      await prepare();
      if(trigger.isConnected)await window.QikeCloud.open();
    }catch{
      display('error','需处理');
      explain('没有载入同步功能。请确认网络和浏览器存储权限，保留草稿后刷新本页。');
    }finally{launching=false}
  });
  function mount(){
    document.querySelector('#training .pt-topright')?.prepend(trigger);
    if(!started){
      started=true;
      addEventListener('online',check);addEventListener('pageshow',check);
      document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
      check();
    }
  }
  display('off','云同步');
  window.QikePaperPage=Object.freeze({trigger,mount,display,status,backup,get store(){return store}});
})();
