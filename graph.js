// Graph renderer — builds an SVG flowchart from exam data

let currentTransform = { x: 0, y: 0, scale: 1 };
let isDragging = false;
let startDragPos = { x: 0, y: 0 };
let currentParentMap = {};

function setupZoomPan(svg, zoomGroup, initX = 0, initY = 0, initScale = 1) {
  currentTransform = { x: initX, y: initY, scale: initScale };
  
  function updateTransform(animate = false) {
    if (animate) zoomGroup.style.transition = "transform 0.4s cubic-bezier(0.4, 0, 0.2, 1)";
    else zoomGroup.style.transition = "none";
    zoomGroup.setAttribute("transform", `translate(${currentTransform.x}, ${currentTransform.y}) scale(${currentTransform.scale})`);
  }
  updateTransform();

  const zoomInBtn = document.getElementById("zoom-in");
  const zoomOutBtn = document.getElementById("zoom-out");
  const zoomResetBtn = document.getElementById("zoom-reset");

  function zoomToCenter(newScale) {
    const rect = svg.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    currentTransform.x = cx - (cx - currentTransform.x) * (newScale / currentTransform.scale);
    currentTransform.y = cy - (cy - currentTransform.y) * (newScale / currentTransform.scale);
    currentTransform.scale = newScale;
    updateTransform(true);
    setTimeout(() => zoomGroup.style.transition = "none", 400);
  }

  if (zoomInBtn) {
    const btn = zoomInBtn.cloneNode(true);
    zoomInBtn.parentNode.replaceChild(btn, zoomInBtn);
    btn.addEventListener("click", () => zoomToCenter(Math.min(currentTransform.scale * 1.3, 3)));
  }
  if (zoomOutBtn) {
    const btn = zoomOutBtn.cloneNode(true);
    zoomOutBtn.parentNode.replaceChild(btn, zoomOutBtn);
    btn.addEventListener("click", () => zoomToCenter(Math.max(currentTransform.scale / 1.3, 0.2)));
  }
  if (zoomResetBtn) {
    const btn = zoomResetBtn.cloneNode(true);
    zoomResetBtn.parentNode.replaceChild(btn, zoomResetBtn);
    btn.addEventListener("click", () => {
      currentTransform = { x: initX, y: initY, scale: initScale };
      updateTransform(true);
      setTimeout(() => zoomGroup.style.transition = "none", 400);
    });
  }

  svg.addEventListener("mousedown", (e) => {
    isDragging = true;
    startDragPos = { x: e.clientX - currentTransform.x, y: e.clientY - currentTransform.y };
    svg.style.cursor = "grabbing";
  });

  let rAF_pending = false;

  window.addEventListener("mousemove", (e) => {
    if (!isDragging) return;
    if (!rAF_pending) {
      rAF_pending = true;
      requestAnimationFrame(() => {
        currentTransform.x = e.clientX - startDragPos.x;
        currentTransform.y = e.clientY - startDragPos.y;
        updateTransform();
        rAF_pending = false;
      });
    }
  });

  const endDrag = () => {
    isDragging = false;
    svg.style.cursor = "grab";
  };
  window.addEventListener("mouseup", endDrag);
  svg.addEventListener("mouseleave", endDrag);
  svg.style.cursor = "grab";

  let wheel_rAF_pending = false;
  svg.addEventListener("wheel", (e) => {
    e.preventDefault();
    if (!wheel_rAF_pending) {
      wheel_rAF_pending = true;
      requestAnimationFrame(() => {
        const scaleAmount = -e.deltaY * 0.001;
        const newScale = Math.min(Math.max(currentTransform.scale * (1 + scaleAmount), 0.2), 3);
        const rect = svg.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        currentTransform.x = mouseX - (mouseX - currentTransform.x) * (newScale / currentTransform.scale);
        currentTransform.y = mouseY - (mouseY - currentTransform.y) * (newScale / currentTransform.scale);
        currentTransform.scale = newScale;
        updateTransform();
        wheel_rAF_pending = false;
      });
    }
  }, { passive: false });
}

