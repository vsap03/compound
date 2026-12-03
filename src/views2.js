/* ================= Compound · Chart, Study, Propfirm, Progress ================= */
const TZS = -new Date().getTimezoneOffset() * 60; // show candles in local time
function resample(bars, tfMin, baseMin) {
  if (!tfMin || tfMin <= baseMin) return bars; const step = tfMin * 60; const out = []; let cur = null;
  for (const b of bars) { const k = Math.floor(b.time / step) * step; if (!cur || cur.time !== k) { cur && out.push(cur); cur = { time: k, open: b.open, high: b.high, low: b.low, close: b.close, volume: b.volume || 0 } } else { cur.high = Math.max(cur.high, b.high); cur.low = Math.min(cur.low, b.low); cur.close = b.close; cur.volume += b.volume || 0 } }
  cur && out.push(cur); return out;
}
function snapTime(bars, sec) { let lo = 0, hi = bars.length - 1; if (hi < 0) return null; if (sec <= bars[0].time) return bars[0].time; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (bars[m].time <= sec) lo = m; else hi = m - 1 } return bars[lo].time }
function useChartFor(t, S) {
  const [b, setB] = useState(null);
  const ch = t ? Object.values(S.charts).find(c => { const s = tTime(t) / 1000; return c.fam === instr(t.symbol).fam && s >= c.from - 60 && s <= c.to + 3600 }) : null;
  useEffect(() => { let live = true; setB(null); if (ch) store.getBars(ch.id).then(bars => live && setB({ bars, ch })).catch(() => { }); return () => { live = false } }, [ch?.id, t?.id]);
  return b;
}
function PriceChart({ bars, trades = [], focus, h = 440, onPick }) {
  const el = useRef();
  useEffect(() => {
    if (!window.LightweightCharts || !el.current || !bars?.length) return;
    const chart = LightweightCharts.createChart(el.current, { ...lwTheme(), height: h, autoSize: true });
    const pos = cssv('--pos'), neg = cssv('--neg');
    const cs = chart.addCandlestickSeries({ upColor: pos, downColor: neg, borderUpColor: pos, borderDownColor: neg, wickUpColor: pos, wickDownColor: neg, priceLineVisible: false });
    const shifted = bars.map(b => ({ ...b, time: b.time + TZS }));
    cs.setData(shifted);
    const mk = [];
    for (const t of trades) {
      const ten = snapTime(shifted, Math.floor(tTime(t) / 1000) + TZS), tex = t.tx ? snapTime(shifted, Math.floor(tExit(t) / 1000) + TZS) : null; const L = t.side !== 'short';
      if (ten != null) mk.push({ time: ten, position: L ? 'belowBar' : 'aboveBar', color: L ? pos : neg, shape: L ? 'arrowUp' : 'arrowDown', text: (L ? 'L ' : 'S ') + t.qty, id: t.id });
      if (tex != null) mk.push({ time: tex, position: L ? 'aboveBar' : 'belowBar', color: t.pnl >= 0 ? pos : neg, shape: 'circle', text: UIS.hide ? 'exit' : moneyK(t.pnl, { sign: true }), id: t.id });
    }
    mk.sort((a, b) => a.time - b.time); cs.setMarkers(mk);
    if (focus) {
      const lv = [focus.entry, focus.stop, focus.target, focus.exit].filter(isNum).map(Number);
      if (lv.length) cs.applyOptions({ autoscaleInfoProvider: orig => { const r = orig(); if (!r || !r.priceRange) return r; const mid = (r.priceRange.minValue + r.priceRange.maxValue) / 2; const near = lv.filter(v => Math.abs(v - mid) / mid < .03); return { ...r, priceRange: { minValue: Math.min(r.priceRange.minValue, ...near), maxValue: Math.max(r.priceRange.maxValue, ...near) } } } });
      const line = (p, c, title, st = 0) => isNum(p) && cs.createPriceLine({ price: +p, color: c, lineWidth: 1, lineStyle: st, axisLabelVisible: true, title });
      line(focus.entry, cssv('--fg2'), 'Entry'); line(focus.stop, neg, 'Stop', 2); line(focus.target, pos, 'Target', 2); line(focus.exit, focus.pnl >= 0 ? pos : neg, 'Exit', 1);
      const ten = snapTime(shifted, Math.floor(tTime(focus) / 1000) + TZS); const i = shifted.findIndex(b => b.time === ten);
      if (i >= 0) chart.timeScale().setVisibleLogicalRange({ from: Math.max(0, i - 70), to: Math.min(shifted.length - 1, i + 50) });
    } else chart.timeScale().fitContent();
    if (onPick) chart.subscribeClick(p => { if (p.hoveredObjectId) onPick(p.hoveredObjectId); else if (p.time) { const hit = trades.find(t => Math.abs(snapTime(shifted, Math.floor(tTime(t) / 1000) + TZS) - p.time) < 1); hit && onPick(hit.id) } });
    return () => chart.remove();
  }, [bars, trades, focus, store.s.settings.theme, store.s.settings.accent, UIS.hide]);
  if (!window.LightweightCharts) return html`<div class="dim" style=${{ height: h + 'px', display: 'grid', placeItems: 'center' }}>Chart engine did not load. Check your connection.</div>`;
  return html`<div ref=${el} class="tvchart" style=${{ height: h + 'px' }}></div>`;
}

function ChartImport({ onClose }) {
  const [rows, setRows] = useState(null); const [meta, setMeta] = useState({ symbol: 'MNQ', tf: 1, name: '' }); const [busy, setBusy] = useState(false);
  const load = async f => {
    const txt = await f.text(); const r = parseCSV(txt); if (r.length < 3) return toast('No bars found in that file');
    const h = r[0].map(x => x.toLowerCase().trim()); const ix = k => h.findIndex(x => x === k || x.startsWith(k));
    const iT = ix('time') >= 0 ? ix('time') : ix('date'), iO = ix('open'), iH = ix('high'), iL = ix('low'), iC = ix('close'), iV = h.findIndex(x => x.startsWith('vol'));
    if ([iT, iO, iH, iL, iC].some(i => i < 0)) return toast('Need time, open, high, low and close columns');
    const bars = []; for (const row of r.slice(1)) { const d = parseDateLoose(row[iT]); const o = +row[iO], hi = +row[iH], lo = +row[iL], c = +row[iC]; if (!d || [o, hi, lo, c].some(isNaN)) continue; bars.push({ time: Math.floor(d.getTime() / 1000), open: o, high: hi, low: lo, close: c, volume: iV >= 0 ? +row[iV] || 0 : 0 }) }
    bars.sort((a, b) => a.time - b.time); const ded = bars.filter((b, i) => !i || b.time !== bars[i - 1].time);
    const diffs = ded.slice(1, 400).map((b, i) => b.time - ded[i].time).sort((a, b) => a - b); const tf = Math.max(1, Math.round((diffs[diffs.length >> 1] || 60) / 60));
    const m = f.name.match(/^([A-Z0-9_]+)[_:]?([A-Z0-9]+!?)?/i); let sym = 'MNQ'; if (m) { const cand = normSym((f.name.split(',')[0].split('_').pop() || '')); if (INSTR[cand]) sym = cand }
    setRows(ded); setMeta({ symbol: sym, tf, name: f.name.replace(/\.csv$/i, '') });
  };
  const save = async () => { setBusy(true); const id = uid(); const chunks = await store.putBars(id, rows); store.put('charts', { id, symbol: meta.symbol, fam: instr(meta.symbol).fam, tf: +meta.tf, from: rows[0].time, to: rows[rows.length - 1].time, n: rows.length, chunks, name: meta.name, created: Date.now() }); setBusy(false); toast(`${rows.length.toLocaleString()} bars saved`); onClose(id) };
  return html`<${Modal} title="Import price data" icon=${html`<${I} n="candle"/>`} onClose=${() => onClose()} foot=${rows && html`<button class="btn btn-g" onClick=${() => onClose()}>Cancel</button><button class="btn btn-w" disabled=${busy} onClick=${save}>${busy ? 'Saving…' : 'Save chart'}</button>`}>
    ${!rows ? html`<div class="col" style=${{ gap: '12px' }}>
      <ol class="mut" style=${{ margin: 0, paddingLeft: '18px', lineHeight: 1.8, fontSize: '12px' }}><li>Open your chart in TradingView (e.g. <b>MNQ1!</b>, 1 minute) and scroll back to cover the days you want.</li><li>Top-left menu (arrow next to the chart layout) → <b>Export chart data…</b> → time format ISO or UNIX → <b>Export</b>.</li><li>Drop that CSV here. Your trades on those days plot on the candles automatically.</li></ol>
      <label class="drop"><${I} n="upload" s=${22}/><div style=${{ marginTop: '6px' }}><b>Choose TradingView CSV</b></div><input type="file" accept=".csv,text/csv" hidden onChange=${e => e.target.files[0] && load(e.target.files[0])}/></label></div>`
    : html`<div class="row"><span class="chip on">${rows.length.toLocaleString()} bars</span><span class="mut">${fmtDate(rows[0].time * 1000, { year: true })} → ${fmtDate(rows[rows.length - 1].time * 1000, { year: true })}</span></div>
      <div class="grid g3"><${Field} label="Symbol"><input class="in" list="syms" value=${meta.symbol} onInput=${e => setMeta({ ...meta, symbol: e.target.value.toUpperCase() })}/><datalist id="syms">${Object.keys(INSTR).map(k => html`<option value=${k}/>`)}</datalist><//><${Field} label="Bar size (minutes)"><input class="in tn" value=${meta.tf} onInput=${e => setMeta({ ...meta, tf: e.target.value })}/><//><${Field} label="Name"><input class="in" value=${meta.name} onInput=${e => setMeta({ ...meta, name: e.target.value })}/><//></div>
      <div class="dim" style=${{ fontSize: '11px' }}>MNQ and NQ share prices, so either symbol's bars show trades on both.</div>`}
  <//>`;
}


