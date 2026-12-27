const fs = require('fs'), path = require('path'), vm = require('vm');
// 按浏览器普通 script 载入：没有 require、module、document、localStorage 和 fetch。
const page = {};
page.window = page;
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../../../study/qike/sync-merge.js'), 'utf8'), page);
const raw = page.QikeMerge.merge;

let total = 0;
const failed = [];
const canon = v => Array.isArray(v) ? '[' + v.map(canon).join() + ']' : v && typeof v === 'object'
  ? '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join() + '}' : String(JSON.stringify(v));
const ok = (name, good, note = '') => { total++; if (!good) failed.push(name + note); };
const is = (name, got, want) => ok(name, canon(got) === canon(want), '：得到 ' + canon(got) + '，应为 ' + canon(want));
const freeze = v => { if (v && typeof v === 'object') { Object.values(v).forEach(freeze); Object.freeze(v); } return v; };
const dup = v => JSON.parse(JSON.stringify(v));
// 每次调用都冻结输入，核对输入未变、输出可序列化。
let dirty = 0;
const merge = (b, l, r, c) => {
  const args = [b, l, r].map(freeze), before = JSON.stringify(args);
  const out = c === undefined ? raw(...args) : raw(...args, freeze(c));
  if (JSON.stringify(args) !== before || canon(JSON.parse(JSON.stringify(out))) !== canon(out)) dirty++;
  return out;
};
const throws = (name, code, f) => { let e = null; try { f(); } catch (x) { e = x; } ok(name, e && e.code === code, '：' + (e ? e.code || e.message : '没有报错')); };

const snap = (exam = {}, values = {}) => ({ values, exam: { schema: 1, rev: 1, plan: { minutes: 20, target: '' }, current: null, history: [], notes: {}, stars: {}, ...exam } });
const draft = (id, o = {}) => ({ id, title: '卷' + id, ids: ['q1', 'q2', 'q3'], mode: 'mock', start: 100, end: 0, flags: {}, answers: {}, self: {}, ...o });
const paper = (id, end, o = {}) => draft(id, { end, ...o });
const swap = c => ({ ...c, local: c.remote, remote: c.local, ...(c.missing ? { missing: c.missing === 'local' ? 'remote' : 'local' } : {}) });
const keys = o => o.conflicts.map(c => c.key);
// 正反两个方向都核对。
const both = (name, b, l, r, check) => {
  const x = merge(b, l, r), y = merge(b, r, l);
  check(x, name);
  is(name + '（反向冲突对应）', y.conflicts, x.conflicts.map(swap));
  is(name + '（反向归档相同）', y.archived, x.archived);
  if (!x.conflicts.length) is(name + '（反向结果相同）', { ...y.snapshot.exam, rev: 0, v: y.snapshot.values }, { ...x.snapshot.exam, rev: 0, v: x.snapshot.values });
};
const clean = (name, b, l, r, want) => both(name, b, l, r, (x, n) => { is(n + '：无冲突', x.conflicts, []); want(x, n); });