window.focusNode = function(nodeId) {
  const nodeEl = document.querySelector(`.node-group[data-id="${nodeId}"]`);
  const svg = document.querySelector("svg");
  const zoomGroup = document.getElementById("zoom-group");
  if (!nodeEl || !svg || !zoomGroup) return;

  const svgRect = svg.getBoundingClientRect();
  const svgCx = svgRect.width / 2;
  const svgCy = svgRect.height / 2;

  const rectEl = nodeEl.querySelector("rect");
  if (!rectEl) return;
  const nx = parseFloat(rectEl.getAttribute("x")) + parseFloat(rectEl.getAttribute("width")) / 2;
  const ny = parseFloat(rectEl.getAttribute("y")) + parseFloat(rectEl.getAttribute("height")) / 2;

  currentTransform.scale = 1.2;
  currentTransform.x = svgCx - nx * currentTransform.scale;
  currentTransform.y = svgCy - ny * currentTransform.scale;

  zoomGroup.style.transition = "transform 0.5s cubic-bezier(0.25, 1, 0.5, 1)";
  zoomGroup.setAttribute("transform", `translate(${currentTransform.x}, ${currentTransform.y}) scale(${currentTransform.scale})`);
  setTimeout(() => zoomGroup.style.transition = "none", 500);
};

function highlightAncestry(nodeId) {
  const ancestors = new Set();
  const stack = [nodeId];
  while (stack.length > 0) {
    const current = stack.pop();
    ancestors.add(current);
    if (currentParentMap[current]) {
      currentParentMap[current].forEach(p => stack.push(p));
    }
  }

  document.querySelectorAll(".node-group, .edge-path, .edge-label").forEach(el => {
    const isNode = el.classList.contains("node-group");
    const id = isNode ? el.getAttribute("data-id") : null;
    const isEdge = el.classList.contains("edge-path") || el.classList.contains("edge-label");
    const edgeFrom = isEdge ? el.getAttribute("data-from") : null;
    const edgeTo = isEdge ? el.getAttribute("data-to") : null;

    if (isNode && ancestors.has(id)) {
      el.classList.add("highlighted");
    } else if (isEdge && ancestors.has(edgeFrom) && ancestors.has(edgeTo) && currentParentMap[edgeTo] && currentParentMap[edgeTo].includes(edgeFrom)) {
      el.classList.add("highlighted");
    } else {
      el.classList.add("dimmed");
    }
  });
}

function clearHighlight() {
  document.querySelectorAll(".highlighted, .dimmed").forEach(el => {
    el.classList.remove("highlighted", "dimmed");
  });
}

const NODE_COLORS = {
  entry:     { fill: "var(--c-entry-fill)", stroke: "var(--c-entry-stroke)", label: "var(--c-entry-label)" },
  exam:      { fill: "var(--c-exam-fill)", stroke: "var(--c-exam-stroke)", label: "var(--c-exam-label)" },
  college:   { fill: "var(--c-college-fill)", stroke: "var(--c-college-stroke)", label: "var(--c-college-label)" },
  milestone: { fill: "var(--c-milestone-fill)", stroke: "var(--c-milestone-stroke)", label: "var(--c-milestone-label)" },
  branch:    { fill: "var(--c-branch-fill)", stroke: "var(--c-branch-stroke)", label: "var(--c-branch-label)" },
  outcome:   { fill: "var(--c-outcome-fill)", stroke: "var(--c-outcome-stroke)", label: "var(--c-outcome-label)" }
};

const DIFFICULTY_COLORS = [
  "#22c55e","#84cc16","#a3e635","#facc15","#fb923c","#f87171","#ef4444","#dc2626","#b91c1c","#7f1d1d"
];

const SECURITY_COLORS = [
  "#ef4444","#f87171","#fb923c","#facc15","#a3e635","#84cc16","#22c55e","#16a34a","#15803d","#166534"
];

function getDiffColor(d) { return DIFFICULTY_COLORS[Math.min(d - 1, 9)] || "#888"; }
function getSecColor(s)  { return SECURITY_COLORS[Math.min(s - 1, 9)] || "#888"; }

function diffLabel(d) {
  if (d <= 2) return "Easy";
  if (d <= 4) return "Moderate";
  if (d <= 6) return "Hard";
  if (d <= 8) return "Very Hard";
  return "Extreme";
}
function secLabel(s) {
  if (s <= 2) return "Risky";
  if (s <= 4) return "Low";
  if (s <= 6) return "Moderate";
  if (s <= 8) return "Good";
  return "Excellent";
}

