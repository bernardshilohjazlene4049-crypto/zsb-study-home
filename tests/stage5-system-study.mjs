import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  resolveCanonicalTopicId,
  isStudyQuestion,
  studyRound,
  loadTopicCards,
  openQuizChallengeModal,
  enhancePagePracticeCards,
  stemLead,
  bindCodeCopyButtons
} from "../assets/js/shell/system-study.js";
import "./e2-review.mjs";

const root = path.resolve(import.meta.dirname, "..");
const readJson = (rel) => JSON.parse(readFileSync(path.join(root, rel), "utf8"));

test("全科 183 个考纲知识点与 36 个课堂复习专题均具备完整统一知识卡，且不含非考纲 JS 条目", () => {
  const topicsDoc = readJson("data/topics.json");
  const cardsDoc = readJson("data/topic-cards.json");
  const cards = cardsDoc.cards || {};

  assert.equal(topicsDoc.topics.some((t) => t.id.startsWith("web.js.")), false);
  assert.equal(Object.keys(cards).length, 219);
  for (const t of topicsDoc.topics) {
    const card = cards[t.id];
    assert.ok(card, `缺少知识点卡 ${t.id}`);
    assert.equal(card.subject_id, t.subject_id, `${t.id} subject_id`);
    assert.equal(typeof card.summary, "string", `${t.id} summary`);
    assert.ok(card.summary.length > 0, `${t.id} summary 不能为空`);
    assert.ok(Array.isArray(card.must_know) && card.must_know.length > 0, `${t.id} must_know 不能为空`);
    assert.ok(card.explain && Array.isArray(card.explain.steps) && card.explain.steps.length > 0, `${t.id} explain.steps 不能为空`);
    assert.ok(Array.isArray(card.pitfalls) && card.pitfalls.length > 0, `${t.id} pitfalls 不能为空`);
    assert.ok(Array.isArray(card.quizzes) && card.quizzes.length > 0, `${t.id} quizzes 不能为空`);
    assert.ok(card.mindmap && typeof card.mindmap.url === "string", `${t.id} mindmap`);
  }
});

test("知识卡的视频秒级片段、字幕轨与速记图路径均真实存在", () => {
  const cardsDoc = readJson("data/topic-cards.json");
  let clipCount = 0;
  for (const card of Object.values(cardsDoc.cards)) {
    if (card.illus) {
      assert.equal(existsSync(path.join(root, card.illus)), true, `${card.id} 速记图不存在: ${card.illus}`);
    }
    for (const clip of card.video_clips || []) {
      clipCount += 1;
      assert.equal(typeof clip.url, "string");
      assert.equal(clip.url.startsWith("/"), false);
      if (clip.poster) {
        assert.equal(existsSync(path.join(root, clip.poster)), true, `${card.id} 视频封面不存在: ${clip.poster}`);
      }
      if (clip.vtt) {
        assert.equal(existsSync(path.join(root, clip.vtt)), true, `${card.id} 字幕不存在: ${clip.vtt}`);
      }
      assert.equal(Number.isFinite(clip.start_sec) && clip.start_sec >= 0, true, `${card.id} start_sec`);
      assert.equal(Number.isFinite(clip.end_sec) && clip.end_sec > clip.start_sec, true, `${card.id} end_sec`);
    }
  }
  assert.ok(clipCount >= 80, `视频秒级片段数量应充足: ${clipCount}`);
});

test("课堂复习卡保留独立知识点 ID，不再按科目顺序错误回退", () => {
  const topicsDoc = readJson("data/topics.json");
  const cardsDoc = readJson("data/topic-cards.json");
  const fakeModel = {
    topicById: new Map(topicsDoc.topics.map((t) => [t.id, t])),
    site: topicsDoc,
    topicsOfSubject: (sid) => topicsDoc.topics.filter((t) => t.subject_id === sid)
  };
  assert.equal(resolveCanonicalTopicId(cardsDoc.cards["math.domain"], fakeModel), "math.domain");
  const reviewCards = Object.values(cardsDoc.cards).filter((card) => card.id.startsWith("review:"));
  assert.equal(reviewCards.length, 36);
  for (const card of reviewCards) {
    assert.equal(resolveCanonicalTopicId(card, fakeModel), card.id, `${card.id} 应保留自身 ID`);
  }
  const ripId = resolveCanonicalTopicId(cardsDoc.cards["review:n11-rip-distance-vector"], fakeModel);
  assert.notEqual(ripId, "net.s38");
});

