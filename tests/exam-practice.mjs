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
  assert.equal(new Set(tasks.map(t=>t.id)).size,14);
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
test("12 项 SQL 在两个样本判分，检查边界和误改其他行",()=>{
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
test("16 项办公实操按内容与操作判定，随预览更新",()=>{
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
