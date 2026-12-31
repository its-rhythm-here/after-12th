// After 12th · local, data-driven route explorer.
const $ = (id) => document.getElementById(id);
const esc = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
const content = {
  JEE: [
    'Engineering (JEE)',
    'engineering',
    'sky',
    'JEE, IITs, NITs and career options after B.Tech.',
  ],
  NEET: [
    'Medical (NEET)',
    'medical',
    'rose',
    'Medical colleges, MBBS, nursing and public health careers.',
  ],
  BUSINESS: [
    'Entrepreneurship',
    'launch',
    'gold',
    'From your first business idea to a funded startup.',
  ],
  RRB: ['Indian Railways', 'train', 'lilac', 'RRB exams, station management and loco pilot roles.'],
  AFTER_12TH: [
    'More after Class 12',
    'compass',
    'mint',
    'University admissions, CA, hotel management and defence.',
  ],
  ABROAD: [
    'Study & work abroad',
    'globe',
    'peach',
    'Language tests, international degrees and careers abroad.',
  ],
  GRAD_CAREERS: [
    'After graduation',
    'cap',
    'orchid',
    'Civil services, SSC, banking, finance and MBA routes.',
  ],
  GOVT_TECH: [
    'Government tech jobs',
    'college',
    'aqua',
    'Technical roles in engineering, science and defence.',
  ],
  STATE_CLERICAL: [
    'State clerical jobs',
    'office',
    'pear',
    'Clerical exams and administrative posts by state.',
  ],
  STATE_MED: [
    'State medical jobs',
    'health',
    'salmon',
    'Medical and nursing officer recruitment by state.',
  ],
};
const keys = Object.keys(content);
const scopes = Object.fromEntries(keys.map((k) => [k, scopesFor(k)]));
const mobile = matchMedia('(max-width: 760px)'),
  compact = matchMedia('(max-width: 1000px)');
const input = $('search-input'),
  results = $('search-results'),
  search = $('search-wrap'),
  modal = $('modal');
let state = {},
  graph,
  returnTo = null,
  activeScope,
  activeRoutes,
  selectedNode,
  toastTimer,
  navHidden = false;
const currentExam = () => EXAM_DATA[state.path];
const byId = (id) => currentExam()?.nodes.find((n) => n.id === id);
const glyph = (k) => `<span class="emblem ${content[k][2]}">${icon(content[k][1])}</span>`;

// Reveal rows at the viewport edge. Already visited cards stay still on return.
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const visitedRows = new WeakSet();
function revealRow(target, order) {
  visitedRows.add(target);
  if (reduceMotion.matches || target.matches(':focus-within')) return;
  target.style.setProperty('--delay', Math.min(order, 4) * 45 + 'ms');
  target.classList.add('arriving');
}
const arrivals =
  'IntersectionObserver' in window &&
  new IntersectionObserver(
    (entries, observer) => {
      let order = 0;
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting || !target.isConnected || visitedRows.has(target)) continue;
        observer.unobserve(target);
        revealRow(target, order++);
      }
    },
    { rootMargin: '0px 0px 12px' }
  );

function observeRows(list) {
  if (!arrivals) return;
  arrivals.disconnect();
  if (!list || reduceMotion.matches) return;
  // Start the first row before the initial paint to avoid a flash of visible text.
  const fresh = Array.from(list.children).filter((el) => !visitedRows.has(el));
  const visible = fresh.filter((el) => {
    const box = el.getBoundingClientRect();
    return box.top < innerHeight + 12 && box.bottom >= 0;
  });
  visible.forEach(revealRow);
  for (const row of fresh) if (!visitedRows.has(row)) arrivals.observe(row);
}
function finishArrival(event) {
  if (event.animationName !== 'row-in' || event.pseudoElement) return;
  event.target.classList.remove('arriving');
  event.target.style.removeProperty('--delay');
}
document.addEventListener('animationend', finishArrival);
document.addEventListener('animationcancel', finishArrival);

// The print sheet has two rows of five illustrations in directory order.
function portraitPosition(key) {
  const index = keys.indexOf(key);
  return (index % 5) * 25 + '% ' + Math.floor(index / 5) * 100 + '%';
}

