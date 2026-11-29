import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";

const root = path.resolve(import.meta.dirname, "..");
const readJson = (rel) => JSON.parse(readFileSync(path.join(root, rel), "utf8"));

test("36 张课堂复习卡的旧记录只在内存中按来源签名迁移，且幂等", async () => {
  const {
    REVIEW_TOPIC_COMPAT_BY_NEW_TOPIC_ID,
    resolveReviewTopicCompatibility
  } = await import("../assets/js/features/review-topic-compat.js");
  const entries = Object.values(REVIEW_TOPIC_COMPAT_BY_NEW_TOPIC_ID);
  assert.equal(entries.length, 36);
  const mapping = REVIEW_TOPIC_COMPAT_BY_NEW_TOPIC_ID["review:n09-ipv4-addressing"];
  const deepFreeze = (value) => {
    if (value && typeof value === "object" && !Object.isFrozen(value)) {
      Object.freeze(value);
      Object.values(value).forEach(deepFreeze);
    }
    return value;
  };
  const oldReviewAttempt = {
    id: "review-old",
    learner_id: "learner",
    question_id: mapping.legacyQuestionId,
    source: "system-study-card",
    page: { url: mapping.page, anchor: mapping.anchor, title: "复习卡" },
    topic_ids: [mapping.legacyTopicId],
    submitted_at: "2026-11-01T10:00:00.000Z"
  };
  const wlAttempt = {
    id: "wl-real",
    learner_id: "learner",
    question_id: mapping.legacyQuestionId,
    source: "system-study-card",
    page: { url: "wl/ch3/s27.html", anchor: "ipv4-addressing", title: "网络课页" },
    topic_ids: [mapping.legacyTopicId],
    submitted_at: "2026-11-02T10:00:00.000Z"
  };
  const alreadyNewAttempt = {
    id: "review-new",
    learner_id: "learner",
    question_id: mapping.newQuestionId,
    source: "system-study-card",
    page: { url: mapping.page, anchor: mapping.anchor },
    topic_ids: [mapping.newTopicId],
    submitted_at: "2026-11-03T10:00:00.000Z"
  };
  const oldMistake = {
    id: "mistake-old",
    question_id: mapping.legacyQuestionId,
    topic_ids: [mapping.legacyTopicId],
    attempt_ids: ["review-old"]
  };
  const fallbackMistake = {
    id: "mistake-fallback",
    question_id: mapping.legacyQuestionId,
    topic_ids: [mapping.legacyTopicId],
    first_attempt_id: "review-old",
    last_attempt_id: "review-old"
  };
  const mixedMistake = {
    id: "mistake-mixed",
    question_id: mapping.legacyQuestionId,
    topic_ids: [mapping.legacyTopicId],
    attempt_ids: ["review-old", "wl-real"]
  };
  const alreadyNewMistake = {
    id: "mistake-new",
    question_id: mapping.legacyQuestionId,
    topic_ids: [mapping.newTopicId],
    attempt_ids: ["review-old"]
  };
  const allOldProgress = {
    id: "progress-old",
    topic_id: mapping.legacyTopicId,
    evidence_attempt_ids: ["review-old"]
  };
  const mixedProgress = {
    id: "progress-mixed",
    topic_id: mapping.legacyTopicId,
    evidence_attempt_ids: ["review-old", "wl-real"]
  };
  const emptyProgress = {
    id: "progress-empty",
    topic_id: mapping.legacyTopicId,
    evidence_attempt_ids: []
  };
  const alreadyNewProgress = {
    id: "progress-new",
    topic_id: mapping.newTopicId,
    evidence_attempt_ids: ["review-old"]
  };
  const input = deepFreeze({
    attempts: [oldReviewAttempt, wlAttempt, alreadyNewAttempt],
    mistakes: [oldMistake, fallbackMistake, mixedMistake, alreadyNewMistake],
    progress: [allOldProgress, mixedProgress, emptyProgress, alreadyNewProgress]
  });
  const before = JSON.stringify(input);
  const first = resolveReviewTopicCompatibility(input);

  assert.equal(JSON.stringify(input), before, "迁移不能修改 deep-freeze 输入");
  assert.deepEqual(first.attempts[0].topic_ids, [mapping.newTopicId]);
  assert.equal(first.attempts[0].question_id, mapping.legacyQuestionId, "旧 question_id 必须保留");
  assert.strictEqual(first.attempts[1], wlAttempt, "另一个 page.url 的 wl 真实记录不能迁移");
  assert.strictEqual(first.attempts[2], alreadyNewAttempt, "已经使用新 ID 的 attempt 不应改写");

  assert.deepEqual(first.mistakes[0].topic_ids, [mapping.newTopicId]);
  assert.deepEqual(first.mistakes[1].topic_ids, [mapping.newTopicId], "缺少 attempt_ids 时用 first/last_attempt_id 识别");
  assert.strictEqual(first.mistakes[2], mixedMistake, "mistake 混有其他记录时不能迁移");
  assert.strictEqual(first.mistakes[3], alreadyNewMistake, "已经使用新 ID 的 mistake 不应改写");

  assert.equal(first.progress[0].topic_id, mapping.newTopicId);
  assert.deepEqual(first.progress[0].evidence_attempt_ids, []);
  assert.equal(first.progress[1].topic_id, mapping.legacyTopicId, "混合证据必须留在原考点");
  assert.deepEqual(first.progress[1].evidence_attempt_ids, ["wl-real"]);
  assert.strictEqual(first.progress[2], emptyProgress, "没有证据的 progress 不应改写");
  assert.strictEqual(first.progress[3], alreadyNewProgress, "已经使用新 ID 的 progress 不应改写");

  const second = resolveReviewTopicCompatibility(first);
  assert.deepEqual(second, first, "重复执行必须幂等");
});