test("高数与网络知识卡包含提纯后的直观理解、课堂真题与四选一自测，且闯关与题内判分接口导出完整", () => {
  const cardsDoc = readJson("data/topic-cards.json");
  const dom = cardsDoc.cards["math.domain"];
  assert.ok(dom.explain.intuition.includes("加工机器"), "高数定义域应包含直观通俗解释");
  assert.ok(dom.must_know[0].includes("1/□"), "分式符号 1/□ 应完整保留");
  assert.equal(dom.quizzes[0].type, "single_choice");
  assert.equal(dom.quizzes[0].options.length, 4);

  const fl = cardsDoc.cards["math.function_limit"];
  assert.equal(fl.quizzes[0].type, "single_choice");
  assert.ok(fl.quizzes[0].hint.length > 0, "真题自测应带第一眼破题提示");

  assert.equal(typeof openQuizChallengeModal, "function");
  assert.equal(typeof enhancePagePracticeCards, "function");
});

test("C 语言第 1–9 章 27 节讲义锚点、遮挡填空、矢量导图与随堂选择题完整入库", () => {
  const cardsDoc = readJson("data/topic-cards.json");
  const cHtml = readFileSync(path.join(root, "c/notes.html"), "utf8");
  const cPoints = Object.values(cardsDoc.cards).filter((c) => c.id.startsWith("c.ch"));
  assert.equal(cPoints.length, 27);
  assert.match(cHtml, /id="overview"/);
  for (let i = 1; i <= 27; i++) {
    assert.match(cHtml, new RegExp(`id="point-${i}"`), `c/notes.html 缺少 #point-${i}`);
  }
  assert.equal(cHtml.includes("[["), false, "c/notes.html 不应残留未解析的 [[ 标记");
  assert.equal(cHtml.includes("]]"), false, "c/notes.html 不应残留未解析的 ]] 标记");
  assert.equal((cHtml.match(/<svg\s/g) || []).length, 3, "c/notes.html 应内嵌 3 张矢量思维导图");
  assert.ok((cHtml.match(/class="sys-cloze is-revealed"/g) || []).length >= 500, "讲义填空遮挡芯片应完整覆盖");
  assert.ok((cHtml.match(/class="c-copy-btn"/g) || []).length >= 10, "C 代码示例应配备一键复制按钮");
  assert.ok((cHtml.match(/class="c-stem-code"/g) || []).length >= 6, "多行代码题干应保留缩进独立成代码块");
  assert.ok((cHtml.match(/class="c-ov-card"/g) || []).length === 9, "总览页应展示全部 9 章直达卡片");
  assert.ok((cHtml.match(/class="ck"/g) || []).length >= 50, "C 代码块应启用语法着色");
  assert.equal(stemLead("首行题干\nint a = 1;"), "首行题干");
  assert.equal(typeof bindCodeCopyButtons, "function");
  for (const cp of cPoints) {
    assert.equal(cp.quizzes.length, 2, `${cp.id} 应含 2 道四选一随堂题`);
    assert.equal(cp.quizzes[0].type, "single_choice");
    assert.equal(cp.quizzes[0].options.length, 4, `${cp.id} 第 1 题应含 4 个选项`);
    assert.equal(cp.quizzes[1].options.length, 4, `${cp.id} 第 2 题应含 4 个选项`);
  }
});

