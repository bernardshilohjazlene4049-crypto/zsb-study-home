'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const model = require('../study/qike/media-model.js');

function deepFreeze(obj) {
  if (obj && typeof obj === 'object' && !Object.isFrozen(obj)) {
    Object.freeze(obj);
    for (const key of Object.keys(obj)) {
      deepFreeze(obj[key]);
    }
  }
  return obj;
}

const SAMPLE_ROWS = deepFreeze([
  {
    id: 'cc02da7f18',
    kind: 'video',
    title: '考点精讲：定义域',
    tags: ['定义域', 'M01', 'M02'],
    units: [10, 11],
    round: 1,
    pair: '1a8e416648'
  },
  {
    id: '1a8e416648',
    kind: 'image',
    title: '配图 003 · 定义域',
    tags: ['配图', '禁取值'],
    units: [10, 11],
    round: 1,
    pair: 'cc02da7f18'
  },
  {
    id: '1a8e416648',
    kind: 'image',
    title: '配图 003 · 定义域（重复条目）',
    tags: ['重复'],
    units: [10, 11],
    round: 1,
    pair: 'cc02da7f18'
  },
  {
    id: 'ecbe0dfb0c',
    kind: 'answer',
    title: '考点 36 · 第 01 题 · 答案与解析',
    tags: ['向量', '答案'],
    units: [19],
    round: 1,
    pair: 'c211791f32'
  },
  {
    id: 'c211791f32',
    kind: 'video',
    title: '考点精讲：向量的基本概念、计算及关系',
    tags: ['向量', '点积', '叉积'],
    units: [19],
    round: 1,
    pair: '48ed02d46d'
  },
  {
    id: '48ed02d46d',
    kind: 'image',
    title: 'M10 · 向量与空间线面 · 课程导览',
    tags: ['向量', '空间线面'],
    units: [19],
    round: 1,
    pair: 'c211791f32'
  },
  {
    id: 'r2-vec-001',
    kind: 'image',
    title: '二轮变式：IPv4 分片（非 8 字节倍数 MTU）',
    tags: ['IPv4', '分片', 'ＭＴＵ'],
    units: [75],
    round: 2,
    pair: ''
  },
  {
    id: 'r1-frag-01',
    kind: 'video',
    title: 'IPv4 数据报分片与片偏移',
    tags: ['IPv4', '片偏移', 'MTU'],
    units: [75],
    round: 1,
    pair: 'r1-frag-02'
  },
  {
    id: 'r1-frag-02',
    kind: 'answer',
    title: 'IPv4 分片随堂题答案',
    tags: ['IPv4', '片偏移'],
    units: [75],
    round: 1,
    pair: 'r1-frag-01'
  }
]);

test('跨课筛选：同一媒体挂载多课时在对应课均可命中且不串课', () => {
  const u10 = model.select(SAMPLE_ROWS, { unit: 10 });
  const u11 = model.select(SAMPLE_ROWS, { unit: 11 });

  assert.deepEqual(u10.map(r => r.id), ['cc02da7f18', '1a8e416648']);
  assert.deepEqual(u11.map(r => r.id), ['cc02da7f18', '1a8e416648']);
});

test('重复去重：相同 id 只显示一次并保留首次出现的顺序与内容', () => {
  const rows = [
    { id: 'dup-1', kind: 'image', title: '第一版图解', tags: ['A'], units: [10], round: 1, pair: '' },
    { id: 'mid-2', kind: 'video', title: '中间视频', tags: ['B'], units: [10], round: 1, pair: '' },
    { id: 'dup-1', kind: 'image', title: '第二版重复', tags: ['A'], units: [10], round: 1, pair: '' },
    { id: ' dup-1 ', kind: 'video', title: '带空格重复', tags: ['A'], units: [10], round: 1, pair: '' }
  ];

  const out = model.select(rows, { unit: 10, kind: 'all' });
  assert.deepEqual(out.map(r => r.id), ['dup-1', 'mid-2']);
  assert.equal(out[0].title, '第一版图解');
});

