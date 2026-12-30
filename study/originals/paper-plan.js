(function (root) {
  'use strict';

  const hasOwn = Object.prototype.hasOwnProperty;
  const MIX_APPS = ['word', 'excel', 'ppt'];

  // 安全读取无原型或普通字典中的单条记录
  function getRec(records, id) {
    return records && hasOwn.call(records, id) ? records[id] : null;
  }

  // 将 YYYY-MM-DD 转为与时区无关的连续儒略日数，确定每日轮转起点
  function dayIndex(ymd) {
    const p = String(ymd || '').split('-');
    const y = Number(p[0]) || 0;
    const m = Number(p[1]) || 0;
    const d = Number(p[2]) || 0;
    const a = Math.floor((14 - m) / 12);
    const Y = y + 4800 - a;
    const M = m + 12 * a - 3;
    return (
      d +
      Math.floor((153 * M + 2) / 5) +
      365 * Y +
      Math.floor(Y / 4) -
      Math.floor(Y / 100) +
      Math.floor(Y / 400) -
      32045
    );
  }

  // 循环左移数组（不修改原数组）
  function rotate(list, shift) {
    const n = list.length;
    if (n <= 1) return list.slice();
    const s = ((shift % n) + n) % n;
    return s === 0 ? list.slice() : list.slice(s).concat(list.slice(0, s));
  }

  function topicKey(item) {
    return item.topic == null ? '' : String(item.topic);
  }

  // 优先级分档：0=到期，1=未练，2=已通过，3=尚未到期
  function getTier(rec, today) {
    if (!rec) return 1;
    if (typeof rec.next !== 'string' || !rec.next) return 2;
    return rec.next <= today ? 0 : 3;
  }

  // 同优先级内按最大主题数分槽交错，尽量分散相同 topic
  function spreadByTopic(items, seed) {
    if (items.length <= 2) return items.slice();
    const map = new Map();
    for (let i = 0; i < items.length; i++) {
      const key = topicKey(items[i]);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(items[i]);
    }
    if (map.size <= 1) return items.slice();
    const buckets = Array.from(map.values())
      .map((bk) => rotate(bk, seed))
      .sort((a, b) => b.length - a.length);
    const m = buckets[0].length;
    if (m <= 1) return items.slice();
    const rows = Array.from({ length: m }, (_, i) => [buckets[0][i]]);
    const rest = [];
    for (let i = 1; i < buckets.length; i++) rest.push(...buckets[i]);
    if (rest.length < m) {
      const spreadRest = spreadByTopic(rest, seed);
      for (let i = 0; i < spreadRest.length; i++) {
        rows[Math.floor((i * m) / spreadRest.length)].push(spreadRest[i]);
      }
    } else {
      for (let i = 0; i < rest.length; i++) {
        rows[i % m].push(rest[i]);
      }
    }
    const out = [];
    for (let i = 0; i < rows.length; i++) out.push(...rows[i]);
    return out;
  }

  // 为单个软件分池排好队列：按四档优先级分层，层内分散主题并按日期轮转
  function buildAppQueue(items, records, today, seed) {
    const tiers = [[], [], [], []];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      tiers[getTier(getRec(records, item.id), today)].push(item);
    }
    const queue = [];
    for (let t = 0; t < 4; t++) {
      const dispersed = spreadByTopic(tiers[t], seed);
      const n = dispersed.length;
      let start = n > 0 ? ((seed % n) + n) % n : 0;
      // 存在多个主题时，避免每日轮转恰好落在同主题相邻接缝上
      if (n >= 3) {
        for (let step = 0; step < n; step++) {
          if (topicKey(dispersed[start]) !== topicKey(dispersed[(start + 1) % n])) break;
          start = (start + 1) % n;
        }
      }
      const rotated = rotate(dispersed, start);
      for (let i = 0; i < rotated.length; i++) {
        queue.push({ id: rotated[i].id, tier: t });
      }
    }
    return queue;
  }

  // today / wrong：按 next 升序、missed.length 降序、pool 原序，再按 offset 循环换组
  function selectReview(pool, records, scope, lim, today, off) {
    const list = [];
    for (let i = 0; i < pool.length; i++) {
      const item = pool[i];
      const rec = getRec(records, item.id);
      if (!rec || typeof rec.next !== 'string' || !rec.next) continue;
      const missedLen = Array.isArray(rec.missed) ? rec.missed.length : 0;
      if (scope === 'today' ? rec.next <= today : missedLen > 0) {
        list.push({ id: item.id, next: rec.next, missed: missedLen, index: i });
      }
    }
    const n = list.length;
    const take = Math.min(lim, n);
    if (take === 0) return [];
    list.sort((a, b) => {
      if (a.next !== b.next) return a.next < b.next ? -1 : 1;
      if (a.missed !== b.missed) return b.missed - a.missed;
      return a.index - b.index;
    });
    const step = take < n ? take : 1;
    const start = (off * step) % n;
    const out = [];
    for (let i = 0; i < take; i++) out.push(list[(start + i) % n].id);
    return out;
  }

  function select(pool, records, { scope, limit, today, offset }) {
    if (!Array.isArray(pool) || pool.length === 0) return [];
    const lim = Math.floor(Number(limit) || 0);
    if (lim <= 0) return [];
    const off = Math.max(0, Math.floor(Number(offset) || 0));

    if (scope === 'today' || scope === 'wrong') {
      return selectReview(pool, records, scope, lim, today, off);
    }

    // 过滤合规题目并按软件分池
    const byApp = new Map();
    for (let i = 0; i < pool.length; i++) {
      const item = pool[i];
      const ok =
        scope === 'mix'
          ? item.group === 'paper'
          : scope === 'templates'
            ? item.group === 'template'
            : scope === 'word' || scope === 'excel' || scope === 'ppt'
              ? item.group === 'paper' && item.app === scope
              : false;
      if (!ok) continue;
      if (!byApp.has(item.app)) byApp.set(item.app, []);
      byApp.get(item.app).push(item);
    }
    if (byApp.size === 0) return [];

    // 确定软件顺序：mix 保持 word/excel/ppt 顺序，templates 按日期轮转初始先后
    const appNames = [];
    if (scope === 'mix') {
      for (let i = 0; i < MIX_APPS.length; i++) {
        if (byApp.has(MIX_APPS[i])) appNames.push(MIX_APPS[i]);
      }
      byApp.forEach((_, app) => {
        if (appNames.indexOf(app) === -1) appNames.push(app);
      });
    } else {
      byApp.forEach((_, app) => appNames.push(app));
    }

    const seed = dayIndex(today);
    const orderedApps = scope === 'templates' ? rotate(appNames, seed) : appNames;
    const queues = [];
    let total = 0;
    for (let i = 0; i < orderedApps.length; i++) {
      const list = buildAppQueue(byApp.get(orderedApps[i]), records, today, seed);
      if (list.length > 0) {
        queues.push({ list, order: i });
        total += list.length;
      }
    }
    if (total === 0) return [];

    // 多软件合卷时，优先级更靠前的软件优先排在前面，同级保留原先后顺序
    const k = queues.length;
    if (k > 1) {
      const checkLen = Math.max(1, Math.ceil(lim / k));
      queues.sort((a, b) => {
        const len = Math.min(checkLen, Math.max(a.list.length, b.list.length));
        for (let i = 0; i < len; i++) {
          const ta = i < a.list.length ? a.list[i].tier : 4;
          const tb = i < b.list.length ? b.list[i].tier : 4;
          if (ta !== tb) return ta - tb;
        }
        return a.order - b.order;
      });
    }

    // 按 offset 连续推进槽位并跨软件穿插取题，缺类自动由其余合规池补足且不重复
    const target = Math.min(lim, total);
    const step = target < total ? target : 1;
    const picked = new Array(k).fill(0);
    const seen = new Set();
    const out = [];
    let remaining = total;
    for (let s = off * step; out.length < target && remaining > 0; s++) {
      const a = s % k;
      const q = queues[a].list;
      if (picked[a] >= q.length) continue;
      const id = q[Math.floor(s / k) % q.length].id;
      picked[a]++;
      remaining--;
      if (!seen.has(id)) {
        seen.add(id);
        out.push(id);
      }
    }
    return out;
  }

  root.PaperRoundPick = Object.freeze({ select });
})(window);
