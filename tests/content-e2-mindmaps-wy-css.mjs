import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { E2_MINDMAPS_WY_CSS } from "../assets/js/features/e2-mindmaps-wy-css.js";

const ROOT = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, ROOT), "utf8");
const CARDS = [
  {"id": "web.css.intro","page": "wy/css/intro.html","anchor": "","title": "CSS 简介","marks": [],"href": "assets/mindmaps/e2/wy-css/web.css.intro.svg"},
  {"id": "web.css.syntax","page": "wy/css/syntax.html","anchor": "","title": "CSS 语法","marks": [],"href": "assets/mindmaps/e2/wy-css/web.css.syntax.svg"},
  {"id": "web.css.selectors","page": "wy/css/selectors.html","anchor": "","title": "选择器","marks": [],"href": "assets/mindmaps/e2/wy-css/web.css.selectors.svg"},
  {"id": "web.css.howto","page": "wy/css/howto.html","anchor": "","title": "三种引入","marks": [],"href": "assets/mindmaps/e2/wy-css/web.css.howto.svg"},
  {"id": "web.css.colors","page": "wy/css/colors.html","anchor": "","title": "颜色","marks": [],"href": "assets/mindmaps/e2/wy-css/web.css.colors.svg"},
  {"id": "web.css.background","page": "wy/css/background.html","anchor": "","title": "背景","marks": [],"href": "assets/mindmaps/e2/wy-css/web.css.background.svg"},
  {"id": "web.css.text","page": "wy/css/text.html","anchor": "","title": "文本","marks": [],"href": "assets/mindmaps/e2/wy-css/web.css.text.svg"},
  {"id": "web.css.font","page": "wy/css/font.html","anchor": "","title": "字体","marks": [],"href": "assets/mindmaps/e2/wy-css/web.css.font.svg"},
  {"id": "web.css.link","page": "wy/css/link.html","anchor": "","title": "链接样式","marks": [],"href": "assets/mindmaps/e2/wy-css/web.css.link.svg"},
  {"id": "web.css.list","page": "wy/css/list.html","anchor": "","title": "列表样式","marks": ["原稿较薄"],"href": "assets/mindmaps/e2/wy-css/web.css.list.svg"},
  {"id": "web.css.table","page": "wy/css/table.html","anchor": "","title": "表格样式","marks": ["原稿较薄"],"href": "assets/mindmaps/e2/wy-css/web.css.table.svg"},
  {"id": "web.css.box","page": "wy/css/box.html","anchor": "","title": "盒子模型","marks": [],"href": "assets/mindmaps/e2/wy-css/web.css.box.svg"},
  {"id": "web.css.border","page": "wy/css/border.html","anchor": "","title": "边框","marks": [],"href": "assets/mindmaps/e2/wy-css/web.css.border.svg"},
  {"id": "web.css.margin","page": "wy/css/margin.html","anchor": "","title": "外边距","marks": [],"href": "assets/mindmaps/e2/wy-css/web.css.margin.svg"},
  {"id": "web.css.padding","page": "wy/css/padding.html","anchor": "","title": "内边距","marks": ["原稿较薄"],"href": "assets/mindmaps/e2/wy-css/web.css.padding.svg"},
  {"id": "web.css.display","page": "wy/css/display.html","anchor": "","title": "display","marks": [],"href": "assets/mindmaps/e2/wy-css/web.css.display.svg"},
  {"id": "web.css.position","page": "wy/css/position.html","anchor": "","title": "position","marks": [],"href": "assets/mindmaps/e2/wy-css/web.css.position.svg"},
  {"id": "web.css.float","page": "wy/css/float.html","anchor": "","title": "float","marks": [],"href": "assets/mindmaps/e2/wy-css/web.css.float.svg"},
  {"id": "web.css.align","page": "wy/css/align.html","anchor": "","title": "对齐","marks": [],"href": "assets/mindmaps/e2/wy-css/web.css.align.svg"},
  {"id": "web.css.combinators","page": "wy/css/combinators.html","anchor": "","title": "组合选择符","marks": [],"href": "assets/mindmaps/e2/wy-css/web.css.combinators.svg"},
  {"id": "web.css.pseudo","page": "wy/css/pseudo.html","anchor": "","title": "伪类","marks": [],"href": "assets/mindmaps/e2/wy-css/web.css.pseudo.svg"},
  {"id": "web.css.navbar","page": "wy/css/navbar.html","anchor": "","title": "导航栏","marks": ["原稿较薄"],"href": "assets/mindmaps/e2/wy-css/web.css.navbar.svg"},
  {"id": "web.css.dropdown","page": "wy/css/dropdown.html","anchor": "","title": "下拉菜单","marks": ["原稿较薄"],"href": "assets/mindmaps/e2/wy-css/web.css.dropdown.svg"},
  {"id": "web.css.tooltip","page": "wy/css/tooltip.html","anchor": "","title": "提示工具","marks": ["原稿较薄"],"href": "assets/mindmaps/e2/wy-css/web.css.tooltip.svg"},
  {"id": "web.css.attr_sel","page": "wy/css/attr-sel.html","anchor": "","title": "属性选择器","marks": ["原稿较薄"],"href": "assets/mindmaps/e2/wy-css/web.css.attr_sel.svg"},
  {"id": "web.css.form","page": "wy/css/form.html","anchor": "","title": "表单样式","marks": ["原稿较薄"],"href": "assets/mindmaps/e2/wy-css/web.css.form.svg"},
  {"id": "web.css.layout","page": "wy/css/layout.html","anchor": "","title": "网站布局","marks": ["原稿较薄"],"href": "assets/mindmaps/e2/wy-css/web.css.layout.svg"},
  {"id": "web.css.border_radius","page": "wy/css/border-radius.html","anchor": "","title": "CSS3 圆角","marks": ["原稿较薄"],"href": "assets/mindmaps/e2/wy-css/web.css.border_radius.svg"},
  {"id": "web.css.gradients","page": "wy/css/gradients.html","anchor": "","title": "CSS3 渐变","marks": [],"href": "assets/mindmaps/e2/wy-css/web.css.gradients.svg"},
  {"id": "web.css.transform","page": "wy/css/transform.html","anchor": "","title": "转换","marks": ["原稿较薄"],"href": "assets/mindmaps/e2/wy-css/web.css.transform.svg"},
  {"id": "web.css.transition","page": "wy/css/transition.html","anchor": "","title": "过渡","marks": ["原稿较薄"],"href": "assets/mindmaps/e2/wy-css/web.css.transition.svg"},
  {"id": "web.css.animation","page": "wy/css/animation.html","anchor": "","title": "动画","marks": [],"href": "assets/mindmaps/e2/wy-css/web.css.animation.svg"},
  {"id": "web.css.flexbox","page": "wy/css/flexbox.html","anchor": "","title": "弹性盒子","marks": [],"href": "assets/mindmaps/e2/wy-css/web.css.flexbox.svg"},
  {"id": "web.css.mediaq","page": "wy/css/mediaq.html","anchor": "","title": "媒体查询","marks": [],"href": "assets/mindmaps/e2/wy-css/web.css.mediaq.svg"},
];

