import { TOPIC_KIT_BY_ID } from "./topic-kit-data.js";

const SITE_ROOT = new URL("../../../", import.meta.url);
// 仅高数第一章内部的 14 条边，来自 data/dependencies.json。
export const CH1_EDGES = Object.freeze([
  ["math.domain", "math.function_properties", "hard"],
  ["math.function_properties", "math.sequence_limit", "soft"],
  ["math.sequence_limit", "math.function_limit", "soft"],
  ["math.function_limit", "math.infinitesimal", "hard"],
  ["math.infinitesimal", "math.equivalent", "hard"],
  ["math.important_limits", "math.equivalent", "soft"],
  ["math.function_limit", "math.important_limits", "hard"],
  ["math.infinitesimal", "math.asymptote", "hard"],
  ["math.function_limit", "math.continuity", "hard"],
  ["math.equivalent", "math.continuity", "soft"],
  ["math.important_limits", "math.continuity", "soft"],
  ["math.infinitesimal", "math.discontinuity", "soft"],
  ["math.continuity", "math.discontinuity", "hard"],
  ["math.continuity", "math.continuous_properties", "hard"],
]);

// HTML 目录是原 h2 标题的唯一运行时来源，同时也是无脚本的真实导航。
export function selectCh1Nodes(doc) {
  const links = [...doc.querySelectorAll("#ks-list a[href]")];
  const entries = Object.entries(TOPIC_KIT_BY_ID)
    .filter(([, kit]) => kit.batch === "D1" && kit.pageKey === "gs1" && kit.subjectId === "math")
    .sort(([, a], [, b]) => Number(a.anchor.slice(6)) - Number(b.anchor.slice(6)));
  if (entries.length !== 11 || links.length !== entries.length) throw new Error("Invalid D1 directory");
  return entries.map(([id, kit], index) => {
    const link = links[index];
    const href = new URL(kit.lectureHref, SITE_ROOT);
    if (link.getAttribute("href") !== kit.lectureHref.replace(/^gs\//, "")) throw new Error("Invalid D1 link");
    return { id, href: href.href, label: link.textContent.trim(), section: link.closest("[data-section]").dataset.section };
  });
}

function createSpace(THREE, nodes, stage, labels, onFailure) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
  const disposables = [];
  const keep = (resource) => { disposables.push(resource); return resource; };
  let frame = 0;
  let stopped = false;
  let visible = typeof IntersectionObserver !== "function";
  let io, resizeObserver;
  const listeners = [];
  const listen = (target, type, fn, options) => {
    target.addEventListener(type, fn, options);
    listeners.push(() => target.removeEventListener(type, fn, options));
  };
  const dispose = () => {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    io?.disconnect();
    resizeObserver?.disconnect();
    for (const remove of listeners) remove();
    for (const item of disposables) item.dispose();
    renderer.dispose();
    renderer.domElement.remove();
    labels.replaceChildren();
  };
  try {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.domElement.setAttribute("aria-hidden", "true");
    stage.prepend(renderer.domElement);
    const scene = new THREE.Scene();
    const group = new THREE.Group();
    scene.add(group);
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    const ambient = new THREE.AmbientLight(0xffffff, 1.2);
    const sun = new THREE.DirectionalLight(0xffffff, 2.1);
    sun.position.set(4, 7, 8);
    scene.add(ambient, sun);

    const sections = [...new Set(nodes.map((node) => node.section))];
    const colors = [0x2563a3, 0x0d766e, 0x98601c];
    const geometry = keep(new THREE.IcosahedronGeometry(0.29, 1));
    const materials = colors.map((color) => keep(new THREE.MeshStandardMaterial({ color, roughness: 0.48, metalness: 0.08 })));
    const meshes = [];
    const meshById = new Map();
    for (const node of nodes) {
      const column = sections.indexOf(node.section);
      const siblings = nodes.filter((item) => item.section === node.section);
      const index = siblings.indexOf(node);
      const mesh = new THREE.Mesh(geometry, materials[column]);
      const interval = siblings.length > 3 ? 1.48 : 2.3;
      mesh.position.set((column - 1) * 4.65, ((siblings.length - 1) / 2 - index) * interval, (index % 2 ? -0.65 : 0.65));
      group.add(mesh);
      const label = document.createElement("span");
      label.className = "ks-node-label";
      label.dataset.nodeIndex = String(meshes.length);
      label.textContent = node.label;
      labels.append(label);
      const item = { node, mesh, label };
      meshes.push(item);
      meshById.set(node.id, mesh);
    }

    // 仅绘制已登记的 14 条边；soft 使用短线段，不额外建立关系。
    for (const [from, to, strength] of CH1_EDGES) {
      const a = meshById.get(from).position;
      const b = meshById.get(to).position;
      const vertices = [];
      const add = (t) => vertices.push(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t);
      if (strength === "soft") {
        for (let i = 0; i < 16; i += 2) { add(i / 16); add((i + 1) / 16); }
      } else { add(0); add(1); }
      const lineGeometry = keep(new THREE.BufferGeometry());
      lineGeometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
      const material = keep(new THREE.LineBasicMaterial({ color: strength === "soft" ? 0x8b9db1 : 0x4e6887 }));
      group.add(new THREE.LineSegments(lineGeometry, material));
    }

    const projected = new THREE.Vector3();
    let zoom = 1;
    let width = 0, height = 0;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const render = () => {
      frame = 0;
      if (stopped || !visible || stage.closest("[hidden]") || document.hidden) return;
      const w = stage.clientWidth, h = stage.clientHeight;
      if (!w || !h) return;
      try {
        if (w !== width || h !== height) {
          width = w; height = h;
          renderer.setSize(width, height, false);
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
        }
        const distance = Math.max(14.5, 7.1 / (Math.tan(Math.PI * 42 / 360) * camera.aspect));
        camera.position.set(0, 0, distance / zoom);
        camera.lookAt(0, 0, 0);
        renderer.render(scene, camera);
        for (const { mesh, label } of meshes) {
          mesh.getWorldPosition(projected).project(camera);
          const onScreen = Math.abs(projected.x) < 0.98 && Math.abs(projected.y) < 0.94 && Math.abs(projected.z) <= 1;
          label.hidden = !onScreen;
          label.style.left = `${(projected.x + 1) * 50}%`;
          label.style.top = `${(1 - projected.y) * 50 + 2.3}%`;
          label.style.zIndex = String(Math.round((1 - projected.z) * 10000));
        }
      } catch { dispose(); onFailure(); }
    };
    // 按需绘制：不自转、没有持续 RAF，离开视口/隐藏时不绘制。
    const refresh = () => {
      if (!stopped && visible && !frame && !document.hidden && !stage.closest("[hidden]")) frame = requestAnimationFrame(render);
    };
    if (typeof IntersectionObserver === "function") {
      io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (!visible && frame) { cancelAnimationFrame(frame); frame = 0; }
        if (visible) refresh();
      });
      io.observe(stage);
    }
    if (typeof ResizeObserver === "function") {
      resizeObserver = new ResizeObserver(refresh);
      resizeObserver.observe(stage);
    }
    listen(window, "resize", refresh);
    listen(document, "visibilitychange", refresh);
    listen(renderer.domElement, "webglcontextlost", (event) => { event.preventDefault(); dispose(); onFailure(); });
    const turn = (dx, dy) => {
      group.rotation.y += dx;
      group.rotation.x = Math.max(-1.2, Math.min(1.2, group.rotation.x + dy));
      refresh();
    };
    const scale = (factor) => { zoom = Math.min(1.8, Math.max(0.65, zoom * factor)); refresh(); };
    let drag = null;
    listen(stage, "pointerdown", (event) => {
      if (drag || event.button !== 0 || !event.isPrimary) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false, label: event.target.closest("[data-node-index]") };
      stage.setPointerCapture(event.pointerId);
    });
    listen(stage, "pointermove", (event) => {
      if (drag?.id !== event.pointerId) return;
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 5) return;
      drag.moved = true; drag.x = event.clientX; drag.y = event.clientY;
      turn(dx * 0.008, dy * 0.008);
    });
    listen(stage, "pointerup", (event) => {
      if (drag?.id !== event.pointerId) return;
      const { moved, label } = drag;
      drag = null;
      if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
      if (moved || !width || !height) return;
      let hit = label && meshes[Number(label.dataset.nodeIndex)];
      if (!hit) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
        raycaster.setFromCamera(pointer, camera);
        const object = raycaster.intersectObjects(meshes.map((item) => item.mesh), false)[0]?.object;
        hit = meshes.find((item) => item.mesh === object);
      }
      if (hit) window.location.assign(hit.node.href);
    });
    const cancelDrag = (event) => { if (drag?.id === event.pointerId) drag = null; };
    listen(stage, "pointercancel", cancelDrag);
    listen(stage, "lostpointercapture", cancelDrag);
    listen(stage, "wheel", (event) => { event.preventDefault(); scale(Math.exp(-Math.max(-100, Math.min(100, event.deltaY)) * 0.002)); }, { passive: false });
    return {
      refresh, dispose,
      action(name) {
        if (name === "left") turn(-0.25, 0);
        if (name === "right") turn(0.25, 0);
        if (name === "in") scale(1.15);
        if (name === "out") scale(1 / 1.15);
        if (name === "reset") { group.rotation.set(0, 0, 0); zoom = 1; refresh(); }
      }
    };
  } catch (error) { dispose(); throw error; }
}