// 一、按键三方合并
for (const kind of ['values', 'notes', 'stars']) {
  const S = m => kind === 'values' ? snap({}, m) : snap({ [kind]: m }), V = o => kind === 'values' ? o.snapshot.values : o.snapshot.exam[kind];
  const one = (name, b, l, r, want) => clean(kind + ' ' + name, b && S(b), S(l), S(r), (x, n) => is(n, V(x), want));
  one('都没变', { a: 1 }, { a: 1 }, { a: 1 }, { a: 1 });
  one('一端修改', { a: 1, b: 1 }, { a: 2, b: 1 }, { a: 1, b: 1 }, { a: 2, b: 1 });
  one('两端改不同键', { a: 1, b: 1 }, { a: 2, b: 1 }, { a: 1, b: 3 }, { a: 2, b: 3 });
  one('两端改成一样', { a: 1 }, { a: 2 }, { a: 2 }, { a: 2 });
  one('不同新增', {}, { a: 1 }, { b: 2 }, { a: 1, b: 2 });
  one('一端删除', { a: 1, b: 1 }, { b: 1 }, { a: 1, b: 1 }, { b: 1 });
  one('两端都删', { a: 1 }, {}, {}, {});
  one('一端删、另一端新增别的键', { a: 1 }, {}, { a: 1, b: 2 }, { b: 2 });
  one('首次关联合并', null, { a: 1 }, { b: 2 }, { a: 1, b: 2 });
  one('首次关联相同键相同值', null, { a: { x: 1, y: [1, 2] } }, { a: { y: [1, 2], x: 1 } }, { a: { x: 1, y: [1, 2] } });
  for (const v of [false, 0, '', null, [], {}]) {
    one('改成 ' + JSON.stringify(v), { a: 1 }, { a: v }, { a: 1 }, { a: v });
    one('新增 ' + JSON.stringify(v), {}, { a: v }, {}, { a: v });
    one('删除原值 ' + JSON.stringify(v), { a: v }, {}, { a: v }, {});
  }
  one('只有键序变化不算修改', { a: { x: 1, y: 2 } }, { a: { y: 2, x: 1 } }, { a: { x: 1, y: 3 } }, { a: { x: 1, y: 3 } });
  both(kind + ' 数组顺序不同算修改', S({ a: [1, 2] }), S({ a: [2, 1] }), S({ a: [1, 2, 3] }), (x, n) => is(n, keys(x), [kind + ':a']));
  both(kind + ' 双方改成不同', S({ a: 1 }), S({ a: 2 }), S({ a: 3 }), (x, n) => { is(n, x.conflicts, [{ key: kind + ':a', kind, field: 'a', local: 2, remote: 3 }]); is(n + '：暂取本机', V(x), { a: 2 }); });
  both(kind + ' 删改冲突', S({ a: 1 }), S({}), S({ a: null }), (x, n) => is(n, x.conflicts, [{ key: kind + ':a', kind, field: 'a', local: null, remote: null, missing: 'local' }]));
  both(kind + ' 首次关联不同值', null, S({ a: 0 }), S({ a: false }), (x, n) => is(n, x.conflicts, [{ key: kind + ':a', kind, field: 'a', local: 0, remote: false }]));
  const b = S({ a: 1, d: 1 }), l = S({ a: 2 }), r = S({ a: 3, d: 2 });
  is(kind + ' 选本机', V(merge(b, l, r, { [kind + ':a']: 'local', [kind + ':d']: 'local' })), { a: 2 });
  is(kind + ' 选云端', V(merge(b, l, r, { [kind + ':a']: 'remote', [kind + ':d']: 'remote' })), { a: 3, d: 2 });
  is(kind + ' 只解决一条，另一条仍列出', keys(merge(b, l, r, { [kind + ':a']: 'remote' })), [kind + ':d']);
}

// 二、plan、rev、其他字段
const P = (m, t) => snap({ plan: { minutes: m, target: t } });
clean('plan 一端修改', P(20, ''), P(45, ''), P(20, ''), (x, n) => is(n, x.snapshot.exam.plan, { minutes: 45, target: '' }));
clean('plan 首次关联时默认值让位', null, snap(), P(45, '甲校'), (x, n) => is(n, x.snapshot.exam.plan, { minutes: 45, target: '甲校' }));
both('plan 按整体冲突', P(20, ''), P(45, ''), P(20, '甲校'), (x, n) => is(n, x.conflicts, [{ key: 'plan', kind: 'plan', field: 'plan', local: { minutes: 45, target: '' }, remote: { minutes: 20, target: '甲校' } }]));
is('plan 选云端', merge(P(20, ''), P(45, ''), P(20, '甲校'), { plan: 'remote' }).snapshot.exam.plan, { minutes: 20, target: '甲校' });
is('rev 保持本机', [merge(snap({ rev: 3 }), snap({ rev: 7 }), snap({ rev: 99 })).snapshot.exam.rev, merge(null, snap({ rev: 99 }), snap({ rev: 7 })).snapshot.exam.rev], [99, 7].reverse());
clean('不认识的 exam 字段不丢', snap(), snap({ extra: [1] }), snap(), (x, n) => is(n, x.snapshot.exam.extra, [1]));
both('不认识的 exam 字段冲突', snap(), snap({ extra: 1 }), snap({ extra: 2 }), (x, n) => is(n, keys(x), ['exam:extra']));

