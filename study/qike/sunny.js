(function () {
'use strict';

/* 晴窗首页 + 几何实验室课堂。加载在 course.js、app.js 之后，不改动原文件。 */
const COURSE = window.COURSE || {};
const subjects = COURSE.subjects || [];
const units = COURSE.units || [];
const byId = new Map(units.map(u => [Number(u.id), u]));
const subjectOf = new Map(subjects.map(x => [x.id, x]));
const listOf = new Map(subjects.map(x => [x.id, units.filter(u => u.subject === x.id)]));
const flat = subjects.flatMap(x => listOf.get(x.id));
if (!flat.length) return;

const $ = id => document.getElementById(id);
const pad = n => String(n).padStart(2, '0');
const numberOf = u => listOf.get(u.subject).indexOf(u) + 1;
const isFrame = u => /W\s*[−–-]\s*2\s*x/i.test(u.link || '');
const isSolid = u => Number(u.id) === 18;

function build(el, attrs, kids) {
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(Infinity).filter(x => x !== null && x !== undefined && x !== false && x !== ''));
  return el;
}
const h = (tag, attrs, ...kids) => build(document.createElement(tag), attrs, kids);
const s = (tag, attrs, ...kids) => build(document.createElementNS('http://www.w3.org/2000/svg', tag), attrs, kids);
const arrow = (text = '→') => h('i', { 'aria-hidden': 'true' }, text);

/* ---------- 独立的复习版课堂记录，可由用户主动导入备份 ---------- */
function storageKeys() { try { return Object.keys(localStorage); } catch (e) { return []; } }
function root() { return 'qike128.revision4.'; }
function read(key, fallback) {
  try { const v = JSON.parse(localStorage.getItem(root() + key)); return v === null ? fallback : v; } catch (e) { return fallback; }
}
const isDone = u => { const r = read('progress/unit/' + u.id, {}); return !!(r.done || r.mix); };
const doneCount = list => list.filter(isDone).length;
function repairList() {
  const prefix = root() + 'repairs/';
  return storageKeys().filter(k => k.startsWith(prefix)).map(k => read(k.slice(root().length), null))
    .filter(r => r && r.error && byId.has(Number(r.unit))).sort((a, b) => (a.at || 0) - (b.at || 0));
}
function lastLesson() { const l = read('progress/last', null); return l && byId.has(Number(l.id)) ? { unit: byId.get(Number(l.id)), step: l.step } : null; }

/* ---------- 位图裁切：只引用约定的路径 ---------- */
// 两张图都由 reference-home.png 裁出：画布和坐标不变，只保留用到的区域，其余填白。
const HOME_ART = { books: 'art/home-books.png', head: 'art/home-head.png', w: 1586, h: 992 };
const LEGACY_SHEET = 'art/reference-home.png';
const probed = new Set();
const spriteVar = file => file === HOME_ART.books ? '--sn-books' : '--sn-head';
function probe(file, cls) {
  if (probed.has(file)) return;
  probed.add(file);
  const img = new Image();
  img.onerror = () => {
    if (file === HOME_ART.books || file === HOME_ART.head) {
      // 旧版离线缓存可能仅有完整原图。新图缺失时继续沿用相同坐标。
      document.body.style.setProperty(spriteVar(file), 'url("' + LEGACY_SHEET + '")');
      probe(LEGACY_SHEET, cls);
    } else {
      document.body.classList.add(cls);
    }
    addEventListener('online', () => {
      probed.delete(file);
      probe(file, cls);
    }, { once: true });
  };
  img.onload = () => {
    if (file === HOME_ART.books || file === HOME_ART.head) document.body.style.removeProperty(spriteVar(file));
    document.body.classList.remove(cls);
  };
  img.src = file;
}
const BOOK_X = [34, 250, 465, 680, 895, 1110, 1325];
const BOOK_ORDER = ['math', 'english', 'computer_basics', 'c_language', 'database', 'network', 'web_design'];
function sprite(file, x, y, w, ht, cls, name) {
  probe(file, 'no-home-art');
  const el = h('span', { class: 'sn-sprite ' + cls, 'aria-hidden': 'true', 'data-name': name });
  Object.assign(el.style, {
    aspectRatio: w + ' / ' + ht,
    backgroundImage: 'var(' + spriteVar(file) + ', url("' + file + '"))',
    backgroundSize: HOME_ART.w / w * 100 + '% ' + HOME_ART.h / ht * 100 + '%',
    backgroundPosition: x / (HOME_ART.w - w) * 100 + '% ' + y / (HOME_ART.h - ht) * 100 + '%'
  });
  return el;
}
function book(subject) {
  const known = BOOK_ORDER.indexOf(subject.id);
  return sprite(HOME_ART.books, BOOK_X[known < 0 ? subjects.indexOf(subject) % BOOK_X.length : known], 592, 203, 211, 'sn-book', subject.short || subject.name);
}
const probeBanner = () => probe('art/banner.png', 'no-banner');
// 直接进入课堂、试卷和实验时按需取图。已有离线服务的设备只补缺少的首页资源，且不占用首屏带宽。
addEventListener('load', async () => {
  try {
    if (!navigator.serviceWorker?.controller || !window.caches || !navigator.onLine || navigator.connection?.saveData) return;
  } catch { return; }
  for (const file of [HOME_ART.books, 'art/banner.png']) {
    if (probed.has(file)) continue;
    try {
      if (await caches.match(file) || probed.has(file)) continue;
      const img = new Image();
      img.fetchPriority = 'low';
      img.src = file;
    } catch { /* 浏览器禁用缓存时，仍可在打开首页时加载。 */ }
  }
}, { once: true });

const ICONS = {
  math: 'M4 3v17h17M6 17c5 0 5-11 13-12',
  english: 'M3 19 8.5 5 14 19M5 14h7M21 12v7M21 15.5a3 3.5 0 1 1-6 0 3 3.5 0 0 1 6 0',
  computer_basics: 'M3 4h18v12H3zM12 16v4M7 20h10',
  c_language: 'M8 4C4 4 7 11 3 12c4 1 1 8 5 8M16 4c4 0 1 7 5 8-4 1-1 8-5 8M10 12h4',
  database: 'M4 6c0-4 16-4 16 0s-16 4-16 0v12c0 4 16 4 16 0V6M4 12c0 4 16 4 16 0',
  network: 'M9 3h6v5H9zM2 16h6v5H2zM16 16h6v5h-6zM12 8v4M5 16v-4h14v4',
  web_design: 'M3 4h18v16H3zM3 9h18M6 6.5h.01M9 6.5h.01M9 9v11',
  book: 'M4 4h6l2 2 2-2h6v15h-6l-2 2-2-2H4zM12 6v15',
  search: 'M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13M15.5 15.5 21 21',
  list: 'M3 5h18M3 12h18M3 19h18',
  target: 'M12 3a9 9 0 1 0 9 9 M12 7a5 5 0 1 0 5 5 M12 12l7-7m-3 3V4l4-3v3h3l-4 4z',
  timer: 'M14 2 3 14h8l-1 8L21 10h-8z',
  reset: 'M4 5v5h5M4.6 10A8 8 0 1 1 4 14'
};
const icon = name => s('svg', { class: 'sn-icon', viewBox: '0 0 24 24', 'aria-hidden': 'true' }, s('path', { d: ICONS[name] || ICONS.book }));

/* ---------- 地址与页面 ---------- */
const PAGES = { computer: () => [window.QikeComputer.render(lastLesson())], labs: () => [window.QikeLabs.render()], exam: () => [window.QExam.render()], home: renderHome, courses: renderCourses, mistakes: renderMistakes, library: renderLibrary };
function pageOf(hash) {
  const name = hash.replace(/^#\/?/, '').split('/')[0];
  return name === '' ? 'home' : Object.prototype.hasOwnProperty.call(PAGES, name) ? name : null;
}
const page = h('main', { id: 'sn-page', hidden: true });
const desk = document.querySelector('.desk') || $('main');
let view = '';
let muted = false;

function setView(name) {
  const fresh = view !== name;
  if(view==='computer'){window.QikeComputer.dispose();page.replaceChildren()}
  if(name==='mistakes' && view==='home')window.QikeReviewDesk?.reset();
  view = name;
  document.body.classList.toggle('sn-class', name === 'lesson');
  document.body.classList.toggle('sn-out', name !== 'lesson');
  desk.hidden = name !== 'lesson';
  page.hidden = name === 'lesson';
  if (document.querySelector('.sn-search-toggle')) showSearch(false);
  document.querySelectorAll('.sn-nav a').forEach(a => {
    a.classList.toggle('on', a.dataset.page === (name === 'lesson' ? 'home' : name === 'labs' ? 'courses' : name === 'computer' ? 'library' : name));
    if (a.dataset.page === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  if (name === 'lesson') return;
  page.className = 'sn-page-' + name;
  page.replaceChildren(...PAGES[name]().flat(Infinity).filter(Boolean));
  document.title = name === 'home' ? '七科自习室' : page.querySelector('h1').textContent + ' · 七科自习室';
  if (fresh || name==='exam' || name==='labs' || name==='computer') scrollTo(0, 0);
  dispatchEvent(new Event('qike:view'));
}
function sync() { if (!muted) setView(pageOf(location.hash) || 'lesson'); }
['pushState', 'replaceState'].forEach(name => {
  const native = history[name];
  history[name] = function () {
    if (muted) return;
    const before = location.hash;
    native.apply(this, arguments);
    if (location.hash !== before) sync();
  };
});
addEventListener('hashchange', e => {
  const own = pageOf(location.hash);
  if (own) { e.stopImmediatePropagation(); closeCatalog(); }
  else if (/\/fixes$/.test(location.hash)) openFixes(true);
  sync();
  if (own) page.querySelector('h1').focus({ preventScroll: true });
}, true);

const lessonHref = (u, step) => '#/lesson/' + u.id + (step ? '/' + step : '');
const plainClick = e => !(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button);
function go(u, step) {
  closeCatalog();
  if (typeof window.studyGo === 'function') {
    try { window.studyGo(Number(u.id), step); } catch (e) { console.error(e); }
    if (view === 'lesson' && currentUnit() === u) return;
  }
  if (location.hash === lessonHref(u, step)) window.openLesson(Number(u.id));
  else location.hash = lessonHref(u, step);
}
const onPlain = act => e => { if (plainClick(e)) { e.preventDefault(); act(); } };
const lessonLink = (u, attrs, step, kids) => h('a', Object.assign({ href: lessonHref(u, step), onclick: onPlain(() => { setMode('learn'); go(u, step); }) }, attrs), kids);

/* 原版三种学习方式：在后台切换，由这里决定打开哪一课 */
const modeNow = () => { const b = document.querySelector('#modes [aria-pressed=true]'); return b ? b.dataset.k : 'learn'; };
function setMode(key) {
  const b = document.querySelector('#modes [data-k="' + key + '"]');
  if (!b || modeNow() === key) return;
  muted = true;
  try { b.click(); } finally { muted = false; }
}
function startWeak() {
  setMode('weak');
  const a = document.querySelector('#chapter-list .unit-list a[aria-current=page]') || document.querySelector('#chapter-list .unit-list a');
  const id = a && Number((a.getAttribute('href').match(/^#\/lesson\/(\d+)/) || [])[1]);
  if (byId.has(id)) { openFixes(true); go(byId.get(id)); }
  else { setMode('learn'); location.hash = '#/mistakes'; }
}
function startSprint() {
  setMode('sprint');
  const last = lastLesson(), left = flat.filter(u => !isDone(u));
  const u = last && left.includes(last.unit) ? last.unit : left[0] || flat[0];
  go(u, left.length ? (u.independent ? 'independent' : '') : (u.mix ? 'mix' : ''));
}

/* 资料库、错题本、教材：有 studyShelf 就用它，没有就用这里的页面 */
function shelf(name, fallback, arg) {
  const api = window.studyShelf;
  if (!api || typeof api[name] !== 'function') return fallback();
  let out;
  try { out = arg === undefined ? api[name]() : api[name](arg); } catch (e) { console.error(e); return fallback(); }
  if (out instanceof Node && !out.isConnected) {
    setView(name === 'journal' ? 'mistakes' : 'library');
    page.replaceChildren(h('h1', { tabindex: -1 }, name === 'journal' ? '错题本' : '资料库'), out);
  }
}
function openMistakes() { shelf('journal', () => { location.hash = '#/mistakes'; }); }
function openLibrary() { shelf('catalog', () => { location.hash = '#/library'; }); }

/* ---------- 顶栏与搜索 ---------- */
const results = h('div', { class: 'sn-results', id: 'sn-results', hidden: true });
const search = $('search');
const NAV = [['home', '今日学习'], ['courses', '全部课程'], ['exam', '复习备考'], ['mistakes', '错题本'], ['library', '资料库', openLibrary]];

function renderHeader() {
  const box = h('div', { class: 'sn-search', id: 'sn-search' }, icon('search'), search, results);
  search.placeholder = '搜索知识点';
  search.setAttribute('aria-label', '搜章节或知识点');
  search.setAttribute('aria-controls', 'sn-results');
  box.addEventListener('input', e => { e.stopPropagation(); renderResults(); }, true);
  box.addEventListener('keydown', e => {
    const links = [...results.querySelectorAll('a')], at = links.indexOf(document.activeElement);
    if(e.isComposing)return;
    if (e.key === 'Escape') { search.value = ''; results.hidden = true; if(document.body.classList.contains('sn-search-open')){showSearch(false);toggle.focus()}else search.focus(); }
    else if (e.key === 'Enter' && e.target === search) { if (!results.hidden && links[0]) links[0].click(); }
    else if (e.key === 'ArrowDown' && links.length) { e.preventDefault(); links[Math.min(at + 1, links.length - 1)].focus(); }
    else if (e.key === 'ArrowUp' && at >= 0) { e.preventDefault(); (links[at - 1] || search).focus(); }
    else return;
    e.stopPropagation();
  }, true);
  search.addEventListener('focus', renderResults);
  document.addEventListener('pointerdown', e => { if (!box.contains(e.target)&&!toggle.contains(e.target)) showSearch(false); });
  box.addEventListener('focusout', e => { if (e.relatedTarget && !box.contains(e.relatedTarget)) results.hidden = true; });
  const toggle = h('button', { type: 'button', class: 'sn-search-toggle', 'aria-label': '搜索', 'aria-expanded': 'false', 'aria-controls': 'sn-search', onclick: () => { showSearch(toggle.getAttribute('aria-expanded') !== 'true'); } }, icon('search'));
  $('top').append(
    h('a', { class: 'sn-brand', href: '#/home', 'aria-label': '七科自习室，回到首页' }, sprite(HOME_ART.head, 54, 11, 74, 52, 'sn-logo', ''), h('span', {}, '七科自习室')),
    h('nav', { class: 'sn-nav', 'aria-label': '主导航' }, NAV.map(([key, name, act]) => h('a', { href: '#/' + key, 'data-page': key, onclick: act ? onPlain(act) : null }, name))),
    box, toggle,
    h('a', { class: 'sn-avatar', href: '#/mistakes', 'aria-label': '我的学习记录', title: '我的学习记录', onclick: onPlain(openMistakes) }, sprite(HOME_ART.head, 1480, 9, 54, 54, '', '我')));
}
function showSearch(on) {
  document.body.classList.toggle('sn-search-open', on);
  document.querySelector('.sn-search-toggle').setAttribute('aria-expanded', String(on));
  if (on) search.focus(); else results.hidden = true;
}
function renderResults() {
  const words = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) { results.hidden = true; return; }
  const hit = text => { const t = text.toLowerCase(); return words.every(w => t.includes(w)); };
  const found = [];
  if(hit('上机 实操 成品 核验 表格 Word Excel WPS 幻灯片 作品')) found.push(['#/exam/workshop/a','上机实操','网页与 WPS · 下载素材和核对成品']);
  if(hit('题号 纸质订正 找课 按题号找课')) found.push(['#/exam/lookup/ma','按题号找课','只查课，不生成整卷成绩']);
  if(hit('冲刺 临考 短测 时间')) found.push(['#/exam/sprint','冲刺练习','按剩余时间选复测题']);
  if(hit('纸笔 答题卡 纸卷 录入 打印')) found.push(['#/exam/sheets/a','纸卷录入','登记原稿，错题进入复测']);
  if(hit('知识点 掌握度 独立 提示 看懂 学情'))found.push(['#/exam/mastery','知识点掌握度','按课查看提示、独立和隔天作答记录']);
  if(hit('成绩分析 分数变化 每周趋势 错因 薄弱章节 速度'))found.push(['#/exam/trends','考试成绩分析','按周查看失分、速度和章节变化']);
  if(hit('七日复测 七天 第三题 延迟 新题'))found.push(['#/exam/seven','七日复测','一周后换材料做新题']);
  if(hit('限时上机 实操 成品 办公 网页'))found.push(['#/exam/station/a','限时上机','检查网页和办公成品']);
  if(hit('独立写 独立复测 换题 隔天')) found.push(['#/exam/solo','独立复测','68 课，每课三道题']);
  if(hit('五场模拟 全卷 考试 模拟考 模考 740 复盘')) found.push(['#/exam/mock/a','五场模拟','四轮限时训练与逐场复盘']);
  if(hit('复习 考试 模拟 试卷 限时 备考 冲刺 练习 复测 诊断')) found.push(['#/exam', '复习备考','诊断、限时组卷与成绩记录']);
  found.push(...window.QikeComputer.search(hit),...window.QikeLabs.search(hit));
  const examHits=new Set();
  for (const q of Object.values(window.ExamCore.bank)) {
    const sub=window.ExamCore.areas[q.z];
    if(!examHits.has(q.g)&&hit(sub+' '+q.topic+' 练习 试题 考点') && examHits.size<8){examHits.add(q.g); }
  }
  flat.forEach(u => {
    const sub = subjectOf.get(u.subject);
    if (hit([sub.name, sub.short, u.title, u.label, u.sequence, u.lead, u.scene, u.tip].join(' '))) found.push([lessonHref(u), u.title, sub.name + ' · 第 ' + pad(numberOf(u)) + ' 课', u]);
    (u.topics || []).forEach(t => { if (hit(t.name)) found.push(['#/topic/' + encodeURIComponent(t.id), t.name, sub.name + ' · ' + u.title + ' · 知识点']); });
  });
  for(const g of examHits){
    const q=window.ExamCore.bank[window.ExamCore.groups[g][0]];
    found.push(['#/exam/unit/'+q.u,q.topic,window.ExamCore.areas[q.z]+' · 分项训练']);
  }
  results.replaceChildren(
    h('p', { role: 'status' }, found.length ? '找到 ' + found.length + ' 处' : '没有找到，换一个更短的词试试。'),
    ...found.map(([href, text, note, u]) => h('a', { href, onclick: onPlain(() => { showSearch(false); search.value=''; if (u) {setMode('learn');go(u)} else if (href.startsWith('#/exam')||href.startsWith('#/labs')||href.startsWith('#/computer')) location.hash=href; else if (location.hash === href) window.studyShelf?.open(decodeURIComponent(href.slice(8))); else location.hash = href; }) }, h('b', {}, text), h('small', {}, note))));
  results.hidden = false;
}

/* ---------- 首页 ---------- */
const textWidth = t => [...t].reduce((n, c) => n + (c.charCodeAt(0) < 256 ? .6 : 1), 0);
const sizeStyle = t => '--n:' + textWidth(t).toFixed(1);
const shortName=x=>({database:'数据库',web_design:'网页设计'}[x.id]||x.name);
const leadText = u => ({10:'从相框的边宽，理解不等式。',11:'移动数轴上的点，看哪些值可以代入。',13:'让两个时刻靠近，观察割线斜率。',18:'让一条线段绕轴旋转，观察截面变化。',24:'收起修饰语，找出完整的主干。',35:'切换二进制位，观察十进制数的变化。',38:'换一个目标格，看哪些引用跟着移动。',51:'单步执行，跟踪每次循环的变量。',52:'移动下标，找到字符串的结束位置。',59:'改变筛选条件，观察哪些记录被保留。',61:'同一张借阅表，数记录还是数读者？',62:'切换连接方式，观察没有匹配的记录。',71:'按顺序封装数据，观察每层加了什么。',73:'改变前缀长度，观察地址范围。',84:'改变尺寸，看看盒子实际占多宽。'}[u.id]||u.lead.split('。')[0].replace(/[。！？]$/,'')+'。');
const heading = (text, note) => h('header', { class: 'sn-page-head' }, h('h1', { tabindex: -1 }, text), note && h('p', {}, note));
const progressText = list => doneCount(list) + ' / ' + list.length + ' 课';
function entryOf(subject) {
  const list = listOf.get(subject.id), last = lastLesson();
  return last && last.unit.subject === subject.id ? last.unit : list.find(u => !isDone(u)) || list[0];
}
function renderHome() {
  probeBanner();
  const last = lastLesson(), u = last ? last.unit : flat[0];
  const entry = (name, note, pic, act) => h('button', { type: 'button', onclick: act }, icon(pic), h('b', {}, name), h('span', {}, note), arrow('›'));
  return [
    h('section', { class: 'sn-banner', 'aria-labelledby': 'sn-hero-title' },
      h('div', { class: 'sn-banner-text' },
        h('p', { class: 'sn-eyebrow' }, subjectOf.get(u.subject).name + ' / 第 ' + pad(numberOf(u)) + ' 课'),
        h('h1', { id: 'sn-hero-title', tabindex: -1, style: sizeStyle(u.title) }, u.title),
        h('p', { class: 'sn-banner-lead' + (textWidth(leadText(u))>15 ? ' long':'') }, leadText(u)),
        lessonLink(u, { class: 'sn-cta' }, last ? last.step : '', [last ? '继续学习' : '开始学习', arrow()]))),
    window.QExam.dayCard(),
    window.QikeReviewDesk?.home(h),
    window.QikeReviewDesk?.offline(h),
    h('section', { class: 'sn-courses', 'aria-labelledby': 'sn-courses-title' },
      h('header', {}, h('h2', { id: 'sn-courses-title' }, '我的课程'), h('span', {}, '共 ' + flat.length + ' 课'), window.QikeLabs.homeLink(), h('a', { href: '#/courses' }, '查看全部 ↗')),
      h('ul', { class: 'sn-shelf' }, subjects.filter(x => listOf.get(x.id).length).map(x => h('li', {}, x.id==='computer_basics'
        ? h('a',{href:'#/computer'},book(x),h('b',{},shortName(x)),h('small',{},progressText(listOf.get(x.id))))
        : lessonLink(entryOf(x), {}, '', [book(x), h('b', {}, shortName(x)), h('small', {}, progressText(listOf.get(x.id)))]))))),
    h('section', { class: 'sn-entries', 'aria-label': '复习方式' },
      entry('补弱项', '从选过的错因继续', 'target', startWeak), entry('课堂回补', '继续未独立完成的课', 'timer', startSprint), window.QExam.shortcut(), entry('限时组卷', '选一份 A 或 B 卷', 'book', () => window.QExam.nav('papers')))
  ];
}

/* ---------- 全部课程、错题本、资料库 ---------- */
function unitRow(u, note, attrs) {
  return h('li', {}, lessonLink(u, attrs || {}, '', [h('span', { class: 'sn-no' }, pad(numberOf(u))), h('b', {}, u.title), h('small', { class: isDone(u) ? 'done' : '' }, note || (isDone(u) ? '已完成' : '')), arrow()]));
}
const subjectBlocks = row => subjects.map(x => h('section', { class: 'sn-subject' },
  h('header', {}, book(x), h('div', {}, h('h2', {}, x.name), h('p', {}, x.intro), h('small', {}, progressText(listOf.get(x.id))),
    x.id==='computer_basics' && h('a',{class:'cb-map-link',href:'#/computer'},'按考点复习 ›'))),
  h('ol', { class: 'sn-rows' }, listOf.get(x.id).map(row))));
function renderCourses() {
  return [heading('全部课程', subjects.length + ' 科，共 ' + flat.length + ' 课'), window.QikeLabs.coursesLink(), subjectBlocks(u => unitRow(u))];
}
function renderLibrary() {
  return [heading('资料库', '按教材页码找到对应的一课，原资料在课内“原材料”处。'), window.QikeComputer.banner(), subjectBlocks(u => unitRow(u, '教材第 ' + u.page + ' 页'))];
}
function renderMistakes() {
  if(window.QikeReviewDesk)return window.QikeReviewDesk.render(h);
  const all = repairList(), open = all.filter(r => r.state !== 'ok'), fixed = all.filter(r => r.state === 'ok'), last = lastLesson();
  const row = r => {
    const u = byId.get(Number(r.unit));
    return h('li', {}, h('a', { href: lessonHref(u, 'fixes'), onclick: onPlain(() => openMistake(u, r.error)) },
      h('b', {}, r.error), h('small', {}, subjectOf.get(u.subject).name + ' · ' + u.title + ' · ' + ({ todo: '待补', retry: '待重试', ok: '已改正' }[r.state] || '')), arrow()));
  };
  return [heading('错题本', '已独立完成 ' + doneCount(flat) + ' / ' + flat.length + ' 课'),
    h('section', { class: 'sn-mistakes' }, h('h2', {}, '待改正'),
      open.length ? h('ul', { class: 'sn-rows' }, open.map(row))
        : [h('p', {}, '还没有待改正的错因。做错时，在课内“做错了，找原因”里选一条，去补课后就会记到这里。'), lessonLink(last ? last.unit : flat[0], { class: 'sn-cta' }, last ? last.step : '', ['去学习', arrow()])]),
    fixed.length ? h('section', { class: 'sn-mistakes' }, h('h2', {}, '已改正'), h('ul', { class: 'sn-rows' }, fixed.map(row))) : null];
}
let wantedError = null;
function openMistake(u, error) {
  wantedError = { u, error };
  openFixes(true);
  go(u);
  if (currentUnit() === u && view === 'lesson') pickError();
}
function pickError() {
  if (!wantedError || currentUnit() !== wantedError.u) return;
  const { error } = wantedError;
  wantedError = null;
  const label = [...document.querySelectorAll('.errors label')].find(l => l.querySelector('span').textContent === error);
  const input = label && label.querySelector('input');
  if (input && !input.checked) input.click();
  requestAnimationFrame(() => { $('fixes').scrollIntoView({ block: 'start' }); if (input) input.focus({ preventScroll: true }); });
}

/* ---------- 课堂：可展开目录 ---------- */
const chapters = $('chapters');
const tabsBox = h('div', { class: 'sn-tabs', role: 'group', 'aria-label': '七科' });
const listBox = h('div', { class: 'sn-list' });
let browse = '';
const subjectTabs = (active, pick) => subjects.map(x => h('button', { type: 'button', 'aria-pressed': String(x.id === active), onclick: () => pick(x.id) }, icon(x.id), h('span', {}, shortName(x))));
function renderCatalog() {
  const mode = modeNow(), u = currentUnit();
  // The legacy chapter button and keyboard shortcuts can open the panel
  // before the new lesson toolbar has chosen a subject.
  if (!listOf.has(browse)) browse = u?.subject || subjects[0]?.id;
  chapters.dataset.mode = mode;
  tabsBox.replaceChildren(...subjectTabs(browse, id => { browse = id; renderCatalog(); tabsBox.querySelector('[aria-pressed=true]').focus(); }));
  const list = (listOf.get(browse) || []).filter(x => mode !== 'sprint' || !isDone(x));
  const attrs = x => Object.assign({ 'aria-current': x === u ? 'page' : null }, mode === 'sprint' ? { href: lessonHref(x, x.independent && 'independent'), onclick: onPlain(() => go(x, x.independent && 'independent')) } : {});
  listBox.replaceChildren(list.length ? h('ol', { class: 'sn-rows' }, list.map(x => unitRow(x, '', attrs(x)))) : h('p', {}, '这一科都独立完成了。'));
}
function openCatalog(id) {
  browse = id || currentUnit()?.subject;
  renderCatalog();
  $('open-chapters').click();
  requestAnimationFrame(()=>{const a=chapters.querySelector('.sn-list [aria-current=page]'); if(a&&a.offsetTop>chapters.clientHeight-52) a.scrollIntoView({block:'center'})});
}
function closeCatalog() { if (chapters.classList.contains('open')) $('backdrop').click(); }

/* ---------- 课堂：舞台 ---------- */
let lastEvent = 0;
addEventListener('lessonchange', e => { lastEvent = Number(e.detail && e.detail.id); });
function currentUnit() {
  const m = $('local-materials');
  return byId.get(Number(m && m.dataset.lessonId)) || byId.get(lastEvent) || null;
}
const SHORT = { scene: '看情境', link: '找联系', first: '写一步', fade: '去提示', independent: '独立做', mix: '换材料' };

function perspectiveGrid() {
  const lines = [], vx = 1060, vy = -70;
  for (let i = -14; i <= 26; i++) lines.push('M' + vx + ' ' + vy + 'L' + (vx + (i - 6) * 190) + ' 560');
  for (let i = 0; i < 13; i++) { const y = vy + 630 / (1 + i * .34); lines.push('M-400 ' + (y + 26).toFixed(1) + 'L2000 ' + (y - 26).toFixed(1)); }
  return s('svg', { class: 'sn-grid', viewBox: '0 0 1586 420', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' }, s('path', { d: lines.join('') }));
}
function sequenceMap(u) {
  const seq = String(u.sequence || '').split(/\s*→\s*/).filter(Boolean);
  return seq.length ? h('ol', { class: 'sn-map', 'aria-label': '本课顺序' }, seq.map((x, i) => h('li', { style: '--i:' + i }, h('i', { 'aria-hidden': 'true' }, i + 1), h('span', {}, x)))) : null;
}

let solidPending = false, solidFallback = false;
function mountSolid() {
  const box = $('solid-lab');
  if (!box) return;
  solidPending = false;
  solidFallback = typeof window.mountSolidLab !== 'function';
  box.replaceChildren();
  if (solidFallback) solidDemo(box); else window.mountSolidLab?.(box);
}
addEventListener('load', () => { if (solidFallback && typeof window.mountSolidLab === 'function') mountSolid(); });

function decorateLesson(u) {
  const lesson = $('lesson'), head = lesson.querySelector('.lesson-head'), practice = $('practice'), steps = lesson.querySelector('.steps');
  const title = $('lesson-title'), total = listOf.get(u.subject).length;
  head.querySelector('.where').replaceChildren(h('span', {}, subjectOf.get(u.subject).name), h('i',{'aria-hidden':'true'},'/'), h('b', {}, pad(numberOf(u)) + ' – ' + pad(total)));
  title.setAttribute('style', sizeStyle(title.textContent));

  const lead = head.querySelector('.lead'), need = head.querySelector('.need');
  const prereq = need ? need.querySelectorAll('a').length : 0;
  const before = h('div', {}, lead, need);
  lesson.dataset.unit = u.id;
  const say = isFrame(u) ? '拖动边框，观察看得见的宽度。' : leadText(u);
  head.append(say ? h('p', { class: 'sn-lead' }, say) : '',
    h('button', { type: 'button', class: 'sn-next', onclick: () => { const b = document.querySelector('#step-actions .btn'); if (b) b.click(); } }, '下一步', arrow('↗')));

  let stage = $('stage');
  if ((isSolid(u) || isFrame(u)) && !stage) stage = h('div', { class: 'stage', id: 'stage' });
  if (isSolid(u)) {
    const statement=lesson.querySelector('#panel-scene>.big');
    if(statement) statement.textContent='沿轴剖开套筒，观察垂直于轴的一片圆环。';
    const cone=h('details',{class:'sn-fold sn-cone'},h('summary',{},'换个形状，比较圆锥的截面'),h('div',{class:'sn-cone-demo'},...stage.childNodes));
    $('panel-scene').append(cone);
    stage.replaceChildren(h('div', { id: 'solid-lab' }));
    solidPending = true;
  } else if (isFrame(u)) {
    const axis = h('div');
    frameDemo(stage, axis);
    $('step-actions').before(h('details', { class: 'sn-axis' }, h('summary', {}, '把两个条件画到数轴上'), axis));
    const q = document.querySelector('#panel-scene h2');
    if (q) q.textContent = '相框遮住了多少照片？';
  }
  lesson.prepend(h('div', { class: 'sn-hero' + (stage ? ' has-model' : '') }, perspectiveGrid(), h('div', { class: 'sn-hero-in' }, head, h('div', { class: 'sn-model' }, stage, sequenceMap(u)))));

  steps.querySelectorAll('button').forEach((b,i) => { if (SHORT[b.dataset.step]) b.replaceChildren(h('i',{'aria-hidden':'true'},i+1), h('span', {}, SHORT[b.dataset.step])); });
  const row = h('div', { class: 'sn-row' });
  steps.before(row);
  row.append(steps, h('div', { class: 'sn-tools' },
    h('button', { type: 'button', id: 'sn-open-catalog', 'aria-expanded': 'false', 'aria-controls': 'chapters', onclick: () => openCatalog() }, '课程目录', icon('list'))));
  const bookLink=h('button',{type:'button',class:'sn-page-ref',onclick:()=>shelf('book', ()=>$('source-title').scrollIntoView({block:'center'}), Number(u.id))}, '教材第 ' + u.page + ' 页', arrow('↗'));
  row.after(bookLink);
  const original=window.QikeComputer.entry(u.id,'class');
  const originals=window.QikeOriginals?.lesson(u.id);
  if(original){
    original.prepend(bookLink);
    row.after(original);
    if(originals)practice.append(originals);
  }else if(originals)bookLink.after(originals);
  const experimentLink=window.QikeLabs.entry(Number(u.id));
  if(experimentLink)practice.append(experimentLink);
  practice.append(window.QExam.lessonEntry(Number(u.id)));
  if(stage?.querySelector('.lesson-art')) window.enhanceReading?.(stage,u);
  const source = lesson.querySelector('.source');
  if (before.childNodes.length) source.before(h('details', { class: 'sn-fold sn-before' }, h('summary', {}, '开始前要会什么', prereq ? h('small', {}, '先修 ' + prereq + ' 项') : ''), before));

  const turn = lesson.querySelector('.turn'), prev = turn.querySelector('.prev');
  turn.querySelectorAll('a').forEach(a => {
    const x = byId.get(Number((a.getAttribute('href').match(/\/lesson\/(\d+)/) || [])[1]));
    a.prepend(h('span', { class: 'sn-no' }, x ? pad(numberOf(x)) : ''));
    a.append(arrow());
  });
  const here = h('p', { class: 'here' }, h('span', { class: 'sn-no' }, pad(numberOf(u))), h('small', {}, '正在学'), u.title);
  if (prev) prev.after(here); else turn.prepend(here);
  turn.prepend(h('div', { class: 'sn-tabs' }, subjectTabs(u.subject, openCatalog)));
}

let shownStep = '';
function refreshClass() {
  const u = currentUnit(), lesson = $('lesson');
  if (!u || !lesson.querySelector('.lesson-head')) return;
  const fresh = !lesson.querySelector('.sn-hero');
  if (fresh) decorateLesson(u);
  const all = [...lesson.querySelectorAll('.steps button')], at = all.findIndex(b => b.getAttribute('aria-selected') === 'true');
  const step = at < 0 ? '' : all[at].dataset.step;
  const late = !(step === 'scene' || step === 'link');
  lesson.classList.toggle('late', late);
  if ($('stage')) $('stage').hidden = late;
  all.forEach((b, i) => b.classList.toggle('past', i < at));
  const primary = document.querySelector('#step-actions .btn');
  if (primary) primary.dataset.next=step;
  const advance=lesson.querySelector('.sn-next');
  advance.hidden = late || !primary;
  const caption=step==='scene'?'看懂了，下一步':'下一步';
  if(advance.firstChild?.nodeType===3 && advance.firstChild.nodeValue!==caption)advance.firstChild.nodeValue=caption;
  if (solidPending && !late && view === 'lesson') mountSolid();
  decorateFixes();
  if (!fresh && shownStep !== step) {
    const bar = lesson.querySelector('.steps'), top = $('top').offsetHeight, y = bar.getBoundingClientRect().top;
    if (view==='lesson' && (y < top || y > innerHeight * .72)) scrollTo(0, Math.max(0, scrollY + y - top - 24));
  }
  shownStep = step;
  const active = document.activeElement, fixes = $('fixes');
  if (fresh && fixes?.contains(active)) active.scrollIntoView({ block: active === fixes ? 'start' : 'center' });
  if (view === 'lesson') pickError();
}

/* 错因区默认收起；凡是原版要跳到错因的操作，先展开再跳 */
function openFixes(on) { document.body.classList.toggle('sn-fixes-open', on); decorateFixes(); }
function decorateFixes() {
  const title = $('fixes-title');
  if (!title) return;
  const open = document.body.classList.contains('sn-fixes-open');
  let b = title.querySelector('button');
  if (!b) {
    b = h('button', { type: 'button', onclick: () => openFixes(!document.body.classList.contains('sn-fixes-open')) }, title.textContent);
    title.replaceChildren(b);
  }
  if (b.getAttribute('aria-expanded') !== String(open)) b.setAttribute('aria-expanded', String(open));
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('button,a');
  if (!b) return;
  if ((b.closest('#practice') && /错因/.test(b.textContent)) || b.closest('#trip') || b.closest('.repair') || (b.closest('#modes') && b.dataset.k === 'weak')) openFixes(true);
}, true);

/* ---------- 第一课：相框 ---------- */
function frameDemo(stage, axis) {
  const W = 20, MAX = W / 2, START = 3;
  let x = START;
  const pct = v => v / W * 100 + '%';
  const masks = ['left', 'right'].map(n => h('div', { class: 'sn-mask ' + n }, h('span')));
  const grips = ['左侧边宽，单位厘米', '右侧边宽，单位厘米'].map(label => h('button', { type: 'button', class: 'sn-grip', role: 'slider', 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': MAX, 'aria-orientation': 'horizontal' },
    s('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, s('path', { d: 'M8 7l-5 5 5 5M16 7l5 5-5 5M3 12h18' }))));
  const seen = h('span', { class: 'sn-seen' });
  const ruler = h('div', { class: 'sn-ruler', 'aria-hidden': 'true' }, seen, Array.from({ length: W + 1 }, (_, i) => h('i', { class: i % 5 ? '' : 'big', style: 'left:' + pct(i) }, i % 5 ? '' : h('b', {}, i))));
  const photo = h('div', { class: 'sn-photo' }, h('div', { class: 'sn-photo-in' }, masks), grips);
  const sum = h('p', { class: 'sn-sum' }), note = h('p', { class: 'sn-note', role: 'status' });
  stage.classList.add('sn-frame');
  stage.replaceChildren(ruler, photo, h('div', { class: 'sn-frame-foot' }, h('button', { type: 'button', class: 'sn-reset', onclick: () => put(START) }, icon('reset'), '重置'), sum, note));
  const line = numberLine(axis, MAX);
  const allow=h('input',{type:'checkbox',onchange:()=>put(x)});
  const axisAction=(label,n)=>h('button',{type:'button',class:'text-btn',onclick:()=>put(n)},label);
  axis.prepend(h('div',{class:'axis-controls'},h('label',{},allow,'允许没有边框'),axisAction('试试 x = 0',0),axisAction('试试 x = 10',MAX),axisAction('复位',START)));

  function put(v) {
    x = Math.min(MAX, Math.max(0, Math.round(v * 2) / 2));
    const see = W - 2 * x;
    masks.forEach(m => { m.style.width = pct(x); m.firstChild.textContent = x + ' cm'; m.classList.toggle('thin', x < 2.5); });
    grips[0].style.left = pct(x);
    grips[1].style.left = pct(W - x);
    seen.style.left = seen.style.right = pct(x);
    grips.forEach(g => { g.setAttribute('aria-valuenow', x); g.setAttribute('aria-valuetext', '边宽 ' + x + ' 厘米，看得见 ' + see + ' 厘米'); });
    sum.replaceChildren('20 − 2 × ' + x + ' = ', h('b', {}, see + ' cm'));
    note.textContent = x === 0 ? (allow.checked?'允许没有边框，整张照片都看得见，0 可取。':'没有边框，和“挡住一段”不符，0 不取。') : x === MAX ? '两边碰到一起，什么也看不见，10 不取。' : '看得见的区间是 [' + x + ', ' + (W - x) + ']。';
    line(x,allow.checked);
  }
  grips.forEach((g, i) => {
    let on = false;
    g.addEventListener('pointerdown', e => { on = true; g.setPointerCapture(e.pointerId); g.focus({ preventScroll: true }); e.preventDefault(); });
    g.addEventListener('pointermove', e => {
      if (!on) return;
      const r = photo.getBoundingClientRect(), v = (e.clientX - r.left) / r.width * W;
      put(i ? W - v : v);
    });
    ['pointerup', 'pointercancel'].forEach(n => g.addEventListener(n, () => { on = false; }));
    g.addEventListener('keydown', e => {
      const side = i ? -.5 : .5;
      const to = { ArrowRight: x + side, ArrowLeft: x - side, ArrowUp: x + .5, ArrowDown: x - .5, PageUp: x + 2, PageDown: x - 2, Home: 0, End: MAX }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      put(to);
    });
  });
  put(START);
}
function numberLine(box, MAX) {
  const A = v => 40 + (v + 2) / (MAX + 4) * 520, say = h('p');
  const row = (y, from, to, cls) => s('line', { x1: A(from), x2: A(to), y1: y, y2: y, class: cls });
  const open = (v, y) => s('circle', { cx: A(v), cy: y, r: 6 });
  const text = (x, y, t, anchor) => s('text', { x, y, 'text-anchor': anchor || 'start' }, t);
  const mark = s('path', { class: 'mark' });
  box.replaceChildren(
    s('svg', { viewBox: '0 0 600 206', role: 'img', 'aria-label': '条件一 x 大于 0，条件二 x 小于 10，共同部分是 0 到 10，两端不取' },
      text(A(MAX + 2), 24, '有边框：x > 0', 'end'), row(38, 0, MAX + 2, 'limit'), open(0, 38),
      text(A(-2), 80, '看得见：20 − 2x > 0，即 x < 10'), row(94, -2, MAX, 'limit'), open(MAX, 94),
      text(A(MAX / 2), 140, '共同部分 0 < x < 10', 'middle'), row(158, -2, MAX + 2, 'axis'), row(158, 0, MAX, 'both'), open(0, 158), open(MAX, 158),
      [0, 5, 10].map(v => text(A(v), 200, v, 'middle')), mark),
    say);
  const axis=box.querySelector('svg'),labels=axis.querySelectorAll('text'),dots=axis.querySelectorAll('circle');
  return (x,allow=false) => {
    labels[0].textContent=allow?'可无边框：x ≥ 0':'有边框：x > 0';
    labels[2].textContent=allow?'共同部分 0 ≤ x < 10':'共同部分 0 < x < 10';
    axis.setAttribute('aria-label',allow?'共同部分包含零，不含十':'共同部分大于零且小于十');
    [dots[0],dots[2]].forEach(n=>n.classList.toggle('closed-end',allow));
    mark.setAttribute('d', 'M' + A(x) + ' 167l7 12h-14z');
    say.textContent = (x > 0 || allow) && x < MAX ? '现在 x = ' + x + '，两个条件都成立。' : '现在 x = ' + x + '，正好在端点上，不取。';
  };
}

/* ---------- 第 18 单元兜底：空心圆柱切片 ---------- */
function solidDemo(box) {
  const L = 6, GAP = 1.15, DEG = -14, ang = DEG * Math.PI / 180, ux = Math.cos(ang), uy = Math.sin(ang);
  let at = 3.5;
  const pic = s('svg', { viewBox: '0 -4 860 350', class: 'sn-solid', role: 'img', 'aria-label': '空心圆柱沿轴切开，亮色圆环是当前截面，外半径 2，内半径 1' });
  const slider = h('input', { type: 'range', min: 0, max: L, step: .1, value: at, 'aria-label': '切片位置' });
  const out = h('output'), info = h('p', { class: 'sn-solid-info' });
  const f = n => n.toFixed(1);
  /* 沿轴走 d：越远越小。a、b 是圆的投影椭圆的两个半轴 */
  const place = d => { const k = 1.14 - d * .036; return { x: 130 + d * 74 * ux, y: 226 + d * 74 * uy, a: 27 * k, b: 94 * k }; };
  function ellipse(p, q) {
    const a = p.a * q, b = p.b * q, dx = -b * Math.sin(ang), dy = b * Math.cos(ang);
    const top = f(p.x - dx) + ' ' + f(p.y - dy), bottom = f(p.x + dx) + ' ' + f(p.y + dy);
    const arc = (sweep, end) => 'A' + f(a) + ' ' + f(b) + ' ' + DEG + ' 0 ' + sweep + ' ' + end;
    return { top, bottom, arc, all: 'M' + top + arc(1, bottom) + arc(1, top) + 'Z' };
  }
  function ring(from, to, cls) {
    const p = place(from), q = place(to), fo = ellipse(p, 1), bo = ellipse(q, 1), fi = ellipse(p, .5), bi = ellipse(q, .5);
    return s('g', { class: cls },
      s('path', { class: 'back', d: bo.all + bi.all, 'fill-rule': 'evenodd' }),
      s('path', { class: 'inner', d: 'M' + fi.top + 'L' + bi.top + bi.arc(0, bi.bottom) + 'L' + fi.bottom + fi.arc(1, fi.top) + 'Z' }),
      s('path', { class: 'side', d: 'M' + fo.top + 'L' + bo.top + bo.arc(1, bo.bottom) + 'L' + fo.bottom + fo.arc(0, fo.top) + 'Z' }),
      s('path', { class: 'face', d: fo.all + fi.all, 'fill-rule': 'evenodd' }));
  }
  function draw() {
    const pieces = [];
    for (let i = 0; i < L; i++) {
      (at > i && at < i + 1 ? [[i, at], [at, i + 1]] : [[i, i + 1]]).forEach(([m, n]) => {
        const push = n <= at ? 0 : GAP;
        if (n - m >= .15) pieces.push({ d: m * 1.1 + push, el: ring(m * 1.1 + push, n * 1.1 - .14 + push, 'glass') });
      });
    }
    const cut = at * 1.1 + GAP / 2 - .1;
    pieces.push({ d: cut, el: ring(cut, cut + .09, 'cut') });
    pieces.sort((a, b) => b.d - a.d);
    const c = place(cut), start = place(-1.2), end = place(L * 1.1 + GAP + .9);
    const radius = (q, name, dir) => {
      const px = c.x + dir * c.b * q * Math.sin(ang), py = c.y - dir * c.b * q * Math.cos(ang);
      return [s('path', { class: 'radius', d: 'M' + f(c.x) + ' ' + f(c.y) + 'L' + f(px) + ' ' + f(py) }), s('circle', { cx: f(px), cy: f(py), r: 4 }), s('text', { x: f(dir > 0 ? px - 4 : px + 14), y: f(dir > 0 ? py - 12 : c.y + c.b + 20), 'text-anchor': 'middle' }, name)];
    };
    pic.replaceChildren(...[pieces.map(p => p.el),
      s('path', { class: 'axis', d: 'M' + f(start.x) + ' ' + f(start.y) + 'L' + f(end.x) + ' ' + f(end.y) }),
      s('text', { x: f(end.x + 12), y: f(end.y + 4) }, 'x'), radius(1, 'R = 2', 1), radius(.5, 'r = 1', -1)].flat(Infinity));
    out.textContent = 'x = ' + at.toFixed(1);
    info.replaceChildren('截面 S = π(2² − 1²) = ', h('b', {}, '3π'), h('br'), '左侧体积 V = 3π × ' + at.toFixed(1) + ' = ', h('b', {}, Math.round(at * 30) / 10 + 'π'));
    slider.setAttribute('aria-valuetext', '距左端 ' + at.toFixed(1) + '，左侧体积 ' + Math.round(at * 30) / 10 + 'π');
  }
  const put = v => { at = Math.min(L, Math.max(0, Math.round(v * 10) / 10)); slider.value = at; draw(); };
  slider.addEventListener('input', () => put(Number(slider.value)));
  let drag = null;
  pic.addEventListener('pointerdown', e => { drag = { x: e.clientX, at }; pic.setPointerCapture(e.pointerId); });
  pic.addEventListener('pointermove', e => { if (drag) put(drag.at + (e.clientX - drag.x) / pic.getBoundingClientRect().width * 860 / 79); });
  ['pointerup', 'pointercancel'].forEach(n => pic.addEventListener(n, () => { drag = null; }));
  box.append(pic, h('div', { class: 'sn-solid-foot' }, info, h('label', {}, '切片位置', slider, out)));
  draw();
}

/* ---------- 启动 ---------- */
const entryHash = ['exam','labs','computer'].includes(pageOf(location.hash)) ? location.hash : (pageOf(location.hash) ? '#/' + pageOf(location.hash) : '');
function init() {
  document.body.classList.add('sunny');
  $('shelf-open').hidden=true;
  const meta = document.querySelector('meta[name=theme-color]');
  if (meta) meta.content = '#ffffff';
  desk.after(page);
  renderHeader();
  const label = document.querySelector('label[for=search]');
  if (label) label.remove();
  chapters.setAttribute('aria-label', '课程目录');
  chapters.prepend(h('div', { class: 'sn-catalog-head' }, h('h2', {}, '课程目录'), $('modes'), h('button', { type: 'button', class: 'sn-close', onclick: closeCatalog }, '收起')), tabsBox, listBox);
  chapters.append($('resume'), $('subjects'));
  $('main').append(h('details', { class: 'sn-fold sn-notes', id: 'sn-notes' }, h('summary', {}, '知识点、先修与回补清单'), $('notes')));

  const watch = new MutationObserver(() => { refreshClass(); watch.takeRecords(); });
  watch.observe($('lesson'), { childList: true, subtree: true });
  new MutationObserver(() => {
    const hit = $('notes').querySelector('.topic.hit');
    if (!hit || document.querySelector('#study-modal[open]') || location.hash.startsWith('#/topic/')) return;
    $('sn-notes').open = true;
    requestAnimationFrame(() => hit.scrollIntoView({ block: 'center' }));
  }).observe($('notes'), { childList: true });
  let wasOpen = false;
  const catalogWatch = new MutationObserver(() => {
    const open = chapters.classList.contains('open'), b = $('sn-open-catalog');
    if (open && !wasOpen) renderCatalog();
    if (open === wasOpen) return;
    wasOpen = open;
    if (!b) return;
    b.setAttribute('aria-expanded', String(open));
    if (!open && view === 'lesson' && (document.activeElement === document.body || chapters.contains(document.activeElement))) b.focus({ preventScroll: true });
  });
  catalogWatch.observe(chapters, { attributes: true, attributeFilter: ['class'] });
  catalogWatch.observe($('chapter-list'), { childList: true });

  const skip = $('skip');
  if (skip) skip.addEventListener('click', e => { if (view !== 'lesson') { e.preventDefault(); e.stopImmediatePropagation(); page.querySelector('h1').focus(); } }, true);
  const nativeOpen = window.openLesson;
  window.openLesson = id => { const ok = nativeOpen(id); if (ok) setView('lesson'); return ok; };
  let reviewDirty=false;
  // 考试按北京时间排期，操作题和课堂沿用本机日历，跨日再刷新清单。
  const reviewStamp=()=>[new Date().toDateString(),window.ExamCore.today(),window.ExamCore.db.rev,window.ExamCore.alert()].join('|');
  let lastStamp=reviewStamp();
  const onReview=()=>view==='home'||view==='mistakes';
  function refreshReview(){
    if(!onReview()||lastStamp===reviewStamp())return;
    if(document.querySelector('dialog[open]')){reviewDirty=true;return}
    setView(view);
  }
  addEventListener('qike:view',()=>{if(onReview())lastStamp=reviewStamp()});
  addEventListener('focus',refreshReview);
  addEventListener('examgraded',refreshReview);
  setInterval(refreshReview,30000);
  addEventListener('qike:change',()=>{
    if(!onReview())return;
    if($('study-modal')?.open)reviewDirty=true;
    else if(!window.ExamCore.db.current)queueMicrotask(refreshReview);
  });
  $('study-modal')?.addEventListener('close',()=>{
    if(reviewDirty&&onReview()&&!$('study-modal').open)setView(view);
    reviewDirty=false;
  });
  addEventListener('storage', e => {
    if(view==='lesson'||view==='exam')return;
    if(!e.key||e.key.startsWith('qike128.revision4.')||(onReview()&&(e.key.startsWith('qike.paper.')||e.key===window.ExamCore.key))){
      if(onReview()&&$('study-modal')?.open)reviewDirty=true;
      else setView(view);
    }
  });

  addEventListener('qike:applied', () => { if (view !== 'lesson') setView(view); });
  if (/\/fixes$/.test(location.hash)) openFixes(true);
  if (entryHash) {
    history.replaceState(null, '', entryHash);
    const n = $('notice');
    if (/没有找到/.test(n.textContent)) n.textContent = '';
  }
  sync();
  refreshClass();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
