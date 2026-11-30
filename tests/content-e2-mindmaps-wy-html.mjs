import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { test } from "node:test";
import { E2_MINDMAPS_WY_HTML } from "../assets/js/features/e2-mindmaps-wy-html.js";

const ROOT = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, ROOT), "utf8");
const EXPECTED = [
  ["web.html.editors", "wy/html/editors.html", "", "assets/mindmaps/e2/wy-html/web.html.editors.svg", "HTML 编辑器", []],
  ["web.html.headings", "wy/html/headings.html", "", "assets/mindmaps/e2/wy-html/web.html.headings.svg", "HTML 标题", []],
  ["web.html.paragraphs", "wy/html/paragraphs.html", "", "assets/mindmaps/e2/wy-html/web.html.paragraphs.svg", "HTML 段落", []],
  ["web.html.formatting", "wy/html/formatting.html", "", "assets/mindmaps/e2/wy-html/web.html.formatting.svg", "HTML 文本格式化", []],
  ["web.html.links", "wy/html/links.html", "", "assets/mindmaps/e2/wy-html/web.html.links.svg", "HTML 链接", []],
  ["web.html.css_inline", "wy/html/css-inline.html", "", "assets/mindmaps/e2/wy-html/web.html.css_inline.svg", "HTML 中的 CSS", []],
  ["web.html.images", "wy/html/images.html", "", "assets/mindmaps/e2/wy-html/web.html.images.svg", "HTML 图像", []],
  ["web.html.tables", "wy/html/tables.html", "", "assets/mindmaps/e2/wy-html/web.html.tables.svg", "HTML 表格", ["原稿较薄"]],
  ["web.html.lists", "wy/html/lists.html", "", "assets/mindmaps/e2/wy-html/web.html.lists.svg", "HTML 列表", []],
  ["web.html.blocks", "wy/html/blocks.html", "", "assets/mindmaps/e2/wy-html/web.html.blocks.svg", "HTML 区块", ["原稿较薄"]],
  ["web.html.layouts", "wy/html/layouts.html", "", "assets/mindmaps/e2/wy-html/web.html.layouts.svg", "HTML 布局", ["原稿较薄"]],
  ["web.html.forms", "wy/html/forms.html", "", "assets/mindmaps/e2/wy-html/web.html.forms.svg", "HTML 表单", ["原稿较薄"]],
  ["web.html.iframes", "wy/html/iframes.html", "", "assets/mindmaps/e2/wy-html/web.html.iframes.svg", "HTML 框架（iframe）", ["原稿较薄"]],
  ["web.html.colors", "wy/html/colors.html", "", "assets/mindmaps/e2/wy-html/web.html.colors.svg", "HTML 颜色", ["原稿较薄"]],
  ["web.html.entities", "wy/html/entities.html", "", "assets/mindmaps/e2/wy-html/web.html.entities.svg", "HTML 字符实体", []],
  ["web.html.url", "wy/html/url.html", "", "assets/mindmaps/e2/wy-html/web.html.url.svg", "HTML URL", []],
  ["web.html.cheatsheet", "wy/html/cheatsheet.html", "", "assets/mindmaps/e2/wy-html/web.html.cheatsheet.svg", "HTML 速查（精简）", []],
  ["web.html.summary", "wy/html/summary.html", "", "assets/mindmaps/e2/wy-html/web.html.summary.svg", "HTML 总结", []],
  ["web.html.quiz", "wy/html/quiz.html", "", "assets/mindmaps/e2/wy-html/web.html.quiz.svg", "HTML 自测", []],
  ["web.html5.browsers", "wy/html5/browsers.html", "", "assets/mindmaps/e2/wy-html/web.html5.browsers.svg", "浏览器支持", []],
  ["web.html5.new_elements", "wy/html5/new-elements.html", "", "assets/mindmaps/e2/wy-html/web.html5.new_elements.svg", "HTML5 新元素", ["原稿较薄"]],
  ["web.html5.semantic", "wy/html5/semantic.html", "", "assets/mindmaps/e2/wy-html/web.html5.semantic.svg", "语义元素", ["原稿较薄"]],
  ["web.html5.video", "wy/html5/video.html", "", "assets/mindmaps/e2/wy-html/web.html5.video.svg", "HTML5 Video", []],
  ["web.html5.audio", "wy/html5/audio.html", "", "assets/mindmaps/e2/wy-html/web.html5.audio.svg", "HTML5 Audio", ["原稿较薄"]],
  ["web.html5.input_types", "wy/html5/input-types.html", "", "assets/mindmaps/e2/wy-html/web.html5.input_types.svg", "HTML5 Input 类型", ["原稿较薄"]],
  ["web.html5.form_elements", "wy/html5/form-elements.html", "", "assets/mindmaps/e2/wy-html/web.html5.form_elements.svg", "HTML5 表单元素", []],
  ["web.html5.form_attrs", "wy/html5/form-attrs.html", "", "assets/mindmaps/e2/wy-html/web.html5.form_attrs.svg", "表单属性", []],
  ["web.html5.media", "wy/html5/media.html", "", "assets/mindmaps/e2/wy-html/web.html5.media.svg", "HTML 媒体概述", ["原稿较薄"]],
];
const THIN = [
  "web.html.tables", "web.html.blocks", "web.html.layouts", "web.html.forms",
  "web.html.iframes", "web.html.colors", "web.html5.new_elements", "web.html5.semantic",
  "web.html5.audio", "web.html5.input_types", "web.html5.media",
];
const DISPUTED = [];
const FOLDER = "assets/mindmaps/e2/wy-html/";
const ENTITIES = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0",
  copy: "©", reg: "®", trade: "™", ndash: "–", mdash: "—", hellip: "…",
  lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", laquo: "«", raquo: "»",
  middot: "·", bull: "•", rarr: "→", larr: "←", uarr: "↑", darr: "↓",
  times: "×", divide: "÷", minus: "−", plusmn: "±", deg: "°",
  le: "≤", ge: "≥", ne: "≠", ensp: "\u2002", emsp: "\u2003", thinsp: "\u2009",
};
function decode(s) {
  // Decode only once: &amp;lt; represents the literal entity spelling &lt;.
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (match, key) => {
    if (key[0] === "#") {
      const value = /^#x/i.test(key) ? parseInt(key.slice(2), 16) : Number(key.slice(1));
      return value > 0 && value <= 0x10ffff && !(value >= 0xd800 && value <= 0xdfff)
        ? String.fromCodePoint(value) : "\ufffd";
    }
    return Object.hasOwn(ENTITIES, key) ? ENTITIES[key] : match;
  });
}
const norm = (s) => s.replace(/\s+/gu, "");
function attrs(tag) {
  return Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)]
    .map((m) => [m[1], decode(m[2] ?? m[3])]));
}
function textParts(s) {
  return [...s.matchAll(/<text\b([^>]*)>([\s\S]*?)<\/text>/g)]
    .map((m) => ({ attrs: attrs(m[1]), text: decode(m[2]) }));
}

