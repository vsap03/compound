/* ================= Global Intelligence: map, headlines, calendar, bias, comparison, correlation, weekly tendency ================= */
const DATA_BASE = window.COMPOUND_DATA || 'https://raw.githubusercontent.com/vsap03/compound/data/';
const BARS_BASE = window.COMPOUND_BARS || 'https://raw.githubusercontent.com/vsap03/compound/bars/bars/';
function remote(key, url, ttl = 10 * 60000) {
  const R = remote.c[key] ||= { data: LS.get('compound.r.' + key, null), at: 0, busy: null, subs: new Set() };
  const load = async force => {
    if (R.busy || (!force && R.at && Date.now() - R.at < ttl)) return R.busy || R.data;
    R.busy = (async () => { try { const r = await fetch(url + (url.includes('?') ? '&' : '?') + 't=' + Math.floor(Date.now() / 60000), { cache: 'no-store' }); if (r.ok) { R.data = await r.json(); if (key !== 'market') LS.set('compound.r.' + key, R.data) } } catch (e) { } R.at = Date.now(); R.busy = null; R.subs.forEach(f => f()); return R.data })();
    return R.busy;
  };
  return { R, load };
}
remote.c = {};
function useRemote(key, url, ttl) {
  const { R, load } = remote(key, url, ttl); const [, set] = useState(0);
  useEffect(() => { const f = () => set(x => x + 1); R.subs.add(f); load(); const i = setInterval(() => load(), ttl || 10 * 60000); return () => { R.subs.delete(f); clearInterval(i) } }, []);
  return [R.data, () => load(true), !!R.busy];
}
const useMarket = () => useRemote('market', DATA_BASE + 'market.json', 15 * 60000);
const useHeadlines = () => useRemote('headlines', DATA_BASE + 'headlines.json', 10 * 60000);
const SERIES_COL = ['#7C5CFF', '#22D3EE', '#F59E0B', '#34D399', '#F472B6', '#60A5FA', '#F87171', '#A3E635', '#E879F9', '#FBBF24'];
const ago = d => { const m = Math.round((Date.now() - new Date(d)) / 60000); return m < 1 ? 'now' : m < 60 ? m + 'm' : m < 1440 ? Math.floor(m / 60) + 'h' : Math.floor(m / 1440) + 'd' };
const fmtPx = (v, d) => v == null ? '—' : (+v).toLocaleString('en-US', { minimumFractionDigits: Math.min(d, 5), maximumFractionDigits: Math.min(d, 5) });
const nyParts = ms => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short' }).formatToParts(new Date(ms)).map(x => [x.type, x.value])); return { y: +p.year, mo: +p.month, d: +p.day, h: +p.hour, mi: +p.minute, wd: p.weekday, key: `${p.year}-${p.month}-${p.day}` } };

/* ---------- small math ---------- */
const ema = (a, n) => { const k = 2 / (n + 1); let e = null; return a.map(v => e = e == null ? v : v * k + e * (1 - k)) };
const corr = (a, b) => { const n = Math.min(a.length, b.length); if (n < 5) return null; a = a.slice(-n); b = b.slice(-n); const ma = sum(a) / n, mb = sum(b) / n; let x = 0, ya = 0, yb = 0; for (let i = 0; i < n; i++) { x += (a[i] - ma) * (b[i] - mb); ya += (a[i] - ma) ** 2; yb += (b[i] - mb) ** 2 } return ya && yb ? x / Math.sqrt(ya * yb) : null };
function dailyByDate(S) { const m = new Map(); S.D.t.forEach((t, i) => m.set(nyParts(t * 1000).key, i)); return m }

