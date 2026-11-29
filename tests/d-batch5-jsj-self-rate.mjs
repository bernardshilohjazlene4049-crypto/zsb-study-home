import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { normalizePagePayload } from "../assets/js/features/page-attempts.js";

const JSJ1_TOPIC_IDS = {
  "mind-1.1": "cb.ch1.11",
  "mind-1.2": "cb.ch1.12",
  "mind-1.3": "cb.ch1.13",
  "mind-1.4": "cb.ch1.14"
};

const PPT5_TOPIC_IDS = {
  "chapter-5.1": "cb.ppt.51",
  "chapter-5.2": "cb.ppt.52",
  "chapter-5.3": "cb.ppt.53",
  "chapter-5.4": "cb.ppt.54",
  "chapter-5.5": "cb.ppt.55",
  "chapter-5.6": "cb.ppt.56"
};

class TestElement {
  constructor(tagName) {
    this.tagName = tagName;
    this.children = [];
    this.dataset = {};
    this.attributes = {};
    this.listeners = new Map();
    this.parentNode = null;
    this.textContent = "";
    this.id = "";
    this.className = "";
  }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  appendChild(child) {
    child.parentNode = this;
    this.children.push(child);
    return child;
  }
  addEventListener(name, callback) {
    const list = this.listeners.get(name) || [];
    list.push(callback);
    this.listeners.set(name, list);
  }
  trigger(name) {
    for (const callback of this.listeners.get(name) || []) callback({ type: name, target: this });
  }
  matches(selector) {
    if (selector.includes(",")) {
      return selector.split(",").some((part) => this.matches(part.trim()));
    }
    if (selector === "[id]") return Boolean(this.id);
    if (selector === "h2") return this.tagName === "h2";
    if (selector === ".chapter, .topic-section") {
      const classes = this.className.split(/\s+/);
      return classes.includes("topic-section") || classes.includes("chapter");
    }
    if (selector === ".quiz-question[data-question][data-correct]") {
      return this.className.split(/\s+/).includes("quiz-question")
        && this.dataset.question !== undefined
        && this.dataset.correct !== undefined;
    }
    if (selector === ".choice[data-choice]") {
      return this.className.split(/\s+/).includes("choice") && this.dataset.choice !== undefined;
    }
    if (selector === "[data-zsb-question]") return this.dataset.zsbQuestion !== undefined;
    if (selector === "[data-zsb-rate]") return this.dataset.zsbRate !== undefined;
    if (selector.startsWith(".")) return this.className.split(/\s+/).includes(selector.slice(1));
    return false;
  }
  closest(selector) {
    for (let node = this; node; node = node.parentNode) {
      if (node.matches(selector)) return node;
    }
    return null;
  }
  querySelectorAll(selector) {
    const found = [];
    const visit = (node) => {
      for (const child of node.children) {
        if (child.matches(selector)) found.push(child);
        visit(child);
      }
    };
    visit(this);
    return found;
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
}

class TestCustomEvent {
  constructor(type, options = {}) {
    this.type = type;
    this.detail = options.detail;
    this.bubbles = Boolean(options.bubbles);
  }
}

function mountPageStudy(pageKey) {
  const root = new TestElement("body");
  const sections = [];
  const topicIds = pageKey === "jsj1" ? JSJ1_TOPIC_IDS : PPT5_TOPIC_IDS;
  const isMind = pageKey === "jsj1";

  if (isMind) {
    const aside = new TestElement("aside");
    aside.className = "map-index";
    const indexItem = new TestElement("button");
    indexItem.className = "map-index__item";
    indexItem.textContent = "第一章";
    aside.appendChild(indexItem);
    root.appendChild(aside);
  } else {
    const rail = new TestElement("nav");
    rail.className = "chapter-rail";
    const jump = new TestElement("a");
    jump.setAttribute("href", "#chapter-5.1");
    jump.textContent = "5.1";
    rail.appendChild(jump);
    root.appendChild(rail);
  }

  for (const [anchor, topicId] of Object.entries(topicIds)) {
    const section = new TestElement("article");
    section.id = anchor;
    section.className = isMind ? "mind-section glass-panel" : "lesson-card content-card";

    const hasVideo = isMind || Number(anchor.slice(-1)) >= 3;
    if (hasVideo) {
      const gallery = new TestElement("details");
      gallery.id = `videos-v1-${anchor}`;
      gallery.className = "v1-videos";
      section.appendChild(gallery);
    }

    const header = new TestElement(isMind ? "header" : "div");
    header.className = isMind ? "mind-head" : "chapter-top";
    const number = new TestElement("span");
    number.className = isMind ? "mind-head__number" : "chapter-index";
    number.textContent = isMind ? anchor.slice(-3) : anchor.slice(-3);
    const title = new TestElement("h2");
    title.textContent = `${anchor} 标题`;
    header.appendChild(number);
    header.appendChild(title);
    section.appendChild(header);

    if (isMind && anchor === "mind-1.2") {
      const answer = new TestElement("span");
      answer.className = "answer-chip";
      answer.textContent = "答案";
      section.appendChild(answer);
      const pending = new TestElement("span");
      pending.className = "pending-blank";
      pending.textContent = "待补";
      section.appendChild(pending);
    }
    root.appendChild(section);
    sections.push({ section, header, title, anchor, topicId, hasVideo });
  }

  const listeners = new Map();
  const document = {
    currentScript: {
      src: "https://study.test/assets/js/page-study.js",
      dataset: { page: pageKey, subject: "computer_basics" }
    },
    title: "计算机基础",
    querySelector() { return null; },
    querySelectorAll(selector) { return root.querySelectorAll(selector); },
    getElementById(id) {
      return root.querySelectorAll("[id]").find((node) => node.id === id) || null;
    },
    createElement(tag) { return new TestElement(tag); },
    addEventListener(name, callback) {
      const list = listeners.get(name) || [];
      list.push(callback);
      listeners.set(name, list);
    },
    dispatchEvent(event) {
      for (const callback of listeners.get(event.type) || []) callback(event);
      return true;
    }
  };

  const calls = [];
  const source = readFileSync(new URL("../assets/js/page-study.js", import.meta.url), "utf8");
  const executable = source.replace(
    'import(new URL("assets/js/bridge-api.js", root).href)',
    "Promise.resolve(globalThis.__apiMock)"
  );
  runInNewContext(executable, {
    URL,
    location: { pathname: pageKey === "jsj1" ? "/jsj/jsj1.html" : "/jsj/ppt5.html" },
    document,
    CustomEvent: TestCustomEvent,
    console,
    __apiMock: {
      async recordPageAttempt(input) {
        calls.push(input);
        return { attempt: { id: "test" } };
      }
    }
  });
  return { root, sections, calls };
}

test("pageKey=jsj1 仅为 mind-1.1…mind-1.4 注入三档打卡，按点号锚点显式绑定 topicIds", () => {
  const pageStudy = readFileSync(new URL("../assets/js/page-study.js", import.meta.url), "utf8");
  const map = pageStudy.match(/var JSJ1_TOPIC_IDS = \{([\s\S]*?)\n  \};/);
  assert.ok(map, "缺少 jsj1 四点映射");
  const entries = [...map[1].matchAll(/"([^"]+)": "(cb\.[A-Za-z0-9_.]+)"/g)]
    .map((match) => [match[1], match[2]]);
  assert.deepEqual(entries, Object.entries(JSJ1_TOPIC_IDS));
  assert.match(pageStudy, /jsj1:\s*JSJ1_TOPIC_IDS,[\s\S]*?ppt5:\s*PPT5_TOPIC_IDS/);
  assert.match(pageStudy, /document\.getElementById\(anchor\)/);
  assert.doesNotMatch(pageStudy, /querySelector\(["'`]#(?:mind-1|chapter-5)/);

  const { root, sections } = mountPageStudy("jsj1");
  assert.ok(root.querySelector(".map-index"), "左侧 map-index 必须保留");
  assert.equal(sections.length, 4);
  for (const { section, header, title, anchor, topicId, hasVideo } of sections) {
    const group = header.querySelector(".zsb-topic-rate");
    assert.ok(group, `${anchor} 缺少标题打卡`);
    assert.equal(group.dataset.zsbQuestion, anchor);
    assert.equal(group.dataset.zsbSubject, "computer_basics");
    assert.equal(group.dataset.zsbTopicIds, topicId);
    assert.deepEqual(
      group.querySelectorAll("[data-zsb-rate]").map((button) => button.dataset.zsbRate),
      ["good", "fuzzy", "again"]
    );
    assert.ok(header.children.includes(title), `${anchor} 的原 h2 必须保留`);
    assert.ok(header.children.includes(group), `${anchor} 的打卡必须追加在 mind-head 内`);
    assert.equal(section.children[0].id, `videos-v1-${anchor}`, `${anchor} 的 v1 块必须仍在标题前`);
    assert.equal(hasVideo, true);
  }
  assert.ok(sections[1].section.querySelector(".answer-chip"), "揭晓答案入口必须保留");
  assert.ok(sections[1].section.querySelector(".pending-blank"), "待补空缺必须保留");
});

test("pageKey=ppt5 仅为 chapter-5.1…5.6 注入打卡，5.1/5.2 不补播放器", () => {
  const pageStudy = readFileSync(new URL("../assets/js/page-study.js", import.meta.url), "utf8");
  const map = pageStudy.match(/var PPT5_TOPIC_IDS = \{([\s\S]*?)\n  \};/);
  assert.ok(map, "缺少 ppt5 六点映射");
  const entries = [...map[1].matchAll(/"([^"]+)": "(cb\.[A-Za-z0-9_.]+)"/g)]
    .map((match) => [match[1], match[2]]);
  assert.deepEqual(entries, Object.entries(PPT5_TOPIC_IDS));

  const { root, sections } = mountPageStudy("ppt5");
  assert.ok(root.querySelector(".chapter-rail"), "chapter-rail 必须保留");
  assert.equal(sections.length, 6);
  for (const { section, header, title, anchor, topicId, hasVideo } of sections) {
    const group = header.querySelector(".zsb-topic-rate");
    assert.ok(group, `${anchor} 缺少标题打卡`);
    assert.equal(group.dataset.zsbQuestion, anchor);
    assert.equal(group.dataset.zsbSubject, "computer_basics");
    assert.equal(group.dataset.zsbTopicIds, topicId);
    assert.deepEqual(
      group.querySelectorAll("[data-zsb-rate]").map((button) => button.dataset.zsbRate),
      ["good", "fuzzy", "again"]
    );
    assert.ok(header.children.includes(title), `${anchor} 的原 h2 必须保留`);
    assert.ok(header.children.includes(group), `${anchor} 的打卡必须追加在 chapter-top 内`);
    if (hasVideo) {
      assert.equal(section.children[0].id, `videos-v1-${anchor}`, `${anchor} 的 v1 块必须仍在标题前`);
    } else {
      assert.equal(section.children[0], header, `${anchor} 不应补做播放器`);
    }
  }
});

test("jsj1 / ppt5 按钮提交稳定 questionId、subjectId 与显式 topicIds", async () => {
  const jsj1 = mountPageStudy("jsj1");
  const ppt5 = mountPageStudy("ppt5");

  for (const { header } of jsj1.sections) {
    header.querySelector(".zsb-topic-rate").querySelectorAll("[data-zsb-rate]")[0].trigger("click");
  }
  ppt5.sections[1].header.querySelector(".zsb-topic-rate").querySelectorAll("[data-zsb-rate]")[1].trigger("click");
  ppt5.sections[5].header.querySelector(".zsb-topic-rate").querySelectorAll("[data-zsb-rate]")[2].trigger("click");
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(jsj1.calls.length, 4);
  for (let index = 0; index < jsj1.sections.length; index += 1) {
    const { anchor, topicId } = jsj1.sections[index];
    const input = jsj1.calls[index];
    assert.equal(input.questionId, `page:jsj1:${anchor}`);
    assert.equal(input.subjectId, "computer_basics");
    assert.deepEqual(Array.from(input.topicIds), [topicId]);
    assert.equal(input.rating, "good");
    assert.equal(input.page.url, "jsj/jsj1.html");
    assert.equal(input.page.anchor, anchor);
  }
  assert.equal(ppt5.calls.length, 2);
  assert.equal(ppt5.calls[0].questionId, "page:ppt5:chapter-5.2");
  assert.equal(ppt5.calls[0].subjectId, "computer_basics");
  assert.deepEqual(Array.from(ppt5.calls[0].topicIds), ["cb.ppt.52"]);
  assert.equal(ppt5.calls[0].rating, "fuzzy");
  assert.equal(ppt5.calls[1].questionId, "page:ppt5:chapter-5.6");
  assert.deepEqual(Array.from(ppt5.calls[1].topicIds), ["cb.ppt.56"]);
  assert.equal(ppt5.calls[1].rating, "again");
});

const jsj1Path = fileURLToPath(new URL("../jsj/jsj1.html", import.meta.url));
const ppt5Path = fileURLToPath(new URL("../jsj/ppt5.html", import.meta.url));
test("真实 jsj1 / ppt5 仅在页尾接入一行脚本并保留原播放器与页面结构", {
  skip: (!existsSync(jsj1Path) || !existsSync(ppt5Path))
    && "离线上下文包未包含完整 jsj1.html / ppt5.html"
}, () => {
  const cases = [
    {
      path: jsj1Path,
      script: '<script src="../assets/js/page-study.js" data-page="jsj1" data-subject="computer_basics"></script>',
      markers: 5
    },
    {
      path: ppt5Path,
      script: '<script src="../assets/js/page-study.js" data-page="ppt5" data-subject="computer_basics"></script>',
      markers: 5
    }
  ];
  for (const item of cases) {
    const html = readFileSync(item.path, "utf8");
    assert.equal(html.split(item.script).length - 1, 1, "page-study.js 接入脚本应恰好存在一次");
    assert.equal((html.match(/<script\b[^>]*page-study\.js\b/g) || []).length, 1);
    const bodyEnd = html.lastIndexOf("</body>");
    const scriptStart = html.indexOf(item.script);
    const scriptEnd = scriptStart + item.script.length;
    assert.ok(scriptEnd <= bodyEnd);
    assert.equal(html.slice(scriptEnd, bodyEnd).trim(), "", "新增脚本应紧贴 </body> 前");
    assert.ok(html.slice(0, scriptStart).trimEnd().endsWith("</script>"), "新增脚本应位于原页内脚本之后");
    assert.equal((html.match(/<!-- videos-v1:start -->/g) || []).length, item.markers);
  }

  const jsj1 = readFileSync(jsj1Path, "utf8");
  for (const anchor of Object.keys(JSJ1_TOPIC_IDS)) {
    const sectionStart = jsj1.indexOf(`id="${anchor}"`);
    const videoStart = jsj1.indexOf(`id="videos-v1-${anchor}"`, sectionStart);
    const headerStart = jsj1.indexOf('<header class="mind-head">', sectionStart);
    assert.ok(sectionStart >= 0 && videoStart > sectionStart && headerStart > videoStart, `${anchor} 的 v1 块必须在 mind-head 前`);
  }
  assert.ok(jsj1.includes('class="map-index'));
  assert.ok(jsj1.includes('class="answer-chip'));
  assert.ok(jsj1.includes('class="pending-blank'));
  assert.ok(jsj1.includes("branch-toggle"));

  const ppt5 = readFileSync(ppt5Path, "utf8");
  for (const anchor of Object.keys(PPT5_TOPIC_IDS)) {
    const sectionStart = ppt5.indexOf(`id="${anchor}"`);
    const headerStart = ppt5.indexOf('<div class="chapter-top">', sectionStart);
    assert.ok(sectionStart >= 0 && headerStart > sectionStart, `${anchor} 缺少 chapter-top`);
    if (anchor.endsWith(".1") || anchor.endsWith(".2")) {
      assert.ok(!ppt5.slice(sectionStart, headerStart).includes("videos-v1"), `${anchor} 不应补做播放器`);
    } else {
      const videoStart = ppt5.indexOf(`id="videos-v1-${anchor}"`, sectionStart);
      assert.ok(videoStart > sectionStart && videoStart < headerStart, `${anchor} 的 v1 块必须保留在 chapter-top 前`);
    }
  }
  assert.ok(ppt5.includes('class="chapter-rail'));
  assert.ok(ppt5.includes("refreshMistakes"));
});

test("jsj-notes.css 为两种标题容器提供换行布局与可见键盘焦点", () => {
  const css = readFileSync(new URL("../assets/css/jsj-notes.css", import.meta.url), "utf8");
  assert.match(css, /\.mind-head>\.zsb-topic-rate/);
  assert.match(css, /\.chapter-top>\.zsb-topic-rate/);
  assert.match(css, /@media\(max-width:767px\)[\s\S]*?\.chapter-top>\.zsb-topic-rate/);
  assert.match(css, /:focus-visible\{outline:2px solid var\(--sg-accent\)/);
});

const openedDatabases = [];

function createMemoryIndexedDB() {
  const databases = new Map();
  return {
    open(name, version) {
      openedDatabases.push({ name, version });
      const request = {};
      queueMicrotask(() => {
        let db = databases.get(name);
        if (!db) {
          db = createDatabase();
          databases.set(name, db);
          request.result = db;
          request.onupgradeneeded?.();
        } else {
          request.result = db;
        }
        request.onsuccess?.();
      });
      return request;
    }
  };
}

function createDatabase() {
  const stores = new Map();
  return {
    objectStoreNames: {
      contains(name) { return stores.has(name); }
    },
    createObjectStore(name, options = {}) {
      const rows = new Map();
      stores.set(name, { rows, keyPath: options.keyPath || "id" });
      return { createIndex() {} };
    },
    transaction(storeNames) {
      const tx = {
        error: null,
        objectStore(name) {
          const definition = stores.get(name);
          if (!definition) throw new Error(`Unknown object store: ${name}`);
          const { rows, keyPath } = definition;
          const requestFor = (operation) => {
            const request = { result: undefined, error: null };
            queueMicrotask(() => {
              try {
                request.result = operation();
                request.onsuccess?.({ target: request });
                tx.oncomplete?.();
              } catch (error) {
                request.error = error;
                tx.error = error;
                request.onerror?.({ target: request });
                tx.onerror?.({ target: tx });
              }
            });
            return request;
          };
          return {
            get(key) { return requestFor(() => rows.get(key) ?? undefined); },
            getAll() { return requestFor(() => [...rows.values()]); },
            put(value) {
              return requestFor(() => {
                const copy = structuredClone(value);
                rows.set(copy[keyPath], copy);
                return copy[keyPath];
              });
            },
            delete(key) { return requestFor(() => rows.delete(key)); },
            clear() { return requestFor(() => rows.clear()); }
          };
        }
      };
      return tx;
    }
  };
}

globalThis.indexedDB = createMemoryIndexedDB();
const { DB_NAME, DB_VERSION } = await import("../assets/js/core/schema.js");
const { getAll } = await import("../assets/js/core/storage.js");
const { commitSubmission } = await import("../assets/js/features/records.js");

async function submitPageRating({ pageKey, anchor, topicId, rating, url }) {
  const payload = normalizePagePayload({
    questionId: `page:${pageKey}:${anchor}`,
    subjectId: "computer_basics",
    topicIds: [topicId],
    rating,
    stem: `知识点：${topicId}`,
    page: { url, title: "计算机基础", anchor }
  });
  return commitSubmission({
    question: {
      id: payload.questionId,
      revision: 1,
      subject_id: payload.subjectId,
      topic_ids: payload.topicIds,
      type: payload.type,
      stem: payload.stem,
      answer: payload.answer,
      provenance: { kind: "page", verified: true },
      source: "page-study"
    },
    response: payload.response,
    grading: payload.grading,
    understanding: payload.understanding,
    source: "study-bridge",
    page: payload.page
  });
}

test("计算机基础「会了」写入同一 attempts，并为新记录安排 7 天巩固", async () => {
  const result = await submitPageRating({
    pageKey: "jsj1",
    anchor: "mind-1.1",
    topicId: "cb.ch1.11",
    rating: "good",
    url: "jsj/jsj1.html"
  });
  assert.equal(result.attempt.question_id, "page:jsj1:mind-1.1");
  assert.deepEqual(result.attempt.topic_ids, ["cb.ch1.11"]);
  assert.equal(result.attempt.subject_id, "computer_basics");
  assert.equal(result.attempt.grading.status, "correct");
  assert.equal(result.attempt.understanding, "mastered");
  assert.equal(result.decision.schedule.interval_days, 7);
  assert.equal(result.mistake.category, "consolidate");
  assert.equal(
    Date.parse(result.mistake.next_review_at) - Date.parse(result.attempt.submitted_at),
    7 * 24 * 60 * 60 * 1000
  );
  const attempts = await getAll("attempts");
  assert.ok(attempts.some((item) => item.id === result.attempt.id));
});

test("计算机基础「不会」写入同一 attempts 与 mistake_entries", async () => {
  const result = await submitPageRating({
    pageKey: "ppt5",
    anchor: "chapter-5.6",
    topicId: "cb.ppt.56",
    rating: "again",
    url: "jsj/ppt5.html"
  });
  assert.equal(result.attempt.question_id, "page:ppt5:chapter-5.6");
  assert.deepEqual(result.attempt.topic_ids, ["cb.ppt.56"]);
  assert.equal(result.attempt.subject_id, "computer_basics");
  assert.equal(result.attempt.grading.status, "incorrect");
  assert.equal(result.mistake.category, "wrong");
  const attempts = await getAll("attempts");
  const mistakes = await getAll("mistake_entries");
  assert.ok(attempts.some((item) => item.question_id === "page:ppt5:chapter-5.6"));
  assert.ok(mistakes.some((item) => item.question_id === "page:ppt5:chapter-5.6" && item.category === "wrong"));
});

test("计算机基础正文页复用 zsb-study v1，不创建第二套数据库或 localStorage 打卡", async () => {
  assert.equal(DB_NAME, "zsb-study");
  assert.equal(DB_VERSION, 1);
  assert.deepEqual(openedDatabases, [{ name: "zsb-study", version: 1 }]);
  const pageStudy = readFileSync(new URL("../assets/js/page-study.js", import.meta.url), "utf8");
  const bridge = readFileSync(new URL("../assets/js/bridge-api.js", import.meta.url), "utf8");
  assert.match(pageStudy, /recordPageAttempt\(input\)/);
  assert.match(bridge, /import \{ commitSubmission \} from "\.\/features\/records\.js"/);
  assert.doesNotMatch(pageStudy, /localStorage\.setItem/);
});


const CS_BASICS_MINDMAP_EXPECTED = [
  {
    "topicId": "cb.excel.41",
    "svg": "assets/mindmaps/cb/cb-4-1.svg",
    "nodes": [
      "4.1 基础知识",
      "功能",
      "建立电子表格",
      "计算 / 数据处理 / 统计分析",
      "窗口",
      "名称框",
      "编辑栏",
      "普通视图",
      "拆分 冻结",
      "基本概念",
      "工作簿 xlsx",
      "工作表 1048576行 16384列",
      "单元格 先列后行",
      "填充柄 全选按钮"
    ]
  },
  {
    "topicId": "cb.excel.42",
    "svg": "assets/mindmaps/cb/cb-4-2.svg",
    "nodes": [
      "4.2 基本操作",
      "工作簿",
      "同 Word 文件操作",
      "工作表",
      "主体页待补",
      "说明 Del等生效",
      "Ctrl+Z 不能撤销删除",
      "单元格编辑",
      "单击覆盖 双击修改",
      "Ctrl+Enter 多格同内容",
      "Alt+Enter 强制换行",
      "数据类型",
      "数值右 文本左",
      "日期时间右 逻辑居中",
      "填充 清除 删除"
    ]
  },
  {
    "topicId": "cb.excel.43",
    "svg": "assets/mindmaps/cb/cb-4-3.svg",
    "nodes": [
      "4.3 数据美化",
      "局部美化",
      "单元格格式三入口",
      "垂直5 水平8",
      "合并只留左上角 无拆分",
      "小数四舍五入",
      "双击分隔线自动调整",
      "样式组",
      "查找在编辑组",
      "批注红三角",
      "整体美化",
      "背景只能是图片",
      "网格线默认显示不打印"
    ]
  },
  {
    "topicId": "cb.excel.44",
    "svg": "assets/mindmaps/cb/cb-4-4.svg",
    "nodes": [
      "4.4 数据计算",
      "公式 以=开头",
      "运算符",
      "冒号区域 逗号并集",
      "空格交集 叹号跨表",
      "连接用&",
      "优先级 括号大于引用大于算术大于连接大于关系",
      "引用",
      "相对 绝对 混合",
      "F4切换 移动不变",
      "函数",
      "fx  自动求和 Alt+=",
      "SUM AVERAGE MAX MIN COUNT IF",
      "出错信息"
    ]
  },
  {
    "topicId": "cb.excel.45",
    "svg": "assets/mindmaps/cb/cb-4-5.svg",
    "nodes": [
      "4.5 数据管理",
      "记录单",
      "首行列标题 无空行空列",
      "行是记录 列是字段",
      "排序",
      "简单一个关键字",
      "复杂最多64个",
      "空格排最后",
      "筛选",
      "满足显示 不满足隐藏",
      "自动交集 高级可并集",
      "分类汇总",
      "先按分类字段排序",
      "字段1个 方式1种 汇总项可多个",
      "全部删除撤销",
      "数据验证 分列 合并计算"
    ]
  },
  {
    "topicId": "cb.excel.46",
    "svg": "assets/mindmaps/cb/cb-4-6.svg",
    "nodes": [
      "4.6 图表",
      "图表",
      "插入 图表组",
      "可相邻可不相邻 Ctrl",
      "嵌入式 或 图表工作表",
      "F11 簇状柱形图",
      "折线看趋势 饼图看比例",
      "数据源变则图表自动更新",
      "迷你图",
      "折线 柱形 盈亏",
      "画在1个单元格",
      "数据透视表图",
      "源变需刷新"
    ]
  },
  {
    "topicId": "cb.excel.47",
    "svg": "assets/mindmaps/cb/cb-4-7.svg",
    "nodes": [
      "4.7 页面设置与打印",
      "页面设置对话框",
      "页面 方向 大小",
      "页边距",
      "页眉页脚 可编辑",
      "工作表 打印区域 标题 网格线 批注",
      "打印范围",
      "工作簿",
      "工作表 默认",
      "选定区域",
      "图表可单独打印"
    ]
  },
  {
    "topicId": "cb.ppt.51",
    "svg": "assets/mindmaps/cb/cb-5-1.svg",
    "nodes": [
      "5.1 基础知识",
      "功能 制作演示文稿",
      "六种视图",
      "普通视图 默认 三窗格",
      "大纲视图",
      "浏览视图 左下角一编号",
      "放映 阅读 备注页",
      "状态栏",
      "基本概念",
      "演示文稿 幻灯片",
      "占位符 对象"
    ]
  },
  {
    "topicId": "cb.ppt.52",
    "svg": "assets/mindmaps/cb/cb-5-2.svg",
    "nodes": [
      "5.2 基本操作",
      "新建",
      "外存创建 0张幻灯片",
      "内存创建 默认一张标题幻灯片",
      "保存格式",
      "文稿 pptx potx ppsx",
      "文本 rtf pdf 无txt",
      "图片 jpg gif png tif bmp",
      "视频 wmv mp4 无音频"
    ]
  },
  {
    "topicId": "cb.ppt.53",
    "svg": "assets/mindmaps/cb/cb-5-3.svg",
    "nodes": [
      "5.3 幻灯片制作与编辑",
      "幻灯片操作",
      "新建 Ctrl+M",
      "复制 Ctrl+C 或 Ctrl+D",
      "隐藏 编号不变",
      "版式 占位符布局",
      "插入对象",
      "不可在幻灯片上直接输入文本",
      "文本框 艺术字 表格 图片 形状 SmartArt 图表",
      "音频 视频"
    ]
  },
  {
    "topicId": "cb.ppt.54",
    "svg": "assets/mindmaps/cb/cb-5-4.svg",
    "nodes": [
      "5.4 外观设计",
      "对象美化",
      "文本 5335",
      "音频工具 播放",
      "整体美化",
      "主题 单击全部 右击可选定",
      "背景 样式或自定义",
      "母版 统一格式",
      "模板"
    ]
  },
  {
    "topicId": "cb.ppt.55",
    "svg": "assets/mindmaps/cb/cb-5-5.svg",
    "nodes": [
      "5.5 交互设计",
      "切换",
      "切换到此幻灯片",
      "计时 声音 持续时间 换片方式",
      "动画",
      "进入 退出 强调 动作路径",
      "可对同一对象设多个动画",
      "文本一次显示全部或按段词字母",
      "触发器 可重复 完成后快退",
      "动画刷 Alt+Shift+C",
      "超链接",
      "对象可设 目标是幻灯片",
      "动作 动作按钮"
    ]
  },
  {
    "topicId": "cb.ppt.56",
    "svg": "assets/mindmaps/cb/cb-5-6.svg",
    "nodes": [
      "5.6 放映与打印",
      "放映",
      "F5 从头  Shift+F5 当前",
      "强制播放可放隐藏片",
      "Ctrl+P 绘图 E 擦除",
      "W 白屏 B 黑屏",
      "设置放映方式",
      "页面设置 幻灯片大小方向"
    ]
  }
];

function decodeSvgText(value) {
  return value
    .replace(/&lt;/gu, "<")
    .replace(/&gt;/gu, ">")
    .replace(/&quot;/gu, '"')
    .replace(/&apos;/gu, "'")
    .replace(/&amp;/gu, "&");
}

test("计算机基础 13 张逐点 SVG 与 Mermaid 节点 JSON 逐字一致", () => {
  let totalNodes = 0;
  for (const expected of CS_BASICS_MINDMAP_EXPECTED) {
    const path = fileURLToPath(new URL(`../${expected.svg}`, import.meta.url));
    assert.ok(existsSync(path), `${expected.svg} 必须存在`);
    const svg = readFileSync(path, "utf8");
    assert.ok(svg.startsWith("<svg"), `${expected.svg} 必须以 <svg 开头`);
    assert.match(svg, /role="img"/u);
    assert.match(svg, /aria-labelledby="svg-title svg-desc"/u);
    assert.match(svg, /<title id="svg-title">[\s\S]*?<\/title>/u);
    assert.match(svg, /<desc id="svg-desc">[\s\S]*?<\/desc>/u);
    assert.match(svg, new RegExp(`data-topic-id="${expected.topicId}"`, "u"));
    assert.doesNotMatch(svg, /<script\b/iu);
    assert.doesNotMatch(svg, /(?:href|xlink:href)\s*=\s*["']https?:\/\//iu);
    assert.doesNotMatch(svg, /<text\b[^>]*>\s*<\/text>/u);
    assert.ok(Buffer.byteLength(svg, "utf8") < 10 * 1024, `${expected.svg} 不得超过 10KB`);
    const actualNodes = [...svg.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/gu)]
      .map((match) => decodeSvgText(match[1]));
    assert.deepEqual(actualNodes, expected.nodes, `${expected.svg} 节点文字及顺序必须逐字一致`);
    totalNodes += actualNodes.length;
  }
  assert.equal(CS_BASICS_MINDMAP_EXPECTED.length, 13);
  assert.equal(totalNodes, 156);
});

class CsBasicsFakeElement {
  constructor(tagName) {
    this.tagName = tagName.toLowerCase();
    this.children = [];
    this.dataset = {};
    this.attributes = {};
    this.parentNode = null;
    this.className = "";
    this.id = "";
    this.textContent = "";
    this.href = "";
    this.src = "";
    this.alt = "";
  }
  get firstChild() { return this.children[0] || null; }
  appendChild(child) {
    child.parentNode = this;
    this.children.push(child);
    return child;
  }
  append(...children) { for (const child of children) this.appendChild(child); }
  insertBefore(child, reference) {
    const index = this.children.indexOf(reference);
    if (index < 0) return this.appendChild(child);
    child.parentNode = this;
    this.children.splice(index, 0, child);
    return child;
  }
  setAttribute(name, value) {
    this.attributes[name] = String(value);
    if (name === "href") this.href = String(value);
    if (name === "src") this.src = String(value);
    if (name === "alt") this.alt = String(value);
  }
  matches(selector) {
    if (selector.startsWith(".")) return this.className.split(/\s+/u).includes(selector.slice(1));
    if (selector.startsWith("#")) return this.id === selector.slice(1);
    return this.tagName === selector.toLowerCase();
  }
  querySelectorAll(selector) {
    const found = [];
    const visit = (node) => {
      for (const child of node.children) {
        if (child.matches(selector)) found.push(child);
        visit(child);
      }
    };
    visit(this);
    return found;
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
}

function makeCsBasicsFakeDocument(pageKey) {
  const body = new CsBasicsFakeElement("body");
  const head = new CsBasicsFakeElement("head");
  const script = { dataset: { page: pageKey } };
  const document = {
    body,
    head,
    createElement(tagName) { return new CsBasicsFakeElement(tagName); },
    getElementById(id) { return body.querySelector(`#${id}`); },
    querySelector(selector) {
      if (selector === 'link[data-cs-basics-mindmap-style="true"]') {
        return head.children.find((node) => node.dataset.csBasicsMindmapStyle === "true") || null;
      }
      if (selector === 'script[src*="cs-basics-mindmaps.js"][data-page]') return script;
      return body.querySelector(selector);
    }
  };

  if (pageKey === "ppt5") {
    for (let number = 1; number <= 6; number += 1) {
      const article = new CsBasicsFakeElement("article");
      article.id = `chapter-5.${number}`;
      article.className = "lesson-card content-card";
      const content = new CsBasicsFakeElement("div");
      content.className = "chapter-content";
      content.appendChild(new CsBasicsFakeElement("section"));
      article.appendChild(content);
      body.appendChild(article);
    }
  } else {
    for (let number = 1; number <= 7; number += 1) {
      const card = new CsBasicsFakeElement("article");
      card.id = `video-4-${number}`;
      card.className = "content-card video-card";
      const content = new CsBasicsFakeElement("div");
      content.className = "content-card__body";
      content.appendChild(new CsBasicsFakeElement("div"));
      card.appendChild(content);
      body.appendChild(card);
    }
  }
  return document;
}

test("mountCsBasicsMindmaps：ppt5 六图、jsj-index 七链接、重复调用幂等且不生成打卡", async () => {
  const { mountCsBasicsMindmaps } = await import("../assets/js/features/cs-basics-mindmaps.js");
  const pptDoc = makeCsBasicsFakeDocument("ppt5");
  assert.equal(mountCsBasicsMindmaps(pptDoc, "ppt5"), 6);
  assert.equal(pptDoc.head.querySelectorAll("link").length, 1);
  for (let number = 1; number <= 6; number += 1) {
    const article = pptDoc.getElementById(`chapter-5.${number}`);
    const content = article.querySelector(".chapter-content");
    const figure = content.firstChild;
    const entry = CS_BASICS_MINDMAP_EXPECTED[number + 6];
    assert.equal(figure.tagName, "figure");
    assert.equal(figure.className, "cs-basics-mindmap");
    const caption = figure.querySelector("figcaption");
    const link = figure.querySelector("a");
    const image = figure.querySelector("img");
    const chapterTitle = ["基础知识", "基本操作", "幻灯片制作与编辑", "整体美化", "交互设计", "放映与打印"][number - 1];
    assert.equal(caption.textContent, `本点思维导图 · 5.${number} ${chapterTitle}`);
    assert.ok(link.href.endsWith(entry.svg));
    assert.equal(link.attributes["aria-label"], undefined);
    assert.equal(image.alt, `5.${number} ${chapterTitle} 思维导图（单独打开）`);
    assert.equal(image.loading, "lazy");
    assert.equal(image.decoding, "async");
  }
  assert.equal(mountCsBasicsMindmaps(pptDoc, "ppt5"), 0);
  assert.equal(pptDoc.body.querySelectorAll("button").length, 0);
  assert.equal(pptDoc.body.querySelectorAll(".zsb-topic-rate").length, 0);

  const excelDoc = makeCsBasicsFakeDocument("jsj-index");
  assert.equal(mountCsBasicsMindmaps(excelDoc, "jsj-index"), 7);
  assert.equal(excelDoc.head.querySelectorAll("link").length, 1);
  for (let number = 1; number <= 7; number += 1) {
    const body = excelDoc.getElementById(`video-4-${number}`).querySelector(".content-card__body");
    const link = body.children[body.children.length - 1];
    const entry = CS_BASICS_MINDMAP_EXPECTED[number - 1];
    assert.equal(link.tagName, "a");
    assert.equal(link.className, "resource-link cs-basics-map-link");
    assert.equal(link.attributes["data-cs-basics-map"], entry.topicId);
    assert.equal(link.textContent, `4.${number} 本点导图`);
    assert.ok(link.href.endsWith(entry.svg));
    assert.equal(link.attributes["aria-label"], undefined);
  }
  assert.equal(mountCsBasicsMindmaps(excelDoc, "jsj-index"), 0);
  assert.equal(excelDoc.body.querySelectorAll("button").length, 0);
  assert.equal(excelDoc.body.querySelectorAll(".zsb-topic-rate").length, 0);
});

test("page-study 只为 ppt5 以 root 动态加载导图模块，jsj-index 由 script[data-page] 自动运行", () => {
  const pageStudy = readFileSync(new URL("../assets/js/page-study.js", import.meta.url), "utf8");
  assert.match(
    pageStudy,
    /if \(pageKey === "ppt5"\) \{\s*void import\(new URL\("assets\/js\/features\/cs-basics-mindmaps\.js", root\)\.href\)\s*\.then\(\(\{ mountCsBasicsMindmaps \}\) => mountCsBasicsMindmaps\(document, "ppt5"\)\)\s*\.catch\(\(\) => \{\}\);\s*\}/u,
    "ppt5 必须使用 root、动态 import 和静默 catch"
  );
  const moduleSource = readFileSync(new URL("../assets/js/features/cs-basics-mindmaps.js", import.meta.url), "utf8");
  assert.match(moduleSource, /script\[src\*="cs-basics-mindmaps\.js"\]\[data-page\]/u);
});

const csBasicsJsj1Path = fileURLToPath(new URL("../jsj/jsj1.html", import.meta.url));
const csBasicsIndexPath = fileURLToPath(new URL("../jsj/index.html", import.meta.url));
const csBasicsTopicKitPath = fileURLToPath(new URL("../assets/js/features/topic-kit-data.js", import.meta.url));
test("真实 jsj1 / jsj-index / E1 文件仅保留指定缺口并指向 13 张本地图", {
  skip: (!existsSync(csBasicsJsj1Path) || !existsSync(csBasicsIndexPath))
    && "离线上下文包未包含完整 jsj1.html / jsj/index.html"
}, () => {
  const jsj1 = readFileSync(csBasicsJsj1Path, "utf8");
  const pendingCount = (jsj1.match(/class="pending-blank"/gu) || []).length;
  assert.equal(pendingCount, 3);
  const line161 = jsj1.split(/\r?\n/u)[160];
  assert.match(line161, /计算精度高<\/span><\/button>）【存疑】<\/li>/u);

  const index = readFileSync(csBasicsIndexPath, "utf8");
  const moduleScript = '<script type="module" src="../assets/js/features/cs-basics-mindmaps.js" data-page="jsj-index"></script>';
  const navigationScript = '<script type="module" src="../assets/js/features/topic-kit-navigation.js"></script>';
  assert.equal(index.split(moduleScript).length - 1, 1);
  assert.ok(index.indexOf(moduleScript) > index.indexOf(navigationScript));
  assert.ok(index.indexOf(moduleScript) < index.lastIndexOf("</body></html>"));
  assert.doesNotMatch(index, /page-study\.js/u);

  const topicKit = readFileSync(csBasicsTopicKitPath, "utf8");
  for (let number = 1; number <= 6; number += 1) {
    const topicId = `cb.ppt.5${number}`;
    const href = `assets/mindmaps/cb/cb-5-${number}.svg`;
    const line = topicKit.split(/\r?\n/u).find((candidate) => candidate.includes(`"${topicId}"`));
    assert.ok(line, `${topicId} 必须存在`);
    assert.ok(line.includes(`"mindmap":{"status":"有","label":"本点导图","href":"${href}"}`));
    assert.ok(line.includes('"extraLinks":[]'));
    assert.ok(existsSync(fileURLToPath(new URL(`../${href}`, import.meta.url))), `${href} 必须存在`);
  }
});
