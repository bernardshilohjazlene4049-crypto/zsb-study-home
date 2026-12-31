(function () {
'use strict';

/* ---------- 课程数据与索引 ---------- */
const COURSE = window.COURSE || {};
const subjects = COURSE.subjects || [];
const units = COURSE.units || [];
const subjectOf = new Map(subjects.map(s => [s.id, s]));
const byId = new Map(units.map(u => [Number(u.id), u]));
const bySubject = new Map(subjects.map(s => [s.id, units.filter(u => u.subject === s.id)]));
const flat = subjects.flatMap(s => bySubject.get(s.id));
const topicOf = new Map();
units.forEach(u => (u.topics || []).forEach(t => topicOf.set(t.id, { topic: t, unit: u })));

const STEPS = [
  { key: 'scene', label: ['看见', '情境'], has: u => u.scene || u.live },
  { key: 'link', label: ['搭起', '联系'], has: u => u.link },
  { key: 'first', label: ['写第', '一步'], has: u => u.first },
  { key: 'fade', label: ['撤掉', '提示'], has: u => u.fade },
  { key: 'independent', label: ['回原', '材料'], has: u => u.independent },
  { key: 'mix', label: ['换个', '材料'], has: u => u.mix }
];
const stepsOf = u => STEPS.filter(s => s.has(u));
const stepName = key => { const s = STEPS.find(x => x.key === key); return s ? s.label.join('') : ''; };

const MODES = [
  { key: 'learn', name: '从头学', note: s => s.intro || '按顺序一课一课往下学。' },
  { key: 'weak', name: '补弱项', note: () => '所有科目里还有错因没补完的课。' },
  { key: 'sprint', name: '考前冲刺', note: () => '只列还没独立完成的课，从原材料开始。' }
];

/* ---------- 本机存储：进度、草稿、回补清单各用一个命名空间 ---------- */
function namespace(prefix) {
  const memory = new Map();
  return {
    get(key, fallback) {
      if (memory.has(key)) return memory.get(key);
      try { const raw = localStorage.getItem(prefix + key); return raw === null ? fallback : JSON.parse(raw); }
      catch (e) { return fallback; }
    },
    set(key, value) {
      try {
        const text = JSON.stringify(value);
        if (localStorage.getItem(prefix + key) !== text) {
          localStorage.setItem(prefix + key, text);
          dispatchEvent(new Event('qike:change'));
        }
        memory.delete(key);
        return true;
      }
      catch (e) { memory.set(key, value); storageFailed(); return false; }
    },
    hasUnsaved() { return memory.size > 0; },
    remove(key) { memory.delete(key); try { localStorage.removeItem(prefix + key); dispatchEvent(new Event('qike:change')); } catch (e) { /* 仅内存可用 */ } },
    keys() {
      const found = new Set(memory.keys());
      try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(prefix)) found.add(k.slice(prefix.length)); } }
      catch (e) { /* 仅内存可用 */ }
      return [...found];
    }
  };
}
const progress = namespace('qike128.revision4.progress/');
const drafts = namespace('qike128.revision4.drafts/');
const repairs = namespace('qike128.revision4.repairs/');
window.hasUnsavedLessons = () => [progress,drafts,repairs].some(space => space.hasUnsaved());
let syncInvalidated = false;
addEventListener('qike:applied', () => { syncInvalidated = true; if (current) { renderNav(); renderNotes(); } });
function storageFailed() { $('notice').textContent = '浏览器没有允许本机保存，关闭页面后输入会丢失。'; }

const record = id => progress.get('unit/' + id, {});
const patch = (id, change) => progress.set('unit/' + id, Object.assign(record(id), change));
const draft = (id, key) => drafts.get(id + '/' + key, '');
function statusOf(u) {
  const r = record(u.id);
  if (r.mix) return 'mix';
  if (r.done) return 'done';
  if (r.transfer?.at) return 'started';
  return ['first', 'fade', 'independent', 'mix', 'original'].some(k => String(draft(u.id, k)).trim()) ? 'started' : 'none';
}
const STATUS = { none: '未动笔', started: '已动笔', done: '独立完成', mix: '换材料也完成' };

function fixKey(u, index) {
  const error = u.fixes[index].error;
  const same = u.fixes.slice(0, index).filter(f => f.error === error).length;
  return u.id + '|' + error + (same ? '#' + same : '');
}
function repairList() {
  return repairs.keys().map(key => Object.assign({ key }, repairs.get(key, {})))
    .filter(r => byId.has(Number(r.unit))).sort((a, b) => (a.at || 0) - (b.at || 0));
}
const openRepairs = () => repairList().filter(r => r.state !== 'ok');

/* ---------- DOM 小工具 ---------- */
const $ = id => document.getElementById(id);
function build(el, attrs, kids) {
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(Infinity).filter(x => x !== null && x !== undefined && x !== false && x !== ''));
  return el;
}
const h = (tag, attrs, ...kids) => build(document.createElement(tag), attrs, kids);
const svg = (tag, attrs, ...kids) => build(document.createElementNS('http://www.w3.org/2000/svg', tag), attrs, kids);
const button = (text, onclick, cls = 'btn', extra) => h('button', Object.assign({ type: 'button', class: cls, onclick }, extra), text);
function swap(box, ...kids) {
  const active = document.activeElement;
  const key = box.contains(active) ? active.getAttribute('data-k') : null;
  box.replaceChildren(...kids.flat(Infinity).filter(Boolean));
  if (key) { const again = [...box.querySelectorAll('[data-k]')].find(e => e.getAttribute('data-k') === key); if (again) again.focus({ preventScroll: true }); }
}
const lessonHash = (id, step) => '#/lesson/' + id + (step ? '/' + step : '');
const topicHash = id => '#/topic/' + encodeURIComponent(id);
const narrow = () => matchMedia('(max-width:820px)').matches;

/* ---------- 状态 ---------- */
let current = null;
let step = '';
let subject = subjects[0] ? subjects[0].id : '';
let mode = progress.get('mode', 'learn');
if (!MODES.some(m => m.key === mode)) mode = 'learn';
let hitTopic = '';

const trips = () => progress.get('trips', []).filter(t => byId.has(t.from) && byId.has(t.to));
const topTrip = () => { const all = trips(); return all[all.length - 1] || null; };
function popTrip() { const all = trips(); const t = all.pop(); progress.set('trips', all); return t; }
function touch() { if (current) { progress.set('last', { id: Number(current.id), step, at: Date.now() }); renderResume(); } }

function defaultStep(u) {
  const list = stepsOf(u);
  if (!list.length) return '';
  const r = record(u.id);
  const has = k => list.some(s => s.key === k);
  if (mode === 'sprint') { if (r.done && has('mix')) return 'mix'; if (has('independent')) return 'independent'; }
  return has(r.step) ? r.step : list[0].key;
}

/* ---------- 定位与切课 ---------- */
function writeHash(hash, replace) {
  if (location.hash === hash) return;
  try { history[replace ? 'replaceState' : 'pushState'](null, '', hash); } catch (e) { /* 个别浏览器限制本地文件改地址 */ }
}

