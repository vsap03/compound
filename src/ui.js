/* ================= Compound · shared UI ================= */
const ICONS = {
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
  book: '<path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5z"/><path d="M12 6.5v13"/>',
  star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9 6.8 19.6l1-5.8-4.3-4.1 5.9-.9z"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  column: '<path d="M5 20.5h14M6.5 17.5h11M7.5 17.5V8.5M10.5 17.5V8.5M13.5 17.5V8.5M16.5 17.5V8.5M5.5 8.5h13L12 4z"/>',
  bars: '<path d="M4 20.5h16"/><rect x="5.5" y="11" width="3" height="7" rx=".8"/><rect x="10.5" y="6" width="3" height="12" rx=".8"/><rect x="15.5" y="13.5" width="3" height="4.5" rx=".8"/>',
  building: '<rect x="4.5" y="3.5" width="15" height="17" rx="1.5"/><path d="M8.5 7.5h2M13.5 7.5h2M8.5 11h2M13.5 11h2M8.5 14.5h2M13.5 14.5h2M10.5 20.5v-3h3v3"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
  trophy: '<path d="M8 4.5h8v5a4 4 0 01-8 0z"/><path d="M8 6.5H5a3 3 0 003 4M16 6.5h3a3 3 0 01-3 4M12 13.5v3M8.5 20h7M9.5 20l.5-3.5h4l.5 3.5"/>',
  candle: '<path d="M7 3.5v3M7 15.5v5M17 6.5v4M17 18.5v2"/><rect x="5" y="6.5" width="4" height="9" rx="1"/><rect x="15" y="10.5" width="4" height="8" rx="1"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M4 4l16 16M10 6c.6-.1 1.3-.2 2-.2 6 0 9.5 6.4 9.5 6.4a17 17 0 01-2.6 3.4M6.6 7.4A16 16 0 002.5 12s3.5 6.5 9.5 6.5c1.6 0 3-.4 4.2-1"/><path d="M9.9 10a3 3 0 004.1 4.1"/>',
  dots: '<circle cx="5.5" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="18.5" cy="12" r="1.6" fill="currentColor" stroke="none"/>',
  dollar: '<path d="M12 3v18M16.5 7.5c-.6-1.6-2.3-2.5-4.5-2.5-2.6 0-4.5 1.3-4.5 3.3 0 4.9 9.5 2.4 9.5 7.4 0 2-1.9 3.3-4.8 3.3-2.4 0-4.3-1-4.9-2.8"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', bolt: '<path d="M13 2.5L5 13.5h6.5l-1 8 8-11H12z"/>',
  filter: '<path d="M4 5h16l-6.2 7.5V19l-3.6-1.8v-4.7z"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>', down: '<path d="M6 9l6 6 6-6"/>', left: '<path d="M15 6l-6 6 6 6"/>', right: '<path d="M9 6l6 6-6 6"/>',
  dleft: '<path d="M12 6l-6 6 6 6M19 6l-6 6 6 6"/>', dright: '<path d="M12 6l6 6-6 6M5 6l6 6-6 6"/>',
  upload: '<path d="M12 15.5V4M7 8.5l5-5 5 5M4.5 15v3.5a2 2 0 002 2h11a2 2 0 002-2V15"/>', download: '<path d="M12 4v11.5M7 10.5l5 5 5-5M4.5 15v3.5a2 2 0 002 2h11a2 2 0 002-2V15"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 16l-5-5-8.5 8.5"/>',
  trash: '<path d="M4.5 6.5h15M9.5 6.5V4.5h5v2M6.5 6.5l1 13h9l1-13M10 10.5v5.5M14 10.5v5.5"/>', edit: '<path d="M14.5 5.5l4 4L8 20H4v-4z"/><path d="M12.5 7.5l4 4"/>',
  check: '<path d="M4.5 12.5l5 5 10-11"/>', clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M4.2 6l2.6 1.5M17.2 16.5l2.6 1.5M4.2 18l2.6-1.5M17.2 7.5L19.8 6"/>',
  link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7L11.6 6.7"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1.4-1.4"/>',
  ext: '<path d="M14 4.5h5.5V10M19.5 4.5L11 13M17.5 14v4.5a2 2 0 01-2 2h-10a2 2 0 01-2-2v-10a2 2 0 012-2H10"/>',
  play: '<path d="M7 4.5v15l12.5-7.5z"/>', pause: '<path d="M8 5v14M16 5v14"/>', send: '<path d="M4 12l16-8-6 16-2.5-6.5z"/><path d="M11.5 13.5L20 4"/>',
  wand: '<path d="M4 20L15 9M14 4.5v2M19.5 10h-2M17.8 6.2l-1.4 1.4M10.5 6.8l1.4 1.4M17.2 12.5l-1.4-1.4"/>', flame: '<path d="M12 21c4 0 6.5-2.6 6.5-6.2 0-4.3-3.6-6.3-4.3-10.3-2.4 1.6-4 4.2-4 6.4-1.2-.6-2-1.8-2.2-3.3-1.5 1.6-2.5 3.6-2.5 6.6C5.5 18.4 8 21 12 21z"/>',
  wallet: '<path d="M4 7.5a2 2 0 012-2h11v3"/><rect x="4" y="7.5" width="16.5" height="12" rx="2"/><circle cx="16.5" cy="13.5" r="1.2"/>', shield: '<path d="M12 3.5l7.5 3v5.5c0 4.5-3.2 7.7-7.5 9-4.3-1.3-7.5-4.5-7.5-9V6.5z"/>',
  copy: '<rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2"/><path d="M15.5 8.5V5.5a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2h3"/>', pin: '<path d="M9 3.5h6l-1 5.5 3.5 3.5h-11L10 9z"/><path d="M12 12.5v8"/>',
  list: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.8" cy="6.5" r=".9"/><circle cx="4.8" cy="12" r=".9"/><circle cx="4.8" cy="17.5" r=".9"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/>', moon: '<path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/>',
  palette: '<path d="M12 3.5a8.5 8.5 0 100 17c1.1 0 1.6-.8 1.3-1.7-.4-1.2.4-2.3 1.7-2.3h2a3.5 3.5 0 003.5-3.5c0-5-3.8-9.5-8.5-9.5z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10.5" cy="7.5" r="1"/><circle cx="15" cy="8" r="1"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', up: '<path d="M7 17L17 7M9 7h8v8"/>', dn: '<path d="M7 7l10 10M17 9v8H9"/>', refresh: '<path d="M19.5 12a7.5 7.5 0 11-2.2-5.3M19.5 4.5v4h-4"/>',
  note: '<path d="M6 3.5h9l4 4v13H6z"/><path d="M14.5 3.5v4.5H19M9 12h7M9 15.5h7"/>', board: '<rect x="3.5" y="4" width="17" height="16" rx="2"/><path d="M9.5 4v16M3.5 10h6"/>',
  home: '<path d="M4 11l8-6.5 8 6.5v8.5a1 1 0 01-1 1h-4.5v-6h-5v6H5a1 1 0 01-1-1z"/>', yt: '<rect x="2.5" y="5.5" width="19" height="13" rx="3.5"/><path d="M10 9.5v5l4.5-2.5z"/>',
  chartl: '<path d="M4 4v16h16"/><path d="M7.5 15l4-5 3 3 4.5-6"/>', sliders: '<path d="M5 4v16M12 4v16M19 4v16"/><circle cx="5" cy="9" r="2"/><circle cx="12" cy="15" r="2"/><circle cx="19" cy="8" r="2"/>',
  user: '<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5c1-3.8 4-5.5 7.5-5.5s6.5 1.7 7.5 5.5"/>', cert: '<rect x="3.5" y="4.5" width="17" height="12" rx="2"/><circle cx="16" cy="16.5" r="3"/><path d="M14.5 19l-.5 2.5 2-1 2 1-.5-2.5M7 8.5h8M7 11.5h5"/>',
  brain: '<path d="M9 4.5a3 3 0 00-3 3 3 3 0 00-1.5 5.5A3 3 0 009 19.5V4.5zM15 4.5a3 3 0 013 3 3 3 0 011.5 5.5A3 3 0 0115 19.5V4.5z"/><path d="M9 4.5a3 3 0 016 0M9 19.5a3 3 0 006 0"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 018 0v2.5"/>', rotate: '<path d="M4.5 12a7.5 7.5 0 0113-5l2 2M19.5 12a7.5 7.5 0 01-13 5l-2-2M19.5 4.5v4.5H15M4.5 19.5V15H9"/>',
  news: '<rect x="3.5" y="5" width="14" height="14.5" rx="2"/><path d="M17.5 9h3v8.5a2 2 0 01-2 2h-1M7 9h7M7 12.5h7M7 16h4"/>', alert: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17.5v.01"/>', calc: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 7h7M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01M8.5 15h.01M12 15h.01M15.5 15v2.5M8.5 18h.01M12 18h.01"/>', headphones: '<path d="M4 15v-3a8 8 0 0116 0v3"/><rect x="3" y="14" width="4.5" height="6.5" rx="1.6"/><rect x="16.5" y="14" width="4.5" height="6.5" rx="1.6"/>', globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.6 3.6 5.6 3.6 8.5s-1 5.9-3.6 8.5M12 3.5C9.4 6.1 8.4 9.1 8.4 12s1 5.9 3.6 8.5"/>', quarter: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5V12h8.5"/><path d="M12 12l-6 6" opacity=".5"/>', replay: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M8 9v6M11 8v8M14 10v4M17 9.5v5"/>', rewind: '<path d="M11.5 6.5L4.5 12l7 5.5zM19.5 6.5l-7 5.5 7 5.5z"/>', stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>', layers: '<path d="M12 3.5l8.5 4.5-8.5 4.5L3.5 8z"/><path d="M3.5 12.5l8.5 4.5 8.5-4.5M3.5 16.5l8.5 4.5 8.5-4.5"/>',
};
const I = ({ n, s = 16, w = 1.8, c = '' }) => html`<svg class=${c} width=${s} height=${s} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width=${w} stroke-linecap="round" stroke-linejoin="round" dangerouslySetInnerHTML=${{ __html: ICONS[n] || '' }}></svg>`;