test('答案隔离：all 与省略 kind 绝不返回 answer，仅 kind="answer" 才显示答案行', () => {
  const defaultOut = model.select(SAMPLE_ROWS, { unit: 19 });
  const allOut = model.select(SAMPLE_ROWS, { unit: 19, kind: 'all' });
  const imgOut = model.select(SAMPLE_ROWS, { unit: 19, kind: 'image' });
  const vidOut = model.select(SAMPLE_ROWS, { unit: 19, kind: 'video' });
  const ansOut = model.select(SAMPLE_ROWS, { unit: 19, kind: 'answer' });

  assert.deepEqual(defaultOut.map(r => r.id), ['c211791f32', '48ed02d46d']);
  assert.deepEqual(allOut.map(r => r.id), ['c211791f32', '48ed02d46d']);
  assert.equal(allOut.some(r => r.kind === 'answer'), false);
  assert.deepEqual(imgOut.map(r => r.id), ['48ed02d46d']);
  assert.deepEqual(vidOut.map(r => r.id), ['c211791f32']);
  assert.deepEqual(ansOut.map(r => r.id), ['ecbe0dfb0c']);

  // 即使按关键词精确搜索答案标题，kind="all" 也必须隔离答案行
  const queryAll = model.select(SAMPLE_ROWS, { unit: 75, round: 1, kind: 'all', query: '答案' });
  assert.deepEqual(queryAll, []);
  const queryAns = model.select(SAMPLE_ROWS, { unit: 75, round: 1, kind: 'answer', query: '答案' });
  assert.deepEqual(queryAns.map(r => r.id), ['r1-frag-02']);
});

test('空二轮与轮次切换：无二轮资料的课返回空数组，有二轮资料的课按轮次隔离', () => {
  // 第 10 课和第 19 课没有 round=2 资源
  assert.deepEqual(model.select(SAMPLE_ROWS, { unit: 10, round: 2 }), []);
  assert.deepEqual(model.select(SAMPLE_ROWS, { unit: 19, round: 2, kind: 'all' }), []);

  // 第 75 课有 round=1 和 round=2 各自资源
  assert.deepEqual(model.select(SAMPLE_ROWS, { unit: 75, round: 1 }).map(r => r.id), ['r1-frag-01']);
  assert.deepEqual(model.select(SAMPLE_ROWS, { unit: 75, round: 2 }).map(r => r.id), ['r2-vec-001']);
  // 省略 round 默认按第 1 轮处理
  assert.deepEqual(model.select(SAMPLE_ROWS, { unit: 75 }).map(r => r.id), ['r1-frag-01']);
});

test('错课与非法筛选参数安全返回空数组', () => {
  assert.deepEqual(model.select(SAMPLE_ROWS, { unit: 999 }), []);
  assert.deepEqual(model.select(SAMPLE_ROWS, { unit: 0 }), []);
  assert.deepEqual(model.select(SAMPLE_ROWS, { unit: -10 }), []);
  assert.deepEqual(model.select(SAMPLE_ROWS, { unit: 10.5 }), []);
  assert.deepEqual(model.select(SAMPLE_ROWS, { unit: '10' }), []);
  assert.deepEqual(model.select(SAMPLE_ROWS, {}), []);
  assert.deepEqual(model.select(SAMPLE_ROWS, null), []);
  assert.deepEqual(model.select(SAMPLE_ROWS, { unit: 10, round: 3 }), []);
  assert.deepEqual(model.select(SAMPLE_ROWS, { unit: 10, round: '1' }), []);
  assert.deepEqual(model.select(SAMPLE_ROWS, { unit: 10, kind: 'audio' }), []);
  assert.deepEqual(model.select(SAMPLE_ROWS, { unit: 10, query: 123 }), []);
});