function show(id, o = {}) {
  const u = byId.get(Number(id));
  if (!u) return false;
  const changed = !current || current.id !== u.id;
  if (changed) {
    const t = topTrip();
    if (t && t.from === Number(u.id) && t.to !== t.from) { popTrip(); arrivedBack(t); }
    current = u;
    subject = u.subject;
    progress.set('subject/' + subject, Number(u.id));
  }
  hitTopic = o.topic || '';
  const wanted = stepsOf(u).some(s => s.key === o.step) ? o.step : null;
  step = wanted || (changed ? defaultStep(u) : step);
  if (changed || o.rerender || syncInvalidated) { syncInvalidated = false; renderLesson(); } else { applyStep(); renderTrip(); }
  renderNotes();
  if (!o.keepHash) writeHash(lessonHash(u.id, step), o.replace);
  renderNav();
  if (changed) revealInNav();
  if (changed && $('notes')) $('notes').scrollTop=0;
  closeDrawers(false);
  document.title = u.title + ' · 七科自习室';
  if (!o.quiet || o.keepHash && /^#\/(?:lesson|topic)\//.test(location.hash)) touch();

  if (o.anchor === 'fixes') scrollToEl($('fixes'));
  else if (hitTopic) { const el = $('topic-' + hitTopic); if (el && (narrow() || matchMedia('(max-width:1180px)').matches)) scrollToEl(el); else { scrollTo(0, 0); if (el) el.scrollIntoView({ block: 'nearest' }); } }
  else if (typeof o.scroll === 'number') scrollTo(0, o.scroll);
  else if (changed || o.top) scrollTo(0, 0);
  if (!o.quiet) { const target = o.anchor === 'fixes' ? $('fixes') : $('lesson-title'); if (target) target.focus({ preventScroll: true }); }
  if (changed || o.rerender) dispatchEvent(new CustomEvent('lessonchange', { detail: { id: Number(u.id) } }));
  return true;
}
function revealInNav() {
  const nav = $('chapters'), a = nav.querySelector('[aria-current=page]');
  if (!a) return;
  const box = nav.getBoundingClientRect(), r = a.getBoundingClientRect();
  if (r.top < box.top || r.bottom > box.bottom) nav.scrollTop += r.top - box.top - box.height / 3;
}
function scrollToEl(el) { if (el) el.scrollIntoView({ block: 'start' }); }

function route(first) {
  let parts = [];
  try { parts = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent); } catch (e) { parts = ['?']; }
  const opt = { keepHash: true, quiet: first };
  if (parts[0] === 'lesson' && byId.has(Number(parts[1]))) {
    const anchor = parts[2] === 'fixes' ? 'fixes' : null;
    return show(parts[1], Object.assign(opt, { step: parts[2], anchor, top: !anchor }));
  }
  const topicId = parts.slice(1).join('/');
  if (parts[0] === 'topic' && topicOf.has(topicId)) {
    const shown=show(topicOf.get(topicId).unit.id, Object.assign(opt, { topic: topicId }));
    if(shown&&window.studyShelf) window.studyShelf.open(topicId);
    return shown;
  }
  // 操作卡与讲义卡都能回到所属课程。只有下载笔记时才需要 slug。
  if (parts[0] === 'topic' && Object.prototype.hasOwnProperty.call(window.LIBRARY?.items||{},topicId)) {
    const item=window.LIBRARY.items[topicId];
    if (item && byId.has(item.unit)) {
      const shown=show(item.unit, opt);
      if(shown&&window.studyShelf) window.studyShelf.open(topicId);
      return shown;
    }
  }
  // Chapter self-checks have their own route. A direct link must not touch last lesson.
  if (parts[0] === 'review') return true;
  const missing = !['','home','courses','library','mistakes','exam','labs'].includes(parts[0]);
  if (missing) $('notice').textContent = '没有找到这个位置，已打开可学的一课。';
  if (!first && current) return false;
  const last = progress.get('last', null);
  const start = last && byId.has(last.id) ? last : { id: flat[0].id };
  return show(start.id, { step: mode === 'sprint' ? null : start.step, replace: true, keepHash: ['exam','labs'].includes(parts[0]), quiet: first });
}

/* 从一课跳去先修或补课，记住原处 */
function travel(kind, to, extra) {
  const target = byId.get(Number(to));
  if (!target || !current) return;
  const all = trips();
  all.push(Object.assign({ kind, from: Number(current.id), to: Number(target.id), step, scroll: Math.round(scrollY) }, extra));
  progress.set('trips', all.slice(-12));
  const list = stepsOf(target);
  show(target.id, { step: list[0] && list[0].key, top: true, topic: extra && extra.topic, rerender: Number(to) === Number(current.id) });
}
function arrivedBack(t) {
  if (t.kind !== 'fix') return;
  const r = repairs.get(t.fix, null);
  if (r && r.state === 'todo') repairs.set(t.fix, Object.assign(r, { state: 'retry' }));
  patch(t.from, { fix: t.fix });
}
function goBack() {
  const t = popTrip();
  if (!t) return;
  arrivedBack(t);
  show(t.from, { step: t.step, scroll: t.scroll, rerender: current && Number(current.id) === t.from, quiet: true });
  touch();
  if (t.kind === 'fix') {
    scrollToEl($('fixes'));
    const box = document.querySelector('[data-draft^="retry/"]');
    if (box) { box.focus({ preventScroll: true }); box.scrollIntoView({ block: 'center' }); }
  } else $('lesson-title').focus({ preventScroll: true });
}

/* ---------- 左侧：科目、章节、搜索 ---------- */
function markIcon(state) {
  const inner = { started: svg('path', { d: 'M8 3a5 5 0 0 1 0 10z' }), done: svg('path', { d: 'M4.6 8.2l2.4 2.5 4.6-5' }), mix: svg('path', { d: 'M3.4 8.2l2.2 2.4 3.6-4.6M8.4 10.6l3.8-4.6' }) }[state];
  return svg('svg', { class: 'mark ' + state, viewBox: '0 0 16 16', role: 'img', 'aria-label': STATUS[state] }, svg('circle', { cx: 8, cy: 8, r: 7 }), inner);
}
function modeList() {
  const due = new Set(openRepairs().map(r => Number(r.unit)));
  if (mode === 'weak') return flat.filter(u => due.has(Number(u.id)));
  if (mode === 'sprint') return flat.filter(u => !(record(u.id).done || record(u.id).mix));
  return flat;
}
function unitLink(u, due, withSubject) {
  const n = due.filter(r => Number(r.unit) === Number(u.id)).length;
  const state = statusOf(u);
  return h('li', {}, h('a', { href: lessonHash(u.id), 'data-k': 'u' + u.id, 'aria-current': current && current.id === u.id ? 'page' : null, onclick: e => { if (plainClick(e)) { e.preventDefault(); show(u.id, { top: true }); } } },
    markIcon(state),
    h('span', {}, u.title, h('small', {}, withSubject ? subjectOf.get(u.subject).short + ' · ' + u.label : u.label, state === 'none' ? '' : ' · ' + STATUS[state], n ? h('span', { class: 'due' }, ' · 待补 ' + n) : ''))));
}
const plainClick = e => !(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button);

function renderNav() {
  const due = openRepairs();
  swap($('subjects'), subjects.map(s => {
    const list = bySubject.get(s.id);
    const done = list.filter(u => record(u.id).done || record(u.id).mix).length;
    const n = due.filter(r => byId.get(Number(r.unit)).subject === s.id).length;
    return h('button', { type: 'button', 'data-k': s.id, 'aria-current': s.id === subject ? 'true' : null, title: s.name, 'aria-label': s.name + '，独立完成 ' + done + ' 课，共 ' + list.length + ' 课' + (n ? '，待补 ' + n + ' 条' : ''), onclick: () => pickSubject(s.id) },
      h('span', { class: 'abbr' }, s.short), h('span', { class: 'long' }, s.name),
      h('small', {}, done + '/' + list.length, n ? h('span', { class: 'due' }, ' 补' + n) : ''));
  }));
  $('modes').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === mode)));
  renderChapters(due);
  renderResume();
}

function renderChapters(due = openRepairs()) {
  const query = $('search').value.trim().toLowerCase();
  if (query) return renderResults(query);
  const s = subjectOf.get(subject);
  if (!s) return;
  const m = MODES.find(x => x.key === mode);
  let list = mode === 'learn' ? bySubject.get(subject) : modeList();
  if (mode === 'sprint') list = list.filter(u => u.subject === subject);
  const kids = [h('div', { class: 'nav-head' },
    h('h2', {}, mode === 'weak' ? '待补的课' : s.name),
    mode === 'weak' ? null : h('p', {}, [s.category, s.route].filter(Boolean).join(' · ')),
    h('p', {}, m.note(s)))];
  if (list.length) kids.push(h('ol', { class: 'unit-list' }, list.map(u => unitLink(u, due, mode === 'weak'))));
  else kids.push(h('div', { class: 'nav-empty' },
    h('p', {}, !bySubject.get(subject).length ? '这一科还没有课程。' : mode === 'weak' ? '还没有待补的错因。做错时在课末选出错因，这一课就会排到这里。' : '这一科都独立完成了。'),
    button('看全部章节', () => setMode('learn'), 'text-btn')));
  swap($('chapter-list'), kids);
}