// 三、阅读轨迹
for (const t of ['keysRead', 'previewRead', 'declaredRead', 'paperClicks', 'itemReads']) {
  clean(t + ' 取最早', snap({ [t]: { a: 50 } }), snap({ [t]: { a: 90, b: 7 } }), snap({ [t]: { a: 60, b: 5, c: 8 } }), (x, n) => is(n, x.snapshot.exam[t], { a: 50, b: 5, c: 8 }));
  clean(t + ' 一端没有这个字典', null, snap({ [t]: { a: 9 } }), snap(), (x, n) => is(n, x.snapshot.exam[t], { a: 9 }));
  clean(t + ' 被删也保留首次时间', snap({ [t]: { a: 5 } }), snap(), snap({ [t]: {} }), (x, n) => is(n, x.snapshot.exam[t], { a: 5 }));
  ok(t + ' 都没有就不新增', !(t in merge(null, snap(), snap()).snapshot.exam));
  for (const v of [0, -1, 1.5, '9', null]) throws(t + ' 时间无效 ' + v, 'BAD_SNAPSHOT', () => merge(null, snap({ [t]: { a: v } }), snap()));
}

// 四、历史
const H = (...h) => snap({ history: h }), ids = x => x.snapshot.exam.history.map(r => r.id);
clean('历史合并并按 end 降序', H(paper('a', 200)), H(paper('b', 300), paper('a', 200)), H(paper('c', 400), paper('a', 200)), (x, n) => is(n, ids(x), ['c', 'b', 'a']));
clean('end 相同时顺序固定', null, H(paper('b', 9), paper('a', 9)), H(paper('c', 9)), (x, n) => is(n, ids(x), ['a', 'b', 'c']));
clean('首次关联同一份卷去重', null, H(paper('a', 200)), H(paper('a', 200)), (x, n) => is(n, ids(x), ['a']));
clean('同一端重复且相同的卷去重', null, H(paper('a', 200), paper('a', 200)), H(), (x, n) => is(n, ids(x), ['a']));
throws('同一端同编号但内容不同', 'DUPLICATE_ID', () => merge(null, H(paper('a', 200), paper('a', 201)), H()));
clean('只有一端改自评', H(paper('a', 200)), H(paper('a', 200, { self: { q1: 3 } })), H(paper('a', 200)), (x, n) => is(n, x.snapshot.exam.history[0].self, { q1: 3 }));
{
  const b = H(paper('a', 200)), l = H(paper('a', 200, { self: { q1: 3 } })), r = H(paper('a', 200, { answers: { q2: 'x' } }));
  both('同一历史两端改不同内容，整体冲突', b, l, r, (x, n) => is(n, x.conflicts, [{ key: 'history:a', kind: 'history', field: 'a', local: l.exam.history[0], remote: r.exam.history[0] }]));
  is('历史选云端，整份采用', merge(b, l, r, { 'history:a': 'remote' }).snapshot.exam.history, r.exam.history);
  both('历史首次关联内容不同', null, l, r, (x, n) => is(n, keys(x), ['history:a']));
  both('历史删改冲突', b, H(), l, (x, n) => is(n, [keys(x), x.conflicts[0].missing], [['history:a'], 'local']));
  both('历史只有一端删除，也要确认', b, H(), b, (x, n) => is(n, [keys(x), x.conflicts[0].missing], [['history:a'], 'local']));
  is('确认删除', merge(b, H(), b, { 'history:a': 'local' }).snapshot.exam.history, []);
  is('确认保留', ids(merge(b, H(), b, { 'history:a': 'remote' })), ['a']);
  clean('历史两端都删', b, H(), H(), (x, n) => is(n, ids(x), []));
}

