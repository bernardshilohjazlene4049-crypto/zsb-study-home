/* 今日任务选择。window.DayPlan.pick(rows, budget)：纯函数，不改输入，不读写存储。 */
(function (root) {
'use strict';
const KINDS = new Set(['resume', 'grade', 'seven', 'fix', 'due', 'lesson', 'skill', 'new', 'diagnose']);
const MAX = 5;
const valid = r => !!r && typeof r === 'object' && typeof r.key === 'string' && r.key !== '' &&
  typeof r.group === 'string' && typeof r.area === 'string' && KINDS.has(r.kind) &&
  Number.isSafeInteger(r.cost) && r.cost > 0 && Number.isSafeInteger(r.priority) &&
  Number.isSafeInteger(r.days) && r.days >= 0;

function pick(rows, budget) {
  const keys = new Set(), list = [];
  (Array.isArray(rows) ? rows : []).forEach(r => {
    if (!valid(r) || keys.has(r.key)) return;
    keys.add(r.key);
    list.push(r);
  });

  /* 有未交的任务时只给它：先交掉，才能开始别的。 */
  const resume = list.find(r => r.kind === 'resume');
  if (resume) return { items: [resume], used: resume.cost, deferred: null };

  const total = typeof budget === 'number' && Number.isFinite(budget) && budget > 0 ? budget : 0;
  const items = [], groups = new Set();
  let used = 0;
  const take = r => { items.push(r); used += r.cost; if (r.group) groups.add(r.group); };
  const grade = list.find(r => r.kind === 'grade');
  if (grade) take(grade);

  /* 同档先看逾期天数，再按输入顺序。 */
  const queue = list.filter(r => r.kind !== 'grade').map((r, i) => ({ r, i }))
    .sort((a, b) => a.r.priority - b.r.priority || b.r.days - a.r.days || a.i - b.i).map(x => x.r);
  const open = r => !items.includes(r) && !groups.has(r.group);
  while (items.length < MAX) {
    const fit = queue.filter(r => open(r) && used + r.cost <= total);
    if (!fit.length) break;
    const last = items.length ? items[items.length - 1].area : null;
    /* 只在同一档内轮换：上一项是同一方向时，换成另一方向中逾期最久的。 */
    take(fit.find(r => r.priority === fit[0].priority && r.area !== last) || fit[0]);
  }
  return { items, used, deferred: queue.find(open) || null };
}
root.DayPlan = Object.freeze({ pick });
})(window);
