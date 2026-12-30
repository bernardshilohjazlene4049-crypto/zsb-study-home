'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const fixture=require('./chapter-originals.fixture.json');
class Element {
 constructor(tag){this.tagName=tag;this.childNodes=[];this.attrs={};this.className='';this.textContent='';this.href='';this.hidden=false;this.parentNode=null;}
 append(...items){for(const item of items){this.childNodes.push(item);item.parentNode=this}}
 prepend(...items){for(const item of items.reverse()){this.childNodes.unshift(item);item.parentNode=this}}
 after(...items){const p=this.parentNode;if(!p)throw Error('node has no parent');p.childNodes.splice(p.childNodes.indexOf(this)+1,0,...items);for(const item of items)item.parentNode=p}
 setAttribute(k,v){this.attrs[k]=String(v)}
 querySelector(selector){
  const classMatch=selector.match(/^\.(\S+)$/);
  if(selector==='.mind-head, .chapter-top, h2')return this.childNodes.find(x=>['mind-head','chapter-top'].includes(x.className)||x.tagName==='h2')||null;
  if(classMatch)return walk(this).find(x=>x.className.split(' ').includes(classMatch[1]))||null;
  return null;
 }
}
function walk(x){return [x,...x.childNodes.flatMap(walk)]}
const sections={};
const sandbox={document:{createElement:t=>new Element(t),getElementById:id=>sections[id]||null}};
sandbox.globalThis=sandbox;
vm.runInNewContext(fs.readFileSync(path.join(root,'study/qike/chapter-originals.js'),'utf8'),sandbox);
const api=sandbox.QikeOriginals;
const fragments=links=>Array.from(links,x=>x.fragment).filter(Boolean);
function resolved(item,place){const base=place==='legacy'?'https://example.test/zsb-study-home/jsj/ppt5.html':'https://example.test/zsb-study-home/study/qike/index.html';return new URL(api.href(item,place),base)}

test('12门计基课按原顺序索引，其余科目仅精确目标课出现',()=>{
 assert.deepEqual(fixture.lessonOrder,[36,37,41,33,34,35,38,39,40,43,42,44]);
 for(const id of fixture.lessonOrder){
  const links=api.lessonLinks(id);assert.equal(links[0].fragment,`course/lesson-${id}`);
  const node=api.lesson(id);assert.equal(node?.tagName,'section');assert.equal(walk(node).filter(x=>x.tagName==='a').length>=1,true);
  assert.equal(resolved(links[0],'class').pathname,'/zsb-study-home/study/originals/index.html');
 }
 for(let id=58;id<=67;id++)assert.deepEqual(fragments(api.lessonLinks(id)),[`sql/${id}`]);
 for(let id=70;id<=77;id++)assert.deepEqual(fragments(api.lessonLinks(id)),[`net/${id}`]);
 for(let id=80;id<=86;id++)assert.deepEqual(fragments(api.lessonLinks(id)),[`web/${id}`]);
 for(const id of [1,10,32,45,57,68,69,78,79,87])assert.equal(api.lesson(id),null);
 for(const id of [42,43,44])assert.deepEqual(fragments(api.lessonLinks(id)),[`course/lesson-${id}`],'WPS must stay in its own lesson');
 assert.deepEqual(fragments(api.lessonLinks(41)),['course/lesson-41','net','paper/205']);
 assert.deepEqual(fragments(api.lessonLinks(40)),['course/lesson-40','paper/206']);
});

test('Word只用已引用的三份站内材料，不声称独立手写卷存在',()=>{
 const links=api.lessonLinks(37);
 assert.deepEqual(fragments(links),['course/lesson-37','word']);
 assert.deepEqual(Array.from(links.slice(2),x=>x.href),['media/handbook.pdf#page=35','打印试卷/13_68课实验记录单.pdf#page=23','打印试卷/14_68课评分参考.pdf#page=23']);
 const urls=links.slice(2).map(x=>resolved(x,'class'));
 assert.ok(urls.every(x=>x.pathname.startsWith('/zsb-study-home/study/qike/') && x.hash.includes('page=')));
 assert.match(walk(api.lesson(37)).map(x=>x.textContent).join(' '),/独立 Word 手写卷尚未确认/);
});

