import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

const html = readFileSync(new URL("../gs/gs45.html", import.meta.url), "utf8");
const playerScript = readFileSync(new URL("../assets/js/videos-v1.js", import.meta.url), "utf8");
const PUBLIC_BASE = "https://github.com/bernardshilohjazlene4049-crypto/zsb-study-home/releases/download/videos-gs45-v1/";
const BLOCK = /<!-- videos-gs45-v1:start -->\n.*?<!-- videos-gs45-v1:end -->\n/gs;
const PRACTICE_ANCHOR = /<article class="question-card practice-card" id="q-([^"]+)" data-question="\1">(?=\s*<div class="practice-card__top"><span class="practice-id">\1<\/span>)/gu;
const EXPECTED = [
  {
    "id": "gs45.p36",
    "point": "考点三十六",
    "title": "向量的基本概念、计算及关系",
    "duration": 159.36,
    "bytes": 3879120,
    "sha256": "a462dbdebfb0ad940ec11987ddd707f3b546ccd0e94f3404fcaebe024e3183ac",
    "time": "2:39"
  },
  {
    "id": "gs45.p37",
    "point": "考点三十七",
    "title": "求平面方程",
    "duration": 114.44,
    "bytes": 2736771,
    "sha256": "497e6d40e1e9fc25a9292844e259472b9596024839a670738e811e5feeb28ae1",
    "time": "1:54"
  },
  {
    "id": "gs45.p38",
    "point": "考点三十八",
    "title": "求直线方程",
    "duration": 94.76,
    "bytes": 2368690,
    "sha256": "aa87e53c533ef14652ec8621793b4a5d8e1b71ed0663c4969dd162f78f232c97",
    "time": "1:35"
  },
  {
    "id": "gs45.p39",
    "point": "考点三十九",
    "title": "二元函数求定义域（补充）",
    "duration": 72.6,
    "bytes": 1890235,
    "sha256": "433a29b4041c4967f525b7d6f3be9339d4e2a1ff96b570b4465708281871f453",
    "time": "1:13"
  },
  {
    "id": "gs45.p40",
    "point": "考点四十",
    "title": "二元函数的偏导数（补充）",
    "duration": 74.96,
    "bytes": 1792476,
    "sha256": "8e75588da47f4caa8a01dc8a7cec63d883f4cbeacb4acecb64d13fe8febd0bc1",
    "time": "1:15"
  },
  {
    "id": "gs45.p41",
    "point": "考点四十一",
    "title": "二元函数的高阶偏导数",
    "duration": 71.32,
    "bytes": 1619744,
    "sha256": "1b81bda25d7fce7857adebe63cd99fb9ad7d2dd19a60979c7536a6edf602e997",
    "time": "1:11"
  },
  {
    "id": "gs45.p42",
    "point": "考点四十二",
    "title": "二元函数的全微分",
    "duration": 83.04,
    "bytes": 1986355,
    "sha256": "cc479798c5540291934468593a24065b09c65becd34bcbf60ef64e2aef205c45",
    "time": "1:23"
  },
  {
    "id": "gs45.p43",
    "point": "考点四十三",
    "title": "二元函数求极值",
    "duration": 99.48,
    "bytes": 2407452,
    "sha256": "b7ed865459775552eeb4e5d116194f3ce13d449d912fa1247cb3c27ff6aa04e9",
    "time": "1:39"
  },
  {
    "id": "gs45.p44",
    "point": "考点四十四",
    "title": "二元函数的最值应用",
    "duration": 71.44,
    "bytes": 1862482,
    "sha256": "ebe9e49db0aa2f3544f4c5e76f51a257446b8f93aeddaed04f75ecf89cae12f9",
    "time": "1:11"
  },
  {
    "id": "gs45.p45",
    "point": "考点四十五",
    "title": "多元复合函数求一阶偏导数",
    "duration": 84.48,
    "bytes": 2106537,
    "sha256": "356668c987d71da04c860b0c3cfb3af8095e3b8e82c292166ec4dd45e2c3b65b",
    "time": "1:24"
  },
  {
    "id": "gs45.p46",
    "point": "考点四十六",
    "title": "二重积分的性质",
    "duration": 87.44,
    "bytes": 2309282,
    "sha256": "572655455caa771bc3e5f3acb92d7fa331154dad8bc359c562a1f42b293a0d2e",
    "time": "1:27"
  },
  {
    "id": "gs45.p47",
    "point": "考点四十七",
    "title": "直角坐标系下二重积分的计算",
    "duration": 81.32,
    "bytes": 2020922,
    "sha256": "175c0658f3f15c8c89f14c40d2440f7100a0f71c143946e308a5fedce468822d",
    "time": "1:21"
  },
  {
    "id": "gs45.p48",
    "point": "考点四十八",
    "title": "交换积分次序",
    "duration": 87.32,
    "bytes": 2212113,
    "sha256": "740a31d5e6646ff3ea3414306e320e7bda64fdd3e63566903317530512c57fcb",
    "time": "1:27"
  }
];

