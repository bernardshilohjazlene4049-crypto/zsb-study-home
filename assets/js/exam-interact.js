import {demoMeta,mountDemo} from "./lesson-demos.js";
// 讲义中的条件实验独立于正式判分。所有数据均为本页示例。
const copyModes = ["相对引用", "混合引用", "绝对引用"];
const scores = [[90,70],[55,85]];
const mean = list => list.reduce((sum,n)=>sum+n,0) / list.length;
const cell = (col,row) => String.fromCharCode(65+col)+row;

export function copyExample(row, mode, toCol=4, toRow=5) {
  const x=toCol-3, y=toRow-3;
  function formula(dx,dy) {
    const left = mode===0 ? cell(1+dx,3+dy) : mode===1 ? "$B"+(3+dy) : "$B$3";
    const right = mode===0 ? cell(2+dx,row+dy) : mode===1 ? cell(2+dx,"$"+row) : "$C$"+row;
    return "="+left+"*"+right;
  }
  return {from:formula(0,0),to:formula(x,y),target:cell(toCol,toRow),x,y};
}
export function groupedExample(mode) {
  return scores.map(list=>{
    const values=list.filter(n=>mode!==1||n>=60);
    const avg=mean(values);
    return {values,avg,keep:mode!==2||avg>=80};
  });
}

function copyView(id,mode,col,row) {
  const base=id==="copy"?2:3;
  const {x,y,from,to,target}=copyExample(base,mode,col,row);
  const grid=[3,4,5].map(r=>`<tr><th scope="row">${r}</th>${[3,4,5].map(c=>{
    const addr=cell(c,r),on=addr===target;
    if(addr==="D3") return '<td class="lab-origin">起点</td>';
    return `<td><button type="button" data-cell="${addr}" aria-label="${on?"终点 ":""}${addr}" aria-pressed="${on}">${on?"终点":addr}</button></td>`;
  }).join("")}</tr>`).join("");
  const move=[x?"右移 "+x+" 列":"列不动",y?"下移 "+y+" 行":"行不动"].join("，");
  const change=[
    `B3 变为 ${cell(1+x,3+y)}，C${base} 变为 ${cell(2+x,base+y)}。两处引用都按相同的位移复制。`,
    `$B3 只锁住 B 列，复制后是 $B${3+y}。C$${base} 只锁住第 ${base} 行，复制后是 ${cell(2+x,"$"+base)}。`,
    "两个引用都锁住了行和列，所以无论选哪个目标格，公式都不变。"
  ];
  return {
    heading:`D3　<code>${from}</code>`,options:copyModes,
    body:`<table class="lab-cells" aria-label="选择要复制到的单元格"><thead><tr><th></th><th scope="col">D</th><th scope="col">E</th><th scope="col">F</th></tr></thead><tbody>${grid}</tbody></table>`,
    output:`<div class="lab-between">${target} 的公式 <code>${to}</code></div>`,
    note:`${move}。${change[mode]}`
  };
}
function scoreView(mode) {
  const rows=groupedExample(mode);
  const bars=rows.map(({values,avg,keep},i)=>`<div class="lab-between"><b>${"一二"[i]}班</b>
    <span>${values.length===1?"<del>55</del>、85":values.join("、")} 分</span><b>${avg}</b></div>
    <div class="lab-meter${keep?"":" is-cut"}" aria-hidden="true"><i style="width:${avg}%"></i></div>`).join("");
  return {
    heading:"成绩表　<small>4 条记录</small>",options:["全部","WHERE","HAVING"],
    body:bars+`<code>${["GROUP BY class","WHERE score &gt;= 60","HAVING AVG(score) &gt;= 80"][mode]}</code>`,
    output:["按班级分组，计算全部学生的平均分。","去掉低于 60 分的明细，再求平均。","按全班平均分筛选，只保留至少 80 分的班级。"][mode]+
      `<strong>${rows.filter(r=>r.keep).map(r=>r===rows[0]?"一班":"二班").join("、")}入选</strong>`,
    note:["两班各有两人。二班用 55 加 85 再除以 2，平均分为 70。",
      "WHERE 在分组前执行。二班的 55 分被排除，85 分成为唯一参与计算的成绩。",
      "HAVING 在分组后执行。二班的 55 分仍要算进去，均分 70，整组被排除。"][mode]
  };
}
function countView(mode) {
  const lines=[["甲",101],["甲",102],["乙",103],["丙",null]];
  const include=([,loan])=>mode===0||loan!==null;
  return {
    heading:"学生与借阅　<small>左连接后</small>",options:["COUNT(*)","COUNT(借阅编号)"],
    body:`<table><thead><tr><th>学生</th><th>借阅编号</th><th>计入</th></tr></thead><tbody>${lines.map(line=>`<tr><td>${line[0]}</td><td>${line[1]??"NULL"}</td><td>${include(line)?"是":"否"}</td></tr>`).join("")}</tbody></table>`,
    output:`<div class="lab-between">查询结果 <b>${lines.filter(include).length}</b></div>`,
    note:mode===0?"甲匹配两条，乙一条，丙一条都没有。左连接仍为丙保留一行。":"只统计右表中有借阅编号的行。丙的那行仍在连接结果里，但不参与这次计数。"
  };
}
function expenseView(mode) {
  const expenses=[["交通",12],["餐饮",25],["交通",8],["购物",19],["交通",16]];
  const selected=expenses.filter(([label])=>label==="交通");
  const value=mode===0?selected.length:selected.reduce((v,[,n])=>v+n,0);
  return {
    heading:"本周开销　<small>按类别统计</small>",options:["统计笔数","合计金额"],
    body:`<table><thead><tr><th>行</th><th>A · 类别</th><th>B · 金额</th></tr></thead><tbody>${expenses.map(([label,n],i)=>`<tr class="${label==='交通'?'lab-match':''}"><th>${i+2}</th><td>${label}</td><td>${n}</td></tr>`).join("")}</tbody></table>`,
    output:`<code>${mode===0?'=COUNTIF(A2:A6,"交通")':'=SUMIF(A2:A6,"交通",B2:B6)'}</code><strong>交通支出　${value} ${mode===0?"笔":"元"}</strong>`,
    note:mode===0?"第 2、4、6 行都是交通支出。每行只贡献 1，不看金额。":"第 2、4、6 行符合条件，取 B 列对应的 12、8 和 16 相加。"
  };
}