// R1: start at the first wy-article, stop at its own closing tag. Ignore nested
// video details, comments and script/style, and decode entities only after removing tags.
function sourceText(html) {
  const clean = html.replace(/<!--[^]*?-->/g, " ")
    .replace(/<(script|style)\b(?:[^<>"']|"[^"]*"|'[^']*')*>[^]*?<\/\1\s*>/gi, " ");
  const tags = /<\/?([a-z][\w:-]*)\b(?:[^<>"']|"[^"]*"|'[^']*')*>/gi;
  let articleDepth = 0, videoDepth = 0, cursor = 0, text = "";
  for (const m of clean.matchAll(tags)) {
    const tag = m[1].toLowerCase(), closing = m[0].startsWith("</");
    if (!articleDepth) {
      if (tag === "article" && !closing && (attrs(m[0]).class || "").split(/\s+/).some((v) => v.startsWith("wy-article"))) {
        articleDepth = 1;
        cursor = m.index + m[0].length;
      }
      continue;
    }
    if (!videoDepth) text += clean.slice(cursor, m.index) + " ";
    cursor = m.index + m[0].length;
    if (tag === "details") {
      if (videoDepth) videoDepth += closing ? -1 : 1;
      else if (!closing && (attrs(m[0]).class || "").split(/\s+/).includes("v1-videos")) videoDepth = 1;
    }
    if (!videoDepth && tag === "article") {
      articleDepth += closing ? -1 : 1;
      if (!articleDepth) return norm(decode(text));
    }
  }
  assert.fail("未找到完整的 R1 wy-article");
}

function inspectSvg(id, page, anchor, href, title, marks) {
  const svg = read(href);
  assert.ok(Buffer.byteLength(svg, "utf8") <= 25000, `${id} 超过 25 KB`);
  const open = svg.match(/^<svg\b([^>]*)>/);
  assert.ok(open, `${id} 缺少 SVG 根元素`);
  const a = attrs(open[1]);
  assert.equal(a.xmlns, "http://www.w3.org/2000/svg");
  assert.equal(a["data-topic-id"], id);
  assert.equal(a["data-source"], page + (anchor ? `#${anchor}` : ""));
  assert.equal(a.role, "img");
  assert.equal(a["aria-labelledby"], "svg-title svg-desc");
  assert.ok(Number(a.width) > 0 && Number(a.width) <= 1000 && Number(a.height) > 0);
  assert.equal(a.viewBox, `0 0 ${a.width} ${a.height}`);
  assert.equal(decode(svg.match(/<title id="svg-title">([^]*?)<\/title>/)?.[1] ?? ""), `${title} · 思维导图`);
  assert.equal(decode(svg.match(/<desc id="svg-desc">([^]*?)<\/desc>/)?.[1] ?? ""), `节点逐字摘自 ${page}`);
  assert.doesNotMatch(svg, /\baria-label\s*=|<tspan\b|<script\b|<foreignObject\b/i);
  const groups = [...svg.matchAll(/<g\b([^>]*)>([\s\S]*?)<\/g>/g)];
  assert.equal(groups.length, (svg.match(/<g\b/g) || []).length, `${id} 不允许嵌套组`);
  const thin = THIN.includes(id);
  assert.ok(thin ? groups.length >= 2 && groups.length <= 4 : groups.length >= 5 && groups.length <= 40,
    `${id} 节点数不符: ${groups.length}`);
  let rootCount = 0, previousDepth = 0, nodeTextCount = 0;
  const nodes = groups.map((m, i) => {
    const g = attrs(m[1]);
    assert.equal(g["data-node"], String(i), `${id} 节点序号`);
    assert.match(g["data-depth"] || "", /^[0-2]$/);
    const depth = Number(g["data-depth"]);
    if (depth === 0) rootCount++;
    assert.ok(i === 0 ? depth === 0 : depth > 0 && depth <= previousDepth + 1);
    previousDepth = depth;
    const texts = textParts(m[2]);
    assert.ok(texts.length > 0);
    assert.equal(m[2].replace(/<rect\b[^>]*\/\s*>|<text\b[^>]*>[^]*?<\/text>/g, "").trim(), "",
      `${id} 节点仅可含 rect/text`);
    for (const t of texts) {
      assert.ok(norm(t.text), `${id} 存在空 text`);
      assert.ok(!Object.hasOwn(t.attrs, "data-mark"));
      assert.ok(Number(t.attrs["font-size"]) >= 16);
      const units = [...t.text].reduce((n, ch) => n + (ch.codePointAt(0) < 128 ? 0.65 : 1), 0);
      assert.ok(units <= 24, `${id} 单行过长`);
    }
    nodeTextCount += texts.length;
    return norm(texts.map((t) => t.text).join(""));
  });
  assert.equal(rootCount, 1);
  assert.equal(nodes[0], norm(title));
  const outside = textParts(svg.replace(/<g\b[^>]*>[^]*?<\/g>/g, ""));
  assert.deepEqual(outside.map((t) => t.text), marks, `${id} 标记文字`);
  assert.deepEqual(outside.map((t) => t.attrs["data-mark"]), marks.map((m) => m === "原稿较薄" ? "thin" : "disputed"));
  assert.equal((svg.match(/<text\b/g) || []).length, nodeTextCount + outside.length, `${id} 游离或未闭合 text`);
  assert.ok(outside.every((t) => norm(t.text)));
  return nodes;
}

test("M2 数据恰好覆盖 28 个 HTML/HTML5 课页且文件集合准确", () => {
  assert.equal(EXPECTED.length, 28);
  assert.deepEqual(Object.keys(E2_MINDMAPS_WY_HTML), EXPECTED.map(([id]) => id));
  assert.deepEqual(Object.keys(E2_MINDMAPS_WY_HTML).filter((id) => E2_MINDMAPS_WY_HTML[id].thin), THIN);
  assert.deepEqual(Object.keys(E2_MINDMAPS_WY_HTML).filter((id) => E2_MINDMAPS_WY_HTML[id].disputed), DISPUTED);
  for (const [id, , , href] of EXPECTED) {
    assert.equal(E2_MINDMAPS_WY_HTML[id].href, href);
    assert.ok(existsSync(new URL(href, ROOT)), `${id} 导图不存在`);
  }
  assert.deepEqual(readdirSync(new URL(FOLDER, ROOT)).filter((name) => name.endsWith(".svg")).sort(),
    EXPECTED.map(([, , , href]) => href.slice(FOLDER.length)).sort());
});

test("M2 SVG 结构、层级、节点数、标记与体积符合规格", () => {
  let bytes = 0;
  for (const entry of EXPECTED) {
    inspectSvg(...entry);
    bytes += Buffer.byteLength(read(entry[3]), "utf8");
  }
  assert.ok(bytes <= 336000, `SVG 合计超过 336 KB: ${bytes}`);
});

test("R1 取文排除嵌套视频、脚本和样式，保留实体字面值", () => {
  const fixture = '<article class="other">不取</article><article class="wy-article extra">'
    + '<h1>标题</h1><p>&lt;table&gt; &amp;lt; &#xA9;</p>'
    + '<details class="v1-videos"><details>不取</details>不取</details>'
    + '<script>const fake = "</article>";</script><style>不取</style><p>正文</p>'
    + '</article><article class="wy-article">不取</article>';
  assert.equal(sourceText(fixture), "标题<table>&lt;©正文");
});

test("M2 每个节点逐字来自真实课页 R1 原稿", () => {
  for (const entry of EXPECTED) {
    const [id, page] = entry;
    const original = sourceText(read(page));
    for (const node of inspectSvg(...entry)) {
      assert.ok(node && original.includes(node), `${id} 原稿未找到节点：${node}`);
    }
  }
});
