import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { E2_MINDMAPS_WEB_REVIEW } from "../assets/js/features/e2-mindmaps-web-review.js";

const ROOT = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, ROOT), "utf8");
const cards = [
  {"topicId":"review:html-meta-refresh","page":"notes/web-review.html","anchor":"html-meta-refresh","regionRule":"R2","svg":"assets/mindmaps/e2/web-review/review-html-meta-refresh.svg","marks":[],"thin":false,"disputed":false},
  {"topicId":"review:html-nested-lists","page":"notes/web-review.html","anchor":"html-nested-lists","regionRule":"R2","svg":"assets/mindmaps/e2/web-review/review-html-nested-lists.svg","marks":[],"thin":false,"disputed":false},
  {"topicId":"review:html-links-paths","page":"notes/web-review.html","anchor":"html-links-paths","regionRule":"R2","svg":"assets/mindmaps/e2/web-review/review-html-links-paths.svg","marks":[],"thin":false,"disputed":false},
  {"topicId":"review:html-table-structure","page":"notes/web-review.html","anchor":"html-table-structure","regionRule":"R2","svg":"assets/mindmaps/e2/web-review/review-html-table-structure.svg","marks":[],"thin":false,"disputed":false},
  {"topicId":"review:html-table-borders","page":"notes/web-review.html","anchor":"html-table-borders","regionRule":"R2","svg":"assets/mindmaps/e2/web-review/review-html-table-borders.svg","marks":[],"thin":false,"disputed":false},
  {"topicId":"review:css-syntax-stylesheets","page":"notes/web-review.html","anchor":"css-syntax-stylesheets","regionRule":"R2","svg":"assets/mindmaps/e2/web-review/review-css-syntax-stylesheets.svg","marks":[],"thin":false,"disputed":false},
  {"topicId":"review:css-pseudo-classes","page":"notes/web-review.html","anchor":"css-pseudo-classes","regionRule":"R2","svg":"assets/mindmaps/e2/web-review/review-css-pseudo-classes.svg","marks":[],"thin":false,"disputed":false},
  {"topicId":"review:css-text-formatting","page":"notes/web-review.html","anchor":"css-text-formatting","regionRule":"R2","svg":"assets/mindmaps/e2/web-review/review-css-text-formatting.svg","marks":[],"thin":false,"disputed":false},
  {"topicId":"review:css-alignment-layout","page":"notes/web-review.html","anchor":"css-alignment-layout","regionRule":"R2","svg":"assets/mindmaps/e2/web-review/review-css-alignment-layout.svg","marks":[],"thin":false,"disputed":false},
  {"topicId":"review:form-structure-ownership","page":"notes/web-review.html","anchor":"form-structure-ownership","regionRule":"R2","svg":"assets/mindmaps/e2/web-review/review-form-structure-ownership.svg","marks":[],"thin":false,"disputed":false},
  {"topicId":"review:form-label-name-id","page":"notes/web-review.html","anchor":"form-label-name-id","regionRule":"R2","svg":"assets/mindmaps/e2/web-review/review-form-label-name-id.svg","marks":[],"thin":false,"disputed":false},
  {"topicId":"review:form-select-optgroup","page":"notes/web-review.html","anchor":"form-select-optgroup","regionRule":"R2","svg":"assets/mindmaps/e2/web-review/review-form-select-optgroup.svg","marks":[],"thin":false,"disputed":false},
  {"topicId":"review:form-input-controls","page":"notes/web-review.html","anchor":"form-input-controls","regionRule":"R2","svg":"assets/mindmaps/e2/web-review/review-form-input-controls.svg","marks":[],"thin":false,"disputed":false},
  {"topicId":"review:form-submit-buttons","page":"notes/web-review.html","anchor":"form-submit-buttons","regionRule":"R2","svg":"assets/mindmaps/e2/web-review/review-form-submit-buttons.svg","marks":[],"thin":false,"disputed":false},
  {"topicId":"web.class.css","page":"notes/web.html","anchor":"css-pseudo","regionRule":"R3","svg":"assets/mindmaps/e2/web-review/web.class.css.svg","marks":[],"thin":false,"disputed":false},
  {"topicId":"web.class.text","page":"notes/web.html","anchor":"text","regionRule":"R3","svg":"assets/mindmaps/e2/web-review/web.class.text.svg","marks":[],"thin":false,"disputed":false},
  {"topicId":"web.class.selectors","page":"notes/web.html","anchor":"selectors","regionRule":"R3","svg":"assets/mindmaps/e2/web-review/web.class.selectors.svg","marks":[],"thin":false,"disputed":false},
  {"topicId":"web.class.forms","page":"notes/web.html","anchor":"forms","regionRule":"R3","svg":"assets/mindmaps/e2/web-review/web.class.forms.svg","marks":[],"thin":false,"disputed":false},
  {"topicId":"web.class.widgets","page":"notes/web.html","anchor":"widgets","regionRule":"R3","svg":"assets/mindmaps/e2/web-review/web.class.widgets.svg","marks":[],"thin":false,"disputed":false},
];

