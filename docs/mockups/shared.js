// Shared sample data and small SVG chart helpers for the Accountable mockups.
// Figures are made up. "Today" is fixed at 1 Dec 2026 so the mockups stay stable.

const TODAY = new Date('2026-12-01T12:00:00');

const STAGES = [
  { key: 'new', name: 'New', prob: 10, color: '#118AB2', open: true },
  { key: 'qualified', name: 'Qualified', prob: 25, color: '#FFC145', open: true },
  { key: 'proposal', name: 'Proposal', prob: 50, color: '#F78C6B', open: true },
  { key: 'negotiation', name: 'Negotiation', prob: 75, color: '#6A8993', open: true },
  { key: 'won', name: 'Won', prob: 100, color: '#06D6A0', open: false },
  { key: 'lost', name: 'Lost', prob: 0, color: '#EF476F', open: false },
];

const DEALS = [
  // New
  { name: 'Warehouse sensors pilot', org: 'Brightline Logistics', contact: 'Priya Shah', stage: 'new', value: 24000, close: '2027-01-20' },
  { name: 'Fleet tracking rollout', org: 'Copperfield Haulage', contact: 'Dan Okafor', stage: 'new', value: 48000, close: '2027-02-28' },
  { name: 'Website rebuild', org: 'Marlow & Finch Legal', contact: 'Helen Marlow', stage: 'new', value: 18000, close: '2026-11-20' },
  { name: 'Annual support renewal', org: 'Halden Dental Group', contact: 'Tom Reyes', stage: 'new', value: 12500, close: '2027-02-05' },
  { name: 'Training workshops', org: 'Northgate Academy', contact: 'Grace Liu', stage: 'new', value: 9500, close: '2027-01-15' },
  // Qualified
  { name: 'Cold storage expansion', org: 'Brightline Logistics', contact: 'Priya Shah', stage: 'qualified', value: 62000, close: '2027-01-31' },
  { name: 'Solar install, phase 2', org: 'Greenacre Energy', contact: 'Owen Hart', stage: 'qualified', value: 56000, close: '2027-03-10' },
  { name: 'Inventory system', org: 'Tallow & Wick Retail', contact: 'Maya Brooks', stage: 'qualified', value: 41500, close: '2026-11-25' },
  { name: 'Patient portal', org: 'Halden Dental Group', contact: 'Tom Reyes', stage: 'qualified', value: 35000, close: '2026-12-18' },
  { name: 'Data migration', org: 'Pemberton Insurance', contact: 'Ali Hassan', stage: 'qualified', value: 20000, close: '2027-01-08' },
  // Proposal
  { name: 'ERP integration', org: 'Copperfield Haulage', contact: 'Dan Okafor', stage: 'proposal', value: 88000, prob: 60, close: '2026-12-20' },
  { name: 'Managed IT contract', org: 'Marlow & Finch Legal', contact: 'Helen Marlow', stage: 'proposal', value: 54000, close: '2027-01-12' },
  { name: 'Clinic network refresh', org: 'Halden Dental Group', contact: 'Tom Reyes', stage: 'proposal', value: 46000, close: '2026-11-28' },
  { name: 'Campus Wi-Fi', org: 'Northgate Academy', contact: 'Grace Liu', stage: 'proposal', value: 42000, close: '2027-02-14' },
  { name: 'Claims dashboard', org: 'Pemberton Insurance', contact: 'Ali Hassan', stage: 'proposal', value: 38000, close: '2026-12-31' },
  // Negotiation
  { name: 'Three-year platform license', org: 'Greenacre Energy', contact: 'Owen Hart', stage: 'negotiation', value: 96000, close: '2026-12-15' },
  { name: 'Route optimization', org: 'Brightline Logistics', contact: 'Priya Shah', stage: 'negotiation', value: 72000, close: '2026-12-10' },
  { name: 'Store analytics', org: 'Tallow & Wick Retail', contact: 'Maya Brooks', stage: 'negotiation', value: 35000, close: '2026-12-22' },
  { name: 'Security audit', org: 'Pemberton Insurance', contact: 'Ali Hassan', stage: 'negotiation', value: 28000, close: '2026-11-18' },
  // Won
  { name: 'Backup service', org: 'Northgate Academy', contact: 'Grace Liu', stage: 'won', value: 14000, close: '2026-12-01' },
  { name: 'Payroll setup', org: 'Juniper Street Bakery', contact: 'Sam Patel', stage: 'won', value: 17000, close: '2026-12-01' },
  { name: 'Fleet telematics', org: 'Copperfield Haulage', contact: 'Dan Okafor', stage: 'won', value: 52000, close: '2026-11-24' },
  { name: 'Annual license', org: 'Greenacre Energy', contact: 'Owen Hart', stage: 'won', value: 36000, close: '2026-11-12' },
  // Lost
  { name: 'Office move IT', org: 'Marlow & Finch Legal', contact: 'Helen Marlow', stage: 'lost', value: 22000, close: '2026-11-20' },
  { name: 'Loyalty app', org: 'Tallow & Wick Retail', contact: 'Maya Brooks', stage: 'lost', value: 30000, close: '2026-10-30' },
];
DEALS.forEach((d) => {
  const s = STAGES.find((x) => x.key === d.stage);
  if (d.prob == null) d.prob = s.prob;
  d.late = s.open && new Date(d.close) < TODAY;
});

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WON_REVENUE = [42000, 38000, 55000, 61000, 47000, 72000, 68000, 81000, 76000, 94000, 88000, 31000];
const WON_COUNT = [3, 2, 4, 4, 3, 5, 4, 6, 5, 6, 5, 2];

