import "./study-workshop.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { areas,pairs,checkAnswer,updatePair,duePairs,examMatches,readProgress } from "../assets/js/exam-bank.js";
test("07 组有三门专业综合课、两项技能和三门公共课，链接确实存在",()=>{
  for(const [group,n] of [["专业综合课",3],["技能考核",2],["公共课",3]]) assert.equal(areas.filter(a=>a.group===group).length,n);
  assert.equal(new Set(areas.map(a=>a.id)).size,8);
  for(const a of areas){
    assert.ok(existsSync(a.link.split("?")[0]));
    assert.ok(pairs.filter(p=>p.area===a.id).length>=3);
  }
});
test("每组两个变式，正确答案可选，错选、漏选、空白不会通过",()=>{
  assert.equal(new Set(pairs.map(p=>p.id)).size,pairs.length);
  for(const p of pairs){
    assert.equal(p.questions.length,2);
    assert.ok(areas.find(a=>a.id===p.area));
    assert.notEqual(p.questions[0].text,p.questions[1].text);
    for(const q of p.questions){
      assert.ok(q.why && p.rule);
      assert.ok(checkAnswer(q,q.answers));
      assert.equal(checkAnswer(q,[""]),false);
      if(q.choices){
        assert.equal(new Set(q.choices).size,q.choices.length);
        assert.ok(q.answers.every(a=>q.choices.includes(a)));
        assert.ok(!checkAnswer(q,q.answers.slice(1)));
        for(const a of q.choices.filter(x=>!q.answers.includes(x))) assert.ok(!checkAnswer(q,[a]));
      }
    }
  }
  assert.equal(checkAnswer(pairs.find(p=>p.id==="group").questions[0],["  where  "]),true);
  assert.equal(checkAnswer(pairs.find(p=>p.id==="bits").questions[1],["２２.２５"]),true);
});
test("题型迁移，答错后需要答对变式才出列",()=>{
  let record=updatePair(null,0,false);
  assert.equal(duePairs({group:record}).length,1);
  record=updatePair(record,0,true);
  assert.equal(record.retry,1);
  record=updatePair(record,1,true);
  assert.equal(record.retry,null);
  assert.equal(duePairs({group:record}).length,0);
  assert.deepEqual(record.solved,[0,1]);
  assert.equal(updatePair(record,1,false).retry,0);
  assert.deepEqual(readProgress({getItem(){throw Error("quota");}}),{});
});
test("题目可按 SQL、WPS 与考点名检索",()=>{
  for(const word of ["SQL","WPS","指针","子网","进制","英语","极限","表单"]){
    const hits=examMatches(x=>x.includes(word));
    assert.ok(hits.length>0);
    for(const h of hits)assert.ok(pairs.some(p=>h.href==="study/exam.html#/"+p.area+"/"+p.id));
  }
});

import { totals } from "../assets/js/exam-bank.js";
import { lessonFor } from "../assets/js/exam-lessons.js";

test("每个考点均有可独立阅读的讲义、推导和易错条件",()=>{
  for (const id of ["database","office"]) assert.ok(pairs.filter(p=>p.area===id).length>=12);
  for (const p of pairs) {
    const note=lessonFor(p);
    assert.equal(note.length,4,p.id);
    assert.ok(note.every(x=>typeof x==="string" && x.trim()),p.id);
  }
});
test("变式再错后目标不改变，原题答对不能替代变式，重复作答按题去重",()=>{
  for (const first of [0,1]) {
    let row=updatePair(null,first,false);
    const tally=()=>totals([{id:"group"}],{group:row});
    assert.deepEqual(tally(),{done:1,passed:0,pending:1});
    row=updatePair(row,1-first,false);
    row=updatePair(row,first,true);
    assert.equal(row.retry,1-first);
    assert.deepEqual(tally(),{done:2,passed:1,pending:1});
    row=updatePair(row,1-first,true);
    assert.deepEqual(tally(),{done:2,passed:2,pending:0});
    assert.equal(row.tries,4);
  }
});
test("旧进度继续计数，未知字段保留，损坏数据触发警告",()=>{
  const legacy={group:{solved:[0],tries:2,last:1,retry:0,extra:"keep"}};
  const data=readProgress({getItem:()=>JSON.stringify(legacy)});
  assert.deepEqual(totals(pairs,data),{done:2,passed:1,pending:1});
  assert.equal(updatePair(data.group,0,true).extra,"keep");
  for(const malformed of ["{","[]",'{"group":{"solved":12}}']){
    let warned=false;
    assert.deepEqual(readProgress({getItem:()=>malformed},()=>{warned=true;}),{});
    assert.equal(warned,true);
  }
});
test("按位移、连接行数与二进制位权独立计算两种问法",()=>{
  const keys=id=>pairs.find(p=>p.id===id).questions.map(q=>q.answers[0]);
  const move=text=>text.replace(/(\$?)([A-Z])(\$?)(\d+)/g,(_,c,x,r,y)=>
    c+String.fromCharCode(x.charCodeAt(0)+(c?0:1))+r+(Number(y)+(r?0:2)));
  assert.deepEqual(keys("copy"),["=B3*C2","=$B3*C$2"].map(move));
  assert.deepEqual(keys("excel"),["=B3*C3","=$B3*C$3"].map(move));
  const rows=[1,2].flatMap(id=>{
    const matches=[1,1].filter(s=>s===id);
    return matches.length?matches:[null];
  });
  assert.deepEqual(keys("join"),[rows.length,rows.filter(x=>x!==null).length].map(String));
  assert.deepEqual(keys("bits"),[0b10110,0b1011001/4].map(String));
});