test('关键词匹配：同时覆盖 title 与 tags，忽略大小写、首尾和中间空白及全半角', () => {
  // 全角英数 + 全角空格 + 中间多空格 + 大小写混合匹配 title
  const hitTitle = model.select(SAMPLE_ROWS, {
    unit: 75,
    round: 2,
    query: '  ｉｐｖ４　分  片 （ 非 ８ 字 节 ） '
  });
  assert.deepEqual(hitTitle.map(r => r.id), []); // 确认无虚构：原标题含“倍数MTU”

  const hitTitleExact = model.select(SAMPLE_ROWS, {
    unit: 75,
    round: 2,
    query: '  ｉｐｖ４　分  片 （ 非 ８ 字 节 倍 数 m t u ） '
  });
  assert.deepEqual(hitTitleExact.map(r => r.id), ['r2-vec-001']);

  // 半角小写带空白匹配全角 tag（'ＭＴＵ'）
  const hitFullWidthTag = model.select(SAMPLE_ROWS, {
    unit: 75,
    round: 2,
    query: ' m t u '
  });
  assert.deepEqual(hitFullWidthTag.map(r => r.id), ['r2-vec-001']);

  // 全角大写匹配半角 tag（'M02'）
  const hitHalfWidthTag = model.select(SAMPLE_ROWS, {
    unit: 11,
    query: '　ｍ　０２　'
  });
  assert.deepEqual(hitHalfWidthTag.map(r => r.id), ['cc02da7f18']);

  // 纯空白查询等同不限制关键词
  const blankQuery = model.select(SAMPLE_ROWS, { unit: 10, query: '   \t\n　 ' });
  assert.deepEqual(blankQuery.map(r => r.id), ['cc02da7f18', '1a8e416648']);
});

test('保持原顺序与输入不可变性', () => {
  const options = deepFreeze({ unit: 19, round: 1, kind: 'all', query: ' 向量 ' });
  const out = model.select(SAMPLE_ROWS, options);

  assert.deepEqual(out.map(r => r.id), ['c211791f32', '48ed02d46d']);
  assert.notEqual(out, SAMPLE_ROWS);
});

test('坏数据安全跳过，不抛异常也不污染合法结果或占用去重名额', () => {
  const dirtyRows = [
    null,
    undefined,
    'bad-string',
    42,
    [],
    {},
    { id: '', kind: 'image', title: '空 ID', tags: [], units: [10], round: 1 },
    { id: '   ', kind: 'image', title: '纯空白 ID', tags: [], units: [10], round: 1 },
    { id: 12345, kind: 'image', title: '数字 ID', tags: [], units: [10], round: 1 },
    { id: 'good-1', kind: 'pdf', title: '非法 kind 不应占去重名额', tags: [], units: [10], round: 1 },
    { id: 'good-1', kind: 'image', title: '合法图解', tags: ['合法', 99, null], units: ['10', NaN, 10], round: 1, pair: '' },
    { id: 'bad-round', kind: 'video', title: '非法轮次', tags: [], units: [10], round: 0 },
    { id: 'bad-units', kind: 'video', title: '非数组课号', tags: [], units: 10, round: 1 },
    { id: 'bad-title', kind: 'video', title: '   ', tags: [], units: [10], round: 1 },
    { id: 'bad-tags', kind: 'video', title: '非数组 tags', tags: 'not-array', units: [10], round: 1 },
    { id: 'no-tags-ok', kind: 'video', title: '缺省 tags 仍合法', units: [10], round: 1 }
  ];

  assert.deepEqual(model.select(null, { unit: 10 }), []);
  assert.deepEqual(model.select('not-array', { unit: 10 }), []);

  const out = model.select(dirtyRows, { unit: 10 });
  assert.deepEqual(out.map(r => r.id), ['good-1', 'no-tags-ok']);

  const byTag = model.select(dirtyRows, { unit: 10, query: '合法' });
  assert.deepEqual(byTag.map(r => r.id), ['good-1', 'no-tags-ok']);
});

test('浏览器环境挂载 window.QikeMediaModel.select 且接口冻结', () => {
  const code = fs.readFileSync(path.join(__dirname, '../study/qike/media-model.js'), 'utf8');
  const fakeWindow = {};
  const sandbox = { window: fakeWindow, globalThis: fakeWindow };
  vm.runInNewContext(code, sandbox);

  assert.equal(typeof fakeWindow.QikeMediaModel, 'object');
  assert.equal(typeof fakeWindow.QikeMediaModel.select, 'function');
  assert.equal(Object.isFrozen(fakeWindow.QikeMediaModel), true);

  const res = fakeWindow.QikeMediaModel.select(SAMPLE_ROWS, { unit: 75, round: 1, kind: 'all' });
  assert.deepEqual(Array.from(res, r => r.id), ['r1-frag-01']);
});
