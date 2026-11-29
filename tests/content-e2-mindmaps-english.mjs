import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { test } from "node:test";
import { E2_MINDMAPS_ENGLISH } from "../assets/js/features/e2-mindmaps-english.js";

const ROOT = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, ROOT), "utf8");
const CARDS = [
  {
    "topicId": "english.nonfinite.basics",
    "page": "yy/index.html",
    "anchor": "yyvideos",
    "regionRule": "R4",
    "svg": "assets/mindmaps/e2/english/english-nonfinite.svg",
    "marks": [
      "【存疑】english.nonfinite.basics / object / advanced 三张卡共用此图"
    ],
    "rootTitle": "专题三 非谓语动词"
  },
  {
    "topicId": "english.nonfinite.object",
    "page": "yy/index.html",
    "anchor": "yyvideos",
    "regionRule": "R4",
    "svg": "assets/mindmaps/e2/english/english-nonfinite.svg",
    "marks": [
      "【存疑】english.nonfinite.basics / object / advanced 三张卡共用此图"
    ],
    "rootTitle": "专题三 非谓语动词"
  },
  {
    "topicId": "english.nonfinite.advanced",
    "page": "yy/index.html",
    "anchor": "yyvideos",
    "regionRule": "R4",
    "svg": "assets/mindmaps/e2/english/english-nonfinite.svg",
    "marks": [
      "【存疑】english.nonfinite.basics / object / advanced 三张卡共用此图"
    ],
    "rootTitle": "专题三 非谓语动词"
  },
  {
    "topicId": "english.yy5.guide",
    "page": "yy/yy5.html",
    "anchor": "",
    "regionRule": "R5",
    "svg": "assets/mindmaps/e2/english/english.yy5.guide.svg",
    "marks": [
      "【存疑】整页导读，不是单一考点"
    ],
    "rootTitle": "定语从句 · 名词性从句 状语从句 · 主谓一致 · 特殊句型"
  }
];
const HEADINGS = {
  "h2": [
    "4.1 基础知识",
    "4.2 基本操作",
    "4.3 数据美化",
    "4.4 数据计算",
    "4.5 数据管理",
    "4.6 图表",
    "4.7 页面设置与打印"
  ],
  "h3": {
    "4.1 基础知识": [
      "（一）Excel 简介",
      "（二）Excel 窗口",
      "（三）Excel 基本概念"
    ],
    "4.2 基本操作": [
      "说明：对于工作表的操作（主体页未见，只见本页说明）",
      "（三）单元格-1-编辑",
      "（三）单元格-2-操作"
    ],
    "4.3 数据美化": [
      "（一）局部美化",
      "（二）整体美化"
    ],
    "4.4 数据计算": [
      "（一）公式",
      "（二）运算符",
      "（三）单元格地址的引用",
      "（四）函数",
      "（五）出错信息"
    ],
    "4.5 数据管理": [
      "（一）排序",
      "（二）筛选",
      "（三）分类汇总",
      "（四）数据验证",
      "（五）分列",
      "（六）合并计算"
    ],
    "4.6 图表": [
      "（一）图表概述",
      "（二）图表考点",
      "（三）图表修饰"
    ],
    "4.7 页面设置与打印": [
      "（一）功能介绍"
    ]
  }
};

const IDS = CARDS.map((card) => card.topicId);
const SVG_DIR = "assets/mindmaps/e2/english/";
const names = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0",
  middot: "·", hellip: "…", ndash: "–", mdash: "—", lsquo: "‘", rsquo: "’",
  ldquo: "“", rdquo: "”", times: "×", rarr: "→", larr: "←", le: "≤", ge: "≥",
  minus: "−", bull: "•", ensp: "\u2002", emsp: "\u2003", thinsp: "\u2009" };