import { makeDiagnosis, readDiagnosis, diagnosticKey } from "../assets/js/exam-bank.js";
import { copyExample, groupedExample } from "../assets/js/exam-interact.js";

test("八项诊断优先分组和引用，重练优先于默认项目，不改写原记录",()=>{
  const initial=makeDiagnosis({});
  assert.deepEqual(initial.plan.map(q=>q.id),["divide","subnet","group","paths","copy","excel","limit","clause"]);
  const saved={join:{retry:1,solved:[],tries:1},sheet:{retry:0,solved:[1],tries:3}};
  const data=makeDiagnosis(saved);
  assert.deepEqual(data.plan[2],{id:"join",v:1});
  assert.deepEqual(data.plan[4],{id:"sheet",v:0});
  assert.deepEqual(saved.join,{retry:1,solved:[],tries:1});
  data.scores.push(false,true);
  const restored=readDiagnosis({getItem(k){assert.equal(k,diagnosticKey);return JSON.stringify(data);}});
  assert.deepEqual(restored,data);
});
test("诊断进度损坏、项目错位或题号异常时安全忽略",()=>{
  const data=makeDiagnosis({});
  const read=value=>readDiagnosis({getItem(){return JSON.stringify(value)}});
  assert.equal(readDiagnosis({getItem(){throw Error("unavailable")}}),null);
  assert.equal(read({...data,plan:data.plan.slice(1)}),null);
  assert.equal(read({...data,scores:[true,"true"]}),null);
  assert.equal(read({...data,scores:Array(9).fill(false)}),null);
  assert.equal(read({...data,plan:data.plan.slice().reverse()}),null);
  data.plan[0].v=2;
  assert.equal(read(data),null);
});
test("两种公式、三种引用及八个目标格的 48 种复制结果",()=>{
  for(const r of [2,3])for(const m of [0,1,2])for(let x=0;x<=2;x++)for(let y=0;y<=2;y++){
    if(x===0&&y===0)continue;
    const actual=copyExample(r,m,3+x,3+y);
    const from=["=B3*C"+r,"=$B3*C$"+r,"=$B$3*$C$"+r][m];
    const expected=from.replace(/(\$?)([A-Z])(\$?)(\d+)/g,(_,lc,c,lr,n)=>
      lc+String.fromCharCode(c.charCodeAt(0)+(lc?0:x))+lr+(Number(n)+(lr?0:y)));
    assert.equal(actual.from,from);
    assert.equal(actual.to,expected);
    assert.equal(actual.target,"DEF"[x]+(3+y));
  }
});
test("WHERE 限制输入行，HAVING 保留组内原分数",()=>{
  assert.deepEqual(groupedExample(0).map(r=>r.avg),[80,70]);
  assert.deepEqual(groupedExample(1)[1],{values:[85],avg:85,keep:true});
  assert.deepEqual(groupedExample(2)[1],{values:[55,85],avg:70,keep:false});
  assert.equal(groupedExample(2)[0].keep,true);
});
test("分类汇总、图表、文件组、视图、触发器和分组结果均有两道可检索练习",()=>{
  for(const id of ["subtotal","chart","sortrows","filegroup","viewedit","triggerrows","scoremean"]){
    const pair=pairs.find(p=>p.id===id);
    assert.ok(examMatches(text=>text===pair.title).some(e=>e.href.endsWith("/"+id)));
    assert.equal(pair.questions.length,2);
    assert.ok(pair.questions.every(q=>q.why.length>15));
  }
  const [a,b]=pairs.find(p=>p.id==="scoremean").questions;
  assert.ok(checkAnswer(a,["1"]));assert.ok(checkAnswer(b,["0"]));
});