/* ---------- daily bias model ---------- */
function biasOf(S) {
  const D = S.D; const n = D.c.length; if (n < 60) return null;
  const c = D.c, e20 = ema(c, 20), e50 = ema(c, 50); const i = n - 1;
  const last = S.px ?? c[i]; const pdh = D.h[i - 1], pdl = D.l[i - 1], pdc = c[i - 1];
  let sc = 0; const why = [];
  if (last > e20[i] && e20[i] > e50[i]) { sc += 2; why.push(['Above the 20 and 50 day averages, which are stacked up', 1]) } else if (last < e20[i] && e20[i] < e50[i]) { sc -= 2; why.push(['Below the 20 and 50 day averages, which are stacked down', -1]) } else why.push(['Averages are mixed', 0]);
  if (pdc > D.h[i - 2]) { sc += 1; why.push(['Yesterday closed above the prior day high', 1]) } else if (pdc < D.l[i - 2]) { sc -= 1; why.push(['Yesterday closed below the prior day low', -1]) } else why.push(['Yesterday closed inside the prior range', 0]);
  const roc = (last / c[Math.max(0, i - 5)] - 1) * 100; if (roc > .4) { sc += 1; why.push([`Up ${roc.toFixed(2)}% over 5 days`, 1]) } else if (roc < -.4) { sc -= 1; why.push([`Down ${Math.abs(roc).toFixed(2)}% over 5 days`, -1]) }
  // weekly open: first daily bar of this NY week
  const wk = D.t.map(t => { const d = new Date(t * 1000); const m = new Date(d); m.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return m.toISOString().slice(0, 10) });
  let wi = i; while (wi > 0 && wk[wi - 1] === wk[i]) wi--; const wo = D.o[wi];
  if (last > wo) { sc += 1; why.push(['Trading above the weekly open', 1]) } else { sc -= 1; why.push(['Trading below the weekly open', -1]) }
  const lab = sc >= 3 ? 'Bullish' : sc >= 1 ? 'Lean bullish' : sc <= -3 ? 'Bearish' : sc <= -1 ? 'Lean bearish' : 'Neutral';
  return { sc, lab, why, pdh, pdl, wo, last, e20: e20[i], chg: S.prev ? (last / S.prev - 1) * 100 : (last / pdc - 1) * 100 };
}
const biasCol = s => s >= 3 ? 'var(--pos)' : s >= 1 ? 'color-mix(in oklab,var(--pos) 65%,var(--mut))' : s <= -3 ? 'var(--neg)' : s <= -1 ? 'color-mix(in oklab,var(--neg) 65%,var(--mut))' : 'var(--mut)';