const DIR = "assets/mindmaps/e2/web-review/";
const compact = (text) => text.replace(/\s+/gu, "");
const entities = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0",
  ensp: "\u2002", emsp: "\u2003", thinsp: "\u2009", ndash: "–", mdash: "—",
  lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", hellip: "…", middot: "·",
  times: "×", divide: "÷", copy: "©", reg: "®", le: "≤", ge: "≥", ne: "≠",
  rarr: "→", larr: "←", bull: "•", colon: ":", num: "#", sol: "/", equals: "=", grave: "`" };
function decode(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (whole, entity) => {
    if (entity.startsWith("#")) {
      const hex = entity[1]?.toLowerCase() === "x";
      const code = Number.parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10);
      return code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff)
        ? String.fromCodePoint(code) : "\ufffd";
    }
    return Object.hasOwn(entities, entity) ? entities[entity] : whole;
  });
}
const attr = (tag, name) => {
  const match = tag.match(new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "u"));
  return match ? decode(match[1] ?? match[2]) : null;
};
const hasClass = (tag, name) => (attr(tag, "class") || "").split(/\s+/u).includes(name);
const tags = /<!--[\s\S]*?-->|<\/?[a-z][\w:-]*(?:"[^"]*"|'[^']*'|[^'">])*?>/giu;
const tagName = (tag) => tag.match(/^<\/?([a-z][\w:-]*)/i)?.[1]?.toLowerCase();
const stripRaw = (html) => html.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/giu, " ");
const plain = (html) => decode(html.replace(tags, " "));
function removeVideoBlocks(html) {
  let start = -1;
  let depth = 0;
  let cursor = 0;
  let out = "";
  for (const match of html.matchAll(tags)) {
    const tag = match[0];
    if (tagName(tag) !== "details") continue;
    if (/^<\//u.test(tag)) {
      if (depth && --depth === 0) {
        out += html.slice(cursor, start) + " ";
        cursor = match.index + tag.length;
        start = -1;
      }
    } else if (depth) {
      depth++;
    } else if (hasClass(tag, "v1-videos")) {
      start = match.index;
      depth = 1;
    }
  }
  assert.equal(depth, 0, "未闭合的 v1-videos 块");
  return out + html.slice(cursor);
}
function sourceRegion(html, card) {
  const source = removeVideoBlocks(stripRaw(html));
  const sectionClass = card.regionRule === "R2" ? "review-topic" : "note-section";
  assert.ok(["R2", "R3"].includes(card.regionRule));
  const matches = [...source.matchAll(tags)];
  const sections = matches.filter((m) => /^<section\b/iu.test(m[0]) && hasClass(m[0], sectionClass));
  const index = sections.findIndex((m) => attr(m[0], "id") === card.anchor);
  assert.notEqual(index, -1, `${card.topicId}: 未找到取文锚点`);
  assert.equal(sections.filter((m) => attr(m[0], "id") === card.anchor).length, 1);
  const start = sections[index].index;
  const end = sections[index + 1]?.index ?? matches.find((m) => m.index > start && /^<\/main\s*>/iu.test(m[0]))?.index;
  assert.ok(Number.isInteger(end) && end > start, `${card.topicId}: 未找到取文终点`);
  const region = source.slice(start, end);
  const title = region.match(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1\s*>/iu);
  assert.ok(title, `${card.topicId}: 原稿无标题`);
  return { text: compact(plain(region)), title: compact(plain(title[2])) };
}
function textRows(fragment) {
  return [...fragment.matchAll(/<text\b([^>]*)>([\s\S]*?)<\/text>/gu)].map((match) => ({ attrs: match[1], text: decode(match[2]) }));
}
function inspectSvg(card) {
  const svg = read(card.svg);
  assert.ok(Buffer.byteLength(svg) <= 25000, `${card.topicId}: SVG 过大`);
  const opening = svg.match(/^<svg\b[^>]*>/u)?.[0];
  assert.ok(opening);
  assert.equal(attr(opening, "data-topic-id"), card.topicId);
  assert.equal(attr(opening, "data-source"), `${card.page}#${card.anchor}`);
  assert.equal(attr(opening, "role"), "img");
  assert.equal(attr(opening, "aria-labelledby"), "svg-title svg-desc");
  assert.ok(Number(attr(opening, "width")) > 0 && Number(attr(opening, "width")) <= 1000);
  assert.ok(Number(attr(opening, "height")) > 0);
  assert.equal(attr(opening, "viewBox"), `0 0 ${attr(opening, "width")} ${attr(opening, "height")}`);
  assert.match(svg, /<desc id="svg-desc">[^<]+<\/desc>/u);
  assert.doesNotMatch(svg, /\baria-label\s*=|<tspan\b|<script\b/iu);
  const groups = [...svg.matchAll(/<g\b([^>]*)>([\s\S]*?)<\/g>/gu)];
  assert.equal(groups.length, (svg.match(/<g\b/gu) || []).length);
  assert.equal(groups.length, (svg.match(/<\/g>/gu) || []).length);
  assert.ok(groups.length >= (card.thin ? 2 : 5) && groups.length <= (card.thin ? 4 : 40));
  const nodes = groups.map((group, index) => {
    const attrs = group[1];
    assert.equal(attr(attrs, "data-node"), String(index));
    const depth = attr(attrs, "data-depth");
    assert.match(depth, /^[0-2]$/u);
    assert.equal(index === 0, depth === "0");
    const rows = textRows(group[2]);
    assert.ok(rows.length > 0);
    assert.equal(rows.length, (group[2].match(/<text\b/gu) || []).length);
    assert.equal((group[2].match(/<rect\b/gu) || []).length, 1);
    assert.equal(group[2].replace(/<rect\b[^>]*\/>|<text\b[^>]*>[^<]*<\/text>/gu, "").trim(), "", `${card.topicId}: 节点组含非允许元素`);
    for (const row of rows) {
      assert.ok(compact(row.text), `${card.topicId}: 空节点行`);
      assert.equal(attr(row.attrs, "data-mark"), null);
      assert.ok(Number(attr(row.attrs, "font-size")) >= 16);
    }
    return compact(rows.map((row) => row.text).join(""));
  });
  const outside = svg.replace(/<g\b[^>]*>[\s\S]*?<\/g>/gu, "");
  const marks = textRows(outside);
  assert.equal(marks.length, (outside.match(/<text\b/gu) || []).length);
  assert.deepEqual(marks.map((mark) => mark.text), card.marks);
  for (const mark of marks) {
    assert.ok(compact(mark.text));
    assert.equal(attr(mark.attrs, "data-mark"), mark.text.startsWith("【存疑】") ? "disputed" : "thin");
  }
  assert.equal(textRows(svg).length, groups.reduce((n, group) => n + textRows(group[2]).length, 0) + marks.length);
  const title = svg.match(/<title id="svg-title">([^<]+)<\/title>/u);
  assert.ok(title);
  assert.equal(compact(decode(title[1])), nodes[0] + "·思维导图");
  assert.ok((outside.match(/<path\b/gu) || []).length >= nodes.length - 1);
  return nodes;
}

