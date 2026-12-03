/* ================= Backtest: TradingView chart + bar-by-bar replay simulator ================= */
const BT_CONTRACTS = { NQ: ['MNQ', 'NQ'], ES: ['MES', 'ES'], YM: ['MYM', 'YM'], RTY: ['M2K', 'RTY'], GC: ['MGC', 'GC'], CL: ['MCL', 'CL'] };
const BT_TF = [['5m', '5m'], ['15m', '15m'], ['1h', '1h'], ['1d', '1D']];
const TV_SYM = { NQ: 'CME_MINI:NQ1!', ES: 'CME_MINI:ES1!', YM: 'CBOT_MINI:YM1!', RTY: 'CME_MINI:RTY1!', GC: 'COMEX:GC1!', CL: 'NYMEX:CL1!', EURUSD: 'FX:EURUSD', GBPUSD: 'FX:GBPUSD', USDJPY: 'FX:USDJPY', AUDUSD: 'FX:AUDUSD', GBPJPY: 'FX:GBPJPY', BTC: 'BITSTAMP:BTCUSD', XAUUSD: 'OANDA:XAUUSD' };
function btPv(sym, contract, px) {
  if (BT_CONTRACTS[sym]) return instr(contract).pv || 1;
  if (sym === 'BTC') return 1;
  if (/JPY$/.test(sym)) return 100000 / (px || 150);
  if (/^USD/.test(sym)) return 100000 / (px || 1);
  return 100000; // EURUSD, GBPUSD, AUDUSD: $ per 1.0 move per lot
}
const nyOffCache = {};
function nyShift(t) { const k = Math.floor(t / 86400); if (nyOffCache[k] == null) { const d = new Date(t * 1000); const p = nyParts(+d); nyOffCache[k] = Math.round((Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi) - Math.floor(+d / 60000) * 60000) / 1000) } return t + nyOffCache[k] }

function TVChart({ sym }) {
  const [s, setS] = useState(TV_SYM[sym] || 'CME_MINI:NQ1!'); const [iv, setIv] = useState('5');
  const lt = document.documentElement.classList.contains('lt');
  const src = `https://s.tradingview.com/widgetembed/?symbol=${encodeURIComponent(s)}&interval=${iv}&hidesidetoolbar=0&symboledit=1&saveimage=1&toolbarbg=${lt ? 'ffffff' : '000000'}&studies=%5B%5D&theme=${lt ? 'light' : 'dark'}&style=1&timezone=America%2FNew_York&withdateranges=1&hideideas=1&locale=en`;
  return html`<div class="card" style=${{ padding: '12px' }}>
    <div class="row" style=${{ gap: '8px', marginBottom: '10px' }}><input class="in" style=${{ width: '190px', height: '32px' }} list="tvsyms" value=${s} onChange=${e => setS(e.target.value.toUpperCase())}/><datalist id="tvsyms">${Object.values(TV_SYM).map(v => html`<option value=${v}/>`)}</datalist>
      <${Seg} sm v=${iv} set=${setIv} opts=${[['1', '1m'], ['5', '5m'], ['15', '15m'], ['60', '1h'], ['240', '4h'], ['D', '1D']]}/><span class="sp"></span>
      <a class="btn btn-g sm" href=${'https://www.tradingview.com/chart/?symbol=' + encodeURIComponent(s)} target="_blank" rel="noopener"><${I} n="right" s=${13}/>Open with Bar Replay</a></div>
    <iframe class="tvf" key=${src} src=${src} title="TradingView chart" allowtransparency="true" allow="fullscreen"></iframe>
    <div class="dim" style=${{ fontSize: '10.5px', marginTop: '8px' }}>Free TradingView chart with every drawing tool. TradingView's own Bar Replay needs their site (free account): use the button above. Or use Replay here, which logs straight into your journal.</div></div>`;
}

