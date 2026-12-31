// A scope is a view of the source graph, never a separate copy of its records.
const STATE_NAMES = {
  ap: 'Andhra Pradesh',
  ar: 'Arunachal Pradesh',
  as: 'Assam',
  bh: 'Bihar',
  cg: 'Chhattisgarh',
  gj: 'Gujarat',
  hr: 'Haryana',
  jh: 'Jharkhand',
  ka: 'Karnataka',
  kl: 'Kerala',
  mp: 'Madhya Pradesh',
  mh: 'Maharashtra',
  od: 'Odisha',
  pb: 'Punjab',
  rj: 'Rajasthan',
  tn: 'Tamil Nadu',
  ts: 'Telangana',
  up: 'Uttar Pradesh',
  uk: 'Uttarakhand',
  wb: 'West Bengal',
};

function neighbours(edges, reverse = false) {
  const table = new Map();
  for (const edge of edges) {
    const [a, b] = reverse ? [edge.to, edge.from] : [edge.from, edge.to];
    if (!table.has(a)) table.set(a, []);
    table.get(a).push(b);
  }
  return table;
}

function reachable(start, links) {
  const seen = new Set(),
    queue = [...start];
  while (queue.length) {
    const id = queue.pop();
    if (seen.has(id)) continue;
    seen.add(id);
    queue.push(...(links.get(id) || []));
  }
  return seen;
}

function scopesFor(key) {
  const { nodes, edges } = EXAM_DATA[key];
  const next = neighbours(edges),
    prev = neighbours(edges, true);
  const scopes = [];
  function add(id, label, ids) {
    const matches = nodes.filter((n) => ids.has(n.id));
    if (!matches.length) return;
    scopes.push({
      id,
      label,
      nodes: matches,
      edges: edges.filter((e) => ids.has(e.from) && ids.has(e.to)),
    });
  }
  function from(id, label, ...starts) {
    const ids = reachable(starts, next);
    for (const k of reachable(starts, prev)) ids.add(k);
    add(id, label, ids);
  }
  if (key === 'JEE') {
    add('degree', 'To B.Tech', reachable(['btech_degree'], prev));
    add('beyond', 'After B.Tech', reachable(['btech_degree'], next));
  }
  if (key === 'NEET') {
    from('medicine', 'Medical colleges', '12th_bio');
    from('doctor', 'Medical officers', '12th_pcb_doc');
    from('nursing', 'Nursing', '12th_pcb_nurse');
  }
  if (key === 'GRAD_CAREERS') {
    from('upsc', 'Civil services', 'upsc_prelims');
    from('ssc', 'SSC', 'ssc_cgl', 'ssc_chsl');
    from('bank', 'Banking', 'bank_po', 'rbi_grade_b');
    from('mba', 'MBA', 'cat_exam');
    from('finance', 'Finance', 'cfa_level1');
  }
  if (key === 'AFTER_12TH') {
    from('cuet', 'University admissions', 'cuet_ug');
    from('ca', 'Chartered accountancy', 'ca_foundation');
    from('nda', 'Defence', 'nda_exam');
    from('hotel', 'Hotel management', 'nchmct_jee');
  }
  if (key === 'ABROAD') {
    from('undergrad', 'Undergraduate study', '12th_entry_abroad');
    from('postgrad', 'Postgraduate study', 'grad_entry_abroad');
    from('ielts', 'IELTS routes', 'grad_12th_ielts');
  }
  if (key.startsWith('STATE_')) {
    const groups = new Map();
    for (const node of nodes.filter((n) => !prev.has(n.id))) {
      const state = node.id === 'grad_12th_cpct' ? 'mp' : node.id.split('_').at(-1);
      if (!groups.has(state)) groups.set(state, []);
      groups.get(state).push(node.id);
    }
    for (const [code, roots] of groups) from(code, STATE_NAMES[code] || code.toUpperCase(), ...roots);
    scopes.sort((a, b) => a.label.localeCompare(b.label));
  }
  scopes.push({
    id: 'all',
    label: key.startsWith('STATE_') ? 'All states' : 'Full pathway',
    nodes,
    edges,
  });
  return scopes;
}