/* ---------- world map ---------- */
const NE_K = 172.9483, NE_TX = 500, NE_TY = 250;
function neProj(lon, lat) { const l = lon * Math.PI / 180, p = lat * Math.PI / 180, p2 = p * p, p4 = p2 * p2; return [NE_TX + NE_K * l * (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4))), NE_TY - NE_K * p * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4)))] }
function nightPath(now = new Date()) {
  const d = (Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - Date.UTC(now.getUTCFullYear(), 0, 0)) / 864e5;
  const decl = -23.44 * Math.cos(2 * Math.PI / 365 * (d + 10)) * Math.PI / 180;
  const sunLon = -((now.getUTCHours() + now.getUTCMinutes() / 60) - 12) * 15;
  const pts = []; for (let lon = -180; lon <= 180; lon += 3) { const ha = (lon - sunLon) * Math.PI / 180; const lat = Math.atan(-Math.cos(ha) / Math.tan(decl || 1e-6)) * 180 / Math.PI; pts.push(neProj(lon, lat)) }
  const pole = decl > 0 ? -90 : 90; const edge = []; for (let lon = 180; lon >= -180; lon -= 6) edge.push(neProj(lon, pole));
  return 'M' + [...pts, ...edge].map(p => p.map(v => v.toFixed(1)).join(',')).join('L') + 'Z';
}
const CENTERS = [
  { k: 'New York', dx: 8, dy: 14, ccy: 'USD', tz: 'America/New_York', o: [9, 30], c: [16, 0], ex: 'NYSE · Nasdaq', iso: ['840'] },
  { k: 'Chicago', dx: -8, dy: 12, end: 1, ccy: 'USD', tz: 'America/Chicago', o: [8, 30], c: [15, 0], ex: 'CME · futures pit hours', iso: [] },
  { k: 'Toronto', dx: -8, dy: -8, end: 1, ccy: 'CAD', tz: 'America/Toronto', o: [9, 30], c: [16, 0], ex: 'TSX', iso: ['124'] },
  { k: 'London', dx: -8, dy: -8, end: 1, ccy: 'GBP', tz: 'Europe/London', o: [8, 0], c: [16, 30], ex: 'LSE · FX hub', iso: ['826'] },
  { k: 'Frankfurt', dx: 8, dy: -10, ccy: 'EUR', tz: 'Europe/Berlin', o: [9, 0], c: [17, 30], ex: 'Xetra · Eurex', iso: ['276', '250', '380', '724', '528', '056', '040', '620', '372', '246', '300'] },
  { k: 'Zurich', dx: 8, dy: 16, ccy: 'CHF', tz: 'Europe/Zurich', o: [9, 0], c: [17, 30], ex: 'SIX', iso: ['756'] },
  { k: 'Dubai', dx: -8, dy: 4, end: 1, ccy: 'AED', tz: 'Asia/Dubai', o: [10, 0], c: [15, 0], ex: 'DFM', iso: [] },
  { k: 'Mumbai', dx: -8, dy: 16, end: 1, ccy: 'INR', tz: 'Asia/Kolkata', o: [9, 15], c: [15, 30], ex: 'NSE · BSE', iso: ['356'] },
  { k: 'Shanghai', dx: -8, dy: -8, end: 1, ccy: 'CNY', tz: 'Asia/Shanghai', o: [9, 30], c: [15, 0], ex: 'SSE', iso: ['156'] },
  { k: 'Hong Kong', dx: -8, dy: 16, end: 1, ccy: 'HKD', tz: 'Asia/Hong_Kong', o: [9, 30], c: [16, 0], ex: 'HKEX', iso: [] },
  { k: 'Tokyo', dx: 8, dy: -4, ccy: 'JPY', tz: 'Asia/Tokyo', o: [9, 0], c: [15, 30], ex: 'TSE', iso: ['392'] },
  { k: 'Sydney', dx: -8, dy: 4, end: 1, ccy: 'AUD', tz: 'Australia/Sydney', o: [10, 0], c: [16, 0], ex: 'ASX', iso: ['036'] },
  { k: 'Wellington', dx: 8, dy: 8, ccy: 'NZD', tz: 'Pacific/Auckland', o: [10, 0], c: [16, 45], ex: 'NZX', iso: ['554'] },
];
function centerState(c, now = new Date()) {
  const d = tzDay(c.tz, now); const wd = new Date(d + 'T12:00').getDay(); const st = tzInstant(d, ...c.o, c.tz), en = tzInstant(d, ...c.c, c.tz);
  const local = now.toLocaleTimeString('en-GB', { timeZone: c.tz, hour: '2-digit', minute: '2-digit' });
  const open = wd > 0 && wd < 6 && +now >= +st && +now < +en;
  return { open, local, st, en, wknd: wd === 0 || wd === 6, msg: open ? 'Open · closes in ' + durTxt(+en - +now) : wd === 0 || wd === 6 ? 'Weekend' : +now < +st ? 'Opens in ' + durTxt(+st - +now) : 'Closed for the day' };
}
function WorldMap({ news, heads, sel, setSel }) {
  const [now, setNow] = useState(() => new Date()); useEffect(() => { const i = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(i) }, []);
  const hot = useMemo(() => { const s = new Map(); const k = dayKey(new Date()); for (const e of newsFilter(news?.events, { ccy: NEWS_CCY, usdAll: false, imp: ['High'] })) if (dayKey(new Date(e.ms)) === k) for (const c of CENTERS) if (c.ccy === e.country) c.iso.forEach(i => s.set(i, c.ccy)); return s }, [news]);
  const night = useMemo(() => nightPath(now), [Math.floor(+now / 600000)]);
  const [hov, setHov] = useState(null);
  return html`<div class="wmap"><svg viewBox="0 0 1000 500" preserveAspectRatio="xMidYMid meet" role="img" aria-label="World markets map">
    <defs><clipPath id="wsph"><path d=${WMAP.sphere}/></clipPath><radialGradient id="wglow"><stop offset="0" stop-color="var(--acc)" stop-opacity=".9"/><stop offset="1" stop-color="var(--acc)" stop-opacity="0"/></radialGradient></defs>
    <path d=${WMAP.sphere} class="wsph"/>
    <g class="wgrat">${WMAP.grat.map((d, i) => html`<path key=${i} d=${d}/>`)}</g>
    <g>${WMAP.c.map(([id, n, d]) => html`<path key=${id + n} d=${d} class=${'wc' + (hot.has(id) ? ' hot' : '') + (hov === id ? ' hov' : '')} onMouseEnter=${() => setHov(id)} onMouseLeave=${() => setHov(null)}><title>${n}${hot.has(id) ? ' · high-impact ' + hot.get(id) + ' news today' : ''}</title></path>`)}</g>
    <path d=${night} class="wnight" clip-path="url(#wsph)"/>
    ${CENTERS.map(c => { const p = WMAP.cities[c.k]; if (!p) return null; const s = centerState(c, now); const on = sel === c.k;
      return html`<g key=${c.k} class=${'wcity' + (s.open ? ' open' : '') + (on ? ' on' : '')} transform=${`translate(${p[0]},${p[1]})`} onClick=${() => setSel(on ? null : c.k)}>
        ${s.open && html`<circle r="20" fill="url(#wglow)" class="wpulse"/>`}<circle r=${on ? 7 : 5} class="wdot"/><circle r="18" fill="transparent"/>
        <text x=${c.dx || 8} y=${(c.dy || 0) - 2} text-anchor=${c.end ? 'end' : 'start'} class="wlab">${c.k}</text><text x=${c.dx || 8} y=${(c.dy || 0) + 12} text-anchor=${c.end ? 'end' : 'start'} class="wtime">${s.local}</text></g>` })}
  </svg>
  <div class="wlegend"><span><i class="lg-open"></i>Market open</span><span><i class="lg-hot"></i>High-impact news today</span><span><i class="lg-night"></i>Night side</span></div></div>`;
}
function CenterCard({ k, news, heads }) {
  const c = CENTERS.find(x => x.k === k); if (!c) return null; const s = centerState(c);
  const evs = newsFilter(news?.events, { ccy: [c.ccy], usdAll: c.ccy === 'USD', imp: ['High', 'Medium'] }).filter(e => e.ms > Date.now() - 3 * 3600000).slice(0, 5);
  const hs = (heads?.items || []).filter(h => h.tags.includes(c.ccy) || (c.ccy === 'USD' && h.tags.some(t => ['Rates', 'Jobs', 'Inflation'].includes(t)))).slice(0, 4);
  return html`<div class="ccard"><div class="row" style=${{ justifyContent: 'space-between' }}><div><b style=${{ fontSize: '16px' }}>${c.k}</b><div class="mut" style=${{ fontSize: '11.5px' }}>${c.ex} · ${c.ccy}</div></div><div style=${{ textAlign: 'right' }}><b class="tn" style=${{ fontSize: '20px' }}>${s.local}</b><div class=${s.open ? 'pos' : 'mut'} style=${{ fontSize: '11px' }}>${s.msg}</div></div></div>
    <div class="lbl" style=${{ marginTop: '10px' }}>Upcoming ${c.ccy} events</div>${evs.length ? evs.map((e, i) => html`<div key=${i} class="nmrow"><span class="tn">${nTime(e.ms)}</span><${Folder} c=${IMPACT_C[e.impact]} s=${12}/><b>${e.country}</b><span class="nmt">${e.title}</span></div>`) : html`<div class="dim" style=${{ fontSize: '11.5px' }}>Nothing major scheduled.</div>`}
    ${hs.length > 0 && html`<div class="lbl" style=${{ marginTop: '10px' }}>Related headlines</div>${hs.map(h => html`<a key=${h.u} class="hlmini" href=${h.u} target="_blank" rel="noopener">${h.t}<small>${h.s} · ${ago(h.d)}</small></a>`)}`}</div>`;
}