// Total value of deals that reached each stage or a later one, New to Won.
const FUNNEL = [
  { stage: 'New', value: 2140000 },
  { stage: 'Qualified', value: 1620000 },
  { stage: 'Proposal', value: 1180000 },
  { stage: 'Negotiation', value: 905000 },
  { stage: 'Won', value: 753000 },
];

const FOLLOW_UPS = [
  { group: 'Overdue', type: 'email', text: 'Send revised quote', record: 'Security audit', due: '2026-11-26' },
  { group: 'Overdue', type: 'call', text: 'Call about budget sign-off', record: 'Inventory system', due: '2026-11-27' },
  { group: 'Overdue', type: 'email', text: 'Chase signed contract', record: 'Route optimization', due: '2026-11-30' },
  { group: 'Today', type: 'call', text: 'Follow up on the demo', record: 'Patient portal', due: '2026-12-01' },
  { group: 'Today', type: 'email', text: 'Send case studies', record: 'Campus Wi-Fi', due: '2026-12-01' },
  { group: 'Coming up', type: 'call', text: 'Check in after the trial', record: 'Warehouse sensors pilot', due: '2026-12-03' },
  { group: 'Coming up', type: 'note', text: 'Prepare proposal outline', record: 'Fleet tracking rollout', due: '2026-12-04' },
  { group: 'Coming up', type: 'email', text: 'Renewal reminder', record: 'Annual support renewal', due: '2026-12-08' },
];

const RECENT = [
  { type: 'stage', from: 'Negotiation', to: 'Won', record: 'Backup service', when: '2 hours ago' },
  { type: 'stage', from: 'Negotiation', to: 'Won', record: 'Payroll setup', when: '3 hours ago' },
  { type: 'call', text: 'Agreed final terms with Priya Shah', record: 'Route optimization', when: 'Today, 9:40' },
  { type: 'email', text: 'Sent revised proposal', record: 'ERP integration', when: 'Yesterday' },
  { type: 'note', text: 'Board meets 10 Dec to approve the budget', record: 'Three-year platform license', when: 'Yesterday' },
  { type: 'stage', from: 'Qualified', to: 'Proposal', record: 'Campus Wi-Fi', when: '28 Nov' },
  { type: 'call', text: 'Intro call with Dan Okafor', record: 'Fleet tracking rollout', when: '27 Nov' },
];

// ---------- figures ----------
const openDeals = DEALS.filter((d) => STAGES.find((s) => s.key === d.stage).open);
const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);
const FIG = {
  openValue: sum(openDeals, (d) => d.value),
  expected: sum(openDeals, (d) => (d.value * d.prob) / 100),
  openCount: openDeals.length,
  wonThisMonth: WON_REVENUE[11],
  wonThisMonthCount: WON_COUNT[11],
  overdue: FOLLOW_UPS.filter((f) => f.group === 'Overdue').length,
  lateCount: openDeals.filter((d) => d.late).length,
};
function stageTotals(key) {
  const ds = DEALS.filter((d) => d.stage === key);
  return { count: ds.length, value: sum(ds, (d) => d.value), expected: sum(ds, (d) => (d.value * d.prob) / 100) };
}

