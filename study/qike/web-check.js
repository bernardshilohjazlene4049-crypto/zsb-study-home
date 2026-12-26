/* 网页手写题检查。window.WebCheck.inspect(q, source)：在无脚本 sandbox 中按真实 DOM 和排版检查。
   学生原稿只进入惰性 template；挂到隐藏页面的是按白名单重建的节点和样式。 */
(function (root) {
'use strict';
const LIMIT = 8000;
const FORM = [{ page: 'search.html', text: '书名', key: 'book', sample: '红楼梦' }, { page: 'find.html', text: '课程', key: 'course', sample: '数据库' }];
const LAYOUT = [{ at: 640, narrow: 1 }, { at: 600, narrow: 2 }];
const labelsOf = q => {
  if (q.g === 'wform') {
    const c = FORM[q.side];
    return ['用 GET 提交到 ' + c.page, '“' + c.text + '”标签能激活文本框', '文本框必填，键为 ' + c.key, '“只看可用”复选框为 available=1', '“查找”按钮和提交内容正确'];
  }
  const c = LAYOUT[q.side];
  return ['三张卡片都有标题和说明', '宽屏为等宽三列', '不超过 ' + c.at + 'px 时为' + (c.narrow === 1 ? '单列' : '两列'), '间距 12px、内边距 16px、圆角 14px', '四种宽度都不溢出、不遮挡'];
};

/* ---------- 白名单重建 ---------- */
/* 表单中名为 method、childNodes 的控件会盖住同名属性，所以一律用原型上的方法读取。 */
const getter = (P, k) => { const f = Object.getOwnPropertyDescriptor(P, k).get; return o => f.call(o); };
const nodeType = getter(Node.prototype, 'nodeType'), first = getter(Node.prototype, 'firstChild'), next = getter(Node.prototype, 'nextSibling');
const textOf = getter(Node.prototype, 'textContent'), nameOf = getter(Element.prototype, 'localName'), nsOf = getter(Element.prototype, 'namespaceURI');
const styleOf = getter(HTMLElement.prototype, 'style');
const attr = (e, k) => Element.prototype.getAttribute.call(e, k);
const TAGS = new Set(('section article div main header footer nav aside h1 h2 h3 h4 h5 h6 hgroup p span strong em b i u s small mark code pre br hr ul ol li dl dt dd ' +
  'figure figcaption blockquote a table caption thead tbody tfoot tr th td form label input button fieldset legend select option optgroup textarea output search').split(' '));
const QUIET = new Set(['title', 'meta']);
const ATTRS = ('id class for type value required checked disabled readonly placeholder min max minlength maxlength pattern step size rows cols multiple selected ' +
  'form formmethod formnovalidate novalidate method hidden lang dir title role colspan rowspan start').split(' ');
const PAGE = /^(?:\.\/)?[\w-]+\.html$/;
const BAD_CSS = /url\s*\(|image-set\s*\(|image\s*\(|cross-fade\s*\(|src\s*\(|element\s*\(|expression\s*\(|@import|\\/i;
const is = (o, k) => typeof root[k] === 'function' && o instanceof root[k];

function cleanStyle(style, dropped) {
  /* 动画和过渡会让测量时的位置不确定。 */
  [...style].forEach(k => { if (/^(-webkit-)?(animation|transition)|^behavior$/.test(k)) style.removeProperty(k); });
  ['animation', 'transition'].forEach(k => style.removeProperty(k));
  [...style].forEach(k => { if (BAD_CSS.test(style.getPropertyValue(k))) { style.removeProperty(k); dropped.add('CSS 外部资源或转义'); } });
  if (!BAD_CSS.test(style.cssText)) return style.cssText;
  dropped.add('CSS 外部资源或转义');
  return '';
}
function cleanRules(rules, dropped) {
  return [...rules].map(r => {
    const inner = () => r.cssRules ? cleanRules(r.cssRules, dropped) : '';
    if (is(r, 'CSSStyleRule')) return BAD_CSS.test(r.selectorText) ? '' : r.selectorText + ' { ' + cleanStyle(r.style, dropped) + ' ' + inner() + ' }';
    if (is(r, 'CSSNestedDeclarations')) return cleanStyle(r.style, dropped);
    if (is(r, 'CSSMediaRule')) return '@media ' + r.media.mediaText + ' { ' + inner() + ' }';
    if (is(r, 'CSSSupportsRule')) return BAD_CSS.test(r.conditionText) ? '' : '@supports ' + r.conditionText + ' { ' + inner() + ' }';
    if (is(r, 'CSSContainerRule')) return '@container ' + (r.containerName ? r.containerName + ' ' : '') + (r.containerQuery || r.conditionText) + ' { ' + inner() + ' }';
    if (is(r, 'CSSLayerBlockRule')) return '@layer ' + r.name + ' { ' + inner() + ' }';
    if (is(r, 'CSSLayerStatementRule')) return '@layer ' + r.nameList.join(', ') + ';';
    if (!is(r, 'CSSKeyframesRule')) dropped.add('不支持的 CSS 规则');
    return '';
  }).join('\n');
}
function cleanCss(text, media, dropped) {
  if (/@import/i.test(text)) dropped.add('@import');
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(text.replace(/@import[^;]*;?/gi, ''));
  const css = cleanRules(sheet.cssRules, dropped);
  if (!media) return css;
  const m = new CSSStyleSheet({ media }).media.mediaText;
  return m ? '@media ' + m + ' {\n' + css + '\n}' : css;
}
function rebuild(source, doc) {
  const box = document.createElement('template');
  box.innerHTML = source;
  const dropped = new Set(), css = [], out = doc.createDocumentFragment();
  const walk = (from, to) => {
    for (let n = first(from); n; n = next(n)) {
      if (nodeType(n) === 3) { to.append(doc.createTextNode(textOf(n))); continue; }
      if (nodeType(n) !== 1) continue;
      const tag = nameOf(n);
      if (nsOf(n) !== 'http://www.w3.org/1999/xhtml') { dropped.add('<' + tag + '>'); continue; }
      if (tag === 'style') { css.push(cleanCss(textOf(n), attr(n, 'media'), dropped)); continue; }
      if (!TAGS.has(tag)) { if (!QUIET.has(tag)) dropped.add('<' + tag + '>'); continue; }
      const e = doc.createElement(tag);
      ATTRS.forEach(k => { const v = attr(n, k); if (v !== null) e.setAttribute(k, v); });
      if (/^(file|image|password)$/i.test(attr(n, 'type') || '') && tag === 'input') { dropped.add('<input type=' + attr(n, 'type') + '>'); continue; }
      ['name', 'id'].forEach(k => { const v = attr(n, k); if (v !== null) e.setAttribute(k, v in HTMLFormElement.prototype ? 'x-' + v : v); });
      ['action', 'formaction'].forEach(k => { const v = attr(n, k); if (v !== null && PAGE.test(v.trim())) e.setAttribute(k, v.trim()); else if (v !== null) e.setAttribute('data-bad-' + k, ''); });
      if (attr(n, 'style') !== null) { const s = cleanStyle(styleOf(n), dropped); if (s) e.style.cssText = s; }
      to.append(e);
      walk(n, e);
    }
  };
  walk(box.content, out);
  return { out, css: css.join('\n'), dropped: [...dropped].slice(0, 6) };
}

/* ---------- 隔离页面 ---------- */
const wait = ms => new Promise(r => setTimeout(r, ms));
async function openFrame() {
  const frame = document.createElement('iframe');
  /* 只给同源，让本文件能读排版；不给脚本、表单、弹窗和导航权限。 */
  frame.setAttribute('sandbox', 'allow-same-origin');
  frame.setAttribute('referrerpolicy', 'no-referrer');
  frame.setAttribute('aria-hidden', 'true');
  frame.tabIndex = -1;
  const css = { all: 'initial', position: 'fixed', left: '-20000px', top: '0', width: '960px', height: '2400px', border: '0', 'max-width': 'none', 'max-height': 'none', 'min-width': '0', 'pointer-events': 'none' };
  Object.keys(css).forEach(k => frame.style.setProperty(k, css[k], 'important'));
  frame.srcdoc = '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; form-action \'none\'; base-uri \'none\'"></head><body></body></html>';
  return frame;
}
async function load(frame) {
  await new Promise((ok, no) => {
    const t = setTimeout(() => no(Error('检查页面没有准备好')), 3000);
    frame.addEventListener('load', () => { clearTimeout(t); ok(); }, { once: true });
    (document.body || document.documentElement).append(frame);
  });
  const doc = frame.contentDocument;
  if (!doc || !doc.body) throw Error('浏览器不允许读取检查页面');
  return doc;
}
async function resize(frame, w) {
  frame.style.setProperty('width', w + 'px', 'important');
  frame.style.setProperty('height', '2400px', 'important');
  const doc = frame.contentDocument, view = frame.contentWindow;
  for (let i = 0; view.innerWidth !== w; i++) { if (i > 40) throw Error('检查页面的宽度没有生效'); await wait(25); }
  const tall = Math.min(20000, Math.max(doc.documentElement.scrollHeight, doc.body.scrollHeight));
  if (tall > 2400) frame.style.setProperty('height', tall + 20 + 'px', 'important');
  void doc.body.offsetHeight;
}

/* ---------- 公用判断 ---------- */
const result = (ok, good, bad) => ({ ok: !!ok, detail: ok ? good : bad });
const squeeze = s => String(s || '').replace(/\s+/g, '');
const px = n => Math.round(n * 10) / 10 + 'px';
function seen(e, view) {
  if (![...e.getClientRects()].some(r => r.width > 0 && r.height > 0)) return false;
  if (view.getComputedStyle(e).visibility !== 'visible') return false;
  for (let x = e; x; x = x.parentElement) if (Number(view.getComputedStyle(x).opacity) < .05) return false;
  return true;
}

/* ---------- 表单 ---------- */
function labelText(l) {
  const c = l.cloneNode(true);
  c.querySelectorAll('input,select,textarea,button,output').forEach(x => x.remove());
  return squeeze(c.textContent).replace(/[（(][^（）()]*[）)]/g, '').replace(/[:：*]+$/, '').replace(/^\*/, '');
}
function checkForm(doc, view, c) {
  const forms = [...doc.querySelectorAll('form')];
  if (!forms.length) return Array(5).fill(0).map(() => result(false, '', '没有找到 form。请把输入框、复选框和按钮放进同一个 <form>。'));
  const best = forms.map(f => checkOne(f)).sort((a, b) => b.filter(x => x.ok).length - a.filter(x => x.ok).length)[0];
  return best;

  function checkOne(form) {
    const controls = [...doc.querySelectorAll('input,button,select,textarea')].filter(e => e.form === form);
    const clickable = e => seen(e, view) && view.getComputedStyle(e).pointerEvents !== 'none' && !e.matches(':disabled');
    const labelled = text => [...doc.querySelectorAll('label')].filter(l => labelText(l) === text);
    const isText = e => !!e && e.localName === 'input' && (e.type === 'text' || e.type === 'search');
    const page = (e, k) => (e.getAttribute(k) || '').replace(/^\.\//, '');

    const method = form.method, target = page(form, 'action');
    const one = result(method === 'get' && target === c.page, '会用 GET 提交到 ' + c.page + '。',
      method !== 'get' ? '现在的方式是 ' + method.toUpperCase() + '。请写 method="get"。'
        : form.hasAttribute('data-bad-action') ? 'action 不是同一文件夹中的网页。请写 action="' + c.page + '"。'
          : (target ? '现在提交到 ' + target : '没有写 action') + '。请写 action="' + c.page + '"。');

    const L = labelled(c.text), hit = L.find(l => isText(l.control) && l.control.form === form && !l.control.readOnly && clickable(l.control) && clickable(l));
    const two = result(hit, '点“' + c.text + '”可以进入文本框。',
      !L.length ? '没有找到文字为“' + c.text + '”的 label。'
        : !L.some(l => l.control) ? '标签没有连到控件。请让 label 的 for 与文本框的 id 完全相同，或把文本框放进 label。'
          : !L.some(l => isText(l.control) && l.control.form === form) ? '标签连到的不是这个表单中的单行文本框。请检查 for、id 和 type="text"。'
            : '标签或文本框被隐藏、禁用、设为只读，或不能点击。');

    const box = hit ? hit.control : controls.find(e => isText(e) && e.name === c.key) || controls.find(isText);
    let missing = false;
    if (box) { box.value = ''; missing = box.validity.valueMissing && !form.noValidate; }
    const three = result(box && box.name === c.key && missing, '键为 ' + c.key + '，不填写时会被拦下。',
      !box ? '没有找到可用的单行文本框。'
        : box.name !== c.key ? (box.name ? '现在的 name 是 ' + box.name : '文本框没有 name') + '。请写 name="' + c.key + '"。'
          : form.noValidate ? 'form 上有 novalidate，必填检查不会执行。请删掉它。'
            : '文本框为空时没有被拦下。请给它加 required，并确认没有禁用或只读。');

    const K = labelled('只看可用'), tick = K.find(l => l.control && l.control.type === 'checkbox' && l.control.form === form && clickable(l.control) && clickable(l));
    const check = tick && tick.control;
    let toggles = false;
    if (check) { const was = check.checked; check.click(); toggles = check.checked !== was; }
    const four = result(check && toggles && check.name === 'available' && check.value === '1', '点“只看可用”可以勾选，勾选后为 available=1。',
      !K.length ? '没有找到文字为“只看可用”的 label。'
        : !check ? '“只看可用”没有连到这个表单中可点的复选框。请检查 for、id 和 type="checkbox"。'
          : check.name !== 'available' ? '复选框的 name 应写成 available，现在是' + (check.name || '空的') + '。'
            : check.value !== '1' ? '复选框的 value 应写成 1，现在是 ' + check.value + '。' : '复选框不能切换。请检查是否被禁用。');

    const button = controls.find(e => e.type === 'submit' && squeeze(e.localName === 'input' ? e.value : e.textContent) === '查找' && clickable(e));
    let five;
    if (!button) five = result(false, '', '没有找到可点的“查找”提交按钮。请在这个 form 中写 <button type="submit">查找</button>。');
    else {
      const changed = button.hasAttribute('formaction') && page(button, 'formaction') !== c.page || button.hasAttribute('data-bad-formaction') ||
        button.hasAttribute('formmethod') && button.formMethod !== 'get';
      const pairs = on => {
        if (check) check.checked = on;
        if (box) box.value = c.sample;
        const valid = form.checkValidity(), a = [...new FormData(form)].map(x => [x[0], String(x[1])]);
        if (button.name) a.push([button.name, button.value]);
        return { valid, text: a.map(x => x.join('=')).sort().join('&') };
      };
      const off = pairs(false), on = pairs(true);
      const wantOff = c.key + '=' + c.sample, wantOn = ['available=1', wantOff].sort().join('&');
      five = result(!changed && !button.formNoValidate && !form.noValidate && off.valid && on.valid && off.text === wantOff && on.text === wantOn,
        '不勾选时为 ' + wantOff + '；勾选后多出 available=1。',
        changed ? '按钮改掉了表单的地址或方式。请删掉按钮上的 formaction 和 formmethod。'
          : button.formNoValidate || form.noValidate ? '提交时会跳过必填检查。请删掉 novalidate 或 formnovalidate。'
            : !off.valid || !on.valid ? '填好“' + c.sample + '”后仍不能提交。请检查是否有其他必填项或格式限制。'
              : '用“' + c.sample + '”试填：不勾选时为 ' + (off.text || '空') + '，勾选后为 ' + (on.text || '空') + '。应分别为 ' + wantOff + ' 和 ' + wantOn + '。请检查 name、value 和多余的控件。');
    }
    return [one, two, three, four, five];
  }
}

/* ---------- 排版 ---------- */
const NEAR = 1;
function texts(rootEl, doc) {
  const w = doc.createTreeWalker(rootEl, 4), out = [];
  while (w.nextNode()) {
    if (!w.currentNode.data.trim()) continue;
    const r = doc.createRange();
    r.selectNodeContents(w.currentNode);
    const rects = [...r.getClientRects()].filter(x => x.width > 0 && x.height > 0);
    out.push({ el: w.currentNode.parentElement, rects });
  }
  return out;
}
const cross = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > NEAR && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > NEAR;
function rowsOf(rects) {
  const rows = [];
  [...rects].sort((a, b) => a.top - b.top).forEach(r => {
    const row = rows.find(x => x.some(y => Math.min(r.bottom, y.bottom) - Math.max(r.top, y.top) > NEAR) && !x.some(y => cross(r, y)));
    if (row) row.push(r); else rows.push([r]);
  });
  rows.forEach(x => x.sort((a, b) => a.left - b.left));
  return rows;
}
const same = a => Math.max(...a) - Math.min(...a) <= NEAR;
function describe(rows) { return '每行 ' + rows.map(x => x.length).join('、') + ' 张，宽 ' + rows.flat().map(r => px(r.width)).join('、'); }

function measure(doc, view, width, cards) {
  const root = doc.documentElement, rects = cards.map(c => c.getBoundingClientRect()), all = cards.flatMap(c => texts(c, doc).map(t => Object.assign(t, { card: c })));
  const trouble = [];
  if (Math.max(root.scrollWidth, doc.body.scrollWidth) > width + NEAR) trouble.push('页面比屏幕宽 ' + px(Math.max(root.scrollWidth, doc.body.scrollWidth) - width));
  if (rects.some(r => r.left < -NEAR || r.right > width + NEAR)) trouble.push('卡片超出屏幕左右边界');
  if (all.some(t => t.rects.some(r => { const c = t.card.getBoundingClientRect(); return r.left < c.left - NEAR || r.right > c.right + NEAR || r.top < c.top - NEAR || r.bottom > c.bottom + NEAR; }))) trouble.push('文字超出卡片');
  const cut = t => {
    for (let e = t.el; e && e !== doc.body && e !== root; e = e.parentElement) {
      const s = view.getComputedStyle(e), b = e.getBoundingClientRect();
      if (s.overflowX !== 'visible' && t.rects.some(r => r.left < b.left - NEAR || r.right > b.right + NEAR)) return true;
      if (s.overflowY !== 'visible' && t.rects.some(r => r.top < b.top - NEAR || r.bottom > b.bottom + NEAR)) return true;
    }
    return false;
  };
  if (all.some(cut)) trouble.push('文字被裁掉');
  if (rects.some((a, i) => rects.some((b, j) => i < j && cross(a, b)))) trouble.push('卡片互相重叠');
  if (all.some((a, i) => all.some((b, j) => i < j && a.rects.some(x => b.rects.some(y => cross(x, y)))))) trouble.push('文字互相重叠');
  /* 再问浏览器：文字所在的点，最上层是不是这段文字。能发现浮层和伪元素遮挡。 */
  const covered = t => t.rects.some(r => [[r.left + 2, .5], [(r.left + r.right) / 2, .5], [r.right - 2, .5]].some(([x]) => {
    const y = (r.top + r.bottom) / 2;
    if (x < 0 || x >= width || y < 0 || y >= view.innerHeight) return false;
    const top = doc.elementFromPoint(x, y);
    return !top || !t.el.contains(top) && top !== t.el;
  }));
  if (all.some(covered)) trouble.push('文字被别的内容盖住');
  const styles = cards.map(c => view.getComputedStyle(c));
  const corner = ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius'], side = ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'];
  const is14 = v => v.split(' ').every(x => /px$/.test(x) && Math.abs(parseFloat(x) - 14) < .1);
  return { width, rects, rows: rowsOf(rects), trouble, visible: cards.every(c => seen(c, view)) && all.every(t => t.rects.length && seen(t.el, view)),
    padding: styles.every(s => side.every(k => Math.abs(parseFloat(s[k]) - 16) < .1)), radius: styles.every(s => corner.every(k => is14(s[k]))),
    paddings: side.map(k => styles[0][k]).join(' '), radii: corner.map(k => styles[0][k]).join(' ') };
}
async function checkLayout(frame, doc, view, c) {
  const S = doc.querySelectorAll('section.tiles');
  if (S.length !== 1) return Array(5).fill(0).map(() => result(false, '', S.length ? '找到 ' + S.length + ' 个 section.tiles，只能写一个。' : '没有找到 <section class="tiles">。请先写这个容器，再放三个 article。'));
  const cards = [...S[0].querySelectorAll('article')];
  if (!cards.length) return Array(5).fill(0).map(() => result(false, '', 'section.tiles 中没有 article。请放三个 article，每个写标题和一句说明。'));
  const heads = 'h1,h2,h3,h4,h5,h6';
  const lacking = cards.map((e, i) => {
    const H = [...e.querySelectorAll(heads)], rest = e.cloneNode(true);
    rest.querySelectorAll(heads).forEach(x => x.remove());
    return !H.some(x => squeeze(x.textContent)) ? '第 ' + (i + 1) + ' 张没有标题' : !squeeze(rest.textContent) ? '第 ' + (i + 1) + ' 张没有说明' : '';
  }).filter(Boolean);
  const M = [];
  for (const w of [375, c.at, c.at + 1, 960]) { await resize(frame, w); M.push(measure(doc, view, w, cards)); }
  const three = cards.length === 3, wide = M.slice(2), narrow = M.slice(0, 2), unseen = M.find(m => !m.visible);
  const flat = !cards.some(x => cards.some(y => x !== y && x.contains(y)));
  const one = result(three && flat && !lacking.length && !unseen, '三张卡片的标题和说明都能看到。',
    !three ? '现在有 ' + cards.length + ' 个 article，应为 3 个。' : !flat ? 'article 不能互相嵌套。' : lacking.length ? lacking.join('；') + '。请在 article 中写 h2 或 h3，再写一段 p。' : !unseen ? '' : unseen.width + 'px 时有标题或说明看不到。请检查 display、visibility、opacity 和尺寸。');

  const isWide = m => three && m.rows.length === 1 && same(m.rects.map(r => r.width)) && m.rects[0].width > 0;
  const badWide = wide.find(m => !isWide(m));
  const two = result(!badWide, (c.at + 1) + 'px 和 960px 时都是等宽三列。', badWide && badWide.width + 'px 时' + describe(badWide.rows) + '。应为一行 3 张，宽度相同。');

  const isNarrow = m => three && same(m.rects.map(r => r.width)) && m.rects[0].width > 0 && (c.narrow === 1 ? m.rows.length === 3 && same(m.rects.map(r => r.left))
    : m.rows.length === 2 && m.rows[0].length === 2 && (same([m.rows[1][0].left, m.rows[0][0].left]) || same([m.rows[1][0].left, m.rows[0][1].left])));
  const badNarrow = narrow.find(m => !isNarrow(m)), form = c.narrow === 1 ? '单列' : '两列';
  const threeR = result(!badNarrow, '375px 和 ' + c.at + 'px 时都是' + form + '。', badNarrow && badNarrow.width + 'px 时' + describe(badNarrow.rows) + '。应为等宽' + form + '，' + c.at + 'px 本身也算在内。');

  const gaps = { x: [], y: [] };
  M.forEach(m => m.rows.forEach((row, i) => {
    row.slice(1).forEach((r, j) => gaps.x.push([m.width, r.left - row[j].right]));
    if (i) gaps.y.push([m.width, Math.min(...row.map(r => r.top)) - Math.max(...m.rows[i - 1].map(r => r.bottom))]);
  }));
  const off = k => gaps[k].find(g => Math.abs(g[1] - 12) > .6), P = M.find(m => !m.padding), R = M.find(m => !m.radius), notes = [];
  [['x', '水平'], ['y', '垂直']].forEach(([k, name]) => { const g = off(k); if (g) notes.push(g[0] + 'px 时' + name + '间距为 ' + px(g[1]) + '，应为 12px'); else if (!gaps[k].length) notes.push('没有量到' + name + '间距，请先完成换列'); });
  if (P) notes.push('卡片内边距为 ' + P.paddings + '，四边都应为 16px');
  if (R) notes.push('卡片圆角为 ' + R.radii + '，四角都应为 14px');
  const four = result(!notes.length, '水平、垂直间距都是 12px，内边距 16px，圆角 14px。', notes.join('；') + '。');

  const bad = M.filter(m => m.trouble.length || !m.visible);
  const five = result(!bad.length, M.map(m => m.width).join('、') + 'px 都没有溢出或遮挡。', bad.map(m => m.width + 'px：' + (m.trouble.join('，') || '有内容看不到')).join('；') + '。请检查固定宽度、固定高度、负边距和定位。');
  return [one, two, threeR, four, five];
}

/* ---------- 入口 ---------- */
async function inspect(q, source) {
  if (!q || q.g !== 'wform' && q.g !== 'wlayout' || q.side !== 0 && q.side !== 1) throw new TypeError('q 应为 {g:"wform" 或 "wlayout", side:0 或 1}');
  const kind = q.g, side = q.side, labels = labelsOf({ g: kind, side });
  const all = detail => ({ items: labels.map(label => ({ label, ok: false, detail })) });
  if (typeof source !== 'string' || !source.trim()) return all('还没有代码。请先写 HTML 和 CSS。');
  if (source.length > LIMIT) return all('代码有 ' + source.length + ' 个字符，最多 ' + LIMIT + ' 个。请删去无关内容。');
  let frame = null;
  try {
    frame = await openFrame();
    const doc = await load(frame), view = frame.contentWindow;
    const made = rebuild(source, doc), style = doc.createElement('style');
    style.textContent = made.css;
    doc.head.append(style);
    if (kind === 'wlayout') { const own = doc.createElement('style'); own.textContent = '*,*::before,*::after{pointer-events:auto!important}'; doc.head.append(own); }
    doc.body.append(made.out);
    await resize(frame, 960);
    const items = kind === 'wform' ? checkForm(doc, view, FORM[side]) : await checkLayout(frame, doc, view, LAYOUT[side]);
    if (made.dropped.length) items[0].detail += '已忽略不允许的内容：' + made.dropped.join('、') + '。';
    return { items: items.map((x, i) => ({ label: labels[i], ok: x.ok, detail: x.detail })) };
  } catch (e) {
    return { ...all('这次没有检查完。代码没有改动，请再试一次。'), incomplete: true };
  } finally {
    if (frame) { try { frame.contentDocument.body.replaceChildren(); } catch (e) { /* 页面可能没有打开 */ } frame.remove(); }
  }
}
root.WebCheck = Object.freeze({ inspect });
})(window);
