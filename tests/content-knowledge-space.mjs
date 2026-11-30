import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { relative, sep } from "node:path";
import { test } from "node:test";
import { readNodes, filterEdges, placeLabels, spreadPoints, mountKnowledgeSpace } from "../assets/js/features/knowledge-space.js";

const ROOT = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, ROOT), "utf8");
const page = read("gs/ch1-knowledge-space.html");
const js = read("assets/js/features/knowledge-space.js");
const css = read("assets/css/knowledge-space.css");
// Exact inventory snapshot for the only knowledge-space page in batch A.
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

const inventory = new Map([["gs/ch1-knowledge-space.html", expected]]);
const decode = (s) => s.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (whole, name) => {
  if (name[0] === "#") return String.fromCodePoint(name[1].toLowerCase() === "x" ? parseInt(name.slice(2), 16) : Number(name.slice(1)));
  return { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " }[name.toLowerCase()] ?? whole;
});
const plain = (s) => decode(s.replace(/<[^>]*>/g, "")).trim();
function attr(tag, name) {
  return tag.match(new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i"))?.slice(1).find((v) => v !== undefined);
}
function linksIn(html) {
  return [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)].filter((m) => attr(m[1], "data-topic-id") !== undefined)
    .map((m) => ({ id: attr(m[1], "data-topic-id"), href: decode(attr(m[1], "href") || ""), label: plain(m[2]) }));
}
function directory(html) {
  const start = html.match(/<section\b[^>]*\bid=["']ks-list["'][^>]*>/i);
  assert.ok(start, "static directory missing");
  assert.doesNotMatch(start[0], /\bhidden\b/);
  const end = html.indexOf("</section>", start.index + start[0].length);
  assert.ok(end > start.index);
  return html.slice(start.index, end);
}
function targetFor(path, href) {
  assert.ok(href && !/^(?:[a-z][\w+.-]*:|\/)/i.test(href), href);
  const target = new URL(href, new URL(path, ROOT));
  const file = relative(fileURLToPath(ROOT), fileURLToPath(target)).split(sep).join("/");
  return { file, anchor: decodeURIComponent(target.hash.slice(1)) };
}
function trackedHtml() {
  return execFileSync("git", ["ls-files", "-z", "--", "*.html"], { cwd: fileURLToPath(ROOT), encoding: "utf8" }).split("\0").filter(Boolean);
}
function groupsIn(html) {
  return [...html.matchAll(/<div\b[^>]*data-ks-group="([^"]+)"[^>]*>\s*<h3>([^<]+)<\/h3>\s*<ul>([\s\S]*?)<\/ul>\s*<\/div>/g)]
    .map((m) => ({ id: m[1], title: plain(m[2]), links: linksIn(m[3]) }));
}
const groups = groupsIn(directory(page));
const mockLinks = groups.flatMap((g) => g.links.map((link) => ({ ...link, group: g.id, groupTitle: g.title })));
function mockDirectory() {
  return groups.map((g) => ({ dataset: { ksGroup: g.id }, querySelector: () => ({ textContent: g.title }),
    querySelectorAll: () => g.links.map((link) => ({ dataset: { topicId: link.id }, textContent: link.label,
      getAttribute: (name) => name === "href" ? link.href : null, addEventListener() {}, focus() {} })) }));
}

test("tracked knowledge-space pages: inventory titles, topic IDs, existing local files/anchors, and noscript parity", () => {
  const paths = trackedHtml(), tracked = new Set(paths);
  const topics = JSON.parse(read("data/topics.json"));
  const cards = JSON.parse(read("data/topic-cards.json"));
  const ids = new Set([...topics.topics.map((t) => t.id), ...Object.keys(cards.cards)]);
  const discovered = paths.filter((path) => /<script\b[^>]*\bsrc=["'][^"']*\/knowledge-space\.js["']/i.test(read(path)));
  assert.deepEqual([...discovered].sort(), [...inventory.keys()].sort());
  for (const path of discovered) {
    const html = read(path), actual = linksIn(directory(html)), rows = inventory.get(path);
    assert.deepEqual(actual.map(({ id, label }) => [id, label]), rows.map(([id, , , label]) => [id, label]));
    const fallback = [...html.matchAll(/<noscript\b[^>]*>([\s\S]*?)<\/noscript>/gi)].flatMap((m) => linksIn(m[1]));
    assert.deepEqual(fallback, actual, path);
    for (const [i, link] of actual.entries()) {
      assert.ok(ids.has(link.id), link.id);
      const { file, anchor } = targetFor(path, link.href);
      assert.equal(`${file}${anchor ? `#${anchor}` : ""}`, rows[i][1]);
      assert.ok(tracked.has(file), file);
      if (anchor) assert.ok([...read(file).matchAll(/<[a-z][^>]*>/gi)].some((m) => attr(m[0], "id") === anchor), `${file}#${anchor}`);
    }
  }
});

test("ch1 static directory, group headings, no-script links and original titles are unchanged", () => {
  const actual = groups.flatMap((g) => g.links);
  assert.deepEqual(groups.map(({ id, title }) => [id, title]), expectedSections);
  assert.deepEqual(actual, expected.map(([id, href, , label]) => ({ id, href: href.replace(/^gs\//, ""), label })));
  const fallback = [...page.matchAll(/<noscript\b[^>]*>([\s\S]*?)<\/noscript>/gi)].flatMap((m) => linksIn(m[1]));
  assert.deepEqual(fallback, actual);
  assert.match(page, /<noscript>[\s\S]*?href="gs1\.html"[\s\S]*?href="mindmap\.html"[\s\S]*?<\/noscript>/);
  assert.match(page, /<title>[^<]*3D 知识空间[^<]*样例[^<]*<\/title>/);
  assert.match(page, /<h1\b[^>]*>[^<]*3D 知识空间[^<]*样例/);
  assert.match(page, /<a[^>]+href="#main"/);
  assert.match(page, /<main\b[^>]*id="main"/);
  assert.doesNotMatch(page, /<video\b|\.mp4\b/);
  const nodes = readNodes({ querySelectorAll: () => mockDirectory() });
  assert.deepEqual(nodes.map(({ link, ...node }) => node), mockLinks);
});

test("dependency data yields exactly the existing 14 ch1 edges; no hardcoded nodes or edges in runtime", () => {
  const nodes = readNodes({ querySelectorAll: () => mockDirectory() });
  const edges = filterEdges(JSON.parse(read("data/dependencies.json")), nodes);
  assert.deepEqual(edges.map((e) => [e.prerequisiteId, e.topicId, e.strength]), expectedEdges);
  assert.equal(edges.length, 14);
  assert.doesNotMatch(js, /\bmath\.[\w.]|CH1_EDGES|topic-kit-data/);
  assert.throws(() => filterEdges({}, nodes), /Invalid dependencies/);
  assert.match(js, /loadDeps\(new URL\(path, doc\.baseURI\)\)/);
  assert.match(page, /data-ks-root data-deps="\.\.\/data\/dependencies\.json"/);
});

const intersects = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
function checkLabels(boxes, viewport) {
  for (const [i, a] of boxes.entries()) {
    assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.width <= viewport.width && a.y + a.height <= viewport.height);
    for (const b of boxes.slice(i + 1)) assert.ok(!intersects(a, b), `${a.id} overlaps ${b.id}`);
  }
}
test("screen-space label placement: focus wins, visible rectangles do not overlap or escape at either width", () => {
  for (const viewport of [{ width: 320, height: 450 }, { width: 1100, height: 600 }]) {
    const input = Array.from({ length: 11 }, (_, id) => ({ id, priority: id, x: viewport.width - 5, y: 5, width: 180, height: 48 }));
    const before = JSON.stringify(input);
    const boxes = placeLabels(input, viewport);
    assert.equal(boxes[0].id, 10);
    assert.ok(boxes.length < input.length && boxes.length >= 1);
    const centered = placeLabels(input.map((r) => ({ ...r, x: viewport.width / 2, y: viewport.height / 2 })), viewport);
    assert.ok(centered.length > 1);
    checkLabels(centered, viewport);
    checkLabels(boxes, viewport);
    assert.equal(JSON.stringify(input), before);
  }
  const viewport = { width: 150, height: 95 };
  const crowded = [1, 4, 3, 2].map((priority) => ({ id: priority, priority, x: 75, y: 47, width: 130, height: 75 }));
  assert.deepEqual(placeLabels(crowded, viewport).map((b) => b.id), [4]);
});

test("projected nodes retain separation after edge-on rotation and for a 29-node group", () => {
  for (const width of [320, 1100]) for (const count of [1, 11, 29, 90]) {
    const height = 450, points = Array.from({ length: count }, (_, id) => ({ id, x: width / 2, y: height / 2, z: id }));
    const placed = spreadPoints(points, { width, height });
    assert.equal(placed.length, count);
    assert.deepEqual(placed.map((p) => [p.id, p.z]), points.map((p) => [p.id, p.z]));
    for (const [i, a] of placed.entries()) {
      assert.ok(a.x > 0 && a.y > 0 && a.x < width && a.y < height);
      for (const b of placed.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) + 1e-8 >= a.minDistance);
    }
  }
});

test("local ESM and CSS only, old files removed, on-demand rendering and accessibility controls", () => {
  assert.match(page, /<script type="module" src="\.\.\/assets\/js\/features\/knowledge-space\.js"><\/script>/);
  for (const file of ["site-unify", "site-shell", "knowledge-space"]) assert.ok(page.includes(`href="../assets/css/${file}.css"`));
  for (const file of ["assets/js/features/math-ch1-knowledge-space.js", "assets/css/math-ch1-knowledge-space.css", "tests/content-math-ch1-knowledge-space.mjs"]) assert.equal(existsSync(new URL(file, ROOT)), false);
  assert.doesNotMatch(page, /math-ch1-knowledge-space\.(?:js|css)/);
  assert.deepEqual([...js.matchAll(/\bimport\("([^"]+)"\)/g)].map((m) => m[1]), ["../vendor/three.min.js"]);
  assert.doesNotMatch(js, /https?:\/\/|OrbitControls|CSS2DRenderer|Sprite|CanvasTexture|FontLoader|unpkg|cdnjs|jsdelivr|skypack|esm\.sh/);
  assert.doesNotMatch(css, /https?:\/\/|@import/);
  assert.match(js, /powerPreference: "low-power"/);
  assert.match(js, /setPixelRatio\(Math\.min\(window\.devicePixelRatio \|\| 1, 2\)\)/);
  assert.match(js, /new IntersectionObserver/);
  assert.match(js, /raycaster\.intersectObjects/);
  assert.match(js, /pointerdown/);
  assert.match(js, /pointermove/);
  assert.match(js, /ArrowRight: 1/);
  assert.match(css, /@media\s*\(prefers-reduced-motion: reduce\)/);
  assert.match(css, /:focus-visible/);
  // Inspect leaf rules, including those inside media queries, without conflating selectors.
  const rules = [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .map(([, selectors, declarations]) => ({ selectors: selectors.split(",").map((selector) => selector.trim()), declarations }));
  const focusRules = rules.filter(({ selectors }) => selectors.some((selector) => selector.includes(":focus-visible")));
  for (const { selectors, declarations } of focusRules) {
    assert.doesNotMatch(declarations, /(?:^|;)\s*(?:position|transform|top|left)\s*:/i, selectors.join(", "));
    assert.ok(!selectors.includes(".ks-skip"), "skip hiding must not share focus-visible selectors");
  }
  for (const tag of ["a", "button", "select"]) {
    const rule = focusRules.find(({ selectors }) => selectors.includes(`.ks-page ${tag}:focus-visible`));
    assert.ok(rule, `missing focus outline for ${tag}`);
    assert.match(rule.declarations, /(?:^|;)\s*outline:\s*3px solid #1458aa\s*;/);
    assert.match(rule.declarations, /(?:^|;)\s*outline-offset:\s*3px\s*;/);
  }
  const skip = rules.find(({ selectors, declarations }) => selectors.includes(".ks-skip") && /transform:\s*translateY\(-180%\)/.test(declarations));
  assert.ok(skip, "missing skip-link hiding rule");
  assert.deepEqual(skip.selectors, [".ks-skip"]);
  assert.match(skip.declarations, /(?:^|;)\s*position:\s*absolute\s*;/);
  const skipFocus = rules.find(({ selectors }) => selectors.includes(".ks-skip:focus"));
  assert.ok(skipFocus, "missing skip-link focus rule");
  assert.match(skipFocus.declarations, /(?:^|;)\s*transform:\s*none\s*;/);
  assert.match(page, /id="ks-view" hidden/);
  assert.match(page, /id="ks-stage" aria-hidden="true"/);
  assert.match(page, /id="ks-show-3d"[^>]*>打开 3D<\/button>/);
  assert.match(page, /id="ks-show-list"[^>]*>列表<\/button>/);
  const remoteAssets = /<(?:script|link)\b[^>]*(?:src|href)="https?:\/\//g;
  assert.deepEqual([...page.matchAll(remoteAssets)].map((m) => m[0]), ['<link rel="canonical" href="https://']);
});

function fakePage({ reduced = false, narrow = true } = {}) {
  const element = () => ({ hidden: false, disabled: false, textContent: "", attrs: {}, events: {}, dataset: {}, style: {},
    addEventListener(type, callback) { this.events[type] = callback; },
    setAttribute(name, value) { this.attrs[name] = value; }, contains() { return false; }, focus() {}, append() {}, prepend() {}, remove() {}, replaceChildren() {} });
  const ids = ["ks-controls", "ks-view", "ks-stage", "ks-labels", "ks-show-3d", "ks-show-list", "ks-status", "ks-view-controls"];
  const elements = new Map(ids.map((id) => [id, element()]));
  elements.get("ks-view").hidden = true; elements.get("ks-controls").hidden = true;
  const doc = { createElement: element, activeElement: null, baseURI: "file:///site/gs/sample.html" };
  elements.get("ks-stage").ownerDocument = doc;
  doc.addEventListener = () => {};
  const root = { ownerDocument: doc, dataset: { deps: "../data/dependencies.json" }, querySelector: (selector) => elements.get(selector.slice(1)), querySelectorAll: mockDirectory };
  const window = { addEventListener() {}, matchMedia: (query) => ({ matches: query.includes("reduced-motion") ? reduced : narrow, addEventListener() {} }) };
  return { root, window, get: (id) => elements.get(id) };
}
test("mobile defaults to links, reduced motion never imports, import and WebGL failures retain the list", async () => {
  const previousWindow = globalThis.window;
  try {
    let calls = 0;
    const reduced = fakePage({ reduced: true });
    globalThis.window = reduced.window;
    mountKnowledgeSpace(reduced.root, async () => { calls++; throw new Error("must not load"); });
    assert.equal(calls, 0);
    assert.equal(reduced.get("ks-view").hidden, true);
    assert.equal(reduced.get("ks-show-3d").disabled, true);
    assert.match(reduced.get("ks-status").textContent, /减少动态效果/);
    for (const loader of [async () => { throw new Error("import failed"); }, async () => ({ WebGLRenderer: class { constructor() { throw new Error("WebGL unavailable"); } } })]) {
      const fallback = fakePage(); globalThis.window = fallback.window;
      mountKnowledgeSpace(fallback.root, loader, async () => { throw new Error("offline"); });
      assert.equal(fallback.get("ks-view").hidden, true);
      assert.equal(fallback.get("ks-show-3d").disabled, false);
      await fallback.get("ks-show-3d").events.click();
      assert.equal(fallback.get("ks-view").hidden, true);
      assert.equal(fallback.get("ks-show-list").attrs["aria-pressed"], "true");
      assert.equal(fallback.get("ks-show-3d").disabled, true);
      assert.match(fallback.get("ks-status").textContent, /3D 不可用.*列表/);
      assert.equal(readNodes(fallback.root).length, 11);
    }
  } finally {
    if (previousWindow === undefined) delete globalThis.window; else globalThis.window = previousWindow;
  }
});

test("dependency fetch failure keeps the successfully initialized scene and reports the missing relations", async () => {
  const previousWindow = globalThis.window, previousIO = globalThis.IntersectionObserver;
  const p = fakePage();
  class SceneObject { add() {} }
  class Disposable { dispose() {} }
  const THREE = {
    WebGLRenderer: class { constructor() { this.domElement = p.root.ownerDocument.createElement(); } setPixelRatio() {} },
    Scene: SceneObject, Group: SceneObject, PerspectiveCamera: class {},
    DirectionalLight: class { position = { set() {} }; }, AmbientLight: class {},
    IcosahedronGeometry: Disposable, MeshStandardMaterial: Disposable, Mesh: class {},
    Vector3: class {}, Vector2: class {}, Raycaster: class {}
  };
  try {
    globalThis.window = p.window;
    // Leave the mock stage outside the viewport: no frame or real WebGL is required.
    globalThis.IntersectionObserver = class { observe() {} disconnect() {} };
    const requests = [];
    mountKnowledgeSpace(p.root, async () => THREE, async (url) => { requests.push(url.href); throw new Error("offline"); });
    await p.get("ks-show-3d").events.click();
    assert.deepEqual(requests, ["file:///site/data/dependencies.json"]);
    assert.equal(p.get("ks-view").hidden, false);
    assert.match(p.get("ks-status").textContent, /先修关系未加载/);
    assert.equal(p.get("ks-show-3d").attrs["aria-pressed"], "true");
    assert.equal(readNodes(p.root).length, 11);
  } finally {
    if (previousWindow === undefined) delete globalThis.window; else globalThis.window = previousWindow;
    if (previousIO === undefined) delete globalThis.IntersectionObserver; else globalThis.IntersectionObserver = previousIO;
  }
});

test("E1 and D1 kit hrefs remain unchanged", async () => {
  const { TOPIC_KIT_BY_ID } = await import("../assets/js/features/topic-kit-data.js");
  assert.equal(Object.keys(TOPIC_KIT_BY_ID).length, 104);
  const d1 = Object.entries(TOPIC_KIT_BY_ID).filter(([, kit]) => kit.batch === "D1" && kit.pageKey === "gs1" && kit.subjectId === "math");
  assert.equal(d1.length, 11);
  d1.sort(([, a], [, b]) => Number(a.anchor.slice(6)) - Number(b.anchor.slice(6)));
  assert.deepEqual(d1.map(([id, kit]) => [id, kit.lectureHref, kit.mindmap.href]), expected.map((row) => row.slice(0, 3)));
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

test("CI, sitemap, and axe include the knowledge-space page; page count remains 152", () => {
  const workflow = read(".github/workflows/check.yml");
  assert.match(workflow, /^ {8}run: node --test [^\r\n]* tests\/content-knowledge-space\.mjs tests\/content-c-practice-viz\.mjs$/mu);
  assert.equal((workflow.match(/tests\/content-knowledge-space\.mjs/g) || []).length, 1);
  assert.doesNotMatch(workflow, /tests\/content-math-ch1-knowledge-space\.mjs/);
  const sitemap = read("sitemap.xml");
  assert.equal((sitemap.match(/\/gs\/ch1-knowledge-space\.html<\/loc>/g) || []).length, 1);
  assert.ok(sitemap.indexOf("/gs/ch1-knowledge-space.html</loc>") < sitemap.indexOf("/gs/gs1.html</loc>"));
  assert.match(read(".github/scripts/a11y.mjs"), /"gs\/ch1-knowledge-space\.html"/);
  assert.match(read("tests/stage5-site-upgrade.mjs"), /assert\.equal\(pages\.length, 152\)/);
});
