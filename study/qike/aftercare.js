/* 整卷分析：“这张卷补得怎样”。
   build(C, r) 只读计算；panel(C, r) 返回独立 DOM 元素。
   mix(C, r) / mixPanel(C, r)：做本卷前，每题是首次接触、练过同组换题，还是见过原题。
   reserve(C, ids)：挑出今天会用掉最后一道新换题的题号，只给建议。
   不自动挂载、不轮询、不写存储；只有点击补练按钮才会调用 C.create。 */
(function (root) {
'use strict';

const LOST = new Set(['blank', 'part', 'miss', 'plan']);
/* 这些模式的隔天换题答对才算独立通过；纸卷录入和未知模式不算。 */
const ONLINE = new Set(['mock', 'solo', 'practice', 'retest', 'sprint', 'plan', 'diagnostic', 'exam']);
const STATES = {
  again: '又错',
  open: '还没补',
  doubt: '答对存疑',
  repeat: '未隔天验证',
  weak: '换题曾见过',
  pending: '待核分',
  stable: '隔天稳住'
};
const TODO = new Set(['again', 'open', 'doubt', 'repeat', 'weak']);
const LIMITS = [3, 5, 10];

const has = v => v !== undefined && v !== null && v !== '';
const num = v => Number.isFinite(Number(v)) ? Number(v) : 0;
const round = n => Math.round(n * 100) / 100;
const submitted = h => !!h && Array.isArray(h.ids) && has(h.end) && Number.isFinite(Number(h.end)) && Number(h.end) > 0;
const own = (o, k) => o && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined;

function outcome(C, h, k) {
  const m = C.mark(h, k) || {};
  const max = num(m.max), points = m.flag === 'plan' ? 0 : Math.min(max, Math.max(0, num(m.points)));
  const kind = m.flag === 'pass' ? (h.flags && h.flags[k] ? 'doubt' : 'clean') : LOST.has(m.flag) ? 'lost' : 'pending';
  return { kind, max, points, loss: kind === 'lost' ? round(max - points) : 0, planned: m.flag === 'plan', label: String(m.label || '') };
}

/* ---------- 时间与接触 ---------- */
const timeOf = (C, h) => {
  const t = typeof C.practiceEnd === 'function' ? Number(C.practiceEnd(h)) : NaN;
  return Number.isFinite(t) && t > 0 ? t : Number(h.end);
};
const startOf = (C, h) => typeof C.practiceStart === 'function' ? C.practiceStart(h) : Math.min(timeOf(C, h), has(h.start) && Number.isFinite(Number(h.start)) ? Number(h.start) : Infinity);
const startDay = (C, h) => {
  const n = typeof C.startDay === 'function' ? C.startDay(h) : null;
  return has(n) && Number.isFinite(Number(n)) ? Number(n) : C.day(startOf(C, h));
};
const seenBefore = (C, k, h) => typeof C.seenBefore === 'function' && !!C.seenBefore(k, h);
/* 问“到现在为止见过没有”：用一个开始时间足够晚的空记录去问，不写入任何地方。 */
const FAR = Date.UTC(2100, 0, 1);
const seenByNow = (C, k) => seenBefore(C, k, { id: '', title: '', ids: [], mode: 'retest', start: FAR, end: FAR, flags: {} });
/* 同一时刻（例如同一天补录的两张纸卷）按录入先后。 */
const isLater = (C, a, b) => timeOf(C, a) > timeOf(C, b) || timeOf(C, a) === timeOf(C, b) && Number(a.end) > Number(b.end);
function submittedHistory(C) {
  const byId = new Map();
  ((C.db && C.db.history) || []).filter(submitted).forEach(h => { if (!byId.has(h.id)) byId.set(h.id, h); });
  return [...byId.values()];
}

/* ---------- 逐题追踪 ---------- */
function track(C, item, later, firstSeen, baseDay) {
  let state = { lost: 'open', doubt: 'doubt', pending: 'pending', clean: '' }[item.origin];
  const pendings = item.origin === 'pending' ? [{ id: item.record, index: item.index, end: item.time, own: true }] : [];
  let exposed = baseDay, wrongs = item.origin === 'lost' ? 1 : 0, recent = item.loss, why = '';
  const trail = [];
  later.forEach(({ h, ids }) => {
    const marks = ids.map(k => outcome(C, h, k));
    const kinds = marks.map(m => m.kind);
    const result = ['lost', 'pending', 'doubt'].find(k => kinds.includes(k)) || 'clean';
    const variants = ids.filter(k => k !== item.id);
    const spaced = startDay(C, h) > exposed;
    const reason = !variants.length ? 'original' : h.mode === 'paperlog' ? 'paper' : !ONLINE.has(h.mode) ? 'mode' : !spaced ? 'sameday' : '';
    const fresh = variants.some(k => firstSeen.get(k) === h && !seenBefore(C, k, h));
    const time = timeOf(C, h);
    ids.forEach((k, n) => { if (kinds[n] === 'pending') pendings.push({ id: h.id, index: h.ids.indexOf(k), end: time, own: false }); });
    trail.push({ end: time, result, original: !variants.length, paper: h.mode === 'paperlog', spaced, fresh: !!variants.length && fresh });
    exposed = Math.max(exposed, C.day(time));

    if (result === 'lost') {
      wrongs++;
      recent = Math.max(...marks.map(m => m.loss));
      state = 'again';
      why = '';
    } else if (result === 'doubt') {
      state = 'doubt';
      why = '';
    } else if (result === 'pending' || state === '') {
      return;
    } else if (!reason && fresh) {
      state = 'stable';
    } else if (!reason) {
      if (state !== 'stable') state = 'weak';
    } else if (state !== 'stable' && state !== 'weak') {
      state = 'repeat';
      why = reason;
    }
  });
  /* 有一次没核完，就先核分；核完重算时，中间的对错仍按时间生效。 */
  if (pendings.length) state = 'pending';
  return Object.assign(item, { state, pendingAt: pendings[0] || null, wrongs, recent, why, exposed, trail });
}

/* ---------- 换题：只认 available，且不碰 A/B 卷 ---------- */
function variantsOf(C, g, used, stats, firstSeen) {
  if(stats?.guarded?.has(g))return { fresh:[], seen:[], reason:'本课正在保留七日复测题。可在七日复测页看日期，暂不重排前两题。' };
  const all = (own(C.groups, g) || []).filter(k => own(C.bank, k));
  const mock = all.some(k => has(C.bank[k].slot));
  const others = all.filter(k => !used.has(k) && (!mock || Number(C.bank[k].side) === 2));
  let allowed = null;
  try { allowed = C.available(g, stats); } catch (e) { /* 下面给出原因 */ }
  const ok = new Set(Array.isArray(allowed) ? allowed : []);
  const ids = others.filter(k => ok.has(k));
  const known = k => firstSeen.has(k) || seenByNow(C, k);
  const seen = ids.filter(known), fresh = ids.filter(k => !seen.includes(k));
  let reason = '';
  if (!ids.length) {
    if (!Array.isArray(allowed)) reason = '题库没有返回可练的题，请刷新后再看。';
    else if (!others.length) reason = mock ? '这组没有专用订正题。四轮卷内题不拿来练，免得提前看到。' : '这组只有原题，没有同组换题。';
    else if (others.every(known)) reason = '同组换题都见过，题库目前不再安排。';
    else reason = '同组有换题，但题库目前不允许练。';
  }
  return { fresh, seen, reason };
}

function build(C, r) {
  if (!submitted(r)) return { ready: false, items: [], groups: [], counts: {}, plan: { due: [], later: [], spare: [], blocked: [] } };

  const history = submittedHistory(C).filter(h => h.id !== r.id);
  const order = [r, ...history].map(h => ({ h, t: timeOf(C, h) })).sort((a, b) => a.t - b.t || a.h.end - b.h.end || num(a.h.start) - num(b.h.start) || (String(a.h.id) < String(b.h.id) ? -1 : 1)).map(x => x.h);

  const firstSeen = new Map();
  order.forEach(h => h.ids.forEach(k => { if (!firstSeen.has(k)) firstSeen.set(k, h); }));

  const keyOf = k => { const q = own(C.bank, k); return q ? (has(q.g) ? 'g:' + q.g : 'q:' + k) : ''; };
  const afterByGroup = new Map();
  order.filter(h => h !== r && isLater(C, h, r)).forEach(h => {
    const found = new Map();
    new Set(h.ids).forEach(k => { const key = keyOf(k); if (key) found.set(key, (found.get(key) || []).concat(k)); });
    found.forEach((ids, key) => { if (!afterByGroup.has(key)) afterByGroup.set(key, []); afterByGroup.get(key).push({ h, ids }); });
  });

  const baseTime = timeOf(C, r), baseDay = C.day(baseTime);
  const used = new Set(r.ids), done = new Set(), tracked = [];
  const paper = { points: 0, max: 0, pendingMax: 0, pending: 0, clean: 0, missing: 0, total: used.size };
  r.ids.forEach((k, index) => {
    if (done.has(k)) return;
    done.add(k);
    const q = own(C.bank, k);
    if (!q) { paper.missing++; return; }
    const m = outcome(C, r, k);
    if (m.kind === 'pending') { paper.pending++; paper.pendingMax = round(paper.pendingMax + m.max); }
    else { paper.points = round(paper.points + m.points); paper.max = round(paper.max + m.max); }
    if (m.kind === 'clean') paper.clean++;
    const unit = C.units && C.units.get(q.u);
    const item = track(C, { id: k, record: r.id, time: baseTime, planned: m.planned, index, no: index + 1, key: keyOf(k), g: q.g, z: q.z, area: String(own(C.areas, q.z) || '未分类'), u: q.u, unit: unit ? String(unit.title) : '',
      origin: m.kind, loss: m.loss, points: m.points, max: m.max, label: m.label }, afterByGroup.get(keyOf(k)) || [], firstSeen, baseDay);
    if (item.state) tracked.push(item);
  });

  const counts = {};
  Object.keys(STATES).forEach(s => { counts[s] = tracked.filter(i => i.state === s).length; });
  counts.lost = tracked.filter(i => i.origin === 'lost').length;
  counts.doubted = tracked.filter(i => i.origin === 'doubt').length;
  counts.relapsed = tracked.filter(i => i.origin === 'clean').length;
  counts.todo = tracked.filter(i => TODO.has(i.state)).length;

  /* 同组只练一道：反复错在前，其次看失分 */
  const stats = C.historyStats ? C.historyStats() : undefined;
  const today = C.today();
  const grouped = new Map();
  const waitingGroup = new Map(tracked.filter(i => i.pendingAt).map(i => [i.key,i.pendingAt]));
  tracked.filter(i => TODO.has(i.state)).forEach(i => { if (!grouped.has(i.key)) grouped.set(i.key, []); grouped.get(i.key).push(i); });
  const groups = [...grouped.values()].map(items => {
    const v = has(items[0].g) ? variantsOf(C, items[0].g, used, stats, firstSeen) : { fresh: [], seen: [], reason: '这道题没有分组，找不到换题。' };
    const exposed = Math.max(...items.map(i => i.exposed));
    const finished = items.every(i => i.state === 'weak') && !v.fresh.length;
    const waiting = waitingGroup.has(items[0].key);
    const pick = waiting || finished ? null : v.fresh[0] || v.seen[0] || null;
    return {
      g: items[0].g, items, exposed, pick, freshLeft: v.fresh.length, repeatPick: !!pick && !v.fresh.length,
      due: today > exposed, wait: Math.max(0, exposed + 1 - today),
      wrongs: Math.max(...items.map(i => i.wrongs)), loss: Math.max(round(items.reduce((n, i) => n + i.loss, 0)), ...items.map(i => i.recent)),
      minutes: pick ? Math.max(0, num(C.effort(C.bank[pick]))) : 0,
      reason: waiting ? '这一组还有原稿待核，先核对后再练。' : pick ? '' : finished && !v.reason ? '同组换题都见过，隔天也做对了，目前没有新题可再验证。' : v.reason
    };
  }).sort((a, b) => (b.wrongs > 1 ? b.wrongs : 0) - (a.wrongs > 1 ? a.wrongs : 0) || b.loss - a.loss || b.wrongs - a.wrongs || a.items[0].index - b.items[0].index);

  const can = groups.filter(x => x.pick);
  const plan = {
    due: can.filter(x => x.due),
    later: can.filter(x => !x.due),
    spare: can.filter(x => !x.due && x.freshLeft > 1),
    blocked: groups.filter(x => !x.pick)
  };
  groups.forEach(x => x.items.forEach(i => { i.group = x; }));
  return { ready: true, paper, items: tracked, counts, groups, plan, busy: !!(C.db && C.db.current) };
}
const minutesOf = list => Math.ceil(list.reduce((n, x) => n + x.minutes, 0));

/* ---------- 文案 ---------- */
function verdict(d) {
  const c = d.counts, total = c.lost + c.doubted;
  const parts = [c.lost && '失分 ' + c.lost + ' 题', c.doubted && '答对存疑 ' + c.doubted + ' 题'].filter(Boolean).join('、');
  const mine = d.items.filter(i => i.origin === 'lost' || i.origin === 'doubt');
  const fixed = mine.filter(i => i.state === 'stable').length, open = mine.filter(i => TODO.has(i.state)).length, again = mine.filter(i => i.state === 'again').length;
  const clean = d.items.filter(i => i.origin === 'clean'), bad = clean.filter(i => TODO.has(i.state));
  const wrong = bad.filter(i => i.wrongs).length, unsure = bad.length - wrong, waiting = clean.filter(i => i.state === 'pending').length;
  const slips = [wrong && wrong + ' 题当时答对、后来做错', unsure && unsure + ' 题当时答对、后来存疑', waiting && waiting + ' 题当时答对、后来待核'].filter(Boolean).join('，');
  if (!d.items.length) return d.paper.missing ? '能读到的题里没有失分或存疑。' : '这张卷没有失分，也没有存疑。';
  if (!total && !c.todo) return c.pending ? '还有 ' + c.pending + ' 题没定分，先核分再看漏洞。' : '后来做错或存疑的题也已隔天换题稳住。';
  if (!total) return '已核的题当时没有失分，但有 ' + slips + '。';
  const tail = slips ? '另有 ' + slips + '。' : '';
  if (fixed === total) return parts + '，都已隔天换题稳住。' + tail;
  return parts + '。' + (fixed ? '已隔天稳住 ' + fixed + ' 题。' : '') + (open && (open !== total || fixed || again) ? '还有 ' + open + ' 题要补。' : '') + (again ? '其中 ' + again + ' 题又错。' : '') + tail;
}
const waitText = n => n <= 1 ? '明天' : n + ' 天后';
// Take the highest-priority groups that fit. Never split a question or silently exceed the time chosen.
const BUDGETS = [5,10,15,20,30,45,60,90];
function withinBudget(list,limit,budget) {
  const result = [];
  let available = budget;
  for (const item of list) {
    if (result.length >= limit) break;
    if (item.minutes > available) continue;
    result.push(item);available -= item.minutes;
  }
  return result;
}
function nextStep(d, limit, budget) {
  const p = d.plan;
  if (d.busy) return '你有一张卷还没交。先完成它，再来补练。';
  const due = p.due.length > 0, pool = due ? p.due : p.later;
  const batch = withinBudget(pool,limit,budget);
  if (pool.length && !batch.length) return '最短的一题也需要约 ' + Math.ceil(Math.min(...pool.map(x => x.minutes))) + ' 分钟。可以增加时间，或先核对原稿。';
  if (batch.length) {
    const n = batch.length + ' 题，约 ' + minutesOf(batch) + ' 分钟。';
    const fresh = batch.filter(x => !x.repeatPick).length;
    const used = batch.length - fresh;
    const extra = used ? '其中 ' + used + ' 题以前见过，做对只算巩固。' : '';
    if (due) return '今天可练 ' + pool.length + ' 组，先做 ' + n + extra;
    const wait = Math.max(...batch.map(x => x.wait));
    return '今天先订正，' + waitText(wait) + (fresh ? '换题复测 ' : '巩固 ') + n + extra;
  }
  if (p.blocked.length && d.counts.pending) return '先核对待评原稿，再看本卷该补哪些题。';
  if (p.blocked.some(x => x.reason?.includes('七日复测'))) return '这课已留出七天，先看原稿，再到七日复测查看开放日期。';
  if (p.blocked.length) return '暂时没有可用的换题，可以回到课堂，换条件再试。';
  return d.counts.pending ? '核完分，这里会重新判断。' : '不用再为这张卷安排练习。';
}
function evidence(i) {
  if (i.state === 'pending') return (i.pendingAt.own ? '原卷这题还没定分，不当作零分。' : '后来练的一次还没定分，不当作零分。') + (i.trail.some(e => e.result === 'lost') ? '后来有做错的记录，核完再安排。' : '');
  if (i.state === 'again') return i.origin === 'clean' ? '当时答对，后来同组题做错。' : '补过之后，最近一次又错。';
  if (i.state === 'open') return '交卷后还没练过同组题。';
  if (i.state === 'doubt') return i.trail.length ? '最近一次答对，但标了存疑。' : '答对了，但当时标了存疑。';
  if (i.state === 'weak') return '隔天做对了，但那道换题以前见过。';
  if (i.state === 'stable') return '隔天换了新题，无存疑答对。';
  return { original: '只重做对了原题，还没换题。', paper: '只有纸卷记录，还没隔天换题。', sameday: '同一天练对的，还没隔天验证。', mode: '这次练习的方式不能算独立复测。' }[i.why];
}
function stepOf(i) {
  if (i.state === 'pending') return '先核分';
  if (i.state === 'stable') return '不用再安排';
  const x = i.group;
  if (!x.pick) return x.reason;
  return (x.due ? '今天可换题复测' : waitText(x.wait) + '换题复测') + '，约 ' + Math.ceil(x.minutes) + ' 分钟' + (x.repeatPick ? '（换题以前见过，只能算巩固）' : '');
}
const dateText = t => { const d = new Date(t + 288e5); return (d.getUTCMonth() + 1) + '月' + d.getUTCDate() + '日'; };
const trailText = e => dateText(e.end) + ' ' + (e.paper ? '纸卷' : e.original ? '原题' : '换题') + { lost: '做错', pending: '待核', doubt: '答对存疑', clean: '答对' }[e.result];

/* ---------- 界面 ---------- */
let serial = 0;
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  Object.entries(attrs || {}).forEach(([k, v]) => {
    if (v === null || v === undefined || v === false) return;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? '' : String(v));
  });
  el.append(...kids.flat(Infinity).filter(x => x !== null && x !== undefined && x !== false && x !== ''));
  return el;
}