import { reportKey } from "../assets/js/exam-bank.js";
test("仅在答完八项后保存可复盘的首次答题报告",()=>{
  const data=makeDiagnosis({});
  const storage={getItem(k){assert.equal(k,reportKey);return JSON.stringify(data)}};
  assert.equal(readDiagnosis(storage,reportKey),null);
  data.scores=[false,true,false,true,true,true,true,true];
  const report=readDiagnosis(storage,reportKey);
  assert.equal(report.scores.filter(Boolean).length,6);
  assert.deepEqual(report.plan,data.plan);
});

import {readFileSync as readHandout} from "node:fs";
import {tasks, readTasks, pendingTasks, practicalMatches} from "../assets/js/practical-data.js";
import {sqlSpec, gradeSql} from "../assets/js/practical-sql.js";
import {officeSpec, gradeOffice, officePreview, fillFormula} from "../assets/js/practical-office.js";
import {demoMeta, computeDemo} from "../assets/js/lesson-demos.js";

test("每个实操任务都有讲义、可检索的条件和两个练习目标",()=>{
  assert.equal(new Set(tasks.map(t=>t.id)).size,19);
  assert.equal(tasks.length,19);
  for(const task of tasks){
    assert.ok(pairs.find(p=>p.id===task.topic&&p.area===task.area));
    assert.ok(practicalMatches(x=>x.includes(task.other)).some(r=>r.href.endsWith("/"+task.id)));
    assert.notEqual(task.title,task.other);
  }
  const wrong=updatePair(null,0,false);
  assert.equal(pendingTasks({sum:wrong}).length,1);
  assert.equal(updatePair(wrong,0,true).retry,1);
  assert.equal(updatePair(wrong,1,false).retry,1);
  assert.equal(pendingTasks({sum:updatePair(wrong,1,true)}).length,0);
  let warning=false;
  assert.deepEqual(readTasks({getItem:()=>'{"sum":null}'},()=>warning=true),{});
  assert.ok(warning);
});
test("14 项 SQL 在两个样本判分，检查边界和误改其他行",()=>{
  for(const {id} of tasks.filter(t=>t.area==="database"))for(const v of [0,1]){
    const spec=sqlSpec(id,v);
    assert.equal(gradeSql(id,v,spec.answer+";").ok,true,id+v);
    assert.equal(gradeSql(id,v,sqlSpec(id,1-v).answer).ok,false,id+v);
    assert.equal(gradeSql(id,v,spec.answer+"; SELECT 1").ok,false);
  }
  for (const [id,v,from,to] of [["above",0,">",">="],["above",1,"<","<="],["join",0,"COUNT(l.lid)","COUNT(*)"],["update",1,"<5","<=5"],["group",0,">=80",">80"],["group",1,">=60",">60"],["create",0,"PRIMARY KEY",""],["view",0,">=60",">60"]]){
    assert.equal(gradeSql(id,v,sqlSpec(id,v).answer.replace(from,to)).ok,false,id+v);
  }
  assert.equal(gradeSql("update",0,"UPDATE Book SET stock=12").ok,false);
  assert.deepEqual(gradeSql("join",0,sqlSpec("join",0).answer).data.rows,[[1,2],[2,1],[3,0]]);
});
test("24 项办公实操按内容与操作判定，随预览更新",()=>{
  for(const {id} of tasks.filter(t=>t.area==="office"))for(const v of [0,1]){
    const spec=officeSpec(id,v);
    const state={values:spec.target||[],toc:spec.target,text:spec.answer,filled:true};
    assert.equal(gradeOffice(id,v,state).ok,true,id+v);
    assert.equal(gradeOffice(id,1-v,state).ok,false,id+v);
    if(id==="page")assert.deepEqual(officePreview(id,v,state).pages.map(p=>p.landscape),v?[true,false,false]:[false,true,false]);
    if(id==="sort")assert.equal(officePreview(id,v,state).rows.map(r=>r[0]).join(""),v?"BDAC":"BCDA");
    if(id==="sum")assert.equal(officePreview(id,v,state).value,v?1:20);
    if(id==="outline")assert.equal(gradeOffice(id,v,{...state,toc:[]}).ok,false);
    if(id==="logo")assert.deepEqual(officePreview(id,v,state).slides.map(p=>p.logo),v?[1,0,0]:[2,2,2]);
    if(id==="total")assert.ok(officePreview(id,v,state).rows.some(([name,n])=>name==="交通 小计"&&n===(v?2:20)));
  }
  assert.deepEqual(fillFormula("=A2*C$1",0).map(x=>x.formula),["=A2*C$1","=A3*C$1","=A4*C$1"]);
  assert.deepEqual(fillFormula("=A2*$A1",1).map(x=>x.formula),["=A2*$A1","=B2*$A1","=C2*$A1"]);
  assert.deepEqual(fillFormula("=A2*$C$1",0).map(x=>x.value),[40,72,96]);
  assert.deepEqual(fillFormula("=A2*$A1",1).map(x=>x.value),[110,220,330]);
  assert.equal(gradeOffice("fill",0,{text:"=A2*C1",filled:true}).ok,false);
  assert.equal(gradeOffice("sum",0,{text:"=20"}).ok,false);
});
test("六科旧卡均有原例题、解析与易错点，新交互切换后有实际变化",()=>{
  const cards=Object.values(JSON.parse(readHandout("data/topic-cards.json","utf8")).cards);
  assert.equal(new Set(cards.map(c=>c.subject_id)).size,6);
  assert.ok(cards.every(c=>c.example.q&&c.example.a&&c.pitfalls[0]));
  for (const id of Object.keys(demoMeta)){
    const value=id==="subnet"?27:2;
    const a=computeDemo(id,0,value),b=computeDemo(id,1,value);
    assert.notDeepEqual(a,b,id);
    assert.doesNotMatch(a.concat(b).join(" "),/undefined|NaN/,id);
  }
});