function count(source, pattern) {
  return (source.match(pattern) || []).length;
}

function attributes(source) {
  return Object.fromEntries([...source.matchAll(/([\w-]+)="([^"]*)"/gu)].map((match) => [match[1], match[2]]));
}

test("gs45 has 14 independent blocks and no videos-v1 integration marker", () => {
  assert.equal(count(html, /<!-- videos-gs45-v1:start -->/gu), 14);
  assert.equal(count(html, /<!-- videos-gs45-v1:end -->/gu), 14);
  assert.equal(count(html, /<!-- videos-v1:start -->/gu), 0);
  assert.match(html, /<!-- videos-gs45-v1:start -->\n<link rel="stylesheet" href="\.\.\/assets\/css\/videos-v1\.css">\n<link rel="stylesheet" href="\.\.\/assets\/css\/videos-gs45-v1\.css">\n<script defer src="\.\.\/assets\/js\/videos-v1\.js"><\/script>\n<!-- videos-gs45-v1:end -->\n/u);
  assert.equal(count(html, /data-download-base=/gu), 13);
  assert.doesNotMatch(html, /untagged-|<video\b|<source\b|<iframe\b|\bautoplay\b/iu);

  const blocks = [...html.matchAll(/<!-- videos-gs45-v1:start -->\n([\s\S]*?)<!-- videos-gs45-v1:end -->\n/gu)].map((match) => match[1]);
  assert.equal(blocks.length, 14);
  for (const block of blocks) {
    if (!block.includes("<details")) continue;
    assert.doesNotMatch(block, /<img\b|href="https?:\/\//iu);
  }
});

test("13 point blocks match the release manifest and sit between kdvideo and core-stack", () => {
  const details = [...html.matchAll(/<details class="v1-videos v1-gs45" id="videos-gs45-v1-point-(\d+)"([^>]*)>([\s\S]*?)<\/details>/gu)];
  assert.equal(details.length, 13);
  for (const [index, expected] of EXPECTED.entries()) {
    const number = Number(expected.id.slice("gs45.p".length));
    const detail = details[index];
    assert.equal(Number(detail[1]), number);
    const attrs = attributes(detail[2]);
    assert.equal(attrs["data-release"], "published");
    assert.equal(attrs["data-preview"], "none");
    assert.equal(attrs["data-download-base"], PUBLIC_BASE);
    assert.match(detail[2], /\bdata-pagefind-ignore(?:\s|$)/u);
    const body = detail[3];
    assert.match(body, /^<summary>新版考点讲解视频（1）<\/summary>\n<ul>\n<li /u);
    const li = body.match(/<li ([^>]+)><div><span class="v1-title">([^<]+)<\/span> <span class="v1-time">([^<]+)<\/span><\/div><\/li>/u);
    assert.ok(li, `${expected.id} has one title row`);
    const item = attributes(li[1]);
    assert.equal(item["data-video-id"], expected.id);
    assert.equal(item["data-asset"], `${expected.id}.mp4`);
    assert.equal(item["data-captions"], `${expected.id}.vtt`);
    assert.equal(item["data-duration"], String(expected.duration));
    assert.equal(item["data-bytes"], String(expected.bytes));
    assert.equal(item["data-sha256"], expected.sha256);
    assert.equal(li[2], `${expected.point} ${expected.title}`);
    assert.equal(li[3], expected.time);

    const pointStart = html.indexOf(`id="point-${number}"`);
    assert.notEqual(pointStart, -1);
    const nextPoint = html.indexOf('<section class="section topic-section"', pointStart + 1);
    const pointHtml = html.slice(pointStart, nextPoint < 0 ? html.length : nextPoint);
    const kdvideo = pointHtml.indexOf('class="pvideo kdvideo"');
    const inserted = pointHtml.indexOf(`id="videos-gs45-v1-point-${number}"`);
    const core = pointHtml.indexOf('<div class="core-stack">');
    assert.ok(kdvideo >= 0 && kdvideo < inserted && inserted < core, `${expected.id} insertion order`);
  }
});

test("legacy gs45 players and the page study / viz-plane hooks remain intact", () => {
  assert.equal(count(html, /class="pvideo kdvideo"/gu), 13);
  assert.equal(count(html, /class="video-card"/gu), 4);
  assert.equal(count(html, /\bzsb-video\b/gu), 4);
  assert.equal(count(html, /class="video-jump"/gu), 5);
  assert.equal(count(html, /<script src="\.\.\/assets\/js\/page-study\.js" data-page="gs45" data-subject="math"><\/script>/gu), 1);
  assert.match(html, /id="viz-37-4"/u);
  assert.match(html, /<script src="\.\.\/assets\/js\/viz-plane\.js"><\/script>/u);
});

test("reverting the pinned progress script, video blocks and practice anchors restores the exact b8b8ef8 page bytes", () => {
  const questionNumbers = [...html.matchAll(PRACTICE_ANCHOR)].map((match) => match[1]);
  assert.equal(questionNumbers.length, 85);
  assert.equal(new Set(questionNumbers).size, questionNumbers.length);
  // 进度条是本次唯一替换的内联脚本。先锁定新实现的完整字节，再还原两行旧脚本，
  // 继续用原先的长度和 SHA-256 逐字节检查全部原讲义、题目和其余脚本。
  const progress = html.match(/^  let readingFrame=0, shownScale;[\s\S]*?(?=\n\n)/gm);
  assert.equal(progress?.length, 1);
  assert.equal(createHash("sha256").update(progress[0], "utf8").digest("hex"),
    "4675909e677de83ac21463824c3195c72d5ca48f0a94932823e37e088b4a822d");
  const originalProgress = [
    "  const updateReading=()=>{const el=document.documentElement; const max=el.scrollHeight-innerHeight; const p=max>0?Math.min(100,Math.max(0,scrollY/max*100)):0; if(readingBar)readingBar.style.width=`${p}%`;};",
    "  addEventListener(\"scroll\",updateReading,{passive:true}); addEventListener(\"resize\",updateReading,{passive:true}); updateReading();"
  ].join("\n");
  const clean = html.replace(progress[0], () => originalProgress)
    .replace(BLOCK, "").replace(PRACTICE_ANCHOR, '<article class="question-card practice-card">');
  assert.equal(Buffer.byteLength(clean, "utf8"), 245131);
  assert.equal(
    createHash("sha256").update(clean, "utf8").digest("hex"),
    "8e4ed686e21ec2d69b26cf0c168e9b38ee81d9bb380d14305641742b7399a4ef"
  );
});

function fakeElement(tag) {
  const listeners = new Map();
  const classes = new Set();
  return {
    tag,
    children: [],
    dataset: {},
    isConnected: true,
    readyState: 0,
    classList: {
      add(name) { classes.add(name); },
      remove(name) { classes.delete(name); },
      contains(name) { return classes.has(name); }
    },
    append(...children) {
      for (const child of children) {
        child.parentNode = this;
        child.isConnected = this.isConnected;
      }
      this.children.push(...children);
    },
    addEventListener(name, callback, options = {}) {
      const entries = listeners.get(name) || [];
      entries.push({ callback, once: Boolean(options.once) });
      listeners.set(name, entries);
    },
    removeEventListener(name, callback) {
      listeners.set(name, (listeners.get(name) || []).filter((entry) => entry.callback !== callback));
    },
    trigger(name) {
      for (const entry of [...(listeners.get(name) || [])]) {
        entry.callback();
        if (entry.once) this.removeEventListener(name, entry.callback);
      }
    },
    setAttribute(name, value) { this[name] = value; },
    removeAttribute(name) { delete this[name]; },
    remove() { this.removed = true; this.isConnected = false; },
    closest() { return null; },
    focus() { this.focused = true; },
    load() {},
    pause() {}
  };
}

function runPlayer({ url, release, preview, id, captions }) {
  const location = new URL(url);
  const made = [];
  const notice = { textContent: "" };
  const controls = fakeElement("div");
  const title = { textContent: "考点三十六 向量的基本概念、计算及关系" };
  const row = fakeElement("li");
  row.dataset = { asset: "gs45.p36.mp4", videoId: "gs45.p36", captions };
  row.querySelector = (selector) => selector === ".v1-title" ? title
    : selector === "div" ? controls
      : selector === "img" ? null : null;
  const section = fakeElement("details");
  section.id = id;
  section.open = false;
  section.dataset = { release, preview, downloadBase: PUBLIC_BASE };
  section.matches = (selector) => selector === ".v1-videos";
  section.querySelectorAll = (selector) => selector === "img[data-cover]" ? [] : [row];
  section.querySelector = (selector) => selector === ".v1-notice" ? notice
    : row.children.find((child) => child.tag === "video") || null;
  const document = {
    currentScript: {
      src: new URL("/assets/js/videos-v1.js", url).href,
      dataset: { downloadBase: "https://example.test/fallback/" }
    },
    querySelectorAll: () => [section],
    getElementById: (candidate) => candidate === id ? section : null,
    createElement(tagName) {
      const element = fakeElement(tagName);
      made.push(element);
      return element;
    }
  };
  runInNewContext(playerScript, {
    URL,
    URLSearchParams,
    encodeURIComponent,
    location,
    window: { addEventListener() {} },
    document,
    Date,
    Promise
  });
  return { section, controls, made, row };
}

test("draft preview=none stays unavailable; published gs45 uses its own base and optional subtitles without a poster", () => {
  const pointId = "videos-gs45-v1-point-36";
  const draft = runPlayer({
    url: `http://127.0.0.1:8765/gs/gs45.html?videos-preview=1#${pointId}`,
    release: "draft",
    preview: "none",
    id: pointId,
    captions: "gs45.p36.vtt"
  });
  assert.equal(draft.section.open, true, "openFromHash accepts the gs45 marker prefix");
  assert.equal(draft.made.length, 0, "preview=none must not create a draft button or video");
  const publishedMarkupInPreview = runPlayer({
    url: `http://127.0.0.1:8765/gs/gs45.html?videos-preview=1#${pointId}`,
    release: "published",
    preview: "none",
    id: pointId,
    captions: "gs45.p36.vtt"
  });
  assert.equal(publishedMarkupInPreview.made.length, 0, "preview=none remains unavailable even if markup is published");

  const published = runPlayer({
    url: "https://example.test/gs/gs45.html",
    release: "published",
    preview: "none",
    id: pointId,
    captions: "gs45.p36.vtt"
  });
  assert.equal(published.controls.children.length, 1);
  published.controls.children[0].trigger("click");
  const video = published.row.children.find((child) => child.tag === "video");
  assert.ok(video);
  assert.equal(video.poster, "");
  assert.equal(video.src, `${PUBLIC_BASE}gs45.p36.mp4`);
  assert.equal(video.crossOrigin, undefined);
  const track = video.children.find((child) => child.tag === "track");
  assert.ok(track);
  assert.equal(track.kind, "subtitles");
  assert.equal(track.srclang, "zh-CN");
  assert.equal(track.label, "中文字幕");
  assert.equal(track.default, true);
  assert.equal(track.src, `${PUBLIC_BASE}gs45.p36.vtt`);
});