function panel(C, r) {
  const uid = 'qac' + (++serial);
  const box = h('section', { class: 'qac', 'aria-labelledby': uid + '-t' });
  let budget = BUDGETS.includes(C.db?.plan?.minutes) ? C.db.plan.minutes : 20;
  let d = build(C, r), limit = 5, state = 'todo', area = '', open = false, message = '', creating = false;
  const report = i => '#/exam/report/' + encodeURIComponent(i.id) + '/' + i.index;
  const original = i => report({ id: r.id, index: i.index });
  /* 作答中不打开解析，免得看到本场答案；点击时再查一次。 */
  const guard = e => { if (!(C.db && C.db.current)) return; e.preventDefault(); d = build(C, r); say('你有一张卷还没交，交卷后再看解析。'); };
  const reportLink = (attrs, text) => !d.busy && h('a', Object.assign({ onclick: guard, onauxclick: guard }, attrs), text);

  function start(kind) {
    if (creating) return;
    const shown = chosen(kind).map(x => x.pick);
    d = build(C, r);
    const now = chosen(kind).map(x => x.pick);
    if (d.busy) return say('你有一张卷还没交，这次没有新建练习。');
    if (!now.length || now.join('\n') !== shown.join('\n')) return say('记录刚有变化，安排已更新，请看过后再点一次。');
    creating = true;
    let made = false;
    try { made = C.create(now, '本卷补练', 'retest', 0); } catch (e) { made = false; }
    creating = false;
    if (!made) { d = build(C, r); return say('没能新建练习，原来的记录没有变。'); }
    if (root.QExam && typeof root.QExam.nav === 'function') root.QExam.nav('run');
    else { d = build(C, r); say('练习已建好，请从考试页继续作答。'); }
  }
  function chosen(kind) {
    return withinBudget(kind === 'due' ? d.plan.due : kind === 'spare' ? d.plan.spare : d.plan.later,limit,budget);
  }
  function say(text) { message = text; draw(); const m = box.querySelector('.qac-msg'); if (m) m.focus(); }

  function actions() {
    const p = d.plan, kind = p.due.length ? 'due' : p.spare.length ? 'spare' : p.later.length ? 'later' : '';
    const pend = d.items.find(i => i.state === 'pending' && i.pendingAt.own) || d.items.find(i => i.state === 'pending');
    const pool = kind === 'due' ? p.due : kind === 'spare' ? p.spare : p.later;
    const list = kind ? chosen(kind) : [];
    const look = pend || (d.groups[0] && d.groups[0].items[0]);
    const go = kind && list.length > 0 && h('button', { type: 'button', class: 'qac-btn' + (kind === 'due' && !pend ? ' main' : ''), disabled: d.busy, 'data-k': 'go', onclick: () => start(kind) },
      (kind === 'due' ? (list.every(x=>x.repeatPick) ? '再巩固 ' : '换题复测 ') : kind === 'spare' ? '今天先练 ' : '仍要今天练 ') + list.length + ' 题 · 约 ' + minutesOf(list) + ' 分钟');
    const link = look && reportLink({ class: 'qac-btn' + (pend || kind !== 'due' ? ' main' : ''), href: pend ? report(pend.pendingAt) : original(look) }, pend ? '先核分 · ' + (pend.pendingAt.own ? '' : dateText(pend.pendingAt.end) + '那次') + '第 ' + (pend.pendingAt.index + 1) + ' 题' : '核对原题 · 第 ' + look.no + ' 题');
    const timeLimit = kind && h('label', { class: 'qac-limit' }, '这次有',
      h('select', { 'data-k':'budget', 'aria-label':'本次补练时间', disabled:d.busy, onchange:e=>{budget=Number(e.target.value);message='';draw();} }, BUDGETS.map(n=>h('option',{value:n,selected:n===budget},n+' 分钟'))));
    const pickLimit = pool.length > LIMITS[0] && h('label', { class: 'qac-limit' }, '每次最多',
      h('select', { 'data-k': 'limit', disabled: d.busy, onchange: e => { limit = Number(e.target.value); message = ''; draw(); } }, LIMITS.map(n => h('option', { value: n, selected: n === limit }, n + ' 题'))));
    const note = !list.length ? '' : kind === 'spare' ? '今天练只算同日练习，还留有新题供隔天复测。' : kind === 'later' ? (list.every(x=>x.repeatPick) ? '这些题都已见过，今天只作巩固。' : '如果今天就练，会用掉留给隔天复测的新题。') : '';
    return [h('div', { class: 'qac-actions' }, kind === 'due' && !pend ? [go, link, timeLimit, pickLimit] : [link, go, timeLimit, pickLimit]), !d.busy && note && h('p', { class: 'qac-note' }, note)];
  }

  function rows() {
    const want = i => (state === 'all' || (state === 'todo' ? TODO.has(i.state) : i.state === state)) && (!area || String(i.z) === area);
    const list = d.items.filter(want);
    if (!list.length) return h('p', { class: 'qac-none' }, '这个筛选下没有题。');
    return h('ol', { class: 'qac-list' }, list.map(i => h('li', { 'data-id': i.id, 'data-state': i.state },
      h('b', { class: 'qac-no' }, '第 ' + i.no + ' 题'),
      h('div', { class: 'qac-what' }, h('p', {}, i.area + (i.unit ? ' · ' + i.unit : '')),
        h('small', {}, { lost: (i.planned ? '原卷只写了思路，失 ' : '原卷失 ') + i.loss + ' 分', doubt: '原卷答对，标了存疑', pending: '原卷待核，满分 ' + i.max + ' 分', clean: '原卷答对' }[i.origin])),
      h('div', { class: 'qac-how' }, h('p', {}, h('b', { class: 'qac-state' }, STATES[i.state]), evidence(i)),
        i.trail.length > 0 && h('small', {}, (i.trail.length > 4 ? '最近 4 次：' : '') + i.trail.slice(-4).map(trailText).join(' → ')),
        h('small', {}, stepOf(i))),
      h('div', { class: 'qac-links' }, i.state === 'pending' && !i.pendingAt.own && reportLink({ href: report(i.pendingAt), 'aria-label': '去核分，' + dateText(i.pendingAt.end) + '那次第 ' + (i.pendingAt.index + 1) + ' 题' }, '去核分'), reportLink({ href: original(i), 'aria-label': (i.pendingAt && i.pendingAt.own ? '去核分' : '核对原题') + '，第 ' + i.no + ' 题' }, i.pendingAt && i.pendingAt.own ? '去核分' : '核对原题'), has(i.u) && h('a', { href: '#/exam/unit/' + encodeURIComponent(i.u), 'aria-label': '回课：' + (i.unit || i.area) }, '回课')))));
  }

  function draw() {
    const active = document.activeElement, key = box.contains(active) ? active.getAttribute('data-k') : null;
    const title = h('h3', { id: uid + '-t' }, '这张卷补得怎样');
    if (!d.ready) return box.replaceChildren(title, h('p', { class: 'qac-verdict' }, '交卷后才能看补练情况。'));
    const c = d.counts, areas = [...new Map(d.items.map(i => [String(i.z), i.area]))];
    const pick = s => { state = s; open = true; message = ''; draw(); };
    const filter = (s, name, n) => h('button', { type: 'button', 'data-k': 'f-' + s, 'data-state': s, 'aria-pressed': String(open && state === s), onclick: () => pick(s) }, name + ' ', h('b', {}, n));
    const p = d.paper;
    box.replaceChildren(...[title,
      h('p', { class: 'qac-verdict' }, verdict(d)),
      d.items.length > 0 && h('p', { class: 'qac-next' }, c.pending > 0 && !d.busy && '先核 ' + c.pending + ' 题的分。', nextStep(d, limit, budget)),
      message && h('p', { class: 'qac-msg', role: 'status', tabindex: -1 }, message),
      actions(),
      d.items.length > 0 && h('details', { open }, h('summary', { 'data-k': 'sum' }, '逐题查看（' + d.items.length + ' 题）'),
        (c.todo !== d.items.length || Object.keys(STATES).filter(s=>c[s]).length > 1) && h('div', { class: 'qac-filters', role: 'group', 'aria-label': '按补练情况筛选' }, c.todo > 0 && filter('todo', '还要补', c.todo), Object.keys(STATES).filter(s => c[s] && !(s === 'open' && c.open === c.todo)).map(s => filter(s, STATES[s], c[s])), (c.todo !== d.items.length || c.todo === 0) && filter('all', '全部', d.items.length)),
        areas.length > 1 && h('label', { class: 'qac-area' }, '方向', h('select', { 'data-k': 'area', onchange: e => { area = e.target.value; draw(); } }, h('option', { value: '' }, '全部方向'), areas.map(([z, name]) => h('option', { value: z, selected: z === area }, name)))),
        rows()),
      d.plan.blocked.length > 0 && h('details', { class: 'qac-blocked' }, h('summary', {}, d.plan.blocked.length + ' 组没有可用换题'),
        h('ul', {}, d.plan.blocked.map(x => h('li', {}, '第 ' + x.items.map(i => i.no).join('、') + ' 题：' + x.reason)))),
      h('p', { class: 'qac-foot' }, (p.pending && !p.max ? '原卷全部待核，共 ' + p.pendingMax + ' 分' : '原卷' + (p.pending ? '已核部分 ' : ' ') + p.points + ' / ' + p.max + ' 分' + (p.pending ? '，另有 ' + p.pendingMax + ' 分待核' : '')) + '，不会因补练改变。' + (p.missing ? '有 ' + p.missing + ' 题已不在题库，未计入。' : ''))
    ].flat(Infinity).filter(Boolean));
    const list = box.querySelector('details');
    if (list && !list.classList.contains('qac-blocked')) list.addEventListener('toggle', () => {
      if (list.open === open) return;
      open = list.open;
      box.querySelectorAll('.qac-filters button').forEach(b => b.setAttribute('aria-pressed', String(open && b.dataset.state === state)));
    });
    if (key) { const again = [...box.querySelectorAll('[data-k]')].find(e => e.getAttribute('data-k') === key); if (again) again.focus({ preventScroll: true }); }
  }
  if (d.ready && !d.counts.todo) state = 'all';
  draw();
  return box;
}