function renderResults(query) {
  const words = query.split(/\s+/);
  const hit = text => { const t = String(text).toLowerCase(); return words.every(w => t.includes(w)); };
  const found = [];
  flat.forEach(u => {
    const s = subjectOf.get(u.subject);
    if (hit([s.name, s.short, u.title, u.label, u.sequence, u.lead,u.scene,u.worked,u.tip,...u.fixes.map(f=>f.error)].join(' '))) found.push({ href: lessonHash(u.id), text: u.title, sub: s.short + ' · ' + u.label, go: () => show(u.id, { top: true }) });
    (u.topics || []).forEach(t => { if (hit(t.name)) found.push({ href: topicHash(t.id), text: t.name, sub: s.short + ' · ' + u.title + ' · 知识点', go: () => openTopic(t.id) }); });
  });
  swap($('chapter-list'),
    h('div', { class: 'nav-head' }, h('p', { role: 'status' }, found.length ? '找到 ' + found.length + ' 处' : '没有找到。换一个更短的词试试。')),
    h('ol', { class: 'unit-list' }, found.map(f => h('li', {}, h('a', { href: f.href, onclick: e => { if (plainClick(e)) { e.preventDefault(); f.go(); } } }, h('span'), h('span', {}, f.text, h('small', {}, f.sub)))))));
}
function openTopic(id) {
  const t = topicOf.get(id);
  if (!t) return;
  show(t.unit.id, { topic: id, keepHash: true });
  writeHash(topicHash(id));
  if(window.studyShelf) window.studyShelf.open(id);
}
function renderResume() {
  const last = progress.get('last', null);
  const box = $('resume');
  const usable = last && byId.has(last.id) && !(current && Number(current.id) === last.id);
  box.hidden = !usable;
  if (usable) box.textContent = '继续上次：' + byId.get(last.id).title + (last.step ? ' · ' + stepName(last.step) : '');
}
function pickSubject(id) {
  $('search').value = '';
  const list = bySubject.get(id);
  const saved = progress.get('subject/' + id, null);
  const u = list.find(x => Number(x.id) === saved) || list[0];
  const small = narrow();
  subject = id;
  if (u) show(u.id, { top: true, quiet: true }); else renderNav();
  if (small) openDrawer('chapters');
}
function setMode(key) {
  $('search').value='';
  mode = key;
  progress.set('mode', key);
  if (!current) return renderNav();
  const due = modeList();
  if (key === 'sprint' && due.length && !due.includes(current)) { const local=due.find(x=>x.subject===subject)||due[0]; return void show(local.id,{step:'independent',top:true,quiet:true}); }
  if (key === 'weak' && due.length) { const x=due.includes(current)?current:due[0]; return void show(x.id,{anchor:'fixes',rerender:true,quiet:true}); }
  show(current.id, { step: defaultStep(current), rerender: true, top: true, quiet: true });
}

/* 手机抽屉 */
let drawer = null, opener = null;
function openDrawer(id) {
  closeDrawers(false);
  drawer = $(id);
  opener = $('open-' + id);
  drawer.classList.add('open');
  opener.setAttribute('aria-expanded', 'true');
  $('backdrop').hidden = false;
  document.body.classList.add('locked');
  [$('main'), $('notes'), $('top')].forEach(e => { e.inert = true; });
  drawer.focus({ preventScroll: true });
}
function closeDrawers(restore = true) {
  if (!drawer) return;
  drawer.classList.remove('open');
  opener.setAttribute('aria-expanded', 'false');
  $('backdrop').hidden = true;
  document.body.classList.remove('locked');
  [$('main'), $('notes'), $('top')].forEach(e => { e.inert = false; });
  drawer = null;
  if (restore) opener.focus();
}

/* ---------- 正文 ---------- */
function field(key, label, rows) {
  const id = Number(current.id);
  const fid = 'draft-' + key.replace(/[^\w-]/g, '_');
  const saved = h('p', { class: 'saved', 'aria-live': 'off' }, draft(id, key) ? '已保存在本机' : '');
  const u = current;
  const area = h('textarea', { id: fid, rows: rows || 2, 'data-draft': key, value: draft(id, key), oninput: () => {
    const before = statusOf(u);
    const ok = area.value ? drafts.set(id + '/' + key, area.value) : (drafts.remove(id + '/' + key), true);
    saved.textContent = ok ? (area.value ? '已保存在本机' : '') : '没能保存，请先另存这段文字';
    touch();
    if (statusOf(u) !== before) renderNav();
  } });
  return [h('label', { class: 'field', for: fid }, label), area, saved];
}
function jump(kind, unit, text, topicId) {
  return h('a', { href: topicId ? topicHash(topicId) : lessonHash(unit.id), onclick: e => { if (plainClick(e)) { e.preventDefault(); travel(kind, unit.id, { topic: topicId }); } } }, text);
}
function joined(items) { return items.flatMap((x, i) => i ? ['、', x] : [x]); }

function renderLesson() {
  const u = current, s = subjectOf.get(u.subject);
  const list = stepsOf(u);
  const needed = [...new Set((u.topics || []).flatMap(t => t.hard || []))].map(id => topicOf.get(id)).filter(t => t && t.unit !== u);
  const order = modeList();
  const at = flat.indexOf(u);
  const prev = order.filter(x => flat.indexOf(x) < at).pop();
  const next = order.find(x => flat.indexOf(x) > at);
  const turn = (x, word, cls) => x ? h('a', { class: cls, href: lessonHash(x.id), onclick: e => { if (plainClick(e)) { e.preventDefault(); show(x.id, { top: true }); } } }, h('small', {}, word + (x.subject === u.subject ? '' : ' · ' + subjectOf.get(x.subject).name)), x.title) : null;

  const demo = demoFor(u);
  const old = $('local-materials');
  const materials = old && old.dataset.lessonId === String(u.id) ? old : h('div', { id: 'local-materials', 'data-lesson-id': u.id });
  swap($('lesson'),
    h('a', { class:'dogear',target:'_blank',rel:'noopener',href:'media/handbook.pdf#page='+u.page,'aria-label':'打开教材第 '+u.page+' 页' }, '教材', h('b', {}, u.page)),
    h('header', { class: 'lesson-head' },
      h('p', { class: 'where' }, s.name + ' · ' + u.label),
      h('h1', { id: 'lesson-title', tabindex: -1 }, u.title),
      u.lead && h('p', { class: 'lead' }, u.lead),
      h('p', { class: 'need' }, u.need ? '开始前 · ' + u.need : '', u.pre && byId.has(u.pre) && !needed.some(x=>x.unit.id===u.pre) ? [' ',jump('soft',byId.get(u.pre),'回看'+byId.get(u.pre).title)] : '', needed.length ? [' 必要先修：', joined(needed.map(t => jump('hard', t.unit, t.topic.name, t.topic.id))), '。'] : '')),
    window.QikeShelf?.entry(u.id),
    h('div', { id: 'trip' }),
    h('div', { id: 'practice' },
      h('div', { class: 'steps', role: 'tablist', 'aria-label': '本课步骤', onkeydown: tabKeys },
        list.map(x => h('button', { type: 'button', role: 'tab', id: 'tab-' + x.key, 'data-step': x.key, 'aria-controls': 'panel-' + x.key, onclick: () => setStep(x.key) }, x.label.map(w => h('span', {}, w))))),
      list.map(x => h('section', { class: 'panel', role: 'tabpanel', id: 'panel-' + x.key, 'aria-labelledby': 'tab-' + x.key, tabindex: -1 }, PANELS[x.key](u))),
      demo && h('div', { class: 'stage', id: 'stage' }, demo),
      h('div', { class: 'actions', id: 'step-actions' })),
    h('section', { class: 'source', 'aria-labelledby': 'source-title' },
      h('h2', { id: 'source-title',tabindex:-1 }, '本课资料与练习'),
      materials),
    h('section', { class: 'fixes', id: 'fixes', tabindex: -1, 'aria-labelledby': 'fixes-title' }, fixesBody(u)),
    h('nav', { class: 'turn', 'aria-label': '上一课和下一课' }, turn(prev, '上一课', 'prev'), turn(next, '下一课', 'next')));
  applyStep();
  renderTrip();
  placeFixes();
}