const FOLDER = "assets/mindmaps/e2/wy-css/";
const THIN = [
  "web.css.list", "web.css.table", "web.css.padding", "web.css.navbar",
  "web.css.dropdown", "web.css.tooltip", "web.css.attr_sel", "web.css.form",
  "web.css.layout", "web.css.border_radius", "web.css.transform", "web.css.transition"
];
const DISPUTED = [];
const ENTITIES = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0",
  ensp: "\u2002", emsp: "\u2003", thinsp: "\u2009", ndash: "–", mdash: "—",
  hellip: "…", larr: "←", rarr: "→", uarr: "↑", darr: "↓", times: "×",
  middot: "·", ldquo: "“", rdquo: "”", lsquo: "‘", rsquo: "’", copy: "©"
};
function decode(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (whole, key) => {
    if (key.startsWith("#")) {
      const value = /^#x/i.test(key) ? parseInt(key.slice(2), 16) : Number(key.slice(1));
      return Number.isInteger(value) && value >= 0 && value <= 0x10ffff
        ? String.fromCodePoint(value) : whole;
    }
    return Object.hasOwn(ENTITIES, key) ? ENTITIES[key] : whole;
  });
}
const norm = (value) => value.replace(/\s+/gu, "");
const stripTags = (value) => value.replace(/<!--[\s\S]*?-->|<\/?[a-z][\w:-]*(?:"[^"]*"|'[^']*'|[^'">])*>/gi, " ");
const plain = (value) => decode(stripTags(value));
function attr(tag, name) {
  const match = tag.match(new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "u"));
  return match ? decode(match[1] ?? match[2]) : undefined;
}
function region(html, page) {
  const opening = [...html.matchAll(/<article\b(?:"[^"]*"|'[^']*'|[^'">])*>/gi)]
    .find((match) => (attr(match[0], "class") || "").split(/\s+/u).some((name) => name === "wy-article"));
  assert.ok(opening, `${page}: R1 缺少 wy-article`);
  const rest = html.slice(opening.index + opening[0].length);
  const end = rest.search(/<\/article\s*>/i);
  assert.ok(end >= 0, `${page}: R1 缺少 </article>`);
  return rest.slice(0, end)
    .replace(/<details\b(?:"[^"]*"|'[^']*'|[^'">])*?>[\s\S]*?<\/details\s*>/gi, (block) => {
      const tag = block.match(/^<details\b(?:"[^"]*"|'[^']*'|[^'">])*>/i)[0];
      return (attr(tag, "class") || "").split(/\s+/u).includes("v1-videos") ? " " : block;
    })
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " ");
}
function textElements(source) {
  return [...source.matchAll(/<text\b([^>]*)>([\s\S]*?)<\/text>/gu)];
}
function svgNodes(svg) {
  return [...svg.matchAll(/<g\b([^>]*)>([\s\S]*?)<\/g>/gu)].map(([, attrs, inner]) => ({
    id: attr(attrs, "data-node"),
    depth: attr(attrs, "data-depth"),
    inner,
    text: textElements(inner).map((match) => decode(match[2])).join("")
  }));
}