function buildNavigation() {
  $('home-cards').innerHTML = keys
    .map((k) => {
      const [label, , tint, desc] = content[k];
      return `<a class="path-card ${tint}" href="?path=${k}" data-path="${k}">
        <span class="portrait" style="background-position:${portraitPosition(k)}" aria-hidden="true"></span>
        <div><h3>${esc(label)}${icon('corner')}</h3><p>${esc(desc)}</p></div></a>`;
    })
    .join('');
  $('tab-bar').innerHTML = keys
    .map(
      (k) => `<a class="tab-btn ${content[k][2]}" id="tab-${k}" href="?path=${k}" data-path="${k}">
    ${icon(content[k][1])}<span>${esc(content[k][0])}</span></a>`
    )
    .join('');
}

// Keep shortcuts usable as real links, including when opening them in a new tab.
$('exam-links').addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (!link || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
  event.preventDefault();
  const params = new URLSearchParams((link.hash || link.search).slice(1));
  render({ path: params.get('path') }, 'push', params.get('node'));
});

function setSidebar(open) {
  const drawer = open && compact.matches;
  $('app').classList.toggle('open', open);
  document.querySelector('.scrim').hidden = !drawer;
  $('sidebar').inert = !open;
  document.querySelector('.workspace').inert = drawer;
  document.querySelector('.side-open').setAttribute('aria-expanded', String(open));
  if (state.path && !compact.matches) navHidden = !open;
}
function writeLocation(how) {
  const url = new URL(location.href);
  url.search = '';
  url.hash = '';
  if (state.path) {
    url.searchParams.set('path', state.path);
    if (state.scope !== scopes[state.path][0].id) url.searchParams.set('scope', state.scope);
    if (state.view) url.searchParams.set('view', state.view);
    if (state.route) url.searchParams.set('route', state.route);
    if (selectedNode) url.searchParams.set('node', selectedNode);
  }
  // On disk, keep the local file path and query unchanged for browsers
  // that only permit fragment changes for file URLs.
  if (url.protocol === 'file:') {
    const route = url.search.slice(1);
    url.search = location.search;
    url.hash = route || (location.search ? 'home' : '');
  }
  history[how + 'State'](null, '', url);
}
function readLocation() {
  const p = new URLSearchParams(
    location.protocol === 'file:' && location.hash ? location.hash.slice(1) : location.search
  );
  render(
    {
      path: p.get('path'),
      scope: p.get('scope'),
      route: Number(p.get('route')),
      view: p.get('view'),
    },
    null,
    p.get('node')
  );
}
function render(dest, how = 'push', target = null) {
  if (modal.open) hideDialog(false);
  closeSearch();
  graph?.destroy();
  graph = null;
  const key = keys.includes(dest.path) ? dest.path : null;
  state = { path: key };
  const home = !key;
  if (home) setSidebar(false);
  $('app').hidden = home;
  $('home-screen').hidden = !home;
  document.body.classList.toggle('exploring', !home);
  $(home ? 'home-search' : 'header-search').append(search);
  input.placeholder = home
    ? 'Search exams, courses or careers'
    : 'Search pathways, exams or careers';
  document.title = home
    ? 'After 12th · Explore career pathways'
    : content[key][0] + ' · After 12th';
  window.scrollTo({ top: 0, behavior: 'instant' });
  if (!home) {
    const options = scopes[key],
      hasNode = (s) => s.nodes.some((n) => n.id === target);
    activeScope = options.find((s) => s.id === dest.scope) || options[0];
    if (target && !hasNode(activeScope)) activeScope = options.find(hasNode) || activeScope;
    activeRoutes = routesFor(activeScope);
    const requested = Number.isInteger(dest.route) && activeRoutes[dest.route] ? dest.route : 0;
    const route =
      target && !activeRoutes[requested].includes(target)
        ? Math.max(
            0,
            activeRoutes.findIndex((p) => p.includes(target))
          )
        : requested;
    state = {
      path: key,
      scope: activeScope.id,
      view: ['steps', 'map'].includes(dest.view) ? dest.view : null,
      route,
    };
    $('path-heading').textContent = content[key][0];
    $('path-portrait').style.backgroundPosition = portraitPosition(key);
    for (const k of keys) {
      const link = $('tab-' + k);
      if (k === key) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    setSidebar(!compact.matches && !navHidden);
    drawView(target);
    if (how === 'push') $('path-heading').focus({ preventScroll: true });
  }
  if (home) observeRows($('home-cards'));
  if (how) writeLocation(how);
  if (target && key && byId(target)) showDetails(target, locate(target), Boolean(how));
}
function locate(id) {
  return graph
    ? graph.locate(id)
    : Array.from($('steps-view').querySelectorAll('[data-id]')).find((el) => el.dataset.id === id);
}
const view = () => state.view || (mobile.matches ? 'steps' : 'map');
function chooseScope(id) {
  render({ ...state, scope: id, route: 0 });
}
function scopeControls() {
  const choices = scopes[state.path],
    bar = $('focus-bar'),
    regional = state.path.startsWith('STATE_');
  let markup = '';
  if (regional || choices.length > 4) {
    markup = `<label class="select-label">${icon(regional ? 'pin' : 'route')}${regional ? 'State' : 'Explore'}
      <select id="scope-select">${choices.map((s) => `<option value="${s.id}" ${s.id === state.scope ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}</select></label>`;
  } else if (choices.length > 1) {
    markup = `<div class="scope-tabs" role="group" aria-label="Pathway section">${choices.map((s) => `<button data-scope="${s.id}" aria-pressed="${s.id === state.scope}">${esc(s.label)}</button>`).join('')}</div>`;
  }
  if (view() === 'map') markup += ' <span class="hint">Select a stop for details</span>';
  bar.innerHTML = markup;
  if ($('scope-select')) $('scope-select').onchange = (e) => chooseScope(e.target.value);
  bar.hidden = !markup.trim();
}

function drawView(target) {
  graph?.destroy();
  graph = null;
  const isMap = view() === 'map';
  document
    .querySelectorAll('[data-view]')
    .forEach((btn) => btn.setAttribute('aria-pressed', String(view() === btn.dataset.view)));
  $('map-view').hidden = !isMap;
  $('steps-view').hidden = isMap;
  scopeControls();
  if (isMap) {
    observeRows(null);
    graph = createMap($('graph-container'), activeScope, showDetails, target);
    $('steps-view').replaceChildren();
  } else drawSteps();
  const more = $('map-more');
  more.innerHTML = '';
  if (state.path === 'JEE' && state.scope === 'degree') {
    more.innerHTML = `<button data-scope="beyond">Explore careers after B.Tech ${icon('arrow')}</button>`;
  } else if (state.path === 'JEE' && state.scope === 'beyond') {
    more.innerHTML = `<button data-scope="degree">Explore routes to B.Tech ${icon('arrow')}</button>`;
  }
}

function routeLabel(ids, index) {
  if (state.path === 'JEE' && state.scope === 'degree') {
    if (ids.includes('iit')) return 'IITs via JEE Advanced';
    if (ids.includes('nit')) return 'NITs, IIITs & GFTIs';
    return 'Private engineering colleges';
  }
  const other = activeRoutes.filter((_, i) => i !== index);
  // Prefer one distinguishing step. Some destinations have several possible routes.
  const unique = [...ids].reverse().find((id) => !other.some((p) => p.includes(id)));
  if (unique) return byId(unique).label;
  const detail = ids.filter((id, i) => i < ids.length - 1 && other.some((p) => !p.includes(id)));
  return [...detail.slice(-2), ids.at(-1)].map((id) => byId(id).label).join(' → ');
}
function drawSteps() {
  const ids = activeRoutes[state.route];
  const names = activeRoutes.map((p, i) => routeLabel(p, i));
  const variants =
    activeRoutes.length > 1
      ? `<label class="select-label">${icon('route')} Route
      <select id="route-select">${names.map((s, i) => `<option value="${i}" ${state.route === i ? 'selected' : ''}>${esc(names.indexOf(s) === names.lastIndexOf(s) ? s : activeRoutes[i].map((id) => byId(id).label).join(' → '))}</option>`).join('')}</select></label>`
      : '';
  const steps = ids
    .map((id, i) => {
      const n = byId(id),
        d = n.details;
      const edge = activeScope.edges.find((e) => e.to === id && e.from === ids[i - 1]);
      return `<li class="${n.type}">${edge?.label ? `<span class="edge-note">${esc(edge.label)}</span>` : ''}
      <button class="step" data-id="${id}">
        <span class="station">${icon(KINDS[n.type][1])}</span>
        <span class="step-copy"><small>${esc(KINDS[n.type][0])}</small><strong>${esc(n.label)}</strong>
        ${d.duration ? `<span class="time">${icon('clock')}${esc(d.duration)}</span>` : ''}</span>${icon('right')}
      </button></li>`;
    })
    .join('');
  $('steps-view').innerHTML =
    `<div class="steps-head">${variants}<span>${ids.length} steps</span></div><ol>${steps}</ol>`;
  observeRows($('steps-view').querySelector('ol'));
  if ($('route-select'))
    $('route-select').onchange = (e) => {
      state.route = Number(e.target.value);
      drawSteps();
      writeLocation('replace');
      $('route-select').focus({ preventScroll: true });
    };
  document
    .querySelectorAll('.step')
    .forEach((button) => (button.onclick = () => showDetails(button.dataset.id, button)));
}

// Dialog content only uses the supplied data. Preserve the current map position on close.
function present(body, origin) {
  if (!modal.open) returnTo = origin || document.activeElement;
  moveToast();
  modal.innerHTML = `<button class="icon-btn close-modal" aria-label="Close" id="modal-close-btn" data-action="close">${icon('x')}</button>${body}`;
  // Place the sheet opposite the selected stop when the map has room for both.
  modal.classList.toggle('detail', Boolean(selectedNode));
  if (selectedNode && origin) {
    const box = origin.getBoundingClientRect();
    modal.classList.toggle(
      'left',
      origin.classList.contains('node-group') && box.left + box.width / 2 > innerWidth / 2
    );
    origin.classList.add('inspecting');
  }
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  $('modal-close-btn').focus({ preventScroll: true });
}
function hideDialog(update = true) {
  const hasNode = selectedNode;
  selectedNode = null;
  moveToast();
  returnTo?.classList.remove('inspecting');
  modal.close();
  if (update && hasNode) writeLocation('replace');
  if (update && returnTo?.isConnected) returnTo.focus({ preventScroll: true });
  returnTo = null;
}
function score(label, v, word) {
  return `<div class="score"><span>${label}</span><strong>${v ? esc(word(v)) : 'Unrated'}</strong>
    <span>${v}/10</span><meter min="0" max="10" value="${v}" aria-label="${label}"></meter></div>`;
}
function showDetails(id, el, update = true) {
  const node = byId(id);
  if (!node) return;
  const d = node.details;
  const links = [...(d.links || [])];
  if (d.officialLink && !links.some((l) => l.url === d.officialLink))
    links.push({ label: 'Official website', url: d.officialLink });
  const rows = [
    ['Duration', d.duration],
    ['Average salary', d.avgSalary],
    ['Hiring rate', d.hiringRate],
    ['Job growth', d.jobGrowth],
    ...Object.entries(d.stats || {}).map(([key, v]) => [
      key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase()),
      v,
    ]),
  ].filter(([, v]) => v != null && v !== '');
  const incoming = currentExam().edges.filter((e) => e.to === id && e.label);
  const refs = links
    .filter((l) => /^https?:\/\//i.test(l.url))
    .map(
      (l) =>
        `<a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)}${icon('corner')}</a>`
    );
  const stateJump = ['govt_med_officer', 'govt_nursing_officer'].includes(id);
  // Keep the chosen branch when moving from the diagram to the timeline.
  if (!activeRoutes[state.route].includes(id)) {
    const route = activeRoutes.findIndex((ids) => ids.includes(id));
    if (route !== -1) state.route = route;
  }
  selectedNode = id;
  if (update) writeLocation('replace');
  present(
    `<div class="kind ${node.type}">${icon(KINDS[node.type][1])}${KINDS[node.type][0]}</div>
    <h2 id="modal-title">${esc(d.title || node.label)}</h2>
    <p>${esc(d.description)}</p>
    ${d.requirements.length ? `<h3>Requirements</h3><ul>${d.requirements.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}
    ${rows.length ? `<dl>${rows.map(([name, val]) => `<div><dt>${esc(name)}</dt><dd>${esc(val)}</dd></div>`).join('')}</dl>` : ''}
    ${incoming.length ? `<h3>Entry routes</h3><ul>${incoming.map((e) => `<li>${esc(byId(e.from).label)} · ${esc(e.label)}</li>`).join('')}</ul>` : ''}
    <div class="scores">${score('Difficulty', node.difficulty, diffLabel)}${score('Career security', node.security, secLabel)}</div>
    <p class="advisory">Scores and salaries are estimates. Check the latest official notice before applying.</p>
    ${refs.length ? `<h3>References</h3><div class="refs">${refs.join('')}</div>` : ''}
    ${stateJump ? `<button class="primary" id="view-state-med-btn" data-path="STATE_MED">Explore state pathways ${icon('arrow')}</button>` : ''}
    <button class="nav-action modal-share" data-action="share">${icon('share')}Share this step</button>`,
    el
  );
}

