// 首页：继续学习、今日到期复习、科目地图进度。没有本机记录时保持空状态。
import { continueLocation, loadModel, resetLearningCache, topicHref } from "./model.js";
import { el, icon, bar, shortSubjectName } from "./ui.js";

const keywords = {
  english: ["定语从句", "非谓语", "虚拟语气"],
  math: ["等价无穷小", "极限", "定积分"],
  computer_basics: ["操作系统", "PowerPoint", "Excel"],
  c_language: ["指针", "数组", "循环"],
  web_design: ["表单归属", "HTML", "CSS"],
  network: ["RIP", "CRC", "CIDR 地址块"]
};

function recovery() {
  return el("div", { class: "home-start home-start--error" }, [
    el("span", { class: "home-start__art" }, [icon("alert", 24)]),
    el("span", { class: "home-start__copy" }, [
      el("strong", { text: "学习记录暂时打不开" }),
      el("span", { text: "仍可浏览讲义，恢复后会继续记录。" })
    ]),
    el("button", { class: "sh-btn home-start__action", type: "button", onclick: () => location.reload() }, "重试")
  ]);
}

export async function mount(shell) {
  // 首次访问时首屏图片先于服务工作线程加载，接管后交给现有的图片缓存策略。
  const art = document.querySelector(".folio-art img");
  if ("serviceWorker" in navigator && !navigator.serviceWorker.controller) {
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      fetch(art.src, { cache: "force-cache" }).catch(() => {});
    }, { once: true });
  }
  art.onerror = () => { art.parentElement.hidden = true; };
  if (art.complete && !art.naturalWidth) art.parentElement.hidden = true;
  const select = document.querySelector("#home-scope");
  const reset = document.querySelector("#reset-scope");
  const courses = [...document.querySelectorAll(".co-course")];
  const hot = document.querySelector(".co-hot");
  const defaults = [...hot.querySelectorAll("a")].map((a) => a.textContent);
  const start = document.querySelector("#continue .co-empty");
  const dueEmpty = document.querySelector("#due .co-rest");
  const q = document.querySelector("#home-q");
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && !e.defaultPrevented && !e.ctrlKey && !e.metaKey && !e.altKey && !document.activeElement?.isContentEditable && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "")) {
      e.preventDefault();
      if (q.offsetWidth) q.focus();
      else document.querySelector(".co-find")?.click();
    }
  });
  const base = shell.base;
  const field = q.form;
  const mobile = matchMedia("(max-width: 700px)");
  const find = document.querySelector(".co-find");
  const closeSearch = () => {
    const opened = field.classList.contains("is-open");
    field.classList.remove("is-open");
    find.setAttribute("aria-expanded", "false");
    if (opened) find.focus({ preventScroll: true });
    else if (field.contains(document.activeElement)) document.activeElement.blur();
  };
  find.setAttribute("aria-controls", field.id);
  find.setAttribute("aria-expanded", "false");
  find.addEventListener("click", (event) => {
    if (!mobile.matches || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    if (field.classList.contains("is-open")) return closeSearch();
    field.classList.add("is-open");
    find.setAttribute("aria-expanded", "true");
    q.focus();
  });
  field.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); closeSearch(); } });
  document.addEventListener("pointerdown", (e) => {
    if (field.classList.contains("is-open") && !field.contains(e.target) && !find.contains(e.target)) closeSearch();
  });
  field.addEventListener("focusout", (e) => {
    if (e.relatedTarget && !field.contains(e.relatedTarget) && !find.contains(e.relatedTarget)) {
      field.classList.remove("is-open");
      find.setAttribute("aria-expanded", "false");
    }
  });
  field.addEventListener("formdata", (e) => { if (!select.value) e.formData.delete("subject"); });
  mobile.addEventListener("change", closeSearch);

  const layout = document.querySelector(".co-layout");
  const grid = document.querySelector(".co-courses");
  const compact = matchMedia("(max-width: 1030px)");
  function showLayout(choice) {
    const key = compact.matches ? "study.layout.small" : "study.layout.large";
    try {
      if (choice) localStorage.setItem(key, choice);
      else choice = localStorage.getItem(key);
    } catch { /* 受限浏览器仍可切换当前视图 */ }
    if (!["grid", "list"].includes(choice)) choice = compact.matches ? "list" : "grid";
    grid.dataset.view = choice;
    for (const b of layout.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.dataset.layout === choice));
  }
  layout.addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (button) showLayout(button.dataset.layout);
  });
  compact.addEventListener("change", () => showLayout());
  showLayout();

  const week = document.querySelector(".week");
  const date = document.querySelector(".co-date");
  const heading = document.querySelector("#due-title");
  const dueSlot = document.querySelector('[data-slot="due"]');
  let selectedDay = 0;

  // 自然周以本地日期计算。今天包括逾期，过去显示实际答题，未来只列出已排期的复习。
  function renderWeek(model) {
    const today = new Date();
    const weekday = (today.getDay() + 6) % 7;
    const dateAt = (offset) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
    const dayOf = (timestamp) => new Date(timestamp).toDateString();
    const fmt = (d) => d.toLocaleDateString("zh-CN", { month: "long", day: "numeric" });
    date.textContent = fmt(today) + "　" + today.toLocaleDateString("zh-CN", { weekday: "long" });
    date.dateTime = today.toLocaleDateString("sv-SE");
    const subject = select.value;
    const inScope = (t) => t && (!subject || t.subject_id === subject);
    const days = new Map(Array.from({ length: 7 }, (_, i) => [dayOf(dateAt(i - weekday)), new Map()]));
    const register = (at, id, past) => {
      const topic = model.topicById.get(id);
      const target = at && days.get(dayOf(at));
      if (!target || !inScope(topic)) return;
      if (past ? new Date(at) >= dateAt(0) : new Date(at) < dateAt(1)) return;
      target.set(id, { topic, subject: model.subjectById.get(topic.subject_id) });
    };
    for (const attempt of model.learning.attempts) {
      for (const id of attempt.topic_ids || []) register(attempt.submitted_at, id, true);
    }
    for (const row of model.learning.progress) register(row.next_review_at, row.topic_id, false);
    for (const row of model.learning.mistakes) {
      if (!row.status || row.status === "active") for (const id of row.topic_ids || []) register(row.next_review_at, id, false);
    }
    const rows = Array.from(days.values(), (m) => [...m.values()]);
    rows[weekday] = model.dueTopics().filter((r) => inScope(r.topic));
    if (selectedDay + weekday < 0 || selectedDay + weekday > 6) selectedDay = 0;
    const buttons = rows.map((items, i) => {
      const d = dateAt(i - weekday);
      const name = i < weekday ? "答过的知识点" : "复习知识点";
      return el("button", {
        type: "button", class: items.length ? "has-topics" : "",
        "aria-current": i === weekday ? "date" : null,
        "aria-description": fmt(d) + "，星期" + "一二三四五六日"[i] + "，" + name + " " + items.length + " 个",
        onclick: () => showDay(i)
      }, [el("small", { text: "一二三四五六日"[i] }), el("b", { text: d.getDate() })]);
    });
    function showDay(i) {
      selectedDay = i - weekday;
      buttons.forEach((b, n) => b.setAttribute("aria-pressed", String(n === i)));
      const title = !selectedDay ? "今日复习" : fmt(dateAt(selectedDay)) + (selectedDay < 0 ? "练习" : "复习");
      heading.textContent = title;
      const items = rows[i];
      if (!model.dbOk) {
        dueSlot.replaceChildren(el("p", { class: "sh-empty-line", text: "记录恢复后才能查看学习安排。" }));
      } else if (!items.length) {
        dueEmpty.querySelector("strong").textContent = selectedDay < 0 ? "这天没有答题记录" : selectedDay > 0 ? "这天暂无复习安排" : "今天没有到期任务";
        dueEmpty.querySelector("p").textContent = selectedDay < 0 ? "在课程中完成自测后，可以按日期回看。" : "完成自测后，复习内容会在这里显示。";
        dueSlot.replaceChildren(dueEmpty);
      } else {
        dueSlot.replaceChildren(el("ul", { class: "home-due__list", "aria-label": title }, items.map((row) => {
          const href = topicHref(row.topic, base);
          return el("li", {}, [el(href ? "a" : "span", { class: "home-due__item", href: href || null }, [
            el("span", { class: "home-due__title", text: row.topic.title }),
            el("span", { class: "home-due__meta", text: shortSubjectName(row.subject) }),
            icon("chevron", 16, "home-due__chev")
          ])]);
        })));
      }
    }
    week.replaceChildren(...buttons);
    showDay(selectedDay + weekday);
  }

  function paint(model) {
    const id = select.value;
    const exam = document.getElementById("exam-start");
    if (exam) {
      exam.href = "study/exam.html#/" + (id || "library");
      exam.querySelector("span").textContent = id ? "本课专项" : "互动讲义";
    }
    const focus = courses.find((node) => node.dataset.subject === id);
    reset.hidden = !focus;
    layout.hidden = !!focus;
    hot.replaceChildren(hot.firstElementChild, ...(keywords[id] || defaults).map((word) => {
      const query = new URLSearchParams({ q: word });
      if (id) query.set("subject", id);
      return el("a", { href: "search.html?" + query, text: word });
    }));
    for (const node of courses) {
      node.hidden = !!focus && node !== focus;
      const meta = node.querySelector("[data-subject-meta]");
      if (!meta) continue;
      const p = model.subjectProgress(node.dataset.subject);
      meta.replaceChildren();
      node.classList.toggle("has-progress", p.hasRecords);
      if (p.hasRecords) {
        meta.append(
          bar(p.pct, `${shortSubjectName(model.subjectById.get(node.dataset.subject))}进度`),
          el("span", { class: "sh-pct", text: `已学 ${p.done}/${p.total} · 已掌握 ${p.mastered}` })
        );
      }
    }

    const cont = model.continueItem(id);
    const slot = document.querySelector('[data-slot="continue"]');
    const resume = cont && continueLocation(cont, base);
    const action = start.querySelector(".start");
    const info = start.querySelector("p");
    action.href = resume?.href || focus?.href || "#subjects";
    action.querySelector("span").textContent = resume?.href ? "继续学习" : focus ? "开始学习" : "选择科目";
    info.classList.toggle("home-continue__text", !!resume?.href);
    if (resume?.href) {
      info.textContent = [shortSubjectName(cont.subject), cont.topic.title, resume.label].filter(Boolean).join(" · ");
      action.setAttribute("aria-label", "继续学习 " + info.textContent);
    } else {
      action.removeAttribute("aria-label");
      const visible = focus ? [focus] : courses;
      const count = visible.reduce((n, course) => n + model.topicsOfSubject(course.dataset.subject).length, 0);
      info.textContent = focus ? focus.querySelector("strong").textContent + " · " + count + " 个知识点" :
        courses.length + " 门课程，" + count + " 个知识点。今天从哪里开始？";
    }
    slot.replaceChildren(model.dbOk ? start : recovery());
    slot.setAttribute("aria-busy", "false");
    renderWeek(model);
  }

  let currentModel, modelDay, midnightTimer;
  async function refresh() {
    if (currentModel) resetLearningCache();
    currentModel = await loadModel();
    const now = new Date();
    if (modelDay !== now.toDateString()) selectedDay = 0;
    modelDay = now.toDateString();
    paint(currentModel);
    import("./system-study.js")
      .then((m) => m.enhanceHomeAndOverview({ shell, model: currentModel }))
      .catch(() => {});
    // 跨午夜需要重新计算到期任务和学习目标，后台冻结的标签页在恢复时补算。
    clearTimeout(midnightTimer);
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    midnightTimer = setTimeout(() => {
      if (!document.hidden) refresh();
    }, tomorrow - now + 100);
  }

  await refresh();
  select.addEventListener("change", () => paint(currentModel));
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && modelDay !== new Date().toDateString()) refresh();
  });
  reset.addEventListener("click", () => {
    select.value = "";
    paint(currentModel);
    courses[0].focus({ preventScroll: true });
  });
  addEventListener("pageshow", (event) => {
    const navigation = performance.getEntriesByType("navigation")[0];
    if (event.persisted || navigation?.type === "back_forward") refresh();
  });
}
