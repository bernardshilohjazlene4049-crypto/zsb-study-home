import {tasks,taskLink,pendingTasks,practiceKey,readTasks} from "./practical-data.js";
import {sqlSpec} from "./practical-sql.js";
import {officeSpec,officePreview,gradeOffice} from "./practical-office.js";
import {pairs,updatePair} from "./exam-bank.js";

const esc=value=>String(value??"NULL").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const due=r=>[0,1].includes(r?.retry);
const choose=r=>due(r)?r.retry:r?.solved?.length===1?1-r.solved[0]:0;
const pairOf=t=>pairs.find(p=>p.id===t.topic);
const areaName=t=>t.area==="office"?"办公技能":"数据库";
const memory={};
let volatile=false;
function warn(){
  volatile=true;
  const msg=document.getElementById("practice-warning");
  msg.textContent="实操记录暂时无法保存，已保留原数据。本次实操只在当前页面有效。";
  msg.hidden=false;
}
function records(){
  if(volatile)return memory;
  try {
    const data=readTasks(localStorage,warn);
    Object.assign(memory,data);
    return volatile?memory:data;
  }catch{warn();return memory;}
}
function save(task,row){
  const all=records();
  memory[task.id]=row;
  if(volatile)return;
  try{localStorage.setItem(practiceKey,JSON.stringify({...all,[task.id]:row}));}
  catch{warn();}
}
export function practicalPanel(area){
  const progress=records();
  const list=area?tasks.filter(t=>t.area===area):pendingTasks(progress);
  if(!list.length)return "";
  const missed=list.filter(t=>due(progress[t.id]));
  const tried=list.reduce((n,t)=>n+(progress[t.id]?.tried.length||0),0);
  const correct=list.reduce((n,t)=>n+(progress[t.id]?.solved.length||0),0);
  const links=list.map(t=>{
    const r=progress[t.id],v=choose(r);
    return `<a href="${taskLink(t)}"><span>${due(r)?"重练 · ":""}${v?t.other:t.title}</span><small>${r?.solved.length||0}/2　›</small></a>`;
  }).join("");
  if(!area)return `<div class="pk-panel"><h3>实操待重练 · ${list.length}</h3><div class="pk-list">${links}</div></div>`;
  const next=missed[0]||list.find(t=>(progress[t.id]?.solved.length||0)<2)||list[0];
  return `<section class="pk-panel" aria-label="原创实操任务"><div class="lab-between"><h3>${area==="office"?"办公技能":"数据库"}实操</h3>
    <a href="${taskLink(next)}">${missed.length?"重练":tried?"继续":"开始"}实操　›</a></div>
    <p>${list.length} 组原创任务 · 已练 ${tried} / ${list.length*2} · 通过 ${correct} · 待重练 ${missed.length}</p>
    <div class="pk-list">${links}</div></section>`;
}
export function practiceNote(task) {
  if(!task)return "";
  const spec=task.area==="database"?sqlSpec:officeSpec;
  return `<details class="pk-note" open><summary>实操里，条件怎么变？</summary>
    ${[task.title,task.other].map((title,v)=>`<p><b>${title}</b>${esc(spec(task.id,v).why)}</p>`).join("")}
    <a href="${taskLink(task)}">回到实操　›</a></details>`;
}
export function practicalFor(id) {
  return tasks.filter(t=>t.topic===id).map(t=>`<a class="dash-link" href="${taskLink(t)}">动手实操 · ${t.title}　›</a>`).join("");
}
function table({columns,rows,highlight}){
  return `<div class="pk-scroll"><table><thead><tr>${columns.map(c=>`<th scope="col">${esc(c.name||c)}</th>`).join("")}</tr></thead>
   <tbody>${rows.map((row,i)=>`<tr>${row.map((value,j)=>`<td class="${highlight?.[0]===i&&highlight[1]===j?"pk-cell":""}">${esc(value)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
function officeView(id,v,state) {
  const data=officePreview(id,v,state);
  if(data.rows){
    const steps=data.copies?.map(({formula,value},i)=>{
      const address=v?"ABC"[i]+"3":"B"+(2+i);
      return `<div><strong>${address}</strong><code>${esc(formula)}</code><span>${value??"核对引用"}</span></div>`;
    }).join("");
    return table(data)+(steps?`<div class="pk-copies">填充后每格的公式${steps}</div>`:"");
  }
  if(data.pages)return `<div class="pk-pages">${data.pages.map((p,i)=>`<div><div class="pk-paper ${p.landscape?"wide":""}">${p.label}</div><small>第 ${i+1} 页<br>${p.landscape?"横向":"纵向"}</small></div>`).join("")}</div>`;
  if(data.headings)return `<div class="pk-document"><strong>目录</strong>
    ${data.toc.length?data.toc.map(t=>`<div class="pk-indent-${t.level}">${t.label}</div>`).join(""):"<div>尚未生成</div>"}
    <hr>${data.headings.map(t=>`<div class="pk-${t.style}">${t.label}</div>`).join("")}</div>`;
  if(data.slides)return `<div class="pk-deck">${data.slides.map((p,i)=>`<div class="pk-slide">${p.logo?`<i class="position-${p.logo}" aria-label="校徽">辽</i>`:""}<b>${p.title}</b><small>${i+1}</small></div>`).join("")}</div>`;
  const stage=state.stage||0;
  return `<div class="pk-screen ${state.values[1]===2&&stage?"pk-fade":""}"><small>第 ${data.effect==="页面切换"&&stage?2:1} 页</small>
    ${data.effect==="页面切换"?`<b>${stage?"阅读计划":"读书分享会"}</b>`:
    data.items.map((t,i)=>`<b>${i<stage||data.name==="无"?t:"···"}</b>`).join("")}</div>
    <div class="lab-between"><small>${data.name} · ${data.auto?"自动 "+(v?data.seconds:1)+" 秒":"单击"}</small>
    <button type="button" data-play>${stage?"继续放映":"预览放映"}</button></div>`;
}
function runSql(id,v,sql) {
  return new Promise(resolve=>{
    const worker=new Worker(new URL("./practical-worker.js",import.meta.url),{type:"module"});
    const finish=r=>{clearTimeout(timer);worker.terminate();resolve(r);};
    const timer=setTimeout(()=>finish({unavailable:true,message:"本次运行超时。请精简语句后再试，没有计入答题。"}),3500);
    worker.onmessage=e=>finish(e.data);
    worker.onerror=()=>finish({unavailable:true,message:"SQL 组件未加载，请联网刷新后重试。"});
    worker.postMessage({id,v,sql});
  });
}

export function renderPractical(root,t,nav,forced){
  const row=records()[t.id],v=due(row)?row.retry:(forced??choose(row));
  const list=tasks.filter(x=>x.area===t.area);
  const idx=list.indexOf(t);
  const sql=t.area==="database",spec=sql?sqlSpec(t.id,v):officeSpec(t.id,v);
  const draftKey="zsb.work."+t.id+"."+v;
  const initial=()=>({text:spec.start||"",values:spec.init?.slice()||spec.fields?.map(()=>0)||[],toc:[],filled:false,stage:0});
  let state=initial();
  try{
    const saved=JSON.parse(sessionStorage.getItem(draftKey));
    if(saved && typeof saved.text==="string"&&saved.text.length<=1000&&Array.isArray(saved.values)&&
      saved.values.length===state.values.length&&saved.values.every((n,i)=>Number.isInteger(n)&&n>=0&&n<spec.fields[i].length-1)&&
      Array.isArray(saved.toc)&&saved.toc.every(n=>[0,1,2].includes(n)))state={text:saved.text,values:saved.values,toc:saved.toc,filled:saved.filled===true,stage:0};
  }catch{}
  const store=()=>{try{sessionStorage.setItem(draftKey,JSON.stringify(state));}catch{}};
  const tokenKeys=spec.keys?.map((s,i)=>`<button type="button" data-key="${i}">${esc(s.trim())}</button>`).join("")||"";
  const editor=sql?`<label for="pk-input">${t.id==="join"&&!v?"点 COUNT(l.lid) 可替换 COUNT(*)":"写查询或语句"}</label><textarea id="pk-input" autocapitalize="off" spellcheck="false" autocomplete="off" maxlength="1000" rows="5"></textarea>`:
    spec.cell?`<label class="pk-fx"><b>${spec.cell}　ƒx</b><input id="pk-input" aria-label="${spec.cell} 公式" spellcheck="false" autocapitalize="off" maxlength="110"></label>`:"";
  const settings=spec.fields?.map(([label,...options],i)=>`<label class="pk-setting">${label}<select data-field="${i}">${options.map((o,n)=>`<option value="${n}">${o}</option>`).join("")}</select></label>`).join("")||"";
  const goal=v?t.other:t.title;
  nav(t.area);
  root.innerHTML=`<article class="pk-work ex-lesson" data-area="${t.area}">
    <div class="lab-between"><a href="#/course/${t.area}">‹　${areaName(t)}　/　实操</a><a href="#/book">错题本</a></div>
    <div class="lab-caption">${due(row)?"待重练":v?"变式":"基础"}　·　原创实操组 ${idx+1} / ${list.length}　·　${sql?"本地教学库":"模拟操作"}</div>
    <h2>${goal}</h2><p class="lab-hint">${spec.goal}</p>
    ${sql?spec.tables.map(t=>`<section class="pk-card"><div class="lab-between"><b>样表</b><code>${t.name}</code></div>${table(t)}</section>`).join(""):""}
    <section class="pk-card">
      <div class="lab-between"><b>${sql?"SQL 编辑器":spec.label}</b><button type="button" data-clear>重置</button></div>
      ${editor}
      ${!sql?'<div class="pk-preview" aria-live="polite"></div>':""}
      ${tokenKeys?`<div class="pk-keys" aria-label="快捷输入">${tokenKeys}<button type="button" data-erase>退格</button><button type="button" data-empty>清空</button></div>`:""}
      ${settings}
      ${t.id==="fill"||spec.action?`<button type="button" class="pk-apply" data-apply>${spec.action||(v?"向右填充到 C3":"向下填充到 B4")}</button>`:""}
    </section>
    <div class="pk-feedback" role="status" tabindex="-1"></div>
    <details class="pk-help"><summary>操作提示与检查范围</summary>${sql?"可直接改写 SQL，也可以先定位光标再点快捷键。每次运行只操作新建的样表，检查列顺序和结果，不比较行序。教学引擎支持部分 SQL，建表请用列级主键。":"根据样表操作，预览随选择更新。公式框支持本题涉及的函数或两格乘法，限题内区域。模拟练习不会修改本机文件。"}答错后请完成另一种条件的实操才能解除重练。切换讲义和刷新时，当前标签页保留草稿。</details>
    <div class="ex-reader-actions"><a href="#/lesson/${t.topic}/${t.id}">看讲义</a>
    <button type="button" class="primary" data-check>${sql?"运行并检查":spec.cell?"检查公式":"检查结果"}　›</button></div>
    </article>`;
  const work=root.querySelector(".pk-work"),get=q=>work.querySelector(q);
  const input=get("#pk-input"),feedback=get(".pk-feedback"),check=get("[data-check]");
  const submitLabel=check.textContent;
  const controls=Array.from(work.querySelectorAll("[data-field]"));
  let timer,locked=false;
  const draw=()=>{
    if(!sql)get(".pk-preview").innerHTML=officeView(t.id,v,state);
  };
  const reset=()=>{
    if(input){
      input.value=state.text;
      input.setSelectionRange(input.value.length,input.value.length);
    }
    controls.forEach((s,i)=>s.value=String(state.values[i]));
    draw();
  };
  reset();
  function change(){
    clearTimeout(timer);state.stage=0;
    if(input){state.text=input.value;state.filled=false;}
    state.values=controls.map(c=>Number(c.value));
    draw(); store();
  }
  input?.addEventListener("input",change);
  for(const s of controls)s.onchange=change;
  work.onpointerdown=e=>{if(e.target.closest(".pk-keys button")&&document.activeElement===input)e.preventDefault();};
  work.onclick=async e=>{
    const b=e.target.closest("button");
    if(!b||b.disabled||locked)return;
    if(b.hasAttribute("data-another")){
      renderPractical(root,t,nav,Number(b.dataset.another));root.focus({preventScroll:true});window.scrollTo({top:Math.max(0,root.getBoundingClientRect().top+scrollY-80),behavior:"instant"});return;
    }
    if(b.hasAttribute("data-edit")){
      for(const el of work.querySelectorAll("textarea,input,select,button"))el.disabled=false;
      delete check.dataset.another;
      check.textContent=submitLabel;
      feedback.className="pk-feedback";
      feedback.replaceChildren();
      store();
      (input||controls[0])?.focus({preventScroll:true});
      (input||controls[0])?.scrollIntoView({block:"center"});
      return;
    }
    if(b.hasAttribute("data-clear")){
      clearTimeout(timer);state=initial();reset();store();feedback.replaceChildren();return;
    }
    if(b.closest(".pk-keys")){
      let a=input.selectionStart,z=input.selectionEnd;
      const token=spec.keys[b.dataset.key]||"";
      if(token==="COUNT(l.lid) "&&/COUNT\(\*\)/i.test(input.value)){
        a=input.value.search(/COUNT\(\*\)/i);z=a+8;
      }
      if(b.hasAttribute("data-empty")){a=0;z=input.value.length;}
      if(b.hasAttribute("data-erase")&&a===z)a=Math.max(0,a-1);
      if(input.value.length+token.length-(z-a)>input.maxLength)return;
      input.setRangeText(token,a,z,"end");change();return;
    }
    if(b.hasAttribute("data-apply")){
      state.filled=true;state.toc=state.values.slice();draw();store();
      get(".pk-preview").scrollIntoView({block:"center"});return;
    }
    if(b.hasAttribute("data-play")){
      clearTimeout(timer);
      const cfg=officePreview(t.id,v,state);
      const advance=()=>{if(!work.isConnected)return;state.stage=(state.stage+1)%(state.values[0]?2:3);draw();};
      if(cfg.auto){state.stage=0;b.textContent="放映中…";timer=setTimeout(advance,1000*(v?cfg.seconds:1));}else advance();
      return;
    }
    if(b!==check)return;
    if(input&&(!state.text.trim()||state.text.trim()==="=")){
      feedback.textContent="请先输入内容。";input.focus();return;
    }
    if(t.id==="fill"&&!state.filled){feedback.textContent="先用填充按钮生成其余两格，再检查。";feedback.scrollIntoView({block:"center"});return;}
    locked=true;
    input?.blur();clearTimeout(timer);
    const submitted=structuredClone(state);
    for(const c of work.querySelectorAll("input,textarea,select,button"))c.disabled=true;
    let result;
    try{
      result=sql?await runSql(t.id,v,submitted.text):gradeOffice(t.id,v,submitted);
    }catch{result={unavailable:true,message:"这次没有完成检查。请刷新后再试。"};}
    if(!work.isConnected)return;
    locked=false;
    if(result.unavailable){
      for(const c of work.querySelectorAll("input,textarea,select,button"))c.disabled=false;
      feedback.textContent=result.message;feedback.scrollIntoView({block:"center"});return;
    }
    const updated=updatePair(records()[t.id],v,result.ok);
    save(t,updated);nav(t.area);
    try{sessionStorage.removeItem(draftKey);}catch{}
    const target=due(updated)?updated.retry:1-v;
    feedback.className="pk-feedback pk-card "+(result.ok?"is-pass":"is-miss");
    feedback.innerHTML=`<strong>${result.ok?"检查通过":"再看一下条件"}</strong><p>${esc(result.message)}</p>
      ${result.data?table(result.data):""}<p>${esc(spec.why)}</p>
      ${spec.answer?`<details><summary>参考写法</summary><code>${esc(spec.answer)}</code></details>`:""}
      <a href="#/lesson/${t.topic}/${t.id}">读「${pairOf(t).title}」讲义　›</a>
      <small>${due(updated)?"只在通过指定变式后移出重练。":"本组没有待重练任务。"}　通过 ${updated.solved.length}/2</small>
      ${result.ok?"":'<button type="button" data-edit>修改这次答案</button>'}`;
    check.disabled=false;check.dataset.another=String(target);
    check.textContent=(target===v?"再试本题":result.ok?"换个条件练":"换条件重练")+"　›";
    const link=get(".ex-reader-actions a");
    if(result.ok){link.href="#/course/"+t.area;link.textContent="返回课程";}
    feedback.focus({preventScroll:true});feedback.scrollIntoView({block:"center"});
  };
}