function renderGraph(examKey, container, onNodeClick) {
  const exam = EXAM_DATA[examKey];
  if (!exam) return;

  currentParentMap = {};
  exam.edges.forEach(edge => {
    if (!currentParentMap[edge.to]) currentParentMap[edge.to] = [];
    currentParentMap[edge.to].push(edge.from);
  });

  const { positions, totalWidth, totalHeight, NODE_W, NODE_H } = computeLayout(exam.nodes, exam.edges);

  const PAD = 60;
  const svgW = Math.max(totalWidth + PAD * 2, 600);
  const svgH = totalHeight + PAD * 2 + 40;
  const cx = svgW / 2;

  const svgNS = "http://www.w3.org/2000/svg";

  // Remove old svg
  container.innerHTML = "";

  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("width", "100%");
  svg.setAttribute("height", "100%");
  svg.style.display = "block";

  // Defs for arrowhead and glow filter
  const defs = document.createElementNS(svgNS, "defs");

  // Arrow marker
  const marker = document.createElementNS(svgNS, "marker");
  marker.setAttribute("id", `arrow-${examKey}`);
  marker.setAttribute("markerWidth", "10");
  marker.setAttribute("markerHeight", "7");
  marker.setAttribute("refX", "9");
  marker.setAttribute("refY", "3.5");
  marker.setAttribute("orient", "auto");
  const poly = document.createElementNS(svgNS, "polygon");
  poly.setAttribute("points", "0 0, 10 3.5, 0 7");
  poly.setAttribute("fill", "var(--c-entry-stroke)");
  marker.appendChild(poly);
  defs.appendChild(marker);

  // Glow filter
  const filter = document.createElementNS(svgNS, "filter");
  filter.setAttribute("id", `glow-${examKey}`);
  filter.setAttribute("x", "-20%");
  filter.setAttribute("y", "-20%");
  filter.setAttribute("width", "140%");
  filter.setAttribute("height", "140%");
  const feGaussianBlur = document.createElementNS(svgNS, "feGaussianBlur");
  feGaussianBlur.setAttribute("stdDeviation", "3");
  feGaussianBlur.setAttribute("result", "coloredBlur");
  const feMerge = document.createElementNS(svgNS, "feMerge");
  const feMergeNode1 = document.createElementNS(svgNS, "feMergeNode");
  feMergeNode1.setAttribute("in", "coloredBlur");
  const feMergeNode2 = document.createElementNS(svgNS, "feMergeNode");
  feMergeNode2.setAttribute("in", "SourceGraphic");
  feMerge.appendChild(feMergeNode1);
  feMerge.appendChild(feMergeNode2);
  filter.appendChild(feGaussianBlur);
  filter.appendChild(feMerge);
  defs.appendChild(filter);

  svg.appendChild(defs);

  const zoomGroup = document.createElementNS(svgNS, "g");
  zoomGroup.setAttribute("id", "zoom-group");

  // Draw edges first (behind nodes)
  const edgeGroup = document.createElementNS(svgNS, "g");

  exam.edges.forEach(edge => {
    const from = positions[edge.from];
    const to = positions[edge.to];
    if (!from || !to) return;

    const x1 = cx + from.x;
    const y1 = PAD + from.y + NODE_H;
    const x2 = cx + to.x;
    const y2 = PAD + to.y;

    const dx = x2 - x1;
    const dy = y2 - y1;
    const cx1 = x1 + dx * 0.15;
    const cy1 = y1 + dy * 0.4;
    const cx2 = x2 - dx * 0.15;
    const cy2 = y2 - dy * 0.4;

    const path = document.createElementNS(svgNS, "path");
    path.setAttribute("d", `M ${x1} ${y1} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x2} ${y2}`);
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "var(--c-edge)");
    path.setAttribute("stroke-width", "1.5");
    path.setAttribute("marker-end", `url(#arrow-${examKey})`);
    path.setAttribute("class", "edge-path");
    path.setAttribute("data-from", edge.from);
    path.setAttribute("data-to", edge.to);
    edgeGroup.appendChild(path);

    // Edge label
    if (edge.label) {
      const lg = document.createElementNS(svgNS, "g");
      lg.setAttribute("class", "edge-label");
      lg.setAttribute("data-from", edge.from);
      lg.setAttribute("data-to", edge.to);

      const lx = (x1 + x2) / 2;
      const ly = (y1 + y2) / 2;
      const bg = document.createElementNS(svgNS, "rect");
      const tw = edge.label.length * 7.5 + 14;
      bg.setAttribute("x", lx - tw / 2);
      bg.setAttribute("y", ly - 11);
      bg.setAttribute("width", tw);
      bg.setAttribute("height", 20);
      bg.setAttribute("rx", "6");
      bg.setAttribute("fill", "var(--c-edge-label-bg)");
      lg.appendChild(bg);

      const lt = document.createElementNS(svgNS, "text");
      lt.setAttribute("x", lx);
      lt.setAttribute("y", ly + 3);
      lt.setAttribute("text-anchor", "middle");
      lt.setAttribute("fill", "var(--c-edge-label)");
      lt.setAttribute("font-size", "12");
      lt.setAttribute("font-family", "system-ui, -apple-system, sans-serif");
      lt.textContent = edge.label;
      lg.appendChild(lt);
      
      edgeGroup.appendChild(lg);
    }
  });

  zoomGroup.appendChild(edgeGroup);

  // Draw nodes
  const nodeGroup = document.createElementNS(svgNS, "g");

  exam.nodes.forEach(node => {
    const pos = positions[node.id];
    if (!pos) return;

    const nx = cx + pos.x - NODE_W / 2;
    const ny = PAD + pos.y;
    const colors = NODE_COLORS[node.type] || NODE_COLORS.entry;

    const g = document.createElementNS(svgNS, "g");
    g.setAttribute("class", "node-group");
    g.setAttribute("data-id", node.id);
    g.setAttribute("data-exam", examKey);
    g.style.cursor = "pointer";

    // Node rect
    const rect = document.createElementNS(svgNS, "rect");
    rect.setAttribute("x", nx);
    rect.setAttribute("y", ny);
    rect.setAttribute("width", NODE_W);
    rect.setAttribute("height", NODE_H);
    rect.setAttribute("rx", "10");
    rect.setAttribute("fill", colors.fill);
    rect.setAttribute("stroke", colors.stroke);
    rect.setAttribute("stroke-width", "1.5");
    rect.setAttribute("class", "node-rect");
    g.appendChild(rect);

    // Node label
    const text = document.createElementNS(svgNS, "text");
    text.setAttribute("x", nx + NODE_W / 2);
    text.setAttribute("y", ny + NODE_H / 2 - 4); // Shift up slightly for bottom bar
    text.setAttribute("text-anchor", "middle");
    text.setAttribute("dominant-baseline", "middle");
    text.setAttribute("fill", colors.label);
    text.setAttribute("font-size", "16");
    text.setAttribute("font-weight", "600");
    text.setAttribute("font-family", "system-ui, -apple-system, sans-serif");
    text.textContent = node.label;
    g.appendChild(text);

    // Bottom bar (difficulty + security indicator)
    const barY = ny + NODE_H - 16;
    const barW = (NODE_W - 32) / 2 - 6;

    // Difficulty bar
    const dRect = document.createElementNS(svgNS, "rect");
    dRect.setAttribute("x", nx + 16);
    dRect.setAttribute("y", barY);
    dRect.setAttribute("width", barW * (node.difficulty / 10));
    dRect.setAttribute("height", 8);
    dRect.setAttribute("rx", "4");
    dRect.setAttribute("fill", getDiffColor(node.difficulty));
    dRect.setAttribute("opacity", "1");
    g.appendChild(dRect);

    // Difficulty bar bg
    const dBg = document.createElementNS(svgNS, "rect");
    dBg.setAttribute("x", nx + 16);
    dBg.setAttribute("y", barY);
    dBg.setAttribute("width", barW);
    dBg.setAttribute("height", 8);
    dBg.setAttribute("rx", "4");
    dBg.setAttribute("fill", "var(--c-bar-bg)");
    g.insertBefore(dBg, dRect);

    // Security bar bg
    const sBg = document.createElementNS(svgNS, "rect");
    sBg.setAttribute("x", nx + NODE_W / 2 + 6);
    sBg.setAttribute("y", barY);
    sBg.setAttribute("width", barW);
    sBg.setAttribute("height", 8);
    sBg.setAttribute("rx", "4");
    sBg.setAttribute("fill", "var(--c-bar-bg)");
    g.appendChild(sBg);

    // Security bar
    const sRect = document.createElementNS(svgNS, "rect");
    sRect.setAttribute("x", nx + NODE_W / 2 + 6);
    sRect.setAttribute("y", barY);
    sRect.setAttribute("width", barW * (node.security / 10));
    sRect.setAttribute("height", 8);
    sRect.setAttribute("rx", "4");
    sRect.setAttribute("fill", getSecColor(node.security));
    sRect.setAttribute("opacity", "1");
    g.appendChild(sRect);

    // Hover tooltip and highlight
    g.addEventListener("mouseenter", (e) => {
      highlightAncestry(node.id);
      showTooltip(node, e, exam.color);
    });
    g.addEventListener("mouseleave", () => {
      clearHighlight();
      hideTooltip();
    });
    g.addEventListener("click", () => onNodeClick(node, exam));

    nodeGroup.appendChild(g);
  });

  zoomGroup.appendChild(nodeGroup);
  svg.appendChild(zoomGroup);
  container.appendChild(svg);
  
  // Calculate initial scale to fit graph entirely inside container
  const rect = container.getBoundingClientRect();
  const cWidth = rect.width;
  const cHeight = rect.height;
  
  // Prevent zero-dimension errors if container isn't fully rendered
  const effW = cWidth || 800;
  const effH = cHeight || 600;

  // Scale down to fit, with a 5% margin. Cap max scale at 1.2
  const scaleX = effW / svgW;
  const scaleY = effH / svgH;
  const initScale = Math.min(scaleX, scaleY, 1.2) * 0.95;

  const initX = (effW - svgW * initScale) / 2;
  const initY = (effH - svgH * initScale) / 2;

  setupZoomPan(svg, zoomGroup, initX, initY, initScale);
}

