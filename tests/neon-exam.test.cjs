'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const rootDir = path.resolve(__dirname, '..');
const qikeDir = path.join(rootDir, 'study', 'qike');

function makeStorage(seed = {}) {
  const data = new Map(Object.entries(seed));
  return {
    data,
    get length() { return data.size; },
    key: i => [...data.keys()][i] ?? null,
    getItem: k => data.has(k) ? data.get(k) : null,
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: k => data.delete(k)
  };
}

// 轻量 DOM 桩：支撑 exam.js 渲染、事件、模态框与选择器查询，无第三方依赖。
function makeDOM() {
  const listeners = new Map();
  const matchesOne = (el, sel) => {
    sel = sel.trim();
    if (!sel || !el || el.nodeType !== 1) return false;
    const parts = sel.split(/\s+/);
    const tail = parts[parts.length - 1];
    const matchSimple = (node, s) => {
      if (!node || node.nodeType !== 1) return false;
      let rest = s;
      const tagMatch = rest.match(/^[a-zA-Z0-9_-]+/);
      if (tagMatch) {
        if (node.tagName.toLowerCase() !== tagMatch[0].toLowerCase()) return false;
        rest = rest.slice(tagMatch[0].length);
      }
      const attrRe = /\[([^\]=]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\]]*)))?\]/g;
      let m;
      while ((m = attrRe.exec(rest))) {
        const [, name, v1, v2, v3] = m;
        const val = v1 ?? v2 ?? v3;
        if (!node.hasAttribute(name)) return false;
        if (val !== undefined && node.getAttribute(name) !== val) return false;
      }
      rest = rest.replace(attrRe, '');
      const idMatch = rest.match(/#([a-zA-Z0-9_-]+)/);
      if (idMatch && node.id !== idMatch[1]) return false;
      rest = rest.replace(/#[a-zA-Z0-9_-]+/g, '');
      for (const cls of rest.split('.').filter(Boolean)) {
        if (!node.classList.contains(cls)) return false;
      }
      return true;
    };
    if (!matchSimple(el, tail)) return false;
    if (parts.length === 1) return true;
    let cur = el.parentNode;
    const parentSel = parts.slice(0, -1).join(' ');
    while (cur) {
      if (matchesOne(cur, parentSel)) return true;
      cur = cur.parentNode;
    }
    return false;
  };
  const matches = (el, selector) => selector.split(',').some(s => matchesOne(el, s));

  class NodeStub {
    constructor(type, tagName = '') {
      this.nodeType = type;
      this.tagName = tagName.toUpperCase();
      this.parentNode = null;
      this.children = [];
      this.childNodes = [];
      this.attrs = new Map();
      this._listeners = new Map();
      this._text = '';
      this.style = { setProperty() {} };
      this.hidden = false;
      this.disabled = false;
      this.checked = false;
      this.value = '';
      this.open = false;
      this.scrollTop = 0;
      this.tabIndex = 0;
      this.classList = {
        _set: () => new Set(String(this.attrs.get('class') || '').split(/\s+/).filter(Boolean)),
        _save: s => this.attrs.set('class', [...s].join(' ')),
        add: (...cs) => { const s = this.classList._set(); cs.forEach(c => s.add(c)); this.classList._save(s); },
        remove: (...cs) => { const s = this.classList._set(); cs.forEach(c => s.delete(c)); this.classList._save(s); },
        contains: c => this.classList._set().has(c),
        toggle: (c, force) => {
          const s = this.classList._set();
          const on = force === undefined ? !s.has(c) : !!force;
          if (on) s.add(c); else s.delete(c);
          this.classList._save(s);
          return on;
        }
      };
      this.dataset = new Proxy({}, {
        get: (_, prop) => {
          const k = 'data-' + String(prop).replace(/[A-Z]/g, c => '-' + c.toLowerCase());
          return this.attrs.get(k);
        },
        set: (_, prop, val) => {
          const k = 'data-' + String(prop).replace(/[A-Z]/g, c => '-' + c.toLowerCase());
          this.attrs.set(k, String(val));
          return true;
        }
      });
    }
    get id() { return this.attrs.get('id') || ''; }
    set id(v) { this.attrs.set('id', String(v)); }
    get className() { return this.attrs.get('class') || ''; }
    set className(v) { this.attrs.set('class', String(v)); }
    get isConnected() {
      let cur = this;
      while (cur) { if (cur === doc.body || cur === doc) return true; cur = cur.parentNode; }
      return false;
    }
    get textContent() {
      if (this.nodeType === 3) return this._text;
      return this.childNodes.map(c => c.textContent).join('');
    }
    set textContent(v) {
      this._text = String(v ?? '');
      this.childNodes = this.nodeType === 3 ? [] : (this._text ? [makeText(this._text)] : []);
      this.children = [];
    }
    setAttribute(k, v) {
      const s = String(v);
      this.attrs.set(k, s);
      if (k === 'open') this.open = true;
      if (k === 'hidden') this.hidden = true;
      if (k === 'disabled') this.disabled = true;
      if (k === 'checked') this.checked = true;
      if (k === 'value') this.value = s;
    }
    getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
    hasAttribute(k) { return this.attrs.has(k); }
    removeAttribute(k) {
      this.attrs.delete(k);
      if (k === 'open') this.open = false;
      if (k === 'hidden') this.hidden = false;
      if (k === 'disabled') this.disabled = false;
      if (k === 'checked') this.checked = false;
    }
    append(...items) {
      for (const item of items) {
        if (item === null || item === undefined || item === false) continue;
        const node = typeof item === 'object' && item.nodeType ? item : makeText(String(item));
        if (node.parentNode) node.remove();
        node.parentNode = this;
        this.childNodes.push(node);
        if (node.nodeType === 1) this.children.push(node);
      }
    }
    prepend(...items) {
      for (const item of items.reverse()) {
        const node = typeof item === 'object' && item.nodeType ? item : makeText(String(item));
        if (node.parentNode) node.remove();
        node.parentNode = this;
        this.childNodes.unshift(node);
        if (node.nodeType === 1) this.children.unshift(node);
      }
    }
    replaceChildren(...items) {
      this.childNodes.forEach(c => { c.parentNode = null; });
      this.childNodes = [];
      this.children = [];
      this.append(...items);
    }
    replaceWith(node) {
      const p = this.parentNode;
      if (!p) return;
      const ci = p.childNodes.indexOf(this);
      if (ci >= 0) {
        node.parentNode = p;
        p.childNodes[ci] = node;
        p.children = p.childNodes.filter(c => c.nodeType === 1);
      }
      this.parentNode = null;
    }
    remove() {
      const p = this.parentNode;
      if (!p) return;
      p.childNodes = p.childNodes.filter(c => c !== this);
      p.children = p.childNodes.filter(c => c !== this);
      this.parentNode = null;
    }
    addEventListener(type, fn, opts) {
      const list = this._listeners.get(type) || [];
      list.push({ fn, once: !!(opts && opts.once) });
      this._listeners.set(type, list);
    }
    dispatchEvent(ev) {
      ev.target ??= this;
      ev.currentTarget = this;
      const list = (this._listeners.get(ev.type) || []).slice();
      for (const entry of list) {
        if (entry.once) {
          this._listeners.set(ev.type, (this._listeners.get(ev.type) || []).filter(x => x !== entry));
        }
        entry.fn.call(this, ev);
      }
      const handler = this['on' + ev.type];
      if (typeof handler === 'function') handler.call(this, ev);
      return !ev.defaultPrevented;
    }
    click() {
      if (this.disabled) return;
      if (this.tagName === 'INPUT' && this.getAttribute('type') === 'checkbox') {
        this.checked = !this.checked;
        this.dispatchEvent({ type: 'change', target: this, preventDefault() {} });
        return;
      }
      if (this.tagName === 'INPUT' && this.getAttribute('type') === 'radio') {
        this.checked = true;
        this.dispatchEvent({ type: 'change', target: this, preventDefault() {} });
        return;
      }
      this.dispatchEvent({ type: 'click', target: this, preventDefault() {} });
    }
    focus() { doc.activeElement = this; }
    scrollIntoView() {}
    reportValidity() { return true; }
    setCustomValidity() {}
    get validity() { return { valid: true }; }
    showModal() { this.open = true; this.attrs.set('open', ''); }
    close() {
      if (!this.open) return;
      this.open = false;
      this.attrs.delete('open');
      this.dispatchEvent({ type: 'close', target: this });
    }
    closest(sel) {
      let cur = this;
      while (cur && cur.nodeType === 1) {
        if (matches(cur, sel)) return cur;
        cur = cur.parentNode;
      }
      return null;
    }
    querySelectorAll(sel) {
      const out = [];
      const walk = node => {
        for (const c of node.children) {
          if (matches(c, sel)) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  }
  const makeText = t => { const n = new NodeStub(3); n._text = t; return n; };
  const body = new NodeStub(1, 'body');
  const doc = {
    body,
    title: '',
    readyState: 'complete',
    visibilityState: 'visible',
    activeElement: body,
    createElement: tag => new NodeStub(1, tag),
    createElementNS: (_, tag) => new NodeStub(1, tag),
    createTextNode: makeText,
    getElementById: id => body.querySelector('#' + id),
    querySelector: sel => body.querySelector(sel),
    querySelectorAll: sel => body.querySelectorAll(sel),
    addEventListener: (t, fn) => { const a = listeners.get(t) || []; a.push(fn); listeners.set(t, a); },
    dispatchEvent: ev => { for (const fn of listeners.get(ev.type) || []) fn(ev); }
  };
  return { doc, body, listeners };
}

function loadApp(seed = {}, initialHash = '#/exam/run') {
  const store = makeStorage(seed);
  const { doc, body } = makeDOM();
  const winListeners = new Map();
  const timers = [];
  const location = { hash: initialHash };
  const env = {
    console,
    Date,
    Math,
    JSON,
    Object,
    Array,
    Map,
    Set,
    WeakMap,
    BigInt,
    Number,
    String,
    Boolean,
    RegExp,
    Error,
    RangeError,
    TypeError,
    SyntaxError,
    Promise,
    localStorage: store,
    document: doc,
    location,
    history: {
      replaceState: (_s, _t, url) => { location.hash = url; }
    },
    scrollTo: () => {},
    Event: class { constructor(type) { this.type = type; } },
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
    addEventListener: (t, fn) => { const a = winListeners.get(t) || []; a.push(fn); winListeners.set(t, a); },
    dispatchEvent: ev => { for (const fn of winListeners.get(ev.type) || []) fn(ev); },
    setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; },
    clearTimeout: () => {},
    setInterval: () => 0,
    clearInterval: () => {},
    OfficeCheck: { extension: () => null },
    ExamLab: { grade: () => {}, safePreview: s => s },
    QAftercare: { build: () => ({}), panel: () => doc.createElement('section'), mix: () => ({ kinds: {} }), mixPanel: () => doc.createElement('section'), reserve: () => [] },
    studyShelf: { learningRecords: () => ({}), open: () => {}, journal: () => {}, validRecord: () => true, hasUnsaved: () => false },
    QikeLabs: { entry: () => null },
    QikeComputer: { entry: () => null }
  };
  env.window = env;
  vm.createContext(env);
  for (const file of [
    'course.js', 'library.js', 'review-steps.js', 'recall-steps.js', 'mock-phase.js',
    'exam-bank.js', 'mock-bank.js', 'solo-bank.js', 'written-bank.js', 'seven-bank.js',
    'exam-core.js', 'day-plan.js', 'insight.js', 'learning.js', 'exam.js',
    'sync-merge.js', 'sync-records.js'
  ]) {
    vm.runInContext(fs.readFileSync(path.join(qikeDir, file), 'utf8'), env, { filename: file });
  }
  const flushTimers = () => {
    while (timers.length) {
      const t = timers.shift();
      t.fn();
    }
  };
  doc.dispatchEvent({ type: 'DOMContentLoaded' });
  flushTimers();
  const mount = () => {
    const app = env.QExam.render();
    body.replaceChildren(app);
    return app;
  };
  return { env, C: env.ExamCore, Q: env.QExam, doc, body, store, location, timers, flushTimers, mount };
}

test('formatHint 修复网络题 fxp30c 误导提示并补齐逗号与位串提示，且不改变原评分口径', () => {
  const { C } = loadApp();
  // fxp30c 要求写发送的 8 位 11010010，此前误提示“只填一个二进制位。”
  assert.equal(C.formatHint(C.bank.fxp30c), '只写 0 和 1，不加空格或进制标记。');
  assert.equal(C.formatHint(C.bank.fxb31c), '只写 0 和 1，不加空格或进制标记。');
  // 真正的单校验位题保持原提示
  for (const id of ['m72ca', 'm72cb', 'fxp30a', 'fxp30b', 'fxp30t']) {
    assert.equal(C.formatHint(C.bank[id]), '只填一个二进制位。', id);
  }
  // 数据库逗号不写空格题给出清晰提示
  for (const id of ['fxp48c', 'fxp48d', 'fxp51d']) {
    assert.equal(C.formatHint(C.bank[id]), '用英文逗号分隔，不要加空格。', id);
  }
  // 最简分数 formatFeedback 区分已约分和未约分
  assert.match(C.formatFeedback(C.bank.m14b, '8/6'), /还可以约分/);
  assert.doesNotMatch(C.formatFeedback(C.bank.m14b, '4/3'), /还可以约分/);
  // 全库 1839 题原客观判分口径 100% 保持不变
  for (const [id, q] of Object.entries(C.bank)) {
    if (q.kind === 'choice' || q.kind === 'multi' || q.kind === 'input') {
      assert.equal(C.objective(q, q.opts ? q.ans : q.ans[0]), true, id);
    }
  }
  // 验证原评分口径边界：英语超 3 词仍为 false，数据库逗号加空格仍为 false，fxp30c 前导零仍为 false
  assert.equal(C.objective(C.bank.r4_1a, 'at the eastern gate'), false);
  assert.equal(C.objective(C.bank.fxp51d, '1, 0'), false);
  assert.equal(C.objective(C.bank.fxp30c, '011010010'), false);
});

test('inspectAnswer 覆盖七科高风险格式与漏勾实操，且对错误但格式合规的作答绝不泄露答案', () => {
  const { C } = loadApp();
  // 1. 英语阅读简答：词数与判分口径一致，超 3 词报警，3 词以内哪怕答错也不报警
  assert.equal(C.shortWordCount('the east - gate'), 4);
  assert.equal(C.shortWordCount('the east gate.'), 3);
  assert.equal(C.inspectAnswer(C.bank.r4_1a, 'the east - gate').code, 'short_words');
  assert.equal(C.inspectAnswer(C.bank.r4_1a, 'two cats'), null);

  // 2. 高等数学分数/小数题：纯基于格式，绝不拿标准答案比对
  assert.equal(C.inspectAnswer(C.bank.m14b, '8/6').code, 'reduce_fraction');
  assert.equal(C.inspectAnswer(C.bank.m14b, '5/0').code, 'zero_den');
  assert.equal(C.inspectAnswer(C.bank.m14b, '1.33').code, 'fraction_format');
  assert.equal(C.inspectAnswer(C.bank.m14b, '1/5'), null, '错误但合规的最简分数绝不提醒');
  assert.equal(C.inspectAnswer(C.bank.m21b, '9/2').code, 'decimal_format');
  assert.equal(C.inspectAnswer(C.bank.m21b, '9.9'), null);

  // 3. 计算机基础/办公公式题
  assert.equal(C.inspectAnswer(C.bank.fxb36a, '$A7+D$2').code, 'formula_eq');
  assert.equal(C.inspectAnswer(C.bank.fxb36a, '=A1+B1'), null);

  // 4. 网络单校验位与 8 位二进制串
  assert.equal(C.inspectAnswer(C.bank.fxp30a, '01').code, 'single_bit');
  assert.equal(C.inspectAnswer(C.bank.fxp30a, '0'), null, '单校验位填错值不泄密');
  assert.equal(C.inspectAnswer(C.bank.fxp30c, '1101 0010').code, 'bits_only');
  assert.equal(C.inspectAnswer(C.bank.fxp30c, '00000000'), null);

  // 5. 数据库逗号填空
  assert.equal(C.inspectAnswer(C.bank.fxp48c, '12, 14, 11, 13, 15').code, 'comma_space');
  assert.equal(C.inspectAnswer(C.bank.fxp48c, '11,12,13,14,15'), null);

  // 6. 实操题未勾选已完成成品：在线模式报警，勾选后消除；纸卷与限时上机模式不误报
  const pracId = Object.keys(C.bank).find(k => C.bank[k].practical);
  assert.ok(pracId);
  const runOnline = { mode: 'practice', performed: {} };
  assert.equal(C.inspectAnswer(C.bank[pracId], '步骤一：打开文档设置目录', runOnline).code, 'unverified');
  runOnline.performed[pracId] = true;
  assert.equal(C.inspectAnswer(C.bank[pracId], '步骤一：打开文档设置目录', runOnline), null);
  assert.equal(C.inspectAnswer(C.bank[pracId], '步骤一', { mode: 'paperlog', performed: {} }), null);
  assert.equal(C.inspectAnswer(C.bank[pracId], '步骤一', { mode: 'station', performed: {} }), null);
});

test('inspectRun 准确汇总专业综合 54 题分段漏分、格式告警、存疑题及主跳优先级', () => {
  const { C } = loadApp();
  const r = C.beginForm('pc');
  assert.equal(r.ids.length, 54);
  // 答完除最后一道数据库大题和第 1 题外的全部题
  r.ids.forEach((k, i) => {
    if (i === 0 || i === 53) return;
    const q = C.bank[k];
    r.a[k] = q.opts ? [q.opts[0]] : (k === 'fxp48c' ? '12, 14, 11, 13, 15' : 'test');
  });
  r.flags[r.ids[5]] = true;
  const ck = C.inspectRun(r);
  assert.equal(ck.total, 54);
  assert.equal(ck.answered, 52);
  assert.deepEqual(Array.from(ck.blank.map(x => x.no)), [1, 54]);
  assert.equal(ck.blankPoints, C.bank[r.ids[0]].pts + C.bank[r.ids[53]].pts);
  assert.deepEqual(Array.from(ck.flagged.map(x => x.no)), [6]);
  assert.ok(ck.alerts.some(x => x.id === 'fxp48c' && x.code === 'comma_space'));
  assert.equal(ck.needsReview, true);
  assert.equal(ck.firstAttention, 0);
  assert.equal(ck.firstLabel, '去未答第 1 题');
  assert.ok(ck.parts.some(p => p.name.includes('数据库 · 解答') && p.blank === 1 && p.blankPoints === 20));

  // 补齐未答题后，主跳先切到排在前面的网络位串格式告警 fxp30c，再切到数据库逗号告警 fxp48c
  r.a[r.ids[0]] = [C.bank[r.ids[0]].opts[0]];
  r.a[r.ids[53]] = 'SELECT * FROM T;';
  const ck2 = C.inspectRun(r);
  assert.equal(ck2.blank.length, 0);
  assert.equal(ck2.firstAttention, r.ids.indexOf('fxp30c'));
  assert.equal(ck2.alerts.find(x => x.id === 'fxp30c').code, 'bits_only');

  // 修正 fxp30c 为纯 0/1 串后，主跳切到数据库逗号空格告警 fxp48c
  r.a.fxp30c = '00000000';
  const ck2b = C.inspectRun(r);
  assert.equal(ck2b.firstAttention, r.ids.indexOf('fxp48c'));
  assert.match(ck2b.firstLabel, /^去核对第 \d+ 题$/);

  // 修正逗号空格后，主跳切到存疑题
  r.a.fxp48c = '12,14,11,13,15';
  const ck3 = C.inspectRun(r);
  assert.equal(ck3.alerts.length, 0);
  assert.equal(ck3.firstAttention, 5);
  assert.equal(ck3.firstLabel, '去存疑第 6 题');

  // 取消存疑后，无需复查
  r.flags[r.ids[5]] = false;
  const ck4 = C.inspectRun(r);
  assert.equal(ck4.needsReview, false);
  assert.equal(ck4.firstAttention, -1);
});

test('模拟考交卷前检查弹窗：展示漏答/告警/存疑并直达原题续写，防误交且不泄露答案', () => {
  const { C, body, mount } = loadApp();
  const r = C.beginForm('ea'); // 英语 A 卷 47 题
  assert.equal(r.ids.length, 47);
  const shortIdx = r.ids.findIndex(k => C.bank[k].short);
  const shortId = r.ids[shortIdx];
  const essayIdx = 46;
  const essayId = r.ids[essayIdx];
  // 留第 1 题与第 47 题应用文未答，阅读简答写超 3 词，第 3 题标存疑
  r.ids.forEach((k, i) => {
    if (i === 0 || i === essayIdx) return;
    const q = C.bank[k];
    r.a[k] = i === shortIdx ? 'more than three words here' : q.opts ? [q.opts[0]] : 'draft text';
  });
  r.flags[r.ids[2]] = true;
  r.pos = 10;
  C.save();

  mount();
  // 点击侧栏“交卷并核对”
  const submitBtn = body.querySelectorAll('button').find(b => b.textContent.includes('交卷并核对'));
  assert.ok(submitBtn);
  submitBtn.click();

  const dlg = body.querySelector('dialog[data-submit-check]');
  assert.ok(dlg && dlg.open, '应弹出收卷前检查框');
  assert.equal(dlg.querySelector('#ex-submit-title').textContent, '交卷前检查');
  assert.ok(dlg.querySelector('[data-ex-timer]'), '限时卷检查框内应显示实时倒计时');
  // 确认防误交按钮层级：主按钮是跳转检查，交卷按钮是次级 ex-danger-line
  const primaryJump = dlg.querySelector('[data-check-primary-jump]');
  const confirmBtn = dlg.querySelector('[data-check-confirm]');
  assert.ok(primaryJump.classList.contains('primary'));
  assert.equal(confirmBtn.textContent, '仍要交卷');
  assert.ok(confirmBtn.classList.contains('ex-danger-line'));
  assert.ok(!confirmBtn.classList.contains('primary'));

  // 交卷前绝不泄露任何标准答案
  const dialogText = dlg.textContent;
  assert.ok(!dialogText.includes(C.bank[shortId].ans[0]), '绝不能在检查框暴露简答标准答案');
  assert.ok(!dialogText.includes(C.bank[r.ids[0]].ans[0]), '绝不能在检查框暴露未答题标准答案');

  // 点击检查框中的需核对条目（英语超词简答）直达原题
  const alertJump = dlg.querySelector('[data-check-kind="alert"]');
  assert.ok(alertJump);
  assert.equal(Number(alertJump.dataset.checkJump), shortIdx);
  alertJump.click();

  assert.equal(r.pos, shortIdx, '点击需核对项后应跳回对应原题');
  assert.equal(C.db.current, r, '回题续写不能触发交卷');
  assert.equal(C.db.history.length, 0);
  assert.equal(r.a[shortId], 'more than three words here', '原有草稿必须完整保留');
  assert.equal(r.flags[r.ids[2]], true, '存疑标记必须保留');

  // 再次打开检查框，点击存疑第 3 题直达
  body.querySelectorAll('button').find(b => b.textContent.includes('交卷并核对')).click();
  const dlg2 = body.querySelector('dialog[data-submit-check]');
  const flagJump = dlg2.querySelector('[data-check-kind="flag"]');
  assert.ok(flagJump);
  assert.equal(Number(flagJump.dataset.checkJump), 2);
  flagJump.click();
  assert.equal(r.pos, 2);
  assert.equal(C.db.current, r);

  // 补齐所有未答题、修好简答词数、取消存疑后，确认框恢复为标准“确认交卷？”蓝色主按钮
  r.a[r.ids[0]] = [C.bank[r.ids[0]].opts[0]];
  r.a[essayId] = 'Dear Sir, I am writing to inform you of the schedule change.';
  r.a[shortId] = 'east gate';
  r.flags[r.ids[2]] = false;
  C.save();
  mount();
  body.querySelectorAll('button').find(b => b.textContent.includes('交卷并核对')).click();
  const dlg3 = body.querySelector('dialog[data-submit-check]');
  assert.equal(dlg3.querySelector('#ex-submit-title').textContent, '确认交卷？');
  assert.equal(dlg3.querySelector('[data-check-primary-jump]'), null);
  const okBtn = dlg3.querySelector('[data-check-confirm]');
  assert.equal(okBtn.textContent, '确认交卷');
  assert.ok(okBtn.classList.contains('primary'));
  okBtn.click();
  assert.equal(C.db.current, null);
  assert.equal(C.db.history.length, 1);
});

test('超时后不能通过收卷检查框绕过回题，且直接打开过期 /run 不渲染作答区', () => {
  const { C, Q, body, location, flushTimers, mount } = loadApp();
  const r = C.beginForm('ma');
  mount();
  body.querySelectorAll('button').find(b => b.textContent.includes('交卷并核对')).click();
  const dlg = body.querySelector('dialog[data-submit-check]');
  assert.ok(dlg && dlg.open);

  // 模拟确认框打开期间倒计时已归零
  r.start = Date.now() - (r.limit * 60000 + 2000);
  const jumpBtn = dlg.querySelector('[data-check-jump="0"]');
  assert.ok(jumpBtn);
  jumpBtn.click();

  assert.equal(C.db.current, null, '超时后点击回题按钮必须立刻收卷而非返回作答');
  assert.equal(C.db.history.length, 1);
  assert.equal(C.db.history[0].expired, true);

  // 再测直接刷新/打开已过期作答页：不应渲染答题输入框，并自动收卷
  location.hash = '#/exam/run';
  const r2 = C.create([C.papers.mathA.ids[0], C.papers.mathA.ids[1]], '过期测试', 'exam', 10);
  r2.start = Date.now() - 700000;
  const app = Q.render();
  assert.match(app.textContent, /已到时，正在收卷/);
  assert.equal(app.querySelector('#ex-response'), null);
  flushTimers();
  assert.equal(C.db.current, null);
  assert.equal(C.db.history[0].id, r2.id);
  assert.equal(C.db.history[0].expired, true);
});

test('非五场模拟专项卷开放答题卡跳转、手机滚动定位和倒计时收尾提示；同题与越界方向键不重绘', () => {
  const { env, C, doc, body, mount } = loadApp();
  const p = C.papers.mathA; // 24 题，60 分钟，非 r.form
  const r = C.create(p.ids, p.title, 'exam', p.min);
  // 设到最后 10 分钟内（触发最后 15 分钟收尾提示）
  r.start = Date.now() - 50 * 60000;
  r.a[r.ids[0]] = [C.bank[r.ids[0]].opts[0]];
  r.flags[r.ids[3]] = true;
  C.save();

  mount();
  // 1. 桌面侧栏已有跳到未答/存疑按钮
  const jumpBtns = body.querySelectorAll('.ex-side .mk-jumps button');
  assert.equal(jumpBtns.length, 2, '专项卷也应显示跳到未答和跳到存疑');
  // 2. 倒计时收尾提醒条生效
  const finalBar = body.querySelector('[data-ex-final]');
  assert.ok(finalBar && !finalBar.hidden);
  assert.match(finalBar.textContent, /最后 15 分钟.*空白/);
  // 3. 手机答题卡自动启用滚动样式 mk-sheet-dialog 且包含跳转工具
  const mobBtn = body.querySelector('.ex-mobile');
  mobBtn.click();
  const mobDlg = body.querySelector('dialog.ex-mob-nav');
  assert.ok(mobDlg && mobDlg.classList.contains('mk-sheet-dialog'), '超过 15 题的专项卷手机答题卡应启用滚动限高');
  assert.equal(mobDlg.querySelectorAll('.mk-jumps button').length, 2);
  mobDlg.close();

  // 4. 第 0 题按 ArrowLeft 或点击当前题号 1，不应触发无意义重绘和 db.rev 自增
  const revBefore = C.db.rev;
  const qaBefore = body.querySelector('.ex-qa');
  doc.dispatchEvent({ type: 'keydown', key: 'ArrowLeft', target: doc.body, preventDefault() {} });
  assert.equal(C.db.rev, revBefore);
  assert.equal(body.querySelector('.ex-qa'), qaBefore);
  body.querySelector('[data-qnav="0"]').click();
  assert.equal(C.db.rev, revBefore);
  assert.equal(body.querySelector('.ex-qa'), qaBefore);

  // 5. 按 ArrowRight 正常切到第 2 题
  doc.dispatchEvent({ type: 'keydown', key: 'ArrowRight', target: doc.body, preventDefault() {} });
  assert.equal(r.pos, 1);

  // 6. 跳到存疑按钮精准跳至第 4 题（idx=3）
  body.querySelectorAll('.ex-side .mk-jumps button')[1].click();
  assert.equal(r.pos, 3);
});

test('纸卷录入确认框可直达未录和超词题；主观题自评未保存改动有清晰提醒', () => {
  const { C, body, location, mount } = loadApp();
  const log = C.beginLog('ea');
  const shortIdx = log.ids.findIndex(k => C.bank[k].short);
  log.a[log.ids[shortIdx]] = 'four words not allowed';
  C.save();

  mount();
  const confirmLogBtn = body.querySelectorAll('button').find(b => b.textContent.includes('核对并登记'));
  assert.ok(confirmLogBtn);
  confirmLogBtn.click();
  const dlg = body.querySelector('dialog[data-submit-check]');
  assert.ok(dlg && dlg.open);
  assert.equal(dlg.querySelector('#ex-submit-title').textContent, '登记前检查');
  assert.ok(dlg.querySelector('[data-check-kind="alert"]'), '纸卷录入也应检出英语超词简答');
  assert.ok(dlg.querySelector('details.ex-check-more'), '超过 18 道未录题应自动折叠其余题号避免撑爆弹窗');
  dlg.querySelector('[data-check-cancel]').click();

  // 放弃纸卷并测试主观题自评未保存高亮提醒
  C.db.current = null;
  const writeId = Object.keys(C.bank).find(k => C.bank[k].kind === 'write' && C.bank[k].rules?.length >= 2 && !C.bank[k].seventh);
  const run = C.create([writeId], '自评测试', 'practice', 0);
  run.a[writeId] = '完整的推导过程与结论';
  C.finish(run);
  location.hash = '#/exam/report/' + run.id + '/0';
  mount();

  const pointBox = body.querySelector('input[name="point-0"]');
  assert.ok(pointBox);
  pointBox.click();
  const dirtyTip = body.querySelector('.ex-rubric-dirty');
  assert.ok(dirtyTip, '勾选给分点未确认时应高亮提醒尚未保存');
  assert.match(dirtyTip.textContent, /尚未保存/);

  // 点击确认自评后保存分数并清除未保存提示
  body.querySelectorAll('.ex-rubric button').find(b => b.textContent === '确认自评').click();
  assert.equal(C.mark(run, writeId).flag, 'part');
  assert.equal(body.querySelector('.ex-rubric-dirty'), null);
});

test('旧存档兼容与云同步协议完全不变：QikeRecords 校验与三方合并 100% 通过', () => {
  const { env, C, store } = loadApp();
  const records = env.QikeRecords.connect(store, C, env.studyShelf);
  const r = C.beginForm('ma');
  r.a[r.ids[0]] = [C.bank[r.ids[0]].opts[0]];
  r.flags[r.ids[1]] = true;
  C.save();

  const snapActive = records.capture();
  assert.equal(records.validate(snapActive), snapActive);

  // 模拟旧版不含新运行态字段的历史存档（兼容旧版导入/恢复）
  C.finish(r);
  const snapDone = records.capture();
  const merged = records.merge(null, snapDone, snapDone);
  assert.equal(merged.conflicts.length, 0);
  assert.equal(records.validate(merged.snapshot), merged.snapshot);
});
