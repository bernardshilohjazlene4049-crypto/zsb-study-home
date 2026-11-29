import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { C_PRACTICE_VISUAL_IDS } from "../assets/js/features/c-practice-visual-ids.js";
import { cPracticeVisualHref, mountCPracticeVisuals } from "../assets/js/features/c-practice-visuals.js";

// 第一批：第 1–5 章 30 题；第二批只把下面两行改成 [1, 9] 和 54。
const CHAPTERS = [1, 9];
const EXPECTED_COUNT = 54;

const ROOT = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, ROOT), "utf8");

const expected = Array.from({ length: CHAPTERS[1] - CHAPTERS[0] + 1 }, (_, i) => CHAPTERS[0] + i)
  .flatMap((chapter) => Array.from({ length: 6 }, (_, i) => `${chapter}-${i + 1}`));
const LABELS = new Set(["原题", "代码", "选项", "分步解答", "答案", "校核提示"]);

// Decode once: e.g. &amp;lt; represents literal &lt;, not the character <.
function decode(source) {
  const named = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0" };
  return source.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (entity, key) => {
    if (key[0] === "#") return String.fromCodePoint(key[1].toLowerCase() === "x"
      ? Number.parseInt(key.slice(2), 16) : Number.parseInt(key.slice(1), 10));
    return Object.hasOwn(named, key) ? named[key] : entity;
  });
}
const strip = (source) => decode(source.replace(/<[^>]*>/g, ""));
const attr = (source, name) => source.match(new RegExp(`(?:^|\\s)${name}="([^"]*)"`))?.[1];
const contents = (source, tag) => [...source.matchAll(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, "gu"))].map((match) => match[1]);
const classes = (source) => (attr(source, "class") || "").split(/\s+/u);
function findBlock(source, tag, className) {
  const blocks = [...source.matchAll(new RegExp(`<${tag}\\b([^>]*)>([\\s\\S]*?)<\\/${tag}>`, "gu"))];
  const block = blocks.find((match) => classes(match[1]).includes(className));
  assert.ok(block, `缺少 ${tag}.${className}`);
  return block[2];
}

// Parse the original cards, not a copied answer table, so later lecture edits cannot drift silently.
function pageCards(html) {
  return [...html.matchAll(/<article\b([^>]*)>([\s\S]*?)<\/article>/gu)]
    .filter((match) => classes(match[1]).includes("question-card") && classes(match[1]).includes("practice-card"))
    .map((match) => {
      const id = attr(match[1], "id");
      assert.match(id || "", /^q-\d+-\d+$/u);
      const number = id.slice(2);
      assert.equal(attr(match[1], "data-question"), number);
      assert.equal(strip(findBlock(match[2], "span", "practice-id")).trim(), number);
      return { id: number, body: match[2] };
    });
}
function extractQuestion(card) {
  // question-stem has no nested div in the supplied source cards.
  const stemBlock = findBlock(card.body, "div", "question-stem");
  const stem = contents(stemBlock, "p").map((value) => strip(value).trim()).join("");
  const pre = [...stemBlock.matchAll(/<pre\b([^>]*)>([\s\S]*?)<\/pre>/gu)]
    .find((match) => classes(match[1]).includes("c-stem-code"));
  const code = pre ? strip(pre[2]).split("\n") : [];
  const options = contents(findBlock(stemBlock, "ul", "c-stem-opts"), "li").map((value) => strip(value).trim());
  const steps = contents(findBlock(card.body, "section", "solution-part--分步解答"), "li").map((value) => strip(value).trim());
  const answer = strip(findBlock(findBlock(card.body, "section", "solution-part--答案"), "div", "solution-part__text")).trim();
  return { stem, code, options, steps, answer };
}

