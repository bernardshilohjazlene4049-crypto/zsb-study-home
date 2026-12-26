(function (root) {
  'use strict';

  const KINDS = new Set(['read', 'hint', 'recall', 'practice']);
  const RANK = ['none', 'read', 'hint', 'practice', 'solo', 'transfer'];
  const NO_CAUSE = '未标错因';
  const MAX_WEEKS = 520;
  const int = Number.isSafeInteger;
  const bool = v => typeof v === 'boolean';
  const list = v => Array.isArray(v) ? v : [];

  const validStep = r => !!r && typeof r === 'object' && typeof r.key === 'string' && r.key !== '' &&
    int(r.day) && int(r.at) && r.at >= 0 && KINDS.has(r.kind) &&
    bool(r.pass) && bool(r.flag) && bool(r.seen) && bool(r.pending);

  function level(rows) {
    const steps = list(rows).filter(validStep).map((r, i) => ({ r, i }))
      .sort((a, b) => a.r.day - b.r.day || a.r.at - b.r.at || a.i - b.i);
    const met = new Set(), solved = new Set();
    let run = [], best = 'none', retry = false, helped = 0, pending = 0;
    const raise = code => { if (RANK.indexOf(code) > RANK.indexOf(best)) best = code; };

    for (const { r } of steps) {
      const fresh = !r.seen && !met.has(r.key);
      met.add(r.key);
      if (r.pending) { pending++; continue; }
      if (r.kind === 'read') { raise('read'); continue; }
      if (!r.pass || r.flag) { retry = true; run = []; best = 'none'; continue; }
      if (r.kind === 'hint') helped++;
      if (retry && !fresh) continue;
      retry = false;
      if (r.kind === 'hint') raise('hint');
      else if (r.kind === 'practice' || !fresh) raise('practice');
      else {
        raise(run.some(day => day < (Number.isSafeInteger(r.startDay) ? Math.min(r.startDay, r.day) : r.day)) ? 'transfer' : 'solo');
        run.push(r.day);
        solved.add(r.key);
      }
    }
    return { code: retry ? 'retry' : best, independent: solved.size, helped, pending };
  }

  // 1970-01-01 是星期四，加 3 后星期一对应 0。
  const monday = day => day - (((day + 3) % 7) + 7) % 7;
  const validScore = r => !!r && typeof r === 'object' && int(r.day) && int(r.unit) && bool(r.pending) &&
    (r.pending || bool(r.answered) && Number.isFinite(r.earned) && Number.isFinite(r.max) && r.earned >= 0 && r.max >= r.earned);

  function median(values) {
    if (!values.length) return null;
    const v = values.slice().sort((a, b) => a - b), m = v.length >> 1;
    return v.length % 2 ? v[m] : v[m - 1] + (v[m] - v[m - 1]) / 2;
  }

  function weeks(rows, today, n) {
    if (!int(today) || !int(n) || n < 1) return [];
    const size = Math.min(n, MAX_WEEKS), first = monday(today) - 7 * (size - 1);
    const all = Array.from({ length: size }, (_, i) => ({
      start: first + 7 * i, earned: 0, max: 0, pending: 0, answered: 0, times: [], causes: new Map(), units: new Map()
    }));
    for (const r of list(rows)) {
      if (!validScore(r) || r.day < first || r.day > today) continue;
      const w = all[(monday(r.day) - first) / 7];
      if (r.pending) { w.pending++; continue; }
      w.earned += r.earned;
      w.max += r.max;
      if (r.answered) {
        w.answered++;
        if (Number.isFinite(r.ms) && r.ms > 0) w.times.push(r.ms);
      }
      const u = w.units.get(r.unit) || { unit: r.unit, earned: 0, max: 0, count: 0 };
      u.earned += r.earned;
      u.max += r.max;
      u.count++;
      w.units.set(r.unit, u);
      if (r.max > r.earned) {
        const cause = typeof r.cause === 'string' && r.cause.trim() || NO_CAUSE;
        const c = w.causes.get(cause) || { cause, points: 0, count: 0 };
        c.points += r.max - r.earned;
        c.count++;
        w.causes.set(cause, c);
      }
    }
    return all.map(w => ({
      start: w.start, earned: w.earned, max: w.max, pending: w.pending, answered: w.answered,
      medianMs: median(w.times),
      losses: [...w.causes.values()].sort((a, b) => b.points - a.points || b.count - a.count || (a.cause < b.cause ? -1 : 1)),
      units: [...w.units.values()].sort((a, b) => a.unit - b.unit)
    }));
  }

  root.LearningEvidence = Object.freeze({ level, weeks });
})(typeof window === 'undefined' ? globalThis : window);