test("CSS E2 导图模块的 34 个键、顺序、标记及文件集合精确一致", () => {
  const ids = CARDS.map((card) => card.id);
  assert.equal(ids.length, 34);
  assert.equal(new Set(ids).size, 34);
  assert.deepEqual(Object.keys(E2_MINDMAPS_WY_CSS), ids);
  assert.deepEqual(ids.filter((id) => E2_MINDMAPS_WY_CSS[id].thin), THIN);
  assert.deepEqual(ids.filter((id) => E2_MINDMAPS_WY_CSS[id].disputed), DISPUTED);
  for (const card of CARDS) {
    const entry = E2_MINDMAPS_WY_CSS[card.id];
    assert.equal(entry.href, card.href, card.id);
    assert.equal(entry.thin, card.marks.includes("原稿较薄"), card.id);
    assert.equal(entry.disputed, card.marks.some((mark) => mark.startsWith("【存疑】")), card.id);
    assert.ok(existsSync(new URL(entry.href, ROOT)), entry.href);
  }
  const files = readdirSync(new URL(FOLDER, ROOT)).filter((name) => name.endsWith(".svg")).sort();
  assert.deepEqual(files, CARDS.map((card) => card.href.slice(FOLDER.length)).sort());
});

test("34 张 SVG 的根节点、节点数量、标记、文字分组和体积均符合规格", () => {
  let total = 0;
  for (const card of CARDS) {
    const svg = read(card.href);
    const bytes = Buffer.byteLength(svg, "utf8");
    total += bytes;
    assert.ok(bytes <= 25000, card.id);
    assert.ok(svg.endsWith("\n") && !svg.includes("\r"), card.id);
    const opening = svg.match(/^<svg\b[^>]*>/u)?.[0];
    assert.ok(opening, card.id);
    assert.equal(attr(opening, "data-topic-id"), card.id);
    assert.equal(attr(opening, "data-source"), card.page + (card.anchor ? `#${card.anchor}` : ""));
    assert.equal(attr(opening, "role"), "img");
    assert.equal(attr(opening, "aria-labelledby"), "svg-title svg-desc");
    const w = Number(attr(opening, "width"));
    const h = Number(attr(opening, "height"));
    assert.ok(w > 0 && w <= 1000 && h > 0, card.id);
    assert.equal(attr(opening, "viewBox"), `0 0 ${w} ${h}`);
    assert.equal(decode(svg.match(/<title id="svg-title">([^<]*)<\/title>/u)?.[1] || ""), `${card.title} · 思维导图`);
    assert.equal(decode(svg.match(/<desc id="svg-desc">([^<]*)<\/desc>/u)?.[1] || ""), `节点逐字摘自 ${card.page}`);
    assert.doesNotMatch(svg, /\baria-label\s*=|<tspan\b|<script\b/iu, card.id);
    const nodes = svgNodes(svg);
    const thin = THIN.includes(card.id);
    assert.ok(nodes.length >= (thin ? 2 : 5) && nodes.length <= (thin ? 4 : 40), card.id);
    assert.equal(nodes.filter((node) => node.depth === "0").length, 1, card.id);
    assert.equal(nodes[0].depth, "0", card.id);
    assert.equal(norm(nodes[0].text), norm(card.title), card.id);
    nodes.forEach((node, i) => {
      assert.equal(node.id, String(i), card.id);
      assert.ok(["0", "1", "2"].includes(node.depth), card.id);
      assert.ok(norm(node.text), card.id);
      assert.match(node.inner, /<rect\b/u, card.id);
      assert.equal(node.inner.replace(/<rect\b[^>]*\/>|<text\b[^>]*>[^<]*<\/text>/gu, "").trim(), "", card.id);
      for (const match of textElements(node.inner)) {
        assert.ok(Number(attr(match[1], "font-size")) >= 16, card.id);
      }
    });
    const outside = svg.replace(/<g\b[^>]*>[\s\S]*?<\/g>/gu, "");
    assert.doesNotMatch(outside, /<g\b|<\/g>/u, card.id);
    const marks = textElements(outside);
    assert.deepEqual(marks.map((match) => decode(match[2])), card.marks, card.id);
    marks.forEach((match, i) => {
      assert.equal(attr(match[1], "data-mark"), card.marks[i] === "原稿较薄" ? "thin" : "disputed", card.id);
    });
    const all = textElements(svg);
    assert.equal(all.length, nodes.reduce((n, node) => n + textElements(node.inner).length, 0) + marks.length, card.id);
    assert.equal((svg.match(/<text\b/gu) || []).length, all.length, card.id);
    for (const match of all) assert.ok(norm(decode(match[2])), card.id);
  }
  assert.ok(total <= 408000, `SVG 总体积 ${total}`);
});

test("所有导图节点逐字来自真实页面 R1（排除讲义视频、脚本、样式）", () => {
  for (const card of CARDS) {
    const original = region(read(card.page), card.page);
    const firstHeading = original.match(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/iu);
    assert.ok(firstHeading, `${card.page}: 缺少首标题`);
    const nodes = svgNodes(read(card.href));
    assert.equal(norm(nodes[0].text), norm(plain(firstHeading[1])), card.id);
    const originalText = norm(plain(original));
    for (const node of nodes) {
      const value = norm(node.text);
      assert.ok(value && originalText.includes(value), `${card.id}: 节点不在 R1 原文：${node.text}`);
    }
  }
});
