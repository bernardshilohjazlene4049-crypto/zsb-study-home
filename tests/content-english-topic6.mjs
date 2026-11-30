import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { mountEnglishTopic6Visuals } from "../assets/js/features/english-topic6-viz.js";
import { TOPIC_KIT_BY_ID } from "../assets/js/features/topic-kit-data.js";

const root = path.resolve(import.meta.dirname, "..");
const read = (relative) => readFileSync(path.join(root, relative), "utf8");

class ElementFixture {
  constructor(tagName) {
    this.tagName = tagName.toLowerCase();
    this.children = [];
    this.attributes = {};
    this.dataset = {};
    this.parentNode = null;
    this.className = "";
    this.textContent = "";
    this.src = "";
    this.alt = "";
    this.loading = "";
    this.decoding = "";
    this.rel = "";
    this.href = "";
    this.id = "";
  }

  get firstChild() {
    return this.children[0] || null;
  }

  setAttribute(name, value) {
    this.attributes[name] = String(value);
    if (name.startsWith("data-")) {
      const key = name.slice(5).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
      this.dataset[key] = String(value);
    }
  }

  appendChild(child) {
    child.parentNode = this;
    this.children.push(child);
    return child;
  }

  insertBefore(child, reference) {
    child.parentNode = this;
    const index = reference ? this.children.indexOf(reference) : -1;
    if (index < 0) this.children.push(child);
    else this.children.splice(index, 0, child);
    return child;
  }

  insertAdjacentElement(position, child) {
    assert.equal(position, "afterend");
    const index = this.parentNode.children.indexOf(this);
    child.parentNode = this.parentNode;
    this.parentNode.children.splice(index + 1, 0, child);
    return child;
  }

  matches(selector) {
    if (/^[a-z][a-z0-9-]*$/i.test(selector)) return this.tagName === selector.toLowerCase();
    if (selector.startsWith(".")) return this.className.split(/\s+/).includes(selector.slice(1));
    const dataMatch = selector.match(/^\[data-([a-z0-9-]+)="([^"]+)"\]$/);
    if (dataMatch) {
      const key = dataMatch[1].replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
      return this.dataset[key] === dataMatch[2];
    }
    return false;
  }

  querySelector(selector) {
    for (const child of this.children) {
      if (child.matches(selector)) return child;
      const nested = child.querySelector(selector);
      if (nested) return nested;
    }
    return null;
  }
}

function makeFixtureDocument() {
  const byId = new Map();
  const articles = new Map();
  const head = new ElementFixture("head");

  for (let number = 1; number <= 20; number += 1) {
    const details = new ElementFixture("details");
    details.id = `point-6-${number}`;
    const summary = new ElementFixture("summary");
    const content = new ElementFixture("div");
    content.className = "point-content";
    content.appendChild(new ElementFixture("p"));
    details.appendChild(summary);
    details.appendChild(content);
    byId.set(details.id, details);
  }

  for (let number = 1; number <= 10; number += 1) {
    const article = new ElementFixture("article");
    article.setAttribute("data-question", `6-${number}`);
    article.className = "question-card quiz-question";
    article.appendChild(new ElementFixture("div"));
    const feedback = new ElementFixture("div");
    feedback.className = "answer-feedback";
    article.appendChild(feedback);
    article.appendChild(new ElementFixture("footer"));
    articles.set(`6-${number}`, article);
  }

  return {
    head,
    byId,
    articles,
    createElement(tagName) {
      return new ElementFixture(tagName);
    },
    getElementById(id) {
      return byId.get(id) || null;
    },
    querySelector(selector) {
      if (selector === 'link[data-english-topic6-style="true"]') {
        return head.children.find((child) => child.tagName === "link" && child.dataset.englishTopic6Style === "true") || null;
      }
      const match = selector.match(/^article\.quiz-question\[data-question="(6-\d+)"\]$/);
      return match ? articles.get(match[1]) || null : null;
    }
  };
}

