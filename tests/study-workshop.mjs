import test from "node:test";
import assert from "node:assert/strict";
import {SqlEngine} from "../assets/js/lab/sql-runner.js";
import {gradeSql,sqlSpec} from "../assets/js/practical-sql.js";
import {queryChoices,scorePreview} from "../assets/js/room-preview.js";
import {officeSpec,gradeOffice} from "../assets/js/practical-office.js";
import {tasks} from "../assets/js/practical-data.js";
import {trainingSummary,updatePair,pairs} from "../assets/js/exam-bank.js";

test("含空值的名单、空名单和关联子查询遵循 SQL 三值逻辑",()=>{
  const db=new SqlEngine({tables:{},views:{}});
  const run=sql=>{
    const result=db.execute(sql);
    assert.equal(result.ok,true,sql+" "+result.error);
    return result.results[0].rows;
  };
  run("CREATE TABLE Stu(id INT)");
  run("CREATE TABLE Work(id INT)");
  run("INSERT INTO Stu VALUES(1),(2),(3),(NULL)");
  const pick=predicate=>run("SELECT s.id FROM Stu s WHERE "+predicate).flat();
  assert.deepEqual(pick("s.id NOT IN (SELECT id FROM Work)"),[1,2,3,null]);
  run("INSERT INTO Work VALUES(2),(NULL)");
  assert.deepEqual(pick("s.id NOT IN (SELECT id FROM Work)"),[]);
  assert.deepEqual(pick("s.id NOT IN (2, NULL)"),[]);
  assert.deepEqual(pick("NOT (s.id IN (2, NULL))"),[]);
  assert.deepEqual(pick("NOT (s.id IN (2,NULL) OR s.id=1)"),[]);
  assert.deepEqual(pick("NOT (s.id IN (2,NULL) AND s.id=1)"),[2,3]);
  assert.deepEqual(pick("s.id IN (2,NULL)"),[2]);
  assert.deepEqual(pick("s.id NOT IN (SELECT id FROM Work WHERE id IS NOT NULL)"),[1,3]);
  assert.deepEqual(pick("NOT EXISTS (SELECT 1 FROM Work w WHERE w.id=s.id)"),[1,3,null]);
});

test("未交和已交名单在两组样本上按学号判分",()=>{
  for(const v of [0,1]){
    const spec=sqlSpec("absent",v);
    assert.deepEqual(spec.expected,v?[[2]]:[[1],[3]]);
    assert.equal(gradeSql("absent",v,spec.answer).ok,true);
    assert.equal(gradeSql("absent",v,sqlSpec("absent",1-v).answer).ok,false);
  }
  assert.equal(gradeSql("absent",0,"SELECT s.id FROM Stu s WHERE s.id NOT IN (SELECT id FROM Work)").ok,false);
  assert.equal(gradeSql("absent",0,"SELECT id FROM Stu WHERE id NOT IN (SELECT id FROM Work WHERE id IS NOT NULL)").ok,true);
});

test("分组图表的四种组合分别对齐 SQL 结果，含相等边界",()=>{
  for(const v of [0,1]){
    const spec=sqlSpec("group",v),options=queryChoices("group",v,spec);
    assert.equal(options.length,4);
    assert.equal(spec.tables[0].rows.length,6);
    options.forEach(({text},i)=>{
      const data=gradeSql("group",v,text).data;
      assert.deepEqual(data.rows,scorePreview("group",v,spec.tables[0].rows,i).result,text);
    });
  }
});