/* ---------- live TradingView chart (standalone app only; Claude pages block outside embeds) ---------- */
const LIVE_OK = typeof STANDALONE !== 'undefined' && STANDALONE;
/* CME/COMEX futures are blocked in embedded widgets ("only available on TradingView"), so live charts use free CFD equivalents of the same index */
const TV_PICKS = [['OANDA:NAS100USD', 'NAS100'], ['OANDA:SPX500USD', 'S&P 500'], ['OANDA:US30USD', 'Dow 30'], ['OANDA:XAUUSD', 'Gold'], ['OANDA:DE30EUR', 'DAX'], ['BITSTAMP:BTCUSD', 'BTC']];
const TV_FREE = { NQ: 'OANDA:NAS100USD', ES: 'OANDA:SPX500USD', YM: 'OANDA:US30USD', GC: 'OANDA:XAUUSD', DAX: 'OANDA:DE30EUR', RTY: 'OANDA:SPX500USD', CL: 'OANDA:WTICOUSD' };
function tvSymFor(sym) { const f = instr(sym).fam; const saved = LS.get('compound.tvsym.' + f, ''); if (saved && !/^(CME|COMEX|NYMEX|CBOT)/.test(saved)) return saved; return TV_FREE[f] || 'OANDA:NAS100USD' }
/* fills the rest of the window below it; "full" covers the whole window */
function TVLive({ symbol, interval = '5', h, studies = [], fill = false }) {
  const wrap = useRef(); const el = useRef(); const [hh, setHh] = useState(h || 560); const [full, setFull] = useState(false);
  useLayoutEffect(() => {
    if (!fill) return; const fit = () => { const r = wrap.current?.getBoundingClientRect(); if (!r) return; setHh(Math.max(420, Math.round(innerHeight - r.top - (innerWidth < 760 || isTablet() ? 100 : 64)))) };
    fit(); addEventListener('resize', fit); const t = setTimeout(fit, 120); return () => { removeEventListener('resize', fit); clearTimeout(t) };
  }, [fill]);
  useEffect(() => { if (!full) return; const k = e => e.key === 'Escape' && setFull(false); addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [full]);
  useEffect(() => {
    const box = el.current; if (!box) return; box.innerHTML = '';
    const w = document.createElement('div'); w.className = 'tradingview-widget-container__widget'; w.style.height = '100%'; w.style.width = '100%'; box.appendChild(w);
    const sc = document.createElement('script'); sc.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js'; sc.async = true;
    const light = store.s.settings.theme === 'light';
    let tz = 'Etc/UTC'; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || tz } catch (e) { }
    sc.innerHTML = JSON.stringify({ autosize: true, symbol, interval, timezone: tz, theme: light ? 'light' : 'dark', style: '1', locale: 'en', backgroundColor: light ? '#FFFFFF' : '#000000', gridColor: light ? 'rgba(10,14,30,0.06)' : 'rgba(255,255,255,0.05)', allow_symbol_change: true, withdateranges: true, hide_side_toolbar: false, details: false, calendar: false, save_image: true, studies, support_host: 'https://www.tradingview.com' });
    sc.onerror = () => { box.innerHTML = '<div class="dim" style="height:100%;display:grid;place-items:center;text-align:center;padding:20px">TradingView could not load. Check your connection, then reopen this page.</div>' };
    box.appendChild(sc);
    return () => { box.innerHTML = '' };
  }, [symbol, interval, store.s.settings.theme]);
  const height = full ? '100%' : (fill ? hh : (h || 560)) + 'px';
  return html`<div ref=${wrap} class=${'tvwrap' + (full ? ' full' : '')} style=${{ height }}>
    <button class="tvfull btn btn-g xs" onClick=${() => setFull(!full)} title=${full ? 'Exit full screen (Esc)' : 'Full screen'}><${I} n=${full ? 'x' : 'ext'} s=${13}/>${full ? 'Close' : 'Full screen'}</button>
    <div class="tradingview-widget-container" ref=${el} style=${{ position: 'absolute', inset: 0 }}></div></div>`;
}
function TVSymPicker({ sym, setSym, fam }) {
  return html`<div class="row" style=${{ gap: '6px' }}>${TV_PICKS.map(([k, l]) => html`<button key=${k} class=${'chip' + (sym === k ? ' on' : '')} onClick=${() => { setSym(k); fam && LS.set('compound.tvsym.' + fam, k) }}>${l}</button>`)}</div>`;
}

function ChartPage({ C }) {
  const { S, D } = C; const charts = Object.values(S.charts).sort((a, b) => b.to - a.to);
  const [sel, setSel] = useState(null); const [tf, setTf] = useState(0); const [bars, setBars] = useState(null); const [imp, setImp] = useState(false); const [showT, setShowT] = useState(true);
  const ch = S.charts[sel] || charts[0];
  const [mode, setMode] = useState(LIVE_OK ? LS.get('compound.chartmode', 'live') : 'replay');
  const [lsym, setLsym] = useState(() => tvSymFor(S.settings.defaultSymbol || 'MNQ')); const [liv, setLiv] = useState(LS.get('compound.tvint', '5'));
  useEffect(() => { let live = true; setBars(null); if (ch) store.getBars(ch.id).then(b => live && setBars(b)).catch(() => toast('Could not load bars')); return () => { live = false } }, [ch?.id]);
  const tfs = ch ? [1, 3, 5, 15, 30, 60, 240, 1440].filter(x => x >= ch.tf) : [];
  const view = useMemo(() => bars ? resample(bars, tf || ch?.tf, ch?.tf) : null, [bars, tf, ch?.id]);
  const inRangeTs = useMemo(() => ch ? D.ts.filter(t => instr(t.symbol).fam === ch.fam && tTime(t) / 1000 >= ch.from && tTime(t) / 1000 <= ch.to + 3600) : [], [D, ch?.id]);
  return html`<div class="page">
    <${PageHead} title="Price action" sub=${mode === 'live' ? 'Live charts from TradingView' : "TradingView's chart engine with your trades on the candles"}>
      ${ch && html`<a class="btn btn-g" href=${tvURL(ch.symbol)} target="_blank" rel="noopener"><${I} n="ext"/>Live ${ch.symbol} on TradingView</a>`}
      ${LIVE_OK && html`<${Seg} v=${mode} set=${v => { setMode(v); LS.set('compound.chartmode', v); store.emit() }} opts=${[['live', 'Live TradingView', 'chartl'], ['replay', 'My trades on candles', 'candle']]}/>`}
      ${mode === 'replay' && html`<button class="btn btn-w" onClick=${() => setImp(true)}><${I} n="upload"/>Import bars</button>`}<//>
    ${mode === 'live' ? html`<div class="bar"><${TVSymPicker} sym=${lsym} setSym=${setLsym} fam=${instr(S.settings.defaultSymbol || 'MNQ').fam}/><span class="sp"></span><${Seg} sm v=${liv} set=${v => { setLiv(v); LS.set('compound.tvint', v) }} opts=${[['1', '1m'], ['5', '5m'], ['15', '15m'], ['60', '1h'], ['240', '4h'], ['D', '1D']]}/></div>
      <${TVLive} symbol=${lsym} interval=${liv} fill/>
      <div class="dim" style=${{ fontSize: '11px' }}>CME futures can only be charted live on TradingView's own site, so this uses the same indexes as CFDs (NAS100 moves with NQ/MNQ). Search any other symbol in the chart's toolbar. To see your own entries on the candles, switch to "My trades on candles".</div>`
    : !charts.length ? html`<div class="grid g2">
      <div class="card" style=${{ padding: '26px' }}><h3 style=${{ fontSize: '16px' }}>See every entry on real candles</h3><p class="mut" style=${{ fontSize: '12.5px', lineHeight: 1.6 }}>Compound draws with TradingView's own charting library. Live TradingView widgets can't run inside this page, so bring the bars in once: export chart data from TradingView and drop the CSV here. Each trade then shows its entry arrow, exit, stop and target on the exact candles, and every trade's detail page gets its own zoomed chart.</p>
        <div class="row"><button class="btn btn-w" onClick=${() => setImp(true)}><${I} n="upload"/>Import TradingView CSV</button><a class="btn btn-g" href=${tvURL(S.settings.defaultSymbol || 'MNQ')} target="_blank" rel="noopener"><${I} n="ext"/>Open ${S.settings.defaultSymbol || 'MNQ'} chart</a></div></div>
      <div class="card" style=${{ padding: '26px' }}><div class="lbl" style=${{ marginBottom: '12px' }}>Also works</div><div class="col" style=${{ gap: '12px', fontSize: '12.5px' }}>
        <div class="row" style=${{ flexWrap: 'nowrap', alignItems: 'flex-start', gap: '10px' }}><${I} n="image"/><span><b>Paste chart screenshots</b> straight into any trade. In TradingView, the camera icon → Copy image, then paste.</span></div>
        <div class="row" style=${{ flexWrap: 'nowrap', alignItems: 'flex-start', gap: '10px' }}><${I} n="link"/><span><b>Snapshot links</b> (tradingview.com/x/…) saved on the trade open in one tap.</span></div>
        <div class="row" style=${{ flexWrap: 'nowrap', alignItems: 'flex-start', gap: '10px' }}><${I} n="spark"/><span><b>AI review</b> reads your screenshots and grades the entry against your strategy.</span></div></div></div></div>`
    : html`<div class="bar"><select class="sel" style=${{ width: 'auto', minWidth: '220px' }} value=${ch?.id} onChange=${e => { setSel(e.target.value); setTf(0) }}>${charts.map(c => html`<option value=${c.id}>${c.symbol} · ${c.tf}m · ${fmtDate(c.from * 1000)}–${fmtDate(c.to * 1000)}</option>`)}</select>
        <${Seg} sm v=${tf || ch.tf} set=${setTf} opts=${tfs.map(x => [x, x >= 1440 ? '1D' : x >= 60 ? x / 60 + 'h' : x + 'm'])}/>
        <label class="row" style=${{ gap: '6px', fontSize: '11.5px', cursor: 'pointer' }}><input type="checkbox" checked=${showT} onChange=${e => setShowT(e.target.checked)}/>My trades (${inRangeTs.length})</label>
        <span class="sp"></span><button class="btn btn-t xs" onClick=${() => UI.confirm({ title: 'Delete this chart data?', body: `${ch.n.toLocaleString()} bars of ${ch.symbol}. Your trades are not affected.`, onYes: () => { store.delBars(ch.id, ch.chunks); store.del('charts', ch.id); setSel(null) } })}><${I} n="trash" s=${14}/>Delete</button></div>
      <div class="card" style=${{ padding: '10px' }}>${view ? html`<${PriceChart} bars=${view} trades=${showT ? inRangeTs : []} h=${520} onPick=${id => UI.open('detail', { id, list: inRangeTs.map(t => t.id) })}/>` : html`<div class="dim" style=${{ height: '520px', display: 'grid', placeItems: 'center' }}>Loading bars…</div>`}</div>
      ${inRangeTs.length > 0 && html`<div class="card" style=${{ padding: 0 }}><div class="ch" style=${{ padding: '14px 20px 0' }}><span class="lbl">Trades on this chart</span></div><${TradeTable} ts=${inRangeTs} S=${S}/></div>`}`}
    ${imp && html`<${ChartImport} onClose=${id => { setImp(false); if (id) setSel(id) }}/>`}
  </div>`;
}

