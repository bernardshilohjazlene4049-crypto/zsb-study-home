/* 注册离线缓存；不弹安装提示。 */
(function () {
  if (!("serviceWorker" in navigator) || location.protocol === "file:") return;
  window.addEventListener("beforeinstallprompt", function (event) { event.preventDefault(); });
  var script = document.currentScript;
  var root = new URL("../../", script ? script.src : location.href);
  const room = new URL("study/qike/", root);
  const inRoom = location.pathname === room.pathname || location.pathname === room.pathname + "index.html";
  let offlineTimer;
  function classroomState(state) {
    if (!inRoom) return;
    clearTimeout(offlineTimer);
    window.dispatchEvent(new CustomEvent("qike:offline", {detail: state}));
    if (state === "checking") offlineTimer = setTimeout(() => classroomState("online"), 90000);
  }
  function registerOffline() {
    classroomState("checking");
    navigator.serviceWorker.register(new URL("sw.js", root).href, {
      scope: root.pathname,
      updateViaCache: "none"
    }).then(function (reg) {
      // 新装或更新时，接管前已经请求的本地资源不会经过 fetch 事件。
      // 仅补齐当前已成功载入的资源，保留原 51 项安装清单，禁止预取课程和媒体。
      let warmedBy = null;
      const warmCurrentView = function () {
        const controller = navigator.serviceWorker.controller;
        if (!controller || controller === warmedBy) return;
        warmedBy = controller;
        const entries = performance.getEntriesByType("resource");
        const pending = new Set();
        // 目录链接和 index.html 共用一份离线入口，只补本页已请求的静态资源。
        if (inRoom) {
          pending.add(new URL("index.html", room).href);
          // 资源时间线可能截断，优先检查当前文档明确引用的脚本与样式。
          for (const el of document.querySelectorAll("script[src],link[rel=stylesheet][href]")) {
            const url = new URL(el.src || el.href);
            if (url.origin !== root.origin || url.search || url.hash) continue;
            if (url.pathname.startsWith(room.pathname) || url.href === script.src ||
                url.href === new URL("study/originals/paper-sync-merge.js", root).href) pending.add(url.href);
          }
        }
        const required = inRoom ? [...pending] : null;
        // 首次直达讲义时，导航和题卡常常早于 Service Worker 接管。
        if (location.pathname.startsWith(root.pathname) && /\.html$/.test(location.pathname)) {
          pending.add(new URL(location.pathname, root).href);
        }
        for (const item of entries) {
          const url = new URL(item.name);
          if (url.origin !== root.origin || !url.pathname.startsWith(root.pathname) ||
              url.search || url.pathname.endsWith("/sw-register.js")) continue;
          const file = url.pathname.slice(root.pathname.length);
          const studyAsset = /^(assets|data|notes\/data)\/.+\.(?:css|js|svg|json)$/.test(file);
          const original = file === "study/qike/art/logo.svg" || file === "study/qike/sync.css" || /^study\/originals\/(?:(?:library|catalog|train|train-data|paper-cloud|paper-sync-merge|paper-plan|paper-round|round-ui)\.js|(?:index|train|round)\.css|excel\/[aq]\d\d\.webp|figures\/[a-z\d-]+\.jpg)$/.test(file);
          const classroom = inRoom && /^(?:study\/originals\/paper-sync-merge\.js|study\/qike\/(?:[a-z\d-]+\.(?:js|css)|vendor\/katex\.min\.(?:js|css)|vendor\/fonts\/KaTeX_[a-zA-Z-]+\.(?:woff2?|ttf)|art\/(?:logo\.svg|(?:home-books|home-head|banner)\.png)|written-diagrams\/[a-z\d-]+\.svg))$/.test(file);
          if (!studyAsset && !original && !classroom) continue;
          pending.add(item.name);
        }
        const msg = { type:"cache-view", resources:Array.from(pending) };
        if (!inRoom) { controller.postMessage(msg); return; }
        classroomState("checking");
        const channel = new MessageChannel();
        channel.port1.onmessage = event => {
          channel.port1.close();
          if (navigator.serviceWorker.controller === controller) classroomState(event.data?.ready ? "ready" : "online");
        };
        controller.postMessage({...msg,required}, [channel.port2]);
      };
      navigator.serviceWorker.addEventListener("controllerchange",warmCurrentView,{once:true});
      if (!navigator.serviceWorker.controller) navigator.serviceWorker.ready.then(warmCurrentView);
      else if (inRoom) warmCurrentView();
      if (inRoom) window.addEventListener("online", () => { warmedBy = null; warmCurrentView(); });
      reg.update().catch(function () {});
    }).catch(function () { classroomState("online"); });
  }
  if (document.readyState === "complete") registerOffline();
  else window.addEventListener("load",registerOffline,{once:true});
})();
