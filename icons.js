// One consistent, local icon set. All controls carry their own accessible names.
const ICONS = {
  search: '<circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5"/>',
  route:
    '<circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="6" r="2.5"/><path d="M7.5 18H17a3 3 0 0 0 0-6H7a3 3 0 0 1 0-6h9.5"/>',
  help: '<circle cx="12" cy="12" r="9.3"/><path d="M9.3 9a2.8 2.8 0 1 1 4.2 2.45c-1.05.65-1.5 1.05-1.5 2.05m0 3.1v.1"/>',
  info: '<circle cx="12" cy="12" r="9.2"/><path d="M12 11v5m0-9v.25"/>',
  share:
    '<circle cx="6" cy="12" r="2.8"/><circle cx="18" cy="5" r="2.8"/><circle cx="18" cy="19" r="2.8"/><path d="m8.5 10.6 7-4.2m-7 7.1 7 4.1"/>',
  moon: '<path d="M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  list: '<path d="M8 5.5h13M8 12h13M8 18.5h13M3 5.5h.4M3 12h.4M3 18.5h.4" stroke-width="2.2"/>',
  panel: '<rect x="2.5" y="4" width="19" height="16" rx="2.5"/><path d="M9 4v16"/>',
  minus: '<path d="M5 12h14"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  fit: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  x: '<path d="m5 5 14 14m0-14L5 19"/>',
  corner: '<path d="M6 18 18 6M6 6h12v12"/>',
  arrow: '<path d="M3 12h17m-7-7 7 7-7 7"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  down: '<path d="m5 9 7 7 7-7"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6.5V12l3.5 2"/>',
  pin: '<circle cx="12" cy="10" r="2.7"/><path d="M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 0 1 14 0Z"/>',
  book: '<path d="M12 6v14c-3-2-6-2.5-10-2V4c4-.5 7 0 10 2 3-2 6-2.5 10-2v14c-4-.5-7 0-10 2Z"/>',
  college: '<path d="m2 8 10-6 10 6H2Zm3 3v7m5-7v7m4-7v7m5-7v7M2 21h20"/>',
  cap: '<path d="m1.5 9 10.5-5 10.5 5-10.5 5L1.5 9Zm4 2v6c4 3 9 3 13 0v-6m4-2v7"/>',
  exam: '<path d="M15 5h2q2 0 2 2v12q0 2-2 2H6q-2 0-2-2V7q0-2 2-2h2m0 7h7m-7 4h4"/><rect x="8" y="2" width="7" height="5" rx="1.5"/>',
  case: '<rect x="2" y="7" width="20" height="14" rx="2.3"/><path d="M8 7V5q0-2 2-2h4q2 0 2 2v2M2 12q10 4 20 0m-10 1v3"/>',
  engineering:
    '<path d="M9 7.1 5.3 15m9.7-7.9 4 8.9M4.3 17.5 2.7 21m17-3.5 1.6 3.5M4 11a10.4 10.4 0 0 0 16 0M12 2v1"/><circle cx="12" cy="6" r="3"/>',
  medical:
    '<path d="M5 3H3v5a5 5 0 0 0 10 0V3h-2M8 13v2a5.5 5.5 0 1 0 11 0v-2"/><circle cx="19" cy="10" r="2.5"/>',
  launch:
    '<path d="M8 15 6 13C9 7 14 3 21 3c0 7-4 12-10 15l-3-3Zm2-7H6l-4 5h4m10 1v4l-5 4v-4M6 17l-3 4 4-1 1-1"/><circle cx="15.5" cy="8.5" r="1.7"/>',
  train:
    '<rect x="4" y="2" width="16" height="16" rx="4"/><path d="M4 11h16M4 6h16m-8 0v5m-4 3h.5m7 0h.5M8 18l-3 4m11-4 3 4M7 20h10"/>',
  globe:
    '<circle cx="12" cy="12" r="9.7"/><ellipse cx="12" cy="12" rx="4.4" ry="9.7"/><path d="M2.3 12h19.4"/>',
  office: '<path d="M2 21h20M4 21V4h10v17m0-13h6v13M8 8h2m-2 4h2m-2 4h2m7-4h.1M17 16h.1"/>',
  health: '<path d="M3 21h18M5 21V4q0-1 1-1h12q1 0 1 1v17M9 21v-5h6v5M9 9h6m-3-3v6"/>',
  compass: '<circle cx="12" cy="12" r="9.5"/><path d="m9.5 9.5 7.7-2.7-2.7 7.7-7.7 2.7Z"/>',
};
function icon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ICONS.route}</svg>`;
}
document.querySelectorAll('[data-icon]').forEach((el) => (el.outerHTML = icon(el.dataset.icon)));
