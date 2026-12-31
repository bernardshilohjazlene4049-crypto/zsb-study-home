import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import test from "node:test";

const root = path.resolve(import.meta.dirname, "..");
const siteBase = "https://bernardshilohjazlene4049-crypto.github.io/zsb-study-home/";

function walk(dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if ([".git", "_site", "node_modules"].includes(entry.name) || (dir === root && entry.name === "_site-cloudflare")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walk(full));
    else if (entry.isFile() && entry.name.endsWith(".html")) files.push(full);
  }
  return files;
}

const pages = walk(root).sort();
const rel = (file) => path.relative(root, file).replaceAll("\\", "/");
const read = (file) => readFileSync(file, "utf8");
const head = (html) => (html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i) || [])[1] || "";
const redirectPages = new Set([
  "wy/html/attributes.html",
  "wy/html/basic.html",
  "wy/html/elements.html",
  "wy/html/head.html",
  "wy/html/intro.html",
  "wy/html5/intro.html"
]);

test("原站 152 页、七科自习室 27 页和原题 4 页均有绝对 canonical、模块和状态元信息", () => {
  const studyPages = pages.filter((file) => rel(file).startsWith("study/qike/"));
  const originals = pages.filter((file) => rel(file).startsWith("study/originals/"));
  assert.deepEqual(originals.map(rel).sort(), ["excel", "html", "index", "maya"].map((slug) => "study/originals/" + slug + ".html"));
  for (const file of originals) assert.match(head(read(file)), /name="zsb-status" content="ready"/, rel(file));
  assert.equal(pages.length - studyPages.length - originals.length, 152);
  assert.equal(studyPages.length, 27);
  const active = new Set(["index.html", "开始学习.html", "使用说明.html", "实验记录.html", "练习素材/index.html", "练习素材/office16/index.html"]);
  for (const file of studyPages) {
    const name = rel(file).slice("study/qike/".length);
    const content = read(file);
    if (active.has(name)) {
      assert.match(head(content), /name="zsb-status" content="ready"/, name);
      active.delete(name);
    } else {
      assert.match(head(content), /name="zsb-status" content="redirect"/, name);
      assert.match(head(content), /name="robots" content="noindex,follow"/, name);
      assert.match(head(content), /location\.replace\("index\.html#\//, name);
    }
  }
  assert.equal(active.size, 0);
  assert.ok(pages.map(rel).includes("study/exam.html"));
  for (const file of pages) {
    const name = rel(file);
    const h = head(read(file));
    const canonical = h.match(/<link\s+rel=["']canonical["']\s+href=["']([^"']+)["']/i)?.[1] || "";
    assert.equal(canonical.startsWith(siteBase), true, `${name} canonical 应为绝对站内 URL`);
    assert.doesNotMatch(canonical, /#/, `${name} canonical 不应保留片段`);
    assert.match(h, /<meta\s+name=["']zsb-module["']\s+content=["'][^"']+["']/i, `${name} 缺少 zsb-module`);
    assert.match(h, /<meta\s+name=["']zsb-status["']\s+content=["'](?:ready|staging|redirect|error)["']/i, `${name} 缺少合法 zsb-status`);
    assert.doesNotMatch((read(file).match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || "", /<[^>]+>/, `${name} title 不应含 HTML 标签`);
  }
});

test("七科自习室在不执行脚本时仍能从目录找到对应的纸笔资料", () => {
  const studyDir = path.join(root, "study", "qike");
  const index = path.join(studyDir, "index.html");
  const targets = new Set();
  for (const page of pages.filter((file) => file.startsWith(studyDir + path.sep))) {
    for (const [, route] of read(page).matchAll(/href="(?:\.\.\/)?index\.html#(\/[^"]+)"/g)) {
      targets.add(route);
    }
  }
  const body = read(index).match(/<noscript>\s*<main id="paper-guide"[\s\S]*?<\/main>\s*<\/noscript>/)?.[0];
  assert.ok(body, "纸笔学习目录需在关闭脚本时可访问");
  const links = new Map();
  for (const [, route, url] of body.matchAll(/<a id="(\/[^"]+)" href="([^"]+)"/g)) {
    assert.ok(!links.has(route), route);
    assert.match(url, /^(?:[^#]+\.pdf#page=[1-9]\d*|(?:开始学习|使用说明|练习素材\/index)\.html)$/);
    const destination = path.resolve(studyDir, url.split("#")[0]);
    assert.ok(destination.startsWith(studyDir + path.sep), url);
    assert.ok(statSync(destination).isFile(), url);
    links.set(route, url);
  }
  assert.ok(targets.size >= 104);
  const printable = read(path.join(studyDir, "实验记录.html"));
  const lessons = Array.from(printable.matchAll(/<article id="sheet-(\d+)"[^>]*>[\s\S]*?<a class="qr" href="[^"]+#(\/labs\/[a-z0-9-]+)"/g));
  assert.equal(lessons.length, 68);
  assert.equal(new Set(lessons.map(m => m[1])).size, 68);
  assert.equal(new Set(lessons.map(m => m[2])).size, 68);
  for (const [i, [, , route]] of lessons.entries()) {
    assert.equal(links.get(route), "打印试卷/13_68课实验记录单.pdf#page=" + (i+1), route);
  }
  assert.deepEqual(new Set(links.keys()), targets);
});

test("重定向页与完整内容页状态正确，旧 URL 保留", () => {
  for (const name of redirectPages) {
    const html = read(path.join(root, name));
    assert.match(head(html), /http-equiv=["']refresh["']/i, `${name} 应保留 meta refresh`);
    assert.match(head(html), /name=["']zsb-status["'] content=["']redirect["']/i, `${name} 状态应为 redirect`);
    assert.match(head(html), /name=["']robots["'] content=["']noindex,\s*follow["']/i, `${name} 应 noindex,follow`);
    assert.match(html, /location\.replace\(/i, `${name} 应保留脚本兜底`);
  }
  const s23 = read(path.join(root, "wy/ch2/s23.html"));
  assert.match(head(s23), /name=["']zsb-status["'] content=["']ready["']/i);
  assert.doesNotMatch(head(s23), /name=["']robots["'][^>]*noindex/i);
  assert.match(s23, /2\.3[\s\S]*meta/i);
});

test("85 个网页设计 HTML + CSS 考纲页面均有逐页学习配置，且零 JS 冗余页残留", () => {
  const guides = JSON.parse(read(path.join(root, "data/lesson-guides.json")));
  const webPages = pages.map(rel).filter((name) => name.startsWith("wy/"));
  assert.equal(webPages.some((name) => name.startsWith("wy/js/")), false);
  assert.equal(webPages.length, 85);
  assert.equal(Object.keys(guides.pages).length, 85);
  for (const name of webPages) {
    const guide = guides.pages[name];
    assert.ok(guide, `${name} 缺少学习配置`);
    assert.equal(typeof guide.focus, "string", `${name} focus`);
    assert.equal(guide.focus.length > 0, true, `${name} focus 不能为空`);
    assert.equal(guide.objectives.length, 3, `${name} objectives`);
    assert.equal(guide.checks.length, 3, `${name} checks`);
  }
});

test("统一课页层和共有运行器已接入", () => {
  const shell = read(path.join(root, "assets/js/site-shell.js"));
  const lecture = read(path.join(root, "assets/js/shell/lecture.js"));
  const upgrade = read(path.join(root, "assets/js/shell/lesson-upgrade.js"));
  const runner = read(path.join(root, "wy/playground.js"));
  assert.match(shell, /mountLessonStyles/);
  assert.match(shell, /assets\/css\/lesson-upgrade\.css/);
  assert.match(lecture, /enhanceLesson/);
  for (const token of ["lesson-brief", "lesson-review", "lesson-side-card", "factNote", "data-reference-filter", "data-example-filter"]) {
    assert.match(upgrade, new RegExp(token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
  for (const token of ["unhandledrejection", "tryit-copy", "event.source !== frame.contentWindow", "tryit-console"]) {
    assert.match(runner, new RegExp(token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
});

test("网页设计课页只保留当前分册静态目录，不重复全站导航", () => {
  for (const file of pages) {
    const html = read(file);
    const side = html.match(/<aside class="wy-side"[^>]*>([\s\S]*?)<\/aside>/i)?.[1];
    if (!side) continue;
    const links = (side.match(/<a\b/gi) || []).length;
    assert.equal(links <= 40, true, `${rel(file)} 静态侧栏仍有 ${links} 个链接`);
    const groups = (side.match(/<details class="wy-group"/g) || []).length;
    assert.equal(groups <= 1, true, `${rel(file)} 静态侧栏仍包含多个分册`);
  }
});

test("重点标签、404、搜索空状态和弹性盒先修关系已修正", () => {
  for (const file of pages) {
    const html = read(file);
    assert.doesNotMatch(html, /class="wy-note">常考<\/span>/, `${rel(file)} 仍有未声明依据的侧栏常考标签`);
    assert.doesNotMatch(html, /class="wy-context-link">常考<\/[^>]+>/, `${rel(file)} 仍有未声明依据的页首常考标签`);
  }
  const notFound = read(path.join(root, "404.html"));
  assert.match(notFound, /name="zsb-status" content="error"/);
  assert.match(notFound, /notes\/index\.html/);
  assert.match(notFound, /wy\/reference\/index\.html/);
  assert.match(read(path.join(root, "assets/js/site-search.js")), /srch-suggestions/);

  const topics = JSON.parse(read(path.join(root, "data/topics.json")));
  const flex = topics.topics.find((topic) => topic.id === "web.css.flexbox");
  assert.deepEqual(flex.prereq_ids, ["web.css.layout"]);
  const deps = JSON.parse(read(path.join(root, "data/dependencies.json")));
  const edge = deps.edges.find((item) => item.topicId === "web.css.flexbox");
  assert.equal(edge.prerequisiteId, "web.css.layout");
});

test("新课程层依赖进入 PWA 预缓存清单", () => {
  const workflowBuild = read(path.join(root, ".github/scripts/sw-build.mjs"));
  const testBuild = read(path.join(root, "tests/stage3-sw.mjs"));
  for (const file of ["assets/css/lesson-upgrade.css", "assets/js/shell/lesson-upgrade.js", "data/lesson-guides.json"]) {
    assert.match(workflowBuild, new RegExp(file.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    assert.match(testBuild, new RegExp(file.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
});

test("窄屏回顶按钮仅上滑显示、满足 44px 触控尺寸并为正文留出空间", () => {
  const shell = read(path.join(root, "assets/js/site-shell.js"));
  const styles = read(path.join(root, "assets/css/linen-cobalt.css"));
  assert.match(shell, /var scrollingUp = currentScrollY < lastScrollY;/, "必须检测滚动方向");
  assert.match(shell, /currentScrollY > 480 && \(!isNarrowViewport \|\| scrollingUp\)/, "窄屏只在超过阈值且上滑时显示");
  assert.match(shell, /matchMedia\("\(max-width: 820px\)"\)/, "滚动方向限制只应用于窄屏");
  assert.match(shell, /aria-label", "↑ 顶部，回到页面顶部"/, "可访问名称必须包含按钮可见文字");
  assert.match(shell, /prefers-reduced-motion: reduce/, "点击回顶必须尊重减少动态效果设置");
  assert.match(styles, /@media \(max-width: 820px\)[\s\S]*?\.lg-top-fab\s*\{[\s\S]*?width:\s*44px;[\s\S]*?height:\s*44px;/, "窄屏按钮必须至少为 44×44px");
  assert.match(styles, /main\.site-main\s*\{[^}]*padding-bottom:\s*60px;/, "正文底部须为按钮和底栏预留空间");
  const button = styles.match(/\.lg-top-fab\s*\{([^}]+)\}/)?.[1];
  assert.ok(button, "主题保留回顶入口样式");
  assert.doesNotMatch(button, /\b(?:animation|transition)\s*:/, "回顶入口显示时无需额外动画");
});

test("HTML5 特性检测在禁止读取本地存储的隔离预览中继续显示其余结果", async () => {
  const {runInNewContext} = await import("node:vm");
  const page = readFileSync(path.join(root, "wy/html5/browsers.html"), "utf8");
  const sample = page.match(/<textarea class="tryit-code"[^>]*>([\s\S]*?)<\/textarea>/)[1]
    .replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&#x27;", "'")
    .replaceAll("&quot;", '"').replaceAll("&amp;", "&");
  const code = sample.match(/<script>([\s\S]*?)<\/script>/)[1];
  assert.match(page, /<iframe class="tryit-preview" sandbox="allow-scripts"/);
  for (const denied of [true,false]) {
    const out = {};
    const doc = {
      getElementById: () => out,
      createElement: tag => tag==="video" ? {canPlayType(){}} : {getContext(){}}
    };
    const sandbox = {document: doc, window: {}};
    Object.defineProperty(sandbox.window, "localStorage", {get() {
      if (denied) throw Object.assign(Error("storage unavailable"),{name:"SecurityError"});
      return {};
    }});
    runInNewContext(code, sandbox, {timeout:500});
    assert.match(out.textContent,/video: true/);
    assert.match(out.textContent,/canvas: true/);
    assert.match(out.textContent,denied ? /localStorage: .*限制/ : /localStorage: true/);
  }
});
