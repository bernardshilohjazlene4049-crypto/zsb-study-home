/* 全站外壳：统一顶栏（桌面）/ 底部标签栏（手机），并按页面类型挂载首页、科目入口、讲义三栏等模块。
 * 只改外壳、导航和布局；讲义正文不改动。页面在 <head> 同步引入本文件。 */
(function () {
  "use strict";
  var d = document;
  var script = d.currentScript;
  if (!script || d.documentElement.hasAttribute("data-shell")) return;
  d.documentElement.setAttribute("data-shell", "");
  d.documentElement.classList.add("shell-js");
  var themeMeta = d.querySelector('meta[name="theme-color"]');
  if (themeMeta) themeMeta.setAttribute("content", "#e8eef7");

  var ROOT = new URL("../../", script.src);
  var here = new URL(location.href);
  var rel = decodeURIComponent(here.pathname).slice(decodeURIComponent(ROOT.pathname).length);
  if (rel === "" || /\/$/.test(rel)) rel += "index.html";

  var ICONS = {
    home: '<path d="M3.5 10.2 12 3.8l8.5 6.4V20a1 1 0 0 1-1 1h-5v-6.2h-5V21h-5a1 1 0 0 1-1-1z"/>',
    layers: '<path d="m12 3.5 8.5 4.6L12 12.7 3.5 8.1z"/><path d="m3.5 12 8.5 4.6 8.5-4.6"/><path d="m3.5 15.9 8.5 4.6 8.5-4.6"/>',
    tower: '<circle cx="12" cy="12" r="2.2"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14"/>',
    chart: '<path d="M4 20h16"/><path d="M7 16v-4M12 16V7M17 16v-6"/>',
    book: '<path d="M12 6.5C10.3 5.2 7.9 4.6 4 4.8v13.5c3.9-.2 6.3.4 8 1.7 1.7-1.3 4.1-1.9 8-1.7V4.8c-3.9-.2-6.3.4-8 1.7z"/><path d="M12 6.5V20"/>',
    code: '<path d="m8 7-5 5 5 5"/><path d="m16 7 5 5-5 5"/><path d="m14 5-4 14"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.3"/><path d="m15.6 15.6 4.9 4.9"/>'
  };
  function svg(name, size) {
    return '<svg width="' + (size || 18) + '" height="' + (size || 18) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + ICONS[name] + "</svg>";
  }

  var NAV = [
    { key: "home", label: "首页", short: "首页", href: "index.html", icon: "home" },
    { key: "subjects", label: "科目", short: "科目", href: "index.html#subjects", icon: "layers" },
    { key: "lab", label: "代码实操", short: "实操", href: "study/lab.html", icon: "code" },
    { key: "notes", label: "课堂资料", short: "资料", href: "notes/index.html", icon: "book" },
    { key: "review", label: "学习记录", short: "记录", href: "study/overview.html", icon: "chart" },
    { key: "search", label: "全站搜索", short: "搜索", href: "search.html", icon: "search", desktopOnly: true }
  ];

  function activeKey() {
    if (rel === "index.html") return location.hash === "#subjects" ? "subjects" : "home";
    if (rel === "search.html") return "search";
    if (rel === "study/lab.html") return "lab";
    if (/^notes\/(network|web)-review\.html$/.test(rel)) return /^#(?:timeline(?:-title)?|date-)/.test(location.hash) ? "notes" : "subjects";
    if (rel.indexOf("notes/") === 0) return "notes";
    if (/^(gs|yy|jsj|c|wy|wl)\//.test(rel)) return "subjects";
    if (rel.indexOf("study/") === 0 || rel.indexOf("tower/") === 0) return "review";
    return "";
  }

  function link(item, cls, withShort) {
    return '<a class="' + cls + '" data-shell-nav="' + item.key + '" href="' + new URL(item.href, ROOT).href.replace(ROOT.href, base()) + '">' +
      '<span class="' + cls + '__icon">' + svg(item.icon) + "</span>" +
      '<span class="' + cls + '__label">' + (withShort ? item.short : item.label) + "</span></a>";
  }

  // 站点根的相对路径（例如 "../"），保证本地和 /zsb-study-home/ 下都能用。
  function base() {
    var depth = rel.split("/").length - 1;
    var out = "";
    for (var i = 0; i < depth; i++) out += "../";
    return out;
  }

  function markActive() {
    var key = activeKey();
    var nodes = d.querySelectorAll("[data-shell-nav]");
    for (var i = 0; i < nodes.length; i++) {
      var on = nodes[i].getAttribute("data-shell-nav") === key;
      nodes[i].classList.toggle("is-active", on);
      if (on) nodes[i].setAttribute("aria-current", "page");
      else nodes[i].removeAttribute("aria-current");
    }
  }

  function buildHeader() {
    var header = d.createElement("header");
    header.className = "site-header shell-header";
    header.innerHTML =
      '<div class="shell-header__inner">' +
        '<a class="shell-brand" href="' + base() + 'index.html">' +
          '<span class="shell-brand__mark" aria-hidden="true"></span>' +
          '<span class="shell-brand__name">辽宁专升本 · 计算机类学习站</span>' +
        "</a>" +
        '<nav class="shell-nav" aria-label="全站导航">' + NAV.map(function (n) { return link(n, "shell-nav__link"); }).join("") + "</nav>" +
        '<a class="shell-header__search" data-shell-nav="search" href="' + base() + 'search.html" aria-label="搜索">' + svg("search", 20) + "</a>" +
      "</div>";
    return header;
  }

  function buildTabbar() {
    var nav = d.createElement("nav");
    nav.className = "shell-tabbar";
    nav.setAttribute("aria-label", "全站导航（底部）");
    nav.innerHTML = NAV.filter(function (n) { return !n.desktopOnly; }).map(function (n) { return link(n, "shell-tab", true); }).join("");
    return nav;
  }

  function mountChrome() {
    var old = d.querySelector(".site-header:not(.shell-header)") || d.querySelector("header.topbar");
    var header = buildHeader();
    if (old) {
      // 顶栏里的阅读进度条等非导航部件保留下来。
      var keep = old.querySelectorAll(":scope > .reading-progress");
      for (var i = 0; i < keep.length; i++) header.appendChild(keep[i]);
      old.replaceWith(header);
    } else {
      var shell = d.querySelector(".site-shell");
      (shell || d.body).insertBefore(header, (shell || d.body).firstChild);
    }
    var extra = d.querySelectorAll(".site-header:not(.shell-header)");
    for (var j = 0; j < extra.length; j++) extra[j].remove();
    d.body.appendChild(buildTabbar());
    var footer = d.querySelector("footer.site-footer");
    if (footer && !footer.textContent.trim()) {
      footer.innerHTML = '<div class="site-footer__inner"><span>辽宁专升本 · 计算机类学习站</span></div>';
    }
    markActive();
    window.addEventListener("hashchange", markActive);

    // 悬浮液态玻璃“↑ 顶部”胶囊（长讲义/复习页滚动超过 480px 自动浮现）
    var topFab = d.createElement("button");
    topFab.type = "button";
    topFab.className = "lg-top-fab";
    topFab.setAttribute("aria-label", "↑ 顶部，回到页面顶部");
    topFab.innerHTML = '<span class="lg-top-fab__text"><span class="lg-top-fab__icon" aria-hidden="true">↑</span> <span class="lg-top-fab__label">顶部</span></span>';
    topFab.addEventListener("click", function () {
      var prefersReducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
    });
    d.body.appendChild(topFab);
    var ticking = false;
    var lastScrollY = window.scrollY || 0;
    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var currentScrollY = window.scrollY || 0;
        var isNarrowViewport = window.matchMedia && window.matchMedia("(max-width: 820px)").matches;
        var scrollingUp = currentScrollY < lastScrollY;
        topFab.classList.toggle("is-shown", currentScrollY > 480 && (!isNarrowViewport || scrollingUp));
        lastScrollY = currentScrollY;
        ticking = false;
      });
    }, { passive: true });

    // 全站按 / 键快速进入搜索页（search.html 自身已有聚焦逻辑）
    if (rel !== "search.html") {
      d.addEventListener("keydown", function (e) {
        if (e.defaultPrevented || e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
        var tag = (d.activeElement && d.activeElement.tagName) || "";
        if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag) || (d.activeElement && d.activeElement.isContentEditable)) return;
        if (d.querySelector("dialog[open]")) return;
        e.preventDefault();
        location.href = base() + "search.html";
      });
    }
  }

  var KIND = (function () {
    if (rel === "index.html") return "home";
    if (/^(gs|yy|jsj|c|wy|wl)\/index\.html$/.test(rel)) return "subject";
    if (/^(gs\/gs1|gs\/gs45|yy\/yy5|jsj\/jsj1|jsj\/ppt5|c\/notes)\.html$/.test(rel)) return "lecture";
    if (/^wy\/(html|html5|css)\/[^/]+\.html$/.test(rel) && !/\/index\.html$/.test(rel)) return "lecture";
    if (/^wy\/ch[12]\/[^/]+\.html$/.test(rel)) return "lecture";
    if (/^wl\/ch[1-6]\/[^/]+\.html$/.test(rel)) return "lecture";
    if (/^wy\/(html|html5|css|examples|reference)\/index\.html$/.test(rel)) return "lecture";
    if (rel === "study/graph.html") return "graph";
    if (rel === "study/overview.html") return "overview";
    return "";
  })();
  d.documentElement.setAttribute("data-shell-kind", KIND || "plain");

  window.ZSBShell = { root: ROOT.href, rel: rel, base: base(), kind: KIND, svg: svg };

  function ensureLiquidGlassStyle() {
    if (!d.querySelector('link[data-shell-style="motion-studio"]')) {
      var ms = d.createElement("link");
      ms.rel = "stylesheet";
      ms.href = new URL("assets/css/motion-studio.css", ROOT).href;
      ms.setAttribute("data-shell-style", "motion-studio");
      if (d.head) d.head.appendChild(ms);
    }
    var existing = d.querySelector('link[data-shell-style="liquid-glass"]');
    if (!existing) {
      existing = d.createElement("link");
      existing.rel = "stylesheet";
      existing.href = new URL("assets/css/liquid-glass.css", ROOT).href;
      existing.setAttribute("data-shell-style", "liquid-glass");
    }
    if (d.head && d.head.lastElementChild !== existing) {
      d.head.appendChild(existing);
    }
  }
  ensureLiquidGlassStyle();

  function mountLessonStyles() {
    if (KIND !== "lecture" || rel.indexOf("wy/") !== 0) return;
    if (d.querySelector('link[data-shell-style="lesson-upgrade"]')) return;
    var link = d.createElement("link");
    link.rel = "stylesheet";
    link.href = new URL("assets/css/lesson-upgrade.css", ROOT).href;
    link.setAttribute("data-shell-style", "lesson-upgrade");
    d.head.appendChild(link);
  }

  function mountAmbientOrbs() {
    if (!d.body || d.querySelector(".lg-ambient")) return;
    var amb = d.createElement("div");
    amb.className = "lg-ambient";
    amb.setAttribute("aria-hidden", "true");
    amb.innerHTML = '<span class="lg-orb lg-orb--blue1"></span><span class="lg-orb lg-orb--red1"></span><span class="lg-orb lg-orb--blue2"></span><span class="lg-orb lg-orb--red2"></span>';
    d.body.insertBefore(amb, d.body.firstChild);
  }

  function start() {
    mountLessonStyles();
    ensureLiquidGlassStyle();
    mountAmbientOrbs();
    mountChrome();
    var bootMotion = function () {
      import(new URL("assets/js/motion/site-motion.js", ROOT).href)
        .then(function (m) { m.initSiteMotion(); })
        .catch(function () {});
      if (KIND === "home") {
        import(new URL("assets/js/motion/scenes-3d.js", ROOT).href)
          .then(function (m) { return m.mountHeroCrystal3D(); })
          .catch(function () {});
      }
    };
    if (window.requestIdleCallback) window.requestIdleCallback(bootMotion, { timeout: 900 });
    else setTimeout(bootMotion, 120);
    if (!KIND) return;
    import(new URL("assets/js/shell/" + KIND + ".js", ROOT).href)
      .then(function (m) { return m.mount(window.ZSBShell); })
      .catch(function (error) {
        d.documentElement.classList.add("shell-failed");
        var pending = d.querySelectorAll('[aria-busy="true"]');
        for (var i = 0; i < pending.length; i++) pending[i].setAttribute("aria-busy", "false");
        if (window.console) console.warn("外壳模块加载失败", error);
      });
  }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", start);
  else start();
})();