/* ---------- 考前接触 ---------- */
const KINDS = { first: '首次接触考点', group: '见过同组题', same: '见过原题' };
function mix(C, r) {
  const kinds = {};
  Object.keys(KINDS).forEach(k => { kinds[k] = { count: 0, points: 0, max: 0, pending: 0, pendingMax: 0, ids: [] }; });
  if (!submitted(r)) return { ready: false, total: 0, kinds, unknown: [] };
  const seenIds = new Set(), seenGroups = new Set(), begin = startOf(C, r);
  submittedHistory(C).filter(h => h.id !== r.id && timeOf(C, h) <= begin && isLater(C, r, h)).forEach(h => h.ids.forEach(k => {
    seenIds.add(k);
    const q = own(C.bank, k);
    if (q && has(q.g)) seenGroups.add(String(q.g));
  }));
  const ids = [...new Set(r.ids)], unknown = [];
  ids.forEach(k => {
    const q = own(C.bank, k), same = seenIds.has(k) || seenBefore(C, k, r);
    if (!q || !same && !has(q.g)) { unknown.push(k); return; }
    const near = () => seenGroups.has(String(q.g)) || (own(C.groups, q.g) || []).some(x => x !== k && seenBefore(C, x, r));
    const to = kinds[same ? 'same' : near() ? 'group' : 'first'], m = outcome(C, r, k);
    to.count++;
    to.ids.push(k);
    if (m.kind === 'pending') { to.pending++; to.pendingMax = round(to.pendingMax + m.max); }
    else { to.points = round(to.points + m.points); to.max = round(to.max + m.max); }
  });
  return { ready: true, total: ids.length, kinds, unknown };
}
function mixPanel(C, r) {
  const id = 'qac' + (++serial) + '-t', m = mix(C, r), used = Object.keys(KINDS).filter(k => m.kinds[k].count);
  const box = h('section', { class: 'qac qac-mix', 'aria-labelledby': id }, h('h3', { id }, '做这张卷前接触过什么'));
  if (!m.ready) { box.append(h('p', { class: 'qac-verdict' }, '交卷后才能看。')); return box; }
  box.append(h('p', { class: 'qac-verdict' }, used.length ? m.total + ' 题里，' + used.map(k => KINDS[k] + ' ' + m.kinds[k].count + ' 题').join('，') + '。' : '这张卷的题目无法归类。'));
  if (used.length) box.append(h('details', {}, h('summary', {}, '分开看得分'),
    h('table', {}, h('thead', {}, h('tr', {}, ['考前情况', '题数', '已核得分', '待核'].map(x => h('th', { scope: 'col' }, x)))),
      h('tbody', {}, used.map(k => { const x = m.kinds[k]; return h('tr', { 'data-kind': k }, h('th', { scope: 'row' }, KINDS[k]), h('td', {}, String(x.count)),
        h('td', {}, x.count > x.pending ? x.points + ' / ' + x.max : '还没核'), h('td', {}, x.pending ? x.pending + ' 题 ' + x.pendingMax + ' 分' : '无')); }))),
    h('p', { class: 'qac-note' }, '只看本机记录。预览、点击卷面 PDF 或标记见过都会作为接触线索。已核满分不含待核题，分数仅供复盘。')));
  if (used.length && m.unknown.length) box.append(h('p', { class: 'qac-note' }, '有 ' + m.unknown.length + ' 题不在题库或没有分组，未归类。'));
  return box;
}