const PANELS = {
  scene: u => [h('h2', {}, u.scene || '看见情境'), u.live && h('p', { class: 'big' }, u.live)],
  link: u => [h('h2', {}, '把情境写成学科语言'), u.live && h('p', { class: 'quiet' }, '情境：' + u.live), h('p', { class: 'big' }, u.link), u.worked && h('div',{class:'worked'},h('h3',{},'跟着做一次'),h('p',{},u.worked)), u.keyExample && keyExample(u)],
  first: u => {
    const answer = h('div');
    const warn = h('p', { class: 'warn', role: 'alert' });
    const reveal = () => {
      const mine = String(draft(u.id, 'first')).trim();
      if (!mine) { warn.textContent = '先写一句再对照，猜的也可以。'; $('draft-first').focus(); return; }
      warn.textContent = '';
      patch(u.id, { revealed: true });
      touch();
      paint();
      answer.querySelector('h3').focus();
    };
    const paint = () => {
      if (!record(u.id).revealed || !String(draft(u.id, 'first')).trim()) return answer.replaceChildren(h('div', { class: 'actions' }, button('写好了，对照起步动作', reveal)));
      const mine = h('p', {}, draft(u.id, 'first') || '（还没有写）');
      answer.replaceChildren(
        h('div', { class: 'compare' }, h('div', {}, h('h3', { tabindex: -1 }, '我写的'), mine), h('div', {}, h('h3', {}, '起步动作'), h('p', {}, u.first))),
        h('p', { class: 'quiet' }, '对照的是动作，不必一字不差。'),
        h('div', { class: 'actions' },
          stepsOf(u).some(s => s.key === 'fade') && button('动作一致，撤掉提示', () => setStep('fade', true)),
          (u.fixes || []).length > 0 && button('不一样，找错因', () => toFixes('first'), 'btn plain'),
          button('收起对照', () => { patch(u.id, { revealed: false }); paint(); }, 'text-btn')));
      const area = $('draft-first');
      if (area) area.oninput = () => { mine.textContent = area.value; };
    };
    paint();
    return [h('h2', {}, '你会先做哪一步？'), h('p', {}, '写下一个动作就够了，先不求结果。'),
      field('first', '我的第一步'),
      h('div', { class: 'hints' },
        u.live && h('details', { open: mode === 'learn' }, h('summary', {}, '提示一 · 情境'), h('p', {}, u.live)),
        u.link && h('details', {}, h('summary', {}, '提示二 · 联系'), h('p', {}, u.link))),
      warn, answer];
  },
  fade: u => [h('h2', {}, '提示收起来，自己说一遍'), h('p', { class: 'big' }, u.fade),
    field('fade', '不看提示，我能说出'),
    h('div', { class: 'hints' },
      u.first && h('details', {}, h('summary', {}, '写完再核对 · 起步动作'), h('p', {}, u.first)),
      u.link && h('details', {}, h('summary', {}, '写完再核对 · 联系'), h('p', {}, u.link)))],
  independent: u => [h('h2', {}, '回到原材料，独立做完'), h('p', { class: 'big' }, u.independent),
    h('a',{class:'book-inline',target:'_blank',rel:'noopener',href:'media/handbook.pdf#page='+u.page},'打开教材第 '+u.page+' 页 ↗'),
    field('independent', '我的过程', 4), h('details',{class:'selfcheck'},h('summary',{},'做完了，看看自检要求'),h('p',{},u.check)), completion(u, 'done', '没看提示，做完并核对过了', '已记为独立完成')],
  mix: u => [h('h2', {}, '换个材料，再做一次'), transferPanel(u)]
};


function keyExample(u) {
  const [rule, example, trap] = u.keyExample;
  return h('aside', {class:'case-rule', 'aria-label':'考点辨析'},
    h('h3', {}, '考场上怎么判断'), h('p', {}, rule),
    h('p', {}, h('b', {}, '换个例子　'), example),
    h('p', {class:'case-watch'}, h('b', {}, '容易丢分　'), trap));
}

// Keep every original character, including whitespace, in text nodes.
// Code in a lesson is always inert. Even sample HTML is displayed literally.
function transferPrompt(question) {
  const box=h('div',{class:'transfer-question'});
  const lines=question.prompt.split('\n'), sections=new Map(question.codeLines||[]);
  const parts=[];
  for(let i=0;i<lines.length;i++){
    if(i)parts.push('\n');
    const end=sections.get(i);
    if(Number.isInteger(end)&&end>=i&&end<lines.length){
      parts.push(h('code',{class:'transfer-code'},lines.slice(i,end+1).join('\n')));
      i=end;
    }else if(lines[i].trim()){
      parts.push(h('span',{class:'transfer-line'},lines[i]));
    }
  }
  box.append(...parts);
  return box;
}

function transferPanel(u) {
  const T = window.QikeTransfer, question = u.transfer;
  const box = h('section', {class:'transfer', 'aria-label':'闭卷换题'}),
    legacy = h('div', {class:'transfer-original'});
  const previous = () => legacy.replaceChildren(completion(u, 'mix', '换了材料，也独立做完了', '已记为换材料也完成'));
  previous();
  const more = h('details', {class:'transfer-more',open:!!draft(u.id,'mix')},
    h('summary', {}, '用自备材料练习 · 原草稿和完成记录'), h('p', {}, u.mix),
    field('mix','换材料后的过程',4),legacy);
  if (!T || !question) return [more];
  const get = () => record(u.id).transfer;
  let state = T.valid(get()) ? get() : T.start();
  const changed = () => JSON.stringify(get() || T.start()) !== JSON.stringify(state);
  const feedback = h('p', {class:'transfer-save', role:'status'});
  let saved = true;
  function change(action, value) {
    if (changed()) {
      feedback.textContent = '这道题的记录刚刚更新了。请先复制未保存的文字，再重新打开本课。';
      return false;
    }
    const next = T.advance(state,action,value);
    const update = {transfer:next};
    if (action==='pass' && !record(u.id).mix) update.mix=next.at;
    const was=statusOf(u);
    saved=patch(u.id,update);state=next;
    if (action==='pass') previous();
    if (action!=='text' || was!==statusOf(u)) {touch();renderNav()}
    feedback.textContent=saved?'已保存到本机':'暂时只能在本页保留，请先复制答案。';
    return true;
  }
  function paint(focus) {
    const checking = state.stage==='check', writing=state.stage==='write', passed=state.stage==='pass';
    const prompt=transferPrompt(question);
    const head=h('div',{class:'transfer-head'},h('h3',{},'闭卷换题'),h('span',{},'自评 · 不计模拟分'));
    const body=h('div',{class:'transfer-body'});
    const visit=(action,value)=>{if(change(action,value))paint(action)};
    const row=(...content)=>h('div',{class:'actions'},...content);
    const move=(s,fn,sec)=>button(s,fn,sec?'btn plain':'btn');
    if (writing) {
      const area=h('textarea',{id:'transfer-text',rows:5,maxlength:6000,value:state.text,
        placeholder:'写清步骤或依据，也可以先在纸上作答。',
        oninput:e=>change('text',e.target.value)});
      const paper=h('input',{type:'checkbox',checked:state.paper,onchange:e=>change('paper',e.target.checked)});
      const hint=h('p',{class:'transfer-tip',hidden:!state.helped},state.helped?question.first:'');
      body.append(h('label',{class:'field',for:'transfer-text'},'我的作答'),area,
        h('label',{class:'transfer-paper'},paper,'我已在纸上写完，保留纸面作答'),hint,
        row(move('写完了，逐步核对',()=>{
          if(!state.paper&&!state.text.trim()){feedback.textContent='请先写下答案，或确认已在纸上完成。';area.focus();return}
          visit('reveal');
        }),!state.helped&&move('给我起步提示',()=>visit('hint'),true)),
        h('p',{class:'quiet'},state.helped?'这次用过提示，核对后会安排重练。':'看过提示的本次作答会标为待重练。核对后不能修改这次的过程。'));
    } else {
      body.append(h('h4',{},'我的作答'),h('p',{class:'transfer-mine'},state.text.trim()?state.text:'已在纸上完成'));
      const review=h('div',{class:'transfer-check'},
        h('h4',{tabindex:-1},'逐步对照'),
        h('ol',{},question.steps.map(t=>h('li',{},t))),
        h('p',{class:'transfer-answer'},h('b',{},'参考结果　'),question.answer),
        h('p',{class:'case-watch'},h('b',{},'检查易错点　'),question.trap));
      if(checking) {
        body.append(review,h('p',{class:'quiet'},state.helped?'用过提示可以先对照步骤，收起答案再独立重做。':'逐步检查过程和结果。遗漏关键条件或只写了结果，都建议再练。'),
          row(!state.helped&&move('独立完成，记入换题',()=>visit('pass')),move('还要再练',()=>visit('retry'),!state.helped)));
      } else {
        body.append(h('p',{class:'status',role:'status'},passed?'这道换题已自评通过。':'已列入重练，原有教材记录不变。'),
          h('details',{},h('summary',{},'回看核对步骤'),review),
          row(move(passed?'再做一遍':'收起答案，重新作答',()=>visit('restart')),
            !passed&&move('回到本课考点',()=>setStep('link',true),true)));
      }
      if(state.previous)body.append(h('details',{},h('summary',{},'比较上一次作答'),h('p',{class:'transfer-mine'},state.previous)));
    }
    const message=(!saved?'暂时只能在本页保留，请先复制答案。':state.at?'已保存在本机':'');
    feedback.textContent=message;
    box.replaceChildren(head,prompt,body,feedback);
    if(focus){
      const target=box.querySelector(focus==='restart'?'textarea':checking?'h4[tabindex]':'button');
      if(target)target.focus();
    }
  }
  paint();
  return [box,more];
}

function completion(u, key, ask, said) {
  const box = h('div');
  const paint = () => {
    const at = record(u.id)[key];
    box.replaceChildren(...(at
      ? [h('p', { class: 'status', role: 'status' }, said + '（' + new Date(at).toLocaleDateString('zh-CN') + '）。 ', button('撤销', () => save(null), 'text-btn'))]
      : [h('div', { class: 'actions' }, button(ask, () => save(Date.now())), (u.fixes || []).length > 0 && button('做错了，找错因', () => toFixes(key === 'done' ? 'independent' : 'mix'), 'btn plain')),
         h('p', { class: 'quiet' }, '只有你确认后才会记入进度，翻看不算。')]));
  };
  const save = value => {
    patch(u.id, { [key]: value });
    touch(); paint(); renderNav();
    const b = box.querySelector('button'); if (b) b.focus({ preventScroll: true });
  };
  paint();
  return box;
}

