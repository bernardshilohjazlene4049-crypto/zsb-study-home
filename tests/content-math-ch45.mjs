import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { MATH_CH45_PRACTICE_IDS, mathCh45VisualHref, mountMathCh45Visuals } from "../assets/js/features/math-ch45-visuals.js";

const ROOT = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, ROOT), "utf8");
const DISPUTED = ["36-7", "38-2", "46-5", "补-5"];
const COUNTS = [18, 8, 11, 2, 5, 4, 5, 2, 1, 4, 8, 6, 6];
const EXPECTED = COUNTS.flatMap((n, i) => Array.from({ length: n }, (_, j) => `${36 + i}-${j + 1}`))
  .concat(Array.from({ length: 9 }, (_, j) => `补-${j + 1}`))
  .filter((id) => !DISPUTED.includes(id));

class Element {
  constructor(tagName) {
    this.tagName = tagName;
    this.children = [];
    this.dataset = {};
    this.textContent = "";
    this.attributes = {};
  }
  appendChild(el) { el.parentNode = this; this.children.push(el); return el; }
  setAttribute(name, value) { this.attributes[name] = value; }
  insertAdjacentElement(position, el) {
    assert.equal(position, "afterend");
    const siblings = this.parentNode.children;
    siblings.splice(siblings.indexOf(this) + 1, 0, el);
    el.parentNode = this.parentNode;
    return el;
  }
  querySelector(selector) {
    return this.children.find((el) => {
      if (selector === "span.practice-id") return el.tagName === "span" && el.className === "practice-id";
      if (selector === "details.practice-solution") return el.tagName === "details" && el.className === "practice-solution";
      if (selector === "[data-math-ch45-visual]") return !!el.dataset.mathCh45Visual;
      return false;
    }) || null;
  }
}
function card(id, withSolution = true) {
  const el = new Element("article");
  const number = el.appendChild(new Element("span"));
  number.className = "practice-id";
  number.textContent = ` ${id} `;
  const stem = el.appendChild(new Element("div"));
  stem.className = "question-stem";
  if (withSolution) el.appendChild(new Element("details")).className = "practice-solution";
  return el;
}