import {sqlListing, sqlMistake,queryFeedback} from "../assets/js/room-sql.js";
import {changeReference,formulaPaint} from "../assets/js/room-office.js";
import {keyEdit} from "../assets/js/room-input.js";
import {subnetBounds,visuals} from "../assets/js/room-lessons.js";

test("SQL 边界反馈定位到实际行和运算符，区分当前样本与第二组",()=>{
  const cases=[
    ["group",0,">=80",">80",">",false],
    ["group",1,">=60",">60",">",true],
    ["join",0,"COUNT(l.lid)","COUNT(*)","*",false],
    ["join",1,"IS NULL","= NULL","=",false],
    ["above",0,"> (SELECT",">= (SELECT",">=",true],
    ["update",1,"stock<5","stock<=5","<=",true],
    ["view",1,"score<60","score<=60","<=",true]
  ];
  for(const [id,v,from,to,marker,second] of cases){
    const spec=sqlSpec(id,v);
    const text=spec.answer.replace(from,to).replace(/\b(WHERE|GROUP BY|HAVING)\b/g,"\n$1");
    const result=gradeSql(id,v,text);
    assert.equal(result.ok,false,id);
    assert.equal(!!result.secondFailed,second,id);
    const issue=sqlMistake(id,v,text,result);
    assert.ok(issue,id);
    assert.equal(text.split("\n")[issue.line].slice(issue.start,issue.end),marker);
    const report=queryFeedback(id,v,spec,text,result);
    assert.equal(report.includes("当前样表通过了"),second,id);
    assert.match(report,/<mark>.+?<\/mark>/);
    assert.equal(sqlMistake(id,v,text,{ok:true}),null);
  }
  const wrong="SELECT cls, AVG(score)\nFROM Exam\nGROUP BY cls\nWHERE AVG(score)>=80";
  assert.equal(sqlMistake("group",0,wrong,gradeSql("group",0,wrong)).line,3);
});
test("SQL 和公式着色不解释输入中的标签，空行保留行号",()=>{
  const sql=sqlListing('SELECT "<x>"\n\n-- &\n');
  assert.doesNotMatch(sql,/<x>/);
  assert.equal((sql.match(/class="sql-line"/g)||[]).length,4);
  assert.match(sql,/&amp;/);
  const painted=formulaPaint('=A2*C$1 <img>',0);
  assert.match(painted,/ref-price/);assert.match(painted,/ref-factor/);
  assert.doesNotMatch(painted,/<img>/);
  assert.match(formulaPaint('=SUMIF(A2:A5,"交通",B2:B5)',0),/<wbr><span class="ref-text">&quot;交通&quot;<\/span>,<wbr>/);
});
test("借阅计数快捷键改完开头仍能直接在语句末尾分组",()=>{
  const spec=sqlSpec("join",0);
  for(const text of [spec.start,spec.start.replace("COUNT(*)","count ( * )")]){
    const edit=keyEdit(text,text.length,text.length,spec.keys[0]);
    const out=text.slice(0,edit.from)+edit.token+text.slice(edit.to);
    assert.equal(edit.caret,out.length);
    assert.equal(gradeSql("join",0,out+spec.keys[1]).ok,true);
  }
});
test("填充柄停在中间只显示两格，锁行和锁列分别影响垂直和水平位移",()=>{
  for(const [v,text,want,seq] of [
    [0,"=A2*C1",["C1","C$1","$C1","$C$1"],[40,72,96]],
    [1,"=A2*A1",["A1","A$1","$A1","$A$1"],[110,220,330]]
  ]){
    const refs=[0,1,2,3].map(m=>changeReference(text,text.length,m,v));
    assert.deepEqual(refs.map(r=>r.address),want);
    const r=refs[v?2:1],correct=text.slice(0,r.from)+r.address;
    assert.equal(changeReference(correct,3,3,v).address,"$A$2");
    const state={text:correct,filled:false,extent:1};
    const mid=officePreview("fill",v,state);
    assert.deepEqual(mid.values,[...seq.slice(0,2),"…"]);
    assert.equal(mid.copies.length,2);
    assert.equal(gradeOffice("fill",v,state).ok,false);
    assert.equal(gradeOffice("fill",v,{...state,filled:true}).ok,true);
    assert.match(gradeOffice("fill",v,{text,filled:true}).message,v?/B3 的公式 =B2\*B1/:/B3 的公式 =A3\*C2/);
  }
  assert.equal(changeReference("=",1,1,0),null);
});
test("条件函数区分引号内空格和误打误撞的结果",()=>{
  assert.equal(gradeOffice("sum",0,{text:' = SUMIF (A2:A5, “交通”, B2:B5 )'}).ok,true);
  assert.equal(gradeOffice("sum",0,{text:'=SUMIF(A2:A5,"交 通",B2:B5)'}).ok,false);
  assert.match(gradeOffice("sum",1,{text:'=COUNTIF(A2:A5,"购物")'}).message,/碰巧相同/);
});
test("图解核对负上限、位权、各前缀的地址范围和每轮跳转",()=>{
  const integral=visuals.calculus.view(1,-2);
  assert.equal(integral.summary,"定积分 -8");
  assert.match(integral.note,/面积是 8/);
  assert.equal(visuals.calculus.view(0,1.5).summary,"切线斜率 9");
  for(let n=0;n<=31;n++)assert.ok(visuals.bits.view(1,n).summary.endsWith("= "+(n+.25)));
  for(let n=24;n<=30;n++){
    const {size,start,end}=subnetBounds(n);
    assert.equal(end-start+1,2**(32-n));assert.equal(start%size,0);
    assert.ok(start<142&&end>142);
  }
  assert.deepEqual(subnetBounds(27),{size:32,start:128,end:159});
  for(let n=1;n<=6;n++){
    assert.equal(visuals.loop.view(0,n).summary,"s = "+(21-n));
    assert.equal(visuals.loop.view(1,n).summary,"s = "+(n*(n-1)/2));
  }
});

