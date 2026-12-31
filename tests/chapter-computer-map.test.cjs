'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=file=>fs.readFileSync(path.join(__dirname,'../study/qike',file),'utf8');
const ctx={};ctx.window=ctx;
for(const file of ['library','course','computer-data','computer-records','computer-map'])
 vm.runInNewContext(read(file+'.js'),ctx,{filename:file+'.js'});
const {QikeCBMap:{groups,points},QikeCBData:d,LIBRARY,COURSE,QikeCBRecords:R}=ctx;
const ids=Array.from(groups).flatMap(([,list])=>Array.from(list));
const keys=id=>Array.from(points[id]).flatMap(row=>Array.from(row.slice(3)));
const sorted=a=>Array.from(a).sort((a,b)=>a-b);
test('计基目录涵盖教材的每一课且不改变课号或课内先修顺序',()=>{
 const units=COURSE.units.filter(u=>u.subject==='computer_basics');
 assert.deepEqual(sorted(ids),sorted(units.map(u=>u.id)));
 assert.deepEqual(sorted(ids),sorted(Object.keys(points).map(Number)));
 assert.deepEqual(Array.from(d.order),Array.from(units,u=>u.id));
 assert.equal(new Set(ids).size,12);
 assert.equal(ids[0],36);
 for(const u of units){
  if(u.pre)assert.ok(ids.indexOf(u.pre)<ids.indexOf(u.id));
  assert.equal(d.units[u.id].title,u.title);
 }
 assert.ok(ids.indexOf(43)<ids.indexOf(42),'先保留编号，再合并名单');
});
test('每个自查问题都有核对依据和可用材料，跳转不越出课程范围',()=>{
 const labels=new Set();let count=0;
 for(const id of ids){
  const unit=d.units[id];
  for(const [name,question,answer,...links] of points[id]){
   assert.ok(name&&question.endsWith('？')&&answer.length>=15&&links.length);
   assert.ok(!labels.has(id+name));labels.add(id+name);count++;
   assert.equal(links.length,new Set(links).size);
   for(const key of links){
    if(key==='book'||key==='lab')continue;
    if(key.startsWith('cb.')){assert.equal(d.topics[key].lesson,id);assert.ok(unit.topics.includes(key));continue}
    if(key.includes(':')){assert.ok(LIBRARY.items[key]);assert.ok(unit.more.includes(key));continue}
    const target=R.entries.get(key);
    assert.ok(target,'missing '+key);
    assert.ok(target.mode==='office'?unit.tasks.includes(target.task):unit.topics.includes(target.topic),id+' → '+key);
   }
  }
 }
 assert.equal(count,52);
});
test('17 节讲义各有一个主入口，跨课引用不占用其他章节的考点',()=>{
 const assigned=ids.flatMap(keys).filter(k=>k.startsWith('cb.'));
 assert.equal(assigned.length,17);
 assert.deepEqual(assigned.sort(),Object.keys(d.topics).sort());
 for(const [id,key] of [[35,'cb.ch1.14'],[36,'cb.ppt.52'],[41,'cb.ch1.12'],[43,'cb.excel.44'],[44,'cb.ppt.55']]){
  assert.ok(!keys(id).includes(key));assert.ok(d.units[id].topics.includes(key));
 }
 assert.ok(keys(35).includes('act:signed'));
 assert.ok(keys(37).includes('o.page.0'));
 assert.ok(keys(38).includes('a22'));
 assert.ok(keys(39).includes('a23'));
 assert.ok(keys(40).includes('p31'));
});
test('计算、复制和边界数可独立复算，链接保留原草稿键',()=>{
 const answer=(n,i)=>points[n][i-1][2];
 assert.ok(answer(34,3).replace(/,/g,'').includes(String(800*600*24/8)));
 assert.ok(answer(35,1).includes(String(5+1/4)));
 assert.ok(answer(35,2).includes(String(parseInt('11111111',2))));
 assert.ok(answer(35,3).includes('−'+(2**8-parseInt('11111111',2))));
 const moved='=$B'+(3+5-3)+'*'+String.fromCharCode('C'.charCodeAt(0)+1)+'$2';
 assert.ok(answer(38,4).includes(moved));
 assert.ok(answer(38,5).includes('C3>=60'));
 assert.equal(R.key(R.entries.get('a22')),'drafts/38/ws-origin.a22');
 assert.equal(R.key(R.entries.get('a23')),'drafts/39/ws-origin.a23');
 assert.ok(!/localStorage|sessionStorage|indexedDB|fetch\(/.test(read('computer-map.js')));
});

test('缺页和空标题只使用标注过的补充，表格命令与课堂练习一致',()=>{
 const notes=ctx.QikeCBMap.hardware;
 const rows=d.topics['cb.ch1.14'].doc[1].slice(1);
 const empty=Array.from(rows).filter(a=>a.length===2).map(a=>a[1]);
 assert.deepEqual(Object.keys(notes),empty);
 assert.match(notes['六、两个连接'],/待核对/);
 const ops=Array.from(d.ops.slice(0,7));
 assert.deepEqual(ops.map(t=>t.id),['v1','v2','v3','v4','v5','v6','v7']);
 assert.ok(ops.every(t=>t.topic==='cb.excel.42'&&R.entries.get(t.id).mode==='excel'));
 assert.match(d.topics['cb.excel.42'].recap[0],/工作表/);
});
test('考点数据先于页面加载，原站和课堂可进入同一目录',()=>{
 const html=read('index.html');
 assert.ok(html.indexOf('src="computer-map.js"')>0);
 assert.ok(html.indexOf('src="computer-map.js"')<html.indexOf('src="computer.js"'));
 for(const file of ['sunny.js','../../jsj/index.html','../../assets/js/atlas-courses.js','../../assets/js/shell/subject.js'])assert.ok(read(file).includes('#/computer'));
});