function svgGroups(svg, id) {
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" xml:space="preserve" width="800" height="\d+" viewBox="0 0 800 \d+" role="img" aria-labelledby="title desc" data-practice-id="[^"<>]+">/u);
  assert.equal(attr(svg.match(/^<svg\b([^>]*)>/u)[1], "data-practice-id"), id);
  assert.match(svg, /<title id="title">[^<]+<\/title>/u);
  assert.match(svg, /<desc id="desc">[^<]+<\/desc>/u);
  assert.doesNotMatch(svg, /\baria-label\s*=|<script\b|<foreignObject\b|<tspan\b|<text\b[^>]*\/>|(?:href|src)\s*=|<!DOCTYPE/iu);
  assert.ok(Buffer.byteLength(svg, "utf8") <= 20 * 1024, `${id} SVG 超过体积限制`);
  const groups = [...svg.matchAll(/<g\b([^>]*)>([\s\S]*?)<\/g>/gu)].map((match) => {
    const part = attr(match[1], "data-part");
    const step = attr(match[1], "data-step");
    assert.ok((part && !step && ["header", "label", "stem", "code", "option", "answer", "note"].includes(part)) || (!part && /^\d+$/u.test(step || "")), `${id} 分组不合法`);
    const nodes = [...match[2].matchAll(/<text\b([^>]*)>([^<]*)<\/text>/gu)].map((text) => {
      const value = decode(text[2]);
      assert.ok(value.trim(), `${id} 空文本节点`);
      assert.doesNotMatch(value, /[\r\n]/u);
      return { value, line: attr(text[1], "data-line") };
    });
    assert.ok(nodes.length, `${id} 空分组`);
    assert.equal(match[2].replace(/<text\b[^>]*>[^<]*<\/text>/gu, "").replace(/<(?:rect|path|line)\b[^>]*\/>/gu, "").trim(), "", `${id} 分组内存在不允许的元素`);
    return { part, step, option: attr(match[1], "data-option"), nodes, text: nodes.map((node) => node.value).join("") };
  });
  assert.equal(groups.reduce((sum, group) => sum + group.nodes.length, 0), (svg.match(/<text\b/gu) || []).length, `${id} 存在游离文本`);
  assert.equal(groups.length, (svg.match(/<g\b/gu) || []).length, `${id} 存在嵌套或未闭合分组`);
  const select = (part) => groups.filter((group) => group.part === part);
  for (const part of ["header", "stem", "answer"]) assert.equal(select(part).length, 1, `${id} ${part} 分组数量`);
  assert.equal(select("header")[0].nodes.length, 1);
  assert.equal(select("header")[0].text, `${id} · C 语言随堂练习`);
  for (const group of select("label")) for (const node of group.nodes) assert.ok(LABELS.has(node.value));
  assert.deepEqual(select("option").map((group) => group.option), ["A", "B", "C", "D"]);
  const steps = groups.filter((group) => group.step);
  assert.ok(steps.length > 0);
  assert.deepEqual(steps.map((group) => group.step), steps.map((_, i) => String(i + 1)));
  assert.ok(select("code").length <= 1);
  assert.ok(select("note").length <= 1);
  for (const group of select("note")) assert.ok(group.text.startsWith("校核提示："));
  const codeNodes = select("code")[0]?.nodes || [];
  assert.deepEqual(codeNodes.map((node) => node.line), codeNodes.map((_, i) => String(i + 1)));
  return {
    stem: select("stem")[0].text,
    code: codeNodes.map((node) => node.value),
    options: select("option").map((group) => group.text),
    steps: steps.map((group) => group.text),
    answer: select("answer")[0].text
  };
}

test("C 随堂题白名单、SVG 文件集合、结构、文字及体积符合规格", () => {
  assert.equal(expected.length, EXPECTED_COUNT);
  assert.deepEqual(C_PRACTICE_VISUAL_IDS, expected);
  assert.deepEqual(readdirSync(new URL("assets/visuals/c/", ROOT)).sort(), expected.map((id) => `${id}.svg`).sort());
  let bytes = 0;
  for (const id of expected) {
    assert.equal(cPracticeVisualHref(id), `assets/visuals/c/${id}.svg`);
    const svg = read(cPracticeVisualHref(id));
    svgGroups(svg, id);
    bytes += Buffer.byteLength(svg, "utf8");
  }
  // 每题 20 KB 的预算，第二批仅更新 EXPECTED_COUNT 即可复用。
  assert.ok(bytes <= EXPECTED_COUNT * 20 * 1000);
  for (const id of ["unknown", "0-1", "10-1", "1-7", undefined]) assert.equal(cPracticeVisualHref(id), null);
});

