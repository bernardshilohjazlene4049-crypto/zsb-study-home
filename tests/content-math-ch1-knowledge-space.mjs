import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { TOPIC_KIT_BY_ID } from "../assets/js/features/topic-kit-data.js";
import { CH1_EDGES, selectCh1Nodes, mountKnowledgeSpace } from "../assets/js/features/math-ch1-knowledge-space.js";

const ROOT = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, ROOT), "utf8");
const page = read("gs/ch1-knowledge-space.html");
const js = read("assets/js/features/math-ch1-knowledge-space.js");
const css = read("assets/css/math-ch1-knowledge-space.css");
const expected = [
  ["math.domain", "gs/gs1.html#point-1", "assets/mindmaps/math/ch1/point-01.svg", "考点一：定义域", "math.ch1.s1"],
  ["math.function_properties", "gs/gs1.html#point-2", "assets/mindmaps/math/ch1/point-02.svg", "考点二：函数性质", "math.ch1.s1"],
  ["math.sequence_limit", "gs/gs1.html#point-3", "assets/mindmaps/math/ch1/point-03.svg", "考点三：数列极限", "math.ch1.s2"],
  ["math.function_limit", "gs/gs1.html#point-4", "assets/mindmaps/math/ch1/point-04.svg", "考点四：函数极限", "math.ch1.s2"],
  ["math.infinitesimal", "gs/gs1.html#point-5", "assets/mindmaps/math/ch1/point-05.svg", "考点五：无穷小与无穷大", "math.ch1.s2"],
  ["math.equivalent", "gs/gs1.html#point-6", "assets/mindmaps/math/ch1/point-06.svg", "考点六：无穷小的比较（看 lim f/g）", "math.ch1.s2"],
  ["math.important_limits", "gs/gs1.html#point-7", "assets/mindmaps/math/ch1/point-07.svg", "考点七：两个重要极限", "math.ch1.s2"],
  ["math.asymptote", "gs/gs1.html#point-8", "assets/mindmaps/math/ch1/point-08.svg", "考点八：渐近线", "math.ch1.s2"],
  ["math.continuity", "gs/gs1.html#point-9", "assets/mindmaps/math/ch1/point-09.svg", "考点九：连续定义", "math.ch1.s3"],
  ["math.discontinuity", "gs/gs1.html#point-10", "assets/mindmaps/math/ch1/point-10.svg", "考点十：间断点类型", "math.ch1.s3"],
  ["math.continuous_properties", "gs/gs1.html#point-11", "assets/mindmaps/math/ch1/point-11.svg", "考点十一：闭区间上连续函数性质", "math.ch1.s3"],
];
const expectedEdges = [
  ["math.domain", "math.function_properties", "hard"],
  ["math.function_properties", "math.sequence_limit", "soft"],
  ["math.sequence_limit", "math.function_limit", "soft"],
  ["math.function_limit", "math.infinitesimal", "hard"],
  ["math.infinitesimal", "math.equivalent", "hard"],
  ["math.important_limits", "math.equivalent", "soft"],
  ["math.function_limit", "math.important_limits", "hard"],
  ["math.infinitesimal", "math.asymptote", "hard"],
  ["math.function_limit", "math.continuity", "hard"],
  ["math.equivalent", "math.continuity", "soft"],
  ["math.important_limits", "math.continuity", "soft"],
  ["math.infinitesimal", "math.discontinuity", "soft"],
  ["math.continuity", "math.discontinuity", "hard"],
  ["math.continuity", "math.continuous_properties", "hard"],
];
const expectedSections = [
  ["math.ch1.s1", "1.1 函数的定义域与四大性质"],
  ["math.ch1.s2", "1.2 数列/函数极限、无穷小与渐近线"],
  ["math.ch1.s3", "1.3 连续性、间断点分类与闭区间性质"],
];

function sectionText(html, id) {
  const start = html.indexOf(`<section id="${id}"`);
  assert.ok(start >= 0, id);
  const end = html.indexOf("</section>", start);
  assert.ok(end > start, id);
  return html.slice(start, end);
}

