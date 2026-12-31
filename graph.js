// Map and step views share the same reference labels and score descriptions.
const KINDS = {
  entry: ['Starting point', 'book'],
  exam: ['Entrance exam', 'exam'],
  college: ['Institution', 'college'],
  milestone: ['Milestone', 'cap'],
  branch: ['Further studies', 'compass'],
  outcome: ['Career', 'case'],
};
function diffLabel(v) {
  return v === 0
    ? 'Unrated'
    : ['Easy', 'Moderate', 'Hard', 'Very hard', 'Extreme'][Math.max(0, Math.ceil(v / 2) - 1)];
}
function secLabel(v) {
  return ['Risky', 'Low', 'Moderate', 'Good', 'Excellent'][Math.max(0, Math.ceil(v / 2) - 1)];
}

function rail(a, b) {
  const dy = b.y - a.y,
    dir = Math.sign(dy);
  if (!dy) return `L${b.x} ${b.y}`;
  const bend = (a.x + b.x) / 2,
    r = Math.min(28, Math.abs(dy) / 2, (b.x - a.x) / 4);
  return `H${bend - r} Q${bend} ${a.y} ${bend} ${a.y + dir * r} V${b.y - dir * r} Q${bend} ${b.y} ${bend + r} ${b.y} H${b.x}`;
}