// 五、当前卷
const C = (c, h = [], o = {}) => snap({ current: c, history: h, ...o }), cur = x => x.snapshot.exam.current;
const b0 = draft('x', { answers: { q1: 'a' } });
clean('当前卷只有一端作答', C(b0), C(draft('x', { answers: { q1: 'b' } })), C(b0), (x, n) => is(n, cur(x).answers, { q1: 'b' }));
clean('只有一端作答并改变整卷计时', C(b0), C({ ...b0, used: 80, proof: { sha: '1' } }), C(b0), (x, n) => is(n, cur(x), { ...b0, used: 80, proof: { sha: '1' } }));
is('不同种类的冲突按 key 排序', keys(merge(null, snap({ current: b0, plan: { minutes: 1 }, notes: { a: 1 } }, { a: 1 }), snap({ current: draft('y'), plan: { minutes: 2 }, notes: { a: 2 } }, { a: 2 }))), ['current', 'notes:a', 'plan', 'values:a']);
clean('只有一端开新卷', C(null), C(b0), C(null), (x, n) => is(n, cur(x), b0));
clean('首次关联只有一端有当前卷', null, C(b0), C(null), (x, n) => is(n, cur(x), b0));
clean('一端放弃，另一端没动', C(b0), C(null), C(b0), (x, n) => is(n, cur(x), null));
both('一端放弃，另一端继续作答', C(b0), C(null), C(draft('x', { answers: { q1: 'c' } })), (x, n) => is(n, x.conflicts, [{ key: 'current', kind: 'current', field: 'current', local: null, remote: draft('x', { answers: { q1: 'c' } }) }]));
clean('一端放弃，另一端放弃后开新卷', C(b0), C(null), C(draft('y')), (x, n) => is(n, cur(x).id, 'y'));
clean('两端改不同题，按题合并', C(b0), C(draft('x', { answers: { q1: 'a', q2: 0 }, flags: { q2: true } })), C(draft('x', { answers: { q3: '' }, self: { q3: 0 } })), (x, n) => is(n, cur(x), draft('x', { answers: { q2: 0, q3: '' }, flags: { q2: true }, self: { q3: 0 } })));
clean('两端对同一题做了相同修改', C(b0), C(draft('x', { answers: { q1: 'z', q2: 'l' } })), C(draft('x', { answers: { q1: 'z', q3: 'r' } })), (x, n) => is(n, cur(x).answers, { q1: 'z', q2: 'l', q3: 'r' }));
clean('一端新出现按题字段', C(b0), C({ ...b0, files: { q2: { name: 'l.docx', sha: '1' } } }), C(draft('x', { answers: { q1: 'a', q3: 'r' } })), (x, n) => is(n, [cur(x).files, cur(x).answers], [{ q2: { name: 'l.docx', sha: '1' } }, { q1: 'a', q3: 'r' }]));
clean('两题的文件凭证各自跟随原题', C(b0), C({ ...b0, files: { q2: { name: 'l', sha: '1' } } }), C({ ...b0, files: { q3: { name: 'r', sha: '2' } } }), (x, n) => is(n, cur(x).files, { q2: { name: 'l', sha: '1' }, q3: { name: 'r', sha: '2' } }));
for (const [name, l, r] of [
  ['同一题改成不同', { answers: { q1: 'b' } }, { answers: { q1: 'c' } }],
  ['同一题一端改原稿、另一端改自评', { answers: { q1: 'b' } }, { answers: { q1: 'a' }, self: { q1: 2 } }],
  ['同一题一端删除、另一端修改', {}, { answers: { q1: 'c' } }],
  ['同一题的文件凭证不同', { files: { q1: { sha: '1' } } }, { files: { q1: { sha: '2' } } }],
  ['整卷计时不同', { answers: { q1: 'a', q2: 'l' }, used: 5 }, { answers: { q1: 'a', q3: 'r' } }],
  ['整卷凭证不同', { proof: { sha: '1' } }, { answers: { q1: 'a', q3: 'r' } }],
  ['有不属于本卷的题号', { answers: { q1: 'a', zz: 'l' } }, { answers: { q1: 'a', q3: 'r' } }],
  ['题目列表不同', { ids: ['q1', 'q2'], answers: { q1: 'b' } }, { answers: { q1: 'a', q3: 'r' } }]
]) both('当前卷冲突：' + name, C(b0), C(draft('x', l)), C(draft('x', r)), (x, n) => { is(n, keys(x), ['current']); is(n + '：暂取本机整卷', cur(x), draft('x', l)); });
both('首次关联同一未交卷内容不同', null, C(b0), C(draft('x', { answers: { q2: 'b' } })), (x, n) => is(n, keys(x), ['current']));
for (const [name, b] of [['首次关联', null], ['原来没有', C(null)], ['一端是原卷', C(b0)]]) both('两份不同未交卷：' + name, b, C(b0), C(draft('y')), (x, n) => { is(n, x.conflicts, [{ key: 'current', kind: 'current', field: 'current', local: b0, remote: draft('y') }]); is(n + '：不混入归档', x.archived, []); });
is('当前卷选云端', cur(merge(C(null), C(b0), C(draft('y')), { current: 'remote' })), draft('y'));