/* Compound mark: three nested arcs, each larger — growth on growth */
const Mark = ({ s = 28 }) => html`<svg width=${s} height=${s} viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="cmg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--fg)"/><stop offset="1" stop-color="var(--acc)"/></linearGradient></defs>
  <path class="a1" d="M16 16 m-3.5 0 a3.5 3.5 0 1 1 3.5 3.5" fill="none" stroke="url(#cmg)" stroke-width="3" stroke-linecap="round"/>
  <path class="a2" d="M16 16 m-8 0 a8 8 0 1 1 8 8" fill="none" stroke="url(#cmg)" stroke-width="3" stroke-linecap="round" opacity=".8"/>
  <path class="a3" d="M16 16 m-13 0 a13 13 0 1 1 13 13" fill="none" stroke="url(#cmg)" stroke-width="3" stroke-linecap="round" opacity=".55"/></svg>`;

function FirmLogo({ id, s = 34 }) {
  const f = firmById(id); const up = store.s.settings.firmLogos?.[id];
  return html`<span class="logo" style=${{ width: s + 'px', height: s + 'px', borderRadius: Math.round(s * .28) + 'px', background: `linear-gradient(140deg,${f.c[0]},${f.c[1]})`, fontSize: (f.mono.length > 1 ? s * .36 : s * .5) + 'px', boxShadow: `inset 0 0 0 1px rgba(255,255,255,.12)` }}>${up ? html`<img src=${up} alt=""/>` : f.mono}</span>`;
}