test("readTopicKitStates 将旧复习记录归给复习卡，不把 wl 的 net.s27 记录算进去", async () => {
  const { readTopicKitStates } = await import("../assets/js/features/topic-kit-state.js");
  const {
    REVIEW_TOPIC_COMPAT_BY_NEW_TOPIC_ID
  } = await import("../assets/js/features/review-topic-compat.js");
  const mapping = REVIEW_TOPIC_COMPAT_BY_NEW_TOPIC_ID["review:n09-ipv4-addressing"];
  const reviewAttempt = {
    id: "review-old",
    learner_id: "learner",
    question_id: mapping.legacyQuestionId,
    source: "system-study-card",
    page: { url: mapping.page, anchor: mapping.anchor },
    topic_ids: [mapping.legacyTopicId],
    submitted_at: "2026-11-01T10:00:00.000Z"
  };
  const wlAttempt = {
    id: "wl-real",
    learner_id: "learner",
    question_id: mapping.legacyQuestionId,
    source: "system-study-card",
    page: { url: "wl/ch3/s27.html", anchor: "ipv4-addressing" },
    topic_ids: [mapping.legacyTopicId],
    submitted_at: "2026-11-02T10:00:00.000Z"
  };
  const rows = {
    user_topic_progress: [{
      id: "progress-old",
      learner_id: "learner",
      topic_id: mapping.legacyTopicId,
      evidence_attempt_ids: ["review-old"]
    }],
    attempts: [reviewAttempt, wlAttempt]
  };
  const states = await readTopicKitStates([
    { topicId: mapping.newTopicId, questionId: mapping.newQuestionId },
    { topicId: mapping.legacyTopicId, questionId: mapping.legacyQuestionId }
  ], {
    learnerId: "learner",
    readAll: async (store) => rows[store] || []
  });

  assert.equal(states[0].progress.topic_id, mapping.newTopicId);
  assert.equal(states[0].latestAttempt.id, "review-old");
  assert.equal(states[0].latestAttempt.question_id, mapping.legacyQuestionId);
  assert.deepEqual(states[0].latestAttempt.topic_ids, [mapping.newTopicId]);
  assert.equal(states[1].latestAttempt.id, "wl-real");
  assert.equal(states[1].latestAttempt.topic_ids[0], mapping.legacyTopicId);
  assert.equal(states[1].progress, null);
});

