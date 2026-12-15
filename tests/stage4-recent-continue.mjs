import assert from "node:assert/strict";
import test from "node:test";
import { buildModel, continueLocation } from "../assets/js/shell/model.js";

const site = {
  subjects: [
    { id: "math", name: "高等数学", order: 1, status: "live", enabled: true }
  ],
  chapters: [
    { id: "math.ch1", subject_id: "math", title: "第一章", order: 1 }
  ],
  topics: [
    { id: "math.domain", subject_id: "math", chapter_id: "math.ch1", title: "定义域", order: 1, legacy_url: "gs/gs1.html#point-1" },
    { id: "math.limits", subject_id: "math", chapter_id: "math.ch1", title: "极限", order: 2, legacy_url: "gs/gs1.html#point-2" }
  ],
  merged_topics: {},
  edges: [],
  resources: [],
  registry: { subjects: [] }
};

test("首页按科目续学时，只使用本科目的最近记录", () => {
  const scopedSite = {
    ...site,
    subjects: [...site.subjects, { id: "english", name: "英语", order: 2 }],
    chapters: [...site.chapters, { id: "english.ch1", subject_id: "english", title: "语法", order: 1 }],
    topics: [...site.topics, { id: "english.clause", subject_id: "english", chapter_id: "english.ch1", title: "从句", order: 1 }]
  };
  const model = buildModel(scopedSite, {
    ok: true, attempts: [], mistakes: [],
    progress: [{ id: "math-p", topic_id: "math.domain", updated_at: "2026-11-15T08:00:00.000Z" }],
    recentTopic: { topic_id: "english.clause", opened_at: "2026-11-16T08:00:00.000Z" }
  });
  assert.equal(model.continueItem().topic.id, "english.clause");
  assert.equal(model.continueItem("math").topic.id, "math.domain");
  assert.equal(model.continueItem("network"), null);
});

test("只打开讲义时，最近学习也能成为继续入口", () => {
  const model = buildModel(site, {
    ok: true,
    attempts: [],
    mistakes: [],
    progress: [],
    recentTopic: {
      topic_id: "math.limits",
      opened_at: "2026-11-15T08:00:00.000Z"
    }
  }, Date.parse("2026-11-15T09:00:00.000Z"));
  assert.equal(model.continueItem().topic.id, "math.limits");
  assert.equal(model.hasRecords, false, "打开讲义不能虚增完成率");
});

test("最近学习与答题、进度共用同一条时间线", () => {
  const model = buildModel(site, {
    ok: true,
    attempts: [],
    mistakes: [],
    progress: [{
      id: "progress-domain",
      topic_id: "math.domain",
      updated_at: "2026-11-15T08:30:00.000Z",
      mastery_state: "practicing"
    }],
    recentTopic: {
      topic_id: "math.limits",
      opened_at: "2026-11-15T08:45:00.000Z"
    }
  }, Date.parse("2026-11-15T09:00:00.000Z"));
  assert.equal(model.continueItem().topic.id, "math.limits");

  const olderRecent = buildModel(site, {
    ok: true,
    attempts: [],
    mistakes: [],
    progress: [{
      id: "progress-domain",
      topic_id: "math.domain",
      updated_at: "2026-11-15T08:30:00.000Z",
      mastery_state: "practicing"
    }],
    recentTopic: {
      topic_id: "math.limits",
      opened_at: "2026-11-15T08:15:00.000Z"
    }
  }, Date.parse("2026-11-15T09:00:00.000Z"));
  assert.equal(olderRecent.continueItem().topic.id, "math.domain");
});

test("继续入口保留同一知识点最近打开的题目及名称", () => {
  const model = buildModel(site, {
    ok: true, attempts: [], mistakes: [], progress: [],
    recentTopic: {
      topic_id: "math.limits",
      page_url: "gs/gs1.html",
      anchor: "q-2-3",
      position_label: "第 3 题",
      opened_at: "2026-11-15T08:45:00.000Z"
    }
  });
  assert.deepEqual(continueLocation(model.continueItem(), "../"), { href: "../gs/gs1.html#q-2-3", label: "第 3 题" });
});

test("旧记录或页面不匹配时回到知识点，旧题目锚点仍可续学", () => {
  const topic = site.topics[1];
  const fallback = { href: "gs/gs1.html#point-2", label: "" };
  assert.deepEqual(continueLocation({ topic }), fallback);
  assert.deepEqual(continueLocation({ topic, recent: { page_url: "gs/gs45.html", anchor: "q-2-3" } }), fallback);
  assert.deepEqual(continueLocation({ topic, recent: { page_url: "gs/gs1.html", anchor: "q-2-3%0A" } }), fallback);
  assert.deepEqual(continueLocation({ topic, recent: { page_url: "gs/gs1.html", anchor: "q-2-3" } }), {
    href: "gs/gs1.html#q-2-3", label: "第 3 题"
  });
});

test("英语科目页知识卡与同一专题的讲义题可分别使用自己的落点", () => {
  const topic = { id: "english.attributive.basics", subject_id: "english", legacy_url: "yy/index.html#yyvideos" };
  assert.deepEqual(continueLocation({ topic, recent: { page_url: "yy/yy5.html", anchor: "q-4-4", position_label: "第 4 题" } }), {
    href: "yy/yy5.html#q-4-4", label: "第 4 题"
  });
  assert.deepEqual(continueLocation({ topic, recent: { page_url: "yy/index.html", anchor: "sys-topic-english-attributive-basics" } }), {
    href: "yy/index.html#sys-topic-english-attributive-basics", label: ""
  });
});
