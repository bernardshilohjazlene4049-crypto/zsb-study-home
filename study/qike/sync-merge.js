(function (root) {
  'use strict';

  const MAX_HISTORY = 5000, MAX_VALUES = 6000, MAX_DEPTH = 100;
  const TRAILS = ['keysRead', 'previewRead', 'declaredRead', 'paperClicks', 'itemReads'];
  const KNOWN = new Set(['schema', 'rev', 'plan', 'current', 'history', 'notes', 'stars', ...TRAILS]);
  const GONE = Symbol('gone');

  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const get = (o, k) => has(o, k) ? o[k] : GONE;
  const isMap = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const order = (a, b) => a < b ? -1 : a > b ? 1 : 0;
  const union = (...maps) => [...new Set(maps.flatMap(m => Object.keys(m)))].sort(order);

  function fail(code, text) {
    const e = new Error(text);
    e.code = code;
    throw e;
  }

  function copy(v, depth = 0) {
    if (depth > MAX_DEPTH) fail('BAD_JSON', '数据嵌套过深或循环引用');
    if (v === null || typeof v === 'string' || typeof v === 'boolean') return v;
    if (typeof v === 'number' && Number.isFinite(v)) return v === 0 ? 0 : v;
    if (Array.isArray(v)) return Array.from(v, x => copy(x, depth + 1));
    if (typeof v !== 'object') fail('BAD_JSON', '数据中有 JSON 不支持的值');
    // 只比较原型链长度，这样也接受其他窗口或 iframe 创建的普通对象。
    const proto = Object.getPrototypeOf(v);
    if (proto !== null && Object.getPrototypeOf(proto) !== null) fail('BAD_JSON', '数据中有非普通对象');
    const out = {};
    for (const k of Object.keys(v)) {
      if (k === '__proto__') fail('UNSAFE_KEY', '数据中有不安全的键 __proto__');
      const x = v[k];
      if (x !== undefined) out[k] = copy(x, depth + 1);
    }
    return out;
  }

  function same(a, b) {
    if (a === b) return true;
    if (a === GONE || b === GONE || a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return false;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => same(x, b[i]));
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length && keys.every(k => has(b, k) && same(a[k], b[k]));
  }

  function read(input, side) {
    const need = (ok, what) => { if (!ok) fail('BAD_SNAPSHOT', side + ' 的 ' + what + ' 不符合格式'); };
    const s = copy(input);
    need(isMap(s), '快照');
    need(isMap(s.values), 'values');
    const e = s.exam;
    need(isMap(e), 'exam');
    need(e.schema === 1, 'exam.schema');
    need(Number.isSafeInteger(e.rev) && e.rev >= 0, 'exam.rev');
    for (const k of ['plan', 'notes', 'stars']) need(has(e, k) && isMap(e[k]), 'exam.' + k);
    need(has(e, 'current') && Array.isArray(e.history), 'exam.current 或 exam.history');
    if (Object.keys(s.values).length > MAX_VALUES) fail('VALUES_LIMIT', side + ' 的课堂记录超过 ' + MAX_VALUES + ' 条');
    if (e.history.length > MAX_HISTORY) fail('HISTORY_LIMIT', side + ' 的历史超过 ' + MAX_HISTORY + ' 份');
    const paper = r => isMap(r) && typeof r.id === 'string' && r.id !== '' &&
      Number.isFinite(r.start) && r.start >= 0 && Number.isFinite(r.end);
    need(e.current === null || paper(e.current) && e.current.end === 0, 'exam.current');
    const papers = new Map();
    for (const r of e.history) {
      need(paper(r) && r.end > 0, 'exam.history');
      if (papers.has(r.id) && !same(papers.get(r.id), r)) fail('DUPLICATE_ID', side + ' 的历史中有两份编号相同、内容不同的卷');
      papers.set(r.id, r);
    }
    for (const t of TRAILS) if (has(e, t)) {
      need(isMap(e[t]) && Object.values(e[t]).every(v => Number.isSafeInteger(v) && v > 0), 'exam.' + t);
    }
    return { values: s.values, exam: e, papers };
  }

  const blank = () => read({
    values: {}, exam: { schema: 1, rev: 0, plan: { minutes: 20, target: '' }, current: null, history: [], notes: {}, stars: {} }
  }, 'base');

  // 除字母、数字、点、横线和下划线外都转成 ~ 加十六进制，键名可直接放进页面属性。
  const encode = s => s.replace(/[^A-Za-z0-9._-]/g, c => '~' + c.charCodeAt(0).toString(16).padStart(4, '0'));

  const isEmpty = v => v === GONE || v === null || v === '' || typeof v === 'object' && Object.keys(v).length === 0;

  function adds(draft, done, old) {
    if (isEmpty(draft) || same(draft, done) || same(draft, old)) return false;
    if (!isMap(draft)) return true;
    return Object.keys(draft).some(k => adds(draft[k], isMap(done) ? get(done, k) : GONE, isMap(old) ? get(old, k) : GONE));
  }

  // 顶层数字是计时或位置，不算作答。
  const hasNewWork = (draft, done, old) => Object.keys(draft).some(k =>
    k !== 'id' && typeof draft[k] !== 'number' && adds(draft[k], get(done, k), old ? get(old, k) : GONE));

  // 两端改了不同题时按题合并；不能确定安全时返回 null。
  function mergeDraft(b, l, r) {
    const ids = b.ids;
    if (!Array.isArray(ids) || !ids.every(k => typeof k === 'string') || new Set(ids).size !== ids.length) return null;
    if (!same(ids, l.ids) || !same(ids, r.ids)) return null;
    const known = new Set(ids), byItem = [], out = {};
    const perItem = v => v === GONE || isMap(v) && Object.keys(v).every(k => known.has(k));
    for (const f of [...new Set([...Object.keys(l), ...Object.keys(r)])]) {
      const x = get(l, f), y = get(r, f);
      if (same(x, y)) { out[f] = x; continue; }
      if (![get(b, f), x, y].every(perItem)) return null;
      byItem.push(f);
      out[f] = {};
    }
    const cell = (doc, f, k) => has(doc, f) ? get(doc[f], k) : GONE;
    for (const k of ids) {
      const equal = (p, q) => byItem.every(f => same(cell(p, f, k), cell(q, f, k)));
      const from = equal(l, r) || equal(r, b) ? l : equal(l, b) ? r : null;
      if (!from) return null;
      for (const f of byItem) {
        const v = cell(from, f, k);
        if (v !== GONE) out[f][k] = v;
      }
    }
    return out;
  }

  function merge(baseInput, localInput, remoteInput, choices = {}) {
    const B = baseInput === null || baseInput === undefined ? blank() : read(baseInput, 'base');
    const L = read(localInput, 'local'), R = read(remoteInput, 'remote');
    const conflicts = [], archived = [];

    function ask(kind, field, l, r) {
      const key = kind === field ? kind : kind + ':' + encode(field);
      const pick = choices && has(choices, key) ? choices[key] : null;
      if (pick === 'local') return l;
      if (pick === 'remote') return r;
      const c = { key, kind, field, local: l === GONE ? null : copy(l), remote: r === GONE ? null : copy(r) };
      if (l === GONE || r === GONE) c.missing = l === GONE ? 'local' : 'remote';
      conflicts.push(c);
      return l;
    }

    const three = (kind, field, b, l, r) => same(l, r) || same(r, b) ? l : same(l, b) ? r : ask(kind, field, l, r);

    function table(kind, b, l, r) {
      const out = {};
      for (const k of union(l, r)) {
        const v = three(kind, k, get(b, k), get(l, k), get(r, k));
        if (v !== GONE) out[k] = v;
      }
      return out;
    }

    function mergeHistory() {
      const out = [], from = (s, id) => s.papers.has(id) ? s.papers.get(id) : GONE;
      const drafting = (s, id) => s.exam.current !== null && s.exam.current.id === id;
      const ids = new Set([...L.papers.keys(), ...R.papers.keys()]);
      for (const s of [L, R]) if (s.exam.current && B.papers.has(s.exam.current.id)) ids.add(s.exam.current.id);
      for (const id of [...ids].sort(order)) {
        const b = from(B, id), l = from(L, id), r = from(R, id);
        let v;
        if (l === GONE && r === GONE) v = b;
        else if (l !== GONE && r !== GONE) v = three('history', id, b, l, r);
        else if (b === GONE || drafting(l === GONE ? L : R, id)) v = l === GONE ? r : l;
        else v = ask('history', id, l, r);
        if (v !== GONE) out.push(v);
      }
      return out.sort((a, b) => b.end - a.end || order(a.id, b.id));
    }

    function mergeCurrent() {
      const submitted = id => [L, R, B].map(s => s.papers.get(id)).find(Boolean);
      const open = s => {
        const c = s.exam.current, done = c && submitted(c.id);
        if (!done) return c;
        if (s !== B) {
          const old = B.exam.current && B.exam.current.id === c.id ? B.exam.current : B.papers.get(c.id);
          // 两端成绩不同、还在等选择时，草稿必须和每一份比较。
          const finals = [L, R].map(x => x.papers.get(c.id)).filter(Boolean);
          if ((finals.length ? finals : [done]).some(d => hasNewWork(c, d, old)) && !archived.some(x => same(x, c))) archived.push(copy(c));
        }
        return null;
      };
      const l = open(L), r = open(R), b = open(B);
      if (same(l, r)) return l;
      if (!l || !r) {
        const kept = l || r;
        if (!b || b.id !== kept.id) return kept;
        return same(kept, b) ? null : ask('current', 'current', l, r);
      }
      if (l.id === r.id && b && b.id === l.id) {
        if (same(r, b)) return l;
        if (same(l, b)) return r;
        const joined = mergeDraft(b, l, r);
        if (joined) return joined;
      }
      return ask('current', 'current', l, r);
    }

    const values = table('values', B.values, L.values, R.values);
    const exam = {
      schema: 1,
      rev: L.exam.rev,
      plan: three('plan', 'plan', B.exam.plan, L.exam.plan, R.exam.plan),
      current: mergeCurrent(),
      history: mergeHistory(),
      notes: table('notes', B.exam.notes, L.exam.notes, R.exam.notes),
      stars: table('stars', B.exam.stars, L.exam.stars, R.exam.stars)
    };
    for (const t of TRAILS) {
      const maps = [B, L, R].filter(s => has(s.exam, t)).map(s => s.exam[t]);
      if (!maps.length) continue;
      exam[t] = {};
      for (const k of union(...maps)) exam[t][k] = Math.min(...maps.filter(m => has(m, k)).map(m => m[k]));
    }
    for (const k of union(L.exam, R.exam)) {
      if (KNOWN.has(k)) continue;
      const v = three('exam', k, get(B.exam, k), get(L.exam, k), get(R.exam, k));
      if (v !== GONE) exam[k] = v;
    }

    if (Object.keys(values).length > MAX_VALUES) fail('VALUES_LIMIT', '合并后的课堂记录超过 ' + MAX_VALUES + ' 条');
    if (exam.history.length > MAX_HISTORY) fail('HISTORY_LIMIT', '合并后的历史超过 ' + MAX_HISTORY + ' 份');
    conflicts.sort((a, b) => order(a.key, b.key));
    archived.sort((a, b) => order(a.id, b.id) || order(JSON.stringify(a), JSON.stringify(b)));
    return { snapshot: { values, exam }, conflicts, archived };
  }

  root.QikeMerge = Object.freeze({ merge });
})(typeof window === 'undefined' ? globalThis : window);
