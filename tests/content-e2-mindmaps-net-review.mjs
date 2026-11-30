import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { test } from "node:test";
import { E2_MINDMAPS_NET_REVIEW } from "../assets/js/features/e2-mindmaps-net-review.js";

const ROOT = new URL("../", import.meta.url);
const read = (file) => readFileSync(new URL(file, ROOT), "utf8");
const PAGE = "notes/network-review.html";
const DIR = "assets/mindmaps/e2/net-review/";
const EXPECTED = [
  ["review:n01-network-topology-switching", "n01-network-topology-switching", "01 网络组成、拓扑结构与交换方式", []],
  ["review:n02-layered-model-encapsulation", "n02-layered-model-encapsulation", "02 网络分层模型、协议与封装", []],
  ["review:n03-bandwidth-delay", "n03-bandwidth-delay", "03 传输速率、带宽与网络时延", []],
  ["review:n04-symbol-capacity-limits", "n04-symbol-capacity-limits", "04 码元速率、奈奎斯特定理与香农容量", []],
  ["review:n05-modulation-pcm", "n05-modulation-pcm", "05 数字调制与PCM编码", []],
  ["review:n05-line-coding-media", "n05-line-coding-media", "06 线路编码、同步传输与传输介质", []],
  ["review:n06-multiplexing", "n06-multiplexing", "07 频分、时分、统计时分与波分复用", []],
  ["review:n06-cdma-chip-decoding", "n06-cdma-chip-decoding", "08 CDMA正交码片与归一化内积", []],
  ["review:n07-parity-crc", "n07-parity-crc", "09 奇偶校验、CRC与检错", []],
  ["review:n07-ppp-framing", "n07-ppp-framing", "10 PPP帧结构与透明传输", []],
  ["review:n08-ethernet-csma-frame", "n08-ethernet-csma-frame", "11 以太网帧、CSMA/CD与最小帧长", []],
  ["review:n08-switch-learning-vlan", "n08-switch-learning-vlan", "12 集线器、交换机自学习与VLAN", []],
  ["review:n09-ipv4-addressing", "n09-ipv4-addressing", "13 IPv4地址结构、历史分类与特殊地址", []],
  ["review:n09-subnet-cidr", "n09-subnet-cidr", "14 子网掩码、CIDR与地址块计算", []],
  ["review:n09-vlsm-point-to-point", "n09-vlsm-point-to-point", "15 定长子网划分、VLSM与点对点网络", []],
  ["review:n09-route-aggregation-match", "n09-route-aggregation-match", "16 路由聚合与最长前缀匹配", []],
  ["review:n10-ipv4-fragmentation", "n10-ipv4-fragmentation", "17 IPv4数据报分片与片偏移", []],
  ["review:n10-ipv6-header-addresses", "n10-ipv6-header-addresses", "18 IPv6地址、基本首部与转发特点", []],
  ["review:n11-arp-forwarding", "n11-arp-forwarding", "19 ARP与跨局域网逐跳转发", []],
  ["review:n11-routing-table", "n11-routing-table", "20 路由表、下一跳与默认路由", []],
  ["review:n11-rip-distance-vector", "n11-rip-distance-vector", "21 RIP距离向量与路由表更新", []],
  ["review:n11-icmp", "n11-icmp", "22 ICMP差错报告与网络诊断", []],
];
const ENTITIES = {"colon":":","comma":",","div":"÷","divide":"÷","emsp13":" ","emsp14":" ","emsp":" ","ensp":" ","equals":"=","hairsp":" ","Hat":"^","lpar":"(","MediumSpace":" ","minus":"−","nbsp":" ","ndash":"–","NewLine":"\n","NonBreakingSpace":" ","num":"#","numsp":" ","period":".","plus":"+","puncsp":" ","rpar":")","sol":"/","Tab":"\t","ThickSpace":"  ","thinsp":" ","ThinSpace":" ","times":"×","VeryThinSpace":" ","amp":"&","lt":"<","gt":">","quot":"\"","apos":"'"};

function decode(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]+);/gi, (match, entity) => {
    if (entity.startsWith("#")) {
      const hex = entity[1].toLowerCase() === "x";
      const code = Number.parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10);
      return code <= 0x10ffff && code > 0 ? String.fromCodePoint(code) : "\ufffd";
    }
    return Object.hasOwn(ENTITIES, entity) ? ENTITIES[entity] : match;
  });
}
const normalize = (text) => text.replace(/\s+/gu, "");
const plain = (html) => normalize(decode(html.replace(/<[^>]*>/gu, " ")));
const attr = (tag, name) => {
  const match = tag.match(new RegExp(`(?:^|\\s)${name}\\s*=\\s*(["'])(.*?)\\1`, "u"));
  return match ? decode(match[2]) : null;
};
const svgTexts = (html) => [...html.matchAll(/<text\b([^>]*)>([^<]*)<\/text>/gu)];