// 六、一端已交
const done = paper('x', 500, { answers: { q1: 'a', q2: 'b' } });
clean('一端已交，另一端没动', C(b0), C(null, [done]), C(b0), (x, n) => is(n, [cur(x), x.snapshot.exam.history, x.archived], [null, [done], []]));
clean('一端已交，另一端有新作答', C(b0), C(null, [done]), C(draft('x', { answers: { q1: 'a', q3: '新' } })), (x, n) => is(n, [cur(x), x.snapshot.exam.history, x.archived], [null, [done], [draft('x', { answers: { q1: 'a', q3: '新' } })]]));
clean('未交端的作答已包含在成绩里', C(b0), C(null, [done]), C(draft('x', { answers: { q1: 'a', q2: 'b' } })), (x, n) => is(n, x.archived, []));
clean('未交端只多了整卷计时', C(b0), C(null, [done]), C({ ...b0, used: 80 }), (x, n) => is(n, x.archived, []));
clean('未交端答案为 0 或 false 也归档', C(b0), C(null, [done]), C(draft('x', { answers: { q1: 'a', q2: 0, q3: false } })), (x, n) => is(n, x.archived.length, 1));
clean('未交端只清空了答案', C(b0), C(null, [done]), C(draft('x', { answers: { q1: '' } })), (x, n) => is(n, x.archived, []));
clean('首次关联，一端已交、另一端作答不同', null, C(null, [done]), C(draft('x', { answers: { q1: '旧' } })), (x, n) => is(n, [cur(x), ids(x), x.archived.length], [null, ['x'], 1]));
clean('交完开新卷，另一端没动', C(b0), C(draft('y'), [done]), C(b0), (x, n) => is(n, [cur(x).id, ids(x), x.archived], ['y', ['x'], []]));
clean('交完开新卷，另一端有新作答', C(b0), C(draft('y'), [done]), C(draft('x', { answers: { q3: '新' } })), (x, n) => is(n, [cur(x).id, ids(x), x.archived.map(r => r.id)], ['y', ['x'], ['x']]));
both('两端各自交不同卷，又各开新卷', C(b0), C(draft('y'), [done]), C(draft('z'), [paper('w', 600)]), (x, n) => is(n, [keys(x), ids(x)], [['current'], ['w', 'x']]));
both('两端各自交同一份卷且不同', C(b0), C(null, [done]), C(null, [paper('x', 510)]), (x, n) => is(n, [keys(x), cur(x), ids(x)], [['history:x'], null, ['x']]));
clean('两端互相交了对方的当前卷', null, C(draft('y', { answers: { q1: 'n' } }), [done]), C(draft('x', { answers: { q1: 'm' } }), [paper('y', 600)]), (x, n) => is(n, [cur(x), ids(x), x.archived.map(r => r.id)], [null, ['y', 'x'], ['x', 'y']]));
clean('以前已交，一端退回成未交', H(done), H(done), C(draft('x', { answers: { q3: '新' } })), (x, n) => is(n, [cur(x), ids(x), x.archived.length], [null, ['x'], 1]));
clean('两端都没有历史，但以前已交', H(done), C(b0), C(null), (x, n) => is(n, [cur(x), ids(x)], [null, ['x']]));
clean('同一端既已交又未交', null, C(b0, [done]), C(null), (x, n) => is(n, [cur(x), ids(x)], [null, ['x']]));

