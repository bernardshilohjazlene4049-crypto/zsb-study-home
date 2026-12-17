import {areas,pairs} from "./exam-bank.js";
import {tasks,taskLink} from "./practical-data.js";
import {icon,artwork} from "./room-art.js";

export {icon};
export const esc=value=>String(value??"NULL").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
export const courseURL=id=>"#/course/"+id;
const themes={database:"sql",math:"math",english:"eng",c_language:"code",network:"net",computer_basics:"bits",web_design:"web"};
const labels={sql:"数据库",sheet:"WPS 表格",word:"WPS 文字",slides:"WPS 演示",math:"高等数学",eng:"英语",code:"C 语言",net:"计算机网络",bits:"计算机应用基础",web:"网页设计与制作"};
const scope=new Map();
export function roomTheme(area,id){
  if(area!=="office")return themes[area]||"sheet";
  if(["logo","motion","sequence","master","slides","show"].includes(id))return "slides";
  if(["outline","page","cards","section","field","track","merge"].includes(id))return "word";
  return "sheet";
}
export function roomHeader({area,id,title,hint,back,task=false,sub=""}){
  const theme=roomTheme(area,id);
  return `<div class="room-bar">
    <a class="room-round" href="${back||courseURL(area)}" aria-label="${back==="#/library"?"返回书架":back?"返回实操":"返回科目"}">${icon("back",22,2.3)}</a>
    <button type="button" class="room-title" data-room-list aria-haspopup="dialog">
      <span>${labels[theme]}${theme==="sql"?(task?"实操":"讲义"):""}<i>${icon("down",13,2.3)}</i></span>

    </button>
    <div class="room-capsule">
      <button type="button" data-mark aria-label="收藏本页">${icon("bookmark",19)}</button>
      <button type="button" data-room-menu aria-label="更多学习工具" aria-haspopup="dialog">${icon("more",22)}</button>
    </div><span class="reader-status" role="status" data-mark-message></span>
  </div>
  <header class="room-heading">
    <div class="room-intro">
      <div class="room-meta"><small class="room-kicker">${esc(sub||"互动讲义")}</small>${task?`<button type="button" data-hint aria-haspopup="dialog" aria-label="提示与检查范围">${icon("bulb",16)}提示</button>`:""}</div>
      <h2${title.length>8?` class="room-compact"`:""}>${esc(title)}</h2>
    </div>
    ${artwork(theme)}
    <p class="lab-hint">${hint}</p>
  </header>`;
}
export const hintLine=(text,glyph="bulb")=>`<div class="room-hint">${icon(glyph,17)}<span>${text}</span></div>`;
export const action=(name,glyph)=>`${icon(glyph,19,2)}<span>${name}</span>`;
export const actionButton=(key,label,glyph)=>`<button type="button" class="room-tool" ${key} title="${label}" aria-label="${label}">${icon(glyph,19)}</button>`;
export const cardTitle=(label,right="",glyph="")=>`<div class="room-line"><h3>${glyph?icon(glyph,19):""}${label}</h3>${right}</div>`;

const markKey="zsb.reader.favorites.v1";
function readMarks(){
  try{
    const saved=JSON.parse(localStorage.getItem(markKey)||"[]");
    return Array.isArray(saved)?saved.filter(n=>typeof n==="string"&&/^(task|lesson)\/[a-z0-9_]+$/i.test(n)):[];
  }catch{return [];}
}
function favorites(){
  return readMarks().flatMap(path=>{
    const [kind,id]=path.split("/");
    const item=(kind==="task"?tasks:pairs).find(t=>t.id===id);
    if(!item)return [];
    const url="#/"+path+(kind==="lesson"?"/library":"");
    return [[url,item.title,shelfGroup(areas.find(a=>a.id===item.area))]];
  });
}
function bookmark(room,id,task){
  const b=room.querySelector("[data-mark]");
  if(!b)return;
  const tag=(task?"task/":"lesson/")+id;
  function sync(){
    const saved=readMarks().includes(tag);
    b.setAttribute("aria-pressed",String(saved));
    b.setAttribute("aria-label",saved?"取消收藏":"收藏本页");
  }
  b.onclick=()=>{
    const list=readMarks().filter(n=>n!==tag);
    if(!readMarks().includes(tag))list.unshift(tag);
    try{
      localStorage.setItem(markKey,JSON.stringify(list));sync();
      room.querySelector("[data-mark-message]").textContent=list.includes(tag)?"已收藏到互动讲义":"已取消收藏";
    }catch{openSheet(room,"未能保存收藏","当前浏览器无法保存收藏。练习仍可继续。");}
  };
  sync();
}