/* ---------- headlines ---------- */
function Headlines({ heads, reload, busy, limit }) {
  const [tag, setTag] = useState('All'); const items = heads?.items || [];
  const tags = ['All', ...[...new Set(items.flatMap(h => h.tags))].slice(0, 12)];
  const list = items.filter(h => tag === 'All' || h.tags.includes(tag)).slice(0, limit || 60);
  return html`<div class="card"><div class="ch"><h3>Market-moving headlines</h3><span class="sub">${heads ? `${items.length} stories · ${(heads.sources || []).join(', ')} · updated ${ago(heads.at)} ago` : 'Loading…'}</span>
    <span class="sp"></span><button class=${'ib' + (busy ? ' spin' : '')} onClick=${reload} aria-label="Refresh"><${I} n="refresh" s=${14}/></button></div>
    ${!limit && html`<div class="row" style=${{ gap: '6px', marginBottom: '10px' }}>${tags.map(t => html`<button key=${t} class=${'chip' + (tag === t ? ' on' : '')} onClick=${() => setTag(t)}>${t}</button>`)}</div>`}
    <div class="hl">${list.map(h => html`<a key=${h.u} class="hlrow" href=${h.u} target="_blank" rel="noopener">
      <span class="hlimp" title=${'Impact score ' + h.score}>${[1, 2, 3].map(i => html`<i key=${i} class=${h.score >= [3, 6, 9][i - 1] ? 'on' : ''}></i>`)}</span>
      <span class="hlt"><b>${h.t}</b>${!limit && h.x && html`<small>${h.x}</small>`}<span class="hlm">${h.s} · ${ago(h.d)} ago${h.tags.map(t => html` <em key=${t}>${t}</em>`)}</span></span><${I} n="right" s=${13}/></a>`)}
      ${heads && !list.length && html`<div class="dim">No stories for that filter.</div>`}</div></div>`;
}