test("及格变式通过后显示实际参与的分数，并保留语句原始输出",()=>{
  const spec=sqlSpec("group",1);
  const result=gradeSql("group",1,spec.answer);
  const view=queryFeedback("group",1,spec,spec.answer,result);
  assert.match(view,/参与计算的成绩/);
  assert.match(view,/<td>A<\/td><td>90、70<\/td>/);
  assert.match(view,/<td>B<\/td><td>85<\/td>/);
  assert.match(view,/查看查询输出/);
});

import * as sqlRoom from "../assets/js/room-sql.js";
import * as officeRoom from "../assets/js/room-office.js";
import * as examBank from "../assets/js/exam-bank.js";
import {experiments} from "../assets/js/exam-interact.js";
test("借阅关系从样表计算。未匹配的学生也有一行，计数时区分空值与星号",()=>{
  assert.equal(typeof sqlRoom.joinRows,"function");
  for(const hidden of [false,true]){
    const {tables:[students,loans]}=sqlSpec("join",0,hidden);
    const map=sqlRoom.joinRows(students.rows,loans.rows);
    assert.deepEqual(map.map(x=>[x.sid,x.lids.length]),sqlSpec("join",0,hidden).expected);
    assert.deepEqual(map.filter(x=>!x.lids.length).map(x=>[x.sid]),sqlSpec("join",1,hidden).expected);
    assert.equal(map[0].rows,hidden?1:2);
  }
  assert.deepEqual(sqlRoom.joinRows([[40],[5]],[[0,40],[null,40]]),[{sid:40,lids:[0],rows:2},{sid:5,lids:[],rows:1}]);
});
test("点选 SQL 条件时能生成可运行的练习，手写内容必须保留",()=>{
  assert.equal(typeof sqlRoom.queryChoices,"function");
  for(const t of tasks.filter(t=>t.area==="database"))for(const v of [0,1]){
    const spec=sqlSpec(t.id,v),choices=sqlRoom.queryChoices(t.id,v,spec);
    assert.ok(choices.length>=2);
    const answers=choices.map(x=>gradeSql(t.id,v,x.text));
    assert.equal(answers.filter(x=>x.ok).length,1,t.id+v);
    assert.equal(sqlRoom.chooseQuery(t.id,v,spec,"SELECT 123 FROM OtherTable",0),null);
    for(const [i,choice] of choices.entries()){
      assert.equal(sqlRoom.chooseQuery(t.id,v,spec,spec.start,i),choice.text);
      assert.equal(sqlRoom.chooseQuery(t.id,v,spec,choices[0].text,i),choice.text);
    }
  }
});
test("左连接按学号对照，指出计数对象和错行，不把漏行标为 0",()=>{
  const query="SELECT s.sid, COUNT(s.sid) FROM Student s LEFT JOIN Loan l ON s.sid=l.sid GROUP BY s.sid";
  const result=gradeSql("join",0,query);
  assert.equal(result.ok,false);
  const markup=queryFeedback("join",0,sqlSpec("join",0),query,result);
  assert.match(markup,/目标次数/);assert.match(markup,/学号 3/);
  assert.match(markup,/COUNT\(s.sid\)/);assert.match(markup,/NULL/);
  const missing={...result,data:{columns:["sid","n"],rows:[[2,1],[1,2]]}};
  assert.match(queryFeedback("join",0,sqlSpec("join",0),query,missing),/漏选/);
});
test("表格区分空白引用、文本与循环引用，锁行列不丢掉原有填充范围",()=>{
  for(const [v,formula,values,addr] of [[0,"=A2*C1",[40,0,0],"C2"],[1,"=A2*A1",[110,0,0],"B1"]]){
    const draft={text:formula,extent:2,filled:true};
    assert.deepEqual(officePreview("fill",v,draft).values,values);
    assert.match(gradeOffice("fill",v,draft).message,new RegExp("空白的 "+addr));
    assert.equal(gradeOffice("fill",v,draft).ok,false);
    assert.equal(gradeOffice("fill",v,{...draft,text:v?"=A2*$A$1":"=A2*$C$1"}).ok,true);
  }
  assert.equal(fillFormula("=A1*C1",0)[0].value,null);
  assert.equal(fillFormula("=A2*B2",0)[0].value,null);
  assert.equal(officeRoom.officeEditor("fill",0,officeSpec("fill",0)).includes("data-fill-range"),true);
});
test("办公操作可以点选函数与类别，也可以修改原始公式。保留手写的锁定方式",()=>{
  assert.equal(typeof officeRoom.expenseEdit,"function");
  const s='=SUMIF($A$2:$A$5,"交通",$B$2:$B$5)';
  assert.equal(officeRoom.expenseEdit(s,"category","餐饮"),'=SUMIF($A$2:$A$5,"餐饮",$B$2:$B$5)');
  assert.equal(officeRoom.expenseEdit(s,"fn","COUNTIF"),'=COUNTIF($A$2:$A$5,"交通")');
  assert.equal(officeRoom.expenseEdit("=SUMIF(A1","category","餐饮"),null);
  for(const id of ["page","outline","logo","motion","sort","total"]){
    const spec=officeSpec(id,0),html=officeRoom.officeEditor(id,0,spec);
    for(const [i] of spec.fields.entries())assert.ok(html.includes('data-choice="'+i+'"'),id);
  }
});
test("复制讲义能分别锁 B 列和第 2 行，原本的相对、绝对引用仍可用",()=>{
  for(const [col,row,want] of [[false,false,"=C5*D4"],[true,false,"=$B5*D4"],[false,true,"=C5*D$2"],[true,true,"=$B5*D$2"]])
    assert.equal(copyExample(2,1,4,5,{col,row}).to,want);
  assert.equal(copyExample(2,2,4,5).to,"=$B$3*$C$2");
  for(const pair of pairs)assert.ok(experiments[pair.id],pair.id);
  assert.match(visuals.join.view(1).body,/学号 3/);
  assert.match(visuals.join.view(1).body,/data-link-count/);
});
test("首页汇总分开计算答题和实操，重练入口展示实际的变式，不混用同名记录",()=>{
  assert.equal(typeof examBank.trainingSummary,"function");
  const progress={join:updatePair(null,0,true)},practice={join:updatePair(null,0,false)};
  const snap=JSON.stringify([progress,practice]);
  const r=examBank.trainingSummary(progress,practice);
  assert.deepEqual([r.done,r.passed,r.pending,r.goal],[2,1,1,156]);
  assert.equal(r.next.href,"#/task/join");assert.match(r.next.title,/未借/);
  assert.equal(snap,JSON.stringify([progress,practice]));
  const fixed=updatePair(practice.join,0,true);
  assert.equal(examBank.trainingSummary(progress,{join:fixed}).pending,1);
  assert.equal(examBank.trainingSummary(progress,{join:updatePair(fixed,1,true)}).pending,0);
});
test("七版科目图标、样表组件和配色随专项缓存，不依赖远程图片",()=>{
  const offline=readHandout(new URL("../assets/js/exam.js",import.meta.url),"utf8");
  for(const file of ["assets/visuals/subject-glass.webp","assets/js/room-preview.js","assets/js/room-spreadsheet.js","assets/css/room-glass.css","assets/css/room-visual.css","assets/css/room-desk.css","assets/css/room-dark.css"]){
    assert.ok(offline.includes(file),file);
    assert.ok(existsSync(new URL("../"+file,import.meta.url)));
  }
});

