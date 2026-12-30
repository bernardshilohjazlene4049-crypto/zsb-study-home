/* 离线缓存。
 * - 页面、脚本、样式、数据：网络优先，联网时总是取最新版本（向服务器重新校验），断网时用缓存。
 * - 图片与字体：先用缓存，后台更新。
 * - 视频（mp4/webm）与分段请求：不经过缓存。
 * VERSION 与 PRECACHE 由 .github/scripts/sw-build.mjs 在构建时写入（版本号 = commit SHA）。
 */
const VERSION = "dev";
const PRECACHE = [];
// 两个 Pages 子目录同源，学习记录共享，离线资源的生命周期各自独立。
const SCOPE = self.registration.scope;
const SITE = new URL(SCOPE).pathname;
const PREFIX = SITE === "/zsb-study-home/" ? "zsb-study-shell-"
  : SITE === "/zsb-study-lite/" ? "zsb-study-lite-shell-" : "zsb-study:" + SITE + ":";
const CACHE = PREFIX + VERSION;
const FRESH = /\.(html?|js|mjs|css|json|vtt|webmanifest|pf_[a-z]+)$|\/$/i;
const MEDIA = /\.(mp4|webm|m4v|mov|mp3|m4a)$/i;

// 片段用于课堂路由和临时配对，不属于静态文件地址。
const cacheKey = request => request.url.includes("#") ? request.url.split("#", 1)[0] : request;
self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // 仍向服务器核对版本，允许用 304 复用当前页面已下载的文件。
    await Promise.allSettled(PRECACHE.map((url) => cache.add(new Request(url, { cache: "no-cache" }))));
    await self.skipWaiting();
  })());
});

// 接管时仅保存这一页使用过、且不在固定清单内的本地静态资源。
self.addEventListener("message", (event) => {
  if (event.data?.type !== "cache-view" || !Array.isArray(event.data.resources)) return;
  const sourceURL = event.source?.url;
  if (!sourceURL?.startsWith(SCOPE)) return;
  const currentPage = new URL(sourceURL).pathname;
  const inRoom = currentPage === SITE + "study/qike/" || currentPage === SITE + "study/qike/index.html";
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const files = new Set(event.data.resources.filter((s) => {
      if (typeof s !== "string" || !s.startsWith(SCOPE) || s.includes("..")) return false;
      const path = s.slice(SCOPE.length);
      if (PRECACHE.includes(path)) return false;
      const page = /^[a-z0-9_./-]+\.html$/i.test(path) && SITE + path === currentPage;
      const original = currentPage === SITE + "study/originals/index.html" && (path === "study/qike/art/logo.svg" || path === "study/qike/sync.css" || /^study\/originals\/(?:(?:library|catalog|train|train-data|paper-cloud|paper-sync-merge|paper-plan|paper-round|round-ui)\.js|(?:index|train|round)\.css|excel\/[aq]\d\d\.webp|figures\/[a-z\d-]+\.jpg)$/.test(path));
      // 直达课堂的首屏约 75 个脚本和样式。只接受本站课堂静态文件，不携带查询或学习记录。
      const classroom = inRoom && (path === "study/qike/index.html" || /^(?:study\/originals\/paper-sync-merge\.js|study\/qike\/(?:[a-z\d-]+\.(?:js|css)|vendor\/katex\.min\.(?:js|css)|vendor\/fonts\/KaTeX_[a-zA-Z-]+\.(?:woff2?|ttf)|art\/(?:logo\.svg|(?:home-books|home-head|banner)\.png)|written-diagrams\/[a-z\d-]+\.svg))$/.test(path));
      return page || original || classroom || /^(?:assets|data|notes\/data)\/[a-z0-9_./-]+\.(?:css|js|json|svg)$/i.test(path);
    }).slice(0,inRoom ? 96 : 80));
    await Promise.allSettled([...files].map(async url => {
      if (!await cache.match(url)) await cache.add(new Request(url, {cache:"force-cache"}));
    }));
    const reply = event.ports?.[0];
    if (inRoom && reply) {
      // 消息仅返回是否备齐，不把缓存清单、访问路径或记录发回页面。
      const required = event.data.required;
      const cached = new Set((await cache.keys()).map(req => req.url.split('#', 1)[0]));
      const ready = Array.isArray(required) && required.length > 0 && required.length <= 96 &&
        required.every(url => typeof url === "string" && url.startsWith(SCOPE) &&
          (files.has(url) || PRECACHE.includes(url.slice(SCOPE.length))) && cached.has(url));
      reply.postMessage({ready});
    }
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    // 更新时先沿用本机已经打开过的讲义与题卡。新版本的预缓存始终优先。
    // 只处理本站缓存。写入失败时保留旧副本，不影响接管。
    const current = await caches.open(CACHE);
    const previous = (await caches.keys()).filter((key) => key.startsWith(PREFIX) && key !== CACHE);
    for (const key of previous.reverse()) {
      try {
        const old = await caches.open(key);
        for (const request of await old.keys()) {
          if (!request.url.startsWith(SCOPE) || MEDIA.test(new URL(request.url).pathname)) continue;
          if (await current.match(request, { ignoreSearch: true })) continue;
          const response = await old.match(request);
          if (response?.ok) await current.put(cacheKey(request), response);
        }
        await caches.delete(key);
      } catch { /* 剩余空间不足也应允许继续使用新版本。 */ }
    }
    await self.clients.claim();
  })());
});

function saveResponse(event, cache, request, response) {
  if (response.ok && response.type === "basic" && response.status !== 206) {
    event.waitUntil(cache.put(cacheKey(request), response.clone()).catch(() => {}));
  }
  return response;
}

async function networkFirst(event, request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request, { cache: "no-cache" });
    return saveResponse(event, cache, request, response);
  } catch (error) {
    const url = new URL(request.url);
    const hit = await cache.match(request, { ignoreSearch: true })
      || (url.pathname.endsWith("/") && await cache.match(url.pathname + "index.html", { ignoreSearch: true }));
    if (hit) return hit;
    if (request.mode === "navigate") {
      const offline = await cache.match("offline.html");
      if (offline) return offline;
    }
    throw error;
  }
}

async function cacheFirst(event, request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request, { ignoreSearch: true });
  const update = fetch(request).then((response) => saveResponse(event, cache, request, response));
  if (hit) { event.waitUntil(update.catch(() => {})); return hit; }
  return update;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || request.headers.has("range")) return;
  const url = new URL(request.url);
  if (!url.href.startsWith(SCOPE) || MEDIA.test(url.pathname)) return;
  if (request.mode === "navigate" || FRESH.test(url.pathname)) event.respondWith(networkFirst(event, request));
  else event.respondWith(cacheFirst(event, request));
});