test('Excel七小节覆盖26纸笔、31讲义操作、16情境操作且无串课',()=>{
 const paper=[],ops=[],sim=[];
 const choices={41:'excel/4.1',42:'excel/1',43:'excel/2',44:'excel/11',45:'excel/23',46:'excel/15',47:'excel/4.7'};
 for(let n=41;n<=47;n++){
  const key='cb.excel.'+n,id=n<=44?38:39;
  const all=fragments(api.topicLinks(id,key));assert.equal(all[0],choices[n]);
  assert.deepEqual(all.filter(x=>x.startsWith('excel/') && !['excel/4.1','excel/4.7'].includes(x)).map(x=>'a'+x.split('/')[1]).sort(),fixture.excel[key].paper.slice().sort());
  assert.deepEqual(all.filter(x=>x.startsWith('ops/')).map(x=>'v'+x.split('/')[1]),fixture.excel[key].ops);
  assert.deepEqual(all.filter(x=>x.startsWith('sim/')).map(x=>'s'+x.split('/')[1]),fixture.excel[key].sim);
  assert.equal(api.topicLinks(id===38?39:38,key).length,0,key+' in wrong lesson');
  paper.push(...all.filter(x=>/^excel\/\d+$/.test(x)));
  ops.push(...all.filter(x=>x.startsWith('ops/')));
  sim.push(...all.filter(x=>x.startsWith('sim/')));
 }
 assert.equal(new Set(paper).size,26);assert.equal(new Set(ops).size,31);assert.equal(new Set(sim).size,16);
 assert.deepEqual(paper.map(x=>+x.slice(6)).sort((a,b)=>a-b),Array.from({length:26},(_,i)=>i+1));
 assert.deepEqual(sim.map(x=>+x.slice(4)).sort((a,b)=>a-b),Array.from({length:16},(_,i)=>i+1));
 assert.ok(ops.includes('ops/23a')&&ops.includes('ops/23b'));
 for(const key of ['cb.excel.41','cb.excel.47'])assert.match(walk(api.topic(key.endsWith('41')?38:39,key)).map(x=>x.textContent).join(' '),/无纸笔题/);
});

test('PPT六小节保留顺序，逐节只给指定纸笔题，阶段卷不拆题',()=>{
 const map={53:['1.1','1.2','1.3'],54:['2.1'],55:['1.4','2.2','2.3'],56:['2.4']};
 for(let n=51;n<=56;n++){
  const key='cb.ppt.'+n,all=fragments(api.topicLinks(40,key));
  assert.deepEqual(all,['steps/5.'+(n-50),...(map[n]||[]).map(x=>'ppt/'+x)]);
  assert.deepEqual(fragments(api.topicLinks(36,key)),key==='cb.ppt.52'?['course/lesson-36']:[]);
 }
 assert.equal(fragments(api.lessonLinks(40)).filter(x=>x==='paper/206').length,1);
});

test('旧课每个真实小节独立挂载；重复调用不复制，隐藏状态不变',()=>{
 for(const [page,ids] of Object.entries(fixture.legacy)){
  for(const id of ids){const e=new Element('article');e.hidden=page==='jsj1';const h=new Element(page==='excel'?'h2':'header');h.className=page==='jsj1'?'mind-head':page==='ppt'?'chapter-top':'';e.append(h);sections[id]=e}
  api.mountLegacy(page);api.mountLegacy(page);
  for(const id of ids){
   const node=sections[id];assert.equal(node.hidden,page==='jsj1');
   const panels=walk(node).filter(x=>x.className==='qo-originals');assert.equal(panels.length,1,page+' '+id);
   assert.equal(node.childNodes[1],panels[0]);
   const actual=walk(panels[0]).filter(x=>x.tagName==='a');
   assert.deepEqual(actual.map(x=>new URL(x.href,'https://example.test/zsb-study-home/jsj/ppt5.html').pathname),Array(actual.length).fill('/zsb-study-home/study/originals/index.html'));
   assert.deepEqual(actual.map(x=>x.href),Array.from(api.legacyLinks(page,id),x=>api.href(x,'legacy')));
   assert.ok(actual.length);
  }
 }
 assert.deepEqual(fragments(api.legacyLinks('ppt','chapter-5.6')).slice(-1),['paper/206']);
 assert.deepEqual(fragments(api.legacyLinks('jsj1','mind-1.2')).slice(-2),['net','paper/205']);
 assert.equal(api.legacyLinks('ppt','not-real').length,0);
});

test('入口只含同站相对链接，移动端及键盘样式，补丁准确插入三处入口',()=>{
 for(const id of [...fixture.lessonOrder,58,67,70,77,80,86])for(const l of api.lessonLinks(id)){
  const u=resolved(l,'class');assert.equal(u.origin,'https://example.test');assert.ok(u.pathname.startsWith('/zsb-study-home/'));
 }
 const css=fs.readFileSync(path.join(root,'study/qike/chapter-originals.css'),'utf8');
 assert.match(css,/focus-visible/);assert.match(css,/max-width:480px/);assert.match(css,/min-height:44px/);
 const script=fs.readFileSync(path.join(root,'study/qike/chapter-originals.js'),'utf8');
 assert.ok(!/fetch\(|XMLHttpRequest|localStorage|sessionStorage|innerHTML|\.answer\b|\.explanation\b/.test(script));
 for(const f of ['study/qike/index.html','study/qike/computer.js','study/qike/sunny.js','jsj/jsj1.html','jsj/excel-notes.html','jsj/ppt5.html']){
  const text=fs.readFileSync(path.join(root,f),'utf8');
  assert.ok(text.includes('chapter-originals.js')||text.includes('QikeOriginals'),f);
 }
});