function setStep(key, focus) {
  step = key;
  if (mode === 'learn') patch(current.id, { step: key });
  applyStep();
  touch();
  writeHash(lessonHash(current.id, key), true);
  const bar = document.querySelector('.steps');
  if (bar.getBoundingClientRect().top < $('top').offsetHeight || bar.getBoundingClientRect().top > innerHeight * .7) scrollTo(0, scrollY + bar.getBoundingClientRect().top - $('top').offsetHeight - 14);
  if (focus) $('panel-' + key).focus({ preventScroll: true });
}
function applyStep() {
  const list = stepsOf(current);
  list.forEach(x => {
    const on = x.key === step;
    $('tab-' + x.key).setAttribute('aria-selected', String(on));
    $('tab-' + x.key).tabIndex = on ? 0 : -1;
    $('panel-' + x.key).hidden = !on;
  });
  if ($('stage')) $('stage').hidden = !(step === 'scene' || step === 'link');
  dispatchEvent(new CustomEvent('studystep', {detail:{id:current.id,step}}));
  const i = list.findIndex(x => x.key === step);
  const next = list[i + 1];
  const plain = { scene: '看懂了，搭起联系', link: '收起演示，写第一步', fade: '能说出来，回原材料', independent: '换个材料再做' }[step];
  $('step-actions').replaceChildren(...[
    next && plain && button(plain, () => { if(step==='scene')patch(current.id,{understoodAt:Date.now()});setStep(next.key, true) }, step === 'independent' ? 'text-btn' : 'btn'),
    i > 0 && button(step === 'independent' || step === 'mix' ? '卡住了，退一步看提示' : '回上一步', () => setStep(list[Math.max(0, step === 'mix' ? list.findIndex(x => x.key === 'fade') : i - 1)].key, true), 'text-btn')
  ].filter(Boolean));
}
function tabKeys(e) {
  const keys = stepsOf(current).map(s => s.key);
  const i = keys.indexOf(step);
  const to = { ArrowRight: (i + 1) % keys.length, ArrowLeft: (i - 1 + keys.length) % keys.length, Home: 0, End: keys.length - 1 }[e.key];
  if (to === undefined) return;
  e.preventDefault();
  setStep(keys[to]);
  $('tab-' + keys[to]).focus({ preventScroll: true });
}

function renderTrip() {
  const t = topTrip();
  const box = $('trip');
  if (!t || (Number(current.id) === t.from && t.to !== t.from)) return box.replaceChildren();
  const from = byId.get(t.from);
  const why = t.kind === 'fix' ? '正在补课：「' + from.title + '」里的错因是“' + t.error + '”。' : (t.kind === 'hard' ? '正在看先修' : '正在选读') + '，从「' + from.title + '」过来。';
  box.replaceChildren(h('div', { class: 'trip' },
    h('p', {}, why), t.kind === 'fix' && t.review ? h('p', { class: 'pen' }, '重点看：' + t.review) : '',
    h('div', { class: 'actions' }, button(t.kind === 'fix' ? '补好了，返回原处重试' : '返回原处', goBack),
      button('不返回，留在这里', () => { popTrip(); renderTrip(); placeFixes(); $('lesson-title').focus({ preventScroll: true }); }, 'text-btn'))));
}

/* ---------- 错因 → 补课 → 返回重试 ---------- */
function placeFixes() {
  const early = mode === 'weak' && !topTrip();
  const box = $('fixes'), practice = $('practice');
  if (early) practice.before(box); else document.querySelector('.turn').before(box);
}
function toFixes(source) {
  const area = document.querySelector('[data-draft="original"]');
  const mine = draft(current.id, source);
  if (area && !area.value.trim() && mine) { area.value = mine; area.dispatchEvent(new Event('input')); }
  scrollToEl($('fixes'));
  const pick = document.querySelector('.errors input');
  if (pick) pick.focus({ preventScroll: true });
}
const REPAIR = { todo: '待补', retry: '待重试', ok: '已改正' };

function fixesBody(u) {
  const list = u.fixes || [];
  if (!list.length) return [h('h2', { id: 'fixes-title' }, '做错了，找原因'), h('p', {}, '这一课还没有整理错因。')];
  const path = h('div');
  const tags = [];
  const refresh = () => {
    const chosen = record(u.id).fix;
    const i = list.findIndex((f, n) => fixKey(u, n) === chosen);
    list.forEach((f, n) => { const r = repairs.get(fixKey(u, n), null); tags[n].textContent = r ? REPAIR[r.state] : ''; });
    if (i < 0) return path.replaceChildren();
    const f = list[i], key = fixKey(u, i), r = repairs.get(key, null), target = byId.get(Number(f.target));
    const save = state => { repairs.set(key, { unit: Number(u.id), error: f.error, target: f.target, state, at: r && r.at || Date.now() }); };
    const go = () => { save('todo'); touch(); travel('fix', target.id, { fix: key, error: f.error, review: f.review }); };
    const update = (state, word) => { save(state); touch(); refresh(); renderNav(); renderNotes(); const s = path.querySelector('[role=status]'); if (s) { s.textContent = word; s.focus({ preventScroll: true }); } };
    swap(path, h('ol', { class: 'fix-path' },
      h('li', {}, h('h3', {}, '查看原因'), h('p', { class: 'big' }, f.inspect)),
      h('li', {}, h('h3', {}, '补对应单元'), h('p', {}, f.review), f.support && button('打开配套练习',()=>window.studyShelf?.open(f.support),'text-btn support-open'),
        target ? h('div', { class: 'actions' },
          button(target === u ? '回看本课开头' : '去补「' + target.title + '」', go, 'btn', { 'data-k': 'go' }),
          !r || r.state === 'ok' ? button('先记进回补清单', () => update('todo', '已记进回补清单。'), 'text-btn', { 'data-k': 'note' }) : '')
          : h('p', { class: 'quiet' }, '对应单元不在当前课程里，请先按上面的提示核对原课。')),
      h('li', {}, h('h3', {}, '返回原处重试'), h('p', {}, f.retry), field('retry/' + key, '这次重写'),
        h('div', { class: 'actions' }, r && r.state === 'ok' ? '' : button('这次对了', () => update('ok', '已改正，并从回补清单移出。')), r && r.state === 'ok' ? button('又错了，重新加入清单', () => update('todo', '已重新加入回补清单。'), 'btn plain') : ''),
        h('p', { class: 'quiet', role: 'status', tabindex: -1 }, r && r.state === 'ok' ? '这条错因已改正。' : ''))));
  };
  refreshFixes = refresh;
  const options = list.map((f, i) => {
    tags[i] = h('small');
    const key = fixKey(u, i);
    const input = h('input', { type: 'radio', name: 'error', value: String(i), onchange: () => { patch(u.id, { fix: key }); touch(); refresh(); } });
    input.checked = record(u.id).fix === key;
    return h('label', {}, input, h('span', {}, f.error), tags[i]);
  });
  refresh();
  return [h('h2', { id: 'fixes-title' }, '做错了，找原因'), h('p', { class: 'quiet' }, '先留下原来的写法，补完课回来还在这里。'),
    field('original', '我原来写的'), h('fieldset', { class: 'errors' }, h('legend', {}, '哪一条最像我的错？'), options), path];
}
let refreshFixes = () => {};