// ── Tooltip ────────────────────────────────────────────────────────────────────

let tooltip = null;

function ensureTooltip() {
  if (!tooltip) {
    tooltip = document.getElementById("node-tooltip");
  }
  return tooltip;
}

function showTooltip(node, e, accentColor) {
  if (window.innerWidth <= 768) return;
  const tt = ensureTooltip();
  if (!tt) return;

  const dc = getDiffColor(node.difficulty);
  const sc = getSecColor(node.security);

  tt.innerHTML = `
    <div class="tt-title" style="color:${escapeHtml(accentColor)}">${escapeHtml(node.label)}</div>
    <div class="tt-row">
      <span class="tt-key">Difficulty</span>
      <span class="tt-bar-wrap">
        <span class="tt-bar" style="width:${node.difficulty * 10}%;background:${dc}"></span>
      </span>
      <span class="tt-val" style="color:${dc}">${escapeHtml(diffLabel(node.difficulty))} (${node.difficulty}/10)</span>
    </div>
    <div class="tt-row">
      <span class="tt-key">Security</span>
      <span class="tt-bar-wrap">
        <span class="tt-bar" style="width:${node.security * 10}%;background:${sc}"></span>
      </span>
      <span class="tt-val" style="color:${sc}">${escapeHtml(secLabel(node.security))} (${node.security}/10)</span>
    </div>
    ${node.details.avgSalary ? `<div class="tt-salary">💰 ${escapeHtml(node.details.avgSalary)}</div>` : ""}
    ${node.details.duration ? `<div class="tt-meta">⏱ <strong>Duration:</strong> ${escapeHtml(node.details.duration)}</div>` : ""}
    ${node.details.requirements && node.details.requirements.length > 0 ? `<div class="tt-meta"><strong>Eligibility:</strong><ul class="tt-req-list">${node.details.requirements.map(r => `<li>${escapeHtml(r)}</li>`).join("")}</ul></div>` : ""}
    <div class="tt-hint">Click for full details</div>
  `;

  tt.style.display = "block";
  positionTooltip(e);
}

function positionTooltip(e) {
  const tt = ensureTooltip();
  if (!tt) return;
  const r = tt.getBoundingClientRect();
  let left = e.clientX + 16;
  let top = e.clientY - 10;
  if (left + r.width > window.innerWidth - 10) left = e.clientX - r.width - 16;
  if (top + r.height > window.innerHeight - 10) top = window.innerHeight - r.height - 10;
  tt.style.left = left + "px";
  tt.style.top = top + "px";
}

function hideTooltip() {
  const tt = ensureTooltip();
  if (tt) tt.style.display = "none";
}

document.addEventListener("mousemove", (e) => {
  const tt = ensureTooltip();
  if (tt && tt.style.display === "block") positionTooltip(e);
});