/* ---------- daily bias ---------- */
const BIAS_SET = ['NQ', 'ES', 'YM', 'GC', 'CL', 'DXY', 'EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'USDCAD', 'GBPJPY', 'BTC'];
function BiasBoard({ M, compact }) {
  const S = store.s; const plan = S.days[todayKey()]?.plan; const [open, setOpen] = useState(null);
  const rows = BIAS_SET.filter(k => M?.syms?.[k]).map(k => ({ k, S: M.syms[k], b: biasOf(M.syms[k]) })).filter(r => r.b);
  if (!M) return html`<div class="card"><div class="dim">Loading market data…</div></div>`;
  return html`<div class="card"><div class="ch"><h3>Daily bias</h3><span class="sub">Model read from daily structure · updated ${ago(M.at)} ago</span></div>
    ${plan?.bias && html`<div class="ubias">Your plan today: <b>${plan.bias}</b>${plan.levels ? ' · ' + plan.levels : ''}</div>`}
    <div class=${'bias' + (compact ? ' sm' : '')}>${rows.map(({ k, S: s, b }) => html`<button key=${k} class=${'brow' + (open === k ? ' on' : '')} onClick=${() => setOpen(open === k ? null : k)}>
      <span class="bk"><b>${k}</b><small>${s.name}</small></span>
      <span class="bpx tn">${fmtPx(b.last, s.d)}<small class=${b.chg >= 0 ? 'pos' : 'neg'}>${b.chg >= 0 ? '+' : ''}${b.chg.toFixed(2)}%</small></span>
      <span class="bmeter">${[-4, -3, -2, -1, 0, 1, 2, 3, 4].map(v => html`<i key=${v} class=${(b.sc > 0 && v > 0 && v <= b.sc) || (b.sc < 0 && v < 0 && v >= b.sc) || (v === 0) ? 'on' : ''} style=${{ background: v === 0 ? 'var(--line3)' : (b.sc > 0 && v > 0 && v <= b.sc) || (b.sc < 0 && v < 0 && v >= b.sc) ? biasCol(b.sc) : undefined }}></i>`)}</span>
      <span class="blab" style=${{ color: biasCol(b.sc) }}>${b.lab}</span>
      ${open === k && html`<span class="bwhy">${b.why.map(([t, s2], i) => html`<span key=${i}><i style=${{ background: s2 > 0 ? 'var(--pos)' : s2 < 0 ? 'var(--neg)' : 'var(--dim)' }}></i>${t}</span>`)}
        <span class="tn mut">Prior day high ${fmtPx(b.pdh, s.d)} · low ${fmtPx(b.pdl, s.d)} · weekly open ${fmtPx(b.wo, s.d)} · 20-day avg ${fmtPx(b.e20, s.d)}</span></span>`}
    </button>`)}</div>
    <div class="dim" style=${{ fontSize: '10.5px', marginTop: '8px' }}>Scored from trend (20/50-day averages), yesterday's close against the prior range, 5-day momentum and the weekly open. A starting point for your own read, not a signal.</div></div>`;
}

/* ---------- normalized comparison ---------- */
function Compare({ M }) {
  const [sel, setSel] = useState(() => LS.get('compound.cmp', ['NQ', 'ES', 'GC', 'DXY'])); const [rng, setRng] = useState('1M');
  const el = useRef(); const keys = Object.keys(M?.syms || {});
  const toggle = k => { const n = sel.includes(k) ? sel.filter(x => x !== k) : [...sel, k].slice(-8); setSel(n); LS.set('compound.cmp', n) };
  const series = useMemo(() => { if (!M) return []; const span = { '1W': 7, '1M': 31, '3M': 92, '6M': 183, '1Y': 366 }[rng]; const from = Date.now() / 1000 - span * 86400; const useH = rng === '1W';
    return sel.filter(k => M.syms[k]).map((k, i) => { const B = useH ? M.syms[k].H : M.syms[k].D; const idx = B.t.map((t, j) => j).filter(j => B.t[j] >= from); if (!idx.length) return null; const base = B.c[idx[0]]; return { k, col: SERIES_COL[i % SERIES_COL.length], pts: idx.map(j => ({ time: B.t[j], value: (B.c[j] / base - 1) * 100 })) } }).filter(Boolean) }, [M, sel, rng]);
  useEffect(() => {
    if (!window.LightweightCharts || !el.current || !series.length) return; const th = lwTheme();
    const ch = LightweightCharts.createChart(el.current, { ...th, layout: { ...th.layout, attributionLogo: false }, height: 320, autoSize: true, rightPriceScale: { borderVisible: false }, timeScale: { borderVisible: false, timeVisible: rng === '1W' }, handleScroll: false, handleScale: false, crosshair: { mode: 0 } });
    for (const s of series) { const l = ch.addLineSeries({ color: s.col, lineWidth: 2, priceFormat: { type: 'custom', formatter: v => (v >= 0 ? '+' : '') + v.toFixed(2) + '%' }, lastValueVisible: true, priceLineVisible: false }); let tp = 0; l.setData(s.pts.map(p => { let t = p.time; if (t <= tp) t = tp + 1; tp = t; return { time: t, value: p.value } })) }
    ch.timeScale().fitContent(); return () => ch.remove();
  }, [series, store.s.settings.otheme, store.s.settings.oacc]);
  return html`<div class="card"><div class="ch"><h3>Normalized comparison</h3><span class="sub">% change from the start of the range</span><span class="sp"></span><${Seg} sm v=${rng} set=${setRng} opts=${['1W', '1M', '3M', '6M', '1Y'].map(x => [x, x])}/></div>
    <div class="row" style=${{ gap: '6px', marginBottom: '10px' }}>${keys.map(k => { const i = sel.indexOf(k); return html`<button key=${k} class=${'chip' + (i >= 0 ? ' on' : '')} style=${i >= 0 ? { borderColor: SERIES_COL[i % SERIES_COL.length], color: SERIES_COL[i % SERIES_COL.length] } : null} onClick=${() => toggle(k)}>${k}</button>` })}</div>
    <div ref=${el} style=${{ width: '100%', height: '320px' }}></div>
    <div class="cmpleg">${series.map(s => { const v = s.pts[s.pts.length - 1]?.value || 0; return html`<span key=${s.k}><i style=${{ background: s.col }}></i>${s.k} <b class=${'tn ' + (v >= 0 ? 'pos' : 'neg')}>${v >= 0 ? '+' : ''}${v.toFixed(2)}%</b></span>` })}</div></div>`;
}

/* ---------- correlation ---------- */
function Correlation({ M }) {
  const [n, setN] = useState(60); const keys = ['NQ', 'ES', 'YM', 'GC', 'SI', 'CL', 'DXY', 'EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'BTC', 'VIX', 'US10Y'].filter(k => M?.syms?.[k]);
  const mat = useMemo(() => { if (!M) return null; const maps = Object.fromEntries(keys.map(k => [k, dailyByDate(M.syms[k])])); const R = {};
    for (const a of keys) for (const b of keys) { if (R[b + a] !== undefined) { R[a + b] = R[b + a]; continue } const SA = M.syms[a].D, SB = M.syms[b].D; const common = [...maps[a].keys()].filter(d => maps[b].has(d)).slice(-(n + 1));
      const ra = [], rb = []; for (let i = 1; i < common.length; i++) { const a0 = SA.c[maps[a].get(common[i - 1])], a1 = SA.c[maps[a].get(common[i])], b0 = SB.c[maps[b].get(common[i - 1])], b1 = SB.c[maps[b].get(common[i])]; ra.push(Math.log(a1 / a0)); rb.push(Math.log(b1 / b0)) }
      R[a + b] = a === b ? 1 : corr(ra, rb) }
    return R }, [M, n]);
  const pairs = useMemo(() => { if (!mat) return []; const out = []; keys.forEach((a, i) => keys.slice(i + 1).forEach(b => out.push([a, b, mat[a + b]]))); return out.filter(x => x[2] != null).sort((x, y) => Math.abs(y[2]) - Math.abs(x[2])).slice(0, 6) }, [mat]);
  if (!M) return html`<div class="card"><div class="dim">Loading…</div></div>`;
  const cell = v => v == null ? 'transparent' : v >= 0 ? `rgba(52,211,153,${Math.abs(v) * .75})` : `rgba(248,113,113,${Math.abs(v) * .75})`;
  return html`<div class="card"><div class="ch"><h3>How markets move together</h3><span class="sub">Correlation of daily returns</span><span class="sp"></span><${Seg} sm v=${n} set=${setN} opts=${[[20, '20D'], [60, '60D'], [120, '120D'], [250, '1Y']]}/></div>
    <div class="scroll-x"><div class="corr" style=${{ gridTemplateColumns: `58px repeat(${keys.length},minmax(30px,46px))` }}><span></span>${keys.map(k => html`<span key=${k} class="ch2">${k}</span>`)}
      ${keys.map(a => html`<span class="ch2 l">${a}</span>${keys.map(b => { const v = mat[a + b]; return html`<span key=${b} class="cc" title=${`${a} vs ${b}: ${v == null ? '—' : v.toFixed(2)}`} style=${{ background: cell(v), opacity: a === b ? .35 : 1 }}>${v == null ? '' : v.toFixed(1).replace('0.', '.').replace('-0.', '-.')}</span>` })}`)}</div></div>
    <div class="lbl" style=${{ marginTop: '12px' }}>Strongest links right now</div><div class="row" style=${{ gap: '6px' }}>${pairs.map(([a, b, v]) => html`<span key=${a + b} class="chip">${a} · ${b} <b class=${'tn ' + (v >= 0 ? 'pos' : 'neg')}>${v.toFixed(2)}</b></span>`)}</div>
    <div class="dim" style=${{ fontSize: '10.5px', marginTop: '8px' }}>+1 means they move the same way, −1 opposite, 0 unrelated. Futures and FX close at different times, so short windows are noisier.</div></div>`;
}

/* ---------- weekly tendency ---------- */
function Tendency({ M }) {
  const [k, setK] = useState(LS.get('compound.tend', 'NQ')); const [yrs, setYrs] = useState(2);
  const r = useMemo(() => { const s = M?.syms?.[k]; if (!s) return null; const D = s.D; const from = Date.now() / 1000 - yrs * 365 * 86400; const byWd = [[], [], [], [], []]; const weeks = new Map();
    for (let i = 1; i < D.t.length; i++) { if (D.t[i] < from) continue; const p = nyParts(D.t[i] * 1000); const wd = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].indexOf(p.wd); if (wd < 0) continue; byWd[wd].push((D.c[i] / D.c[i - 1] - 1) * 100);
      const dd = new Date(D.t[i] * 1000); const mon = new Date(dd); mon.setUTCDate(dd.getUTCDate() - ((dd.getUTCDay() + 6) % 7)); const wk = mon.toISOString().slice(0, 10); (weeks.get(wk) || weeks.set(wk, []).get(wk)).push({ wd, h: D.h[i], l: D.l[i] }) }
    const hi = [0, 0, 0, 0, 0], lo = [0, 0, 0, 0, 0]; let nw = 0; for (const w of weeks.values()) { if (w.length < 4) continue; nw++; hi[w.reduce((a, b) => b.h > a.h ? b : a).wd]++; lo[w.reduce((a, b) => b.l < a.l ? b : a).wd]++ }
    return { avg: byWd.map(a => a.length ? sum(a) / a.length : 0), up: byWd.map(a => a.length ? a.filter(x => x > 0).length / a.length : 0), n: byWd.map(a => a.length), hi: hi.map(v => nw ? v / nw : 0), lo: lo.map(v => nw ? v / nw : 0), nw } }, [M, k, yrs]);
  const today = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].indexOf(nyParts(Date.now()).wd);
  if (!M) return html`<div class="card"><div class="dim">Loading…</div></div>`;
  const mx = r ? Math.max(.05, ...r.avg.map(Math.abs)) : 1;
  return html`<div class="card"><div class="ch"><h3>Weekly tendency</h3><span class="sub">How each weekday has behaved · ${r?.nw || 0} weeks</span><span class="sp"></span><${Seg} sm v=${yrs} set=${setYrs} opts=${[[1, '1Y'], [2, '2Y']]}/></div>
    <div class="row" style=${{ gap: '6px', marginBottom: '12px' }}>${Object.keys(M.syms).map(s => html`<button key=${s} class=${'chip' + (k === s ? ' on' : '')} onClick=${() => { setK(s); LS.set('compound.tend', s) }}>${s}</button>`)}</div>
    ${r && html`<div class="tend">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((d, i) => html`<div key=${d} class=${'tday' + (i === today ? ' now' : '')}>
      <b>${d}</b><div class="tbar"><i class=${r.avg[i] >= 0 ? 'p' : 'n'} style=${{ height: Math.abs(r.avg[i]) / mx * 50 + '%', [r.avg[i] >= 0 ? 'bottom' : 'top']: '50%' }}></i></div>
      <span class=${'tn ' + (r.avg[i] >= 0 ? 'pos' : 'neg')}>${r.avg[i] >= 0 ? '+' : ''}${r.avg[i].toFixed(2)}%</span><small>${pct(r.up[i], 0)} up days</small>
      <div class="thl"><span title="Share of weeks whose high was set on this day">High of week <b class="tn">${pct(r.hi[i], 0)}</b></span><span title="Share of weeks whose low was set on this day">Low of week <b class="tn">${pct(r.lo[i], 0)}</b></span></div></div>`)}</div>
    ${today >= 0 && html`<div class="ubias" style=${{ marginTop: '12px' }}>Today is ${['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'][today]}: ${k} has averaged <b class=${r.avg[today] >= 0 ? 'pos' : 'neg'}>${r.avg[today] >= 0 ? '+' : ''}${r.avg[today].toFixed(2)}%</b>, closed up ${pct(r.up[today], 0)} of the time, and set the week's high ${pct(r.hi[today], 0)} / low ${pct(r.lo[today], 0)} of weeks.</div>`}`}</div>`;
}