const shelfGroup=area=>({"专业综合课":"专业课","技能考核":"技能"})[area.group]||area.group;
let shelfFilter="全部";
export function renderLibrary(work,navigation){
  const shelves=[
    ["outercount","数据库","左连接"],["cost","办公表格","条件统计"],["wave","高等数学","定积分"],
    ["relative","英语","定语从句"],["offset","C 语言","指针移动"],["prefix","计算机网络","子网划分"],
    ["unsigned","计算机基础","二进制"],["flex","网页设计","弹性布局"],["section","文字排版","分节与方向"]
  ];
  navigation("");
  const saved=favorites();
  const books=shelves.map(([id,name,topic])=>{
    const p=pairs.find(item=>item.id===id);
    const group=shelfGroup(areas.find(a=>a.id===p.area));
    return `<a href="#/lesson/${id}/library" data-category="${group}">${artwork(roomTheme(p.area,id))}<b>${name}</b><small>${topic}</small></a>`;
  });
  const related=areas.map(a=>{
    const lessons=pairs.filter(p=>p.area===a.id);
    return `<details class="shelf-fold" data-category="${shelfGroup(a)}">
      <summary>${a.name}<small>${lessons.length} 篇</small>${icon("down",16)}</summary>
      <nav class="room-links" aria-label="${a.name}讲义">${listLinks([
        [courseURL(a.id),"全部考点与练习"],...lessons.map(p=>["#/lesson/"+p.id+"/library",p.title])
      ])}</nav></details>`;
  });
  work.innerHTML=`<article class="study-room ex-lesson lesson-library">
    <div class="room-page">
    <div class="room-bar">
      <a href="../index.html" class="room-round" aria-label="学习首页">${icon("back",22)}</a>
      <button type="button" data-room-list class="room-title" aria-haspopup="dialog"><span>课程 ${icon("down",14)}</span></button>
      <button type="button" class="room-round" data-room-menu aria-label="更多学习工具">${icon("more",22)}</button>
    </div>
    <header class="shelf-hero"><div><small>计算机组　·　2027 届</small><h2>互动讲义</h2></div>
      <a href="../search.html" class="room-round" aria-label="搜索讲义"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7.3"/><path d="m15 15 6 6"/></svg></a>
    </header>
    <div class="reader-ui"><div class="seg" role="group" aria-label="筛选科目">${["全部","公共课","专业课","技能"].map((g,i)=>`<button type="button" data-filter="${g}" aria-pressed="${i===0}">${g}</button>`).join("")}</div></div>
    <div class="book-grid">${books.join("")}</div>
    <h3 data-count aria-live="polite"></h3>${related.join("")}
    <div data-saved hidden><h3>我的收藏</h3><nav class="room-links"></nav></div>
    </div>
    <div class="ex-reader-actions"><a href="#/book">${action("重练","undo")}</a><a class="primary" data-resume></a></div>
  </article>`;
  const room=work.querySelector(".study-room");
  bindRoom(room,{area:"database",id:"library"});
  function filter(group){
    shelfFilter=group;
    const all=group==="全部";
    for(const b of room.querySelectorAll("[data-filter]"))b.setAttribute("aria-pressed",String(b.dataset.filter===group));
    for(const item of room.querySelectorAll("[data-category]"))item.hidden=!all&&item.dataset.category!==group;
    const count=room.querySelectorAll('.shelf-fold:not([hidden]) a[href^="#/lesson/"]').length;
    room.querySelector("[data-count]").textContent=(all?"全部讲义":group+"讲义")+" · "+count+" 篇";
    const marks=saved.filter(([, ,category])=>all||category===group);
    const section=room.querySelector("[data-saved]");
    section.hidden=!marks.length;
    section.querySelector("nav").innerHTML=listLinks(marks);
    const first=room.querySelector(".book-grid a:not([hidden])");
    const link=room.querySelector("[data-resume]");
    link.href=marks[0]?.[0]||first.href;
    link.innerHTML=action(marks.length?"打开最近收藏":"学习"+first.querySelector("b").textContent,"arrow");
  }
  for(const b of room.querySelectorAll("[data-filter]"))b.onclick=()=>filter(b.dataset.filter);
  filter(shelfFilter);
}

