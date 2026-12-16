import {esc,icon,cardTitle,actionButton,dataTable,keyPad,hintLine,keepVisible,openSheet} from "./room.js";
import {officePreview,fillFormula} from "./practical-office.js";

const addresses=v=>v?["A3","B3","C3"]:["B2","B3","B4"];
const refPattern=/\$?[A-C]\$?[1-6]/gi;
const bare=address=>address.toUpperCase().replaceAll("$","");
const refClass=(name,v)=>bare(name)===(v?"A1":"C1")?"ref-factor":"ref-price";
export function formulaPaint(text,v){
  let html="",start=0;
  // 优先从参数间换行，让短条件保持完整。
  const parts=/"[^"\r\n]{1,12}"|“[^”\r\n]{1,12}”|\$?[A-C]\$?[1-6]|[,，]/gi;
  for(const m of text.matchAll(parts)){
    const value=m[0];
    html+=esc(text.slice(start,m.index));
    if(value===","||value==="，")html+=value+"<wbr>";
    else {
      const name=/^["“]/.test(value)?"ref-text":refClass(value,v);
      html+=`<span class="${name}">${esc(value)}</span>`;
    }
    start=m.index+value.length;
  }
  return html+esc(text.slice(start));
}

// 四种锁定方式编辑的是光标附近的同一个地址，不会偷偷补上正确系数。
export function changeReference(text,position,mode,v){
  const refs=[...text.matchAll(refPattern)];
  const ref=refs.find(m=>position>m.index&&position<=m.index+m[0].length)||
    refs.find(m=>bare(m[0])===(v?"A1":"C1"))||refs.at(-1);
  if(!ref)return null;
  const [col,row]=bare(ref[0]);
  const next=[col+row,col+"$"+row,"$"+col+row,"$"+col+"$"+row][mode];
  return {address:next,from:ref.index,to:ref.index+ref[0].length,current:next===ref[0].toUpperCase()};
}
const amount=s=>s.filled?2:s.extent===1?1:0;

const bookMark=`<svg viewBox="0 0 34 34" aria-label="校徽" role="img">
  <circle cx="17" cy="17" r="17" fill="#095953"/><circle cx="17" cy="17" r="14.5" stroke="white" stroke-width=".9" fill="none"/>
  <path d="M7 11q6 0 10 4 4-4 10-4v11q-5-1-10 3-5-4-10-3Z" fill="white"/><path d="M17 13v12" stroke="#095953"/></svg>`;