/* ---------- toasts ---------- */
let _toastSet = null; let _toasts = [];
function toast(msg, action) { const t = { id: uid(), msg, action }; _toasts = [..._toasts, t]; _toastSet && _toastSet(_toasts); setTimeout(() => { _toasts = _toasts.filter(x => x !== t); _toastSet && _toastSet(_toasts) }, action ? 6000 : 3200) }
function Toasts() { const [a, set] = useState([]); _toastSet = set; return html`<div class="toasts" role="status">${a.map(t => html`<div class="toast" key=${t.id}>${t.msg}${t.action && html`<button onClick=${() => { t.action.fn(); _toasts = _toasts.filter(x => x !== t); set(_toasts) }}>${t.action.label}</button>`}</div>`)}</div>` }

/* ---------- modal plumbing ---------- */
const UI = { open: () => { }, close: () => { }, go: () => { }, confirm: () => { } };
function Modal({ title, onClose, children, foot, size = '', icon }) {
  useEffect(() => { const k = e => { if (e.key === 'Escape') onClose() }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [onClose]);
  return html`<div class="ov" onMouseDown=${e => { if (e.target === e.currentTarget) onClose() }}>
    <div class=${'modal ' + size} role="dialog" aria-modal="true" aria-label=${title}>
      <div class="mh">${icon}<h2>${title}</h2><span class="sp"></span><button class="ib" onClick=${onClose} aria-label="Close"><${I} n="x"/></button></div>
      <div class="mb">${children}</div>${foot && html`<div class="mf">${foot}</div>`}
    </div></div>`;
}
function Drawer({ onClose, children, head, center }) {
  useEffect(() => { const k = e => { if (e.key === 'Escape') onClose() }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [onClose]);
  if (center) return html`<div class="ov cov" onMouseDown=${e => { if (e.target === e.currentTarget) onClose() }}><div class="cdlg" role="dialog" aria-modal="true">
    <div class="mh">${head}<span class="sp"></span><button class="ib" onClick=${onClose} aria-label="Close"><${I} n="x"/></button></div>${children}</div></div>`;
  return html`<div><div class="ov" style=${{ zIndex: 69 }} onMouseDown=${onClose}></div><aside class="drw" role="dialog" aria-modal="true">
    <div class="mh">${head}<span class="sp"></span><button class="ib" onClick=${onClose} aria-label="Close"><${I} n="x"/></button></div>${children}</aside></div>`;
}
function Confirm({ title, body, yes = 'Delete', danger = true, onYes, onClose }) {
  return html`<${Modal} title=${title} onClose=${onClose} foot=${html`<button class="btn btn-g" onClick=${onClose}>Cancel</button><button class=${'btn ' + (danger ? 'btn-d' : 'btn-w')} onClick=${() => { onYes(); onClose() }}>${yes}</button>`}><p class="mut" style=${{ margin: 0 }}>${body}</p><//>`;
}
function Lightbox({ src, onClose }) { return html`<div class="lightbox" onClick=${onClose}><img src=${src} alt="Screenshot"/></div>` }

function Menu({ open, onClose, children, style }) {
  const ref = useRef();
  useEffect(() => { if (!open) return; const h = e => { if (ref.current && !ref.current.contains(e.target)) onClose() }; setTimeout(() => addEventListener('mousedown', h)); return () => removeEventListener('mousedown', h) }, [open]);
  return open ? html`<div class="menu" ref=${ref} style=${style}>${children}</div>` : null;
}
function Seg({ v, set, opts, sm }) { return html`<div class=${'seg' + (sm ? ' sm' : '')}>${opts.map(o => { const [k, l, ic] = Array.isArray(o) ? o : [o, o]; return html`<button key=${k} class=${v === k ? 'on' : ''} onClick=${() => set(k)}>${ic && html`<${I} n=${ic}/>`}${l}</button>` })}</div>` }
function Field({ label, hint, children, style }) { return html`<label class="fld" style=${style}><span>${label}</span>${children}${hint && html`<span class="hint">${hint}</span>`}</label>` }
function Chips({ all, v = [], set, single }) {
  return html`<div class="row" style=${{ gap: '6px' }}>${all.map(x => { const on = single ? v === x : v.includes(x); return html`<button type="button" key=${x} class=${'chip' + (on ? ' on' : '')} onClick=${() => set(single ? (on ? '' : x) : (on ? v.filter(y => y !== x) : [...v, x]))}>${x}</button>` })}</div>`;
}
const Grade = ({ g }) => g ? html`<span class=${'grade ' + gradeCls(g)}>${g}</span>` : null;
const Side = ({ s }) => html`<span class=${'side ' + (s === 'short' ? 'short' : 'long')}>${s === 'short' ? 'SHORT' : 'LONG'}</span>`;
const Money = ({ v, sign = true, c = true, dec }) => html`<span class=${'tn ' + (c ? cls(v) : '')}>${money(v, { sign, dec })}</span>`;

/* tooltip */
let _tipSet = null;
function Tip() { const [t, set] = useState(null); _tipSet = set; return t ? html`<div class="tip" style=${{ left: t.x + 'px', top: t.y + 'px' }}>${t.text}</div>` : null }
const tipOn = (e, text) => _tipSet && _tipSet({ x: e.clientX, y: e.clientY, text });
const tipOff = () => _tipSet && _tipSet(null);

/* count-up number */
function CountUp({ v, fmt }) {
  const [x, setX] = useState(v); const prev = useRef(v);
  useEffect(() => { const a = prev.current, b = v; prev.current = v; if (a === b || matchMedia('(prefers-reduced-motion: reduce)').matches) { setX(b); return } let raf, t0; const step = t => { t0 ??= t; const p = Math.min(1, (t - t0) / 700); const e = 1 - Math.pow(1 - p, 3); setX(a + (b - a) * e); if (p < 1) raf = requestAnimationFrame(step) }; raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf) }, [v]);
  return fmt(x);
}

/* ---------- SVG charts ---------- */
/* tablets (iPad): touch screens wider than a phone get the bottom tab bar and slide-over side panels */
const TABLET_Q = '(pointer:coarse) and (min-width:761px)';
/* iPadOS Safari reports itself as a Mac, and with a Magic Keyboard/trackpad attached it reports a fine pointer, so detect touch hardware directly */
const TOUCH_DEV = (() => { try { const ua = navigator.userAgent; return /iPad|Android(?!.*Mobile)|Tablet/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) || matchMedia('(pointer:coarse)').matches || matchMedia('(any-pointer:coarse)').matches } catch (e) { return false } })();
const isTablet = () => TOUCH_DEV && innerWidth > 760;
const markTablet = () => document.documentElement.classList.toggle('tablet', isTablet());
markTablet(); addEventListener('resize', markTablet); addEventListener('orientationchange', () => setTimeout(markTablet, 120));
const deskNarrow = () => innerWidth <= 1020 || (isTablet() && innerWidth <= 1100);
const railNarrow = () => innerWidth <= 1280 || isTablet();
function useViewport() { const [, set] = useState(0); useEffect(() => { let t; const f = () => { clearTimeout(t); t = setTimeout(() => set(n => n + 1), 80) }; addEventListener('resize', f); addEventListener('orientationchange', f); return () => { removeEventListener('resize', f); removeEventListener('orientationchange', f) } }, []) }
function useWidth(def = 600) {
  const ref = useRef(); const [w, setW] = useState(def);
  useLayoutEffect(() => { const el = ref.current; if (!el) return; const f = () => { const x = Math.round(el.getBoundingClientRect().width); if (x > 40) setW(x) }; f(); const ro = new ResizeObserver(f); ro.observe(el); return () => ro.disconnect() }, []);
  return [ref, w];
}
function niceTicks(min, max, n = 4) { if (min === max) { max = min + 1 } const span = max - min; const step0 = span / n; const mag = Math.pow(10, Math.floor(Math.log10(step0))); const st = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= step0) || step0; const a = Math.floor(min / st) * st, b = Math.ceil(max / st) * st; const out = []; for (let v = a; v <= b + st / 2; v += st) out.push(+v.toFixed(10)); return out }