test("专题六运行时把 20 张导图与 10 张练习图挂到正确容器，重复执行不重复插入", () => {
  const doc = makeFixtureDocument();
  assert.deepEqual(mountEnglishTopic6Visuals(doc), { mindmaps: 20, practices: 10 });

  for (let number = 1; number <= 20; number += 1) {
    const details = doc.getElementById(`point-6-${number}`);
    const content = details.querySelector(".point-content");
    const figure = content.firstChild;
    assert.equal(figure.tagName, "figure");
    assert.equal(figure.dataset.englishTopic6Visual, `mindmap-${number}`);
    assert.equal(figure.className, "english-topic6-visual english-topic6-visual--mindmap");
    assert.equal(figure.attributes.tabindex, "0");
    assert.equal(figure.attributes.role, "region");
    assert.equal(figure.attributes["aria-labelledby"], `english-topic6-mindmap-${number}-caption`);
    assert.equal(figure.children[0].id, figure.attributes["aria-labelledby"]);
    const image = figure.querySelector("img");
    assert.equal(image.src, `../assets/mindmaps/english/topic6/point-6-${number}.svg`);
    assert.match(image.alt, new RegExp(`考点 6-${number}`));
    assert.equal(image.loading, "lazy");
    assert.equal(image.decoding, "async");
  }

  for (let number = 1; number <= 10; number += 1) {
    const article = doc.articles.get(`6-${number}`);
    const feedback = article.children.find((child) => child.className === "answer-feedback");
    const feedbackIndex = article.children.indexOf(feedback);
    const figure = article.children[feedbackIndex + 1];
    assert.equal(figure.tagName, "figure");
    assert.equal(figure.dataset.englishTopic6Visual, `practice-${number}`);
    assert.equal(figure.attributes.tabindex, "0");
    assert.equal(figure.attributes.role, "region");
    assert.equal(figure.attributes["aria-labelledby"], `english-topic6-practice-${number}-caption`);
    assert.equal(figure.children[0].id, figure.attributes["aria-labelledby"]);
    const image = figure.querySelector("img");
    assert.equal(image.src, `../assets/mindmaps/english/topic6/quiz-6-${number}.svg`);
    assert.match(image.alt, new RegExp(`第 ${number} 题`));
  }

  assert.equal(doc.head.children.length, 1, "样式表只加载一次");
  assert.equal(doc.head.children[0].href, "../assets/css/english-topic6-viz.css");
  assert.match(read("assets/css/english-topic6-viz.css"), /\.english-topic6-visual:focus-visible\s*\{[^}]*outline:/);
  assert.deepEqual(mountEnglishTopic6Visuals(doc), { mindmaps: 0, practices: 0 });
  assert.equal(doc.head.children.length, 1);
});