/* ---------- 重练前提醒 ---------- */
function reserve(C, ids) {
  const today = C.today(), done = new Set(), touched = new Set(), byGroup = new Map();
  submittedHistory(C).forEach(h => {
    const now = C.day(timeOf(C, h)) === today;
    h.ids.forEach(k => { done.add(k); const q = own(C.bank, k); if (now && q && has(q.g)) touched.add(String(q.g)); });
  });
  new Set(Array.isArray(ids) ? ids : []).forEach(k => {
    const q = own(C.bank, k);
    if (!q || !has(q.g) || !touched.has(String(q.g))) return;
    if (!byGroup.has(q.g)) byGroup.set(q.g, []);
    byGroup.get(q.g).push(k);
  });
  if (!byGroup.size) return [];
  const stats = C.historyStats ? C.historyStats() : undefined, out = [];
  byGroup.forEach((picked, g) => {
    const fresh = new Set(variantsOf(C, g, done, stats, done).fresh), taking = picked.filter(k => fresh.has(k));
    /* 选了几道新题但还有剩余就不提示；全选时只提示最后一道，留下它即可。 */
    if (taking.length && taking.length === fresh.size) out.push(taking[taking.length - 1]);
  });
  return out;
}

root.QAftercare = { build, panel, mix, mixPanel, reserve };
})(window);
