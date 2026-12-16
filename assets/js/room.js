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
  if(["logo","motion","master","slides","show"].includes(id))return "slides";
  if(["outline","page","section","field","track","merge"].includes(id))return "word";
  return "sheet";
}
export function roomHeader({area,id,title,hint,back,task=false,sub=""}){
  const theme=roomTheme(area,id);
  return `<div class="room-bar">
    <a class="room-round" href="${back||courseURL(area)}" aria-label="${back?"返回实操":"返回科目"}">${icon("back",22,2.3)}</a>
    <button type="button" class="room-title" data-room-list aria-haspopup="dialog">
      <span>${labels[theme]}${theme==="sql"?(task?"实操":"讲义"):""}<i>${icon("down",13,2.3)}</i></span>
      ${sub?`<small>${sub}</small>`:""}
    </button>
    <button type="button" class="room-round" data-room-menu aria-label="更多学习工具" aria-haspopup="dialog">${icon("more",22)}</button>
  </div>
  <header class="room-heading">
    <div><h2${title.length>8&&title.length<=11?` class="room-compact"`:""}>${esc(title)}</h2><p class="lab-hint">${hint}</p></div>
    ${artwork(theme)}
  </header>`;
}
export const hintLine=(text,glyph="bulb")=>`<div class="room-hint">${icon(glyph,17)}<span>${text}</span></div>`;
export const action=(name,glyph)=>`${icon(glyph,19,2)}<span>${name}</span>`;
export const actionButton=(key,label,glyph)=>`<button type="button" class="room-tool" ${key} title="${label}" aria-label="${label}">${icon(glyph,19)}</button>`;
export const cardTitle=(label,right="",glyph="")=>`<div class="room-line"><h3>${glyph?icon(glyph,19):""}${label}</h3>${right}</div>`;

function listLinks(list){
  return list.map(([url,title])=>`<a href="${url}"${url===location.hash?' aria-current="page"':""}>${esc(title)} ${icon("right",16)}</a>`).join("");
}
function directory(area,task){
  const lessons=pairs.filter(p=>p.area===area).map(p=>["#/lesson/"+p.id,p.title]);
  const practice=tasks.filter(t=>t.area===area).map(t=>[taskLink(t),t.title]);
  const course=`<h3>互动讲义</h3>${listLinks(lessons)}`;
  const lab=practice.length?`<h3>原创实操</h3>${listLinks(practice)}`:"";
  return `<nav class="room-links" aria-label="本课内容">${task?lab+course:course+lab}
    <h3>全部科目</h3>${listLinks(areas.map(a=>[courseURL(a.id),a.name]))}</nav>`;
}
// 只切换本标签页的讲义和实操外观，和答题进度分开。
let appearance="auto";
try{appearance=sessionStorage.getItem("zsb.room.appearance.v7")||"auto";}catch{}
function more(area){
  return `<div class="lab-choices" role="group" aria-label="讲义和实操外观">
    ${[["auto","跟随系统"],["light","浅色"],["dark","深色"]].map(([value,text])=>
      `<button type="button" data-look="${value}" aria-pressed="${appearance===value}">${text}</button>`).join("")}
    </div><nav class="room-links" aria-label="更多入口">${listLinks([
    [courseURL(area),"返回科目"],["#/book","错题本与实操重练"],["#/mixed","八项诊断"],
    ["../search.html","搜索讲义与实操"],["#sources","考纲依据与旧卷对照"],["../index.html","学习首页"]
  ])}</nav>`;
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
  document.body.dataset.room=roomTheme(area,id);
  room.querySelector("[data-room-list]").onclick=()=>openSheet(room,labels[roomTheme(area,id)],directory(area,task));
  const dark=matchMedia("(prefers-color-scheme:dark)");
  const sync=()=>document.body.dataset.appearance=appearance==="auto"?(dark.matches?"dark":"light"):appearance;
  dark.addEventListener("change",sync,{signal});
  sync();
  room.querySelector("[data-room-menu]").onclick=()=>{
    const sheet=openSheet(room,"学习工具",more(area));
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
  window.scrollTo({top:Math.max(0,top),behavior:"instant"});
}
export function keepVisible(el){
  const room=el.closest(".study-room");
  if(!room||!matchMedia("(max-width:930px)").matches)return;
  const bar=room.querySelector(".ex-reader-actions");
  const rect=el.getBoundingClientRect();
  const bottom=Math.min(innerHeight,bar?.getBoundingClientRect().top??innerHeight)-12;
  if(rect.bottom>bottom&&rect.top>12){
    window.scrollBy({top:Math.min(rect.bottom-bottom,rect.top-12),behavior:"instant"});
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