export function mountKnowledgeSpace(doc = document, loadThree = () => import("../vendor/three.min.js")) {
  const controls = doc.getElementById("ks-controls");
  if (!controls) return;
  const view = doc.getElementById("ks-view");
  const stage = doc.getElementById("ks-stage");
  const labels = doc.getElementById("ks-labels");
  const show3D = doc.getElementById("ks-show-3d");
  const showList = doc.getElementById("ks-show-list");
  const status = doc.getElementById("ks-status");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const narrow = window.matchMedia("(max-width: 760px)");
  let space = null, token = 0, unavailable = false;
  let nodes;
  const list = (message = "列表模式：可直接进入下方 11 个考点。") => {
    ++token;
    if (view.contains(doc.activeElement)) showList.focus();
    view.hidden = true;
    show3D.setAttribute("aria-pressed", "false");
    showList.setAttribute("aria-pressed", "true");
    show3D.disabled = unavailable || reduced.matches;
    status.textContent = message;
  };
  const fallback = () => {
    unavailable = true;
    space?.dispose(); space = null;
    list("3D 不可用，已切换为列表。仍可进入讲义或 2D 科目总图。");
  };
  try { nodes = selectCh1Nodes(doc); } catch { fallback(); return; }
  const open = async () => {
    if (reduced.matches || unavailable) return;
    const current = ++token;
    status.textContent = "正在加载 3D，考点列表仍可使用。";
    show3D.disabled = true;
    try {
      if (!space) {
        const THREE = await loadThree();
        if (current !== token || reduced.matches) return;
        space = createSpace(THREE, nodes, stage, labels, fallback);
      }
      if (current !== token) return;
      view.hidden = false;
      show3D.setAttribute("aria-pressed", "true");
      showList.setAttribute("aria-pressed", "false");
      status.textContent = "3D 模式：也可通过下方列表进入讲义。";
      space.refresh();
    } catch { if (current === token) fallback(); }
    finally { if (current === token) show3D.disabled = unavailable || reduced.matches; }
  };
  controls.hidden = false;
  show3D.addEventListener("click", open);
  showList.addEventListener("click", () => list());
  doc.getElementById("ks-view-controls").addEventListener("click", (event) => {
    const button = event.target.closest("[data-view-action]");
    if (button) space?.action(button.dataset.viewAction);
  });
  const respectMotion = () => {
    if (reduced.matches) { space?.dispose(); space = null; list("已尊重减少动态效果设置，使用列表模式。"); }
    else { list(); }
  };
  if (reduced.addEventListener) reduced.addEventListener("change", respectMotion);
  else reduced.addListener(respectMotion);
  if (reduced.matches) respectMotion();
  else if (narrow.matches) list();
  else void open();
}

if (typeof document !== "undefined") mountKnowledgeSpace();