export const experiments={
  ...demoMeta,
  copy:["WPS 表格","切换引用方式，再点目标格，看看从 D3 复制过去的公式。",1],
  excel:["Excel 2016","切换引用方式，再点目标格，看看从 D3 复制过去的公式。",1],
  group:["SQL 分组筛选","切换筛选条件，观察二班的 55 分是否参与计算。",2],
  join:["SQL 连接查询","连接结果相同。切换计数对象，留意最后一行的空值。",0],
  sheet:["WPS 条件函数","同一张开销表，比较统计笔数与合计金额时用到的列。",0]
};

export function mountExperiment(container,id) {
  if(demoMeta[id])return mountDemo(container,id);
  const [,hint,initial]=experiments[id];
  let mode=initial,col=4,row=5;
  const view=()=>id==="group"?scoreView(mode):id==="join"?countView(mode):id==="sheet"?expenseView(mode):copyView(id,mode,col,row);
  container.innerHTML=`<p class="lab-hint">${hint}</p>
    <section class="ex-diagram ex-live" aria-label="互动示例">
      <div class="lab-between"><b class="lab-head"></b><button type="button" data-reset>重置</button></div>
      <div class="lab-choices" role="group" aria-label="切换条件">${view().options.map((name,i)=>`<button type="button" data-mode="${i}">${name}</button>`).join("")}</div>
      <div class="lab-body"></div>
      <div class="lab-output" role="status" aria-atomic="true"></div>
    </section><h3>为什么这样变？</h3><p class="lab-note"></p>`;
  const get=s=>container.querySelector(s);
  function draw() {
    const state=view();
    get(".lab-head").innerHTML=state.heading;
    container.querySelectorAll("[data-mode]").forEach(el=>el.setAttribute("aria-pressed",String(Number(el.dataset.mode)===mode)));
    get(".lab-body").innerHTML=state.body;
    get(".lab-output").innerHTML=state.output;
    get(".lab-note").textContent=state.note;
  }
  container.onclick=e=>{
    const target=e.target.closest("button");
    if(!target) return;
    const addr=target.dataset.cell;
    if(addr){ col=addr.charCodeAt(0)-65; row=Number(addr[1]); }
    else if(target.hasAttribute("data-reset")){ mode=initial;col=4;row=5; }
    else mode=Number(target.dataset.mode);
    draw();
    if(addr) get('[data-cell="'+addr+'"]').focus({preventScroll:true});
    // 小屏点选下方目标格时，给结果和返回栏留出空间。
    const output=get(".lab-output").getBoundingClientRect();
    const bar=document.querySelector(".ex-reader-actions");
    if(bar && matchMedia("(max-width:820px)").matches) {
      const limit=Math.min(innerHeight,bar.getBoundingClientRect().top)-12;
      if(output.bottom>limit)window.scrollBy({top:output.bottom-limit,behavior:"instant"});
    }
  };
  draw();
}
