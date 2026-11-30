export function readNodes(root) {
  const groups = [...root.querySelectorAll("#ks-list [data-ks-group]")];
  const nodes = groups.flatMap((group) => [...group.querySelectorAll("a[data-topic-id][href]")].map((link) => ({
    id: link.dataset.topicId, label: link.textContent.trim(), href: link.getAttribute("href"),
    group: group.dataset.ksGroup, groupTitle: group.querySelector("h3, h2")?.textContent.trim() || group.dataset.ksGroup, link
  })));
  if (!nodes.length || new Set(nodes.map((node) => node.id)).size !== nodes.length ||
      nodes.some((node) => !node.id || !node.label || !node.group || !node.href || /^(?:[a-z][\w+.-]*:|\/)/i.test(node.href))) {
    throw new Error("Invalid knowledge-space directory");
  }
  return nodes;
}

export function filterEdges(data, nodes) {
  if (!Array.isArray(data?.edges)) throw new Error("Invalid dependencies");
  const ids = new Set(nodes.map(({ id }) => id));
  return data.edges.filter(({ prerequisiteId, topicId, strength }) => ids.has(prerequisiteId) && ids.has(topicId) &&
    (strength === "hard" || strength === "soft"));
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const overlaps = (a, b, gap = 0) => a.x < b.x + b.width + gap && a.x + a.width + gap > b.x &&
  a.y < b.y + b.height + gap && a.y + a.height + gap > b.y;

export function placeLabels(rects, viewport) {
  const { width, height } = viewport;
  const margin = 4, gap = 4;
  const placed = [];
  for (const r of [...rects].sort((a, b) => b.priority - a.priority)) {
    if (![r.x, r.y, r.width, r.height].every(Number.isFinite) || r.width <= 0 || r.height <= 0 ||
        r.width > width - 2 * margin || r.height > height - 2 * margin) continue;
    const pad = r.offset ?? 18;
    const candidates = [];
    for (const distance of [pad, pad + 14, pad + 30]) {
      candidates.push([r.x - r.width / 2, r.y + distance], [r.x - r.width / 2, r.y - distance - r.height],
        [r.x + distance, r.y - r.height / 2], [r.x - distance - r.width, r.y - r.height / 2]);
    }
    for (const [x, y] of candidates) {
      const box = { ...r, x: clamp(x, margin, width - margin - r.width), y: clamp(y, margin, height - margin - r.height) };
      if (placed.every((other) => !overlaps(box, other, gap))) { placed.push(box); break; }
    }
  }
  return placed;
}

export function spreadPoints(points, { width, height }) {
  if (!points.length) return [];
  const margin = Math.min(22, width / 8, height / 8);
  const w = Math.max(1, width - 2 * margin), h = Math.max(1, height - 2 * margin);
  const count = points.length;
  const cols = Math.max(1, Math.ceil(Math.sqrt(count * w / h)));
  const rows = Math.max(1, Math.ceil(count / cols));
  const spacing = Math.min(width <= 500 ? 46 : 64, w / cols, h / rows);
  const grid = [];
  const nx = Math.max(cols, Math.floor(w / spacing)), ny = Math.max(rows, Math.floor(h / spacing));
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    grid.push({ x: margin + (x + 0.5) * w / nx, y: margin + (y + 0.5) * h / ny });
  }
  const minDistance = Math.min(spacing, w/nx, h/ny) * .9;
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const desired = points.map((p) => ({ ...p, x: clamp(p.x, margin, width - margin), y: clamp(p.y, margin, height - margin) }));
  const result = [];
  for (const p of desired) {
    const free = (q) => result.every((other) => distance(q, other) >= minDistance);
    const nearest = free(p) ? p : grid.filter(free).sort((a, b) => distance(a, p) - distance(b, p))[0];
    if (!nearest) break;
    result.push({ ...p, x: nearest.x, y: nearest.y, minDistance });
  }
  if (result.length === count) return result;
  const unused = [...grid];
  return desired.map((p) => {
    unused.sort((a, b) => distance(a, p) - distance(b, p));
    return { ...p, ...unused.shift(), minDistance };
  });
}