import * as conditionLab from "../assets/js/room-preview.js";
test("临界数据的分组、均分与视图图解和两次判分一致，空组不产生 NaN",()=>{
  assert.equal(typeof conditionLab.scorePreview,"function");
  for(const id of ["group","above","view"])for(const v of [0,1])for(const edge of [false,true]){
    const spec=sqlSpec(id,v,edge),rows=spec.tables[0].rows;
    const options=conditionLab.queryChoices(id,v,spec),sample=JSON.stringify(rows);
    assert.match(conditionLab.previewShell(id,v,spec),/data-edge/);
    for(const [choice,entry] of options.entries()){
      const snap=conditionLab.scorePreview(id,v,rows,choice);
      const valid=gradeSql(id,v,entry.text).ok;
      if(valid)assert.deepEqual(snap.result,spec.expected);
      else if(edge)assert.notDeepEqual(snap.result,spec.expected);
      assert.doesNotMatch(snap.html,/NaN|undefined|Infinity/);
      if(edge&&id==="above")assert.match(snap.html,/11 号/);
    }
    assert.equal(JSON.stringify(rows),sample);
  }
  const rows=sqlSpec("above",0,true).tables[0].rows;
  assert.equal(conditionLab.scorePreview("above",0,rows,0).result.some(x=>x[0]===11),false);
  assert.equal(conditionLab.scorePreview("above",0,rows,2).result.some(x=>x[0]===11),true);
  assert.match(conditionLab.scorePreview("group",1,rows,0).html,/无记录/);
});

test("首页的每个专项入口在脚本加载前都有对应的静态锚点",()=>{
  const page=name=>readHandout(new URL("../"+name,import.meta.url),"utf8");
  const routes=new Set([...page("index.html").matchAll(/href=["']study\/exam\.html#(\/[^"']+)["']/g)].map(m=>m[1]));
  const targets=new Set([...page("study/exam.html").matchAll(/\sid=["']([^"']+)["']/g)].map(m=>m[1]));
  assert.ok(routes.size>0);
  assert.deepEqual([...routes].filter(id=>!targets.has(id)),[]);
});
