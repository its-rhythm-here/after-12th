// ── App Entry ──────────────────────────────────────────────────────────────────

// Escapes a string so it is safe to embed inside HTML attributes or text
function escapeHtml(str) {
  if (typeof str !== "string") return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;")
    .replace(/`/g, "&#x60;")
    .replace(/\//g, "&#x2F;");
}

function safeUrl(url) {
  if (typeof url !== "string") return "#";
  const trimmed = url.trim();
  if (trimmed.toLowerCase().startsWith("javascript:") || trimmed.toLowerCase().startsWith("data:") || trimmed.toLowerCase().startsWith("vbscript:")) {
    return "#";
  }
  return trimmed;
}

let activeExam = "JEE";
let activeGraph = null;

// Card descriptions for each career path
const PATH_DESCRIPTIONS = {
  JEE:         "Engineering entrance to IITs, NITs, and IIITs. Leads to B.Tech, PSU jobs, M.Tech, and software careers.",
  NEET:        "Medical entrance for MBBS, BDS, AYUSH. Leads to government hospitals, private practice, and research.",
  BUSINESS:    "No exam required. Start a business, bootstrap a startup, or build a social enterprise from scratch.",
  RRB:         "Indian Railways recruitment — loco pilots, technicians, NTPC clerks, and group D posts.",
  GRAD_CAREERS:"Post-graduation paths: UPSC, MBA (CAT/XAT), banking exams, and state civil services.",
  AFTER_12TH:  "Non-tech routes after 12th: Law (CLAT), Design (NID), Commerce, Mass Media, and more.",
  ABROAD:      "SAT/GRE/GMAT and IELTS/TOEFL. Pathways to foreign universities, global MBA, and permanent residency (PR).",
  GOVT_TECH:   "IES (UPSC), ISRO/BARC scientists, and SSC Junior Engineers. Elite gazetted technical officers and core engineering roles.",
  STATE_CLERICAL: "State-level clerical and administrative exams (CPCT, GSSSB, HSSC, KPSC, etc.). Highly secure state government jobs.",
  GOVT_MED:    "Government healthcare recruitment: UPSC CMS for Medical Officers and AIIMS NORCET for Nursing Officers.",
};

function init() {
  setupTheme();
  setupSidebarToggle();
  setupShareButton();
  setupModal();
  setupSearch();

  // Listen for browser back/forward buttons
  window.addEventListener("popstate", (e) => {
    if (e.state && e.state.screen === "app" && e.state.path) {
      enterApp(e.state.path, true);
    } else {
      exitApp(true);
    }
  });

  // Check initial URL parameters
  const params = new URLSearchParams(window.location.search);
  const path = params.get("path");
  if (path && EXAM_DATA[path]) {
    history.replaceState({ screen: "app", path: path }, "", "?path=" + path);
    enterApp(path, true);
  } else {
    history.replaceState({ screen: "home" }, "", window.location.pathname);
    renderHomeScreen();
    setupMouseGlow();
  }
}

function renderHomeScreen() {
  const homeScreen = document.getElementById("home-screen");
  const cardsEl = document.getElementById("home-cards");
  if (!cardsEl) return;

  cardsEl.innerHTML = "";
  Object.keys(EXAM_DATA).forEach((key, i) => {
    const exam = EXAM_DATA[key];
    const desc = PATH_DESCRIPTIONS[key] || "Explore the full career roadmap for this path.";
    const nodeCount = exam.nodes ? exam.nodes.length : 0;
    const color = exam.color || "#4F6EF7";

    const card = document.createElement("div");
    card.className = "path-card";
    card.style.cssText = `--card-color: ${color}; --card-glow: ${color}22; animation-delay: ${i * 60}ms;`;
    card.innerHTML = `
      <span class="card-icon">${exam.icon}</span>
      <div class="card-node-count">${nodeCount} nodes</div>
      <div class="card-title">${exam.label}</div>
      <div class="card-desc">${escapeHtml(desc)}</div>
      <span class="card-cta">Explore path →</span>
    `;
    card.addEventListener("click", () => enterApp(key));
    cardsEl.appendChild(card);
  });
}

function enterApp(examKey, isHistoryEvent = false) {
  const homeScreen = document.getElementById("home-screen");
  const app = document.getElementById("app");

  if (!isHistoryEvent) {
    history.pushState({ screen: "app", path: examKey }, "", "?path=" + examKey);
  }

  // Animate home out
  homeScreen.classList.add("exit");

  setTimeout(() => {
    homeScreen.style.display = "none";
    app.style.display = "flex";
    app.classList.add("app-visible");

    // Boot app view
    renderTabs();
    switchExam(examKey);

    // Sync theme toggle inside app
    const appToggle = document.getElementById("theme-toggle");
    const currentTheme = document.documentElement.getAttribute("data-theme");
    if (appToggle) appToggle.textContent = currentTheme === "light" ? "🌙" : "☀️";
    setupTheme();
  }, 480);
}

function exitApp(isHistoryEvent = false) {
  const homeScreen = document.getElementById("home-screen");
  const app = document.getElementById("app");

  if (!isHistoryEvent) {
    history.pushState({ screen: "home" }, "", window.location.pathname);
  }

  // Hide app immediately, fade in home
  app.style.display = "none";
  app.classList.remove("app-visible");
  homeScreen.style.display = "flex";
  homeScreen.classList.remove("exit");
  renderHomeScreen();
}

function setupShareButton() {
  const shareBtn = document.getElementById("share-btn");
  const shareText = document.getElementById("share-text");
  if (!shareBtn || !shareText) return;
  
  shareBtn.addEventListener("click", () => {
    navigator.clipboard.writeText(window.location.href).then(() => {
      shareBtn.classList.add("copied");
      shareText.textContent = "Copied!";
      setTimeout(() => {
        shareBtn.classList.remove("copied");
        shareText.textContent = "Share Website";
      }, 2000);
    });
  });
}

function setupSidebarToggle() {
  const sidebar = document.getElementById("sidebar");
  const logoWrap = document.getElementById("logo-wrap");
  const toggleText = document.getElementById("sidebar-toggle-text");
  
  if (!sidebar || !logoWrap || !toggleText) return;

  // Ensure toggle logic binds to logo clicks
  logoWrap.addEventListener("click", () => {
    exitApp();
  });

  // Sidebar toggle logic (prevent bubbling to logoWrap)
  toggleText.addEventListener("click", (e) => {
    e.stopPropagation();
    sidebar.classList.toggle("sidebar-hidden");
    const isHidden = sidebar.classList.contains("sidebar-hidden");
    toggleText.textContent = isHidden ? "Show Sidebar" : "Hide Sidebar";
  });

  // On mobile, default to hidden
  if (window.innerWidth <= 768) {
    sidebar.classList.add("sidebar-hidden");
    toggleText.textContent = "Show Sidebar";
  }
}

function setupTheme() {
  // Bind ALL theme toggles (home + app)
  const allToggles = document.querySelectorAll(".theme-toggle");

  const savedTheme = localStorage.getItem("theme");
  const currentTheme = savedTheme || document.documentElement.getAttribute("data-theme") || "dark";
  document.documentElement.setAttribute("data-theme", currentTheme);
  allToggles.forEach(btn => btn.textContent = currentTheme === "light" ? "🌙" : "☀️");
  
  allToggles.forEach(btn => {
    // Remove old listeners by cloning
    const fresh = btn.cloneNode(true);
    btn.parentNode.replaceChild(fresh, btn);
    fresh.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
      const next = current === "light" ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem("theme", next);
      document.querySelectorAll(".theme-toggle").forEach(b => b.textContent = next === "light" ? "🌙" : "☀️");
      if (typeof activeExam !== "undefined" && activeExam) switchExam(activeExam);
    });
  });
}

function setupMouseGlow() {
  const glow = document.getElementById("mouse-glow");
  if (!glow) return;
  document.addEventListener("mousemove", (e) => {
    glow.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
  }, { passive: true });
}

// ── Tabs ───────────────────────────────────────────────────────────────────────

function renderTabs() {
  const tabBar = document.getElementById("tab-bar");
  tabBar.innerHTML = "";
  Object.keys(EXAM_DATA).forEach(key => {
    const exam = EXAM_DATA[key];
    const btn = document.createElement("button");
    btn.className = "tab-btn";
    btn.id = `tab-${key}`;
    btn.innerHTML = `<span class="tab-icon">${exam.icon}</span><span class="tab-label">${exam.label}</span>`;
    btn.style.setProperty("--accent", exam.color);
    btn.addEventListener("click", () => switchExam(key));
    tabBar.appendChild(btn);
  });
}

function switchExam(key) {
  activeExam = key;
  // Update tabs
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  const activeTab = document.getElementById(`tab-${key}`);
  if (activeTab) activeTab.classList.add("active");

  // Update header
  const exam = EXAM_DATA[key];
  const header = document.getElementById("graph-header");
  header.innerHTML = `
    <span class="graph-icon">${exam.icon}</span>
    <span class="graph-title">${exam.label}</span>
    <span class="graph-subtitle">Hover nodes for quick stats · Click for full details</span>
  `;
  header.style.setProperty("--accent", exam.color);

  // Render graph
  const container = document.getElementById("graph-container");
  container.style.opacity = "0";
  container.style.transform = "translateY(12px)";
  setTimeout(() => {
    renderGraph(key, container, openModal);
    container.style.transition = "opacity 0.35s ease, transform 0.35s ease";
    container.style.opacity = "1";
    container.style.transform = "translateY(0)";
  }, 80);

  // Update legend
  updateLegend(key);
}

// ── Legend ─────────────────────────────────────────────────────────────────────

function updateLegend(key) {
  const exam = EXAM_DATA[key];
  const legendEl = document.getElementById("graph-legend");
  const types = [...new Set(exam.nodes.map(n => n.type))];
  const typeLabels = {
    entry: "Entry Point",
    exam: "Entrance Exam",
    college: "College / Institution",
    milestone: "Milestone / Training",
    branch: "Further Studies",
    outcome: "Career Outcome"
  };
  const typeColors = {
    entry: "#64748b",
    exam: "#818cf8",
    college: "#ec4899",
    milestone: "#f59e0b",
    branch: "#a78bfa",
    outcome: "#10b981"
  };
  legendEl.innerHTML = types.map(t => `
    <span class="legend-item">
      <span class="legend-dot" style="background:${typeColors[t] || '#888'}"></span>
      <span>${typeLabels[t] || t}</span>
    </span>
  `).join("");
}

// ── Modal ──────────────────────────────────────────────────────────────────────

let modalOpen = false;

function openModal(node, exam) {
  const modal = document.getElementById("modal");
  const overlay = document.getElementById("modal-overlay");
  const d = node.details;

  const dc = getDiffColor(node.difficulty);
  const sc = getSecColor(node.security);
  const typeColors = {
    entry: "#64748b", exam: "#818cf8", college: "#ec4899",
    milestone: "#f59e0b", branch: "#a78bfa", outcome: "#10b981"
  };
  const typeNames = {
    entry: "Entry Point", exam: "Entrance Exam", college: "Institution",
    milestone: "Milestone", branch: "Further Studies", outcome: "Career Outcome"
  };

  modal.innerHTML = `
    <div class="modal-header" style="border-color:${escapeHtml(exam.color)}20">
      <div class="modal-icon" style="background:${escapeHtml(exam.color)}18;color:${escapeHtml(exam.color)}">${escapeHtml(exam.icon)}</div>
      <div class="modal-titles">
        <div class="modal-type-badge" style="background:${typeColors[node.type]}20;color:${typeColors[node.type]}">${escapeHtml(typeNames[node.type] || node.type)}</div>
        <h2 class="modal-title">${escapeHtml(d.title || node.label)}</h2>
      </div>
      <button class="modal-close" id="modal-close-btn">✕</button>
    </div>

    <div class="modal-body">
      <p class="modal-desc">${escapeHtml(d.description || "")}</p>

      <div class="modal-scores">
        <div class="score-card" style="border-color:${dc}40">
          <div class="score-label">Difficulty</div>
          <div class="score-bar-bg">
            <div class="score-bar-fill" style="width:${node.difficulty * 10}%;background:${dc}"></div>
          </div>
          <div class="score-num" style="color:${dc}">${escapeHtml(diffLabel(node.difficulty))} · ${node.difficulty}/10</div>
        </div>
        <div class="score-card" style="border-color:${sc}40">
          <div class="score-label">Career Security</div>
          <div class="score-bar-bg">
            <div class="score-bar-fill" style="width:${node.security * 10}%;background:${sc}"></div>
          </div>
          <div class="score-num" style="color:${sc}">${escapeHtml(secLabel(node.security))} · ${node.security}/10</div>
        </div>
      </div>

      ${d.duration ? `<div class="modal-meta-row"><span class="meta-icon">⏱</span><strong>Duration:</strong> ${escapeHtml(d.duration)}</div>` : ""}
      ${d.avgSalary ? `<div class="modal-meta-row salary-row"><span class="meta-icon">💰</span><strong>Average Salary:</strong> <span class="salary-val">${escapeHtml(d.avgSalary)}</span></div>` : ""}
      ${d.hiringRate ? `<div class="modal-meta-row"><span class="meta-icon">📈</span><strong>Hiring Rate:</strong> ${escapeHtml(d.hiringRate)}</div>` : ""}

      ${d.requirements && d.requirements.length > 0 ? `
        <div class="modal-section">
          <h4 class="modal-section-title">Requirements</h4>
          <ul class="modal-list">
            ${d.requirements.map(r => `<li>${escapeHtml(r)}</li>`).join("")}
          </ul>
        </div>
      ` : ""}

      ${d.stats ? `
        <div class="modal-section">
          <h4 class="modal-section-title">Key Statistics</h4>
          <div class="stats-grid">
            ${Object.entries(d.stats).map(([k, v]) => `
              <div class="stat-card">
                <div class="stat-val">${escapeHtml(v)}</div>
                <div class="stat-key">${escapeHtml(k.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase()))}</div>
              </div>
            `).join("")}
          </div>
        </div>
      ` : ""}

      ${d.links && d.links.length > 0 ? `
        <div class="modal-links">
          ${d.links.map(l => `<a href="${escapeHtml(safeUrl(l.url))}" target="_blank" rel="noopener noreferrer" class="modal-link">🔗 ${escapeHtml(l.label || "Official Website")}</a>`).join("")}
        </div>
      ` : ""}

      ${(node.id === 'govt_med_officer' || node.id === 'govt_nursing_officer') ? `
        <div class="modal-links" style="margin-top: 15px;">
          <button id="view-state-med-btn" class="modal-link" style="background: var(--c-primary); color: white; border: none; cursor: pointer; text-align: center; width: 100%; justify-content: center; font-weight: 600;">
            🗺️ View State-Wise Pathways
          </button>
        </div>
      ` : ""}
    </div>
  `;

  document.getElementById("modal-close-btn").addEventListener("click", closeModal);
  
  const stateBtn = document.getElementById("view-state-med-btn");
  if (stateBtn) {
    stateBtn.addEventListener("click", () => {
      closeModal();
      enterApp("STATE_MED");
    });
  }
  overlay.style.display = "block";
  modal.style.display = "flex";
  setTimeout(() => {
    overlay.classList.add("visible");
    modal.classList.add("visible");
  }, 10);
  modalOpen = true;
}

function closeModal() {
  const modal = document.getElementById("modal");
  const overlay = document.getElementById("modal-overlay");
  modal.classList.remove("visible");
  overlay.classList.remove("visible");
  setTimeout(() => {
    modal.style.display = "none";
    overlay.style.display = "none";
    modalOpen = false;
  }, 280);
}

function setupModal() {
  const overlay = document.getElementById("modal-overlay");
  overlay.addEventListener("click", closeModal);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modalOpen) closeModal();
  });
}

// ── Search ─────────────────────────────────────────────────────────────────────

function setupSearch() {
  const wrappers = document.querySelectorAll(".search-wrap");

  wrappers.forEach(wrap => {
    const input = wrap.querySelector("input");
    const results = wrap.querySelector(".search-results");
    if (!input || !results) return;

    let debounceTimer;

    input.addEventListener("input", () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        const q = input.value.trim().toLowerCase();
        if (q.length < 2) { results.style.display = "none"; return; }

        const matches = [];
        const exactAliases = {
          "ca": "ca_found",
          "pcm": "12th_pcm",
          "pcb": "12th_pcb"
        };

        Object.keys(EXAM_DATA).forEach(examKey => {
          const exam = EXAM_DATA[examKey];
          if (!exam.nodes) return;
          exam.nodes.forEach(node => {
            let score = 0;
            const labelL = node.label.toLowerCase();
            const titleL = (node.details.title || "").toLowerCase();
            const descL = (node.details.description || "").toLowerCase();
            
            if (exactAliases[q] === node.id) score += 1000;
            
            if (labelL === q || titleL === q) score += 100;
            else if (labelL.startsWith(q) || titleL.startsWith(q)) score += 50;
            else if (labelL.includes(q)) score += 20;
            else if (titleL.includes(q)) score += 10;
            else if (descL.includes(q)) score += 1;
            
            if (score > 0) {
              matches.push({ node, exam, score });
            }
          });
        });
        
        matches.sort((a, b) => b.score - a.score);

        if (matches.length === 0) {
          results.innerHTML = `<div class="sr-empty">No results for "${escapeHtml(q)}"</div>`;
          results.style.display = "block";
          return;
        }

        results.innerHTML = matches.slice(0, 8).map(({ node, exam }) => `
          <div class="sr-item" data-exam="${escapeHtml(exam.id)}" data-node="${escapeHtml(node.id)}">
            <span class="sr-icon">${escapeHtml(exam.icon)}</span>
            <div class="sr-text">
              <div class="sr-name">${escapeHtml(node.label)}</div>
              <div class="sr-exam" style="color:${escapeHtml(exam.color)}">${escapeHtml(exam.label)}</div>
            </div>
          </div>
        `).join("");

        results.querySelectorAll(".sr-item").forEach(el => {
          el.addEventListener("click", () => {
            const examKey = el.dataset.exam;
            const nodeId = el.dataset.node;
            
            const homeScreen = document.getElementById("home-screen");
            const isHome = homeScreen && homeScreen.style.display !== "none";
            
            if (isHome) {
              enterApp(examKey);
            } else {
              switchExam(examKey);
            }

            const waitTime = isHome ? 600 : 250;

            setTimeout(() => {
              if (window.focusNode) window.focusNode(nodeId);
              
              const nodeEl = document.querySelector(`.node-group[data-id="${nodeId}"]`);
              if (nodeEl) {
                nodeEl.classList.add("flash-active");
                setTimeout(() => nodeEl.classList.remove("flash-active"), 1000);
              }
              
              setTimeout(() => {
                const exam = EXAM_DATA[examKey];
                const node = exam.nodes.find(n => n.id === nodeId);
                if (node) openModal(node, exam);
              }, 600);
            }, waitTime);
            
            results.style.display = "none";
            input.value = "";
          });
        });

        results.style.display = "block";
      }, 150);
    });
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".search-wrap")) {
      document.querySelectorAll(".search-results").forEach(res => res.style.display = "none");
    }
  });

  // ⌘K / Ctrl+K focuses the relevant search bar
  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "k") {
      e.preventDefault();
      const homeScreen = document.getElementById("home-screen");
      const isHome = homeScreen && homeScreen.style.display !== "none";
      const targetInput = document.getElementById(isHome ? "home-search-input" : "search-input");
      if (targetInput) {
        targetInput.focus();
        if (!isHome) targetInput.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