function layoutNodes(nodes, aspect) {
  const groups = [...new Set(nodes.map(n => n.group))].map(id => nodes.filter(n => n.group === id));
  const shapes = groups.map((items) => {
    const cols = Math.ceil(Math.sqrt(items.length));
    return { items, cols, rows: Math.ceil(items.length / cols) };
  });
  const columns = Math.min(groups.length, Math.max(1, Math.ceil(Math.sqrt(groups.length * aspect))));
  const rows = Math.ceil(groups.length / columns);
  const dx = Math.max(...shapes.map((g) => g.cols)) * 2.6 + 1.5;
  const dy = Math.max(...shapes.map((g) => g.rows)) * 2.6 + 1.5;
  const positions = new Map();
  shapes.forEach(({ items, cols, rows: localRows }, g) => items.forEach((node, i) => {
    const row = Math.floor(i / cols), rowSize = Math.min(cols, items.length - row * cols);
    positions.set(node.id, [((g % columns) - (columns - 1) / 2) * dx + ((i % cols) - (rowSize - 1) / 2) * 2.6,
      ((rows - 1) / 2 - Math.floor(g / columns)) * dy + ((localRows - 1) / 2 - row) * 2.6,
      (i % 2 ? -0.7 : 0.7)]);
  }));
  return positions;
}