function reviewRegion(html, anchor) {
  const sections = [...html.matchAll(/<section\b[^>]*>/giu)].filter((m) =>
    (attr(m[0], "class") || "").split(/\s+/u).includes("review-topic"));
  const index = sections.findIndex((m) => attr(m[0], "id") === anchor);
  assert.ok(index >= 0, `缺少复习节：${anchor}`);
  const end = sections[index + 1]?.index ?? html.indexOf("</main>", sections[index].index);
  assert.ok(end > sections[index].index, `取文范围无效：${anchor}`);
  return html.slice(sections[index].index, end)
    .replace(/<details\b[^>]*\bclass\s*=\s*["'][^"']*\bv1-videos\b[^"']*["'][^>]*>[\s\S]*?<\/details\s*>/giu, " ")
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/giu, " ");
}

function inspect(id, anchor, title, marks) {
  const entry = E2_MINDMAPS_NET_REVIEW[id];
  const svg = read(entry.href);
  const root = svg.match(/^<svg\b[^>]*>/u)?.[0];
  assert.ok(root, id);
  assert.equal(attr(root, "xmlns"), "http://www.w3.org/2000/svg", id);
  assert.equal(attr(root, "data-topic-id"), id);
  assert.equal(attr(root, "data-source"), `${PAGE}#${anchor}`);
  assert.equal(attr(root, "role"), "img");
  assert.equal(attr(root, "aria-labelledby"), "svg-title svg-desc");
  const width = Number(attr(root, "width"));
  const height = Number(attr(root, "height"));
  assert.ok(width > 0 && width <= 1000 && height > 0, id);
  assert.equal(attr(root, "viewBox"), `0 0 ${width} ${height}`);
  assert.equal(decode(svg.match(/<title id="svg-title">([^<]*)<\/title>/u)?.[1] || ""), `${title} · 思维导图`);
  assert.equal(decode(svg.match(/<desc id="svg-desc">([^<]*)<\/desc>/u)?.[1] || ""), `节点逐字摘自 ${PAGE}`);
  assert.doesNotMatch(svg, /\baria-label\s*=|<tspan\b|<script\b/iu, id);
  assert.ok(Buffer.byteLength(svg, "utf8") <= 25000, id);
  const groups = [...svg.matchAll(/<g\b([^>]*)>([\s\S]*?)<\/g>/gu)];
  assert.ok(groups.length >= 5 && groups.length <= 40, id);
  let roots = 0;
  let previousDepth = 0;
  const nodes = groups.map((g, index) => {
    assert.equal(attr(g[1], "data-node"), String(index), id);
    const depth = Number(attr(g[1], "data-depth"));
    assert.ok(attr(g[1], "data-depth") !== null && Number.isInteger(depth) && depth >= 0 && depth <= 3, id);
    assert.ok(depth <= previousDepth + 1, id);
    previousDepth = depth;
    if (depth === 0) { roots++; assert.equal(index, 0, id); }
    assert.doesNotMatch(g[2], /<g\b|<path\b|<text\b[^>]*\bdata-mark=/u, id);
    const texts = svgTexts(g[2]);
    assert.ok(texts.length, id);
    for (const t of texts) {
      assert.ok(normalize(decode(t[2])), id);
      assert.ok(Number(attr(t[1], "font-size")) >= 16, id);
      // East Asian full-width characters count as one; narrow characters as half.
      const units = [...decode(t[2])].reduce((n, ch) => n + (/[^\x00-\x7f]/u.test(ch) ? 2 : 1), 0);
      assert.ok(units <= 48, `${id}: ${t[2]}`);
    }
    assert.equal(g[2].replace(/<rect\b[^>]*\/>/gu, "").replace(/<text\b[^>]*>[^<]*<\/text>/gu, "").trim(), "", id);
    return normalize(texts.map((t) => decode(t[2])).join(""));
  });
  assert.equal(roots, 1, id);
  assert.equal(nodes[0], normalize(title), id);
  const remaining = svg.replace(/<g\b[^>]*>[\s\S]*?<\/g>/gu, "");
  const marked = svgTexts(remaining);
  assert.deepEqual(marked.map((m) => decode(m[2])), marks, id);
  for (const m of marked) {
    assert.equal(attr(m[1], "data-mark"), m[2].startsWith("【存疑】") ? "disputed" : "thin", id);
  }
  assert.equal(svgTexts(svg).length, groups.reduce((n, g) => n + svgTexts(g[2]).length, 0) + marked.length, id);
  assert.equal((svg.match(/<text\b/gu) || []).length, svgTexts(svg).length, id);
  assert.ok(svgTexts(svg).every((m) => normalize(decode(m[2]))), id);
  return { nodes, bytes: Buffer.byteLength(svg, "utf8") };
}

test("M3 数据模块 22 个键按原稿顺序，文件集合与标记准确", () => {
  assert.equal(EXPECTED.length, 22);
  assert.deepEqual(Object.keys(E2_MINDMAPS_NET_REVIEW), EXPECTED.map(([id]) => id));
  assert.deepEqual(Object.keys(E2_MINDMAPS_NET_REVIEW).filter((id) => E2_MINDMAPS_NET_REVIEW[id].thin), []);
  assert.deepEqual(Object.keys(E2_MINDMAPS_NET_REVIEW).filter((id) => E2_MINDMAPS_NET_REVIEW[id].disputed), []);
  const files = EXPECTED.map(([id, anchor]) => {
    const entry = E2_MINDMAPS_NET_REVIEW[id];
    const filename = `review-${anchor}.svg`;
    assert.equal(entry.href, DIR + filename, id);
    assert.equal(existsSync(new URL(entry.href, ROOT)), true, id);
    return filename;
  });
  assert.deepEqual(readdirSync(new URL(DIR, ROOT)).filter((f) => f.endsWith(".svg")).sort(), files.sort());
});

test("M3 SVG 结构、节点、根标题、标记和体积符合规范", () => {
  let bytes = 0;
  for (const args of EXPECTED) bytes += inspect(...args).bytes;
  assert.ok(bytes <= 300000);
});

test("M3 全部节点逐字匹配真实 R2 复习节原稿", () => {
  const html = read(PAGE);
  for (const args of EXPECTED) {
    const [id, anchor, title] = args;
    const region = reviewRegion(html, anchor);
    const source = plain(region);
    const firstHeading = region.match(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]\s*>/iu);
    assert.ok(firstHeading, id);
    assert.equal(plain(firstHeading[1]), normalize(title), id);
    for (const node of inspect(...args).nodes) {
      assert.ok(node && source.includes(node), `${id} 原稿未找到节点：${node}`);
    }
  }
});
