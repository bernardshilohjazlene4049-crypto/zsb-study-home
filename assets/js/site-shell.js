/* 全站外壳：透明顶栏和响应式导航轨，并按页面类型挂载首页、科目入口、讲义三栏等模块。
 * 只改外壳、导航和布局；讲义正文不改动。页面在 <head> 同步引入本文件。 */
(function () {
  "use strict";
  var d = document;
  var script = d.currentScript;
  if (!script || d.documentElement.hasAttribute("data-shell")) return;
  d.documentElement.setAttribute("data-shell", "");
  d.documentElement.classList.add("shell-js");
  var themeMeta = d.querySelector('meta[name="theme-color"]');
  if (!themeMeta) {
    themeMeta = d.createElement("meta");
    themeMeta.name = "theme-color";
    d.head.appendChild(themeMeta);
  }
  themeMeta.content = "#edf3fc";

  var ROOT = new URL("../../", script.src);
  var here = new URL(location.href);
  var rel = decodeURIComponent(here.pathname).slice(decodeURIComponent(ROOT.pathname).length);
  if (rel === "" || /\/$/.test(rel)) rel += "index.html";

  var ICONS = {
    calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18M8 14h.1m4 0h.1m4 0h.1M8 17h.1m4 0h.1"/>',
    map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3ZM9 3v15m6-12v15"/>',
    dashboard: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/>',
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
    { key: "search", label: "全站搜索", short: "搜索", href: "search.html", icon: "search" }
  ];

  function activeKey() {
    if (rel === "index.html") return location.hash === "#subjects" ? "subjects" : "home";
    if (rel === "search.html") return "search";
    if (rel === "study/exam.html" && location.hash.startsWith("#/task/")) return "lab";
    if (rel === "study/lab.html") return "lab";
    if (rel === "study/exam.html") return "subjects";
    if (/^notes\/(network|web)-review\.html$/.test(rel)) return /^#(?:timeline(?:-title)?|date-)/.test(location.hash) ? "notes" : "subjects";
    if (rel.indexOf("notes/") === 0) return "notes";
    if (/^(gs|yy|jsj|c|wy|wl)\//.test(rel)) return "subjects";
    if (rel.indexOf("study/") === 0 || rel.indexOf("tower/") === 0) return "review";
    return "";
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
    header.className = "site-header shell-header co-top";
    function view(path, label) {
      var current = rel === path ? ' class="is-active" aria-current="page"' : "";
      return '<a href="' + base() + path + '"' + current + '>' + label + '</a>';
    }
    header.innerHTML =
      '<div class="co-top-in">' +
        '<a class="co-brand" href="' + base() + 'index.html">' +
          '<svg xmlns="http://www.w3.org/2000/svg" width="34" height="34" viewBox="0 0 40 40" fill="none" aria-hidden="true"><defs><linearGradient id="blue-fold" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#51bdff"/><stop offset="1" stop-color="#0050f2"/></linearGradient></defs><path fill="#0f59f5" d="M2 11c5 0 12 3 16 7v18C11 31 8 30 2 30Z"/><path fill="url(#blue-fold)" d="M38 11c-5 0-12 3-16 7v18c7-5 10-6 16-6Z"/><path fill="#339eff" d="M10 3q7 1 10 5.5Q23 4 30 3v7q-6 2-10 6-4-4-10-6Z"/></svg>辽宁专升本</a>' +
        '<div class="co-view">' + view("index.html", "工作台") + view("notes/map.html", "学习地图") + view("study/exam.html", "考纲练习") + '</div>' +
        '<a class="co-find" data-shell-nav="search" href="' + base() + 'search.html" aria-label="全站搜索">' + svg("search", 21) + '</a>' +
      '</div>';
    var find = header.querySelector(".co-find");
    var search = d.getElementById("home-search");
    if (search) {
      find.before(search);
    } else if (rel !== "search.html") {
      find.insertAdjacentHTML("beforebegin", '<form class="co-search" role="search" action="' + base() + 'search.html">' +
        svg("search", 19) + '<input type="search" aria-label="全站搜索" placeholder="搜索知识点、讲义或练习" name="q" autocomplete="off" required><kbd aria-hidden="true">/</kbd></form>');
    }
    return header;
  }

  // 桌面竖轨与手机底栏共用一组可聚焦链接，短标签只对当前项展开。
  function buildRail() {
    var nav = d.createElement("nav");
    nav.className = "co-rail";
    nav.setAttribute("aria-label", "全站导航");
    nav.innerHTML = NAV.map(function (item) {
      return '<a class="co-link" data-shell-nav="' + item.key + '" href="' + base() + item.href +
        '" aria-label="' + item.label + '">' + svg(item.icon, 22) +
        '<span>' + item.short + '</span></a>';
    }).join("");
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
    header.after(buildRail());
    var examLink = d.querySelector("[data-exam-record]");
    if (examLink) {
      import(new URL("assets/js/exam-bank.js", ROOT).href).then(function (bank) {
        function refreshExam() {
          var data;
          try { data = bank.readProgress(window.localStorage); } catch { return; }
          var due = bank.duePairs(data);
          var training = bank.trainingSummary(data,bank.readTasks(window.localStorage));
          var count = training.pending;
          var next = d.getElementById("ex-next-step");
          var summary = bank.totals(bank.pairs, data);
          var session = bank.readDiagnosis(window.localStorage);
          if (next && training.next && !session && (training.next.due || !due.length)) {
            next.href = base()+"study/exam.html"+training.next.href;
            next.querySelector("strong").textContent = (training.next.due?"实操重练 · ":"继续实操 · ")+training.next.title;
          } else if (next && session) {
            var n = session.scores.length;
            next.href = base()+"study/exam.html#/resume";
            next.querySelector("strong").textContent = n===session.plan.length ? "查看本轮诊断结果" :
              "继续诊断 · 第 "+(n+1)+" 项 "+bank.areas[n].name;
          } else if (next && summary.done) {
            var pick = due[0] || bank.pairs.find(function(p){return data[p.id]?.solved?.length===1;})
              || bank.pairs.find(function(p){return !data[p.id]?.tries;});
            next.href = base()+"study/exam.html#/"+(pick ? pick.area+"/"+pick.id : "mixed");
            next.querySelector("strong").textContent = pick ? (count ? "重练 · " : "继续 · ") +pick.title : "再做一次八项诊断";
          }
          if (next && !session && !summary.done && !training.next) {
            next.href = base()+"study/exam.html#/mixed";
            next.querySelector("strong").textContent = "做 8 题，找出先练哪一项";
          }
          var done = training.passed;
          var resume = d.getElementById("training-summary");
          if (resume) {
            ["done","passed","pending"].forEach(function (k) {
              resume.querySelector("[data-count='"+k+"']").textContent = training[k];
            });
            resume.querySelector(".training-meter").style.setProperty("--fill",100*done/training.goal+"%");
            resume.querySelector(".training-meter").setAttribute("aria-label","累计答对 "+done+" / "+training.goal+" 题");
            resume.querySelector("[data-goal]").textContent = training.goal;
            resume.hidden = false;
          }
          examLink.href = base() + "study/exam.html#/book";
          examLink.textContent = count ? "待重练 " + count + " 个考点" : done ? "已答对 " + done + " 题" : "专项错题本";
        }
        refreshExam();
        window.addEventListener("pageshow", refreshExam);
        window.addEventListener("storage", refreshExam);
      }).catch(function () { /* 普通链接离线仍可用 */ });
    }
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
    header.classList.toggle("co-scrolled", window.scrollY > 12);
    var ticking = false;
    var lastScrollY = window.scrollY || 0;
    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var currentScrollY = window.scrollY || 0;
        header.classList.toggle("co-scrolled", currentScrollY > 12);
        var isNarrowViewport = window.matchMedia && window.matchMedia("(max-width: 820px)").matches;
        var scrollingUp = currentScrollY < lastScrollY;
        topFab.classList.toggle("is-shown", currentScrollY > 480 && (!isNarrowViewport || scrollingUp));
        lastScrollY = currentScrollY;
        ticking = false;
      });
    }, { passive: true });

    // 全站按 / 键快速进入搜索页（search.html 自身已有聚焦逻辑）
    if (rel !== "search.html" && rel !== "index.html") {
      d.addEventListener("keydown", function (e) {
        if (e.defaultPrevented || e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
        var tag = (d.activeElement && d.activeElement.tagName) || "";
        if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag) || (d.activeElement && d.activeElement.isContentEditable)) return;
        if (d.querySelector("dialog[open]")) return;
        e.preventDefault();
        var field = header.querySelector(".co-search input");
        if (field && field.offsetWidth) field.focus();
        else location.href = base() + "search.html";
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
  d.documentElement.setAttribute("data-shell-page", rel);

  window.ZSBShell = { root: ROOT.href, rel: rel, base: base(), kind: KIND, svg: svg };

  function appendStudyStyle(name) {
    var link = d.querySelector('link[data-shell-style="' + name + '"]');
    if (!link) {
      link = d.createElement("link");
      link.rel = "stylesheet";
      link.href = new URL("assets/css/" + name + ".css", ROOT).href;
      link.setAttribute("data-shell-style", name);
    }
    d.head.appendChild(link);
  }

  function mountTheme() {
    appendStudyStyle("motion-studio");
    appendStudyStyle("linen-cobalt");
    appendStudyStyle("study-layout");
  }
  mountTheme();

  function mountLessonStyles() {
    if (KIND !== "lecture" || !/^(wy|gs)\//.test(rel)) return;
    if (d.querySelector('link[data-shell-style="lesson-upgrade"]')) return;
    var link = d.createElement("link");
    link.rel = "stylesheet";
    link.href = new URL("assets/css/lesson-upgrade.css", ROOT).href;
    link.setAttribute("data-shell-style", "lesson-upgrade");
    d.head.appendChild(link);
  }

  function start() {
    mountLessonStyles();
    mountTheme();
    mountChrome();
    var bootMotion = function () {
      if (navigator.onLine === false && d.querySelector(".exam-body")) return;
      import(new URL("assets/js/motion/site-motion.js", ROOT).href)
        .then(function (m) { m.initSiteMotion({ decorateHero: false }); })
        .catch(function () {});
    };
    if (window.requestIdleCallback) window.requestIdleCallback(bootMotion, { timeout: 900 });
    else setTimeout(bootMotion, 120);
    if (!KIND) { d.documentElement.dataset.shellReady = "true"; return; }
    var hashReady = (KIND === "lecture" || KIND === "subject") && !window.zsbHashScroll
      ? import(new URL("assets/js/hash-scroll.js", ROOT).href).catch(function () {})
      : Promise.resolve();
    hashReady
      .then(function () { return import(new URL("assets/js/shell/" + KIND + ".js", ROOT).href); })
      .then(function (m) { return m.mount(window.ZSBShell); })
      .then(function () { d.documentElement.dataset.shellReady = "true"; })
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