function slide(title,position,date="",cls=""){
  return `<div class="room-slide ${cls}"><svg aria-hidden="true" class="slide-scene" viewBox="0 0 330 176" preserveAspectRatio="none">
    <circle cx="246" cy="75" r="29" fill="#ffb471"/>
    <path d="M0 119Q69 95 125 120T255 98Q301 71 330 73V176H0Z" fill="#9accc3"/>
    <path d="M0 145Q70 112 142 143T288 102Q310 87 330 90V176H0Z" fill="#60aca3"/>
    <path d="M0 148Q85 118 180 158T330 122V176H0Z" fill="#277974"/>
    <path d="M0 173Q50 125 150 163T330 139V176H0Z" fill="#165d5e"/></svg>
    ${position?`<span class="school-mark pos-${position}">${bookMark}</span>`:""}
    <div class="slide-copy"><strong>${esc(title)}</strong>${date?`<small>${esc(date)}</small>`:""}</div></div>`;
}
function deck(data,index){
  const main=data.slides[index];
  return slide(main.title,main.logo,index?"":"春季读书计划　/　5 月 8 日")+
    `<div class="slide-strip">${data.slides.map((item,n)=>`<button type="button" data-slide="${n}" aria-pressed="${n===index}" aria-label="预览第 ${n+1} 页，${["无校徽","左上角有校徽","右上角有校徽"][item.logo]}">${slide(item.title,item.logo)}</button>`).join("")}</div>`;
}
function show(data,state,v){
  const stage=state.stage||0,transition=!!state.values[0],auto=data.auto;
  const visible=transition||data.name==="无"?2:stage;
  const title=transition?(stage?"阅读计划":"读书分享会"):visible?data.items[0]:"";
  const subtitle=transition?"":visible===2?data.items[1]:"";
  return slide(title,0,subtitle,data.name==="淡出"&&stage?"pk-fade":"")+
    `<div class="room-line show-controls"><small>${transition?"第 "+(stage+1)+" 页":visible+" / 2 项"} · ${data.name} · ${auto?"自动 "+(v?data.seconds:1)+" 秒":"单击"}</small>
     <button type="button" data-play>${icon("play",15)} ${auto&&stage||stage===(transition?1:2)?"重新放映":stage?"继续放映":"预览放映"}</button></div>`;
}
function documentPage(data,state){
  const stale=!state.toc.length||state.values.some((n,i)=>state.toc[i]!==n);
  if(!state.toc.length)return `<div class="doc-page"><strong>活动计划</strong>
    ${data.headings.map(r=>`<div class="style-${r.style}">${r.label}</div>`).join("")}
    </div><div class="doc-status">设置下方段落样式，再更新目录。</div>`;
  let major=0,minor=0;
  const items=data.toc.map(row=>{
    const level=row.level;
    if(level===1){major++;minor=0;}else minor++;
    const page=data.headings.findIndex(h=>h.label===row.label)+1;
    return `<div class="doc-line level-${level}">${level===1?major:major+"."+minor}　${row.label}<i></i>${page}</div>`;
  }).join("");
  return `<div class="doc-page"><strong>目　录</strong>${items||"<div>没有可列入目录的标题</div>"}</div>
    ${stale?'<div class="doc-status room-wrong">样式已更改，请更新整个目录。</div>':""}`;
}
function pagePreview(data,state){
  return `<div class="page-strip">${data.pages.map((p,i)=>`<div class="page-item">
    <div class="page-paper ${p.landscape?"wide":""}${state.values[2]===i?" selected":""}"><span>${p.label}</span><i></i><i></i><i></i></div>
    <small>第 ${i+1} 页 · ${p.landscape?"横":"纵"}向</small></div>`).join("")}</div>`;
}
function fillGrid(preview,data,state,v){
  const extent=amount(state),target=addresses(v),selected=target.slice(0,extent+1);
  const refs=(state.text.match(refPattern)||[]).map(bare);
  const cells=[data.columns,...data.rows].map((row,i)=>'<div role="row">'+row.map((val,j)=>{
    const addr=i&&j?"ABC"[j-1]+i:"";
    const isTarget=selected.includes(addr);
    const head=!addr;
    const active=head&&(i?selected.some(s=>s.endsWith(String(i))):selected.some(s=>s.startsWith("ABC"[j-1])));
    const cls=[head?"fx-index":"",active?"is-on":"",isTarget?"fx-selected":"",refs.includes(addr)?refClass(addr,v):""].join(" ");
    const num=typeof val==="number"&&!head&&!target.includes(addr);
    const cell=num?`<button type="button" data-address="${addr}" aria-label="引用 ${addr}，数值 ${val}">${val}</button>`:esc(val);
    return `<div class="${cls}" role="${head?(i?"rowheader":"columnheader"):"cell"}" data-pos="${addr}">${cell}</div>`;
  }).join("")+"</div>").join("");
  // 保留拖动目标，避免手指还未离屏时把触摸起点从 DOM 删除。
  if(!preview.childElementCount)preview.innerHTML=`<div class="fx-wrap"><div class="fx-cells" role="table" aria-label="单元格与公式结果"></div>
    <div class="fx-selection ${v?"is-across":"is-down"}" style="--extent:${extent}">
      <button type="button" class="fx-handle" data-grip aria-label="填充柄，${v?"左右":"上下"}拖动，或按下填充到末格"></button>
    </div></div>`;
  const focus=preview.contains(document.activeElement)?document.activeElement.dataset.address:null;
  preview.querySelector(".fx-cells").innerHTML=cells;
  preview.querySelector(".fx-selection").style.setProperty("--extent",extent);
  if(focus)preview.querySelector('[data-address="'+focus+'"]')?.focus({preventScroll:true});
}
function sumGrid(data){
  return dataTable(data,(value,i,j)=>{
    const isSum=i===5&&j===2;
    if(j===1&&i>0&&i<5)return `<button type="button" data-insert="&quot;${esc(value)}&quot;" aria-label="插入条件 ${esc(value)}">${esc(value)}</button>`;
    return isSum?`<b class="sum-cell">${esc(value)}</b>`:esc(value);
  },name=>name?`<button type="button" data-insert="${name}2:${name}5" aria-label="插入 ${name}2 到 ${name}5">${name}</button>`:"","本周开销");
}
function summaryTable(id,data){
  return dataTable(data,(val,i,j)=>id==="total"&&String(data.rows[i][0]).includes("小计")?`<b class="sum-cell">${esc(val)}</b>`:esc(val));
}
function copies(data,v){
  return cardTitle("填充后的公式",`<small class="room-strong">${icon("lock",15)} ${v?"向右":"向下"}复制</small>`)+
    `<div class="copy-lines">${data.copies.map(({formula,value},i)=>`<div>
      <span>${addresses(v)[i]}</span><code>${formulaPaint(formula,v)}</code><b>${value??"检查引用"}</b></div>`).join("")}</div>`;
}
const fieldTitles={sort:"排序设置",total:"汇总设置",outline:"段落样式",page:"分节与纸张方向",logo:"编辑范围",motion:"放映设置"};
const hints={outline:"目录层级由标题样式决定。",page:"预览里描边的是当前操作页。",logo:"点下方缩略图，逐页核对校徽位置。",motion:"点预览放映，检查顺序和播放方式。",sort:"先看关键字的优先级，再核对每一行。",total:"查看同一类别有没有出现多个小计。"};
function settings(id,spec){
  const action=spec.action?`<button type="button" class="room-subtle" data-apply>${spec.action}</button>`:"";
  const controls=spec.fields.map(([label,...options],i)=>{
    const segment=["logo","motion"].includes(id)&&i===0;
    const tabs=segment?`<div role="group" class="lab-choices" aria-label="${label}">${options.map((name,k)=>`<button type="button" data-pick="${k}">${name}</button>`).join("")}</div>`:"";
    return tabs+`<label class="pk-setting" ${segment?"hidden":""}><span>${label}</span>
      <select data-field="${i}">${options.map((o,n)=>`<option value="${n}">${o}</option>`).join("")}</select></label>`;
  }).join("");
  return `<section class="room-card room-settings">${cardTitle(fieldTitles[id],action)}${controls}</section>${hintLine(hints[id])}`;
}
export function officeEditor(id,v,spec){
  const fill=id==="fill",cell=!!spec.cell;
  const reset=actionButton("data-clear","恢复初始设置","reset");
  const fx=cell?`<div class="pk-fx">
    <label for="pk-input">${spec.cell}</label><i aria-hidden="true">ƒx</i>
    <div class="fx-input"><div class="fx-paint" aria-hidden="true"></div>
      <input id="pk-input" aria-label="${spec.cell} 公式" maxlength="110" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off"></div>
    ${fill?actionButton("data-lock","选择引用锁定方式","lock"):actionButton("data-empty","清空公式","erase")}
    </div>`:"";
  const tools=`<span class="room-tools"><small data-position></small>
    ${cell?actionButton("data-grid-zoom","放大表格","expand"):""}${reset}</span>`;
  const hint=fill?"拖动绿色圆点，或点填充按钮。":"点击列标可插入范围，点类别可输入条件。";
  return `<section class="room-card office-board">
      ${cardTitle(spec.label,tools,cell?"table":id==="outline"?"note":id==="logo"?"play":"")}
      ${fx}<div class="pk-preview" aria-live="polite"></div>
      ${cell?`<div class="fx-pad">${keyPad(spec)}</div>`:""}
    </section>${cell?"":settings(id,spec)}
    ${fill?`<section class="room-card fx-options" hidden></section>
    <section class="room-card pk-copies" hidden></section>
    <div class="fill-actions"><button type="button" class="pk-apply" data-apply>${v?"向右填充到 C3":"向下填充到 B4"}</button>
    <button type="button" data-modify hidden>改公式</button></div>`:""}
    ${cell?hintLine(hint,fill?"grid":"keyboard"):""}`;
}