function showHelp(origin) {
  present(
    `<div class="kind exam">${icon('route')}After 12th</div>
    <h2 id="modal-title">How to explore a pathway</h2>
    <h3>Find a starting point</h3><p>Search for an exam, course or job with Ctrl or ⌘ + K. Use the arrow keys and Enter to pick a result.</p>
    <h3>Read the map</h3><p>Follow the arrows across the map or down the screen. Hover or focus on a stop to trace earlier steps. Select it for requirements, scores and any reference links.</p>
    <h3>Move around</h3><p>Drag to pan. Use the zoom buttons, wheel or pinch to zoom, and the fit button to see the full map. With the map focused, use the arrow keys, +, − and 0.</p>
    <h3>Follow one route</h3><p>Choose Steps for a vertical timeline. Use the route menu to explore alternatives. Share a route or an individual stop with a link.</p>
    <p class="advisory">This guide uses a saved dataset. Verify admissions, pay and eligibility with the relevant authority.</p>`,
    origin
  );
}
// Search both scopes and individual stops, with predictable keyboard selection.
let matches = [],
  cursor = -1;
function closeSearch() {
  results.hidden = true;
  matches = [];
  cursor = -1;
  input.value = '';
  input.setAttribute('aria-expanded', 'false');
  input.removeAttribute('aria-activedescendant');
  $('result-status').textContent = '';
  document.body.classList.remove('finding');
  search.querySelector('.clear').hidden = true;
}
function startSearch() {
  document.body.classList.add('finding');
  search.querySelector('.clear').hidden = false;
  if (document.activeElement !== input) input.focus();
}
function normal(v) {
  return String(v || '')
    .toLowerCase()
    .replace(/[.\s–_/-]+/g, ' ')
    .trim();
}
// Keep the results inside the visible window even when a phone keyboard opens.
function fitResults() {
  if (results.hidden) return;
  const box = input.getBoundingClientRect();
  const viewport = window.visualViewport;
  const top = box.top - (viewport?.offsetTop || 0);
  const below = (viewport?.height || innerHeight) - top - box.height;
  const above = top > below && below < 265;
  results.classList.toggle('above', above);
  results.style.maxHeight = Math.max(90, Math.min(385, (above ? top : below) - 20)) + 'px';
}
(window.visualViewport || window).addEventListener('resize', fitResults);
function runSearch() {
  const q = normal(input.value),
    words = q.split(' ');
  cursor = -1;
  matches = [];
  input.removeAttribute('aria-activedescendant');
  results.hidden = q.length < 2;
  input.setAttribute('aria-expanded', String(!results.hidden));
  if (results.hidden) {
    $('result-status').textContent = '';
    return;
  }
  const aliases = { ca: 'ca_found', pcm: '12th_sci', pcb: '12th_bio' };
  for (const key of keys) {
    const exam = EXAM_DATA[key];
    const collect = (id, label, title, desc) => {
      const names = [label, title].map(normal);
      let points = id === aliases[q] ? 200 : 0;
      if (names.includes(q)) points += 120;
      else if (names.some((t) => t.startsWith(q))) points += 70;
      else if (names.some((t) => t.includes(q))) points += 40;
      else if (words.every((w) => [...names, normal(desc)].some((t) => t.includes(w)))) points += 5;
      if (points) matches.push({ key, id, label, points });
    };
    collect(null, content[key][0], exam.label, key);
    for (const n of exam.nodes) collect(n.id, n.label, n.details.title, n.details.description);
  }
  matches.sort((a, b) => b.points - a.points);
  matches = matches.slice(0, 12);
  results.innerHTML =
    matches
      .map(
        (
          m,
          i
        ) => `<button type="button" class="sr-item" role="option" aria-selected="false" tabindex="-1" id="opt-${i}">
    ${glyph(m.key)}<span><strong>${esc(m.label)}</strong><small>${esc(m.id ? content[m.key][0] : 'Explore pathway')}</small></span>${icon('arrow')}</button>`
      )
      .join('') || '<p class="empty">No matches. Try JEE, nursing or banking.</p>';
  fitResults();
  results.scrollTop = 0;
  $('result-status').textContent = matches.length
    ? matches.length + ' search results'
    : 'No matches';
}
function pick(i) {
  const match = matches[i];
  if (!match) return;
  input.blur();
  render({ path: match.key, view: state.view }, 'push', match.id);
}
input.addEventListener('focus', startSearch);
input.addEventListener('input', runSearch);
results.addEventListener('click', (e) => {
  const choice = e.target.closest('[role=option]');
  if (choice) pick(Number(choice.id.slice(4)));
});
input.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    e.preventDefault();
    closeSearch();
    input.blur();
    return;
  }
  if (!matches.length) return;
  if (e.key === 'Enter') {
    e.preventDefault();
    pick(Math.max(0, cursor));
    return;
  }
  if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return;
  e.preventDefault();
  cursor =
    cursor < 0
      ? e.key === 'ArrowDown'
        ? 0
        : matches.length - 1
      : (cursor + (e.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length;
  [...results.children].forEach((item, i) =>
    item.setAttribute('aria-selected', String(i === cursor))
  );
  const active = results.children[cursor];
  input.setAttribute('aria-activedescendant', active.id);
  active.scrollIntoView({ block: 'nearest' });
});
search.querySelector('.clear').onclick = () => {
  closeSearch();
  input.blur();
};
document.addEventListener('focusin', (e) => {
  if (!search.contains(e.target) && document.body.classList.contains('finding')) closeSearch();
});
document.addEventListener('pointerdown', (e) => {
  if (!search.contains(e.target) && document.body.classList.contains('finding')) closeSearch();
});