function createMap(container, scope, showDetails, initialNode) {
  const listeners = new AbortController();
  const watch = (el, type, fn, opts = {}) =>
    el.addEventListener(type, fn, { ...opts, signal: listeners.signal });
  const tooltip = document.getElementById('node-tooltip');
  const plane = document.createElement('div');
  plane.className = 'plane';
  container.replaceChildren(plane);
  const model = new Map(scope.nodes.map((n) => [n.id, n]));
  const parents = neighbours(scope.edges, true);
  const stops = new Map(),
    paths = [];
  const pointers = new Map();
  let scale = 1,
    x = 0,
    y = 0,
    baseScale = 1,
    layout,
    hovered,
    timer,
    gesture,
    moved = false,
    swallow = false;
  const pct = document.getElementById('zoom-level');
  const size = () => ({ w: container.clientWidth, h: container.clientHeight });
  const clamp = (v, l, u) => Math.max(l, Math.min(u, v));

  function transform() {
    const { w, h } = size();
    x = clamp(x, Math.min(w / 2 - layout.width * scale, 0), w / 2);
    y = clamp(y, Math.min(h / 2 - layout.height * scale, 0), h / 2);
    plane.style.transform = `translate(${x}px,${y}px) scale(${scale})`;
    pct.textContent = Math.round(scale * 100) + '%';
  }
  function center(fit) {
    const { w, h } = size();
    scale = fit ? baseScale : 1;
    x = (w - layout.width * scale) / 2;
    y = (h - layout.height * scale) / 2;
    if (!fit) {
      x = Math.min(0, x);
      y = Math.min(0, y);
    }
    transform();
  }
  function focusNode(id, force = false) {
    const { w, h } = size(),
      pt = layout.points.get(id);
    if (!pt) return;
    const px = pt.x * scale + x,
      py = pt.y * scale + y;
    const room = layout.vertical ? (pt.labelWidth / 2) * scale : 80 * scale;
    if (
      force ||
      px < room ||
      px > w - room ||
      py < 30 ||
      py > h - (layout.vertical ? 60 : 95) ||
      scale < 0.75
    ) {
      scale = Math.max(0.94, scale);
      x = w / 2 - pt.x * scale;
      y = h / 2 - pt.y * scale - 15;
      transform();
    }
  }
  function highlight(id) {
    if (id === hovered) return;
    hovered = id;
    const trail = id ? reachable([id], parents) : null;
    for (const [key, b] of stops) {
      b.classList.toggle('dimmed', !!trail && !trail.has(key));
      b.classList.toggle('traced', !!trail && trail.has(key));
    }
    for (const { from, to, g } of paths) {
      const active = trail && trail.has(from) && trail.has(to);
      g.classList.toggle('dimmed', !!trail && !active);
      g.classList.toggle('traced', !!active);
    }
  }
  function clear() {
    clearTimeout(timer);
    tooltip.hidden = true;
    highlight(null);
  }
  function tip(n, button) {
    if (pointers.size || !matchMedia('(hover: hover)').matches || window.innerWidth < 780) return;
    const d = n.details;
    tooltip.innerHTML = `<strong>${esc(n.label)}</strong>
      <div>Difficulty <b>${esc(diffLabel(n.difficulty))} · ${n.difficulty}/10</b></div>
      <div>Career security <b>${esc(secLabel(n.security))} · ${n.security}/10</b></div>
      ${d.avgSalary ? `<p>${esc(d.avgSalary)}</p>` : ''}
      ${d.duration ? `<p>${esc(d.duration)}</p>` : ''}
      ${d.requirements.length ? `<p>${esc(d.requirements.join(' · '))}</p>` : ''}
      <small>Select for details and sources</small>`;
    tooltip.hidden = false;
    const r = button.getBoundingClientRect(),
      w = tooltip.offsetWidth,
      h = tooltip.offsetHeight;
    tooltip.style.left = clamp(r.left + r.width / 2 - w / 2, 12, innerWidth - w - 12) + 'px';
    tooltip.style.top =
      (r.top > h + 16 ? r.top - h - 10 : Math.min(r.bottom + 10, innerHeight - h - 10)) + 'px';
  }

  // Labels are real buttons, independent of the SVG, for Tab, Enter and touch.
  const ink = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  ink.classList.add('rails');
  ink.setAttribute('aria-hidden', 'true');
  plane.append(ink);
  for (const n of scope.nodes) {
    const b = document.createElement('button');
    b.className = 'node-group ' + n.type;
    b.dataset.id = n.id;
    b.setAttribute('aria-label', n.label + ' · ' + KINDS[n.type][0]);
    b.innerHTML = `<span class="station">${icon(KINDS[n.type][1])}</span><span class="stop-label">${esc(n.label)}</span>`;
    watch(b, 'click', () => {
      if (!swallow) {
        clear();
        showDetails(n.id, b);
      }
    });
    watch(b, 'pointerenter', (e) => {
      if (e.pointerType !== 'mouse' || pointers.size) return;
      highlight(n.id);
      timer = setTimeout(() => tip(n, b), 360);
    });
    watch(b, 'pointerleave', clear);
    watch(b, 'focus', () => {
      if (b.matches(':focus-visible')) {
        focusNode(n.id);
        highlight(n.id);
      }
    });
    watch(b, 'blur', clear);
    stops.set(n.id, b);
    plane.append(b);
  }
  const legend = document.getElementById('graph-legend');
  const present = new Set(scope.nodes.map((n) => n.type));
  legend.innerHTML = Object.entries(KINDS)
    .filter(([t]) => present.has(t))
    .map(([type, [label, glyph]]) => `<span class="${type}">${icon(glyph)}${label}</span>`)
    .join('');

  function draw() {
    const box = size();
    if (!box.w || !box.h) return;
    clear();
    layout = computeLayout(scope, box);
    const { width, height, points, segments, vertical } = layout;
    plane.classList.toggle('vertical', !!vertical);
    container.setAttribute(
      'aria-label',
      'Route map. Arrow keys pan, plus or minus zooms, Tab visits stops.'
    );
    ink.setAttribute('width', width);
    ink.setAttribute('height', height);
    plane.style.width = width + 'px';
    plane.style.height = height + 'px';
    paths.length = 0;
    ink.innerHTML = segments
      .map((e) => {
        const line = e.path.map((id) => {
            const p = points.get(id);
            return vertical ? { x: p.y, y: p.x } : p;
          }),
          start = line[0],
          end = line.at(-1);
        const shape =
          `M${start.x} ${start.y}` +
          line
            .slice(1)
            .map((pt, i) => rail(line[i], pt))
            .join(' ');
        const label =
          !vertical && parents.get(e.to).length === 1 && e.label && e.label.length < 20
            ? `<g transform="translate(${end.x - 77} ${end.y - 19})"><text text-anchor="middle">${esc(e.label)}</text></g>`
            : '';
        // Stagger the highlight from earlier stops towards the selected stop.
        const delay = Math.round((start.x / (vertical ? height : width)) * 360);
        return `<g class="track ${model.get(e.to).type}" transform="${vertical ? 'matrix(0 1 1 0 0 0)' : ''}"><path d="${shape}"/>
      <path class="pulse" style="--travel-delay:${delay}ms" pathLength="1" d="${shape}"/>
      <path class="rail-arrow" d="M${end.x - 42} ${end.y - 4}l5 4-5 4"/>${label}</g>`;
      })
      .join('');
    segments.forEach((s, i) => paths.push({ ...s, g: ink.children[i] }));
    for (const [id, b] of stops) {
      const p = points.get(id);
      b.style.width = vertical ? p.labelWidth + 'px' : '';
      b.style.left = p.x + 'px';
      b.style.top = p.y + 'px';
    }
    baseScale = Math.min(1, box.w / width, box.h / height);
    // Preserve reading size unless the visitor explicitly asks to fit everything.
    scale = Math.max(0.9, baseScale);
    x = (box.w - width * scale) / 2;
    y = (box.h - height * scale) / 2;
    if (scale > baseScale) {
      x = Math.max(0, x);
      const start = points.get(scope.nodes[0].id);
      if (width * scale > box.w) x = clamp(box.w * 0.45 - start.x * scale, box.w - width * scale, 0);
      if (height * scale > box.h) y = clamp(box.h * 0.4 - start.y * scale, box.h - height * scale, 0);
    }
    transform();
    if (initialNode && model.has(initialNode)) focusNode(initialNode);
  }
  function zoom(factor, px = size().w / 2, py = size().h / 2) {
    clear();
    const previous = scale;
    scale = clamp(scale * factor, Math.min(0.2, baseScale), 2.75);
    x = px - ((px - x) * scale) / previous;
    y = py - ((py - y) * scale) / previous;
    transform();
  }
  watch(document.getElementById('zoom-in'), 'click', () => zoom(1.24));
  watch(document.getElementById('zoom-out'), 'click', () => zoom(1 / 1.24));
  watch(document.getElementById('zoom-reset'), 'click', () => center(true));
  watch(pct, 'click', () => center(false));
  watch(container, 'keydown', (e) => {
    const vectors = { ArrowLeft: [65, 0], ArrowRight: [-65, 0], ArrowDown: [0, -65], ArrowUp: [0, 65] };
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    switch (e.key) {
      case '+':
      case '=':
        zoom(1.24);
        break;
      case '-':
        zoom(1 / 1.24);
        break;
      case '0':
        center(true);
        break;
      default:
        if (!Object.hasOwn(vectors, e.key)) return;
        x += vectors[e.key][0];
        y += vectors[e.key][1];
        transform();
    }
    e.preventDefault();
  });
  watch(
    container,
    'wheel',
    (e) => {
      if (e.deltaY === 0) return;
      e.preventDefault();
      const r = container.getBoundingClientRect();
      zoom(Math.exp(-clamp(e.deltaY, -120, 120) * 0.002), e.clientX - r.left, e.clientY - r.top);
    },
    { passive: false }
  );
  function metrics() {
    const [p, q = p] = Array.from(pointers.values());
    return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, d: Math.hypot(p.x - q.x, p.y - q.y) };
  }
  watch(container, 'pointerdown', (e) => {
    if (e.button !== 0) return;
    clear();
    if (!pointers.size) {
      moved = false;
      swallow = false;
    }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    e.target.setPointerCapture(e.pointerId);
    gesture = metrics();
  });
  watch(container, 'pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const now = metrics(),
      dx = now.x - gesture.x,
      dy = now.y - gesture.y;
    if (!moved && pointers.size === 1 && Math.hypot(dx, dy) < 5) return;
    moved = true;
    swallow = true;
    container.classList.add('panning');
    if (gesture.d > 1 && now.d > 1) {
      const rect = container.getBoundingClientRect();
      zoom(now.d / gesture.d, gesture.x - rect.left, gesture.y - rect.top);
    }
    x += dx;
    y += dy;
    gesture = now;
    transform();
  });
  function release(e) {
    if (!pointers.delete(e.pointerId)) return;
    if (pointers.size) {
      gesture = metrics();
      return;
    }
    container.classList.remove('panning');
    setTimeout(() => (swallow = false), 0);
  }
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) watch(container, ev, release);
  watch(window, 'scroll', clear, { passive: true });
  draw();
  const observer = new ResizeObserver(draw);
  observer.observe(container);
  return {
    locate(id) {
      const el = stops.get(id);
      if (el) {
        focusNode(id);
        return el;
      }
    },
    destroy() {
      clear();
      listeners.abort();
      observer.disconnect();
      container.replaceChildren();
    },
  };
}