function createSpace(THREE, nodes, stage, labels, onFailure) {
  const doc = stage.ownerDocument;
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
  const resources = [], listeners = [];
  const keep = (resource) => { resources.push(resource); return resource; };
  let frame = 0, stopped = false, visible = typeof IntersectionObserver !== "function", io, resizeObserver;
  const listen = (target, type, fn, options) => {
    target.addEventListener(type, fn, options);
    listeners.push(() => target.removeEventListener(type, fn, options));
  };
  const dispose = () => {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    io?.disconnect(); resizeObserver?.disconnect();
    for (const remove of listeners) remove();
    for (const resource of resources) resource.dispose();
    renderer.dispose(); renderer.domElement.remove(); labels.replaceChildren();
  };
  try {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.domElement.setAttribute("aria-hidden", "true");
    stage.prepend(renderer.domElement);
    const scene = new THREE.Scene(), rotation = new THREE.Group();
    scene.add(rotation);
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 1000);
    const sun = new THREE.DirectionalLight(0xffffff, 2.1);
    sun.position.set(4, 7, 8);
    scene.add(new THREE.AmbientLight(0xffffff, 1.2), sun);
    const groups = [...new Set(nodes.map(n => n.group))];
    const colors = [0x2563a3,0x0d766e,0x98601c];
    const geometry = keep(new THREE.IcosahedronGeometry(1, 1));
    const materials = colors.map((color) => keep(new THREE.MeshStandardMaterial({ color, roughness: 0.48, metalness: 0.08 })));
    const meshes = nodes.map((node, index) => {
      const mesh = new THREE.Mesh(geometry, materials[groups.indexOf(node.group) % colors.length]);
      scene.add(mesh);
      const label = doc.createElement("span");
      label.className = "ks-node-label";
      label.dataset.nodeIndex = String(index);
      label.textContent = node.label;
      label.hidden = true;
      labels.append(label);
      return { node, mesh, label };
    });
    const byId = new Map(meshes.map(item => [item.node.id, item]));
    let edges = [], edgeLines = [];
    let active = meshes, selected = meshes[0], focused = null, hovered = null;
    let zoom = 1, width = 0, height = 0, drag = null;
    const projected = new THREE.Vector3(), pointer = new THREE.Vector2(), raycaster = new THREE.Raycaster();
    const refresh = () => {
      if (!stopped && visible && !frame && !doc.hidden && !stage.closest("[hidden]")) frame = requestAnimationFrame(render);
    };
    function setEdges(next) {
      edges = next;
      for (const line of edgeLines) { scene.remove(line); line.geometry.dispose(); line.material.dispose(); }
      edgeLines = edges.map((edge) => {
        const line = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: edge.strength === "soft" ? 0x8b9db1 : 0x4e6887 }));
        line.geometry.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(edge.strength === "soft" ? 48 : 6), 3));
        line.frustumCulled = false;
        scene.add(line);
        return line;
      });
      refresh();
    }
    function disposeEdges() {
      for (const line of edgeLines) { line.geometry.dispose(); line.material.dispose(); }
      edgeLines = [];
    }
    resources.push({ dispose: disposeEdges });
    function setGroup(id) {
      active = meshes.filter(item => !id || item.node.group === id);
      selected = active.includes(selected) ? selected : active[0];
      if (!active.includes(focused)) focused = null;
      hovered = null;
      for (const item of meshes) { item.mesh.visible = active.includes(item); item.label.hidden = true; }
      refresh();
    }
    function render() {
      frame = 0;
      if (stopped || !visible || doc.hidden || stage.closest("[hidden]")) return;
      const w = stage.clientWidth, h = stage.clientHeight;
      if (!w || !h) return;
      try {
        if (w !== width || h !== height) {
          width = w; height = h;
          renderer.setSize(w, h, false);
          camera.aspect = w / h; camera.updateProjectionMatrix();
        }
        const positions = layoutNodes(active.map(({ node }) => node), camera.aspect);
        const extent = Math.max(1, ...[...positions.values()].map((p) => Math.hypot(...p)));
        const tan = Math.tan(Math.PI * 42 / 360);
        const span = Math.max(...[...positions.values()].map(([x, y]) => Math.max(Math.abs(x) / camera.aspect, Math.abs(y))));
        const distance = Math.max(extent * 1.65, extent * 0.65 + 1.2 * span / tan) / zoom;
        camera.position.set(0, 0, Math.max(8, distance)); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
        rotation.updateMatrixWorld(true);
        const points = active.map((item) => {
          projected.set(...positions.get(item.node.id));
          rotation.localToWorld(projected);
          const depth = camera.position.z - projected.z;
          projected.project(camera);
          return { item, x: (projected.x + 1) * w / 2, y: (1 - projected.y) * h / 2, z: projected.z, depth };
        });
        const spread = spreadPoints(points, { width: w, height: h });
        const radius = Math.min(w <= 500 ? 10 : 15, spread[0].minDistance * 0.28);
        for (const p of spread) {
          projected.set(p.x / w * 2 - 1, 1 - p.y / h * 2, p.z).unproject(camera);
          p.item.mesh.position.copy(projected);
          const size = radius * p.depth * 2 * tan / h;
          p.item.mesh.scale.setScalar(size);
        }
        edges.forEach((edge, i) => {
          const line = edgeLines[i], a = byId.get(edge.prerequisiteId).mesh, b = byId.get(edge.topicId).mesh;
          line.visible = a.visible && b.visible;
          if (!line.visible) return;
          const buffer = line.geometry.getAttribute("position");
          const put = (i, t) => buffer.setXYZ(i, a.position.x + (b.position.x - a.position.x) * t,
            a.position.y + (b.position.y - a.position.y) * t, a.position.z + (b.position.z - a.position.z) * t);
          if (edge.strength === "soft") for (let j = 0; j < 16; j += 2) { put(j, j / 16); put(j + 1, (j + 1) / 16); }
          else { put(0, 0); put(1, 1); }
          buffer.needsUpdate = true;
        });
        renderer.render(scene, camera);
        const adjacent = new Set(edges.flatMap((edge) => edge.prerequisiteId === selected?.node.id ? [edge.topicId] :
          edge.topicId === selected?.node.id ? [edge.prerequisiteId] : []));
        const candidates = [];
        for (const item of meshes) item.label.hidden = true;
        for (const { item, x, y } of spread) {
          const priority = item === focused ? 4 : item === selected ? 3 : item === hovered ? 2 : adjacent.has(item.node.id) ? 1 : 0;
          if (!priority) continue;
          const label = item.label;
          label.style.visibility = "hidden";
          label.hidden = false;
          const rect = label.getBoundingClientRect();
          candidates.push({ item, x, y, priority, width: rect.width, height: rect.height, offset: radius + 6 });
          label.hidden = true;
        }
        for (const { item, x, y } of placeLabels(candidates, { width: labels.clientWidth, height: labels.clientHeight })) {
          item.label.style.left = `${x}px`; item.label.style.top = `${y}px`;
          item.label.style.visibility = "visible"; item.label.hidden = false;
        }
      } catch { dispose(); onFailure(); }
    }
    function hit(event) {
      const label = event.target.closest("[data-node-index]");
      if (label) return meshes[Number(label.dataset.nodeIndex)];
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
      raycaster.setFromCamera(pointer, camera);
      const object = raycaster.intersectObjects(active.map(item => item.mesh), false)[0]?.object;
      return active.find(item => item.mesh === object) || null;
    }
    const turn = (dx, dy) => {
      rotation.rotation.y += dx;
      rotation.rotation.x = clamp(rotation.rotation.x + dy, -1.4, 1.4);
      hovered = null; refresh();
    };
    const scale = (factor) => { zoom = clamp(zoom * factor, 0.7, 1.4); refresh(); };
    listen(stage, "pointerdown", (event) => {
      if (drag || event.button !== 0 || !event.isPrimary) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false, hit: hit(event) };
      stage.setPointerCapture(event.pointerId);
    });
    listen(stage, "pointermove", (event) => {
      if (!drag) {
        const next = hit(event);
        if (next !== hovered) { hovered = next; refresh(); }
        return;
      }
      if (drag.id !== event.pointerId) return;
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 5) return;
      drag.moved = true; drag.x = event.clientX; drag.y = event.clientY;
      turn(dx * 0.008, dy * 0.008);
    });
    listen(stage, "pointerleave", () => { hovered = null; refresh(); });
    listen(stage, "pointerup", (event) => {
      if (drag?.id !== event.pointerId) return;
      const saved = drag; drag = null;
      if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
      if (!saved.moved && saved.hit) saved.hit.node.link.click();
    });
    const cancelDrag = (event) => { if (drag?.id === event.pointerId) drag = null; };
    listen(stage, "pointercancel", cancelDrag); listen(stage, "lostpointercapture", cancelDrag);
    listen(stage, "wheel", (event) => { event.preventDefault(); scale(Math.exp(-clamp(event.deltaY, -100, 100) * 0.002)); }, { passive: false });
    if (typeof IntersectionObserver === "function") {
      io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (!visible && frame) { cancelAnimationFrame(frame); frame = 0; }
        if (visible) refresh();
      });
      io.observe(stage);
    }
    if (typeof ResizeObserver === "function") { resizeObserver = new ResizeObserver(refresh); resizeObserver.observe(stage); }
    listen(window, "resize", refresh); listen(doc, "visibilitychange", refresh);
    listen(renderer.domElement, "webglcontextlost", (event) => { event.preventDefault(); dispose(); onFailure(); });
    return { refresh, dispose, setEdges, setGroup,
      focus(id) { focused = byId.get(id) || null; if (focused && active.includes(focused)) selected = focused; refresh(); },
      action(name) {
        if (name === "left") turn(-0.25, 0);
        if (name === "right") turn(0.25, 0);
        if (name === "in") scale(1.15);
        if (name === "out") scale(1 / 1.15);
        if (name === "reset") { rotation.rotation.set(0, 0, 0); zoom = 1; refresh(); }
      }
    };
  } catch (error) { dispose(); throw error; }
}