function notify(text) {
  const toast = $('toast');
  clearTimeout(toastTimer);
  (modal.open ? modal : document.body).append(toast);
  toast.textContent = text;
  toast.hidden = false;
  toastTimer = setTimeout(() => {
    toast.hidden = true;
    document.body.append(toast);
  }, 2100);
}
function moveToast() {
  if (modal.contains($('toast'))) document.body.append($('toast'));
}
async function share() {
  const url = new URL(location.href);
  if (!url.searchParams.has('view')) url.searchParams.set('view', view());
  if (url.protocol === 'file:') {
    notify('Use the hosted site to share this route.');
    return;
  }
  try {
    await navigator.clipboard.writeText(url.href);
    notify(selectedNode ? 'Step link copied' : 'Route link copied');
  } catch {
    window.prompt('Copy this link', url.href);
  }
}

document.addEventListener('click', (e) => {
  const b = e.target.closest(
    '[data-gallery],[data-path],[data-scope],[data-view],[data-action],#logo-wrap'
  );
  if (!b || e.ctrlKey || e.shiftKey || e.metaKey || e.altKey) return;
  const { action, gallery, path, scope, view: mode } = b.dataset;
  if (b.id === 'logo-wrap') {
    e.preventDefault();
    render({});
    return;
  }
  if (gallery) {
    $('home-cards').classList.toggle('as-list', gallery === 'list');
    document
      .querySelectorAll('[data-gallery]')
      .forEach((el) => el.setAttribute('aria-pressed', String(el === b)));
  }
  if (path) {
    e.preventDefault();
    render({ path, view: state.view });
  }
  if (scope && scope !== state.scope) chooseScope(scope);
  if (mode && mode !== view()) {
    state.view = mode;
    drawView();
    writeLocation('replace');
  }
  switch (action) {
    case 'browse':
      $('pathways').scrollIntoView({
        behavior: reduceMotion.matches ? 'instant' : 'smooth',
      });
      break;
    case 'help':
      showHelp(b);
      break;
    case 'share':
      share();
      break;
    case 'close':
      hideDialog();
      break;
    case 'find':
      startSearch();
      break;
    case 'sidebar': {
      const open = !$('app').classList.contains('open');
      setSidebar(open);
      const focus = open
        ? $('sidebar').querySelector('[aria-current]')
        : document.querySelector('.side-open');
      focus?.focus({ preventScroll: true });
      break;
    }
  }
});
modal.addEventListener('cancel', (e) => {
  e.preventDefault();
  hideDialog();
});
modal.addEventListener('click', (e) => {
  if (e.target !== modal) return;
  const r = modal.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    hideDialog();
});
document.addEventListener('keydown', (e) => {
  if (modal.open) return;
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    startSearch();
    input.select();
  }
  if (e.key === 'Escape' && state.path && compact.matches && $('app').classList.contains('open'))
    setSidebar(false);
});
window.addEventListener('popstate', readLocation);
compact.addEventListener('change', () => setSidebar(!compact.matches && !navHidden));
mobile.addEventListener('change', () => {
  if (state.path && !state.view) drawView(selectedNode);
});
$('shortcut').textContent = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K';
buildNavigation();
if (location.protocol === 'file:') {
  $('logo-wrap').href = location.href.split(/[?#]/)[0];
  for (const a of document.querySelectorAll('#exam-links a')) a.href = '#' + a.search.slice(1);
  for (const a of document.querySelectorAll('a[data-path]')) a.href = '#path=' + a.dataset.path;
}
readLocation();
