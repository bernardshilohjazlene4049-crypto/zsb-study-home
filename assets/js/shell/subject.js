// 科目首页：真实章节目录、学习地图和本章概览；讲义原文保留在学习资料中。
import { continueLocation, inlineTopicId, loadModel, topicHref } from "./model.js";
import { el, icon, bar, SUBJECT_ICON, shortSubjectName, statusDot } from "./ui.js";
import { hydrateIcons } from "./common.js";
import { saveRecentTopic } from "../features/recent-learning.js";

const SUBJECT_BY_PAGE = { "gs/index.html": "math", "yy/index.html": "english", "jsj/index.html": "computer_basics", "c/index.html": "c_language", "wy/index.html": "web_design", "wl/index.html": "network" };
const PRACTICE = {
  math: "gs/practice.html",
  english: "yy/yy5.html#quiz-4",
  computer_basics: "jsj/jsj1.html#mind-1.1",
  c_language: "c/notes.html#practice-1",
  web_design: "wy/html/quiz.html",
  network: "notes/network-review.html#topics"
};

export function splitChapterTitle(title) {
  const m = /^(第\s*[0-9一二三四五六七八九十百]+\s*[章节]|专题[一二三四五六七八九十]+)\s*(.*)$/.exec(String(title || ""));
  return m ? { no: m[1].replace(/\s+/g, " "), name: m[2] } : { no: "", name: String(title || "") };
}

// 继续学习必须命中本科目的实际知识点；否则沿用第一个未学完章，再选章内未学项。
export function selectCurrentTopic(nodes, subjectId, continuation, topicStatus) {
  const continued = continuation?.subject?.id === subjectId
    ? nodes.flatMap((node) => node.topics).find((t) => t.id === continuation.topic?.id) : null;
  const chapter = (continued && nodes.find((node) => node.topics.some((t) => t.id === continued.id)))
    || nodes.find((node) => node.topics.some((t) => topicStatus(t.id) === "none"))
    || nodes.find((node) => node.topics.length) || null;
  const topic = continued || chapter?.topics.find((t) => topicStatus(t.id) === "none") || chapter?.topics[0] || null;
  return { chapter, topic };
}

// sections 是章内小标题；章直属的知识点仍保留，且不重复列出分节知识点。
export function groupChapterTopics(node) {
  const included = new Set();
  const groups = (node.sections || []).map((section) => ({
    chapter: section.chapter,
    topics: section.topics.filter((t) => {
      if (included.has(t.id) || !node.topics.some((item) => item.id === t.id)) return false;
      included.add(t.id);
      return true;
    })
  }));
  const direct = node.topics.filter((t) => !included.has(t.id));
  if (direct.length) groups.push({ chapter: null, topics: direct });
  return groups;
}

export function chapterVideos(resources, chapterId) {
  return (resources || []).filter((r) => r.kind === "video" && r.chapter_id === chapterId && r.page_url);
}

export function chapterVideoRow(resource, base) {
  return el("a", { class: "chapter-video", href: base + resource.page_url }, [
    resource.poster ? el("img", { src: base + resource.poster, loading: "lazy", width: "160", height: "90", alt: "" }) : icon("play", 24),
    el("strong", { text: resource.title }),
    el("span", { text: resource.duration_label || "" })
  ]);
}