function listLinks(list){
  const current=location.hash.replace(/^(#\/lesson\/[^/]+)\/[^/]+$/,"$1");
  return list.map(([url,title])=>`<a href="${url}"${(url===current||url===location.hash)?' aria-current="page"':""}>${esc(title)} ${icon("right",16)}</a>`).join("");
}
function directory(area,task){
  const suffix=location.hash.endsWith("/library")?"/library":"";
  const lessons=pairs.filter(p=>p.area===area).map(p=>["#/lesson/"+p.id+suffix,p.title]);
  const practice=tasks.filter(t=>t.area===area).map(t=>[taskLink(t),t.title]);
  const course=`<h3>互动讲义</h3>${listLinks(lessons)}`;
  const lab=practice.length?`<h3>原创实操</h3>${listLinks(practice)}`:"";
  return `<nav class="room-links" aria-label="本课内容">${task?lab+course:course+lab}
    <h3>全部科目</h3>${listLinks([["#/library","互动讲义与收藏"]])}${listLinks(areas.map(a=>[courseURL(a.id),a.name]))}</nav>`;
}
// 只切换本标签页的讲义和实操外观，和答题进度分开。
let appearance="auto";
try{appearance=sessionStorage.getItem("zsb.room.appearance.v7")||"auto";}catch{}
function more(area){
  return `<div class="lab-choices" role="group" aria-label="讲义和实操外观">
    ${[["auto","跟随系统"],["light","浅色"],["dark","深色"]].map(([value,text])=>
      `<button type="button" data-look="${value}" aria-pressed="${appearance===value}">${text}</button>`).join("")}
    </div><nav class="room-links" aria-label="更多入口">${listLinks([
    ["#/library","互动讲义与收藏"],...(area?[[courseURL(area),"返回科目"]]:[]),["#/book","错题本与实操重练"],["#/mixed","八项诊断"],
    ["../search.html","搜索讲义与实操"],["#sources","考纲依据与旧卷对照"],["../index.html","学习首页"]
  ])}</nav><p class="room-small" data-cache-status></p>`;
}
// 使用原生 dialog 保留焦点陷阱、Esc 和触控返回。随路由销毁，不覆盖全站导航事件。
export function openSheet(room,title,body){
  const dialog=document.createElement("dialog");
  dialog.className="room-dialog";
  dialog.setAttribute("aria-label",title);
  dialog.innerHTML=`<div class="room-dialog-top"><h2>${esc(title)}</h2>
    ${actionButton("data-close","关闭","cross")}</div><div class="room-dialog-body">${body}</div>`;
  dialog.onclick=e=>{
    if(e.target===dialog||e.target.closest("[data-close],a"))dialog.close();
  };
  dialog.onclose=()=>dialog.remove();
  room.append(dialog);
  dialog.showModal();
  const current=dialog.querySelector('[aria-current="page"]');
  if(current)current.scrollIntoView({block:"nearest"});
  return dialog;
}
export function leaveRoom(root){
  scope.get(root)?.abort();
  scope.delete(root);
  delete document.body.dataset.room;
  delete document.body.dataset.appearance;
}
export function bindRoom(room,{area,id,task=false}){
  const root=room.parentElement;
  leaveRoom(root);
  const controller=new AbortController();
  const {signal}=controller;
  scope.set(root,controller);
  bookmark(room,id,task);
  document.body.dataset.room=roomTheme(area,id);
  room.querySelector("[data-room-list]").onclick=()=>openSheet(room,id==="library"?"课程目录":labels[roomTheme(area,id)],id==="library"?`<nav class="room-links">${listLinks(areas.map(a=>[courseURL(a.id),a.name]))}</nav>`:directory(area,task));
  const dark=matchMedia("(prefers-color-scheme:dark)");
  const sync=()=>document.body.dataset.appearance=appearance==="auto"?(dark.matches?"dark":"light"):appearance;
  dark.addEventListener("change",sync,{signal});
  sync();
  room.querySelector("[data-room-menu]").onclick=()=>{
    const sheet=openSheet(room,"学习工具",more(id==="library"?null:area));
    sheet.querySelector("[data-cache-status]").textContent=document.getElementById("local-ready")?.textContent||"";
    sheet.addEventListener("click",event=>{
      const button=event.target.closest("button[data-look]");
      if(!button)return;
      appearance=button.dataset.look;
      try{sessionStorage.setItem("zsb.room.appearance.v7",appearance);}catch{}
      sync();
      sheet.querySelectorAll("[data-look]").forEach(b=>b.setAttribute("aria-pressed",String(b===button)));
    });
  };
  signal.addEventListener("abort",()=>room.querySelector("dialog[open]")?.close(),{once:true});
  return signal;
}
export function seeRoom(room){
  room.parentElement.focus({preventScroll:true});
  const top=matchMedia("(max-width:930px)").matches?0:room.getBoundingClientRect().top+scrollY-80;
  room.querySelector(".room-page").scrollTop=0;
  window.scrollTo({top:Math.max(0,top),behavior:"instant"});
}
export function keepVisible(el){
  const room=el.closest(".study-room");
  if(!room||!matchMedia("(max-width:930px)").matches)return;
  const bar=room.querySelector(".ex-reader-actions");
  const rect=el.getBoundingClientRect();
  const page=room.querySelector(".room-page");
  const top=page.getBoundingClientRect().top+12;
  const bottom=Math.min(innerHeight,bar.getBoundingClientRect().top)-12;
  if(rect.bottom>bottom&&rect.top>top){
    page.scrollBy({top:Math.min(rect.bottom-bottom,rect.top-top),behavior:"instant"});
  }
}

export function dataTable({columns,rows},cell=(value)=>esc(value),header=(name)=>esc(name),label="数据表"){
  return `<div class="pk-scroll"><table class="room-table" aria-label="${esc(label)}"><thead><tr>${columns.map(c=>`<th scope="col">${header(c.name||c)}</th>`).join("")}</tr></thead>
    <tbody>${rows.map((row,i)=>`<tr>${row.map((val,j)=>`<td>${cell(val,i,j)}</td>`).join("")}</tr>`).join("")||`<tr><td colspan="${Math.max(1,columns.length)}">没有返回记录</td></tr>`}</tbody></table></div>`;
}
export function keyPad(spec,order=spec.keys.map((_,i)=>i)){
  return `<div class="pk-keys" role="group" aria-label="快捷输入">${order.map(i=>`<button type="button" data-key="${i}">${esc(spec.keys[i].trim())}</button>`).join("")}
    <button type="button" data-erase aria-label="退格">${icon("erase",19)}</button></div>`;
}