/* ---------------- Study ---------------- */
function ColumnArt() {
  const lines = []; for (let i = 0; i < 26; i++) { const x = 46 + i * 3.4; lines.push(html`<line key=${i} x1=${x} x2=${x} y1="70" y2="300" stroke="var(--fg2)" stroke-width=${i % 3 === 0 ? 1.4 : .7} opacity=${.35 + .5 * Math.sin(i / 26 * Math.PI)}/>`) }
  return html`<svg viewBox="0 0 220 330" width="190" style=${{ maxWidth: '100%', height: 'auto', opacity: .85 }} aria-hidden="true">
    <path d="M20 54 Q30 22 60 30 Q80 10 110 22 Q140 10 160 30 Q190 22 200 54 Z" fill="none" stroke="var(--fg2)" stroke-width="1.2" opacity=".7"/>
    <circle cx="40" cy="48" r="13" fill="none" stroke="var(--fg2)" opacity=".6"/><circle cx="180" cy="48" r="13" fill="none" stroke="var(--fg2)" opacity=".6"/>
    <rect x="30" y="58" width="160" height="10" fill="none" stroke="var(--fg2)" opacity=".6"/>${lines}
    <rect x="34" y="300" width="152" height="10" fill="none" stroke="var(--fg2)" opacity=".6"/><rect x="24" y="310" width="172" height="12" fill="none" stroke="var(--fg2)" opacity=".5"/></svg>`;
}
function Study({ C }) {
  const { S, D } = C; const [tab, setTab] = useState('home'); const [open, setOpen] = useState(null); const [q, setQ] = useState(''); const [focus, setFocus] = useState(false); const [src, setSrc] = useState('yt'); const [link, setLink] = useState(''); const [tr, setTr] = useState('');
  const notes = Object.values(S.notes).sort((a, b) => (b.u || 0) - (a.u || 0));
  const qi = useMemo(() => (new Date().getDate() + new Date().getMonth()) % QUOTES.length, []); const Q = QUOTES[qi];
  const wk = [0, 1, 2, 3, 4, 5, 6].map(i => { const k = dayKey(addDays(weekStart(new Date()), i)); return { l: DOW[i][0], v: S.days[k]?.study || 0, k } });
  const wkMin = sum(wk, x => x.v); const todayMin = S.days[todayKey()]?.study || 0;
  const newNote = (p = {}) => { const n = store.put('notes', { title: '', body: '', created: Date.now(), folder: 'General', ...p }); setOpen(n.id); setTab('notes') };
  const shown = notes.filter(n => !q || (n.title + ' ' + n.body).toLowerCase().includes(q.toLowerCase()));
  return html`<div class="page">
    <${PageHead} title="Study room" sub=${`${notes.length} notes · ${Object.keys(S.boards).length} boards · ${wkMin} min this week`}>
      <${Seg} v=${tab} set=${setTab} opts=${[['home', 'Home', 'home'], ['notes', 'Notes', 'note'], ['boards', 'Boards', 'board']]}/>
      <button class="btn btn-g" onClick=${() => newNote()}><${I} n="plus"/>New note</button><span class="pill"><${I} n="clock" s=${14}/><b>${todayMin}</b> min</span><button class="btn btn-w" onClick=${() => setFocus(true)}>Close the door</button><//>
    ${tab === 'home' && html`
      <div class="card" style=${{ padding: 'clamp(22px,4vw,48px)', display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto', gap: '24px', alignItems: 'center', background: 'radial-gradient(90% 120% at 100% 0%,var(--accs),transparent 60%),var(--card)' }}>
        <div><div style=${{ fontWeight: 700, marginBottom: '18px' }}>Time.</div><div class="quote">${Q.q}</div><div class="lbl" style=${{ marginTop: '26px', letterSpacing: '.12em' }}>${Q.a}</div></div><div class="hide-m"><${ColumnArt}/></div></div>
      <div class="row"><${Seg} v=${src} set=${setSrc} opts=${[['yt', 'YouTube video', 'yt'], ['tr', 'My trade', 'chartl']]}/><span class="mut" style=${{ fontSize: '12px' }}>Study from a video, your own trade, or both.</span></div>
      ${src === 'yt' ? html`<div class="search" style=${{ height: '48px' }}><${I} n="link"/><input placeholder="What video are these notes from? Paste a YouTube link" value=${link} onInput=${e => setLink(e.target.value)} onKeyDown=${e => { if (e.key === 'Enter' && link.trim()) { newNote({ yt: link.trim(), title: 'Video notes' }); setLink('') } }}/><button class="btn btn-w xs" disabled=${!link.trim()} onClick=${() => { newNote({ yt: link.trim(), title: 'Video notes' }); setLink('') }}>Start notes</button></div>`
        : html`<div class="row" style=${{ flexWrap: 'nowrap' }}><select class="sel" value=${tr} onChange=${e => setTr(e.target.value)}><option value="">Pick a trade to study</option>${D.ts.slice(0, 150).map(t => html`<option value=${t.id}>${fmtDate(t.t)} · ${t.symbol} ${t.side} · ${money(t.pnl, { sign: true })}</option>`)}</select><button class="btn btn-w sm" disabled=${!tr} onClick=${() => { const t = S.trades[tr]; newNote({ trade: tr, title: `Study: ${t.symbol} ${fmtDate(t.t)}` }) }}>Start notes</button></div>`}
      <div class="grid g2">
        <div class="card row" style=${{ gap: '18px', flexWrap: 'nowrap' }}><${Ring} v=${Math.min(100, wkMin / 300 * 100)} size=${72}>${Math.round(wkMin / 300 * 100)}%</${Ring}><div style=${{ flex: 1 }}><div class="lbl">This week</div><div style=${{ fontSize: '23px', fontWeight: 800 }}>${wkMin} min</div><div class="mut" style=${{ fontSize: '11.5px' }}>Today ${todayMin} min · goal 300 min/week</div></div><div style=${{ width: '180px' }}><${Bars} data=${wk} h=${90} fmt=${v => v + 'm'} color="var(--acc)"/></div></div>
        <div class="card"><div class="ch"><span class="lbl">Recent</span><span class="sp"></span><button class="lnk" onClick=${() => setTab('notes')}>All notes →</button></div>${notes.length ? notes.slice(0, 5).map(n => html`<button key=${n.id} class="row" style=${{ width: '100%', padding: '8px 0', borderBottom: '1px solid var(--line)', flexWrap: 'nowrap' }} onClick=${() => { setOpen(n.id); setTab('notes') }}><${I} n=${n.yt ? 'yt' : n.trade ? 'chartl' : 'note'}/><b style=${{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>${n.title || 'Untitled'}</b><span class="sp"></span><span class="dim" style=${{ fontSize: '10.5px' }}>${fmtDate(n.u)}</span></button>`) : html`<div class="empty" style=${{ padding: '20px' }}><b>No notes yet.</b><button class="lnk" onClick=${() => newNote()}>Start a blank note</button></div>`}</div>
      </div>`}
    ${tab === 'notes' && html`<div class="grid notesg">
      <div class="col" style=${{ gap: '8px' }}><div class="search"><${I} n="search"/><input placeholder="Search notes" value=${q} onInput=${e => setQ(e.target.value)}/></div>
        ${shown.map(n => html`<button key=${n.id} class=${'acct' + (open === n.id ? ' on' : '')} onClick=${() => setOpen(n.id)}><div class="row" style=${{ flexWrap: 'nowrap' }}><${I} n=${n.yt ? 'yt' : n.trade ? 'chartl' : 'note'} s=${14}/><b style=${{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>${n.title || 'Untitled'}</b></div><div class="dim" style=${{ fontSize: '10.5px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>${(n.body || '').slice(0, 80) || 'Empty'}</div></button>`)}
        ${!shown.length && html`<div class="dim" style=${{ padding: '10px' }}>No notes.</div>`}</div>
      ${S.notes[open] ? html`<${NoteEditor} key=${open} n=${S.notes[open]} S=${S} onDel=${() => setOpen(null)}/>` : html`<${Empty} icon="note" title="Pick a note" body="Or start one from a video or a trade."><button class="btn btn-w" onClick=${() => newNote()}>New note</button><//>`}</div>`}
    ${tab === 'boards' && html`<${Boards} S=${S}/>`}
    ${focus && html`<${Focus} onClose=${() => setFocus(false)} quote=${Q}/>`}
  </div>`;
}
function NoteEditor({ n, S, onDel }) {
  const up = p => store.put('notes', { ...S.notes[n.id], ...p }, 700); const t = n.trade && S.trades[n.trade];
  const ytId = (n.yt || '').match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{6,})/)?.[1];
  return html`<div class="card col" style=${{ gap: '12px' }}>
    <div class="row" style=${{ flexWrap: 'nowrap' }}><input class="in" style=${{ fontSize: '17.5px', fontWeight: 700, border: 0, background: 'transparent', padding: '4px 0' }} placeholder="Untitled" value=${n.title} onInput=${e => up({ title: e.target.value })}/><button class="ib" onClick=${() => UI.confirm({ title: 'Delete note?', body: 'This cannot be undone.', onYes: () => { store.del('notes', n.id); onDel() } })} aria-label="Delete note"><${I} n="trash"/></button></div>
    <div class="row" style=${{ gap: '8px' }}>
      <input class="in" style=${{ maxWidth: '160px' }} placeholder="Folder" value=${n.folder || ''} onInput=${e => up({ folder: e.target.value })}/>
      <div class="search" style=${{ flex: 1, minWidth: '220px' }}><${I} n="yt"/><input placeholder="YouTube link" value=${n.yt || ''} onInput=${e => up({ yt: e.target.value })}/>${ytId && html`<a class="btn btn-t xs" href=${'https://www.youtube.com/watch?v=' + ytId} target="_blank" rel="noopener">Watch<${I} n="ext" s=${12}/></a>`}</div>
    </div>
    ${t && html`<button class="row card tight" style=${{ flexWrap: 'nowrap', gap: '10px' }} onClick=${() => UI.open('detail', { id: t.id })}><${I} n="chartl"/><b>${t.symbol}</b><${Side} s=${t.side}/><span class="dim">${fmtDate(t.t)}</span><span class="sp"></span><${Money} v=${tradeCalc(t, S.settings).pnl}/></button>`}
    <textarea class="ta" style=${{ minHeight: '46vh', fontSize: '13px', lineHeight: 1.7, background: 'transparent', border: 0, padding: 0, boxShadow: 'none' }} placeholder=${'Write as you watch.\n\n• Key idea\n• How it applies to my MNQ trading\n• Rule I will test this week'} value=${n.body} onInput=${e => up({ body: e.target.value })}></textarea>
    <div class="row dim" style=${{ fontSize: '10.5px' }}><span>Saved automatically</span><span class="sp"></span><${AskBtn} label="Turn into rules" q=${`Here are my study notes titled "${n.title}":\n\n${n.body}\n\nTurn these into 3-5 testable trading rules for my strategy and journal checklist.`} C=${{ go: UI.go }}/></div>
  </div>`;
}
function Boards({ S }) {
  const boards = Object.values(S.boards).sort((a, b) => (a.created || 0) - (b.created || 0)); const [sel, setSel] = useState(boards[0]?.id); const b = S.boards[sel] || boards[0]; const [lb, setLb] = useState(null);
  const add = () => { const n = store.put('boards', { name: 'New board', items: [], created: Date.now() }); setSel(n.id) };
  return html`<div class="col" style=${{ gap: '14px' }}>
    <div class="row">${boards.map(x => html`<button key=${x.id} class=${'chip' + (b?.id === x.id ? ' on' : '')} style=${{ height: '30px' }} onClick=${() => setSel(x.id)}>${x.name} · ${(x.items || []).length}</button>`)}<button class="btn btn-g sm" onClick=${add}><${I} n="plus"/>New board</button></div>
    ${!b ? html`<${Empty} icon="board" title="No boards yet" body="Boards are visual swipe files: A+ examples, your worst mistakes, model setups. Paste screenshots straight in."><button class="btn btn-w" onClick=${add}>Create a board</button><//>`
    : html`<div class="card col" style=${{ gap: '12px' }}>
      <div class="row"><input class="in" style=${{ fontSize: '16px', fontWeight: 700, border: 0, background: 'transparent', maxWidth: '420px', padding: 0 }} value=${b.name} onInput=${e => store.put('boards', { ...b, name: e.target.value }, 700)}/><span class="sp"></span><button class="btn btn-t xs" onClick=${() => UI.confirm({ title: 'Delete board?', body: 'Its images are removed.', onYes: () => store.del('boards', b.id) })}><${I} n="trash" s=${13}/>Delete board</button></div>
      <${ShotsEdit} shots=${[]} set=${v => store.put('boards', { ...b, items: [...(b.items || []), ...v.map(x => ({ ...x, cap: '' }))] })} label="Add images to this board"/>
      <div style=${{ columns: '3 260px', columnGap: '12px' }}>${(b.items || []).map((it, i) => html`<div key=${it.id || i} style=${{ breakInside: 'avoid', marginBottom: '12px', borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--line)', background: 'var(--card2)' }}>
        <img src=${it.url} alt="" style=${{ display: 'block', width: '100%', cursor: 'zoom-in' }} onClick=${() => setLb(it.url)}/>
        <div class="row" style=${{ padding: '8px', flexWrap: 'nowrap' }}><input class="in" style=${{ border: 0, background: 'transparent', padding: '2px 0' }} placeholder="Caption" value=${it.cap || ''} onInput=${e => { const items = [...b.items]; items[i] = { ...it, cap: e.target.value }; store.put('boards', { ...b, items }, 700) }}/><button class="ib" onClick=${() => store.put('boards', { ...b, items: b.items.filter((_, j) => j !== i) })} aria-label="Remove"><${I} n="x" s=${14}/></button></div></div>`)}</div>
    </div>`}${lb && html`<${Lightbox} src=${lb} onClose=${() => setLb(null)}/>`}</div>`;
}
function Focus({ onClose, quote }) {
  const [t0] = useState(Date.now()); const [now, setNow] = useState(Date.now()); const [goal, setGoal] = useState(25);
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 500); let wl; navigator.wakeLock?.request('screen').then(w => wl = w).catch(() => { }); return () => { clearInterval(i); wl?.release?.() } }, []);
  const sec = Math.floor((now - t0) / 1000); const m = Math.floor(sec / 60), s = sec % 60;
  const end = () => { const mins = Math.max(0, Math.round(sec / 60)); if (mins) { const k = todayKey(); const d = store.s.days[k] || { id: k }; store.put('days', { ...d, id: k, study: (d.study || 0) + mins }); toast(`${mins} min of study logged`) } onClose() };
  return html`<div class="focus"><div class="lbl">Door closed · goal ${goal} min</div><div class="t">${pad(m)}:${pad(s)}</div>
    <div class="prog big" style=${{ width: 'min(420px,80vw)' }}><i style=${{ width: clamp(sec / 60 / goal * 100) + '%' }}></i></div>
    <${Seg} sm v=${goal} set=${setGoal} opts=${[[25, '25m'], [50, '50m'], [90, '90m']]}/>
    <div class="quote" style=${{ fontSize: 'clamp(18px,2.4vw,26px)', maxWidth: '34ch', color: 'var(--mut)' }}>${quote.q}</div>
    <button class="btn btn-w" onClick=${end}><${I} n="stop"/>Open the door · log time</button></div>`;
}

/* ---------------- Propfirm ---------------- */
function delPayout(p) { const adj = Object.values(store.s.adjust).find(x => x.payout === p.id); store.del('payouts', p.id); adj && store.del('adjust', adj.id); toast('Payout deleted', { label: 'Undo', fn: () => { store.put('payouts', p); adj && store.put('adjust', adj) } }) }
function delBlown(b) { store.del('blown', b.id); toast('Entry deleted', { label: 'Undo', fn: () => store.put('blown', b) }) }
const RowAct = ({ onEdit, onDel, what }) => html`<td class="ract" onClick=${e => e.stopPropagation()}><span class="row" style=${{ gap: '2px', flexWrap: 'nowrap', justifyContent: 'flex-end' }}><button class="ib" title=${'Edit ' + what} aria-label=${'Edit ' + what} onClick=${onEdit}><${I} n="edit" s=${14}/></button>${onDel && html`<button class="ib del" title=${'Delete ' + what} aria-label=${'Delete ' + what} onClick=${onDel}><${I} n="trash" s=${14}/></button>`}</span></td>`;

function CertWall({ S }) {
  const list = certList(S);
  if (!list.length) return html`<${Empty} icon="cert" title="Your wall is empty, for now" body="Passed evals and paid payouts turn into certificates here automatically. Each one saves as an image you can share."/>`;
  return html`<div class="row" style=${{ marginBottom: '-6px' }}><span class="lbl">${list.length} certificate${list.length > 1 ? 's' : ''}</span><span class="sp"></span><span class="dim" style=${{ fontSize: '10.5px' }}>Tap one to save or share it</span></div>
    <div class="grid g3">${list.map(c => html`<button class="cert certb" key=${c.id} onClick=${() => UI.open('cert', { c })}>
      <div class="row"><${Mark} s=${22}/><span class="lbl">${c.k === 'pay' ? 'Payout certificate' : 'Evaluation passed'}</span><span class="sp"></span><span class="certshare"><${I} n="send" s=${14}/></span></div>
      <div><div class="amt tn">${money(c.amount, { dec: 0 })}</div><div class="mut">${firmById(c.firm).name}${c.label ? ' · ' + c.label : ''}</div></div>
      <div class="row"><span class="mono dim" style=${{ fontSize: '9.5px' }}>${(S.settings.name || '').toUpperCase()} · ${fmtDate(parseDay(c.d), { year: true }).toUpperCase()}</span></div>
      <div class="seal">${c.firm && html`<${FirmLogo} id=${c.firm} s=${40}/>`}</div></button>`)}</div>`;
}

function PayoutsTab({ S }) {
  const [pf, setPf] = useState(() => LS.get('compound.payf', [])); const setF = v => { setPf(v); LS.set('compound.payf', v) };
  const all = Object.values(S.payouts); const firms = [...new Set(all.map(p => payoutFirm(S, p)).filter(Boolean))];
  const on = pf.filter(f => firms.includes(f)); const list = on.length ? all.filter(p => on.includes(payoutFirm(S, p))) : all;
  const paid = sum(list.filter(p => p.status === 'paid'), payNet);
  return html`<div class="card"><div class="ch"><h3>Payouts</h3><span class="sub tn">${list.length} · <span class="pos">${money(paid, { dec: 0 })}</span> paid</span><span class="sp"></span><button class="btn btn-w sm" onClick=${() => UI.open('payout')}><${I} n="plus"/>Record payout</button></div>
    ${firms.length > 1 && html`<div class="row" style=${{ gap: '6px', marginBottom: '14px' }}><button class=${'chip' + (!on.length ? ' on' : '')} onClick=${() => setF([])}>All firms</button>${firms.map(f => html`<button key=${f} class=${'chip firmchip' + (on.includes(f) ? ' on' : '')} onClick=${() => setF(on.includes(f) ? on.filter(x => x !== f) : [...on, f])}><${FirmLogo} id=${f} s=${16}/>${firmById(f).name}</button>`)}</div>`}
    ${list.length ? html`<div style=${{ marginBottom: '14px' }}><${Bars} h=${170} color="var(--pos)" data=${[...list].sort((a, b) => a.d < b.d ? -1 : 1).map(p => ({ l: fmtDate(parseDay(p.d)), v: p.amount, sub: S.accounts[p.account]?.label || firmById(payoutFirm(S, p)).name }))}/></div>
      <div class="scroll-x"><table class="tbl"><thead><tr><th>Date</th><th>Firm · account</th><th>Status</th><th>Note</th><th class="r">Fees paid</th><th class="r">Requested</th><th class="r">In bank</th><th class="ract"></th></tr></thead><tbody>${[...list].sort((a, b) => a.d < b.d ? 1 : -1).map(p => { const f = payoutFirm(S, p); return html`<tr class="click" key=${p.id} onClick=${() => UI.open('payout', { id: p.id })}><td>${fmtDate(parseDay(p.d), { year: true })}</td><td><span class="row" style=${{ gap: '8px', flexWrap: 'nowrap' }}>${f && html`<${FirmLogo} id=${f} s=${20}/>`}<span>${f ? firmById(f).name : '—'}${S.accounts[p.account] ? ' · ' + S.accounts[p.account].label : p.acctLabel ? ' · ' + p.acctLabel : ''}</span>${!p.account && html`<span class="chip" style=${{ height: '20px' }}>previous</span>`}</span></td><td><span class=${'status ' + (p.status === 'paid' ? 'st-passed' : 'st-active')}>${p.status}</span></td><td class="mut">${p.note}</td><td class="r tn mut">${!p.account && +p.fee ? money(+p.fee, { dec: 0 }) : ''}</td><td class="r tn mut">${money(p.amount)}</td><td class="r pos" style=${{ fontWeight: 700 }} title=${payNet(p) !== +p.amount ? `Split ${p.split || 100}% → ${money(payRecv(p))} on ${p.via || "Rise"}, −${money(+p.xfer || 0)} transfer` : ""}>${money(payNet(p))}</td><${RowAct} what="payout" onEdit=${() => UI.open('payout', { id: p.id })} onDel=${() => UI.confirm({ title: 'Delete this payout?', body: `${money(p.amount, { show: true })} from ${f ? firmById(f).name : 'this account'} comes off your totals.`, onYes: () => delPayout(p) })}/></tr>` })}</tbody></table></div>`
      : html`<${Empty} icon="wallet" title="No payouts yet" body="Record each withdrawal, from any prop firm. Compound shows your real prop ROI: payouts against every fee you paid."><button class="btn btn-w" onClick=${() => UI.open('payout')}>Record payout</button><//>`}</div>`;
}

function Spending({ S }) {
  const rows = useMemo(() => firmSpend(S).sort((a, b) => b.spent - a.spent), [store.v]);
  const [pick, setPick] = useState(() => LS.get('compound.spendf', []));
  const setP = v => { setPick(v); LS.set('compound.spendf', v) };
  const [adding, setAdding] = useState(false);
  const valid = pick.filter(Boolean); const on = valid.length ? valid : null;
  const zero = f => ({ firm: f, blownN: 0, blownFees: 0, liveN: 0, liveFees: 0, paid: 0, payN: 0, spent: 0, net: 0 });
  const shown = on ? on.map(f => rows.find(r => r.firm === f) || zero(f)) : rows;
  const chipFirms = [...new Set([...rows.map(r => r.firm), ...valid])];
  const tot = { spent: sum(shown, r => r.spent), blownFees: sum(shown, r => r.blownFees), blownN: sum(shown, r => r.blownN), liveN: sum(shown, r => r.liveN), paid: sum(shown, r => r.paid) }; tot.net = tot.paid - tot.spent;
  const hist = Object.values(S.blown || {}).filter(b => !on || on.includes(b.firm)).sort((a, b) => (b.d || '') < (a.d || '') ? -1 : 1);
  const dead = Object.values(S.accounts).filter(a => a.status === 'blown' && (!on || on.includes(a.firm)));
  const prevPays = Object.values(S.payouts).filter(p => !p.account && p.firm && (!on || on.includes(p.firm))).sort((a, b) => a.d < b.d ? 1 : -1);
  const tog = f => setP(valid.includes(f) ? valid.filter(x => x !== f) : [...valid, f]);
  return html`
    <div class="card"><div class="ch"><h3>What prop firms have cost you</h3><span class="sp"></span><button class="btn btn-g sm" onClick=${() => UI.open('payout', {})}><${I} n="wallet"/>Previous payout</button><button class="btn btn-w sm" onClick=${() => UI.open('blown')}><${I} n="plus"/>Add blown account</button></div>
      <div class="row" style=${{ gap: '6px', marginBottom: adding ? '10px' : '14px' }}><button class=${'chip' + (!on ? ' on' : '')} onClick=${() => setP([])}>All firms</button>${chipFirms.map(f => html`<button key=${f} class=${'chip firmchip' + (valid.includes(f) ? ' on' : '')} onClick=${() => tog(f)}><${FirmLogo} id=${f} s=${16}/>${firmById(f).name}</button>`)}<button class=${'chip' + (adding ? ' on' : '')} onClick=${() => setAdding(!adding)}><${I} n="search" s=${12}/>Any prop firm</button>${on && html`<span class="dim" style=${{ fontSize: '10.5px' }}>${on.length} selected · tap more to add</span>`}</div>
      ${adding && html`<div class="card tight" style=${{ marginBottom: '14px', background: 'var(--bg)' }}><${FirmPick} v=${null} set=${f => { if (!valid.includes(f)) setP([...valid, f]); setAdding(false) }}/></div>`}
      <div class="grid g5 keep2">
        <${Kpi} small k="Total spent" v=${html`<span class="neg">${money(tot.spent, { dec: 0 })}</span>`} s=${on ? on.map(f => firmById(f).name).join(', ') : 'all firms'}/>
        <${Kpi} small k="Lost to blown accounts" v=${money(tot.blownFees, { dec: 0 })} s=${tot.blownN + ' account' + (tot.blownN === 1 ? '' : 's') + ' blown'}/>
        <${Kpi} small k="Avg cost per blow-up" v=${tot.blownN ? money(tot.blownFees / tot.blownN, { dec: 0 }) : '—'}/>
        <${Kpi} small k="Payouts" v=${html`<span class="pos">${money(tot.paid, { dec: 0 })}</span>`}/>
        <${Kpi} small k="Net" v=${html`<span class=${cls(tot.net)}>${money(tot.net, { sign: true, dec: 0 })}</span>`} s=${tot.spent ? 'ROI ' + pct(tot.net / tot.spent, 0) : ''}/>
      </div></div>
    ${!rows.length && !on ? html`<${Empty} icon="flame" title="No spending logged yet" body="Add the accounts you blew before Compound, with what you paid for each. You will see exactly what every firm has cost you, and what it paid back."><button class="btn btn-w" onClick=${() => UI.open('blown')}>Add blown account</button><//>`
    : html`<div class="grid g2">
      <div class="card"><div class="ch"><span class="lbl">Spent vs paid out, per firm</span></div>
        <div class="col" style=${{ gap: '12px' }}>${shown.map(r => { const mx = Math.max(1, ...shown.map(x => Math.max(x.spent, x.paid))); return html`<div key=${r.firm} class="col" style=${{ gap: '5px' }}>
          <div class="row" style=${{ gap: '8px' }}><${FirmLogo} id=${r.firm} s=${20}/><b style=${{ fontSize: '12px' }}>${firmById(r.firm).name}</b><span class="sp"></span><span class=${'tn ' + cls(r.net)} style=${{ fontWeight: 700, fontSize: '12px' }}>${money(r.net, { sign: true, dec: 0 })}</span></div>
          <div class="spbar"><i class="neg" style=${{ width: (r.spent / mx * 100) + '%' }}></i></div><div class="spbar"><i class="pos" style=${{ width: (r.paid / mx * 100) + '%' }}></i></div>
          <div class="dim tn" style=${{ fontSize: '10.5px' }}>${money(r.spent, { dec: 0 })} spent · ${money(r.paid, { dec: 0 })} paid out · ${r.blownN} blown${r.liveN ? ' · ' + r.liveN + ' tracked' : ''}${r.payFees ? ' · ' + money(r.payFees, { dec: 0 }) + ' fees on paid accounts' : ''}</div></div>` })}</div></div>
      <div class="card" style=${{ padding: 0 }}><div class="ch" style=${{ padding: '16px 20px 0' }}><span class="lbl">Per firm</span></div><div class="scroll-x"><table class="tbl"><thead><tr><th>Firm</th><th class="r">Blown</th><th class="r">Fees lost</th><th class="r">Total spent</th><th class="r">Payouts</th><th class="r">Net</th></tr></thead><tbody>
        ${shown.map(r => html`<tr key=${r.firm} class="click" onClick=${() => tog(r.firm)}><td><span class="row" style=${{ gap: '8px', flexWrap: 'nowrap' }}><${FirmLogo} id=${r.firm} s=${18}/>${firmById(r.firm).name}</span></td><td class="r tn">${r.blownN}</td><td class="r tn neg">${money(r.blownFees, { dec: 0 })}</td><td class="r tn">${money(r.spent, { dec: 0 })}</td><td class="r tn pos">${money(r.paid, { dec: 0 })}</td><td class=${'r tn ' + cls(r.net)} style=${{ fontWeight: 700 }}>${money(r.net, { sign: true, dec: 0 })}</td></tr>`)}
        ${shown.length > 1 && html`<tr><td><b>Total</b></td><td class="r tn"><b>${tot.blownN}</b></td><td class="r tn neg"><b>${money(tot.blownFees, { dec: 0 })}</b></td><td class="r tn"><b>${money(tot.spent, { dec: 0 })}</b></td><td class="r tn pos"><b>${money(tot.paid, { dec: 0 })}</b></td><td class=${'r tn ' + cls(tot.net)}><b>${money(tot.net, { sign: true, dec: 0 })}</b></td></tr>`}
      </tbody></table></div></div></div>
      ${prevPays.length > 0 && html`<div class="card" style=${{ padding: 0 }}><div class="ch" style=${{ padding: '16px 20px 0' }}><span class="lbl">Previous payouts · ${prevPays.length}</span><span class="sp"></span><button class="btn btn-t xs" onClick=${() => UI.open('payout')}><${I} n="plus" s=${13}/>Add</button></div>
        <div class="scroll-x"><table class="tbl"><thead><tr><th>Date</th><th>Firm</th><th>Account</th><th class="r">Fees paid</th><th class="r">Payout</th><th class="ract"></th></tr></thead><tbody>
          ${prevPays.map(p => html`<tr key=${p.id} class="click" onClick=${() => UI.open('payout', { id: p.id })}><td class="tn">${fmtDate(parseDay(p.d), { year: true })}</td><td><span class="row" style=${{ gap: '8px', flexWrap: 'nowrap' }}><${FirmLogo} id=${p.firm} s=${18}/>${firmById(p.firm).name}</span></td><td class="mut">${p.acctLabel || ''}</td><td class="r tn neg">${+p.fee ? money(+p.fee, { dec: 0 }) : html`<span class="dim">add fees</span>`}</td><td class="r tn pos" style=${{ fontWeight: 700 }}>${money(p.amount, { dec: 0 })}</td><${RowAct} what="payout" onEdit=${() => UI.open('payout', { id: p.id })} onDel=${() => UI.confirm({ title: 'Delete this payout?', body: `${money(p.amount, { show: true })} from ${firmById(p.firm).name} comes off your totals.`, onYes: () => delPayout(p) })}/></tr>`)}
        </tbody></table></div></div>`}
      <div class="card" style=${{ padding: 0 }}><div class="ch" style=${{ padding: '16px 20px 0' }}><span class="lbl">Blown accounts · ${hist.length + dead.length}</span><span class="sp"></span><button class="btn btn-t xs" onClick=${() => UI.open('blown')}><${I} n="plus" s=${13}/>Add</button></div>
        <div class="scroll-x"><table class="tbl"><thead><tr><th>Blown on</th><th>Firm</th><th>Account</th><th>Stage</th><th class="r">Count</th><th class="r">Fees</th><th>Note</th><th class="ract"></th></tr></thead><tbody>
          ${hist.map(b => html`<tr key=${b.id} class="click" onClick=${() => UI.open('blown', { id: b.id })}><td class="tn">${b.d ? fmtDate(parseDay(b.d), { year: true }) : '—'}</td><td><span class="row" style=${{ gap: '8px', flexWrap: 'nowrap' }}><${FirmLogo} id=${b.firm} s=${18}/>${firmById(b.firm).name}</span></td><td class="mut">${b.size ? '$' + (b.size / 1000) + 'K' : ''}${b.plan ? ' · ' + b.plan : ''}</td><td><span class="chip">${b.stage === 'funded' ? 'Funded' : 'Eval'}</span></td><td class="r tn">${(+b.count || 1) > 1 ? html`<span class="chip" style=${{ height: '20px' }}>×${b.count}</span>` : 1}</td><td class="r tn neg" style=${{ fontWeight: 700 }}>${money(blownCost(b), { dec: 0 })}</td><td class="mut">${b.note || ''}</td><${RowAct} what="entry" onEdit=${() => UI.open('blown', { id: b.id })} onDel=${() => UI.confirm({ title: 'Delete this entry?', body: `${money(blownCost(b), { show: true })} of fees comes off your spending totals.`, onYes: () => delBlown(b) })}/></tr>`)}
          ${dead.map(a => html`<tr key=${a.id} class="click" onClick=${() => UI.open('account', { id: a.id })}><td class="tn">${a.blownAt ? fmtDate(parseDay(String(a.blownAt).slice(0, 10)), { year: true }) : '—'}</td><td><span class="row" style=${{ gap: '8px', flexWrap: 'nowrap' }}><${FirmLogo} id=${a.firm} s=${18}/>${firmById(a.firm).name}</span></td><td class="mut">${a.label}</td><td><span class="chip">${a.type === 'funded' ? 'Funded' : 'Eval'}</span></td><td class="r tn">1</td><td class="r tn neg" style=${{ fontWeight: 700 }}>${money(acctCost(a), { dec: 0 })}</td><td class="mut">tracked in Compound</td><${RowAct} what="account" onEdit=${() => UI.open('account', { id: a.id })}/></tr>`)}
        </tbody></table></div></div>`}`;
}

function PropSearch({ S, accs, q, setQ }) {
  const ql = q.trim().toLowerCase(); const norm = x => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, ''); const qn = norm(ql);
  const hit = n => !!ql && (String(n || '').toLowerCase().includes(ql) || (qn && norm(n).includes(qn)));
  const used = new Set([...accs.map(a => a.firm), ...Object.values(S.blown || {}).map(b => b.firm), ...Object.values(S.payouts).map(p => p.firm)].filter(x => String(x || '').startsWith('x:')));
  const firms = [...FIRMS.filter(f => f.id !== 'personal'), ...[...used].map(customFirm)].filter(f => hit(f.name)).slice(0, 12);
  const mine = accs.filter(a => hit(a.label) || hit(firmById(a.firm).name)).slice(0, 8);
  const go = (m, p) => { UI.open(m, p); setQ('') };
  return html`<div class="psrch">
    <div class="search"><${I} n="search" s=${14}/><input placeholder="Search prop firms or your accounts — add an account, blown account or payout" value=${q} onInput=${e => setQ(e.target.value)} onKeyDown=${e => { if (e.key === 'Escape') setQ(''); if (e.key === 'Enter' && firms[0] && !mine.length) go('account', { firm: firms[0].id }) }}/>${q && html`<button class="btn btn-t xs" onClick=${() => setQ('')}><${I} n="x" s=${12}/></button>`}</div>
    ${ql && html`<div class="card psres">
      ${mine.length > 0 && html`<div class="lbl">Your accounts</div>${mine.map(a => html`<button key=${a.id} class="psrow" onClick=${() => go('acct', { id: a.id })}><${FirmLogo} id=${a.firm} s=${26}/><span class="nm"><b>${a.label}</b><small>${firmById(a.firm).name} · ${a.type} · ${a.status}</small></span><${I} n="right" s=${14}/></button>`)}`}
      ${firms.length > 0 && html`<div class="lbl">Prop firms</div>${firms.map(f => html`<div key=${f.id} class="psrow"><${FirmLogo} id=${f.id} s=${26}/><span class="nm"><b>${f.name}</b><small>${f.market === 'cfd' ? 'CFD · ' + (f.platform || 'MT5') : 'Futures'}</small></span>
        <span class="psact"><button class="btn btn-w xs" onClick=${() => go('account', { firm: f.id })}><${I} n="plus" s=${12}/>Account</button><button class="btn btn-g xs" onClick=${() => go('blown', { firm: f.id })}>Blown</button><button class="btn btn-g xs" onClick=${() => go('payout', { firm: f.id })}>Payout</button></span></div>`)}`}
      ${!firms.length && !mine.length && html`<div class="psrow"><span class="nm"><b>No match for “${q.trim()}”</b><small>Add it as a custom firm</small></span><span class="psact"><button class="btn btn-w xs" onClick=${() => go('account', { firm: 'x:' + q.trim() })}><${I} n="plus" s=${12}/>Account</button><button class="btn btn-g xs" onClick=${() => go('blown', { firm: 'x:' + q.trim() })}>Blown</button><button class="btn btn-g xs" onClick=${() => go('payout', { firm: 'x:' + q.trim() })}>Payout</button></span></div>`}
    </div>`}
  </div>`;
}
function Propfirm({ C }) {
  const { S } = C; const [tab, setTab] = useState(() => LS.get('compound.ptab', 'accounts')); const setTabS = v => { setTab(v); LS.set('compound.ptab', v) }; const [arch, setArch] = useState(false); const [pq, setPq] = useState('');
  const { all } = useMemo(() => computeTrades(S, { mode: 'all', dedupe: false }), [store.v]);
  const accs = Object.values(S.accounts).sort((a, b) => (a.created || 0) - (b.created || 0));
  const st = a => acctState(a, all, Object.values(S.adjust).filter(x => x.account === a.id));
  const groups = [['eval', 'Evals'], ['funded', 'Funded'], ['live', 'Live & personal']].map(([k, l]) => [l, accs.filter(a => a.type === k && a.status === 'active')]);
  const archived = accs.filter(a => a.status !== 'active');
  const payouts = Object.values(S.payouts).filter(p => p.status === 'paid'); const paid = sum(payouts, payNet);
  const hist = Object.values(S.blown || {});
  const spent = sum(accs, acctCost) + sum(hist, blownCost) + payoutFees(S);
  const passed = accs.filter(a => a.status === 'passed' || a.type === 'funded').length, blown = accs.filter(a => a.status === 'blown').length + sum(hist, b => Math.max(1, +b.count || 1));
  return html`<div class="page">
    <${PageHead} title="Prop firms" sub="Every eval, funded account and payout in one place"><${Seg} v=${tab} set=${setTabS} opts=${[['accounts', 'Accounts'], ['spend', 'Spending'], ['payouts', 'Payouts'], ['certs', 'Certificates'], ['firms', 'Firms']]}/><//>
    <${PropSearch} S=${S} accs=${accs} q=${pq} setQ=${setPq}/>
    <div class="grid g6 keep2">
      <${Kpi} small k="Active evals" v=${accs.filter(a => a.type === 'eval' && a.status === 'active').length}/><${Kpi} small k="Funded" v=${accs.filter(a => a.type === 'funded' && a.status === 'active').length}/>
      <${Kpi} small k="Fees spent" v=${money(spent, { dec: 0 })}/><${Kpi} small k="Payouts" v=${html`<span class="pos">${money(paid, { dec: 0 })}</span>`}/>
      <${Kpi} small k="Net prop P&L" v=${html`<span class=${cls(paid - spent)}>${money(paid - spent, { sign: true, dec: 0 })}</span>`} s=${spent ? 'ROI ' + pct((paid - spent) / spent, 0) : ''}/><${Kpi} small k="Pass rate" v=${passed + blown ? pct(passed / (passed + blown), 0) : '—'} s=${`${passed} passed · ${blown} blown`}/>
    </div>
    <${DreamMeter} S=${S} paid=${paid} spent=${spent}/>
    ${tab === 'accounts' && html`
      <button class="card" style=${{ borderStyle: 'dashed', textAlign: 'center', padding: '14px', color: 'var(--fg2)', fontWeight: 600 }} onClick=${() => UI.open('account')}><span class="row" style=${{ justifyContent: 'center' }}><${I} n="plus"/>Add another account</span></button>
      ${!accs.length && html`<${Empty} icon="building" title="No prop accounts yet" body="Add your Lucid, Tradeify or any other account. Compound tracks drawdown, daily limit, consistency and your distance to target from the trades you log."><button class="btn btn-w" onClick=${() => UI.open('account')}>Add account</button><//>`}
      ${groups.filter(g => g[1].length).map(([l, list]) => html`<div key=${l}><div class="lbl" style=${{ marginBottom: '10px' }}>${l} · ${list.length}</div><div class="grid" style=${{ gridTemplateColumns: 'repeat(auto-fill,minmax(330px,1fr))' }}>${list.map(a => html`<${PropCard} key=${a.id} a=${a} st=${st(a)} S=${S}/>`)}</div></div>`)}
      <div class="card tight row"><${I} n="wallet"/><span class="mut">Already funded? Add the account and track it here.</span><span class="sp"></span><button class="btn btn-w sm" onClick=${() => UI.open('account')}>Add funded account</button></div>
      ${archived.length > 0 && html`<div><button class="sech" onClick=${() => setArch(!arch)} style=${{ width: '100%' }}><span class="lbl">Archive · ${archived.length}</span><${I} n="down" c="chev"/></button>${arch && html`<div class="grid" style=${{ gridTemplateColumns: 'repeat(auto-fill,minmax(330px,1fr))' }}>${archived.map(a => html`<${PropCard} key=${a.id} a=${a} st=${st(a)} S=${S}/>`)}</div>`}</div>`}`}
    ${tab === 'spend' && html`<${Spending} S=${S}/>`}
    ${tab === 'payouts' && html`<${PayoutsTab} S=${S}/>`}
    ${tab === 'certs' && html`<${CertWall} S=${S}/>`}
    ${tab === 'firms' && html`<div class="grid" style=${{ gridTemplateColumns: 'repeat(auto-fill,minmax(250px,1fr))' }}>${FIRMS.map(f => { const fa = accs.filter(a => a.firm === f.id); const fs = sum(fa, a => (+a.cost || 0) + (+a.activation || 0)); const fp = sum(payouts.filter(p => S.accounts[p.account]?.firm === f.id), p => p.amount);
      return html`<div class="card" key=${f.id}><div class="row" style=${{ flexWrap: 'nowrap' }}><${FirmLogo} id=${f.id} s=${42}/><div style=${{ minWidth: 0 }}><b>${f.name}</b><div class="dim" style=${{ fontSize: '10.5px' }}>${f.plans.join(' · ')}</div></div></div>
        <div class="grid g3" style=${{ marginTop: '14px', gap: '6px' }}><div><div class="lbl">Accts</div><b>${fa.length}</b></div><div><div class="lbl">Spent</div><b>${moneyK(fs)}</b></div><div><div class="lbl">Paid</div><b class="pos">${moneyK(fp)}</b></div></div>
        <div class="row" style=${{ marginTop: '12px', gap: '6px' }}><label class="btn btn-g xs"><${I} n="upload" s=${12}/>Logo<input type="file" accept="image/*" hidden onChange=${async e => { const f0 = e.target.files[0]; if (!f0) return; const b = await shrinkImage(f0, 160, .9); const d = await blobToData(b); store.setSettings({ firmLogos: { ...S.settings.firmLogos, [f.id]: d } }) }}/></label>${S.settings.firmLogos?.[f.id] && html`<button class="btn btn-t xs" onClick=${() => { const fl = { ...S.settings.firmLogos }; delete fl[f.id]; store.setSettings({ firmLogos: fl }) }}>Reset</button>`}${f.url && html`<a class="btn btn-t xs" href=${f.url} target="_blank" rel="noopener">Site<${I} n="ext" s=${12}/></a>`}<span class="sp"></span><button class="btn btn-g xs" onClick=${() => UI.open('account', { firm: f.id })}><${I} n="plus" s=${12}/>Add</button></div></div>` })}</div>`}
  </div>`;
}
function PropCard({ a, st, S }) {
  const [bal, setBal] = useState(''); const [mc, setMc] = useState(false); const [menu, setMenu] = useState(false);
  const f = firmById(a.firm); const tradingNow = st.days[todayKey()] != null; const sparkVals = st.hist.map(h => h.b);
  const range = (st.target ? st.start + st.target : st.peak + (+a.mll || 1000)) - st.floor; const pos = clamp((st.bal - st.floor) / (range || 1) * 100);
  const z = clamp((st.start - st.floor) / (range || 1) * 100);
  const danger = st.left < (+a.mll || 1) * .3;
  const openDetail = e => { if (e.target.closest('button,input,textarea,select,a,.menu')) return; UI.open('acct', { id: a.id }) };
  return html`<div class="card pac click" role="button" tabindex="0" title="Open account details" onClick=${openDetail} onKeyDown=${e => e.key === 'Enter' && e.target === e.currentTarget && UI.open('acct', { id: a.id })} style=${{ borderColor: danger && a.status === 'active' ? 'rgba(255,90,110,.35)' : undefined }}>
    <div class="row" style=${{ flexWrap: 'nowrap', gap: '10px' }}><${FirmLogo} id=${a.firm} s=${38}/><div style=${{ minWidth: 0, flex: 1 }}><div class="row" style=${{ gap: '8px', flexWrap: 'nowrap' }}><b style=${{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>${f.name} ${(+a.size / 1000)}K ${a.plan ? '· ' + a.plan : ''}</b></div>
      <div class="row" style=${{ gap: '6px', marginTop: '3px' }}><span class=${'status st-' + (a.status === 'active' ? (a.type === 'funded' ? 'funded' : 'active') : a.status)}>${a.status === 'active' ? (a.type === 'eval' ? 'Eval' : a.type === 'funded' ? 'Funded' : 'Live') : a.status}</span><span class="chip">${a.label}</span>${acctMarket(a) === 'cfd' && html`<span class="chip">CFD · ${firmById(a.firm).platform || 'MT5'}</span>`}${tradingNow && html`<span class="chip pos">● Trading today</span>`}${a.mode === 'paper' && html`<span class="chip">Paper</span>`}</div></div>
      <div style=${{ position: 'relative' }}><button class="ib" onClick=${() => setMenu(!menu)} aria-label="Account menu"><${I} n="menu"/></button>
        <${Menu} open=${menu} onClose=${() => setMenu(false)} style=${{ right: 0, top: '36px' }}>
          <button onClick=${() => { setMenu(false); UI.open('acct', { id: a.id }) }}><${I} n="eye"/>All details</button>
          <button onClick=${() => { setMenu(false); UI.open('account', { id: a.id }) }}><${I} n="edit"/>Edit rules</button>
          <button onClick=${() => { setMenu(false); UI.open('payout', { account: a.id }) }}><${I} n="wallet"/>Record payout</button>
          <button onClick=${() => { setMenu(false); setMc(true) }}><${I} n="layers"/>Pass probability</button>
          <hr/>${a.type === 'eval' && a.status === 'active' && html`<button onClick=${() => { setMenu(false); UI.open('fund', { id: a.id }) }}><${I} n="trophy"/>Passed · upgrade to funded</button><button onClick=${() => { setMenu(false); store.put('accounts', { ...a, status: 'passed', passedAt: todayKey() }); toast('Eval marked passed.') }}><${I} n="check"/>Mark passed only</button>`}
          ${a.status === 'active' && html`<button onClick=${() => { setMenu(false); store.put('accounts', { ...a, status: 'blown', blownAt: todayKey() }) }}><${I} n="x"/>Mark blown</button>`}
          ${a.status !== 'active' && html`<button onClick=${() => { setMenu(false); store.put('accounts', { ...a, status: 'active' }) }}><${I} n="rotate"/>Reactivate</button>`}
          <hr/><button style=${{ color: 'var(--neg)' }} onClick=${() => { setMenu(false); UI.open('delacct', { id: a.id }) }}><${I} n="trash"/>Delete account</button>
        <//></div></div>
    <div class="row" style=${{ alignItems: 'flex-end' }}><div><div class="lbl">Balance</div><div class="bal">${money(st.bal, { dec: 0 })}</div></div><span class="sp"></span><div style=${{ textAlign: 'right' }}><div class=${'tn ' + cls(st.profit)} style=${{ fontSize: '16.5px', fontWeight: 800 }}>${money(st.profit, { sign: true, dec: 0 })}</div><${Spark} vals=${sparkVals} w=${110} h=${30}/></div></div>
    ${a.type === 'eval' && a.status === 'active' && st.target > 0 && st.toGo <= 0 && html`<button class="fundcta" onClick=${() => UI.open('fund', { id: a.id })}><${I} n="trophy" s=${16}/><span><b>Target hit</b><small>Upgrade to funded with its own rules</small></span><${I} n="right" s=${16}/></button>`}
    ${a.fundedId && S.accounts[a.fundedId] && html`<button class="chip" style=${{ alignSelf: 'flex-start', cursor: 'pointer' }} onClick=${() => UI.open('acct', { id: a.fundedId })}><${I} n="check" s=${12}/>Funded as ${S.accounts[a.fundedId].label}</button>`}
    <div><div class="row" style=${{ justifyContent: 'space-between', marginBottom: '8px' }}><span class="lbl" style=${{ color: danger ? 'var(--neg)' : undefined }}>${money(st.left, { dec: 0 })} left</span>${st.toGo != null && html`<span class="lbl" style=${{ color: 'var(--fg)' }}>${st.toGo > 0 ? money(st.toGo, { dec: 0 }) + ' to go' : 'Target hit'}</span>`}</div>
      <div class="gauge"><span class="z" style=${{ left: z + '%' }}></span><span class="mk" style=${{ left: `calc(${pos}% - 1.5px)` }}></span></div>
      <div class="row dim mono" style=${{ justifyContent: 'space-between', fontSize: '9px', marginTop: '6px' }}><span>Floor ${money(st.floor, { dec: 0 })}</span><span>${st.target ? 'Target ' + money(st.start + st.target, { dec: 0 }) : 'Peak ' + money(st.peak, { dec: 0 })}</span></div></div>
    <div class="col" style=${{ gap: '6px' }}>
      ${st.dll ? html`<div class="kv"><span>Daily left</span><b class=${st.dllLeft < st.dll * .3 ? 'neg' : ''}>${money(st.dllLeft, { dec: 0 })}</b></div>` : null}
      <div class="kv"><span>Peak ${a.dd === 'eod' ? '(EOD)' : ''}</span><b>${money(a.dd === 'eod' ? st.eodPeak : st.peak, { dec: 0 })}</b></div>
      ${st.consLimit ? html`<div class="kv"><span>Consistency · best day ${pct(st.consUsed, 0)} of ${pct(st.consLimit, 0)}</span><b class=${st.consOk ? 'pos' : 'neg'}>${st.consOk ? 'OK' : 'Need +' + money(st.consNeed, { dec: 0 })}</b></div>` : null}
      <div class="kv"><span>Trading days</span><b>${st.tradingDays}${a.minDays ? ' / ' + a.minDays : ''}</b></div>
    </div>
    ${a.status === 'active' && html`<div style=${{ background: 'var(--bg)', borderRadius: '12px', padding: '10px 12px', border: '1px solid var(--line)' }}><div class="lbl" style=${{ marginBottom: '8px' }}>Update balance</div>
      <div class="row" style=${{ flexWrap: 'nowrap' }}><div class="inwrap" style=${{ flex: 1 }}><span class="pre">$</span><input class="in tn" style=${{ fontWeight: 700 }} placeholder=${Math.round(st.bal)} value=${bal} onInput=${e => setBal(e.target.value)}/></div><button class="btn btn-w sm" onClick=${() => { if (!isNum(bal)) return; const d = +bal - st.bal; if (Math.abs(d) > .004) store.put('adjust', { id: uid(), account: a.id, v: Math.round(d * 100) / 100, d: new Date().toISOString(), note: 'Balance sync' }); setBal(''); toast('Balance updated') }}>Update</button></div></div>`}
    <div class="row"><span class="dim" style=${{ fontSize: '11px' }}>Trades (${st.trades.length})</span><span class="sp"></span><button class="btn btn-t xs" onClick=${() => UI.open('assign', { account: a.id })}><${I} n="plus" s=${12}/>Assign</button>${st.trades.length > 0 && html`<button class="btn btn-t xs" onClick=${() => UI.open('detail', { id: st.trades[st.trades.length - 1].id, list: st.trades.map(t => t.id).reverse() })}>View</button>`}</div>
    ${mc && html`<${MonteModal} a=${a} st=${st} S=${S} onClose=${() => setMc(false)}/>`}
  </div>`;
}
function AssignTrades({ account, onClose }) {
  const S = store.s; const { all } = computeTrades(S, { mode: 'all', dedupe: false }); const un = all.filter(t => !t.account); const [sel, setSel] = useState([]);
  return html`<${Modal} title=${'Assign trades to ' + (S.accounts[account]?.label || '')} size="wide" onClose=${onClose} foot=${html`<button class="btn btn-g" onClick=${onClose}>Cancel</button><button class="btn btn-w" disabled=${!sel.length} onClick=${() => { sel.forEach(id => store.patch('trades', id, { account })); toast(`${sel.length} trades assigned`); onClose() }}>Assign ${sel.length || ''}</button>`}>
    ${un.length ? html`<div class="col" style=${{ gap: '6px', maxHeight: '60vh', overflow: 'auto' }}>${un.map(t => { const on = sel.includes(t.id); return html`<button key=${t.id} class="row" style=${{ padding: '9px 10px', borderRadius: '10px', background: 'var(--card)', flexWrap: 'nowrap', width: '100%', gap: '10px' }} onClick=${() => setSel(on ? sel.filter(x => x !== t.id) : [...sel, t.id])}><span class=${'chk' + (on ? ' on' : '')} style=${{ width: 'auto' }}><span class="bx">${on && html`<${I} n="check" w=${3}/>`}</span></span><span class="dim tn">${fmtDate(t.t)} ${fmtTime(t.t)}</span><b>${t.symbol}</b><${Side} s=${t.side}/><span class="sp"></span><${Money} v=${t.pnl}/></button>` })}</div>` : html`<div class="mut">Every trade already has an account.</div>`}<//>`;
}
function MonteModal({ a, st, S, onClose }) {
  const { ts } = computeTrades(S, { mode: 'all' }); const pnls = ts.map(t => t.pnl).filter(v => v != null);
  const [per, setPer] = useState(S.settings.maxTrades || 3); const [scale, setScale] = useState(1);
  const res = useMemo(() => monteCarlo(pnls.map(p => p * scale), { toGo: st.toGo || null, room: st.left, dll: st.dll, perDay: per, maxTrades: 300 }), [per, scale, pnls.length]);
  return html`<${Modal} title="Pass probability" icon=${html`<${I} n="layers"/>`} size="wide" onClose=${onClose}>
    ${!res ? html`<div class="mut">Log at least 5 trades so Compound can resample your real results.</div>` : html`
    <p class="mut" style=${{ margin: 0 }}>3,000 simulated paths that resample your own ${pnls.length} trade results, against this account's ${money(st.left, { dec: 0, show: true })} of room${st.toGo ? ` and ${money(st.toGo, { dec: 0, show: true })} to target` : ''}.</p>
    <div class="grid g4 keep2"><${Kpi} small k=${st.toGo ? 'Reach target' : 'Survive 300 trades'} v=${html`<span class="pos">${pct(st.toGo ? res.pass : res.open + res.pass, 0)}</span>`}/><${Kpi} small k="Hit max loss" v=${html`<span class="neg">${pct(res.blow, 0)}</span>`}/><${Kpi} small k="Median trades to pass" v=${res.med || '—'}/><${Kpi} small k="Undecided" v=${pct(res.open, 0)}/></div>
    <${MCChart} res=${res} top=${st.toGo} bot=${-st.left}/>
    <div class="grid g2"><${Field} label=${'Size multiplier · ' + scale + '×'} hint="What if you traded bigger or smaller?"><input type="range" min="0.25" max="3" step="0.25" value=${scale} onInput=${e => setScale(+e.target.value)}/><//><${Field} label=${'Trades per day · ' + per}><input type="range" min="1" max="10" value=${per} onInput=${e => setPer(+e.target.value)}/><//></div>`}<//>`;
}
function MCChart({ res, top, bot, h = 260 }) {
  const [ref, W] = useWidth(700); const H = h, L = 56, R = 10, T = 10, B = 20; const curves = res.curves; const maxN = Math.max(...curves.map(c => c.length));
  const all = curves.flat(); let mn = Math.min(bot ?? 0, ...all), mx = Math.max(top ?? 0, ...all);
  const X = i => L + i / (maxN - 1 || 1) * (W - L - R), Y = v => T + (mx - v) / (mx - mn || 1) * (H - T - B);
  return html`<div ref=${ref}><svg class="svgc" viewBox=${`0 0 ${W} ${H}`} width=${W} height=${H} style=${{ display: 'block', maxWidth: '100%' }}>
    ${niceTicks(mn, mx, 4).filter(t => t >= mn && t <= mx).map(t => html`<g key=${t}><line x1=${L} x2=${W - R} y1=${Y(t)} y2=${Y(t)} stroke="var(--line)" stroke-dasharray="2 4"/><text x=${L - 8} y=${Y(t) + 3} text-anchor="end">${moneyK(t, { show: true })}</text></g>`)}
    ${curves.map((c, i) => html`<polyline key=${i} points=${c.map((v, j) => X(j) + ',' + Y(v)).join(' ')} fill="none" stroke=${c[c.length - 1] >= (top ?? Infinity) ? 'var(--pos)' : c[c.length - 1] <= bot ? 'var(--neg)' : 'var(--acc)'} stroke-width="1" opacity=".35"/>`)}
    ${top != null && html`<line x1=${L} x2=${W - R} y1=${Y(top)} y2=${Y(top)} stroke="var(--pos)" stroke-width="1.5"/>`}<line x1=${L} x2=${W - R} y1=${Y(bot)} y2=${Y(bot)} stroke="var(--neg)" stroke-width="1.5"/>
    <line x1=${L} x2=${W - R} y1=${Y(0)} y2=${Y(0)} stroke="var(--line3)"/></svg></div>`;
}

/* ---------------- Progress (replaces referral points) ---------------- */
function Progress({ C }) {
  const { S, D } = C; const all = Object.values(S.trades);
  const days = S.days; const dk = new Set([...all.map(t => dayKey(t.t)), ...Object.keys(days).filter(k => days[k].review || days[k].plan || days[k].study)]);
  let xp = 0; for (const t of all) xp += 5 + ((t.notes || '').length > 12 ? 4 : 0) + (t.grade ? 2 : 0) + ((t.shots || []).length ? 4 : 0); for (const k in days) { const d = days[k]; xp += (d.plan ? 10 : 0) + (d.review ? 15 : 0) + (d.study || 0) } xp += Object.values(S.payouts).length * 150 + Object.values(S.notes).length * 5;
  const lvl = Math.floor(Math.sqrt(xp / 60)) + 1; const cur = 60 * (lvl - 1) ** 2, nxt = 60 * lvl ** 2;
  let streak = 0; { let d = new Date(); if (!dk.has(dayKey(d))) d = addDays(d, -1); while (true) { const wd = d.getDay(); if (wd === 0 || wd === 6) { d = addDays(d, -1); continue } if (dk.has(dayKey(d))) { streak++; d = addDays(d, -1) } else break; if (streak > 999) break } }
  const s = stats(D.ts); const greenWeeks = [...groupBy(D.ts, t => dayKey(weekStart(t.t))).values()].filter(w => sum(w, t => t.pnl) > 0).length;
  const ruleTrades = all.filter(t => t.rules === true).length; const studyMin = sum(Object.values(days), d => d.study || 0);
  const badges = [['First trade', all.length >= 1, 'book'], ['10 trades', all.length >= 10, 'list'], ['50 trades', all.length >= 50, 'layers'], ['100 trades', all.length >= 100, 'trophy'], ['First green week', greenWeeks >= 1, 'chartl'], ['5 green weeks', greenWeeks >= 5, 'flame'], ['5-day streak', streak >= 5, 'flame'], ['20 rule-perfect trades', ruleTrades >= 20, 'shield'], ['First payout', Object.values(S.payouts).length >= 1, 'wallet'], ['Funded', Object.values(S.accounts).some(a => a.type === 'funded' || a.status === 'passed'), 'cert'], ['10 hours of study', studyMin >= 600, 'column'], ['Strategy written', Object.keys(S.strategies).length >= 1, 'target']];
  const weeks = 26; const start = addDays(weekStart(new Date()), -7 * (weeks - 1)); const cells = [];
  for (let i = 0; i < weeks * 7; i++) { const d = addDays(start, i); const k = dayKey(d); const n = all.filter(t => dayKey(t.t) === k).length + (days[k]?.review ? 2 : 0) + (days[k]?.plan ? 1 : 0) + (days[k]?.study ? 1 : 0); cells.push({ k, n, fut: d > new Date() }) }
  return html`<div class="page">
    <${PageHead} title="Progress" sub="Process over outcome. These only go up when you do the work."/>
    <div class="grid g3">
      <div class="card row" style=${{ gap: '18px', flexWrap: 'nowrap' }}><${Ring} v=${(xp - cur) / (nxt - cur) * 100} size=${86} w=${8}>L${lvl}</${Ring}><div><div class="lbl">Level</div><div style=${{ fontSize: '24.5px', fontWeight: 900 }}>${xp.toLocaleString()} XP</div><div class="mut" style=${{ fontSize: '11.5px' }}>${(nxt - xp).toLocaleString()} XP to level ${lvl + 1}</div></div></div>
      <div class="card row" style=${{ gap: '16px', flexWrap: 'nowrap' }}><span class="logo" style=${{ width: '56px', height: '56px', background: 'linear-gradient(140deg,#FF8A4C,#F3B43F)' }}><${I} n="flame" s=${26}/></span><div><div class="lbl">Journal streak</div><div style=${{ fontSize: '24.5px', fontWeight: 900 }}>${streak} day${streak === 1 ? '' : 's'}</div><div class="mut" style=${{ fontSize: '11.5px' }}>Weekdays with a trade, plan or review</div></div></div>
      <div class="card"><div class="lbl">How XP is earned</div><div class="mut" style=${{ fontSize: '11.5px', lineHeight: 1.7, marginTop: '6px' }}>Trade logged 5 · with notes +4 · screenshot +4 · graded +2<br/>Plan 10 · review 15 · study 1/min · payout 150</div></div>
    </div>
    <div class="card"><div class="ch"><span class="lbl">Last 26 weeks</span><span class="sp"></span><span class="legend"><span><i style=${{ background: 'var(--card2)' }}></i>none</span><span><i style=${{ background: 'var(--acc)', opacity: .4 }}></i>some</span><span><i style=${{ background: 'var(--acc)' }}></i>full day</span></span></div>
      <div class="scroll-x"><div class="hm">${cells.map(c => html`<i key=${c.k} title=${c.k + ' · ' + c.n} style=${{ background: c.fut ? 'transparent' : c.n ? 'var(--acc)' : undefined, opacity: c.n ? Math.min(1, .25 + c.n / 6) : 1 }}></i>`)}</div></div></div>
    <div><div class="lbl" style=${{ marginBottom: '12px' }}>Milestones · ${badges.filter(b => b[1]).length}/${badges.length}</div>
      <div class="grid" style=${{ gridTemplateColumns: 'repeat(auto-fill,minmax(140px,1fr))' }}>${badges.map(([n, got, ic]) => html`<div key=${n} class="card tight" style=${{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', textAlign: 'center', opacity: got ? 1 : .5 }}><div class=${'badge' + (got ? ' got' : '')}><${I} n=${ic} c=${got ? 'gold' : 'dim'}/></div><b style=${{ fontSize: '11.5px' }}>${n}</b></div>`)}</div></div>
  </div>`;
}