// 七、多次同步
{
  const start = snap({ notes: { n: '原' }, current: b0 }, { u1: 1 });
  const phone = snap({ rev: 5, notes: { n: '手机' }, current: draft('y'), history: [done], keysRead: { q1: 10 } }, { u1: 2 });
  const pc = snap({ rev: 9, notes: { n: '电脑' }, current: draft('x', { answers: { q3: '新' } }), stars: { q3: true }, keysRead: { q1: 4 } }, { u1: 1, u2: 1 });
  const first = merge(start, phone, pc);
  is('离线并发：只问笔记', keys(first), ['notes:n']);
  const M = merge(start, phone, pc, { 'notes:n': 'remote' });
  is('离线并发：选择后无冲突', M.conflicts, []);
  is('离线并发：结果', M.snapshot, snap({ rev: 5, notes: { n: '电脑' }, current: draft('y'), history: [done], stars: { q3: true }, keysRead: { q1: 4 } }, { u1: 2, u2: 1 }));
  is('离线并发：归档电脑原稿', M.archived, [pc.exam.current]);
  const s = dup(M.snapshot);
  is('再次合并不变', merge(s, s, s), { snapshot: s, conflicts: [], archived: [] });
  const back = merge(pc, pc, s);
  is('电脑接收结果，只有 rev 不同', [back.conflicts, { ...back.snapshot.exam, rev: 5 }, back.snapshot.values], [[], s.exam, s.values]);
  is('选择不影响没有冲突的键', merge(s, s, s, { 'notes:n': 'remote', plan: 'remote', current: 'remote' }).snapshot, s);
  is('无效选择仍列为冲突', [keys(merge(start, phone, pc, { 'notes:n': 'both' })), keys(merge(start, phone, pc, null)), keys(merge(start, phone, pc, Object.create({ 'notes:n': 'local' })))], [['notes:n'], ['notes:n'], ['notes:n']]);
}

// 八、键名、原型键与输入检查
{
  const odd = ['a b', 'a~0020b', '<img src=x onerror=1>', '"\'&', '课18', 'constructor', 'toString', 'hasOwnProperty', 'prototype', 'valueOf', '', '\ud800', '😀', 'a:b', '\u0012', '\u00012'];
  const of = v => Object.fromEntries(odd.map(k => [k, v])), x = merge(null, snap({ notes: of(1) }, of(1)), snap({ notes: of(2) }, of(2)));
  is('特殊键名都有各自的冲突键', new Set(keys(x)).size, odd.length * 2);
  ok('冲突键只含安全字符', keys(x).every(k => /^[A-Za-z0-9._~:-]+$/.test(k)));
  is('field 保留原键名', x.conflicts.filter(c => c.kind === 'values').map(c => c.field).sort(), odd.slice().sort());
  const flip = o => Object.fromEntries(Object.entries(o).reverse());
  is('冲突顺序与遍历顺序无关', merge(null, snap({ notes: flip(of(1)) }, flip(of(1))), snap({ notes: of(2) }, of(2))).conflicts, x.conflicts);
  is('用冲突键逐条选云端', merge(null, snap({}, of(1)), snap({}, of(2)), Object.fromEntries(keys(x).map(k => [k, 'remote']))).snapshot.values, of(2));
  clean('原型上的名字不当作已有值', null, snap({}, { constructor: 1 }), snap(), (y, n) => is(n, y.snapshot.values, { constructor: 1 }));
  clean('卷编号为 constructor', null, H(paper('constructor', 5)), H(paper('__proto__', 6)), (y, n) => is(n, ids(y), ['__proto__', 'constructor']));
}
for (const text of ['{"__proto__":{"bad":1}}', '{"a":{"__proto__":{"bad":1}}}', '{"a":[{"__proto__":null}]}']) for (const i of [0, 1, 2]) throws('拒绝 __proto__ ' + text + ' 第 ' + (i + 1) + ' 个输入', 'UNSAFE_KEY', () => { const a = [snap(), snap(), snap()]; a[i] = snap({}, JSON.parse(text)); merge(...a); });
ok('没有污染原型', ({}).bad === undefined && vm.runInNewContext('({}).bad', page) === undefined);
const many = (n, p, f) => Object.fromEntries(Array.from({ length: n }, (_, i) => [p + i, f(i)])), papers = (n, p) => Array.from({ length: n }, (_, i) => paper(p + i, i + 1));
is('历史 5000 份可以', merge(null, H(...papers(5000, 'a')), H()).snapshot.exam.history.length, 5000);
is('课堂 6000 条可以', Object.keys(merge(null, snap({}, many(6000, 'k', i => i)), snap()).snapshot.values).length, 6000);
for (const i of [0, 1, 2]) {
  const put = x => { const a = [snap(), snap(), snap()]; a[i] = x; return () => merge(...a); };
  throws('历史 5001 份，第 ' + (i + 1) + ' 个输入', 'HISTORY_LIMIT', put(H(...papers(5001, 'a'))));
  throws('课堂 6001 条，第 ' + (i + 1) + ' 个输入', 'VALUES_LIMIT', put(snap({}, many(6001, 'k', i => i))));
}
throws('合并后历史超限', 'HISTORY_LIMIT', () => merge(null, H(...papers(3000, 'a')), H(...papers(2001, 'b'))));
throws('合并后课堂超限', 'VALUES_LIMIT', () => merge(null, snap({}, many(3001, 'a', i => i)), snap({}, many(3000, 'b', i => i))));
for (const [name, x] of [['null', null], ['数组', []], ['缺 values', { exam: snap().exam }], ['缺 notes', (() => { const s = snap(); delete s.exam.notes; return s; })()], ['schema 不同', snap({ schema: 2 })], ['rev 不是整数', snap({ rev: 1.5 })], ['当前卷已有 end', C(paper('x', 5))], ['历史卷 end 为 0', H(draft('x'))], ['卷没有 id', H({ start: 1, end: 2 })], ['编号为空', C(draft(''))], ['历史不是数组', snap({ history: {} })]]) for (const i of [1, 2]) throws('格式不符：' + name + ' 第 ' + (i + 1) + ' 个输入', 'BAD_SNAPSHOT', () => { const a = [null, snap(), snap()]; a[i] = x; merge(...a); });
for (const [name, v] of [['NaN', NaN], ['Infinity', Infinity], ['函数', () => 1], ['日期', new Date(0)], ['Map', new Map()], ['BigInt', 1n], ['数组中的 undefined', [undefined]]]) throws('不是 JSON：' + name, 'BAD_JSON', () => raw(null, snap({}, { a: v }), snap()));
{ const loop = {}; loop.a = loop; throws('循环引用', 'BAD_JSON', () => raw(null, snap({}, loop), snap())); }
is('值为 undefined 的键当作缺失', raw(null, snap({}, { a: undefined }), snap({}, { a: 1 })).snapshot.values, { a: 1 });
{
  const l = snap({ current: b0, notes: { a: { t: 1 } } }), out = merge(null, l, snap({ notes: { a: 2 } }));
  out.snapshot.exam.notes.a.t = 9; is('改动 snapshot 不影响冲突和输入', [out.conflicts[0].local, l.exam.notes.a], [{ t: 1 }, { t: 1 }]);
}

