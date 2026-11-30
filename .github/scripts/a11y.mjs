// 可访问性检查：用 axe-core 扫描关键页面，把结果写进 CI 摘要。
// A11Y_FAIL=1 时出现 serious/critical 问题即失败（CI 已开启）。
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import { appendFileSync } from "node:fs";

const BASE = process.env.SITE_BASE || "http://127.0.0.1:8080/";
const PAGES = [
  "index.html", "gs/index.html", "gs/ch1-knowledge-space.html", "gs/gs1.html", "gs/gs1.html#point-2", "gs/gs1.html#point-4", "gs/gs1.html#point-10", "gs/gs1.html#point-11", "gs/gs45.html", "yy/index.html", "yy/yy5.html",
  "c/index.html", "jsj/index.html", "wy/index.html", "wy/html5/semantic.html", "wy/html/quiz.html",
  "wy/ch1/index.html", "wy/ch2/index.html", "wy/ch1/s11.html", "wy/ch1/s13.html", "wy/ch2/s21.html", "wy/ch2/s22.html", "wy/ch2/s24.html",
  "wl/index.html", "wl/ch1/index.html", "wl/ch1/s11.html", "wl/ch2/s26.html", "wl/ch3/s34.html", "wl/ch5/s53.html", "wl/ch6/s61.html",
  "notes/index.html", "notes/network.html", "notes/web.html", "notes/map.html", "notes/sources.html",
  "notes/network-review.html#n11-rip-distance-vector", "notes/web-review.html#form-structure-ownership",
  "study/index.html", "study/overview.html", "search.html",
  "study/ks-math.html", "study/ks-c.html", "study/ks-jsj.html", "study/ks-yy.html", "study/ks-wy.html", "study/ks-wl.html",
  "study/graph.html", "study/index.html#/mistakes", "tower/index.html", "search.html?q=极限", "search.html?q=RIP"
];
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const rows = [];
let serious = 0;
async function loadPage(page, path) {
  let lastError;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      await page.goto(BASE + path, { waitUntil: "domcontentloaded", timeout: 30000 });
      return null;
    } catch (error) {
      lastError = error;
      if (attempt === 1) await page.waitForTimeout(1000);
    }
  }
  return lastError;
}
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  for (const p of PAGES) {
    const page = await ctx.newPage();
    const loadError = await loadPage(page, p);
    if (loadError) {
      serious += 1;
      rows.push(`| ${w} | ${p} | critical | navigation-error | 1 |`);
      console.error(`页面载入失败（重试后）：${p}`, loadError);
      await page.close();
      continue;
    }
    const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    for (const v of r.violations) {
      if (v.impact === "serious" || v.impact === "critical") serious += v.nodes.length;
      rows.push(`| ${w} | ${p} | ${v.impact} | ${v.id} | ${v.nodes.length} |`);
    }
    await page.close();
  }
  await ctx.close();
}
await browser.close();
const text = [
  "## 可访问性抽查（axe-core，WCAG 2.1 A/AA）", "",
  `- 页面：${PAGES.length} 个 × 2 种宽度`, `- 问题条目：${rows.length}`, `- serious/critical 节点数：${serious}`, "",
  rows.length ? "| 宽度 | 页面 | 级别 | 规则 | 节点数 |\n|---|---|---|---|---|\n" + rows.join("\n") : "未发现问题。", ""
].join("\n");
console.log(text);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, text + "\n");
process.exit(process.env.A11Y_FAIL === "1" && serious ? 1 : 0);