/* ---------- the page ---------- */
function GlobalIntel({ C }) {
  const [tab, setTab0] = useState(() => LS.get('compound.gitab', 'map')); const setTab = v => { setTab0(v); LS.set('compound.gitab', v) };
  const [M] = useMarket(); const [heads, reloadH, busyH] = useHeadlines(); const news = useNews(); const [sel, setSel] = useState('New York');
  return html`<div class="page">
    <${PageHead} title="Global Intelligence" sub="Markets, news and flows around the world, in your time"/>
    <div class="scroll-x"><${Seg} v=${tab} set=${setTab} opts=${[['map', 'World'], ['heads', 'Headlines'], ['cal', 'Calendar'], ['earn', 'Earnings'], ['bias', 'Daily bias'], ['cmp', 'Compare'], ['corr', 'Correlation'], ['tend', 'Weekly tendency']]}/></div>
    ${tab === 'map' && html`<div class="gimap"><div class="card" style=${{ padding: '10px' }}><${WorldMap} news=${news} heads=${heads} sel=${sel} setSel=${setSel}/></div>
      <div class="col" style=${{ gap: '14px', minWidth: 0 }}>${sel && html`<div class="card"><${CenterCard} k=${sel} news=${news} heads=${heads}/></div>`}<div class="card"><${MarketClock}/></div></div></div>
      <div class="grid g2"><${Headlines} heads=${heads} reload=${reloadH} busy=${busyH} limit=${8}/><${BiasBoard} M=${M} compact/></div>`}
    ${tab === 'heads' && html`<${Headlines} heads=${heads} reload=${reloadH} busy=${busyH}/>`}
    ${tab === 'cal' && html`<div class="card"><${MarketClock}/></div><${NewsCard}/>`}
    ${tab === 'earn' && html`<${EarningsCard}/>`}
    ${tab === 'bias' && html`<${BiasBoard} M=${M}/>`}
    ${tab === 'cmp' && html`<${Compare} M=${M}/>`}
    ${tab === 'corr' && html`<${Correlation} M=${M}/>`}
    ${tab === 'tend' && html`<${Tendency} M=${M}/>`}
  </div>`;
}
