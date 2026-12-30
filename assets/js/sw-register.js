/* 注册离线缓存；不弹安装提示。 */
(function () {
  if (!("serviceWorker" in navigator) || location.protocol === "file:") return;
  window.addEventListener("beforeinstallprompt", function (event) { event.preventDefault(); });
  var script = document.currentScript;
  var root = new URL("../../", script ? script.src : location.href);
  function registerOffline() {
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
          if (!studyAsset && !original) continue;
          pending.add(item.name);
        }
        controller.postMessage({ type:"cache-view", resources:Array.from(pending) });
      };
      navigator.serviceWorker.addEventListener("controllerchange",warmCurrentView,{once:true});
      if (!navigator.serviceWorker.controller) navigator.serviceWorker.ready.then(warmCurrentView);
      reg.update().catch(function () {});
    }).catch(function () {});
  }
  if (document.readyState === "complete") registerOffline();
  else window.addEventListener("load",registerOffline,{once:true});
})();