test("E2-A 讲义页 63 条齐套数据与 topic-cards 页面集合一致，链接目标均存在", async () => {
  const { TOPIC_KIT_E2_BY_ID } = await import("../assets/js/features/topic-kit-e2-data.js");
  const { TOPIC_KIT_BY_ID } = await import("../assets/js/features/topic-kit-data.js");
  const cards = readJson("data/topic-cards.json").cards || {};
  const expectedIds = Object.entries(cards)
    .filter(([id, card]) => /^wy\/(?:html|html5|css)\//.test(card.page || card.url || card.legacy_url || "") || id === "english.yy5.guide")
    .map(([id]) => id)
    .sort();
  const actualIds = Object.entries(TOPIC_KIT_E2_BY_ID).filter(([, entry]) => entry.batch === "E2-A").map(([id]) => id).sort();

  assert.equal(actualIds.length, 63);
  assert.deepEqual(actualIds, expectedIds);
  assert.equal(actualIds.some((id) => Object.hasOwn(TOPIC_KIT_BY_ID, id)), false);

  const mindmapCounts = Object.values(TOPIC_KIT_E2_BY_ID).filter((entry) => entry.batch === "E2-A").reduce((counts, entry) => {
    counts[entry.mindmap.status] = (counts[entry.mindmap.status] || 0) + 1;
    return counts;
  }, {});
  assert.deepEqual(mindmapCounts, { "有": 63 });

  const assertHref = (href, label) => {
    if (!href) return;
    const [file, fragment] = href.split("#", 2);
    const targetPath = path.join(root, file);
    assert.equal(existsSync(targetPath), true, `${label} 文件不存在：${file}`);
    if (fragment) {
      const source = readFileSync(targetPath, "utf8");
      const escaped = fragment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      assert.match(source, new RegExp(`(?:id|name)=["']${escaped}["']`),
        `${label} fragment 不存在：#${fragment}`);
    }
  };

  for (const [topicId, entry] of Object.entries(TOPIC_KIT_E2_BY_ID).filter(([, entry]) => entry.batch === "E2-A")) {
    for (const key of ["mindmap", "video", "lecture", "practice"]) {
      const resource = entry[key];
      assertHref(resource?.href, `${topicId}.${key}`);
      assertHref(resource?.visualHref, `${topicId}.${key}.visualHref`);
      for (const extra of resource?.extraLinks || []) assertHref(extra.href, `${topicId}.${key}.extraLink`);
    }
    for (const extra of entry.extraLinks || []) assertHref(extra.href, `${topicId}.extraLink`);
  }
});

test("E2-A 齐套条在讲义页 slot 后幂等挂载，E1 页面不挂载且不增加打卡按钮", async () => {
  const { mountLectureTopicKitE2 } = await import("../assets/js/features/topic-kit-e2.js");

  class FakeClassList {
    constructor(owner) { this.owner = owner; }
    _set() { return new Set(String(this.owner.className || "").split(/\s+/).filter(Boolean)); }
    add(name) { const values = this._set(); values.add(name); this.owner.className = [...values].join(" "); }
    remove(name) { const values = this._set(); values.delete(name); this.owner.className = [...values].join(" "); }
    contains(name) { return this._set().has(name); }
    toggle(name, force) {
      const values = this._set();
      const shouldAdd = force === undefined ? !values.has(name) : Boolean(force);
      if (shouldAdd) values.add(name); else values.delete(name);
      this.owner.className = [...values].join(" ");
      return shouldAdd;
    }
  }

  class FakeElement {
    constructor(tagName, ownerDocument) {
      this.tagName = tagName.toUpperCase();
      this.ownerDocument = ownerDocument;
      this.children = [];
      this.parentNode = null;
      this.dataset = {};
      this.attributes = {};
      this.className = "";
      this.textContent = "";
      this.classList = new FakeClassList(this);
    }
    appendChild(child) {
      child.parentNode = this;
      this.children.push(child);
      return child;
    }
    append(...children) { children.forEach((child) => this.appendChild(child)); }
    prepend(child) { child.parentNode = this; this.children.unshift(child); }
    insertAdjacentElement(position, element) {
      assert.equal(position, "afterend");
      const parent = this.parentNode;
      const index = parent.children.indexOf(this);
      element.parentNode = parent;
      parent.children.splice(index + 1, 0, element);
      return element;
    }
    setAttribute(name, value) { this.attributes[name] = String(value); }
    querySelectorAll(selector) {
      const matches = (node) => {
        if (selector === "button") return node.tagName === "BUTTON";
        if (selector === ".zsb-topic-rate") return node.classList.contains("zsb-topic-rate");
        if (selector === '.e2-topic-kit[data-e2-topic-kit="1"]') {
          return node.classList.contains("e2-topic-kit") && node.dataset.e2TopicKit === "1";
        }
        return false;
      };
      const found = [];
      const visit = (node) => {
        for (const child of node.children) {
          if (matches(child)) found.push(child);
          visit(child);
        }
      };
      visit(this);
      return found;
    }
  }

  class FakeDocument {
    constructor(withSlot = true) {
      this.head = new FakeElement("head", this);
      this.main = new FakeElement("main", this);
      this.slot = withSlot ? new FakeElement("div", this) : null;
      if (this.slot) {
        this.slot.className = "sys-lecture-slot";
        this.main.appendChild(this.slot);
      }
      this.listeners = new Map();
    }
    createElement(tagName) { return new FakeElement(tagName, this); }
    querySelector(selector) {
      if (selector === "main") return this.main;
      if (selector === ".sys-lecture-slot") return this.slot;
      if (selector === 'link[data-e1-topic-kit-style="1"]') {
        return this.head.children.find((node) => node.tagName === "LINK" && node.dataset.e1TopicKitStyle === "1") || null;
      }
      return null;
    }
    querySelectorAll(selector) {
      return [
        ...this.head.querySelectorAll(selector),
        ...this.main.querySelectorAll(selector)
      ];
    }
    addEventListener(name, callback) {
      const list = this.listeners.get(name) || [];
      list.push(callback);
      this.listeners.set(name, list);
    }
  }

  const doc = new FakeDocument(true);
  const rootUrl = new URL("https://example.test/");
  assert.equal(mountLectureTopicKitE2({ doc, rel: "wy/css/intro.html", root: rootUrl }), 1);
  const kits = doc.querySelectorAll('.e2-topic-kit[data-e2-topic-kit="1"]');
  assert.equal(kits.length, 1);
  const kit = kits[0];
  assert.equal(kit.dataset.topicId, "web.css.intro");
  assert.equal(kit.attributes.role, "group");
  assert.equal(kit.attributes["aria-label"], "五项学习齐套清单：web.css.intro");
  assert.deepEqual(kit.children.map((item) => item.children[0].textContent),
    ["思维导图", "讲义视频", "讲义", "练习 / 可视化", "打卡状态"]);
  assert.equal(doc.main.children.indexOf(kit), doc.main.children.indexOf(doc.slot) + 1);
  assert.equal(kit.querySelectorAll("button").length, 0);
  assert.equal(kit.querySelectorAll(".zsb-topic-rate").length, 0);

  const checkinValue = kit.children[4].children[1].children[0];
  assert.equal(checkinValue.attributes.role, "status");
  assert.equal(checkinValue.attributes["aria-live"], "polite");
  assert.equal(mountLectureTopicKitE2({ doc, rel: "wy/css/intro.html", root: rootUrl }), 0);
  assert.equal(doc.head.children.filter((node) => node.tagName === "LINK").length, 1);

  const e1Doc = new FakeDocument(true);
  assert.equal(mountLectureTopicKitE2({ doc: e1Doc, rel: "gs/gs1.html", root: rootUrl }), 0);
  assert.equal(e1Doc.querySelectorAll('.e2-topic-kit[data-e2-topic-kit="1"]').length, 0);
});

test("lecture.js 在 system-study 控制器就绪后动态挂载 E2-A，失败静默处理", () => {
  const source = readFileSync(path.join(root, "assets/js/shell/lecture.js"), "utf8");
  const controllerReady = source.indexOf("sysController = ctrl;");
  const e2Import = source.indexOf('void import("../features/topic-kit-e2.js")');
  assert.ok(controllerReady >= 0 && e2Import > controllerReady, "E2-A import 应位于 sysController 赋值之后");
  assert.match(source, /mountLectureTopicKitE2\(\{ doc: document, rel, root: shell\.root \}\)/u);
  assert.doesNotMatch(source, /root: base/u);
  assert.match(source, /void import\("\.\.\/features\/topic-kit-e2\.js"\)/u);
  assert.match(source, /\.catch\(\(\) => \{\}\);/u);
});

test("每门课都可开始自测，第一轮覆盖所有科目并区分选择题与回忆自评", () => {
  const cards = Object.values(readJson("data/topic-cards.json").cards);
  const items = cards.flatMap(card => {
    const valid = card.quizzes.filter(isStudyQuestion);
    assert.ok(valid.length, card.id);
    return valid.map(quiz => ({card, quiz}));
  });
  const subjects = new Set(cards.map(c => c.subject_id));
  const round = studyRound(items);
  assert.equal(round.length, 12);
  assert.equal(new Set(round).size, round.length);
  assert.deepEqual(new Set(round.slice(0, subjects.size).map(x => x.card.subject_id)), subjects);
  assert.ok(round.some(x => x.quiz.type === "self_check"));
  assert.ok(round.some(x => x.quiz.type === "single_choice"));
  assert.deepEqual(studyRound([]), []);
  assert.equal(studyRound(items, 1).length, 1);
  const q = {id:"sample", stem:"回忆", type:"self_check", answer:"要点"};
  assert.ok(isStudyQuestion(q));
  assert.equal(isStudyQuestion({...q, answer:""}), false);
  assert.equal(isStudyQuestion({...q, type:"single_choice", options:"AB"}), false);
  assert.equal(isStudyQuestion({...q, type:"single_choice", options:[{id:"A"}, {id:"B"}]}), false);
});

test("分科和旧题卡都不可用时保留空索引，恢复后重新请求同科资料并合并并发读取", async (t) => {
  const first = Object.values(readJson("data/topic-cards.json").cards).find(card => card.url.includes("#"));
  const subject = {card_file:`data/topic-cards-${first.subject_id}.json`};
  const requests = [];
  let available = false;
  t.mock.method(globalThis, "fetch", async url => {
    requests.push(url.pathname.split("/").at(-1));
    if (!available) return new Response("", {status:503});
    return Response.json({cards:{[first.id]:first}});
  });
  const empty = await loadTopicCards(subject);
  assert.equal(empty.byPage.size, 0);
  assert.equal(empty.byAnchor.size, 0);
  assert.equal(empty.byUrl.size, 0);
  assert.deepEqual(requests, [subject.card_file.split("/").at(-1), "topic-cards.json"]);
  available = true;
  const [a,b] = await Promise.all([loadTopicCards(subject), loadTopicCards(subject)]);
  assert.equal(a, b);
  assert.equal(requests.length, 3);
  assert.equal(a.byUrl.get(first.url)?.id, first.id);
  assert.equal(a.byPage.get(first.url.split("#")[0])?.[0]?.id, first.id);
  assert.equal(a.byAnchor.get(first.url)?.id, first.id);
});