test("专题六 30 份本地 SVG 完整，缺口与专题八交叉标注按源稿保留", () => {
  const answers = ["B", "A", "C", "C", "B", "B", "C", "D", "A", "B"];
  for (let number = 1; number <= 20; number += 1) {
    const relative = `assets/mindmaps/english/topic6/point-6-${number}.svg`;
    assert.equal(existsSync(path.join(root, relative)), true, `缺少 ${relative}`);
    const svg = read(relative);
    assert.match(svg, new RegExp(`data-point-id="point-6-${number}"`));
    assert.match(svg, /<title id="svg-title">/);
    assert.doesNotMatch(svg, /<script\b|(?:href|src)="https?:\/\//i);
  }

  for (let number = 1; number <= 10; number += 1) {
    const relative = `assets/mindmaps/english/topic6/quiz-6-${number}.svg`;
    assert.equal(existsSync(path.join(root, relative)), true, `缺少 ${relative}`);
    const svg = read(relative);
    assert.match(svg, new RegExp(`data-question="6-${number}"`));
    assert.match(svg, new RegExp(`data-answer="${answers[number - 1]}"`));
    assert.doesNotMatch(svg, /<script\b|(?:href|src)="https?:\/\//i);
  }

  const point63 = read("assets/mindmaps/english/topic6/point-6-3.svg");
  assert.match(point63, /A as soon as B 这组标有叉号/);
  assert.match(point63, /aria-label="✗"/);
  assert.match(point63, /底稿提醒前后事件顺序不可机械套用/);
  assert.doesNotMatch(point63, /【看不清】/);

  const point65 = read("assets/mindmaps/english/topic6/point-6-5.svg");
  assert.match(point65, /from — to【存疑】/);
  assert.match(point65, /原标记保留 不能当成已确认课堂内容/);

  const point611 = read("assets/mindmaps/english/topic6/point-6-11.svg");
  assert.match(point611, /原因 — 因为【存疑】— 结果/);
  assert.match(point611, /不据此记忆第二行的因为/);
  assert.doesNotMatch(point611, /原因 — 所以 — 结果/);

  const quiz05 = read("assets/mindmaps/english/topic6/quiz-6-5.svg");
  assert.match(quiz05, /data-related-points="6-3,8-5"/);
  assert.doesNotMatch(quiz05, /href="#point-8|point-8-|english\.special/);
  const quiz08 = read("assets/mindmaps/english/topic6/quiz-6-8.svg");
  assert.match(quiz08, /data-related-points="6-5,8-9"/);
  assert.doesNotMatch(quiz08, /href="#point-8|point-8-|english\.special/);
});

test("E1 保留 english.adverbial.basics 专题六入口并补齐 agreement 专题七入口，104 点保持不变", () => {
  assert.equal(Object.keys(TOPIC_KIT_BY_ID).length, 104);
  const adverbial = TOPIC_KIT_BY_ID["english.adverbial.basics"];
  assert.equal(adverbial.mindmap.href, "yy/mm/mm4.svg");
  assert.equal(adverbial.practice.visualHref, "yy/yy5.html#quiz-6");
  assert.equal(adverbial.practice.hasLab, false);
  assert.deepEqual(adverbial.extraLinks, [
    { label: "本专题逐点导图", href: "yy/yy5.html#points-6" }
  ]);

  const attributive = TOPIC_KIT_BY_ID["english.attributive.basics"];
  assert.equal(attributive.mindmap.href, "yy/mm/mm2.svg");
  assert.equal(attributive.practice.visualHref, "yy/yy5.html#quiz-4");
  assert.deepEqual(attributive.extraLinks, [
    { label: "本专题逐点导图", href: "yy/yy5.html#points-4" }
  ]);
  const noun = TOPIC_KIT_BY_ID["english.noun.basics"];
  assert.equal(noun.mindmap.href, "yy/mm/mm3.svg");
  assert.equal(noun.practice.visualHref, "yy/yy5.html#quiz-5");
  assert.deepEqual(noun.extraLinks, [
    { label: "本专题逐点导图", href: "yy/yy5.html#points-5" }
  ]);
  const agreement = TOPIC_KIT_BY_ID["english.agreement.basics"];
  assert.equal(agreement.mindmap.href, "yy/mm/mm3.svg");
  assert.equal(agreement.practice.visualHref, "yy/yy5.html#quiz-7");
  assert.deepEqual(agreement.extraLinks, [
    { label: "本专题逐点导图", href: "yy/yy5.html#points-7" }
  ]);
  const special = TOPIC_KIT_BY_ID["english.special.basics"];
  assert.equal(special.mindmap.href, "yy/mm/mm4.svg");
  assert.equal(special.practice.visualHref, "yy/yy5.html#quiz-8");
  assert.equal(special.practice.hasLab, false);
  assert.deepEqual(special.extraLinks, [
    { label: "本专题逐点导图", href: "yy/yy5.html#points-8" }
  ]);
});

test("yy5 页尾按专题四至八顺序加载模块，v1 块不变且仍无尾换行", {
  skip: !existsSync(path.join(root, "yy/yy5.html")) && "完整 yy/yy5.html 未包含在离线上下文包中"
}, () => {
  const html = read("yy/yy5.html");
  const topic4 = '<script type="module" src="../assets/js/features/english-topic4-viz.js"></script>';
  const topic5 = '<script type="module" src="../assets/js/features/english-topic5-viz.js"></script>';
  const topic6 = '<script type="module" src="../assets/js/features/english-topic6-viz.js"></script>';
  const topic7 = '<script type="module" src="../assets/js/features/english-topic7-viz.js"></script>';
  const topic8 = '<script type="module" src="../assets/js/features/english-topic8-viz.js"></script>';
  for (const script of [topic4, topic5, topic6, topic7, topic8]) {
    assert.equal(html.split(script).length - 1, 1, `${script} 应恰好存在一次`);
  }
  assert.match(
    html,
    /<script src="\.\.\/assets\/js\/lecture-player\.js" defer><\/script>\n<script type="module" src="\.\.\/assets\/js\/features\/english-topic4-viz\.js"><\/script>\n<script type="module" src="\.\.\/assets\/js\/features\/english-topic5-viz\.js"><\/script>\n<script type="module" src="\.\.\/assets\/js\/features\/english-topic6-viz\.js"><\/script>\n<script type="module" src="\.\.\/assets\/js\/features\/english-topic7-viz\.js"><\/script>\n<script type="module" src="\.\.\/assets\/js\/features\/english-topic8-viz\.js"><\/script>\n<\/body><\/html>$/,
    "专题八脚本必须接在专题七之后，保留原无尾换行页尾"
  );
  assert.equal(html.endsWith("\n"), false);
  assert.equal((html.match(/<!-- videos-v1:start -->/g) || []).length, 5);
  assert.equal((html.match(/id="videos-v1-topic-6"/g) || []).length, 1);
});