test("M4 数据键顺序、标记集合、SVG 文件集合与体积精确一致", () => {
  const ids = cards.map((card) => card.topicId);
  assert.equal(ids.length, 19);
  assert.deepEqual(Object.keys(E2_MINDMAPS_WEB_REVIEW), ids);
  assert.deepEqual(Object.keys(E2_MINDMAPS_WEB_REVIEW).filter((id) => E2_MINDMAPS_WEB_REVIEW[id].thin), []);
  assert.deepEqual(Object.keys(E2_MINDMAPS_WEB_REVIEW).filter((id) => E2_MINDMAPS_WEB_REVIEW[id].disputed), []);
  let bytes = 0;
  for (const card of cards) {
    assert.deepEqual(E2_MINDMAPS_WEB_REVIEW[card.topicId], { href: card.svg, thin: card.thin, disputed: card.disputed });
    assert.ok(existsSync(new URL(card.svg, ROOT)), card.svg);
    bytes += Buffer.byteLength(read(card.svg));
  }
  assert.deepEqual(readdirSync(new URL(DIR, ROOT)).filter((name) => name.endsWith(".svg")).sort(), cards.map((card) => card.svg.slice(DIR.length)).sort());
  assert.ok(bytes <= 300000);
});

test("M4 所有 SVG 的根节点、节点结构、标记和无障碍属性符合规格", () => {
  for (const card of cards) inspectSvg(card);
});

test("M4 R2/R3 取文排除视频、脚本和样式，并保持反转义顺序", () => {
  for (const [regionRule, cls] of [["R2", "review-topic"], ["R3", "note-section"]]) {
    const html = `<main><section class="${cls}" id="first"><h3>A &lt;table&gt;</h3><details class="v1-videos"><summary>视频</summary><details>内嵌</details></details><p>正文 &amp; &#x4e2d;</p><style>.x{}</style><script>ignored()</script></section><section id="last" class="${cls}"><h2>末节</h2><p>保留 &amp;lt;</p></section></main><footer>不保留</footer>`;
    assert.deepEqual(sourceRegion(html, { regionRule, anchor: "first", topicId: "test" }), { text: "A<table>正文&中", title: "A<table>" });
    assert.deepEqual(sourceRegion(html, { regionRule, anchor: "last", topicId: "test" }), { text: "末节保留&lt;", title: "末节" });
  }
});

test("M4 真实 HTML 原稿逐节点匹配（含 R2 和 R3）", () => {
  for (const card of cards) {
    const region = sourceRegion(read(card.page), card);
    const nodes = inspectSvg(card);
    assert.equal(nodes[0], region.title, `${card.topicId}: 根节点不是原稿第一个标题`);
    for (const node of nodes) {
      assert.ok(region.text.includes(node), `${card.topicId}: 原稿中没有节点 ${node}`);
    }
  }
});