function decode(s) {
  return s.replace(/&(#x[\da-f]+|#\d+|[a-z][a-z\d]*);/gi, (all, key) => {
    if (key[0] !== "#") return Object.hasOwn(names, key) ? names[key] : all;
    return String.fromCodePoint(/^#x/i.test(key) ? parseInt(key.slice(2), 16) : Number(key.slice(1)));
  });
}
const norm = (s) => s.replace(/\s+/gu, "");
const tag = /<!--[\s\S]*?-->|<(?:[^<>"']|"[^"]*"|'[^']*')+>/g;
const plain = (s) => decode(s.replace(tag, " "));
function attr(attrs, name) {
  const m = attrs.match(new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "u"));
  return m ? decode(m[1] ?? m[2]) : null;
}
function removeVideos(s) {
  const re = /<\/?details\b(?:[^<>"']|"[^"]*"|'[^']*')*>/gi;
  let start = -1, depth = 0, cursor = 0, out = "";
  for (const m of s.matchAll(re)) {
    if (/^<\/details/i.test(m[0])) {
      if (start !== -1 && --depth === 0) {
        cursor = m.index + m[0].length;
        start = -1;
      }
    } else if (start !== -1) {
      depth++;
    } else if ((attr(m[0], "class") || "").split(/\s+/).includes("v1-videos")) {
      out += s.slice(cursor, m.index) + " ";
      start = m.index;
      depth = 1;
    }
  }
  assert.equal(start, -1, "unclosed v1-videos block");
  return out + s.slice(cursor);
}
function region(card, source) {
  if (card.regionRule === "R4") {
    const hs = [...source.matchAll(/<h2\b([^>]*)>/gi)];
    const start = hs.find((m) => attr(m[1], "id") === "_1");
    assert.ok(start, "missing R4 start");
    const end = hs.find((m) => m.index > start.index && attr(m[1], "id") === "_3");
    assert.ok(end, "missing R4 end");
    return source.slice(start.index, end.index);
  }
  assert.equal(card.regionRule, "R5");
  const main = source.match(/<main\b[^>]*>[\s\S]*?<\/main\s*>/i);
  assert.ok(main, "missing R5 main");
  return main[0];
}
function original(card) {
  return norm(plain(removeVideos(region(card, read(card.page)))
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " ")));
}
function textRows(s) {
  return [...s.matchAll(/<text\b([^>]*)>([^<]*)<\/text>/gu)].map((m) => {
    const text = decode(m[2]);
    assert.ok(text.trim(), "empty SVG text");
    assert.ok(Number(attr(m[1], "font-size")) >= 16, "font too small");
    return { attrs: m[1], text };
  });
}
function validateSvg(card, svg) {
  assert.ok(Buffer.byteLength(svg) <= 25000);
  assert.doesNotMatch(svg, /\baria-label\s*=|<tspan\b|<script\b/u);
  const root = svg.match(/^<svg\b([^>]*)>/u);
  assert.ok(root);
  const attrs = root[1];
  assert.equal(attr(attrs, "xmlns"), "http://www.w3.org/2000/svg");
  assert.equal(attr(attrs, "role"), "img");
  assert.equal(attr(attrs, "aria-labelledby"), "svg-title svg-desc");
  assert.equal(attr(attrs, "data-source"), card.page + (card.anchor ? `#${card.anchor}` : ""));
  const width = Number(attr(attrs, "width")), height = Number(attr(attrs, "height"));
  assert.ok(width > 0 && width <= 1000 && height > 0);
  assert.equal(attr(attrs, "viewBox"), `0 0 ${width} ${height}`);
  const shared = CARDS.filter((c) => c.svg === card.svg).map((c) => c.topicId);
  if (shared.length > 1) {
    assert.equal(attr(attrs, "data-topic-id"), null);
    assert.equal(attr(attrs, "data-topic-ids"), shared.join(" "));
  } else {
    assert.equal(attr(attrs, "data-topic-id"), card.topicId);
    assert.equal(attr(attrs, "data-topic-ids"), null);
  }
  assert.equal(decode(svg.match(/<title id="svg-title">([^<]+)<\/title>/u)?.[1] || ""), `${card.rootTitle} · 思维导图`);
  assert.equal(decode(svg.match(/<desc id="svg-desc">([^<]+)<\/desc>/u)?.[1] || ""), `节点逐字摘自 ${card.page}`);
  const groups = [...svg.matchAll(/<g\b([^>]*)>([\s\S]*?)<\/g>/gu)];
  assert.ok(groups.length >= 5 && groups.length <= 40);
  let roots = 0, lastDepth = 0;
  const nodes = groups.map((g, i) => {
    assert.equal(attr(g[1], "data-node"), String(i));
    const depth = Number(attr(g[1], "data-depth"));
    assert.ok([0, 1, 2].includes(depth));
    assert.ok(depth <= lastDepth + 1);
    lastDepth = depth;
    if (depth === 0) roots++;
    assert.equal(depth === 0, i === 0);
    const rows = textRows(g[2]);
    assert.ok(rows.length);
    for (const row of rows) assert.equal(attr(row.attrs, "data-mark"), null);
    assert.equal(g[2].replace(/<rect\b[^>]*\/>|<text\b[^>]*>[^<]*<\/text>/gu, "").trim(), "");
    return norm(rows.map((r) => r.text).join(""));
  });
  assert.equal(roots, 1);
  assert.equal(nodes[0], norm(card.rootTitle));
  const outside = svg.replace(/<g\b[^>]*>[\s\S]*?<\/g>/gu, "");
  assert.doesNotMatch(outside, /<g\b|<\/g>/u);
  const marks = textRows(outside);
  assert.deepEqual(marks.map((m) => m.text), card.marks);
  for (const m of marks) assert.equal(attr(m.attrs, "data-mark"), "disputed");
  assert.equal((svg.match(/<text\b/gu) || []).length, groups.reduce((n, g) => n + textRows(g[2]).length, marks.length));
  return nodes;
}

test("E2 英语数据的 4 个键、标记和 2 张图精确匹配", () => {
  assert.deepEqual(Object.keys(E2_MINDMAPS_ENGLISH), IDS);
  assert.deepEqual(IDS.filter((id) => E2_MINDMAPS_ENGLISH[id].thin), []);
  assert.deepEqual(IDS.filter((id) => E2_MINDMAPS_ENGLISH[id].disputed), IDS);
  for (const card of CARDS) {
    assert.equal(E2_MINDMAPS_ENGLISH[card.topicId].href, card.svg);
    assert.ok(existsSync(new URL(card.svg, ROOT)));
  }
  assert.deepEqual(readdirSync(new URL(SVG_DIR, ROOT)).filter((s) => s.endsWith(".svg")).sort(),
    [...new Set(CARDS.map((c) => c.svg.slice(SVG_DIR.length)))].sort());
});

test("英语 SVG 的结构、标记、层级和原稿标题完整", () => {
  for (const card of CARDS) validateSvg(card, read(card.svg));
});

test("英语导图每个节点均逐字来自对应真实页面的 R4 / R5 范围", () => {
  for (const card of CARDS) {
    const source = original(card);
    for (const node of validateSvg(card, read(card.svg))) {
      assert.ok(node && source.includes(node), `${card.topicId}: 原稿未命中 ${node}`);
    }
  }
});

test("Excel 七节笔记页面元信息、标题、缺页提示和 HTML 结构正确", () => {
  const html = read("jsj/excel-notes.html");
  const canonical = [...html.matchAll(/<link\b([^>]*)>/gi)].filter((m) => attr(m[1], "rel") === "canonical");
  assert.equal(canonical.length, 1);
  assert.equal(attr(canonical[0][1], "href"), "https://bernardshilohjazlene4049-crypto.github.io/zsb-study-home/jsj/excel-notes.html");
  const meta = (name) => [...html.matchAll(/<meta\b([^>]*)>/gi)].filter((m) => attr(m[1], "name") === name).map((m) => attr(m[1], "content"));
  assert.deepEqual(meta("zsb-module"), ["computer_basics"]);
  assert.deepEqual(meta("zsb-status"), ["ready"]);
  assert.equal(plain(html.match(/<title>([\s\S]*?)<\/title>/i)[1]), "第四章 Excel 2016 手写笔记整理");
  assert.doesNotMatch(html, /\s(?:on[a-z]+|tabindex)\s*=/iu);
  const sections = [...html.matchAll(/<section\b([^>]*)>([\s\S]*?)<\/section>/gi)].filter((m) => (attr(m[1], "class") || "").split(/\s+/).includes("excel-note"));
  assert.equal(sections.length, 7);
  const headings = (s, tagName) => [...s.matchAll(new RegExp(`<${tagName}\\b[^>]*>([\\s\\S]*?)<\\/${tagName}>`, "gi"))].map((m) => plain(m[1]).trim());
  assert.deepEqual(headings(html, "h2"), HEADINGS.h2);
  assert.equal(headings(html, "h1").length, 1);
  sections.forEach((m, i) => {
    assert.equal(attr(m[1], "id"), `n4${i + 1}`);
    assert.deepEqual(headings(m[2], "h2"), [HEADINGS.h2[i]]);
    assert.deepEqual(headings(m[2], "h3"), HEADINGS.h3[HEADINGS.h2[i]]);
    assert.equal(m[2].includes("【缺】"), i === 1);
    if (i === 1) assert.ok(m[2].indexOf("【缺】") < m[2].indexOf("<h3>"));
  });
  for (const m of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    assert.ok(attr(m[1], "href")?.trim());
    assert.ok(plain(m[2]).trim());
  }
  for (const m of html.matchAll(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/gi)) assert.ok(plain(m[1]).trim());
});