test("85 道白名单、SVG 文件与排除题号精确一致，所有图都有非空文字", () => {
  assert.equal(EXPECTED.length, 85);
  assert.deepEqual(MATH_CH45_PRACTICE_IDS, EXPECTED);
  assert.equal(new Set(MATH_CH45_PRACTICE_IDS).size, 85);
  const folder = "assets/mindmaps/math/ch45/";
  assert.deepEqual(readdirSync(new URL(folder, ROOT)).sort(), EXPECTED.map((id) => `${id.replace("补", "extra")}.svg`).sort());
  for (const id of DISPUTED) assert.equal(mathCh45VisualHref(id), null);
  for (const id of EXPECTED) {
    const svg = read(mathCh45VisualHref(id));
    assert.ok(svg.includes(`data-practice-id="${id}"`));
    for (const marker of ["原题", "本考点套路", "解题过程", "源稿答案"]) assert.ok(svg.includes(marker), `${id} 缺少 ${marker}`);
    assert.match(svg, /<title[^>]*>[^<]+<\/title>/u);
    assert.match(svg, /<desc[^>]*>[\s\S]+?<\/desc>/u);
    const nodes = [...svg.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/gu)];
    assert.ok(nodes.length >= 8, `${id} 文本节点不足`);
    for (const node of nodes) assert.ok(node[1].replace(/<[^>]*>/g, "").trim(), `${id} 空 text`);
    assert.doesNotMatch(svg, /<text\b[^>]*\/>|<script\b|<foreignObject\b|(?:href|src)\s*=\s*["'](?:https?:|\/\/)|mermaid\s*\.\s*(?:js|initialize)/iu);
  }
});

test("按既有 practice-id 注入 85 份图，重复挂载不改题干、解答、交互块或缺号", () => {
  const cards = EXPECTED.map((id, i) => card(id, i !== 0));
  const excluded = [...DISPUTED, "unknown"].map((id) => card(id));
  const allCards = [...cards, ...excluded];
  const head = new Element("head");
  const interactive = new Element("section");
  interactive.id = "viz-37-4";
  const doc = {
    head,
    createElement: (tag) => new Element(tag),
    querySelectorAll(selector) { assert.equal(selector, "article.question-card.practice-card"); return allCards; },
    querySelector(selector) { return head.children.find((el) => el.dataset.mathCh45VisualStyle === "true") || null; }
  };
  const originals = allCards.map((el) => el.children.slice());
  assert.equal(mountMathCh45Visuals(doc), 85);
  assert.equal(mountMathCh45Visuals(doc), 0);
  assert.equal(head.children.length, 1);
  assert.match(head.children[0].href, /assets\/css\/math-ch45-visuals\.css$/u);
  cards.forEach((el, i) => {
    const fig = el.children.at(-1);
    assert.deepEqual(el.children.slice(0, -1), originals[i]);
    assert.equal(fig.dataset.mathCh45Visual, EXPECTED[i]);
    const link = fig.children[1];
    assert.ok(
      !("aria-label" in link.attributes) || link.attributes["aria-label"].includes("点击图片查看完整大图"),
      `${EXPECTED[i]} 链接的 aria-label 必须包含可见提示文字`
    );
    const image = link.children[0];
    assert.equal(image.loading, "lazy");
    assert.equal(image.decoding, "async");
    assert.ok(image.src.endsWith(mathCh45VisualHref(EXPECTED[i])));
  });
  excluded.forEach((el, i) => assert.deepEqual(el.children, originals[cards.length + i]));
  assert.equal(interactive.id, "viz-37-4");
  assert.equal(interactive.children.length, 0);
});

test("gs45 启动独立于 gs1 导图 hook，使用 root 和 catch", () => {
  const source = read("assets/js/page-study.js");
  const startup = source.slice(source.indexOf("  injectTopicRatings();\n  mountTopicKits();"));
  assert.match(startup, /if\s*\(pageKey === "gs45"\)\s*\{\s*void import\(new URL\("assets\/js\/features\/math-ch45-visuals\.js", root\)\.href\)\s*\.then\(\(\{ mountMathCh45Visuals \}\) => mountMathCh45Visuals\(\)\)\s*\.catch\(\(\) => \{\}\);\s*\}/u,
    "gs45 仅在专用启动分支加载且捕获失败");
  assert.equal(source.match(/assets\/js\/features\/math-ch45-visuals\.js/g)?.length, 1);
  const foldStart = source.indexOf("function foldGs1MindmapEntry(");
  const foldEnd = source.indexOf("function mountTopicKits(", foldStart);
  assert.ok(foldStart >= 0 && foldEnd > foldStart);
  const fold = source.slice(foldStart, foldEnd);
  assert.doesNotMatch(fold, /math-ch45-visuals/u);
  assert.match(fold, /new URL\("assets\/js\/features\/math-ch1-mindmaps\.js", root\)/u);
  assert.ok(fold.includes(".catch(() => {})"));
});

test("完整页：85 张原练习卡和交互 37-4 保留，缺号、gs1 与视频未被接入", () => {
  const html = read("gs/gs45.html");
  const ids = [...html.matchAll(/<article\b[^>]*class="[^"]*\bquestion-card\b[^"]*\bpractice-card\b[^"]*"[^>]*>[\s\S]*?<span\b[^>]*class="practice-id"[^>]*>([^<]+)<\/span>/gu)].map((m) => m[1].trim());
  assert.deepEqual(ids, EXPECTED);
  for (const id of DISPUTED) assert.ok(!ids.includes(id));
  assert.match(html, /id="viz-37-4"/u);
  assert.match(html, /<script src="\.\.\/assets\/js\/viz-plane\.js"><\/script>/u);
  const script = '<script src="../assets/js/page-study.js" data-page="gs45" data-subject="math"></script>';
  assert.equal(html.split(script).length - 1, 1);
  assert.ok(html.endsWith("</body>\n</html>"), "gs45 保留无尾换行");
  for (let n = 36; n <= 48; n++) assert.ok(html.includes(`id="practice-${n}"`));
  assert.ok(html.includes('id="other-notes"'));
  assert.doesNotMatch(html, /math-ch45-visuals\.js|math-ch45-visual|mermaid(?:\.min)?\.js/u);
  assert.doesNotMatch(read("gs/gs1.html"), /math-ch45-visuals|math-ch45-visual/u);
});

test("完整齐套数据：D2 仅新增练习可视化链接，D1 科目总图保留且仍 104 点", async () => {
  const { TOPIC_KIT_BY_ID: kit } = await import("../assets/js/features/topic-kit-data.js");
  assert.equal(Object.keys(kit).length, 104);
  const d2 = Object.entries(kit).filter(([, item]) => item.batch === "D2");
  assert.equal(d2.length, 13);
  for (let n = 36; n <= 48; n++) {
    const item = kit[`math.p${n}`];
    assert.equal(item.mindmap.href, "gs/mindmap.html");
    assert.equal(item.practice.href, `gs/gs45.html#point-${n}`);
    assert.equal(item.practice.visualHref, `gs/gs45.html#practice-${n}`);
  }
  for (const item of Object.values(kit).filter((item) => item.batch === "D1")) {
    assert.ok(item.extraLinks.some((link) => link.href === "gs/mindmap.html"));
    assert.match(item.mindmap.href, /^assets\/mindmaps\/math\/ch1\/point-\d{2}\.svg$/u);
  }
  assert.ok(!Object.values(kit).some((item) => item.anchor === "other-notes"));
});