test("E2-B 52 条齐套数据与 E1 分离，统计、文件和锚点完整，修复 #web-map", async () => {
  const { TOPIC_KIT_E2_BY_ID } = await import("../assets/js/features/topic-kit-e2-data.js");
  const { TOPIC_KIT_BY_ID } = await import("../assets/js/features/topic-kit-data.js");
  const cardsText = readFileSync(path.join(root, "data/topic-cards.json"), "utf8");
  const cards = JSON.parse(cardsText).cards || {};
  const bEntries = Object.entries(TOPIC_KIT_E2_BY_ID).filter(([, entry]) => entry.batch === "E2-B");
  const bIds = bEntries.map(([id]) => id);

  assert.equal(Object.keys(TOPIC_KIT_E2_BY_ID).length, 115);
  assert.equal(bEntries.length, 52);
  const reviewEntries = bEntries.filter(([id]) => id.startsWith("review:"));
  assert.equal(reviewEntries.length, 36);
  for (const [topicId, entry] of reviewEntries) {
    const anchor = topicId.slice("review:".length);
    assert.equal(entry.checkin.stateTopicId, topicId);
    assert.equal(entry.checkin.questionId, `page:sys-review-${anchor}:self`);
  }
  assert.equal(reviewEntries.filter(([, entry]) => entry.mindmap.href?.startsWith("assets/mindmaps/network/")).length, 6);
  assert.equal(Object.keys(TOPIC_KIT_BY_ID).length, 104);
  assert.equal(Object.keys(cards).length, 219);
  assert.equal(bIds.some((id) => Object.hasOwn(TOPIC_KIT_BY_ID, id)), false);
  assert.equal(Object.keys(TOPIC_KIT_E2_BY_ID).length + Object.keys(TOPIC_KIT_BY_ID).length, Object.keys(cards).length);

  const mindmapCounts = bEntries.reduce((counts, [, entry]) => {
    counts[entry.mindmap.status] = (counts[entry.mindmap.status] || 0) + 1;
    return counts;
  }, {});
  assert.deepEqual(mindmapCounts, { "有科目导图": 35, "有": 13, "有专题导图": 3, "缺": 1 });
  assert.equal(bEntries.filter(([, entry]) => entry.lecture.status === "缺").length, 8);
  assert.equal(bEntries.filter(([, entry]) => entry.video.status === "有").length, 52);
  assert.equal(bEntries.filter(([, entry]) => entry.practice.status === "有").length, 52);
  assert.equal(bEntries.filter(([, entry]) => entry.checkin.status === "有").length, 52);

  const siteRoot = new URL("https://example.test/");
  const assertHref = (href, label) => {
    if (!href) return;
    const target = new URL(href, siteRoot);
    assert.equal(target.origin, siteRoot.origin, `${label} 不应跳到外站`);
    const relativePath = decodeURIComponent(target.pathname.replace(/^\/+/, ""));
    const targetPath = path.join(root, relativePath);
    assert.equal(existsSync(targetPath), true, `${label} 文件不存在：${relativePath}`);
    if (target.hash) {
      const source = readFileSync(targetPath, "utf8");
      const fragment = decodeURIComponent(target.hash.slice(1));
      const escaped = fragment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      assert.ok(new RegExp(`(?:id|name)=["']${escaped}["']`).test(source),
        `${label} fragment 不存在：#${fragment}`);
    }
  };
  for (const [topicId, entry] of bEntries) {
    for (const key of ["mindmap", "video", "lecture", "practice"]) {
      const resource = entry[key];
      assertHref(resource?.href, `${topicId}.${key}`);
      assertHref(resource?.visualHref, `${topicId}.${key}.visualHref`);
      for (const extra of resource?.extraLinks || []) assertHref(extra.href, `${topicId}.${key}.extraLink`);
    }
    for (const extra of entry.extraLinks || []) assertHref(extra.href, `${topicId}.extraLink`);
  }

  assert.doesNotMatch(cardsText, /#web-map/);
  const mapHtml = readFileSync(path.join(root, "notes/map.html"), "utf8");
  const mapFragments = [...cardsText.matchAll(/notes\/map\.html#([^"'\s]+)/g)]
    .map((match) => match[1]);
  for (const fragment of new Set(mapFragments)) {
    const escaped = fragment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    assert.ok(new RegExp(`(?:id|name)=["']${escaped}["']`).test(mapHtml),
      `notes/map.html 缺少 #${fragment}`);
  }
});

test("E2-B 复习页、科目页与 notes/web 齐套条插入正确、幂等且不生成按钮", async () => {
  const {
    mountReviewTopicKitE2,
    mountSubjectTopicKitE2,
    mountNotesTopicKitE2
  } = await import("../assets/js/features/topic-kit-e2.js");

  class FakeNode {
    constructor(tagName, ownerDocument) {
      this.tagName = tagName.toUpperCase();
      this.ownerDocument = ownerDocument;
      this.children = [];
      this.parentNode = null;
      this.dataset = {};
      this.attributes = {};
      this.className = "";
      this.textContent = "";
    }
    appendChild(child) {
      child.parentNode = this;
      this.children.push(child);
      return child;
    }
    append(...children) { children.forEach((child) => this.appendChild(child)); }
    insertAdjacentElement(position, element) {
      assert.equal(position, "afterend");
      const parent = this.parentNode;
      const index = parent.children.indexOf(this);
      element.parentNode = parent;
      parent.children.splice(index + 1, 0, element);
      return element;
    }
    setAttribute(name, value) { this.attributes[name] = String(value); }
    querySelector(selector) {
      const matches = (node) => selector.startsWith(".")
        && String(node.className).split(/\s+/).includes(selector.slice(1));
      const visit = (node) => {
        for (const child of node.children) {
          if (matches(child)) return child;
          const nested = visit(child);
          if (nested) return nested;
        }
        return null;
      };
      return visit(this);
    }
    querySelectorAll(selector) {
      const matches = (node) => {
        if (selector === "button") return node.tagName === "BUTTON";
        if (selector === '.e2-topic-kit[data-e2-topic-kit="1"]') {
          return String(node.className).split(/\s+/).includes("e2-topic-kit") && node.dataset.e2TopicKit === "1";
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
    constructor() {
      this.head = new FakeNode("head", this);
      this.main = new FakeNode("main", this);
      this.listeners = new Map();
    }
    createElement(tagName) { return new FakeNode(tagName, this); }
    getElementById(id) {
      const visit = (node) => {
        for (const child of node.children) {
          if (child.id === id) return child;
          const nested = visit(child);
          if (nested) return nested;
        }
        return null;
      };
      return visit(this.main) || visit(this.head);
    }
    querySelector(selector) {
      if (selector === 'link[data-e1-topic-kit-style="1"]') {
        return this.head.children.find((node) => node.tagName === "LINK" && node.dataset.e1TopicKitStyle === "1") || null;
      }
      return null;
    }
    querySelectorAll(selector) {
      return [...this.head.querySelectorAll(selector), ...this.main.querySelectorAll(selector)];
    }
    addEventListener(name, callback) {
      const list = this.listeners.get(name) || [];
      list.push(callback);
      this.listeners.set(name, list);
    }
  }

  const rootUrl = new URL("https://example.test/");
  const reviewDoc = new FakeDocument();
  const reviewSection = reviewDoc.createElement("section");
  reviewSection.id = "n01-network-topology-switching";
  reviewSection.className = "review-topic";
  const rate = reviewDoc.createElement("div");
  rate.className = "sys-review-rate";
  const reviewTail = reviewDoc.createElement("p");
  reviewSection.append(rate, reviewTail);
  reviewDoc.main.appendChild(reviewSection);
  assert.equal(mountReviewTopicKitE2({ doc: reviewDoc, rel: "notes/network-review.html", root: rootUrl }), 1);
  const reviewKit = reviewSection.children[1];
  assert.equal(reviewKit.dataset.topicId, "review:n01-network-topology-switching");
  assert.equal(reviewSection.children[2], reviewTail);
  assert.equal(reviewKit.querySelectorAll("button").length, 0);
  assert.equal(mountReviewTopicKitE2({ doc: reviewDoc, rel: "notes/network-review.html", root: rootUrl }), 0);

  const fallbackDoc = new FakeDocument();
  const fallbackSection = fallbackDoc.createElement("section");
  fallbackSection.id = "n02-layered-model-encapsulation";
  fallbackSection.className = "review-topic";
  const fallbackTail = fallbackDoc.createElement("p");
  fallbackSection.appendChild(fallbackTail);
  fallbackDoc.main.appendChild(fallbackSection);
  assert.equal(mountReviewTopicKitE2({ doc: fallbackDoc, rel: "notes/network-review.html", root: rootUrl }), 1);
  assert.equal(fallbackSection.children[1].dataset.topicId, "review:n02-layered-model-encapsulation");

  const subjectDoc = new FakeDocument();
  const subjectWrap = subjectDoc.createElement("div");
  subjectWrap.id = "sys-topic-cb-excel-41";
  subjectWrap.className = "sys-inline-card-wrap";
  const subjectCard = subjectDoc.createElement("article");
  subjectWrap.appendChild(subjectCard);
  subjectDoc.main.appendChild(subjectWrap);
  assert.equal(mountSubjectTopicKitE2({ doc: subjectDoc, rel: "jsj/index.html", root: rootUrl }), 1);
  const subjectKit = subjectWrap.children[1];
  assert.equal(subjectKit.dataset.topicId, "cb.excel.41");
  assert.equal(subjectKit.querySelectorAll("button").length, 0);
  assert.equal(mountSubjectTopicKitE2({ doc: subjectDoc, rel: "jsj/index.html", root: rootUrl }), 0);

  const notesDoc = new FakeDocument();
  const noteSection = notesDoc.createElement("section");
  noteSection.id = "css-pseudo";
  noteSection.className = "note-section";
  const heading = notesDoc.createElement("header");
  heading.className = "note-section__head";
  const noteBody = notesDoc.createElement("div");
  noteSection.append(heading, noteBody);
  notesDoc.main.appendChild(noteSection);
  assert.equal(mountNotesTopicKitE2({ doc: notesDoc, rel: "notes/web.html", root: rootUrl }), 1);
  const notesKit = noteSection.children[1];
  assert.equal(notesKit.dataset.topicId, "web.class.css");
  assert.equal(noteSection.children[2], noteBody);
  assert.equal(notesKit.querySelectorAll("button").length, 0);
  assert.equal(mountNotesTopicKitE2({ doc: notesDoc, rel: "notes/web.html", root: rootUrl }), 0);
});

test("三个页面入口只在原功能完成后动态挂载 E2-B，导入失败静默", () => {
  const review = readFileSync(path.join(root, "assets/js/course-review.js"), "utf8");
  const subject = readFileSync(path.join(root, "assets/js/shell/subject.js"), "utf8");
  const notes = readFileSync(path.join(root, "assets/js/classroom-notes.js"), "utf8");
  const checks = [
    [review, 'import("./features/topic-kit-e2.js")', "enhanceReviewPage"],
    [subject, 'import("../features/topic-kit-e2.js")', "enhanceSubjectPage"],
    [notes, 'import("./features/topic-kit-e2.js")', "bodyNode.append(actions)"]
  ];
  for (const [source, importText, afterText] of checks) {
    assert.equal(source.split(importText).length - 1, 1, `${importText} 应只出现一次`);
    assert.ok(source.indexOf(importText) > source.indexOf(afterText), `${importText} 应在 ${afterText} 之后`);
    assert.match(source, /\.catch\(\(\) => \{\}\);/u, "动态导入失败必须静默");
  }
});