// 拖动时在稳定的预览容器上捕获指针，避免重绘小圆点时丢失触摸序列。
function bindFill(room,v,ctx){
  const preview=room.querySelector(".pk-preview");
  let drag=null,lastDrag=-Infinity;
  const setRange=(end,commit=true)=>{
    const s=ctx.state;
    s.extent=end;
    s.filled=end===2;
    ctx.draw();
    if(commit)ctx.store();
  };
  const canFill=()=>{
    if(fillFormula(ctx.state.text,v).length===3)return true;
    ctx.notice("先输入两个单元格相乘的公式，再填充。");
    return false;
  };
  // 快速拖动结束时，移动浏览器可能把紧接着的轻点当成停止惯性滚动。
  // 只接管填充柄的单指手势；表格其他位置仍可正常滚动、缩放、点选。
  preview.addEventListener("touchstart",e=>{
    if(e.cancelable&&e.touches.length===1&&e.target.closest("[data-grip]"))e.preventDefault();
  },{passive:false});
  preview.addEventListener("pointerdown",e=>{
    if(!e.target.closest("[data-grip]")||!e.isPrimary||e.button!==0||!canFill())return;
    const bounds=preview.querySelector('[data-pos="'+addresses(v)[0]+'"]').getBoundingClientRect();
    drag={id:e.pointerId,start:v?e.clientX:e.clientY,unit:v?bounds.width:bounds.height,extent:amount(ctx.state),moved:false};
    preview.setPointerCapture(e.pointerId);
    preview.classList.add("is-dragging");
  });
  preview.addEventListener("pointermove",e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const distance=(v?e.clientX:e.clientY)-drag.start;
    if(Math.abs(distance)>5)drag.moved=true;
    const next=Math.min(2,Math.max(0,drag.extent+Math.round(distance/drag.unit)));
    if(amount(ctx.state)!==next)setRange(next,false);
  });
  const finish=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const saved=drag;drag=null;
    preview.classList.remove("is-dragging");
    lastDrag=performance.now();
    if(e.type!=="pointerup"){setRange(saved.extent,false);return;}
    if(!saved.moved)setRange(saved.extent===2?0:2);
    else ctx.store();
  };
  for(const type of ["pointerup","pointercancel","lostpointercapture"])preview.addEventListener(type,finish);
  preview.addEventListener("keydown",e=>{
    if(!e.target.closest("[data-grip]")||!["ArrowDown","ArrowRight","ArrowUp","ArrowLeft"].includes(e.key))return;
    e.preventDefault();
    if(!canFill())return;
    const delta=["ArrowDown","ArrowRight"].includes(e.key)?1:-1;
    setRange(Math.min(2,Math.max(0,amount(ctx.state)+delta)));
    preview.querySelector("[data-grip]").focus({preventScroll:true});
  });
  return ()=>{
    if(performance.now()-lastDrag<400||!canFill())return;
    setRange(amount(ctx.state)===2?0:2);
    preview.querySelector("[data-grip]").focus({preventScroll:true});
  };
}
export function bindOffice(room,id,v,spec,ctx){
  const {controls,input}=ctx;
  const q=s=>room.querySelector(s);
  const preview=q(".pk-preview");
  const fill=id==="fill",toggleGrip=fill?bindFill(room,v,ctx):null;
  let locks=false,slideIndex=0,timer;
  const cancel=()=>{clearTimeout(timer);timer=null;};
  ctx.signal.addEventListener("abort",cancel,{once:true});
  const position=q("[data-position]");
  const lockBlock=q(".fx-options");
  function drawLocks(){
    if(!fill)return;
    q("[data-lock]").setAttribute("aria-expanded",String(locks));
    lockBlock.hidden=!locks;
    if(!locks)return;
    const modes=["不锁定","锁行","锁列","锁行列"];
    const pos=input.selectionEnd;
    const refs=modes.map((name,i)=>changeReference(input.value,pos,i,v));
    const copies=fillFormula(input.value,v);
    lockBlock.innerHTML=cardTitle("选择引用方式",`<small>${v?"向右":"向下"}填充</small>`)+
      (refs[0]?`<div class="focus-key">${refs.map((ref,i)=>`<button type="button" data-ref="${i}" aria-pressed="${ref.current}"><code>${ref.address}</code><span>${modes[i]}</span></button>`).join("")}</div>`:"<p>先输入一个引用，例如 A2。</p>")+
      (copies.length?`<div class="preview-rule"><span>复制到 ${addresses(v)[1]}</span><code>${formulaPaint(copies[1].formula,v)}</code><b>${copies[1].value??"检查引用"}</b></div>`:"");
  }
  function draw(state){
    const view=officePreview(id,v,state);
    if(input){
      q(".fx-paint").innerHTML=formulaPaint(state.text,v);
      if(fill){
        const copy=q(".pk-copies"),count=amount(state);
        const complete=state.filled&&view.copies.length===3;
        position.textContent=count?addresses(v)[0]+":"+addresses(v)[count]:"";
        fillGrid(preview,view,state,v);
        copy.hidden=!count||locks||!view.copies.length;
        copy.innerHTML=copy.hidden?"":copies(view,v);
        q(".fx-pad").hidden=locks||complete;
        q("[data-apply]").hidden=complete&&!locks;
        q("[data-modify]").hidden=!complete||locks;
        q("[data-apply]").textContent=locks?"应用并填充":v?"向右填充到 C3":"向下填充到 B4";
        drawLocks();
      }else preview.innerHTML=sumGrid(view);
      return;
    }
    for(const [n,el] of controls.entries()){
      el.value=String(state.values[n]);
      el.classList.toggle("is-picked",state.values[n]!==0);
    }
    room.querySelectorAll("[data-pick]").forEach(b=>b.setAttribute("aria-pressed",String(Number(b.dataset.pick)===state.values[0])));
    if(id==="logo"){
      position.textContent="第 "+(slideIndex+1)+" / 3 页";
      preview.innerHTML=deck(view,slideIndex);
    }else if(id==="motion")preview.innerHTML=show(view,state,v);
    else if(id==="outline"){
      position.textContent=state.toc.length?"目录预览":"正文预览";
      preview.innerHTML=documentPage(view,state);
    }else if(id==="page")preview.innerHTML=pagePreview(view,state);
    else preview.innerHTML=summaryTable(id,view);
  }
  const focusField=(i,n)=>{
    controls[i].value=String(n);
    controls[i].dispatchEvent(new Event("change"));
  };
  const handle=b=>{
    const state=ctx.state;
    if(b.hasAttribute("data-grid-zoom")){
      const view=officePreview(id,v,state);
      openSheet(room,spec.label,`<div class="large-grid">${dataTable(view)}</div>${view.copies?.length?copies(view,v):""}`);
    }else if(b.hasAttribute("data-grip"))toggleGrip();
    else if(b.hasAttribute("data-modify")){
      state.extent=0;state.filled=false;ctx.draw();ctx.store();
      keepVisible(q(".fx-pad"));
    }else if(b.hasAttribute("data-lock")){
      ctx.exitInput();
      locks=!locks;ctx.draw();
      if(locks)keepVisible(lockBlock);
    }else if(b.hasAttribute("data-ref")){
      const mode=Number(b.dataset.ref);
      const r=changeReference(input.value,input.selectionEnd,mode,v);
      if(!r)return;
      ctx.replace(r.address,r.from,r.to);
      q('[data-ref="'+mode+'"]')?.focus({preventScroll:true});
    }else if(b.hasAttribute("data-address")){
      const address=b.dataset.address;
      const start=input.selectionStart;
      const prefix=start===input.selectionEnd&&/^=\s*\$?[ABC]\$?[1-4]\s*$/i.test(input.value.slice(0,start))?"*":"";
      ctx.replace(prefix+address);
    }else if(b.hasAttribute("data-apply")){
      if(fill&&!fillFormula(state.text,v).length){ctx.notice("先输入两个单元格相乘的公式，再填充。");return;}
      ctx.exitInput();
      locks=false;
      if(fill){state.extent=2;state.filled=true;}
      else state.toc=state.values.slice();
      ctx.draw();ctx.store();
      if(fill)keepVisible(q(".pk-copies"));
      else preview.scrollIntoView({block:"center",behavior:"instant"});
    }else if(b.hasAttribute("data-pick"))focusField(0,Number(b.dataset.pick));
    else if(b.hasAttribute("data-slide")){
      slideIndex=Number(b.dataset.slide);
      if(!state.values[0])focusField(1,slideIndex);
      else ctx.draw();
      q('[data-slide="'+slideIndex+'"]')?.focus({preventScroll:true});
    }else if(b.hasAttribute("data-play")){
      if(timer){cancel();state.stage=0;ctx.draw();return;}
      const cfg=officePreview(id,v,state);
      const play=()=>{
        if(!room.isConnected||ctx.signal.aborted)return;
        const limit=state.values[0]?1:2;
        state.stage=(state.stage+1)%(limit+1);
        draw(state);
        if(cfg.auto&&state.stage<limit)schedule();
        else timer=null;
        q("[data-play]").focus({preventScroll:true});
      };
      function schedule(){
        q("[data-play]").textContent="停止放映";
        timer=setTimeout(play,1000*(v?cfg.seconds:1));
      }
      if(cfg.auto){state.stage=0;draw(state);schedule();}
      else play();
    }
  };
  input?.addEventListener("click",drawLocks);
  input?.addEventListener("keyup",drawLocks);
  return {draw,handle,cancel,reset(){cancel();locks=false;slideIndex=0;},onField(el){
    cancel();
    if(id==="logo"&&(el===controls[1]||!Number(controls[0].value)))slideIndex=Number(controls[1].value);
  }};
}
export function officeFeedback(id,v,spec,state,result){
  const view=officePreview(id,v,state);
  let answer="";
  if(id==="fill")answer=`<section class="room-card pk-copies">${copies(view,v)}</section>`;
  else if(id==="sum")answer=`<div class="formula-report"><code>${formulaPaint(state.text,v)}</code><b>${view.value??"未算出"}</b></div>`;
  else if(id==="outline")answer=documentPage(view,state);
  else if(id==="page")answer=pagePreview(view,state);
  else if(id==="logo")answer=`<div class="slide-strip">${view.slides.map(item=>slide(item.title,item.logo)).join("")}</div>`;
  else if(id==="motion")answer=`<div class="report-settings">${spec.fields.map(([label,...opts],i)=>`<div><span>${label}</span>${opts[state.values[i]]}</div>`).join("")}</div>`;
  else answer=summaryTable(id,view);
  const title=result.ok?"结果核对":"再看一下条件";
  return `<section class="room-card office-recap">${cardTitle(title)}
    ${id==="fill"?"":answer}
    <p class="${result.ok?"room-explain":"room-issue"}">${esc(result.message)}</p>
    <p>${esc(spec.why)}</p></section>${id==="fill"?answer:""}`;
}
