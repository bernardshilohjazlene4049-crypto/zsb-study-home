'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {select} = require('../study/qike/media-model.js');
const root = path.resolve(__dirname,'..');
const read = name => fs.readFileSync(path.join(root,'study/qike',name),'utf8');
const data = name => JSON.parse(read(name).split(/^[^=]*=/)[1].trim().replace(/;$/,''));
const {cards,dirs,rows} = data('media-index.js');
const course = data('course.js');
const ids = course.units.map(u=>u.id);
const unpack = x => x?.replace(/^\^(\d+)\//,(_,i)=>dirs[i]);
const pool = rows.map(([id,units,type,title,raw,pair,seconds,cap,tag])=>({
  id,units,type,title,src:unpack(raw),pair,seconds,cap:unpack(cap),tags:[tag||''],round:1,
  kind:({g:'image',q:'image',i:'image',a:'answer',v:'video'})[type]
}));

test('课程索引覆盖七科的每一课，推荐不会混入答案或错课',()=>{
  assert.equal(course.subjects.length,7);
  assert.equal(ids.length,68);
  assert.equal(Object.keys(cards).length,ids.length);
  const codes = new Set();
  for (const u of course.units) {
    const unit = u.id, card=cards[unit];
    assert.equal(card[1],u.title);
    assert.match(card[0],/^[A-Z]\d\d$/);
    codes.add(card[0]);
    assert.equal(card.length,8);
    assert.ok(card.slice(2,7).every(t=>typeof t==='string'&&t.trim().length>5));
    const available = select(pool,{unit});
    const answers = select(pool,{unit,kind:'answer'});
    assert.ok(available.some(x=>x.type==='g'));
    assert.ok(!available.some(x=>x.type==='a'));
    assert.ok(!available.some(x=>answers.includes(x)));
    assert.ok(card[7].length>=1 && card[7].length<=3);
    for (const [id,ask] of card[7]) {
      assert.ok(available.some(x=>x.id===id),unit+' '+id);
      assert.ok(ask.trim().length>=6);
    }
    if (available.some(x=>x.kind==='video')) {
      assert.ok(card[7].some(([id])=>available.some(x=>x.id===id&&x.kind==='video')));
    }
  }
  assert.equal(codes.size,ids.length);
  assert.equal(new Set(Object.values(cards).map(x=>x[2])).size,ids.length);
});
test('可逐个打开公开资源，剔除重复标识和重复路径，视频只使用已核对的来源',()=>{
  assert.equal(new Set(pool.map(x=>x.id)).size,pool.length);
  assert.equal(new Set(pool.map(x=>x.src)).size,pool.length);
  let online=0, captions=0;
  for (const x of pool) {
    assert.match(x.id,/^[\da-f]{14}$/);
    assert.ok(x.title && x.kind && x.units.length && x.units.every(u=>ids.includes(u)));
    assert.equal(new Set(x.units).size,x.units.length);
    assert.doesNotMatch(x.src,/[:\\?#]|\.\.|^\/|^undefined/);
    if (x.kind==='video') {
      assert.ok(x.seconds>0);
      assert.match(x.src,/\.mp4$/i);
    }
    if (x.cap) {
      captions++;
      assert.equal(x.kind,'video');
      assert.doesNotMatch(x.cap,/[:\\?#]|\.\.|^\//);
      assert.match(fs.readFileSync(path.join(root,x.cap),'utf8'),/^\uFEFF?WEBVTT/);
    }
    if (/^[!~]/.test(x.src)) {
      online++;
      assert.equal(x.kind,'video');
      assert.match(x.src,/^(?:!videos-(?:c-v2|gs45-v1|v1)\/[^/]+|~q\d{2}[ab]?)\.mp4$/);
    } else {
      if (x.src.startsWith('@')) assert.match(x.src,/^@lesson-plates\/[a-f0-9]{20}\.png$/);
      const f=path.join(root,x.src.replace(/^@/,''));
      assert.ok(fs.statSync(f).size>0);
      if (x.src.startsWith('@') || x.kind==='video') {
        assert.ok(crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').startsWith(x.id));
      }
    }
  }
  assert.equal(online,313);
  assert.equal(captions,152);
  assert.equal(pool.filter(x=>x.kind==='video').length,460);
});
test('双向题面配对、同题多步顺序和空白二轮',()=>{
  const questions = pool.filter(r=>r.type==='q' && r.pair);
  assert.equal(questions.length,34);
  for (const q of questions) {
    for (const unit of q.units) {
      const matches = select(pool,{unit,kind:'answer'}).filter(a=>a.pair===q.pair);
      assert.ok(matches.length>0,q.title+' '+unit);
      if (q.pair.startsWith('lim-step-')) {
        assert.ok(matches.length>=3);
        matches.forEach((m,i)=>assert.ok(m.title.includes('第 '+(i+1)+' 步')));
      }
    }
  }
  for (const unit of ids) assert.equal(select(pool,{unit,round:2}).length,0);
});
test('网页先载入筛选模块，私有目录和本机内容不写入公开索引',()=>{
  const html=read('index.html'), start=html.indexOf('src="app.js"');
  for (const f of ['media-model.js','media-index.js','chapter-media.js']) {
    assert.ok(html.indexOf('src="'+f+'"')>0 && html.indexOf('src="'+f+'"')<start);
  }
  assert.doesNotMatch(read('media-index.js'),/99_目录附件|文盛课堂|Users[\\/]|[A-Z]:[\\/]|桌面二轮|07_二轮已有|第一章知识点 · 原图/);
  assert.doesNotMatch(read('chapter-media.js'),/\bfetch\s*\(|XMLHttpRequest|sendBeacon|\.innerHTML\s*=|new Function\s*\(|\beval\s*\(/);
});