export function mountKnowledgeSpace(root, loadThree = () => import("../vendor/three.min.js"), loadDeps = (url) => fetch(url)) {
  const doc = root.ownerDocument;
  const get = (id) => root.querySelector(`#${id}`);
  const controls = get("ks-controls"), view = get("ks-view"), stage = get("ks-stage"), labels = get("ks-labels");
  const show3D = get("ks-show-3d"), showList = get("ks-show-list"), status = get("ks-status");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)"), narrow = window.matchMedia("(max-width: 760px)");
  let space = null, token = 0, unavailable = false, nodes, edges = [], depState = "idle";
  let group = "", selector;
  const message = () => { status.textContent = "3D 模式：可通过下方列表进入讲义。" +
    (depState === "failed" ? " 先修关系未加载。" : depState === "loading" ? " 正在加载先修关系。" : ""); };
  const list = (text = "列表模式：可直接进入下方考点。") => {
    ++token;
    if (view.contains(doc.activeElement)) showList.focus();
    view.hidden = true;
    show3D.setAttribute("aria-pressed", "false"); showList.setAttribute("aria-pressed", "true");
    show3D.disabled = unavailable || reduced.matches;
    status.textContent = text;
  };
  const fallback = () => {
    unavailable = true; space?.dispose(); space = null;
    list("3D 不可用，已切换为列表。仍可进入讲义或 2D 导图。");
  };
  try { nodes = readNodes(root); } catch { fallback(); return; }
  async function dependencies() {
    if (depState !== "idle") return;
    depState = "loading";
    try {
      const path = root.dataset.deps;
      if (!path || /^(?:[a-z][\w+.-]*:|\/)/i.test(path)) throw new Error("Invalid dependency path");
      const response = await loadDeps(new URL(path, doc.baseURI));
      if (!response.ok) throw new Error("Dependencies unavailable");
      edges = filterEdges(await response.json(), nodes); depState = "ready";
    } catch { depState = "failed"; edges = []; }
    try { space?.setEdges(edges); } catch { fallback(); }
    if (!view.hidden) message();
  }
  const open = async () => {
    if (reduced.matches || unavailable) return;
    const current = ++token;
    status.textContent = "正在加载 3D，考点列表仍可使用。"; show3D.disabled = true;
    void dependencies();
    try {
      if (!space) {
        const THREE = await loadThree();
        if (current !== token || reduced.matches) return;
        space = createSpace(THREE, nodes, stage, labels, fallback);
        space.setEdges(edges); space.setGroup(group);
      }
      if (current !== token) return;
      view.hidden = false;
      show3D.setAttribute("aria-pressed", "true"); showList.setAttribute("aria-pressed", "false");
      message(); space.refresh();
    } catch { if (current === token) fallback(); }
    finally { if (current === token) show3D.disabled = unavailable || reduced.matches; }
  };
  const groupOptions = new Map(nodes.map((node) => [node.group, node.groupTitle]));
  const chapterDefault = root.dataset.ksDefaultGroup === "first";
  if (chapterDefault) group = nodes[0].group;
  if (groupOptions.size > 1) {
    const label = doc.createElement("label"); label.textContent = "3D 分组：";
    selector = doc.createElement("select");
    for (const [value, text] of [["", chapterDefault ? "全科" : "全部"], ...groupOptions]) {
      const option = doc.createElement("option"); option.value = value; option.textContent = text; selector.append(option);
    }
    selector.value = group;
    label.append(selector); get("ks-view-controls").append(label);
    selector.addEventListener("change", () => { group = selector.value; space?.setGroup(group); });
  }
  nodes.forEach((node, index) => {
    node.link.addEventListener("focus", () => {
      if (group && group !== node.group) { group = node.group; if (selector) selector.value = group; space?.setGroup(group); }
      space?.focus(node.id);
    });
    node.link.addEventListener("blur", () => space?.focus(null));
    node.link.addEventListener("keydown", (event) => {
      const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key];
      if (!step || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault(); nodes[(index + step + nodes.length) % nodes.length].link.focus();
    });
  });
  controls.hidden = false;
  show3D.addEventListener("click", open); showList.addEventListener("click", () => list());
  get("ks-view-controls").addEventListener("click", (event) => {
    const button = event.target.closest("[data-view-action]"); if (button) space?.action(button.dataset.viewAction);
  });
  const respectMotion = () => {
    if (reduced.matches) { space?.dispose(); space = null; list("已尊重减少动态效果设置，使用列表模式。"); }
    else list();
  };
  if (reduced.addEventListener) reduced.addEventListener("change", respectMotion);
  else reduced.addListener(respectMotion);
  if (reduced.matches) respectMotion();
  else if (narrow.matches) list();
  else void open();
}

if (typeof document !== "undefined") for (const root of document.querySelectorAll("[data-ks-root]")) mountKnowledgeSpace(root);