/* ---------- 右侧批注 ---------- */
function renderNotes() {
  const u = current;
  const links = (ids, kind) => joined((ids || []).map(id => {
    const t = topicOf.get(id);
    return t ? (t.unit === u ? button(t.topic.name+'（本课）',()=>window.studyShelf?.open(id),'text-btn') : jump(kind, t.unit, t.topic.name, id)) : h('span', {}, id + '（未收录）');
  }));
  const seq = String(u.sequence || '').split(/\s*→\s*/).filter(Boolean);
  const all = repairList(), open = all.filter(r => r.state !== 'ok'), fixed = all.length - open.length;
  swap($('notes'),
    seq.length ? h('section', {}, h('h2', {}, '本课顺序'), h('ol', { class: 'route' }, seq.map(x => h('li', {}, x)))) : null,
    h('section',{class:'lesson-shortcuts'},h('h2',{},'课内索引'),
      button('看教材与图示',()=>window.studyShelf?.book(u.id),'side-link'),
      button('找配套练习',()=>{scrollToEl($('source-title'));$('source-title').focus({preventScroll:true});},'side-link'),
      button('按错因回补',()=>toFixes(step),'side-link'),
      button('我的学习记录',()=>window.studyShelf?.journal(),'side-link')),
    (u.topics || []).length ? h('section', {}, h('h2', {}, '知识点'), u.topics.map(t => h('div', { class: 'topic' + (t.id === hitTopic ? ' hit' : ''), id: 'topic-' + t.id },
      h('h3', {}, h('a', { href: topicHash(t.id), 'data-k': 't' + t.id, onclick: e => { if (plainClick(e)) { e.preventDefault(); openTopic(t.id); } } }, t.name), button('看讲解',()=>window.studyShelf?.open(t.id),'text-btn topic-more',{'aria-label':'看讲解 · '+t.name})),
      (t.hard || []).length ? h('p', {}, '必要先修：', links(t.hard, 'hard')) : null,
      (t.soft || []).length ? h('p', {}, '按需选读：', links(t.soft, 'soft')) : null))) : null,
    h('section', {}, h('h2', {}, '回补清单'),
      open.length ? h('ul', { class: 'repair' }, open.map(r => h('li', {},
        h('div', {}, h('a', { href: lessonHash(r.unit, 'fixes'), 'data-k': 'r' + r.key, onclick: e => { if (plainClick(e)) { e.preventDefault(); openRepair(r); } } }, r.error),
          h('small', {}, byId.get(Number(r.unit)).title + ' · ' + REPAIR[r.state])),
        button('×', () => { repairs.remove(r.key); refreshFixes(); renderNotes(); renderNav(); }, 'x', { 'aria-label': '从清单移除：' + r.error }))))
        : h('p', {}, '选出错因并去补课后，会记在这里。'),
      fixed ? h('p', {}, '已改正 ' + fixed + ' 条。') : null));
}
function openRepair(r) {
  document.body.classList.add('sn-fixes-open');
  const toggle=$('fixes-title')?.querySelector('button');if(toggle)toggle.setAttribute('aria-expanded','true');
  patch(r.unit, { fix: r.key });
  show(r.unit, { anchor: 'fixes', rerender: Number(r.unit) !== Number(current?.id) });
  if (Number(r.unit) === Number(current.id)) {
    const i = (current.fixes || []).findIndex((f, n) => fixKey(current, n) === r.key);
    const input = document.querySelectorAll('.errors input')[i];
    requestAnimationFrame(()=>{if(input?.isConnected){input.scrollIntoView({block:'center'});input.focus({preventScroll:true});}});
    if (input) input.checked = true;
    refreshFixes();
  }
}

/* ---------- 可操作的演示：按课文内容匹配，与单元 ID 无关 ---------- */
const DEMOS = [
  { when: u => /W\s*[−–-]\s*2\s*x/i.test(u.link || ''), make: frameDemo },
  { when: u => /主干|句子成分/.test(u.title), make: sentenceDemo },
  { when: u => /进制/.test(u.title), make: bitsDemo },
  { when: u => /循环/.test(u.title) && !/冗余/.test(u.title), make: loopDemo },
  { when: u => /条件查询|SELECT/i.test(u.title), make: queryDemo },
  { when: u => /封装/.test(u.title), make: packetDemo },
  { when: u => /盒模型|盒子/.test(u.title), make: boxDemo }
];
function demoFor(u) {
  const pick = { frame:frameDemo, sentence:sentenceDemo, bits:bitsDemo, loop:loopDemo, query:queryDemo, packet:packetDemo, box:boxDemo }[u.demo];
  if (pick) return pick();
  if (u.demo === undefined) { const d=DEMOS.find(x=>x.when(u)); if(d)return d.make(); }
  if (window.studyModel) { const m=window.studyModel(u); if(m) return m; }
  return h('figure',{class:'lesson-art'}, h('img',{src:'media/lessons/'+u.id+'.png',width:504,height:375,alt:u.scene+'，教材第 '+u.page+' 页图示'}), h('figcaption',{},h('b',{},u.tip), h('p',{},u.link)));
}
const txt = (x, y, text, attrs) => svg('text', Object.assign({ x, y, 'font-size': 14, fill: '#1f2b2b' }, attrs), text);
const seg = (x1, y1, x2, y2, stroke, width, extra) => svg('line', Object.assign({ x1, y1, x2, y2, stroke, 'stroke-width': width }, extra));

// 课内图示在挂到当前步骤后读取宽度。隐藏步骤宽度为零，等重新显示再画。
function watchWidth(pic, redraw) {
  if (typeof ResizeObserver === 'function') {
    const observer = new ResizeObserver(() => {
      if (pic.isConnected) redraw();
      else observer.disconnect();
    });
    observer.observe(pic);
    return;
  }
  // 旧浏览器仍可在翻页或改变窗口尺寸时重画。退出当前课就解绑。
  let frame = 0;
  const queue = () => {
    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0;
      if (pic.isConnected) redraw();
      else {
        removeEventListener('resize', queue);
        removeEventListener('hashchange', queue);
        visibility?.disconnect();
      }
    });
  };
  const visibility = typeof MutationObserver === 'function' ? new MutationObserver(queue) : null;
  visibility?.observe($('lesson'), { childList: true, attributes: true, attributeFilter: ['hidden'], subtree: true });
  addEventListener('resize', queue);
  addEventListener('hashchange', queue);
  queue();
}

