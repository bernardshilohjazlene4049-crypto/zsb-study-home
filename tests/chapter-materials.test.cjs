'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const dir = 'study/originals/';
const sandbox = {};
sandbox.window = sandbox;
for (const file of ['qike/computer-data', 'qike/computer-records', 'qike/chapter-originals', 'originals/catalog']) {
  vm.runInNewContext(read('study/' + file + '.js'), sandbox, {timeout: 3000});
}
const {QikeCBData: cb, QikeCBRecords: records, QikeOriginals: ui, StudyOriginals: index} = sandbox;
const original = value => {
  const target = path.resolve(root, dir, value.split(/[?#]/)[0]);
  assert.ok(target.startsWith(root + path.sep), value);
  assert.ok(fs.statSync(target).isFile(), value);
  return target;
};
const unique = list => assert.equal(new Set(list).size, list.length);
const course = JSON.parse(read('study/qike/course.js').split('window.COURSE=')[1].trim().replace(/;$/, ''));

test('68 课中只在有原材料的 37 课设置入口，且课号、章节及方向正确', () => {
  assert.equal(course.units.length, 68);
  const expected = new Set(index.order);
  for (const [start, last] of [[58, 67], [70, 77], [80, 86]]) {
    for (let i = start; i <= last; i++) expected.add(i);
  }
  assert.equal(expected.size, 37);
  for (const unit of course.units) {
    const material = ui.lessonLinks(unit.id);
    if (!expected.delete(unit.id)) {
      assert.equal(material.length, 0, unit.title);
      continue;
    }
    const prefix = unit.id < 58 ? 'course/lesson-' : unit.id < 70 ? 'sql/' : unit.id < 80 ? 'net/' : 'web/';
    assert.equal(material[0].fragment, prefix + unit.id, unit.title);
    assert.equal(index.course[unit.id].title, unit.title);
  }
  assert.equal(expected.size, 0);
  assert.equal(Object.keys(index.topics).length, 17);
  for (const chapter of Object.values(index.topics)) {
    const [source, section] = chapter.original.split('#');
    const html = fs.readFileSync(original(source), 'utf8');
    assert.equal(html.split('id="' + section + '"').length, 2, section);
    assert.equal(chapter.lesson, cb.topics[chapter.id].lesson);
  }
});

test('每个纸题按钮上的题号和目标一致，4.5 主入口直达完整步骤题 23', () => {
  const entries = new Set();
  for (const item of Object.values(index.topics)) {
    for (const hit of ui.topicLinks(item.lesson, item.id)) {
      const m = hit.label.match(/纸笔题 (\d+(?:\.\d+)?)$/);
      if (m) {
        assert.ok(hit.fragment.endsWith('/' + m[1]), hit.label + ' -> ' + hit.fragment);
        entries.add(hit.fragment);
      }
      if (hit.fragment.startsWith('paper/')) assert.doesNotMatch(hit.label, /第20[3-6]题/);
    }
  }
  assert.equal(entries.size, 34);
  assert.equal(ui.topicLinks(39, 'cb.excel.45')[0].fragment, 'excel/23');
  for (const id of [40, 41]) {
    for (const hit of ui.lessonLinks(id)) assert.doesNotMatch(hit.label, /第20[3-6]题/);
  }
});

test('原操作表 31 行、177 步、16 个情境题与 26 道纸笔题按独立编号双向匹配', () => {
  const html = read('jsj/index.html');
  assert.equal(index.ops.length, 31);
  assert.equal(index.ops.reduce((n, row) => n + row.sequence.length, 0), 177);
  assert.equal(index.excel.length, 26);
  assert.equal(index.scenes.length, 16);
  const all = new Set(index.ops.map(x => x.id));
  const app = read(dir + 'excel.html');
  const body = JSON.parse(app.match(/^const JDATA=(.+);$/m)[1]);
  for (const [source, field] of [[index.ops, 'ops'], [index.excel, 'samples'], [index.scenes, 'scenes'], [index.paths, 'steps']]) {
    unique(source.map(x => x.id));
    assert.equal(source.length, cb[field].length);
    for (const x of source) {
      const ref = cb[field].find(t => t.id === x.id);
      assert.equal(ref.topic, index.topics[x.sec].id, x.id);
      if (x.op) assert.ok(all.has(x.op));
      const resource = ui.material(records.entries.get(x.id));
      const fragment = field === 'samples' ? 'excel/' + x.n : field === 'steps' ? 'steps/' + x.sec + '/' + x.id :
        field === 'ops' ? 'ops/' + x.n : 'sim/' + x.n;
      assert.equal(resource.fragment, fragment);
    }
  }
  for (const problem of index.excel) {
    original(problem.q);
    original(problem.a);
    const n = String(problem.n).padStart(2, '0');
    assert.ok(problem.q.endsWith('/q' + n + '.webp') && problem.a.endsWith('/a' + n + '.webp'));
    const pair = index.pages[problem.n];
    assert.ok(pair.q >= 1 && pair.q <= 12 && pair.a >= 1 && pair.a <= 6);
  }
  for (const op of index.ops) {
    assert.equal(html.split('id="op-' + op.n + '"').length, 2);
    assert.equal(html.split('href="../study/originals/index.html#ops/' + op.n + '"').length, 2);
    const item = body.qs.find(x => x.id === op.id);
    assert.deepEqual(item.steps.map(t => t.target), Array.from(op.sequence, t => t.target));
    assert.equal(ui.material(records.entries.get('q' + op.n)).fragment, 'ops/' + op.n);
  }
  assert.deepEqual(Array.from(index.ops.filter(o => o.n.startsWith('23')), x => x.id), ['v23','v23a','v23b']);
  assert.equal(index.excel.find(x => x.n === 4).op, 'v23a');
  assert.equal(index.excel.find(x => x.n === 5).op, 'v23b');
  assert.equal(index.excel.find(x => x.n === 23).op, 'v23');
});

test('练习表第 2 行只显示原题字段，不把学生成绩当成文具销量', () => {
  const classroom = {};
  vm.runInNewContext(read('study/qike/computer-excel.js'), {window: classroom}, {timeout: 3000});
  for (const html of [classroom.QikeExcelDoc, read(dir + 'excel.html')]) {
    const subset = html.slice(html.indexOf('function withTitle()'), html.indexOf('function loadSteps('));
    const fixtures = vm.runInNewContext(subset + '\nSHEETOV', {base: () => ({cells:{}})}, {timeout: 3000});
    for (const id of ['23', '23a', '23b']) {
      const fields = Object.entries(fixtures[id]().cells).filter(([key]) => key.startsWith('2,')).map(([, c]) => c.v);
      assert.deepEqual(fields, id === '23b' ? ['地区','铅笔','钢笔','圆珠笔'] : ['性别','计算机']);
    }
  }
});

test('整卷分值、PPT 原答与 35 条方法、Word 六项练习保持各自来源', () => {
  assert.equal(index.paths.length, 35);
  assert.equal(index.paper.length, 8);
  assert.equal(index.paper.filter(x => x.stem).length, 6);
  assert.equal(index.paper.reduce((n,x) => n + x.pt, 0), 30);
  assert.equal(index.obj.reduce((n,x) => n + x.pt, 0), 70);
  for (const x of index.paper) {
    assert.equal(x.unit, 40);
    for (const ref of x.refs) assert.ok(index.paths.some(t => t.n === ref && t.sec === x.sec), x.no);
  }
  assert.equal(index.word.length, 6);
  for (const x of index.word) {
    assert.equal(x.unit, 37);
    assert.equal(ui.material(records.entries.get(x.id)).fragment, 'word');
    assert.equal(x.link, '../../study/qike/index.html#/computer/37/' + x.id);
  }
});

test('网页、网络、SQL、原图和可下载资料均来自相应章节', () => {
  assert.equal(index.mods.length, 8);
  assert.equal(index.quiz.length, 16);
  assert.deepEqual(Array.from(index.mods.flatMap(t => t.quiz)).sort((a,b) => a-b), Array.from({length:16}, (_,i)=>i+1));
  assert.equal(index.maya.reduce((n,group) => n + group.items.length, 0), 61);
  assert.equal(index.net.length, 11);
  assert.equal(index.sql.length, 33);
  assert.equal(index.more.length, 67);
  assert.equal(index.more.filter(x => !x.grade).length, 7);
  for (const x of index.sql) assert.ok(x.n >= 1 && x.n <= 33 && x.ans >= 1 && x.ans <= 20);
  for (const file of [...Object.values(index.photos), ...Object.values(index.files), ...index.more.map(x => x.img),
    'print/questions.pdf','print/answers.pdf']) original(file);
  const rows = read(dir + '逐章对照.csv').trimEnd().split(/\r?\n/);
  assert.equal(rows.length, 368);
  for (const f of ['index.html','excel.html','maya.html','html.html','library.js','catalog.js','逐章对照.csv']) {
    assert.doesNotMatch(read(dir + f), /文件传输助手|微信图片|[CD]:[\\/]|localhost|file:\/\/\/|127\.0\.0\.1|对话：20\d\d-/);
  }
  assert.doesNotMatch(read(dir + 'excel.html'), /fetch\(|new URLSearchParams/);
  assert.match(read(dir + 'html.html'), /<iframe sandbox="" title="自由编写预览"/);
});
vm.runInNewContext(read(dir+'train-data.js'), sandbox, {timeout: 3000});
const desk=sandbox.PaperTraining;
const plain=x=>JSON.parse(JSON.stringify(x));

test('分步训练保留 41 份题目和 66 条方法的原编号，题目、卷面空和自查项逐一匹配', () => {
  assert.deepEqual(Object.fromEntries(Object.entries(desk.all).map(([k,a])=>[k,a.length])),{excel:26,word:7,ppt:8,method:35,ops:31});
  assert.equal(new Set(desk.list.map(desk.key)).size,107);
  assert.deepEqual(plain(desk.scores),plain(cb.scores));
  for (const t of desk.list) {
    assert.match(desk.key(t),/^(?:word|ppt|excel|ops|method)\/[\d.ab]+$/);
    assert.ok(t.title && t.prompt && t.group && t.steps.length>=2 && t.steps.length<=5,desk.key(t));
    assert.equal(t.steps.every(row=>row.length===3 && row.every(s=>typeof s==='string' && s.trim().length>0)),true);
    assert.ok(t.unit>=37 && t.unit<=40,desk.key(t));
    if(t.method){
      const raw=t.kind==='ops'?t.source.sequence:t.source.items;
      assert.equal(t.flow.length,raw.length);
      assert.equal(t.offsets[0],0);assert.equal(t.offsets.at(-1),raw.length);
      assert.ok(t.offsets.every((n,i)=>!i||n>t.offsets[i-1]));
      assert.ok(t.steps.every((row,i)=>row[1]===t.flow.slice(t.offsets[i],t.offsets[i+1]).join(' → ')+'。'));
      assert.doesNotMatch(t.flow.join(' '),/\*\*|undefined/);
    }
    if(t.kind==='ppt' && t.source.stem){
      assert.equal(t.steps.length,2);
      assert.deepEqual(plain(t.steps.map(row=>row[1].slice(2))),plain(t.source.a));
    }
    if(t.kind==='excel'){
      assert.equal(t.prompt,t.source.keyword);
      assert.equal(t.source.n,t.n);
      assert.equal(t.unit,index.topics[t.source.sec].lesson);
      assert.ok(index.ops.some(o=>o.id===t.source.op));
      const cues=[...read('jsj/videos/'+t.source.sec+'.vtt').matchAll(/^(\d\d):(\d\d):(\d\d)\.(\d+) -->/gm)];
      assert.ok(cues.some(([,h,m,s,ms])=>Math.abs(+h*3600 + +m*60 + +s + Number('0.'+ms)-t.clip)<5),'clip '+t.n);
    }
  }
  assert.equal(desk.all.ppt.reduce((n,t)=>n+t.source.pt,0),30);
  assert.equal(desk.all.word.slice(1).every((t,i)=>t.source===index.word[i]),true);
  assert.equal(desk.all.excel.find(x=>x.n===23).steps.length,5);
  assert.equal(desk.all.excel.find(x=>x.n===4).steps.length,3);
  const word=t=>t.steps.map(r=>r[1]).join(' ');
  assert.match(word(desk.all.ppt.find(x=>x.n==='1.4')),/擦除/);
  assert.match(word(desk.all.method.find(x=>x.n===28)),/飞入/);
  assert.match(word(desk.all.ppt.find(x=>x.n==='2.2')),/鼠标悬停/);
  assert.match(word(desk.all.method.find(x=>x.n===31)),/单击鼠标/);
  assert.match(word(desk.all.excel.find(x=>x.n===25)),/AVERAGE\(C3:E3\).*回车.*重新选中 G3.*填充柄.*G8/);
  assert.match(word(desk.all.excel.find(x=>x.n===26)),/IF\(C3>=60,"合格","不合格"\)/);
});

test('自查按设备本地日期跨年和闰日重练，拒绝坏记录，不保留草稿', () => {
  const q=desk.all.excel.find(t=>t.n===25), base={missed:[1,2],date:'2026-12-31',next:'2027-01-01'};
  assert.equal(desk.day(new Date(2026,11,31,23,59,58),1),base.next);
  assert.equal(desk.day(new Date(2028,1,28,18,0),1),'2028-02-29');
  assert.equal(desk.day(new Date(2028,1,29,0,0),1),'2028-03-01');
  assert.deepEqual(plain(desk.clean({...base,missed:[1,2,1],draft:'private'},q)),base);
  for(const patch of [{next:null},{date:'2027-02-29'},{next:'tomorrow'},{missed:[3]},{missed:[-1]},{missed:'1'},{missed:[null]}]){
    assert.equal(desk.clean({...base,...patch},q),null);
  }
  assert.ok(desk.clean({...base,missed:[],next:null},q));
  assert.ok(desk.clean({...base,missed:[]},q));
  for (const f of ['train-data.js','train.js','train.css']) {
    assert.doesNotMatch(read(dir+f),/微信图片|文件传输助手|[CD]:[\\/]|localhost|127\.0\.0\.1|fetch\(|sendBeacon\b|file:\/\/\//);
    assert.match(read(dir+'index.html'),new RegExp(f.replace('.','\\.')));
  }
});