// 九、随机操作：两端各自离线修改后合并
let seed = 11;
const rnd = n => (seed = seed * 48271 % 2147483647) % n;
let serial = 0;
function live(s, who) {
  const x = dup(s), e = x.exam;
  for (let i = rnd(9); i > 0; i--) {
    const k = 'q' + (1 + rnd(3)), v = [0, '', false, null, 'a', 'b', who][rnd(7)], m = [x.values, e.notes, e.stars][rnd(3)];
    switch (rnd(8)) {
      case 0: m[k] = v; break;
      case 1: delete m[k]; break;
      case 2: e.plan = { minutes: 20 + rnd(3), target: '' }; break;
      case 3: e.itemReads = { ...e.itemReads, [k]: 1 + rnd(99) }; break;
      case 4: if (!e.current) e.current = draft(who + ++serial); break;
      case 5: if (e.current) e.current.answers[k] = who + ++serial; break;
      case 6: if (e.current) { e.history.unshift({ ...e.current, end: 1000 + ++serial }); e.current = null; } break;
      case 7: if (e.history.length) e.history[rnd(e.history.length)].self[k] = rnd(4);
    }
  }
  e.rev += 1 + rnd(5);
  return x;
}
const bad = { 对称: 0, 收敛: 0, 重复合并: 0, 丢卷: 0, 丢作答: 0, 最早时间: 0, 冲突: 0 };
const have = (e, id) => e.history.some(h => h.id === id);
let askedAgain = 0, withConflict = 0, withArchive = 0, joinedDrafts = 0;
for (let i = 0; i < 3000; i++) {
  const b = live(live(snap(), 'b'), 'b'), l = live(b, 'l'), r = live(b, 'r'), base = i % 5 ? b : null;
  const x = merge(base, l, r), y = merge(base, r, l);
  if (canon(y.conflicts) !== canon(x.conflicts.map(swap)) || canon(y.archived) !== canon(x.archived)) bad.对称++;
  const pick = Object.fromEntries(x.conflicts.map(c => [c.key, rnd(2) ? 'local' : 'remote'])), other = Object.fromEntries(Object.entries(pick).map(([k, v]) => [k, v === 'local' ? 'remote' : 'local']));
  const m = merge(base, l, r, pick), w = merge(base, r, l, other), s = m.snapshot, e = s.exam;
  if (x.conflicts.length) withConflict++;
  if (m.archived.length) withArchive++;
  if (m.conflicts.length || canon({ ...e, rev: 0, v: s.values }) !== canon({ ...w.snapshot.exam, rev: 0, v: w.snapshot.values })) bad.对称++;
  for (const c of x.conflicts) if (keys(merge(base, l, r, { [c.key]: 'remote' })).includes(c.key)) bad.冲突++;
  if (canon(merge(s, s, s)) !== canon({ snapshot: s, conflicts: [], archived: [] })) bad.重复合并++;
  // 另一端以自己上传过的快照为 base 接收结果。只有两份不同未交卷会再问一次。
  let back = merge(r, r, s);
  const two = r.exam.current && e.current && r.exam.current.id !== e.current.id && !have(e, r.exam.current.id);
  if (canon(keys(back)) !== canon(two ? ['current'] : [])) bad.收敛++;
  if (two) { askedAgain++; back = merge(r, r, s, { current: 'remote' }); }
  if (back.conflicts.length || back.archived.length || canon({ ...back.snapshot.exam, rev: 0, v: back.snapshot.values }) !== canon({ ...e, rev: 0, v: s.values })) bad.收敛++;
  const kids = e.history.map(h => h.id), all = [...l.exam.history, ...r.exam.history].map(h => h.id);
  if (new Set(kids).size !== kids.length || all.some(id => !kids.includes(id)) || e.current && have(e, e.current.id) || e.history.some((h, j) => j && e.history[j - 1].end < h.end)) bad.丢卷++;
  // 每条新作答必须在结果、归档或冲突的某一端里。
  const kept = JSON.stringify([s, m.archived, x.conflicts]);
  for (const side of [l, r]) for (const d of [side.exam.current, ...side.exam.history]) if (d) for (const a of Object.values(d.answers)) {
    const old = [b.exam.current, ...b.exam.history].some(o => o && o.id === d.id && Object.values(o.answers).includes(a));
    if (!old && !kept.includes(JSON.stringify(a))) bad.丢作答++;
  }
  if (l.exam.current && r.exam.current && e.current && l.exam.current.id === r.exam.current.id && !x.conflicts.some(c => c.kind === 'current') && canon(e.current) !== canon(l.exam.current) && canon(e.current) !== canon(r.exam.current)) joinedDrafts++;
  const t = [base, l, r].filter(Boolean).map(q => q.exam.itemReads || {});
  for (const k of ['q1', 'q2', 'q3']) { const seen = t.filter(q => k in q).map(q => q[k]); if (seen.length && e.itemReads[k] !== Math.min(...seen)) bad.最早时间++; }
}
is('3000 组随机操作', bad, { 对称: 0, 收敛: 0, 重复合并: 0, 丢卷: 0, 丢作答: 0, 最早时间: 0, 冲突: 0 });
ok('随机操作确实覆盖冲突、归档和按题合并', withConflict > 100 && withArchive > 50 && joinedDrafts > 20, `：${withConflict} / ${withArchive} / ${joinedDrafts}`);
is('全部调用：输入未变，输出可序列化', dirty, 0);
is('只暴露一个函数，且已冻结', [Object.keys(page.QikeMerge), Object.isFrozen(page.QikeMerge)], [['merge'], true]);

failed.forEach(x => console.log('未通过 ' + x.slice(0, 600)));
console.log(`${total - failed.length} / ${total} 通过`);
console.log(`随机操作中：有冲突 ${withConflict} 组，有归档 ${withArchive} 组，按题合并 ${joinedDrafts} 组，另一端再问当前卷 ${askedAgain} 组`);
process.exitCode = failed.length ? 1 : 0;