function Bars({ data, h = 200, fmt = v => moneyK(v), signed = true, color, labelEvery = 1, onPick, valueFmt }) {
  const [ref, W] = useWidth(); const H = h, B = 24, T = 10, R = 6;
  if (!data.length) return html`<div ref=${ref} class="dim" style=${{ height: h + 'px', display: 'grid', placeItems: 'center' }}>No data yet</div>`;
  const L = UIS.hide && !valueFmt ? 14 : 56;
  if (W / data.length < 26 && labelEvery === 1) labelEvery = Math.ceil(26 / (W / data.length));
  const vals = data.map(d => d.v); let mn = Math.min(0, ...vals), mx = Math.max(0, ...vals); if (mn === mx) mx = mn + 1;
  const ticks = niceTicks(mn, mx, 4); mn = Math.min(mn, ticks[0]); mx = Math.max(mx, ticks[ticks.length - 1]);
  const y = v => T + (mx - v) / (mx - mn) * (H - T - B); const bw = (W - L - R) / data.length;
  return html`<div ref=${ref}><svg class="svgc" viewBox=${`0 0 ${W} ${H}`} width=${W} height=${H} style=${{ display: 'block', maxWidth: '100%' }}>
    ${ticks.map(t => html`<g key=${t}><line x1=${L} x2=${W - R} y1=${y(t)} y2=${y(t)} stroke="var(--line)" stroke-dasharray=${t === 0 ? '' : '2 4'}/>${L > 20 && html`<text x=${L - 8} y=${y(t) + 3} text-anchor="end">${fmt(t)}</text>`}</g>`)}
    ${data.map((d, i) => { const x = L + i * bw + bw * .18, w = Math.max(2, bw * .64), y0 = y(0), y1 = y(d.v); const c = color || (d.v >= 0 ? 'var(--pos)' : 'var(--neg)'); return html`<g key=${i} onMouseMove=${e => tipOn(e, `${d.l}: ${(valueFmt || fmt)(d.v)}${d.sub ? ' · ' + d.sub : ''}`)} onMouseLeave=${tipOff} onClick=${() => onPick && onPick(d)} style=${{ cursor: onPick ? 'pointer' : 'default' }}>
      <rect x=${L + i * bw} y=${T} width=${bw} height=${H - T - B} fill="transparent"/>
      <rect class="bar" x=${x} y=${Math.min(y0, y1)} width=${w} height=${Math.max(1.5, Math.abs(y1 - y0))} rx="3" fill=${c} style=${{ color: c }} opacity=${d.dim ? .35 : .9}/>
      ${i % labelEvery === 0 && html`<text x=${x + w / 2} y=${H - 7} text-anchor="middle">${d.l}</text>`}</g>` })}
  </svg></div>`;
}

