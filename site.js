// The file viewer: a section of health.json on the left, that screen on the chosen device on the right
const SCREENS = {
  today: ['Today', 'the latest readings, and what to keep an eye on'],
  trends: ['Trends', 'every measurement over time'],
  meds: ['Meds', 'what you take, when, and why'],
  labs: ['Labs', 'each test against its normal range'],
  care: ['Care team', 'visits, phone numbers and addresses'],
};
const DEVICES = { mac: ['the Mac app', 1680, 1200], phone: ['an iPhone', 720, 1565], pad: ['an iPad', 1100, 1597], web: ['the web app', 1500, 938] };
const keys = document.querySelectorAll('.file button'), devices = document.querySelectorAll('.view .seg button');
const stage = document.querySelector('.stage'), cap = document.querySelector('.cap');
let screen = 'today', device = innerWidth < 860 ? 'phone' : 'mac';

function show() {
  const [name, what] = SCREENS[screen], [on, w, h] = DEVICES[device], src = m => `img/${device}-${screen}-${m}.webp`;
  for (const b of keys) b.setAttribute('aria-pressed', b.dataset.screen === screen);
  for (const b of devices) b.setAttribute('aria-pressed', b.dataset.device === device);
  stage.innerHTML = `<div class="frame ${device === 'web' ? 'browser' : device}">${device === 'web' ? '<div class="bar"><i></i><i></i><i></i><span>127.0.0.1:8765</span></div>' : ''}
    <picture><source media="(prefers-color-scheme:dark)" srcset="${src('dark')}"><img src="${src('light')}" width="${w}" height="${h}" alt="${name} on ${on}: ${what}"></picture></div>`;
  cap.innerHTML = `<b>${name}</b> on ${on}: ${what}.`;
}
for (const b of keys) b.onclick = () => { screen = b.dataset.screen; show(); };
for (const b of devices) b.onclick = () => { device = b.dataset.device; show(); };
show();

// The graph: four years of made-up resting heart rates
const DAY = 864e5, END = Date.UTC(2026, 11, 30), N = 1460, RANGES = { '1W': 7, '1M': 30, '3M': 91, '6M': 182, '1Y': 365, '3Y': 1096, All: N };
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - .5;
let drift = 0;
const daily = Array.from({ length: N }, (_, i) => {
  drift = drift * .93 + rnd() * 1.6;
  return { t: END - (N - 1 - i) * DAY, v: 69 - 9.5 * (i / N) ** .8 + 1.8 * Math.sin(i / 58) + drift + rnd() * 2.6 };
});
const weekly = []; for (let i = N % 7; i < N; i += 7) { const w = daily.slice(i, i + 7); weekly.push({ t: w[3].t, v: w.reduce((a, p) => a + p.v, 0) / 7 }); }
const plot = document.querySelector('#plot'), read = document.querySelector('.read'), ranges = document.querySelectorAll('.card .seg button');
const fmt = (t, o) => new Date(t).toLocaleDateString('en-US', { timeZone: 'UTC', ...o });
let days = 365, view = null, at = null, frame = 0;
const series = () => days > 182 ? weekly : daily;
const target = () => { const t0 = END - (days - 1) * DAY, vs = series().filter(p => p.t >= t0).map(p => p.v); return { t0, lo: Math.floor((Math.min(...vs) - 1) / 2) * 2, hi: Math.ceil((Math.max(...vs) + 1) / 2) * 2 }; };

function draw() {
  const W = plot.clientWidth, H = plot.clientHeight, L = 34, B = 30, R = 8, T = 8, { t0, lo, hi } = view;
  const x = t => L + (t - t0) / (END - t0) * (W - L - R), y = v => T + (hi - v) / (hi - lo) * (H - T - B);
  const pts = series().filter(p => p.t >= t0 - 8 * DAY), d = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)} ${y(p.v).toFixed(1)}`).join('');
  const step = hi - lo > 14 ? 5 : 2; let s = '<defs><clipPath id="c"><rect x="' + L + '" y="0" width="' + (W - L + 2) + '" height="' + H + '"/></clipPath></defs>';
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) s += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L - 8}" y="${y(v) + 5}" text-anchor="end">${v}</text>`;
  const n = W < 560 ? 3 : 5, o = days <= 91 ? { month: 'short', day: 'numeric' } : { month: 'short', year: 'numeric' };
  for (let i = 0; i < n; i++) { const t = t0 + (END - t0) * i / (n - 1); s += `<text x="${x(t)}" y="${H - 4}" text-anchor="${i ? i === n - 1 ? 'end' : 'middle' : 'start'}">${fmt(t, o)}</text>`; }
  s += `<path d="${d}" fill="none" stroke="var(--hr)" stroke-width="2" stroke-linejoin="round" clip-path="url(#c)"/>`;
  if (days <= 30) s += pts.filter(p => p.t >= t0).map(p => `<circle cx="${x(p.t)}" cy="${y(p.v)}" r="4" fill="var(--hr)"/>`).join('');
  if (at) s += `<line x1="${x(at.t)}" x2="${x(at.t)}" y1="${T}" y2="${H - B}" stroke="var(--muted)"/><circle cx="${x(at.t)}" cy="${y(at.v)}" r="6" fill="var(--hr)" stroke="var(--panel)" stroke-width="2"/>`;
  plot.innerHTML = `<svg aria-hidden="true">${s}</svg>`;
  const inView = series().filter(p => p.t >= END - (days - 1) * DAY), avg = inView.reduce((a, p) => a + p.v, 0) / inView.length;
  read.textContent = at ? `${Math.round(at.v)} bpm, ${days > 182 ? 'week of ' : ''}${fmt(at.t, { month: 'short', day: 'numeric', year: 'numeric' })}` : `Average ${Math.round(avg)} bpm${days > 182 ? ', shown by week' : ''}`;
}
function zoom(d) {
  days = d; at = null; for (const b of ranges) b.setAttribute('aria-pressed', RANGES[b.textContent] === d);
  const from = view, to = target(), begin = performance.now(); cancelAnimationFrame(frame);
  if (!from || matchMedia('(prefers-reduced-motion:reduce)').matches) { view = to; return draw(); }
  const tick = now => {
    const k = Math.min(1, (now - begin) / 450), e = 1 - (1 - k) ** 3, mix = (a, b) => a + (b - a) * e;
    view = { t0: END - Math.exp(mix(Math.log(END - from.t0), Math.log(END - to.t0))), lo: mix(from.lo, to.lo), hi: mix(from.hi, to.hi) };
    if (k === 1) view = to; else frame = requestAnimationFrame(tick); draw();
  }; frame = requestAnimationFrame(tick);
}
for (const b of ranges) b.onclick = () => zoom(RANGES[b.textContent]);
const visible = () => series().filter(p => p.t >= view.t0);
plot.onpointermove = plot.onpointerdown = e => {
  const r = plot.getBoundingClientRect(), t = view.t0 + (e.clientX - r.left - 34) / (r.width - 42) * (END - view.t0);
  at = visible().reduce((a, p) => Math.abs(p.t - t) < Math.abs(a.t - t) ? p : a); draw();
};
plot.onpointerleave = () => { at = null; draw(); };
plot.onkeydown = e => {
  const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!move) return; e.preventDefault();
  const ps = visible(), i = at ? ps.findIndex(p => p.t === at.t) + move : ps.length - 1; at = ps[Math.max(0, Math.min(ps.length - 1, i))]; draw();
};
plot.onblur = plot.onpointerleave;
zoom(365); addEventListener('resize', () => draw());