function Replay() {
  const S = store.s; const [idx] = useRemote('barsidx', BARS_BASE + 'index.json', 60 * 60000);
  const [cfg, setCfg0] = useState(() => ({ sym: 'NQ', tf: '5m', contract: 'MNQ', qty: 2, sl: 20, rr: 2, speed: 2, setup: '', ...(LS.get('compound.bt.cfg', {}) || {}) }));
  const setCfg = x => setCfg0(o => { const n = { ...o, ...x }; LS.set('compound.bt.cfg', n); return n });
  const [data, setData] = useState(null); const [err, setErr] = useState(''); const [cur, setCur] = useState(0); const [play, setPlay] = useState(false);
  const [pos, setPos] = useState(null); const [log, setLog] = useState(() => LS.get('compound.bt.log', []) || []);
  const el = useRef(); const ch = useRef({}); const posRef = useRef(null); posRef.current = pos;
  const saveLog = l => { setLog(l); LS.set('compound.bt.log', l) }; const addLog = tr => setLog(l => { const n = [...l, tr]; LS.set('compound.bt.log', n); return n });
  const [ready, setReady] = useState(0); const [jk, setJk] = useState(0);
  // load bars
  useEffect(() => { let off = false; setData(null); setErr(''); setPos(null);
    fetch(BARS_BASE + `${cfg.sym}_${cfg.tf}.json`, { cache: 'force-cache' }).then(r => r.ok ? r.json() : Promise.reject(r.status)).then(d => { if (off) return; d.n = d.t.length; d.ts = d.t.map(nyShift); setData(d); const lo = Math.min(300, d.n - 2), hi = Math.max(lo + 1, d.n - 200); setCur(lo + Math.floor(Math.random() * (hi - lo))); setJk(k => k + 1) })
      .catch(() => !off && setErr(`No ${cfg.tf} data for ${cfg.sym} yet. Try another timeframe.`)); return () => { off = true } }, [cfg.sym, cfg.tf]);
  // build chart
  useEffect(() => {
    if (!data || !el.current || !window.LightweightCharts) return; const th = lwTheme();
    const c = LightweightCharts.createChart(el.current, { ...th, layout: { ...th.layout, attributionLogo: false }, autoSize: true, rightPriceScale: { borderVisible: false }, timeScale: { borderVisible: false, timeVisible: cfg.tf !== '1d', rightOffset: 8 }, crosshair: { mode: 0 } });
    const pos = cssv('--pos'), neg = cssv('--neg');
    const s = c.addCandlestickSeries({ upColor: pos, downColor: neg, wickUpColor: pos, wickDownColor: neg, borderVisible: false, priceFormat: { type: 'price', precision: Math.min(5, String(data.c[0]).split('.')[1]?.length || 2), minMove: 10 ** -(Math.min(5, String(data.c[0]).split('.')[1]?.length || 2)) } });
    ch.current = { c, s, lines: [] }; setReady(r => r + 1); return () => { c.remove(); ch.current = {} };
  }, [data, store.s.settings.otheme, store.s.settings.oacc]);
  const bar = i => ({ time: data.ts[i], open: data.o[i], high: data.h[i], low: data.l[i], close: data.c[i] });
  // full redraw on jump
  useEffect(() => { const { s, c } = ch.current; if (!s || !data) return; const a = Math.max(0, cur - 1200); const arr = []; for (let i = a; i <= cur; i++) arr.push(bar(i)); s.setData(arr); c.timeScale().scrollToRealTime() }, [ready, jk]);
  const drawLines = p => { const { s } = ch.current; if (!s) return; ch.current.lines.forEach(l => s.removePriceLine(l)); ch.current.lines = []; if (!p) return;
    ch.current.lines = [[p.entry, 'Entry', cssv('--acc')], [p.sl, 'SL', cssv('--neg')], [p.tp, 'TP', cssv('--pos')]].map(([price, title, color]) => s.createPriceLine({ price, title, color, lineWidth: 1, lineStyle: title === 'Entry' ? 0 : 2, axisLabelVisible: true })) };
  useEffect(() => drawLines(pos), [pos, ready, jk]);
  const close = (p, px, why, i) => { const pv = btPv(cfg.sym, p.contract, px); const pts = (px - p.entry) * p.dir; const pnl = pts * pv * p.qty; const r = pts / Math.abs(p.entry - p.sl);
    const tr = { id: uid(), sym: cfg.sym, contract: p.contract, tf: cfg.tf, side: p.dir > 0 ? 'long' : 'short', entry: p.entry, exit: px, sl: p.sl, tp: p.tp, qty: p.qty, t: data.t[p.i] * 1000, tx: data.t[i] * 1000, pts, pnl, r, why, setup: cfg.setup };
    addLog(tr); setPos(null); toast(`${why === 'tp' ? 'Target hit' : why === 'sl' ? 'Stopped out' : 'Closed'} · ${r >= 0 ? '+' : ''}${r.toFixed(2)}R`) };
  const step = () => setCur(i => { if (!data || i >= data.n - 1) { setPlay(false); return i } const n = i + 1; ch.current.s?.update(bar(n));
    const p = posRef.current; if (p) { const h = data.h[n], l = data.l[n], o = data.o[n];
      const hitSL = p.dir > 0 ? l <= p.sl : h >= p.sl, hitTP = p.dir > 0 ? h >= p.tp : l <= p.tp;
      if (hitSL || hitTP) { const gapSL = p.dir > 0 ? o <= p.sl : o >= p.sl, gapTP = p.dir > 0 ? o >= p.tp : o <= p.tp; const px = hitSL ? (gapSL ? o : p.sl) : (gapTP ? o : p.tp); setTimeout(() => close(p, px, hitSL ? 'sl' : 'tp', n), 0) } }
    return n });
  useEffect(() => { if (!play) return; const iv = setInterval(step, 1000 / cfg.speed); return () => clearInterval(iv) }, [play, cfg.speed, data, log]);
  useEffect(() => { const k = e => { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; if (e.key === 'ArrowRight') { e.preventDefault(); step() } else if (e.key === ' ') { e.preventDefault(); setPlay(p => !p) } else if (e.key === 'b') open(1); else if (e.key === 's') open(-1) }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) });
  const open = dir => { if (!data || pos) return; const entry = data.c[cur]; const slp = +cfg.sl || 1; const sl = entry - dir * slp, tp = entry + dir * slp * (+cfg.rr || 2); setPos({ dir, entry, sl, tp, qty: +cfg.qty || 1, contract: cfg.contract, i: cur }) };
  const jump = () => { if (!data) return; const lo = Math.min(300, data.n - 2), hi = Math.max(lo + 1, data.n - 200); setPos(null); setCur(lo + Math.floor(Math.random() * (hi - lo))); setJk(k => k + 1) };
  const pickDate = v => { if (!data || !v) return; const t = new Date(v + 'T00:00:00').getTime() / 1000; const i = data.t.findIndex(x => x >= t); if (i > 0) { setPos(null); setCur(i); setJk(k => k + 1) } };
    const net = sum(log, t => t.pnl), avgR = log.length ? sum(log, t => t.r) / log.length : 0, wins = log.filter(t => t.pnl > 0).length;
  const toJournal = () => { if (!log.length) return; let n = 0; for (const t of log) { if (t.saved) continue; store.put('trades', { id: 'bt-' + t.id, symbol: t.contract, side: t.side, qty: t.qty, entry: t.entry, exit: t.exit, stop: t.sl, target: t.tp, t: localISO(new Date(t.t)), tx: localISO(new Date(t.tx)), mode: 'paper', test: 'back', setups: t.setup ? [t.setup] : [], notes: `Backtest replay · ${t.sym} ${t.tf} · ${t.why === 'tp' ? 'target' : t.why === 'sl' ? 'stop' : 'manual exit'}`}); n++ } saveLog(log.map(t => ({ ...t, saved: true }))); toast(`${n} backtest trades saved to your journal as paper trades`) };
  const contracts = BT_CONTRACTS[cfg.sym] || [cfg.sym]; const live = pos && data ? (data.c[cur] - pos.entry) * pos.dir : 0;
  const setups = [...new Set(Object.values(S.strategies || {}).flatMap(s => s.setups || []))];
  const syms = Object.keys(idx?.syms || { NQ: 1, ES: 1, GC: 1, EURUSD: 1 });
  return html`<div class="btwrap">
    <div class="card btchart"><div class="row" style=${{ gap: '8px', marginBottom: '8px' }}>
      <select class="sel" style=${{ width: 'auto', height: '32px' }} value=${cfg.sym} onChange=${e => setCfg({ sym: e.target.value, contract: (BT_CONTRACTS[e.target.value] || [e.target.value])[0] })}>${syms.map(k => html`<option value=${k}>${k}</option>`)}</select>
      <${Seg} sm v=${cfg.tf} set=${v => setCfg({ tf: v })} opts=${BT_TF.filter(([k]) => !idx?.syms?.[cfg.sym] || idx.syms[cfg.sym].tf[k])}/>
      <input class="in" type="date" style=${{ width: '150px', height: '32px' }} onChange=${e => pickDate(e.target.value)}/>
      <button class="btn btn-g sm" onClick=${jump}><${I} n="refresh" s=${13}/>Random day</button><span class="sp"></span>
      ${data && html`<span class="tn mut" style=${{ fontSize: '11.5px' }}>${new Date(data.t[cur] * 1000).toLocaleString('en-GB', { timeZone: 'America/New_York', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} NY</span>`}</div>
      ${err ? html`<div class="dim" style=${{ padding: '40px 0', textAlign: 'center' }}>${err}</div>` : !data ? html`<div class="dim" style=${{ padding: '40px 0', textAlign: 'center' }}>Loading candles…</div>` : html`<div ref=${el} class="btc"></div>`}
      <div class="btctl"><button class="btn btn-g sm" onClick=${() => setPlay(!play)} disabled=${!data}><${I} n=${play ? 'pause' : 'play'} s=${13}/>${play ? 'Pause' : 'Play'}</button>
        <button class="btn btn-g sm" onClick=${step} disabled=${!data}><${I} n="right" s=${13}/>Next bar</button>
        <${Seg} sm v=${cfg.speed} set=${v => setCfg({ speed: v })} opts=${[[1, '1×'], [2, '2×'], [5, '5×'], [10, '10×']]}/><span class="sp"></span>
        <span class="dim hide-m" style=${{ fontSize: '10.5px' }}>Space play · → next bar · B buy · S sell</span></div></div>
    <div class="col" style=${{ gap: '14px', minWidth: 0 }}>
      <div class="card"><div class="ch"><h3>Order</h3>${pos && html`<span class=${'tn ' + (live >= 0 ? 'pos' : 'neg')} style=${{ fontWeight: 800 }}>${live >= 0 ? '+' : ''}${(live / Math.abs(pos.entry - pos.sl)).toFixed(2)}R</span>`}</div>
        <div class="grid g2 keep2" style=${{ gap: '10px' }}>
          <${Field} label="Contract">${contracts.length > 1 ? html`<${Seg} sm v=${cfg.contract} set=${v => setCfg({ contract: v })} opts=${contracts.map(c => [c, c])}/>` : html`<span class="mut" style=${{ fontSize: '12px' }}>${cfg.sym} · ${/USD|JPY/.test(cfg.sym) && cfg.sym !== 'BTC' ? 'lots' : 'units'}</span>`}<//>
          <${Field} label=${BT_CONTRACTS[cfg.sym] ? 'Contracts' : 'Lots'}><input class="in tn" inputmode="decimal" value=${cfg.qty} onInput=${e => setCfg({ qty: e.target.value })}/><//>
          <${Field} label="Stop (points)"><input class="in tn" inputmode="decimal" value=${cfg.sl} onInput=${e => setCfg({ sl: e.target.value })}/><//>
          <${Field} label="Target (R)"><input class="in tn" inputmode="decimal" value=${cfg.rr} onInput=${e => setCfg({ rr: e.target.value })}/><//></div>
        ${setups.length > 0 && html`<${Field} label="Setup"><select class="sel" value=${cfg.setup} onChange=${e => setCfg({ setup: e.target.value })}><option value="">No setup</option>${setups.map(s => html`<option value=${s}>${s}</option>`)}</select><//>`}
        ${pos ? html`<div class="btpos"><span>${pos.dir > 0 ? 'Long' : 'Short'} ${pos.qty} ${pos.contract} @ <b class="tn">${pos.entry}</b></span><span class="tn mut">SL ${pos.sl.toFixed(2)} · TP ${pos.tp.toFixed(2)}</span><button class="btn btn-w sm" onClick=${() => close(pos, data.c[cur], 'manual', cur)}>Close at market</button></div>`
          : html`<div class="row" style=${{ gap: '8px', marginTop: '10px', flexWrap: 'nowrap' }}><button class="btn btbuy" style=${{ flex: 1 }} disabled=${!data} onClick=${() => open(1)}>Buy</button><button class="btn btsell" style=${{ flex: 1 }} disabled=${!data} onClick=${() => open(-1)}>Sell</button></div>`}
        ${data && html`<div class="dim tn" style=${{ fontSize: '10.5px', marginTop: '8px' }}>Risk ${money(+cfg.sl * btPv(cfg.sym, cfg.contract, data.c[cur]) * (+cfg.qty || 1), { show: true, dec: 0 })} · reward ${money(+cfg.sl * (+cfg.rr || 2) * btPv(cfg.sym, cfg.contract, data.c[cur]) * (+cfg.qty || 1), { show: true, dec: 0 })} at market ${data.c[cur]}</div>`}</div>
      <div class="card"><div class="ch"><h3>This session</h3><span class="sp"></span>${log.length > 0 && html`<button class="btn btn-t xs" onClick=${() => { if (confirm('Clear this backtest session?')) saveLog([]) }}>Clear</button>`}</div>
        <div class="grid g3 keep2" style=${{ gap: '8px' }}><div class="btk"><span>Trades</span><b class="tn">${log.length}</b></div><div class="btk"><span>Win rate</span><b class="tn">${log.length ? pct(wins / log.length, 0) : '—'}</b></div><div class="btk"><span>Avg R</span><b class=${'tn ' + (avgR >= 0 ? 'pos' : 'neg')}>${avgR.toFixed(2)}R</b></div></div>
        <div class="btk" style=${{ marginTop: '8px' }}><span>Net</span><b class=${'tn ' + (net >= 0 ? 'pos' : 'neg')}>${money(net, { sign: true, show: true, dec: 0 })}</b></div>
        ${log.length > 1 && html`<${Spark} vals=${log.reduce((a, t) => [...a, a[a.length - 1] + t.r], [0])} w=${300} h=${50}/>`}
        <div class="btlog">${[...log].reverse().slice(0, 30).map(t => html`<div key=${t.id} class="btrow"><span class=${t.side === 'long' ? 'pos' : 'neg'}>${t.side === 'long' ? 'L' : 'S'}</span><span class="tn mut">${new Date(t.t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span><span>${t.contract}</span><span class=${'tn ' + (t.r >= 0 ? 'pos' : 'neg')}>${t.r >= 0 ? '+' : ''}${t.r.toFixed(2)}R</span><span class=${'tn ' + (t.pnl >= 0 ? 'pos' : 'neg')}>${money(t.pnl, { sign: true, show: true, dec: 0 })}</span>${t.saved ? html`<${I} n="check" s=${12}/>` : html`<span></span>`}</div>`)}</div>
        <button class="btn btn-w sm" style=${{ width: '100%', marginTop: '10px' }} disabled=${!log.some(t => !t.saved)} onClick=${toJournal}><${I} n="download" s=${13}/>Save to journal as backtest trades</button></div>
    </div></div>`;
}
function Backtest({ C }) {
  const [tab, setTab0] = useState(LS.get('compound.bttab', 'replay')); const setTab = v => { setTab0(v); LS.set('compound.bttab', v) };
  return html`<div class="page"><${PageHead} title="Backtest" sub="Replay real candles bar by bar and trade your style, or chart freely on TradingView"><${Seg} v=${tab} set=${setTab} opts=${[['replay', 'Replay'], ['tv', 'TradingView']]}/><//>
    ${tab === 'replay' ? html`<${Replay}/>` : html`<${TVChart} sym="NQ"/>`}</div>`;
}