/* 相框：边宽 x、照片上的可见区间、x 自身的取值范围同步变化 */
function frameDemo() {
  const W = 20, MAX = W / 2;
  const C = { teal: '#0f6660', red: '#b23a25', ink: '#1f2b2b', soft: '#55605c', line: '#8d8368', paper: '#fbf8ef' };
  let x = 3, width = 0, geo = null, allowZero = false;
  const layer = svg('g');
  const grip = attrs => svg('g', Object.assign({ class: 'grip' }, attrs),
    svg('circle', { r: 24, fill: 'transparent' }), svg('circle', { class: 'halo', r: 15, fill: C.paper, stroke: C.red, 'stroke-width': 2.5 }),
    svg('path', { d: 'M-4 -5l-5 5 5 5M4 -5l5 5-5 5', fill: 'none', stroke: C.red, 'stroke-width': 2.2 }));
  const left = grip({ role: 'slider', tabindex: 0, 'aria-label': '相框边宽 x，单位厘米', 'aria-valuemin': 0, 'aria-valuemax': MAX });
  const right = grip({ 'aria-hidden': 'true' });
  const pic = svg('svg', { class: 'fig', role: 'group', 'aria-label': '相框与数轴演示' }, layer, left, right);
  const readout = h('p', { class: 'readout' });

  function draw() {
    if (!width) return;
    const m = 24, pw = width - 2 * m, S = pw / W, H = width < 480 ? 126 : 148, top = 30, bottom = top + H;
    const X = v => m + v * S;
    const at = (fx, fy) => (m + fx * pw) + ',' + (top + fy * H);
    const poly = (points, fill) => svg('polygon', { points: points.map(p => at(p[0], p[1])).join(' '), fill });
    const ruler = bottom + 48, y1 = ruler + 74, y2 = y1 + 34, y3 = y2 + 40;
    const A = v => m + (v + 2) / (MAX + 4) * pw;
    geo = { X, S, m };
    const visible = W - 2 * x;
    const kids = [
      seg(X(0), 14, X(W), 14, C.line, 1.2), seg(X(0), 8, X(0), 20, C.line, 1.2), seg(X(W), 8, X(W), 20, C.line, 1.2),
      svg('rect', { x: width / 2 - 62, y: 3, width: 124, height: 22, fill: '#f3eddf' }), txt(width / 2, 19, '照片宽 W = 20', { 'text-anchor': 'middle' }),
      svg('rect', { x: X(0), y: top, width: pw, height: H, fill: '#d3e4da' }),
      svg('circle', { cx: m + .64 * pw, cy: top + .3 * H, r: H * .12, fill: '#d9805a' }),
      poly([[0, .62], [.16, .34], [.3, .56], [.46, .22], [.63, .58], [.8, .38], [1, .6], [1, 1], [0, 1]], '#8db4a5'),
      poly([[0, .8], [.22, .56], [.42, .76], [.62, .6], [.84, .8], [1, .68], [1, 1], [0, 1]], '#3b7b72'),
      poly([[0, .92], [.34, .8], [.7, .9], [1, .84], [1, 1], [0, 1]], '#0c4a46'),
      poly([[.4, .83], [.4, .7], [.445, .61], [.49, .7], [.49, .84]], '#fbf8ef'),
      poly([[.387,.708],[.445,.575],[.507,.71],[.485,.71],[.445,.636],[.41,.71]], '#944730'),
      poly([[.432,.835],[.432,.74],[.447,.74],[.447,.835]], '#735442'),
      poly([[.459,.776],[.459,.733],[.474,.733],[.474,.776]], '#d79753'),
      [[.527,.85,.24],[.562,.863,.35],[.598,.866,.23],[.341,.80,.245],[.308,.814,.18],[.743,.88,.202]].map(([px,py,th])=>
        [seg(X(px*W),top+H*(py-th*.45),X(px*W),top+H*py,'#163e3c',2),
         poly([[px-.016,py-.04],[px,py-th],[px+.016,py-.04]],'#174542')]),
      [[.57,.195],[.534,.23],[.707,.147]].map(([px,py])=>svg('path',{d:'M'+at(px,py)+'q4 -2 7 2q3 -4 7 -2',stroke:'#536b60',fill:'none','stroke-width':1.3})),
      poly([[.431,.84],[.448,.84],[.479,.889],[.45,.93],[.55,1],[.45,1],[.39,.927],[.448,.889]],'#e2be85'),
      [0, W - x].map(v => svg('rect', { x: X(v), y: top, width: Math.max(0, x * S), height: H, fill: '#c2a675', opacity: .95 })),
      svg('rect', { x: X(0), y: top, width: pw, height: H, fill: 'none', stroke: '#7a6238', 'stroke-width': 3 }),
      x * S > 44 ? [x / 2, W - x / 2].map(v => txt(X(v), top + 24, 'x = ' + x, { 'text-anchor': 'middle', 'font-weight': 700, 'font-size': x * S > 60 ? 15 : 12 })) : [],
      [x, W - x].map(v => [seg(X(v), top, X(v), bottom, C.red, 2.5), seg(X(v), bottom, X(v), ruler, C.red, 1.2, { 'stroke-dasharray': '4 4' })]),
      /* 照片上的尺子 */
      txt(width / 2, ruler - 14, visible > 0 ? '可见宽度 ' + visible : '可见宽度 0', { 'text-anchor': 'middle', 'font-weight': 700, fill: C.teal, 'font-size': 15, stroke: '#f3eddf', 'stroke-width': 5, 'paint-order': 'stroke' }),
      seg(X(0), ruler, X(W), ruler, C.line, 1.5),
      [0, 5, 10, 15, 20].map(v => [seg(X(v), ruler - 5, X(v), ruler + 5, C.line, 1.5), txt(X(v), ruler + 22, v, { 'text-anchor': 'middle', fill: C.soft, 'font-size': 13 })]),
      seg(X(x), ruler, X(W - x), ruler, C.teal, 7), [x, W - x].map(v => svg('circle', { cx: X(v), cy: ruler, r: 5.5, fill: C.teal })),
      /* x 的两个限制与共同部分 */
      seg(A(0), y1, A(MAX + 2), y1, C.line, 3), txt(A(MAX + 2), y1 - 9, allowZero ? '允许无边框　x ≥ 0' : '必须有边框　x > 0', { 'text-anchor': 'end' }),
      seg(A(-2), y2, A(MAX), y2, C.line, 3), txt(A(-2), y2 - 9, '看得见：20 − 2x > 0，即 x < 10'),
      seg(A(-2), y3, A(MAX + 2), y3, C.line, 1.5), seg(A(0), y3, A(MAX), y3, C.teal, 7),
      txt(A(MAX / 2), y3 - 12, allowZero ? '共同部分　0 ≤ x < 10' : '共同部分　0 < x < 10', { 'text-anchor': 'middle', 'font-weight': 700, fill: C.teal }),
      [[0, y1], [MAX, y2], [0, y3], [MAX, y3]].map(p => svg('circle', { cx: A(p[0]), cy: p[1], r: 5.5, fill: allowZero && p[0]===0 ? C.teal : C.paper, stroke: p[1] === y3 ? C.teal : C.line, 'stroke-width': 2.5 })),
      [0, 5, 10].map(v => txt(A(v), y3 + 23, v, { 'text-anchor': 'middle', fill: C.soft, 'font-size': 13 })),
      svg('path', { d: 'M' + A(x) + ' ' + (y3 + 7) + 'l6 10h-12z', fill: C.red }),
    ];
    layer.replaceChildren(...kids.flat(Infinity));
    pic.setAttribute('viewBox', '0 0 ' + width + ' ' + (y3 + 32));
    pic.style.height = (y3 + 32) + 'px';
    const gy = top + H * .62;
    left.setAttribute('transform', 'translate(' + X(x) + ' ' + gy + ')');
    right.setAttribute('transform', 'translate(' + X(W - x) + ' ' + gy + ')');
    const words = x === 0 && allowZero ? 'x = 0 时整张照片都能看见，允许无边框，所以 0 可以取。' : x === 0 ? 'x = 0 时没有边框，和“边框挡住一段”不符，所以端点 0 不取。'
      : x === MAX ? 'x = 10 时两边的边框碰到一起，可见宽度是 0，所以端点 10 不取。' : null;
    left.setAttribute('aria-valuenow', x);
    left.setAttribute('aria-valuetext', '边宽 ' + x + ' 厘米，可见宽度 ' + visible + ' 厘米' + (words ? '。' + words : ''));
    readout.replaceChildren(...(words ? [h('span', { class: 'pen' }, words)]
      : ['每边挡住 ' + x + ' cm，可见宽度 20 − 2×' + x + ' = ', h('b', {}, visible + ' cm'), '，对应尺子上的区间 ', h('b', {}, '[' + x + ', ' + (W - x) + ']'), '。']));
  }
  const put = v => { x = Math.min(MAX, Math.max(0, Math.round(v * 2) / 2)); draw(); };
  let side = null;
  const move = e => { const v = (e.clientX - pic.getBoundingClientRect().left - geo.m) / geo.S; put(side === 'right' ? W - v : v); };
  [[left, 'left'], [right, 'right']].forEach(([el, name]) => el.addEventListener('pointerdown', e => {
    side = name; pic.setPointerCapture(e.pointerId); left.focus({ preventScroll: true }); e.preventDefault();
  }));
  left.style.touchAction = right.style.touchAction = 'none';
  pic.addEventListener('pointermove', e => { if (side) move(e); });
  ['pointerup', 'pointercancel'].forEach(n => pic.addEventListener(n, () => { side = null; }));
  left.addEventListener('keydown', e => {
    const to = { ArrowRight: x + .5, ArrowUp: x + .5, ArrowLeft: x - .5, ArrowDown: x - .5, PageUp: x + 2, PageDown: x - 2, Home: 0, End: MAX }[e.key];
    if (to === undefined) return;
    e.preventDefault(); put(to);
  });
  watchWidth(pic, () => { const w = Math.round(pic.clientWidth); if (w && w !== width) { width = w; draw(); } });
  return [h('p', { class: 'quiet' }, '拖动两侧的红色把手，或选中后按方向键。图中单位为厘米。'), pic, readout,
        h('div',{class:'edge-compare'},check('允许没有边框',false,v=>{allowZero=v;draw()}),button('试试左端点',()=>put(0),'text-btn'),button('试试右端点',()=>put(10),'text-btn'),button('复位',()=>put(3),'text-btn'))];
}

function range(label, min, max, value, step, onchange) {
  const out = h('output', {}, value);
  return h('label', {}, label, h('input', { type: 'range', min, max, step, value, oninput: e => { out.textContent = e.target.value; onchange(Number(e.target.value)); } }), out);
}
function check(label, checked, onchange) {
  const input = h('input', { type: 'checkbox', onchange: e => onchange(e.target.checked) });
  input.checked = checked;
  return h('label', {}, input, label);
}

function sentenceDemo() {
  const parts = [['The students', '主语'], ['who study here at night', '说明 students', 1], ['need', '谓语'], ['a', '冠词'], ['quiet', '说明 room', 1], ['room.', '宾语']];
  const line = h('div', { class: 'sentence', lang: 'en' });
  const paint = full => line.replaceChildren(...parts.filter(p => full || !p[2]).map(p => h('span', { class: p[2] ? 'mod' : '' }, p[0], h('small', { lang: 'zh-CN' }, p[1]))));
  paint(true);
  return [line, h('div', { class: 'controls' }, check('放回修饰语', true, paint)), h('p', { class: 'quiet' }, '收起虚线部分后，剩下的仍是一句完整的话：主语、谓语和宾语都在。')];
}

function bitsDemo() {
  const bits = [1, 1, 0, 1];
  const row = h('div', { class: 'bits' }), readout = h('p', { class: 'readout', 'aria-live': 'polite' });
  const paint = () => {
    swap(row, bits.map((b, i) => { const w = 2 ** (bits.length - 1 - i); return h('button', { type: 'button', 'data-k': 'b' + i, 'aria-pressed': String(!!b), 'aria-label': '位权 ' + w, onclick: () => { bits[i] = 1 - b; paint(); } }, h('small', {}, '位权 ' + w), h('b', {}, b)); }));
    const sum = bits.map((b, i) => b * 2 ** (bits.length - 1 - i));
    readout.replaceChildren(bits.join('') + ' = ' + sum.join(' + ') + ' = ', h('b', {}, sum.reduce((a, b) => a + b, 0)));
  };
  paint();
  return [h('p', { class: 'quiet' }, '按一下切换亮灭：亮是 1，灭是 0。'), row, readout];
}