function HBars({ data, fmt = v => money(v, { sign: true }), max }) {
  const m = max || Math.max(1, ...data.map(d => Math.abs(d.v)));
  return html`<div class="col" style=${{ gap: '9px' }}>${data.map(d => html`<div key=${d.l} style=${{ display: 'grid', gridTemplateColumns: 'minmax(80px,140px) 1fr auto', gap: '10px', alignItems: 'center', fontSize: '11.5px' }}>
    <span style=${{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title=${d.l}>${d.l}</span>
    <div style=${{ height: '8px', borderRadius: '5px', background: 'var(--card2)', position: 'relative', overflow: 'hidden' }}><i style=${{ position: 'absolute', left: 0, top: 0, bottom: 0, width: clamp(Math.abs(d.v) / m * 100) + '%', borderRadius: '5px', background: d.c || (d.v >= 0 ? 'var(--pos)' : 'var(--neg)') }}></i></div>
    <span class=${'tn ' + (d.c ? '' : cls(d.v))} style=${{ minWidth: '70px', textAlign: 'right', fontWeight: 600 }}>${fmt(d.v)}${d.sub && html`<span class="dim" style=${{ fontWeight: 400 }}> · ${d.sub}</span>`}</span></div>`)}</div>`;
}

function Radar({ spokes, size = 230 }) {
  const c = size / 2, r = size / 2 - 34, n = spokes.length;
  const pt = (i, v) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [c + Math.cos(a) * r * v / 100, c + Math.sin(a) * r * v / 100] };
  const poly = spokes.map((s, i) => pt(i, s.v).join(',')).join(' ');
  return html`<svg viewBox=${`0 0 ${size} ${size}`} width=${size} height=${size} style=${{ maxWidth: '100%', height: 'auto', overflow: 'visible' }} class="svgc radarw">
    ${[25, 50, 75, 100].map(l => html`<polygon key=${l} points=${spokes.map((s, i) => pt(i, l).join(',')).join(' ')} fill="none" stroke="var(--line2)" stroke-width="1"/>`)}
    ${spokes.map((s, i) => { const [x, y] = pt(i, 100); return html`<line key=${i} x1=${c} y1=${c} x2=${x} y2=${y} stroke="var(--line)"/>` })}
    <polygon class="rad" points=${poly} fill="var(--accs)" stroke="var(--acc)" stroke-width="2" stroke-linejoin="round"/>
    ${spokes.map((s, i) => { const [x, y] = pt(i, s.v); return html`<circle key=${i} cx=${x} cy=${y} r="3.5" fill="var(--acc)"/>` })}
    ${spokes.map((s, i) => { const [x, y] = pt(i, 122); return html`<text key=${'t' + i} x=${x} y=${y} text-anchor="middle" style=${{ fill: 'var(--mut)', fontSize: '9px' }}>${s.k}<tspan x=${x} dy="12" style=${{ fill: 'var(--fg)', fontWeight: 700 }}>${Math.round(s.v)}</tspan></text>` })}
  </svg>`;
}

function Ring({ v, size = 64, w = 6, color = 'var(--acc)', children }) {
  const r = (size - w) / 2, C = 2 * Math.PI * r;
  return html`<div style=${{ position: 'relative', width: size + 'px', height: size + 'px', flex: '0 0 auto' }}><svg width=${size} height=${size} style=${{ transform: 'rotate(-90deg)' }}><circle cx=${size / 2} cy=${size / 2} r=${r} fill="none" stroke="var(--line2)" stroke-width=${w}/><circle cx=${size / 2} cy=${size / 2} r=${r} fill="none" stroke=${color} stroke-width=${w} stroke-linecap="round" stroke-dasharray=${C} stroke-dashoffset=${C * (1 - clamp(v) / 100)} style=${{ transition: 'stroke-dashoffset .8s' }}/></svg><div style=${{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: size * .24 + 'px' }}>${children}</div></div>`;
}

function Spark({ vals, w = 120, h = 34, color }) {
  if (!vals || vals.length < 2) return html`<svg width=${w} height=${h}></svg>`;
  const mn = Math.min(...vals), mx = Math.max(...vals), sp = mx - mn || 1;
  const pts = vals.map((v, i) => [i / (vals.length - 1) * w, h - 3 - (v - mn) / sp * (h - 6)]);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const c = color || (vals[vals.length - 1] >= vals[0] ? 'var(--pos)' : 'var(--neg)');
  return html`<svg width=${w} height=${h} viewBox=${`0 0 ${w} ${h}`} style=${{ display: 'block', maxWidth: '100%' }}><path d=${d + ` L${w} ${h} L0 ${h}Z`} fill=${c} opacity=".1"/><path d=${d} fill="none" stroke=${c} stroke-width="1.6"/><circle cx=${pts[pts.length - 1][0]} cy=${pts[pts.length - 1][1]} r="2.5" fill=${c}/></svg>`;
}

function Scatter({ pts, h = 240, xFmt = v => v, yFmt = v => moneyK(v), xLabel = '', onPick }) {
  const [ref, W] = useWidth(); const H = h, L = 48, B = 28, T = 10, R = 10;
  if (!pts.length) return html`<div ref=${ref} class="dim" style=${{ height: h + 'px', display: 'grid', placeItems: 'center' }}>No data yet</div>`;
  let x0 = Math.min(...pts.map(p => p.x)), x1 = Math.max(...pts.map(p => p.x)); if (x0 === x1) x1 = x0 + 1;
  const yt = niceTicks(Math.min(0, ...pts.map(p => p.y)), Math.max(0, ...pts.map(p => p.y)), 4); const y0 = yt[0], y1 = yt[yt.length - 1];
  const xt = niceTicks(x0, x1, 5); x0 = Math.min(x0, xt[0]); x1 = Math.max(x1, xt[xt.length - 1]);
  const X = v => L + (v - x0) / (x1 - x0) * (W - L - R), Y = v => T + (y1 - v) / (y1 - y0 || 1) * (H - T - B);
  return html`<div ref=${ref}><svg class="svgc" viewBox=${`0 0 ${W} ${H}`} width=${W} height=${H} style=${{ display: 'block', maxWidth: '100%' }}>
    ${yt.map(t => html`<g key=${'y' + t}><line x1=${L} x2=${W - R} y1=${Y(t)} y2=${Y(t)} stroke="var(--line)" stroke-dasharray=${t === 0 ? '' : '2 4'}/><text x=${L - 8} y=${Y(t) + 3} text-anchor="end">${yFmt(t)}</text></g>`)}
    ${xt.map(t => html`<text key=${'x' + t} x=${X(t)} y=${H - 9} text-anchor="middle">${xFmt(t)}</text>`)}
    <text x=${W - R} y=${H - 9} text-anchor="end" style=${{ fill: 'var(--mut)' }}>${xLabel}</text>
    ${pts.map((p, i) => html`<circle class="dotp" key=${i} cx=${X(p.x)} cy=${Y(p.y)} r="4.5" fill=${p.y >= 0 ? 'var(--pos)' : 'var(--neg)'} opacity=".75" style=${{ cursor: onPick ? 'pointer' : 'default' }} onMouseMove=${e => tipOn(e, p.tip || yFmt(p.y))} onMouseLeave=${tipOff} onClick=${() => onPick && onPick(p)}/>`)}
  </svg></div>`;
}

/* ---------- TradingView Lightweight Charts wrapper ---------- */
const cssv = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
/* liquid glass: transparency 0..100 → tint alpha and blur radius; applied live while the slider moves */
function applyGlass(st, tOverride) {
  const r = document.documentElement; const on = st.glass !== false && st.skin === 'glass';
  r.classList.toggle('glass', on); r.classList.toggle('bgon', on && st.bgImg !== false);
  const t = clamp((tOverride ?? st.glassT ?? 50), 0, 100) / 100;
  r.style.setProperty('--gA', (0.78 - 0.6 * t).toFixed(3));
  r.style.setProperty('--gB', Math.round((innerWidth <= 760 ? 22 : 30) - 14 * t) + 'px');
}
function lwTheme() { return { layout: { background: { type: 'solid', color: 'transparent' }, textColor: cssv('--mut'), fontFamily: 'Geist Mono, ui-monospace, monospace', fontSize: 11 }, grid: { vertLines: { color: cssv('--line') }, horzLines: { color: cssv('--line') } }, rightPriceScale: { borderColor: cssv('--line2') }, timeScale: { borderColor: cssv('--line2'), timeVisible: true, secondsVisible: false }, crosshair: { mode: 1 } } }
function EquityChart({ series, h = 260, area = true }) {
  const el = useRef();
  useEffect(() => {
    if (!window.LightweightCharts || !el.current) return;
    const th = lwTheme(); const chart = LightweightCharts.createChart(el.current, { ...th, layout: { ...th.layout, attributionLogo: false }, height: h, autoSize: true, handleScroll: false, handleScale: false, rightPriceScale: { borderVisible: false }, timeScale: { borderVisible: false, timeVisible: false } });
    const acc = cssv('--acc'), neg = cssv('--neg');
    const last = series.length ? series[series.length - 1].v : 0;
    const col = last >= 0 ? acc : neg;
    const s = chart.addAreaSeries({ lineColor: col, topColor: col + '55', bottomColor: col + '00', lineWidth: 2, priceFormat: { type: 'custom', formatter: v => moneyK(v) }, lastValueVisible: !UIS.hide, priceLineVisible: false });
    let tPrev = 0; const data = [{ time: Math.floor((series[0]?.t || Date.now()) / 1000) - 3600, value: 0 }, ...series.map(p => { let t = Math.floor(p.t / 1000); if (t <= tPrev) t = tPrev + 1; tPrev = t; return { time: t, value: p.v } })];
    let tp = 0; data.forEach(d => { if (d.time <= tp) d.time = tp + 1; tp = d.time });
    s.setData(data); chart.timeScale().fitContent();
    return () => chart.remove();
  }, [series, UIS.hide, store.s.settings.theme, store.s.settings.accent, store.s.settings.skin, store.s.settings.otheme, store.s.settings.oacc]);
  if (!window.LightweightCharts) return html`<div style=${{ height: h + 'px' }}><${Spark} vals=${[0, ...series.map(p => p.v)]} w=${600} h=${h}/></div>`;
  return html`<div ref=${el} style=${{ width: '100%', height: h + 'px' }}></div>`;
}

/* pointer-driven effects: spotlight position, 3D tilt, hero glow */
(function () {
  if (!matchMedia('(hover:hover) and (pointer:fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let last = null, raf = 0, ev = null;
  const SEL = '.card,.tc,.acct,.firm,.glowcard,.cert,.copytog,.hero';
  const run = () => {
    raf = 0; const e = ev; const el = e.target.closest ? e.target.closest(SEL) : null;
    if (last && last !== el) { last.style.removeProperty('--rx'); last.style.removeProperty('--ry') }
    last = el; if (!el) return;
    const r = el.getBoundingClientRect(); const x = e.clientX - r.left, y = e.clientY - r.top;
    el.style.setProperty('--mx', x + 'px'); el.style.setProperty('--my', y + 'px');
    if (el.classList.contains('tc') || el.classList.contains('cert')) { const k = el.classList.contains('cert') ? 10 : 7; el.style.setProperty('--ry', ((x / r.width - .5) * k).toFixed(2) + 'deg'); el.style.setProperty('--rx', (-(y / r.height - .5) * k).toFixed(2) + 'deg'); el.style.setProperty('--hx', (x / r.width * 100).toFixed(1) + '%') }
    if (el.classList.contains('hero')) { el.style.setProperty('--gx', (x / r.width * 100).toFixed(1) + '%'); el.style.setProperty('--gy', (y / r.height * 100).toFixed(1) + '%') }
  };
  document.addEventListener('pointermove', e => { ev = e; if (!raf) raf = requestAnimationFrame(run) }, { passive: true });
  document.addEventListener('pointerleave', () => { if (last) { last.style.removeProperty('--rx'); last.style.removeProperty('--ry'); last = null } });
})();