test("完整页 54 张卡：本批 SVG 题干、代码、选项、步骤、答案逐字等于讲义", () => {
  const cards = pageCards(read("c/notes.html"));
  assert.equal(cards.length, 54);
  assert.equal(new Set(cards.map((card) => card.id)).size, 54);
  const selected = cards.filter((card) => {
    const chapter = Number(card.id.split("-")[0]);
    return chapter >= CHAPTERS[0] && chapter <= CHAPTERS[1];
  });
  assert.equal(selected.length, EXPECTED_COUNT);
  assert.deepEqual(selected.map((card) => card.id), C_PRACTICE_VISUAL_IDS);
  for (const card of selected) {
    const svg = read(cPracticeVisualHref(card.id));
    const question = extractQuestion(card);
    assert.deepEqual(svgGroups(svg, card.id), question, `${card.id} 图文与页面不一致`);
    assert.equal(decode(svg.match(/<desc id="desc">([^<]+)<\/desc>/u)[1]), question.stem);
  }
});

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
      if (selector === "[data-c-practice-visual]") return !!el.dataset.cPracticeVisual;
      return false;
    }) || null;
  }
}
function card(id, withSolution = true) {
  const el = new Element("article");
  const number = el.appendChild(new Element("span"));
  number.className = "practice-id";
  number.textContent = ` ${id} `;
  el.appendChild(new Element("div")).className = "question-stem";
  if (withSolution) el.appendChild(new Element("details")).className = "practice-solution";
  el.appendChild(new Element("div")).className = "existing-tail";
  return el;
}

test("运行时插在解答之后，缺少解答时追加到末尾；幂等、排除未知题号且无覆盖链接名称", () => {
  const cards = expected.map((id, index) => card(id, index !== 0));
  const excluded = [card("unknown"), card("10-1"), new Element("article")];
  const head = new Element("head");
  const allCards = [...cards, ...excluded];
  const originals = allCards.map((el) => el.children.slice());
  const doc = {
    head,
    createElement: (tag) => new Element(tag),
    querySelectorAll(selector) { assert.equal(selector, "article.question-card.practice-card"); return allCards; },
    querySelector(selector) {
      assert.equal(selector, 'link[data-c-practice-visual-style="true"]');
      return head.children.find((el) => el.dataset.cPracticeVisualStyle === "true") || null;
    }
  };
  assert.equal(mountCPracticeVisuals(null), 0);
  assert.equal(mountCPracticeVisuals(doc), EXPECTED_COUNT);
  assert.equal(mountCPracticeVisuals(doc), 0);
  assert.equal(head.children.length, 1);
  assert.match(head.children[0].href, /assets\/css\/c-practice-visuals\.css$/u);
  cards.forEach((el, index) => {
    const id = expected[index];
    const fig = el.querySelector("[data-c-practice-visual]");
    assert.ok(fig);
    assert.equal(el.children.filter((child) => child !== fig).length, originals[index].length);
    assert.deepEqual(el.children.filter((child) => child !== fig), originals[index]);
    const solution = el.querySelector("details.practice-solution");
    assert.equal(el.children.indexOf(fig), solution ? el.children.indexOf(solution) + 1 : el.children.length - 1);
    assert.equal(fig.tagName, "figure");
    assert.equal(fig.className, "c-practice-visual");
    assert.equal(fig.dataset.cPracticeVisual, id);
    const [caption, link] = fig.children;
    assert.equal(caption.textContent, `${id} · 分步图解（逐字取自本页）`);
    assert.equal(link.tagName, "a");
    assert.equal(link.target, "_blank");
    assert.equal(link.rel, "noopener noreferrer");
    assert.ok(!("aria-label" in link.attributes));
    assert.ok(!("aria-label" in link));
    const [image, hint] = link.children;
    assert.equal(image.tagName, "img");
    assert.ok(!("aria-label" in image.attributes));
    assert.ok(!("aria-label" in image));
    assert.equal(image.alt, `${id} 的题目、分步解答与答案（逐字取自本页）`);
    assert.equal(image.loading, "lazy");
    assert.equal(image.decoding, "async");
    assert.equal(image.src, link.href);
    assert.ok(image.src.endsWith(cPracticeVisualHref(id)));
    assert.equal(hint.textContent, "点击图片查看完整大图");
  });
  excluded.forEach((el, i) => assert.deepEqual(el.children, originals[cards.length + i]));
});

test("仅 c-notes 启动分支动态加载，失败静默；CI 末尾接入测试", () => {
  const source = read("assets/js/page-study.js");
  assert.equal((source.match(/assets\/js\/features\/c-practice-visuals\.js/gu) || []).length, 1);
  assert.match(source, /if\s*\(pageKey === "c-notes"\)\s*\{\s*void import\(new URL\("assets\/js\/features\/c-practice-visuals\.js", root\)\.href\)\s*\.then\(\(\{ mountCPracticeVisuals \}\) => mountCPracticeVisuals\(\)\)\s*\.catch\(\(\) => \{\}\);\s*\}/u);
  assert.match(read(".github/workflows/check.yml"), /^ {8}run: node --test [^\r\n]* tests\/content-c-practice-viz\.mjs$/mu);
  assert.match(read("assets/css/c-practice-visuals.css"), /\.c-practice-visual a:focus-visible\s*\{[^}]*outline:/u);
});