function readDirectory(fragment) {
  return [...fragment.matchAll(/<div class="ks-group" data-section="([^"]+)">\s*<h3>([^<]+)<\/h3>\s*<ul>([\s\S]*?)<\/ul>\s*<\/div>/g)].map((match) => ({
    id: match[1], title: match[2],
    links: [...match[3].matchAll(/<a href="([^"]+)">([^<]+)<\/a>/g)].map((link) => ({ href: link[1], label: link[2], section: match[1] }))
  }));
}
const directory = readDirectory(sectionText(page, "ks-list"));
const links = directory.flatMap((section) => section.links);
const expectedLinks = expected.map(([, href, , label, section]) => ({ href: href.replace(/^gs\//, ""), label, section }));
const mockLinks = links.map((link) => ({
  textContent: link.label,
  getAttribute: (name) => name === "href" ? link.href : null,
  closest: (selector) => selector === "[data-section]" ? { dataset: { section: link.section } } : null
}));

test("真实目录和 noscript 各有按原讲义顺序排列的 11 个考点链接", () => {
  assert.deepEqual(directory.map(({ id, title }) => [id, title]), expectedSections);
  assert.deepEqual(links, expectedLinks);
  const noscript = page.match(/<body\b[\s\S]*?<noscript>([\s\S]*?)<\/noscript>/)?.[1];
  assert.ok(noscript);
  const fallback = readDirectory(noscript);
  assert.deepEqual(fallback.map(({ id, title }) => [id, title]), expectedSections);
  assert.deepEqual(fallback.flatMap(({ links }) => links), expectedLinks);
  for (const target of ["gs1.html", "mindmap.html"]) {
    assert.ok(noscript.includes(`href="${target}"`));
    assert.ok(page.includes(`href="${target}"`));
  }
  assert.match(page, /<title>[^<]*3D 知识空间[^<]*样例[^<]*<\/title>/);
  assert.match(page, /<h1\b[^>]*>[^<]*3D 知识空间[^<]*样例/);
  assert.match(page, /<a[^>]+href="#main"/);
  assert.match(page, /<main\b[^>]*id="main"/);
  assert.doesNotMatch(sectionText(page, "ks-list").split(">")[0], /\bhidden\b/);
  assert.doesNotMatch(page, /<video\b|\.mp4\b/);
});

test("运行时节点从 D1 kit 筛选排序，标签从真实目录取，14 条边与分组保持原样", () => {
  assert.equal(Object.keys(TOPIC_KIT_BY_ID).length, 104);
  const d1 = Object.entries(TOPIC_KIT_BY_ID).filter(([, kit]) => kit.batch === "D1" && kit.pageKey === "gs1" && kit.subjectId === "math");
  assert.equal(d1.length, 11);
  d1.sort(([, a], [, b]) => Number(a.anchor.slice(6)) - Number(b.anchor.slice(6)));
  assert.deepEqual(d1.map(([id, kit]) => [id, kit.lectureHref, kit.mindmap.href]), expected.map((row) => row.slice(0, 3)));
  const nodes = selectCh1Nodes({ querySelectorAll: (selector) => {
    assert.equal(selector, "#ks-list a[href]");
    return mockLinks;
  } });
  assert.deepEqual(nodes, expected.map(([id, href, , label, section]) => ({ id, href: new URL(href, ROOT).href, label, section })));
  assert.deepEqual(CH1_EDGES, expectedEdges);
  assert.equal(CH1_EDGES.length, 14);
  assert.throws(() => selectCh1Nodes({ querySelectorAll: () => mockLinks.slice(1) }), /Invalid D1 directory/);
});

test("新页使用相对路径、本地 Three ESM、按需渲染与 reduced-motion 降级", () => {
  assert.match(page, /<script type="module" src="\.\.\/assets\/js\/features\/math-ch1-knowledge-space\.js"><\/script>/);
  for (const file of ["site-unify", "site-shell", "math-ch1-knowledge-space"]) assert.ok(page.includes(`href="../assets/css/${file}.css"`));
  assert.match(js, /import \{ TOPIC_KIT_BY_ID \} from "\.\/topic-kit-data\.js"/);
  assert.match(js, /const SITE_ROOT = new URL\("\.\.\/\.\.\/\.\.\/", import\.meta\.url\)/);
  assert.deepEqual([...js.matchAll(/\bimport\("([^"]+)"\)/g)].map((m) => m[1]), ["../vendor/three.min.js"]);
  assert.doesNotMatch(js, /https?:\/\/|OrbitControls|CSS2DRenderer|unpkg|cdnjs|jsdelivr|skypack|esm\.sh/);
  assert.match(js, /powerPreference: "low-power"/);
  assert.match(js, /setPixelRatio\(Math\.min\(window\.devicePixelRatio \|\| 1, 2\)\)/);
  assert.match(js, /new IntersectionObserver/);
  assert.match(js, /pointerdown/);
  assert.match(js, /pointermove/);
  assert.match(js, /raycaster\.intersectObjects/);
  assert.match(css, /@media\s*\(prefers-reduced-motion: reduce\)/);
  assert.match(css, /:focus-visible/);
  assert.match(page, /id="ks-view" hidden/);
  assert.match(page, /id="ks-stage" aria-hidden="true"/);
  assert.match(page, /id="ks-show-3d"[^>]*>3D<\/button>/);
  assert.match(page, /id="ks-show-list"[^>]*>列表<\/button>/);
  const remoteAssets = /<(?:script|link)\b[^>]*(?:src|href)="https?:\/\//g;
  assert.deepEqual([...page.matchAll(remoteAssets)].map((m) => m[0]), ['<link rel="canonical" href="https://']);
});

function fakePage({ reduced = false, narrow = true } = {}) {
  const ids = ["ks-controls", "ks-view", "ks-stage", "ks-labels", "ks-show-3d", "ks-show-list", "ks-status", "ks-view-controls"];
  const elements = new Map(ids.map((id) => [id, {
    hidden: id === "ks-controls" || id === "ks-view", disabled: false, textContent: "", attrs: {}, events: {},
    addEventListener(type, callback) { this.events[type] = callback; },
    setAttribute(name, value) { this.attrs[name] = value; },
    contains() { return false; }, focus() {}
  }]));
  const doc = { getElementById: (id) => elements.get(id), querySelectorAll: () => mockLinks, activeElement: null };
  const window = { matchMedia: (query) => ({ matches: query.includes("reduced-motion") ? reduced : narrow, addEventListener() {} }) };
  return { doc, window, get: (id) => elements.get(id) };
}

test("减少动态效果默认列表；导入与 WebGL 初始化失败后仍保留真实导航", async () => {
  const previousWindow = globalThis.window;
  try {
    let calls = 0;
    const reduced = fakePage({ reduced: true });
    globalThis.window = reduced.window;
    mountKnowledgeSpace(reduced.doc, async () => { calls++; throw new Error("must not load"); });
    assert.equal(calls, 0);
    assert.equal(reduced.get("ks-view").hidden, true);
    assert.equal(reduced.get("ks-show-3d").disabled, true);
    assert.match(reduced.get("ks-status").textContent, /减少动态效果/);
    for (const loader of [async () => { throw new Error("import failed"); }, async () => ({ WebGLRenderer: class { constructor() { throw new Error("WebGL unavailable"); } } })]) {
      const fallback = fakePage();
      globalThis.window = fallback.window;
      mountKnowledgeSpace(fallback.doc, loader);
      assert.equal(fallback.get("ks-view").hidden, true);
      assert.equal(fallback.get("ks-show-3d").disabled, false);
      await fallback.get("ks-show-3d").events.click();
      assert.equal(fallback.get("ks-view").hidden, true);
      assert.equal(fallback.get("ks-show-list").attrs["aria-pressed"], "true");
      assert.equal(fallback.get("ks-show-3d").disabled, true);
      assert.match(fallback.get("ks-status").textContent, /3D 不可用.*列表/);
      assert.equal(fallback.doc.querySelectorAll().length, 11);
    }
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});

test("科目主页仍以正文为默认入口，样例独立且 5 张视频卡未改变", () => {
  const html = read("gs/index.html");
  assert.match(html, /<a class="content-card chapter-card chapter-card--lead" href="gs1\.html">/);
  const chapterEnd = html.indexOf("</section>", html.indexOf('aria-labelledby="chapters-title"'));
  const videoStart = html.indexOf('aria-labelledby="video-one-title"');
  assert.ok(chapterEnd > 0 && videoStart > chapterEnd);
  assert.match(html.slice(chapterEnd, videoStart), /<a href="ch1-knowledge-space\.html">[^<]*第一章[^<]*3D 知识空间[^<]*样例[^<]*<\/a>/);
  assert.match(html, /href="practice\.html">题库<\/a>/);
  assert.match(html, /href="mindmap\.html">导图<\/a>/);
  const gallery = html.slice(videoStart, html.indexOf("</section>", videoStart));
  const expectedGallery = [
    ["gs1.html#point-1", "函数：定义域与基本性质"],
    ["gs1.html#point-3", "极限基础：存在条件、未定式、抓大头与化简"],
    ["gs1.html#point-5", "无穷小、无穷大与等价替换"],
    ["gs1.html#point-7", "两个重要极限、洛必达衔接与渐近线"],
    ["gs1.html#point-9", "连续：定义、间断点与连续函数性质"]
  ];
  const actual = [...gallery.matchAll(/<a class="content-card video-card" href="([^"]+)"[\s\S]*?<h3 class="content-card__title">([^<]+)<\/h3>[\s\S]*?<\/a>/g)].map((m) => m.slice(1, 3));
  assert.deepEqual(actual, expectedGallery);
  assert.doesNotMatch(gallery, /<video\b|data-video-src=/);
});

test("原讲义字节数锁定，11 个目标锚点和标题存在", () => {
  const source = readFileSync(new URL("gs/gs1.html", ROOT));
  assert.equal(source.byteLength, 546918);
  const html = source.toString("utf8");
  for (const [, href, , label] of expected) {
    const anchor = href.split("#")[1];
    const pos = html.indexOf(`id="${anchor}"`);
    assert.ok(pos >= 0, href);
    const head = html.slice(pos, html.indexOf("</header>", pos));
    assert.ok(head.includes(`<h2 class="topic-title">${label}</h2>`), href);
  }
});

test("CI 登记知识空间测试，同时保留 C 语言测试末尾约束", () => {
  const workflow = read(".github/workflows/check.yml");
  assert.match(workflow, /^ {8}run: node --test [^\r\n]* tests\/content-math-ch1-knowledge-space\.mjs tests\/content-c-practice-viz\.mjs$/mu);
  assert.equal((workflow.match(/tests\/content-math-ch1-knowledge-space\.mjs/g) || []).length, 1);
});