function firstHref(node, base) {
  const pick = node.topics.find((t) => topicHref(t, base));
  if (pick) return topicHref(pick, base);
  const ref = node.chapter.source_ref;
  return /\.html(#|$)/.test(ref || "") ? base + ref : "";
}

function setExpanded(button, panel, expanded) {
  button.setAttribute("aria-expanded", String(expanded));
  panel.hidden = !expanded;
}

export async function mount(shell) {
  const subjectId = SUBJECT_BY_PAGE[shell.rel];
  const main = document.querySelector("main.site-main") || document.querySelector("main");
  if (!subjectId || !main) return;
  const base = shell.base;
  const courseEntry = main.querySelector(":scope > .course-entry");
  const materialsHost = main.querySelector(":scope > .site-container") || main.firstElementChild;
  const fallbackMap = materialsHost?.querySelector("[data-subject-map-fallback]");
  const mapTitle = fallbackMap?.querySelector("h2")?.textContent || "学习地图";
  document.body.classList.add("shell-page", "shell-subject");
  const hero = main.querySelector(".page-hero");
  if (hero) hero.classList.add("subj-old-hero");

  const model = await loadModel();
  const subject = model.subjectById.get(subjectId);
  const name = shortSubjectName(subject);
  const nodes = model.chaptersOf(subjectId);
  const progress = model.subjectProgress(subjectId);
  const continued = model.continueItem();
  const { chapter: current, topic: currentTopic } = selectCurrentTopic(nodes, subjectId, continued, model.topicStatus);
  const mobile = matchMedia("(max-width: 760px)");
  const resume = currentTopic && continued?.topic.id === currentTopic.id ? continueLocation(continued, base) : null;
  const currentHref = resume?.href || (currentTopic && topicHref(currentTopic, base)) || (current && firstHref(current, base));
  const allTopics = nodes.flatMap((node) => node.topics);
  const rootPath = new URL(shell.root).pathname;
  const relativePage = (address) => {
    const path = address.pathname.slice(rootPath.length);
    return path.endsWith("/") ? `${path}index.html` : path;
  };
  const remember = (topic, address = location, positionLabel = "") => {
    if (!topic) return;
    void saveRecentTopic({
      topicId: topic.id,
      pageUrl: relativePage(address),
      anchor: address.hash.slice(1),
      title: topic.title,
      positionLabel
    }).catch(() => {
      // 记录失败不影响科目目录与讲义跳转。
    });
  };
  const topicForCurrentHash = () => location.hash && allTopics.find((topic) => {
    const href = topicHref(topic, base);
    if (!href) return false;
    const target = new URL(href, location.href);
    return relativePage(target) === shell.rel && (target.hash === location.hash || location.hash === `#${inlineTopicId(topic)}`);
  });
  remember(topicForCurrentHash());
  addEventListener("hashchange", () => remember(topicForCurrentHash()));

  function subjectCard(compact = false) {
    const heading = compact ? "strong" : courseEntry ? "h2" : "h1";
    const headingText = courseEntry && !compact ? "当前学习" : name;
    const nextLink = !compact && currentHref ? el("a", {
      class: "sh-btn sh-btn--primary subj-head__resume", href: currentHref,
      onclick: (event) => remember(currentTopic, event.currentTarget, resume?.label)
    }, [resume || progress.hasRecords ? "继续学习" : "开始学习", icon("chevron", 16)]) : null;
    return el(compact ? "div" : "header", { class: `subj-head${compact ? " subj-head--compact" : " sh-card"}` }, [
      el("span", { class: "subj-head__icon" }, [icon(SUBJECT_ICON[subjectId] || "book", 24)]),
      el("div", { class: "subj-head__title" }, [el(heading, { text: headingText })]),
      progress.hasRecords
        ? el("div", { class: "subj-head__progress" }, [
            el("div", { class: "subj-head__row" }, [el("strong", { text: `${progress.pct}%` }), el("span", { text: `${progress.done} / ${progress.total} 个知识点` })]),
            bar(progress.pct, `${name}学习进度`)
          ])
        : el("div", { class: "subj-head__progress subj-head__progress--empty", text: `${progress.total} 个知识点` }),
      nextLink ? el("div", { class: "subj-head__next" }, [
        el("div", { class: "subj-head__next-copy" }, [
          el("strong", { text: currentTopic?.title || current.chapter.title }),
          currentTopic ? el("span", { text: [current.chapter.title, resume?.label].filter(Boolean).join(" · ") }) : null
        ]),
        nextLink
      ]) : null
    ]);
  }

  function topicList(node, prefix) {
    return el("div", { class: "subj-topics", id: prefix }, [
      ...chapterVideos(model.site.resources, node.chapter.id).map((r) => chapterVideoRow(r, base)),
      ...groupChapterTopics(node).flatMap((group) => [
      group.chapter ? el("h3", { class: "subj-topics__section", text: group.chapter.title }) : null,
      el("ol", { class: "subj-topics__list" }, group.topics.map((topic) => {
        const isCurrent = topic.id === currentTopic?.id;
        const href = topicHref(topic, base);
        const topicLink = el(href ? "a" : "div", {
          class: `subj-topic${isCurrent ? " is-current" : ""}`, href: href || null, "aria-current": isCurrent ? "true" : null
        }, [
          statusDot(isCurrent ? "current" : model.topicStatus(topic.id)),
          Number.isFinite(topic.order) ? el("span", { class: "subj-topic__no", text: String(topic.order) }) : null,
          el("span", { class: "subj-topic__title", text: topic.title }),
          href ? icon("chevron", 14, "subj-topic__chev") : null
        ]);
        if (href) topicLink.addEventListener("click", (event) => remember(topic, event.currentTarget));
        return el("li", {}, [topicLink]);
      }))
    ])]);
  }

  function chapterList(prefix, expandCurrent) {
    return el("ol", { class: "subj-chapters" }, nodes.map((node, index) => {
      const panel = topicList(node, `${prefix}-${index}`);
      const button = el("button", {
        type: "button", class: "subj-chapter__toggle", "aria-controls": panel.id,
        onclick: () => setExpanded(button, panel, panel.hidden)
      }, [icon("chevron", 16, "subj-chapter__chev"), el("span", { class: "subj-chapter__title", text: node.chapter.title }),
        el("small", { class: "subj-chapter__count", text: `${node.topics.length} 个知识点` })]);
      setExpanded(button, panel, expandCurrent && node === current);
      return el("li", { class: `subj-chapter${node === current ? " is-current" : ""}` }, [button, panel]);
    }));
  }

  const tocChapters = el("div", { id: "shell-toc-chapters" }, [chapterList("shell-toc-chapter", false)]);
  const tocMap = el("ol", { class: "subj-chapters subj-toc__map", id: "shell-toc-map", hidden: true }, nodes.map((node) => {
    const href = firstHref(node, base);
    return el("li", {}, [el(href ? "a" : "div", { class: "subj-toc__map-link", href: href || null }, [
      el("span", { text: node.chapter.title }), icon("chevron", 14)
    ])]);
  }));
  const tabButtons = ["章节速查", "学习地图"].map((label, index) => el("button", {
    type: "button", class: "subj-toc__tab", "aria-pressed": String(index === 0),
    "aria-controls": index === 0 ? tocChapters.id : tocMap.id,
    onclick: () => selectTocTab(index)
  }, [label]));
  function selectTocTab(index) {
    tabButtons.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
    tocChapters.hidden = index !== 0;
    tocMap.hidden = index !== 1;
  }
  const tocPanel = el("div", { id: "shell-toc-panel", class: "subj-toc__panel" }, [
    subjectCard(true), el("div", { class: "subj-toc__tabs", "aria-label": "本章目录" }, tabButtons), tocChapters, tocMap
  ]);
  const tocToggle = el("button", {
    type: "button", class: "subj-disclosure subj-toc__toggle", "aria-controls": tocPanel.id,
    onclick: () => setExpanded(tocToggle, tocPanel, tocPanel.hidden)
  }, [icon("list", 20), el("span", { class: "subj-disclosure__text" }, [
    el("strong", { text: "本章目录" }), el("small", { text: [current?.chapter.title, currentTopic?.title].filter(Boolean).join(" · ") })
  ]), icon("chevron", 16, "subj-disclosure__chev")]);
  const toc = el("aside", { class: "subj-toc sh-card", "aria-label": "本章目录" }, [tocToggle, tocPanel]);

  // 科目页自己没有资料内容时（例如只有目录的科目），不显示空的「学习资料」标题和入口。
  const hasMaterials = Boolean(materialsHost && [...materialsHost.children].some((c) => c !== fallbackMap && !c.matches(".page-hero") && c.textContent.trim()));
  const navItems = [
    ["章节目录", "#shell-map"],
    ["练习", base + PRACTICE[subjectId]],
    ["考点讲练", base + "study/exam.html#/course/" + subjectId],
    ["错题与复习", `${base}study/index.html#/mistakes`],
    ...(hasMaterials ? [["学习资料", "#shell-materials"]] : [])
  ];
  const subnav = el("nav", { class: "subj-nav sh-card", "aria-label": `${name}导航` }, navItems.map(([label, href], i) =>
    el("a", { class: `subj-nav__link${i === 0 ? " is-active" : ""}`, href }, [label])));

  const mapPanel = el("div", { id: "shell-map-panel" }, [chapterList("shell-map-chapter", !mobile.matches)]);
  const mapToggle = el("button", {
    type: "button", class: "subj-disclosure subj-map__toggle", "aria-controls": mapPanel.id,
    onclick: () => setExpanded(mapToggle, mapPanel, mapPanel.hidden)
  }, [icon("graph", 20), el("span", { class: "subj-disclosure__text" }, [
    el("strong", { text: mapTitle }), el("small", { text: `${nodes.length} 章 · ${progress.total} 个知识点` })
  ]), icon("chevron", 16, "subj-disclosure__chev")]);
  const map = el("section", { class: "subj-map sh-card", id: "shell-map", "aria-labelledby": "shell-map-title" }, [
    el("h2", { class: "subj-section-title subj-map__title", id: "shell-map-title", text: mapTitle }), mapToggle, mapPanel
  ]);

  let overview = null;
  if (current) {
    const stats = current.topics.map((t) => model.topicStats(t.id));
    const t = splitChapterTitle(current.chapter.title);
    const rows = [
      ["list", "知识点", `${current.topics.length} 个`],
      ["check", "已学", stats.some((s) => s.touched) ? `${stats.filter((s) => s.touched).length} 个` : "—"],
      ["pencil", "练习", stats.some((s) => s.answered) ? `${stats.reduce((n, s) => n + s.answered, 0)} 题` : "—"],
      ["book", "错题", stats.some((s) => s.mistakes) ? `${stats.reduce((n, s) => n + s.mistakes, 0)} 道` : "—"]
    ];
    overview = el("aside", { class: "subj-overview sh-card", "aria-labelledby": "shell-ov-title" }, [
      el("h2", { class: "subj-section-title", id: "shell-ov-title" }, ["本章概览", el("small", { text: `（${t.no || t.name}）` })]),
      el("dl", { class: "subj-overview__rows" }, rows.flatMap(([ico, k, v]) => [el("dt", {}, [icon(ico, 16), k]), el("dd", { text: v })]))
    ]);
  }

  // DOM 顺序与手机阅读、Tab 顺序一致；桌面通过 grid 将目录置于左栏。
  const top = el("div", { class: "subj-shell subj-grid" }, [subjectCard(), subnav, toc, map, overview]);
  const materialsHead = el("div", { class: "subj-materials-head", id: "shell-materials" }, [el("h2", { class: "subj-section-title", text: "学习资料" })]);
  main.insertBefore(top, materialsHost);
  const banner=top.querySelector("header.subj-head");
  if (banner) {
    banner.dataset.subject=subjectId;
    banner.querySelector(".subj-head__title").prepend(el("small",{class:"subj-brow",text:
      ["math","english","computer_basics"].includes(subjectId)?"公共课":subjectId==="web_design"?"技能考核":"专业综合课"}));
    const dock=el("section",{class:"subj-drill","aria-label":"专项训练"});
    const firstLesson={math:"wave",network:"prefix",web_design:"flex",english:"relative",computer_basics:"unsigned",c_language:"offset"}[subjectId];
    const links=el("div",{class:"subj-lessons"},[
      el("a",{href:base+"study/exam.html#/lesson/"+firstLesson,text:"互动讲义"}),
      el("a",{href:base+"study/exam.html#/library",text:"全部讲义"})
    ]);
    banner.append(dock,links);
    import("../exam-bank.js").then(bank=>{
      const list=bank.pairs.filter(p=>p.area===subjectId);
      function update(){
        let saved={};
        try {saved=bank.readProgress(localStorage);} catch {}
        const totals=bank.totals(list,saved);
        const due=bank.duePairs(saved).filter(p=>p.area===subjectId);
        const items=[...due,...list.filter(p=>!due.includes(p))];
        dock.replaceChildren(
          el("a",{href:base+"study/exam.html#/course/"+subjectId,class:"subj-summary"},[
            el("strong",{text:"专项练习　›"}),el("span",{text:"已练 "+totals.done+" · 答对 "+totals.passed+" · 待重练 "+totals.pending})]),
          el("details",{class:"subj-topics"},[
            el("summary",{text:"按考点练习 · "+items.length}),
            el("div",{class:"subj-chips"},items.map(p=>el("a",{href:base+"study/exam.html#/"+subjectId+"/"+p.id,text:(due.includes(p)?"重练 · ":"")+p.title})))
          ])
        );
        if(subjectId==="computer_basics")dock.querySelector(".subj-chips").append(el("a",{href:base+"study/exam.html#/course/office",text:"WPS 办公技能 ›"}));
      }
      update();window.addEventListener("pageshow",update);window.addEventListener("storage",update);
    }).catch(()=>{});
  }
  if (hasMaterials) main.insertBefore(materialsHead, materialsHost);
  fallbackMap?.remove();
  for (const link of main.querySelectorAll('a[href="#shell-map"]')) {
    link.addEventListener("click", () => setExpanded(mapToggle, mapPanel, true));
  }
  hydrateIcons(main);

  function syncViewport() {
    selectTocTab(0);
    setExpanded(tocToggle, tocPanel, !mobile.matches);
    setExpanded(mapToggle, mapPanel, true);
  }
  syncViewport();
  mobile.addEventListener("change", syncViewport);

  const links = subnav.querySelectorAll("a[href^='#']");
  const targets = [...links].map((a) => document.querySelector(a.getAttribute("href")));
  const io = new IntersectionObserver(() => {
    let idx = 0;
    targets.forEach((t, i) => { if (t && t.getBoundingClientRect().top < innerHeight * 0.4) idx = i; });
    links.forEach((a, i) => a.classList.toggle("is-active", i === idx));
  }, { threshold: [0, 1] });
  targets.forEach((t) => t && io.observe(t));

  import("./system-study.js")
    .then((m) => m.enhanceSubjectPage({ shell, model, subjectId }))
    .then(() => {
      const link = main.querySelector(".subj-head__resume");
      const card = currentTopic && document.getElementById(inlineTopicId(currentTopic));
      if (link && card && relativePage(link) === shell.rel && (!link.hash || link.hash === "#yyvideos")) {
        link.hash = card.id;
      }
      const target = topicForCurrentHash();
      if (target && location.hash === `#${inlineTopicId(target)}`) {
        document.getElementById(inlineTopicId(target))?.scrollIntoView({ block: "start" });
      }
    })
    .then(() => import("../features/topic-kit-e2.js"))
    .then((m) => m.mountSubjectTopicKitE2({ doc: document, rel: shell.rel, root: shell.root }))
    .catch(() => {});
}