// ---------- formatting ----------
const usd = (n) => '$' + Math.round(n).toLocaleString('en-US');
const usdShort = (n) => (n >= 1e6 ? '$' + (n / 1e6).toFixed(n % 1e6 ? 1 : 0) + 'M' : n >= 1000 ? '$' + Math.round(n / 1000) + 'K' : '$' + n);
const shortDate = (iso) => {
  const d = new Date(iso + 'T12:00:00');
  return d.getDate() + ' ' + MONTHS[d.getMonth()];
};
const daysBetween = (iso) => Math.round((new Date(iso + 'T12:00:00') - TODAY) / 864e5);
function dueLabel(iso) {
  const n = daysBetween(iso);
  if (n < 0) return Math.abs(n) + (n === -1 ? ' day' : ' days') + ' overdue';
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  return shortDate(iso);
}

// ---------- icons (Lucide-style, stroke) ----------
const ICON_PATHS = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  pipeline: '<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="11" rx="1.5"/><rect x="17" y="4" width="4" height="7" rx="1.5"/>',
  deals: '<path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  contacts: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 9M22 21a7 7 0 0 0-4-6.3"/>',
  orgs: '<path d="M3 21h18M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M15 9h4a2 2 0 0 1 2 2v10M9 7h2M9 11h2M9 15h2"/>',
  call: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
  email: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  note: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  stage: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  more: '<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>',
  filter: '<path d="M3 5h18M6 12h12M10 19h4"/>',
};
const icon = (name, size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name]}</svg>`;
const initials = (name) => name.split(' ').map((p) => p[0]).join('').slice(0, 2);

// ---------- tooltip ----------
let tipEl;
function tip(evt, html) {
  if (!tipEl) {
    tipEl = document.createElement('div');
    tipEl.className = 'chart-tip';
    Object.assign(tipEl.style, {
      position: 'fixed', pointerEvents: 'none', background: '#073B4C', color: '#fff', font: '500 12px/1.4 "Instrument Sans", sans-serif',
      padding: '8px 10px', borderRadius: '8px', boxShadow: '0 6px 20px rgba(7,59,76,.25)', zIndex: 50, display: 'none',
    });
    document.body.appendChild(tipEl);
  }
  if (!html) { tipEl.style.display = 'none'; return; }
  tipEl.innerHTML = html;
  tipEl.style.display = 'block';
  tipEl.style.left = evt.clientX + 14 + 'px';
  tipEl.style.top = evt.clientY - 10 + 'px';
}

// ---------- charts ----------
const INK = '#073B4C';
const MUTED = 'rgba(7,59,76,.62)';
const GRID = 'rgba(7,59,76,.08)';

function niceMax(v, steps = 4) {
  const raw = v / steps, p = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * p).find((s) => s >= raw);
  return step * steps;
}

// Line chart with an area fade. opts: values, labels, color, height, fmt
function lineChart(el, o) {
  const W = el.clientWidth, H = o.height || 240, m = { t: 16, r: 16, b: 28, l: 52 };
  const max = niceMax(Math.max(...o.values));
  const x = (i) => m.l + (i * (W - m.l - m.r)) / (o.values.length - 1);
  const y = (v) => m.t + (1 - v / max) * (H - m.t - m.b);
  const id = 'g' + Math.random().toString(36).slice(2, 7);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  const pts = o.values.map((v, i) => `${x(i)},${y(v)}`).join(' ');
  let s = `<svg width="${W}" height="${H}" role="img" aria-label="${o.label || ''}">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${o.color}" stop-opacity=".28"/><stop offset="1" stop-color="${o.color}" stop-opacity="0"/></linearGradient></defs>`;
  ticks.forEach((t) => {
    s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(t)}" y2="${y(t)}" stroke="${GRID}"/>`;
    s += `<text x="${m.l - 10}" y="${y(t) + 4}" text-anchor="end" font-size="11" fill="${MUTED}" font-family="JetBrains Mono">${usdShort(t)}</text>`;
  });
  o.labels.forEach((l, i) => (s += `<text x="${x(i)}" y="${H - 8}" text-anchor="middle" font-size="11" fill="${MUTED}">${l}</text>`));
  s += `<polygon points="${m.l},${y(0)} ${pts} ${x(o.values.length - 1)},${y(0)}" fill="url(#${id})"/>`;
  s += `<polyline points="${pts}" fill="none" stroke="${o.colorLine || o.color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
  const li = o.values.length - 1;
  s += `<circle cx="${x(li)}" cy="${y(o.values[li])}" r="5" fill="${o.colorLine || o.color}" stroke="#fff" stroke-width="2"/>`;
  s += `<line class="xh" x1="0" x2="0" y1="${m.t}" y2="${H - m.b}" stroke="${INK}" stroke-opacity=".25" stroke-dasharray="3 3" style="display:none"/>`;
  s += `<circle class="xd" r="5" fill="${o.colorLine || o.color}" stroke="#fff" stroke-width="2" style="display:none"/>`;
  s += `<rect x="${m.l}" y="${m.t}" width="${W - m.l - m.r}" height="${H - m.t - m.b}" fill="transparent" class="hit"/></svg>`;
  el.innerHTML = s;
  const svg = el.querySelector('svg'), xh = svg.querySelector('.xh'), xd = svg.querySelector('.xd');
  svg.querySelector('.hit').addEventListener('mousemove', (e) => {
    const r = svg.getBoundingClientRect();
    const i = Math.max(0, Math.min(li, Math.round(((e.clientX - r.left - m.l) / (W - m.l - m.r)) * li)));
    xh.setAttribute('x1', x(i)); xh.setAttribute('x2', x(i)); xh.style.display = '';
    xd.setAttribute('cx', x(i)); xd.setAttribute('cy', y(o.values[i])); xd.style.display = '';
    tip(e, `<b>${o.tipLabels ? o.tipLabels[i] : o.labels[i]}</b><br>${o.fmt(o.values[i])}${o.extra ? '<br>' + o.extra(i) : ''}`);
  });
  svg.querySelector('.hit').addEventListener('mouseleave', () => { xh.style.display = 'none'; xd.style.display = 'none'; tip(null); });
}

// Vertical bar chart. opts: values, labels, color, height, fmt, highlightLast
function barChart(el, o) {
  const W = el.clientWidth, H = o.height || 240, m = { t: 16, r: 8, b: 28, l: 28 };
  const max = niceMax(Math.max(...o.values), 3);
  const n = o.values.length, slot = (W - m.l - m.r) / n, bw = Math.min(28, slot * 0.62);
  const y = (v) => m.t + (1 - v / max) * (H - m.t - m.b);
  let s = `<svg width="${W}" height="${H}" role="img" aria-label="${o.label || ''}">`;
  [0, max / 3, (2 * max) / 3, max].forEach((t) => {
    s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(t)}" y2="${y(t)}" stroke="${GRID}"/>`;
    s += `<text x="${m.l - 8}" y="${y(t) + 4}" text-anchor="end" font-size="11" fill="${MUTED}" font-family="JetBrains Mono">${t}</text>`;
  });
  o.values.forEach((v, i) => {
    const cx = m.l + slot * i + slot / 2, top = y(v), h = y(0) - top;
    const fill = o.dimPast && i < n - 1 ? o.dimColor : o.color;
    s += `<path d="M${cx - bw / 2},${y(0)} v${-(h - 4)} q0,-4 4,-4 h${bw - 8} q4,0 4,4 v${h - 4} z" fill="${fill}" data-i="${i}" class="bar"/>`;
    s += `<rect x="${cx - slot / 2}" y="${m.t}" width="${slot}" height="${H - m.t - m.b}" fill="transparent" data-i="${i}" class="bhit"/>`;
    s += `<text x="${cx}" y="${H - 8}" text-anchor="middle" font-size="11" fill="${MUTED}">${o.labels[i]}</text>`;
  });
  s += '</svg>';
  el.innerHTML = s;
  el.querySelectorAll('.bhit').forEach((r) => {
    r.addEventListener('mousemove', (e) => { const i = +r.dataset.i; tip(e, `<b>${o.tipLabels ? o.tipLabels[i] : o.labels[i]}</b><br>${o.fmt(o.values[i])}`); });
    r.addEventListener('mouseleave', () => tip(null));
  });
}

// Small sparkline, no axes.
function sparkline(values, color, w = 96, h = 32) {
  const max = Math.max(...values), min = Math.min(...values);
  const x = (i) => 2 + (i * (w - 4)) / (values.length - 1);
  const y = (v) => 3 + (1 - (v - min) / (max - min || 1)) * (h - 6);
  const pts = values.map((v, i) => `${x(i)},${y(v)}`).join(' ');
  return `<svg width="${w}" height="${h}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${x(values.length - 1)}" cy="${y(values[values.length - 1])}" r="3" fill="${color}"/></svg>`;
}

const MONTH_LABELS_12 = MONTHS.map((m, i) => (i === 0 ? m + ' 26' : m));
const MONTH_TIPS = MONTHS.map((m) => m + ' 2026');