function loopDemo() {
  const trace = [{ at: 0, i: 1, sum: 0, say: '进入循环前，sum 是 0，i 从 1 开始。' }];
  for (let i = 1, sum = 0; i <= 5; i++) {
    trace.push({ at: 1, i, sum, say: 'i <= 4 ' + (i <= 4 ? '成立，进入循环体。' : '不成立，循环结束。') });
    if (i <= 4) { const old = sum; sum += i; trace.push({ at: 2, i, sum, say: 'sum 由 ' + old + ' 加上 ' + i + '，变成 ' + sum + '。' }); trace.push({ at: 3, i: i + 1, sum, say: 'i 加 1，回去判断条件。' }); }
  }
  let n = 0;
  const code = h('code', { class: 'code' }), state = h('p', { class: 'readout', 'aria-live': 'polite' }), controls = h('div', { class: 'controls' });
  const paint = () => {
    const t = trace[n], mark = (k, s) => t.at === k ? h('mark', {}, s) : s;
    code.replaceChildren('int sum = 0, i;\nfor (', mark(0, 'i = 1'), '; ', mark(1, 'i <= 4'), '; ', mark(3, 'i++'), ')\n    ', mark(2, 'sum += i;'));
    state.replaceChildren(h('b', {}, 'i = ' + t.i + '，sum = ' + t.sum), '　' + t.say);
    swap(controls, button(n < trace.length - 1 ? '执行下一步' : '从头再走', () => { n = (n + 1) % trace.length; paint(); }, 'btn plain', { 'data-k': 'n' }), n ? button('退一步', () => { n--; paint(); }, 'text-btn', { 'data-k': 'p' }) : null);
  };
  paint();
  return [code, state, controls];
}

function queryDemo() {
  const rows = [['林夏', 86], ['周远', 60], ['陈默', 54], ['许宁', 73]];
  let min = 60, only = true;
  const code = h('code', { class: 'code' }), table = h('table', { class: 'data' });
  const paint = () => {
    code.replaceChildren('SELECT ', h('mark', {}, only ? 'name' : 'name, score'), '\nFROM student\nWHERE ', h('mark', {}, 'score >= ' + min), ';');
    const cell = (r, v, column) => { const keep = r[1] >= min; return h('td', { class: !keep ? 'out' : column === 0 || !only ? 'in' : '' }, v); };
    table.replaceChildren(h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'name'), h('th', { scope: 'col' }, 'score'), h('th', { scope: 'col' }, '这一行'))),
      h('tbody', {}, rows.map(r => h('tr', {}, cell(r, r[0], 0), cell(r, r[1], 1), h('td', {}, r[1] >= min ? '留下' : '去掉')))));
  };
  paint();
  return [code, table, h('div', { class: 'controls' }, range('最低分', 50, 90, min, 1, v => { min = v; paint(); }), check('只要 name 这一列', only, v => { only = v; paint(); })), h('p', { class: 'quiet' }, '绿色格子是查询结果。')];
}

function packetDemo() {
  const layers = [['应用层', '只有应用数据。'], ['传输层', '加上 TCP 首部，里面有端口号。'], ['网络层', '加上 IP 首部，里面有源地址和目的地址。'], ['数据链路层', '加上帧首部和帧尾部，交给物理层发送。']];
  let n = 0;
  const strip = h('div', { class: 'packet' }), readout = h('p', { class: 'readout', 'aria-live': 'polite' }), controls = h('div', { class: 'controls' });
  const paint = () => {
    const part = (k, name) => n >= k ? h('span', { class: n === k ? 'new' : '' }, name) : null;
    strip.replaceChildren(...[part(3, '帧首部'), part(2, 'IP 首部'), part(1, 'TCP 首部'), h('span', { class: 'core' }, '应用数据'), part(3, '帧尾部')].filter(Boolean));
    readout.replaceChildren(h('b', {}, layers[n][0]), '　' + layers[n][1]);
    swap(controls, n < 3 ? button('向下一层，添加首部', () => { n++; paint(); }, 'btn plain', { 'data-k': 'd' }) : null, n ? button('接收方拆掉最外层', () => { n--; paint(); }, 'text-btn', { 'data-k': 'u' }) : null);
  };
  paint();
  return [strip, readout, controls];
}

function boxDemo() {
  const v = { content: 200, padding: 20, border: 6, margin: 24 };
  const pic = svg('svg', { class: 'fig', role: 'img', 'aria-label': '盒模型从内到外的四层' }), readout = h('p', { class: 'readout' });
  let width = 0;
  const paint = () => {
    if (width) {
      const S = Math.min(1.5, (width - 8) / 340), cx = width / 2, H = 218 * S, cy = H / 2;
      const box = (w, hh, fill, extra) => svg('rect', Object.assign({ x: cx - w * S / 2, y: cy - hh * S / 2, width: w * S, height: hh * S, fill }, extra));
      const w1 = v.content, w2 = w1 + 2 * v.padding, w3 = w2 + 2 * v.border, w4 = w3 + 2 * v.margin, tall = 74, up = w => tall + w - v.content;
      const tag = (outer, inner, name) => (outer - inner) / 2 * S >= 15 ? txt(cx, cy - (up(outer) + up(inner)) / 4 * S + 4.5, name, { 'text-anchor': 'middle', 'font-size': 13 }) : [];
      pic.replaceChildren(...[box(w4, up(w4), '#ece3cd', { stroke: '#8d8368', 'stroke-dasharray': '5 4' }), box(w3, up(w3), '#b23a25'), box(w2, up(w2), '#d9e8e1'), box(w1, tall, '#0f6660'),
        txt(cx, cy + 5, 'content ' + v.content, { 'text-anchor': 'middle', fill: '#fff', 'font-weight': 700 }), tag(w4, w3, 'margin'), tag(w2, w1, 'padding')].flat());
      pic.setAttribute('viewBox', '0 0 ' + width + ' ' + H);
      pic.style.height = H + 'px';
    }
    readout.replaceChildren('边框盒宽度：' + v.content + ' + 2×' + v.padding + ' + 2×' + v.border + ' = ', h('b', {}, v.content + 2 * v.padding + 2 * v.border + ' px'), '。红色是 border，外面的 margin 每边 ' + v.margin + ' px，不计入边框盒。');
  };
  paint();
  watchWidth(pic, () => { const w = Math.round(pic.clientWidth); if (w && w !== width) { width = w; paint(); } });
  const set = key => n => { v[key] = n; paint(); };
  return [pic, readout, h('div', { class: 'controls' }, range('padding', 0, 30, v.padding, 1, set('padding')), range('border', 0, 12, v.border, 1, set('border')), range('margin', 0, 28, v.margin, 1, set('margin'))), h('p', { class: 'quiet' }, '这里按默认的 box-sizing: content-box 计算。')];
}

/* ---------- 启动 ---------- */
let ready = false;
function start() {
  if (ready) return;
  ready = true;
  if (!flat.length) { $('notice').textContent = '没有读到课程。请确认 course.js 与 index.html 在同一个文件夹。'; return; }
  $('modes').append(...MODES.map(m => button(m.name, () => setMode(m.key), '', { 'data-k': m.key })));
  $('search').addEventListener('input', () => renderChapters());
  $('search').addEventListener('keydown', e => {
    if (e.key === 'Escape' && e.target.value) { e.target.value = ''; renderChapters(); e.stopPropagation(); }
    if (e.key === 'Enter' && e.target.value.trim()) { const a = $('chapter-list').querySelector('a'); if (a) a.click(); }
  });
  $('resume').addEventListener('click', () => { const last = progress.get('last', null); if (last) show(last.id, { step: last.step, top: true }); });
  $('open-subjects').addEventListener('click', () => openDrawer('subjects'));
  $('open-chapters').addEventListener('click', () => openDrawer('chapters'));
  $('backdrop').addEventListener('click', () => closeDrawers());
  $('skip').addEventListener('click', e => { e.preventDefault(); scrollToEl($('lesson-title')); $('lesson-title').focus(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDrawers(); });
  matchMedia('(max-width:820px)').addEventListener('change', () => closeDrawers(false));
  addEventListener('hashchange', () => route(false));
  addEventListener('storage', e => { if (current && (!e.key || e.key.startsWith('qike128.revision4.'))) { renderNav(); renderNotes(); } });
  route(true);
}
window.studyRepair=r=>{ const item=repairList().find(x=>x.unit===r.unit&&x.error===r.error);if(item)openRepair(item); };
window.studyGo=(id,key)=>show(id,{step:key,top:true});
window.openLesson = id => { start(); return show(id, { top: true }); };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