// Enumerate the actual start-to-finish routes for the vertical Steps view.
function routesFor({ nodes, edges }) {
  const next = neighbours(edges),
    prev = neighbours(edges, true);
  const routes = [];
  function walk(id, route) {
    if (route.includes(id)) return;
    const path = [...route, id];
    if (!next.has(id)) routes.push(path);
    else for (const child of next.get(id)) walk(child, path);
  }
  for (const n of nodes) if (!prev.has(n.id)) walk(n.id, []);
  return routes;
}

// Longest-path ranks put every exam before its outcomes. Reserve a slot in
// intermediate columns for long links, so they never run through a stop.
function computeLayout({ nodes, edges }, size) {
  const parents = neighbours(edges, true);
  const rank = new Map();
  function depth(id) {
    if (!rank.has(id)) rank.set(id, Math.max(-1, ...(parents.get(id) || []).map(depth)) + 1);
    return rank.get(id);
  }
  const cols = [];
  nodes.forEach((n) => (cols[depth(n.id)] ||= []).push(n.id));
  const segments = edges.map((e, index) => {
    const path = [e.from];
    for (let col = depth(e.from) + 1; col < depth(e.to); col++) {
      const via = 'via:' + index + ':' + col;
      cols[col].push(via);
      path.push(via);
    }
    path.push(e.to);
    return { ...e, path };
  });
  const rows = Math.max(...cols.map((col) => col.length));
  if (size.w < 810) {
    // Reflow to a top-to-bottom diagram on narrow screens. The largest
    // graphs can still be panned without forcing the text to fit in one frame.
    const slot = rows === 3 && size.w < 366 ? Math.max(97, size.w / 3) : 122;
    const width = Math.max(slot * rows, Math.min(740, size.w));
    const height = Math.max(102 * cols.length + 58, Math.min(660, size.h));
    const points = new Map();
    const step = (height - 58) / cols.length;
    cols.forEach((col, i) => {
      const gap = Math.min(215, width / col.length);
      col.forEach((id, j) =>
        points.set(id, {
          x: width / 2 + gap * (j - (col.length - 1) / 2),
          y: step * (i + 0.5),
          labelWidth: Math.min(204, gap - (gap < 120 ? 6 : 10)),
        })
      );
    });
    return { width, height, points, segments, vertical: true };
  }
  const width = Math.max(194 * cols.length, Math.min(1150, size.w));
  const height = Math.max(146 * rows + 78, Math.min(700, size.h));
  const points = new Map();
  const rowGap = Math.min(176, (height - 78) / rows);
  cols.forEach((col, i) => {
    col.forEach((id, j) =>
      points.set(id, {
        x: 100 + (i * (width - 200)) / Math.max(1, cols.length - 1),
        y: height / 2 - 24 + (j - (col.length - 1) / 2) * rowGap,
      })
    );
  });
  // Emphasise the three parallel options in the engineering overview.
  if (nodes.length === 7 && points.has('btech_degree') && points.has('iit')) {
    const mid = height / 2 - 22,
      gap = Math.min(166, (height - 136) / 2);
    const xr = (t) => 100 + (width - 200) * t;
    points.set('12th_sci', { x: xr(0), y: mid });
    points.set('jee_mains', { x: xr(0.22), y: mid });
    points.set('jee_advanced', { x: xr(0.45), y: mid - gap });
    points.set('iit', { x: xr(0.73), y: mid - gap });
    points.set('nit', { x: xr(0.59), y: mid });
    points.set('private_college', { x: xr(0.59), y: mid + gap });
    points.set('btech_degree', { x: xr(1), y: mid });
    segments.forEach((e) => (e.path = [e.from, e.to]));
  }
  return { width, height, points, segments };
}
