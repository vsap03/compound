/* ================= Session prep, habits, market clock, risk calculator, tax report, focus music ================= */

/* ---------- readiness: how you arrive at the desk ---------- */
const READY_K = [['focus', 'Focus'], ['discipline', 'Discipline'], ['calm', 'Calm'], ['confidence', 'Confidence'], ['patience', 'Patience'], ['control', 'Emotional control']];
const INTENTS = ['Only A+ setups', 'Two trades max', 'Stop after two losses', 'No trades into the news', 'Full size only on my best setup', 'Walk away after hitting my target'];
function readyScore(plan) { const r = plan?.ready; if (!r) return null; const v = READY_K.map(([k]) => r[k]).filter(x => isNum(x)); return v.length ? sum(v) / v.length : null }
const readyWord = v => v == null ? 'Not rated' : v >= 8 ? 'Ready to trade' : v >= 6.5 ? 'Good to go, stay sharp' : v >= 5 ? 'Trade light' : 'Sit this one out';
const readyCol = v => v == null ? 'var(--dim)' : v >= 8 ? 'var(--pos)' : v >= 6.5 ? 'var(--acc)' : v >= 5 ? '#F59E0B' : 'var(--neg)';
function ReadinessEdit({ v = {}, set }) {
  const score = readyScore({ ready: v });
  return html`<div class="ready">
    <div class="readyl"><${Radar} spokes=${READY_K.map(([k, l]) => ({ k: l.replace('Emotional ', ''), v: (isNum(v[k]) ? +v[k] : 0) * 10 }))} size=${210}/>
      <div class="readys"><b class="tn" style=${{ color: readyCol(score) }}>${score == null ? '—' : score.toFixed(1)}</b><span>/ 10 · ${readyWord(score)}</span></div></div>
    <div class="col" style=${{ gap: '10px', minWidth: 0 }}>${READY_K.map(([k, l]) => html`<div key=${k} class="readyrow"><span>${l}</span><${ScorePick} v=${v[k]} set=${n => set({ ...v, [k]: n })}/></div>`)}</div>
  </div>`;
}

/* ---------- time zones ---------- */
function tzInstant(day, h, m, tz) {
  const guess = Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), h, m);
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(guess)).map(x => [x.type, x.value]));
  return new Date(guess - (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - guess));
}
const tzDay = (tz, d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(d);
const MKT = [
  { k: 'Asia', tz: 'Asia/Tokyo', o: [9, 0], c: [18, 0], col: '#A78BFA', note: 'Tokyo · Hong Kong · Sydney' },
  { k: 'London', tz: 'Europe/London', o: [8, 0], c: [16, 30], col: '#60A5FA', note: 'Europe and the London fix' },
  { k: 'New York', tz: 'America/New_York', o: [9, 30], c: [16, 0], col: '#34D399', note: 'Cash open 9:30 · close 16:00 ET' },
];
function sessionsToday(now = new Date()) {
  const out = [];
  for (const m of MKT) for (const off of [-1, 0, 1]) {
    const d = tzDay(m.tz, new Date(+now + off * 864e5)); const wd = new Date(d + 'T12:00').getDay(); if (wd === 0 || wd === 6) continue;
    out.push({ ...m, day: d, start: tzInstant(d, ...m.o, m.tz), end: tzInstant(d, ...m.c, m.tz) });
  }
  return out;
}
const hmLocal = d => d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: false });
const durTxt = ms => { const m = Math.max(0, Math.round(ms / 60000)); const h = Math.floor(m / 60); return h ? `${h}h ${m % 60}m` : `${m}m` };
function MarketClock({ compact }) {
  const [now, setNow] = useState(() => new Date()); useEffect(() => { const i = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(i) }, []);
  const d0 = new Date(now); d0.setHours(0, 0, 0, 0); const d1 = +d0 + 864e5; const pos = ms => clamp((ms - +d0) / 864e5 * 100, 0, 100);
  const all = sessionsToday(now); const today = all.filter(s => +s.end > +d0 && +s.start < d1);
  const status = MKT.map(m => { const ss = all.filter(s => s.k === m.k).sort((a, b) => a.start - b.start); const open = ss.find(s => +s.start <= +now && +now < +s.end); const next = ss.find(s => +s.start > +now); return { ...m, open, next } });
  const ln = today.find(s => s.k === 'London'), ny = today.find(s => s.k === 'New York');
  const ov = ln && ny && +ny.start < +ln.end ? { start: ny.start, end: ln.end } : null;
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone.split('/').pop().replace(/_/g, ' ');
  return html`<div class=${'mclock' + (compact ? ' sm' : '')}>
    ${!compact && html`<div class="row" style=${{ justifyContent: 'space-between' }}><span class="lbl">Market clock · ${tz} time</span><span class="tn mut" style=${{ fontSize: '11px' }}>${hmLocal(now)}</span></div>`}
    <div class="mcbar">${today.map((s, i) => html`<i key=${i} title=${s.k + ' ' + hmLocal(s.start) + '–' + hmLocal(s.end)} style=${{ left: pos(+s.start) + '%', width: (pos(+s.end) - pos(+s.start)) + '%', background: s.col, top: (MKT.findIndex(m => m.k === s.k) * 33.3) + '%' }}></i>`)}
      ${ov && html`<em style=${{ left: pos(+ov.start) + '%', width: (pos(+ov.end) - pos(+ov.start)) + '%' }}></em>`}<b style=${{ left: pos(+now) + '%' }}></b></div>
    <div class="mcticks">${[0, 3, 6, 9, 12, 15, 18, 21].map(h => html`<span key=${h} style=${{ left: h / 24 * 100 + '%' }}>${pad(h)}</span>`)}</div>
    <div class="mcrows">${status.map(s => html`<div key=${s.k} class=${'mcrow' + (s.open ? ' on' : '')}><i style=${{ background: s.col }}></i><b>${s.k}</b>
      <span class="mut">${s.open ? 'Open · closes in ' + durTxt(+s.open.end - +now) : s.next ? 'Opens in ' + durTxt(+s.next.start - +now) : 'Closed'}</span>
      ${!compact && html`<span class="sp"></span><span class="tn dim">${s.open ? hmLocal(s.open.start) + '–' + hmLocal(s.open.end) : s.next ? hmLocal(s.next.start) + '–' + hmLocal(s.next.end) : ''}</span>`}</div>`)}
      ${ov && html`<div class="mcrow olap"><i></i><b>Overlap</b><span class="mut">${hmLocal(ov.start)}–${hmLocal(ov.end)}${+now >= +ov.start && +now < +ov.end ? ' · now' : ''}</span></div>`}</div>
  </div>`;
}

/* ---------- habits: the five checks, measured on your own trades ---------- */
const REVENGE_MIN = 45;
function habitsOf(ts) {
  const a = [...ts].filter(t => t.pnl != null).sort((x, y) => tTime(x) - tTime(y)); const all = stats(a);
  const res = (list, extra = {}) => { const s = stats(list); return { n: list.length, cost: sum(list, t => t.pnl), wr: s.wr, ...extra } };
  // revenge: opened within 45 min of a losing exit
  const rev = a.filter((t, i) => t.revenge === true || a.slice(0, i).some(p => p.pnl < 0 && tTime(t) - tExit(p) >= 0 && tTime(t) - tExit(p) <= REVENGE_MIN * 60000));
  const fomo = a.filter(t => (t.emoBefore || []).includes('FOMO') || (t.mistakes || []).includes('FOMO entry') || (+t.fomo || 0) >= 7);
  const days = byDay(a); const counts = Object.values(days).map(d => d.n).sort((x, y) => x - y); const med = counts.length ? counts[Math.floor(counts.length / 2)] : 0;
  const otDays = Object.entries(days).filter(([, d]) => d.n >= Math.max(4, med * 2)); const ot = otDays.flatMap(([, d]) => d.trades);
  const afterL = [], afterW = [], after3 = [];
  for (let i = 1; i < a.length; i++) { const p = a[i - 1]; if (dayKey(p.t) !== dayKey(a[i].t)) continue; (p.pnl < 0 ? afterL : p.pnl > 0 ? afterW : []).push(a[i]); if (i >= 3 && a.slice(i - 3, i).every(x => x.pnl > 0 && dayKey(x.t) === dayKey(a[i].t))) after3.push(a[i]) }
  const sL = stats(afterL), sW = stats(afterW), s3 = stats(after3);
  return {
    all, med,
    revenge: res(rev, { bad: rev.length > 0 && stats(rev).exp < all.exp }),
    fomo: res(fomo, { bad: fomo.length > 0 && stats(fomo).exp < all.exp }),
    over: res(ot, { days: otDays.length, bad: otDays.length > 0 && stats(ot).exp < all.exp }),
    tilt: { n: afterL.length, wrL: sL.wr, wrW: sW.wr, nW: afterW.length, cost: sum(afterL, t => t.pnl), bad: afterL.length >= 3 && sL.wr < sW.wr - .1 },
    conf: { n: after3.length, wr: s3.wr, cost: sum(after3, t => t.pnl), bad: after3.length >= 2 && s3.wr < all.wr - .1 },
  };
}
function HabitsCard({ ts }) {
  const h = useMemo(() => habitsOf(ts), [ts]); const pc = v => pct(v, 0);
  const rows = [
    ['Revenge trading', `A trade opened within ${REVENGE_MIN} minutes of a loss`, h.revenge.n ? `${h.revenge.n} trades · ${pc(h.revenge.wr)} won` : 'None found', h.revenge.n ? h.revenge.cost : null, h.revenge.bad],
    ['FOMO', 'Entries tagged FOMO, or rated 7+ for fear of missing out', h.fomo.n ? `${h.fomo.n} trades · ${pc(h.fomo.wr)} won` : 'None tagged', h.fomo.n ? h.fomo.cost : null, h.fomo.bad],
    ['Overtrading', `Days with 4+ trades and twice your usual ${h.med || '—'}`, h.over.days ? `${h.over.days} day${h.over.days === 1 ? '' : 's'} · ${h.over.n} trades` : 'None found', h.over.days ? h.over.cost : null, h.over.bad],
    ['Tilt', 'Your win rate right after a loss vs right after a win', h.tilt.n ? `${pc(h.tilt.wrL)} after a loss · ${pc(h.tilt.wrW)} after a win` : 'Not enough trades', h.tilt.n ? h.tilt.cost : null, h.tilt.bad],
    ['Overconfidence', 'Your win rate after 3 wins in a row', h.conf.n ? `${pc(h.conf.wr)} vs ${pc(h.all.wr)} overall · ${h.conf.n} trades` : 'No 3-win streaks yet', h.conf.n ? h.conf.cost : null, h.conf.bad],
  ];
  const flagged = rows.filter(r => r[4]).length;
  return html`<div class="card"><div class="ch"><h3>Habits checked</h3><span class="sub">${flagged ? `${flagged} of 5 costing you money` : 'All five look under control'}</span></div>
    <div class="habits">${rows.map(([k, d, s, c, bad]) => html`<div key=${k} class=${'habit' + (bad ? ' bad' : c != null ? ' ok' : '')}><span class="hdot"></span><span class="col" style=${{ gap: '1px', minWidth: 0, flex: 1 }}><b>${k}</b><small>${d}</small></span><span class="col" style=${{ alignItems: 'flex-end', gap: '1px' }}><span class="tn" style=${{ fontSize: '12px' }}>${s}</span>${c != null && html`<b class=${'tn ' + cls(c)} style=${{ fontSize: '13px' }}>${money(c, { sign: true, dec: 0 })}</b>`}</span></div>`)}</div>
    <div class="dim" style=${{ fontSize: '10.5px', marginTop: '8px' }}>Red means those trades did worse than your average trade. The amount is the total P&L of the trades caught by each check.</div></div>`;
}
function FeelCard({ ts }) {
  const rows = [...groupBy(ts, t => t.emoBefore?.length ? t.emoBefore : null)].map(([k, a]) => { const s = stats(a); return { k, n: a.length, wr: s.wr, net: s.net } }).filter(r => r.n >= 1).sort((a, b) => b.wr - a.wr);
  return html`<div class="card"><div class="ch"><h3>Win rate by how you felt</h3><span class="sub">Feeling tagged before entry</span></div>
    ${rows.length ? html`<div class="feels">${rows.slice(0, 8).map(r => html`<div key=${r.k} class=${'feel' + (POS_EMO.has(r.k) ? ' p' : ' n')}><span>${r.k}</span><b class="tn">${pct(r.wr, 0)}</b><small class="tn">${r.n} trade${r.n === 1 ? '' : 's'} · <span class=${cls(r.net)}>${money(r.net, { sign: true, dec: 0 })}</span></small></div>`)}</div>`
      : html`<div class="dim">Tag how you feel before each entry to see this.</div>`}</div>`;
}
const BT_SESS = [['Asia', ['Asia']], ['London', ['London']], ['NY AM', ['NY Pre', 'NY Open', 'NY Late AM']], ['NY PM', ['NY Lunch', 'NY PM']], ['After', ['After hours']]];
function BestTimeHeat({ ts }) {
  const cells = {}; for (const t of ts) { if (t.pnl == null) continue; const wd = (new Date(t.t).getDay() + 6) % 7; if (wd > 4) continue; const s = BT_SESS.find(([, l]) => l.includes(sessionOf(t)))?.[0] || 'After'; const k = wd + '|' + s; (cells[k] ||= []).push(t) }
  const used = BT_SESS.filter(([s]) => Object.keys(cells).some(k => k.endsWith('|' + s)));
  const avgs = Object.values(cells).map(a => sum(a, t => t.pnl) / a.length); const mx = Math.max(1, ...avgs.map(Math.abs));
  let best = null; for (const [k, a] of Object.entries(cells)) { const v = sum(a, t => t.pnl) / a.length; if (a.length >= 2 && (!best || v > best.v)) best = { k, v, n: a.length } }
  return html`<div class="card"><div class="ch"><h3>When you trade best</h3><span class="sub">Average P&L a trade · weekday by session (New York time)</span></div>
    ${!used.length ? html`<div class="dim">Log a few trades to fill this in.</div>` : html`<div class="heat" style=${{ gridTemplateColumns: `52px repeat(${used.length},minmax(0,1fr))` }}>
      <span></span>${used.map(([s]) => html`<span key=${s} class="hh">${s}</span>`)}
      ${['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((d, wd) => html`<span class="hh l">${d}</span>${used.map(([s]) => { const a = cells[wd + '|' + s]; const v = a ? sum(a, t => t.pnl) / a.length : null; const al = v == null ? 0 : .12 + Math.min(1, Math.abs(v) / mx) * .7;
        return html`<span key=${s} class="hc" title=${a ? `${a.length} trades · ${money(v, { sign: true, dec: 0 })} avg` : 'No trades'} style=${{ background: v == null ? 'var(--bg2)' : v >= 0 ? `rgba(52,211,153,${al})` : `rgba(248,113,113,${al})` }}>${a ? html`<b class="tn">${moneyK(v)}</b><small>${a.length}</small>` : ''}</span>` })}`)}
    </div>${best && html`<div class="dim" style=${{ fontSize: '11px', marginTop: '8px' }}>Best slot: <b style=${{ color: 'var(--fg)' }}>${['Mon', 'Tue', 'Wed', 'Thu', 'Fri'][+best.k.split('|')[0]]} ${best.k.split('|')[1]}</b>, ${money(best.v, { sign: true, dec: 0 })} a trade over ${best.n} trades.</div>`}`}</div>`;
}
function ExecCard({ ts }) {
  const rows = [['stopOk', 'Stop honoured'], ['exitOk', 'Exited as planned'], ['revenge', 'Revenge trade', true], ['overLimit', 'Over your trade limit', true]].map(([k, l, inv]) => {
    const tagged = ts.filter(t => t[k] === true || t[k] === false); if (!tagged.length) return null;
    const good = tagged.filter(t => inv ? t[k] === false : t[k] === true), bad = tagged.filter(t => inv ? t[k] === true : t[k] === false);
    return { l, n: tagged.length, rate: good.length / tagged.length, gNet: stats(good).exp, bNet: stats(bad).exp, bn: bad.length };
  }).filter(Boolean);
  const rr = [['focus10', 'Focus'], ['setup10', 'Setup quality']].map(([k, l]) => { const a = ts.filter(t => isNum(t[k])); if (a.length < 3) return null; const hi = a.filter(t => +t[k] >= 7), lo = a.filter(t => +t[k] < 7); return { l, hi: stats(hi), lo: stats(lo), nh: hi.length, nl: lo.length } }).filter(Boolean);
  return html`<div class="card"><div class="ch"><h3>Execution</h3><span class="sub">From the checks on each trade</span></div>
    ${!rows.length && !rr.length ? html`<div class="dim">Tick "Stop honoured", "Exited as planned" and the 1–10 ratings when you log trades to see this.</div>` : html`
    ${rows.map(r => html`<div key=${r.l} class="execrow"><span>${r.l}</span><div class="mcbar sm"><b style=${{ width: r.rate * 100 + '%' }}></b></div><span class="tn">${pct(r.rate, 0)}</span><span class="tn dim">${r.bn ? `when not: ${money(r.bNet, { sign: true, dec: 0 })}/trade` : 'always'}</span></div>`)}
    ${rr.map(r => html`<div key=${r.l} class="execrow"><span>${r.l} 7+</span><span class="tn">${r.nh} trades · ${pct(r.hi.wr, 0)}</span><span class="tn ${cls(r.hi.exp)}">${money(r.hi.exp, { sign: true, dec: 0 })}/trade</span><span class="tn dim">under 7: ${pct(r.lo.wr, 0)} · ${money(r.lo.exp, { sign: true, dec: 0 })}</span></div>`)}`}</div>`;
}
function ReadyVsResult({ S, ts }) {
  const days = byDay(ts); const rows = [['Under 5', 0, 5], ['5 – 6.5', 5, 6.5], ['6.5 – 8', 6.5, 8], ['8 +', 8, 11]].map(([l, a, b]) => { const ks = Object.keys(days).filter(k => { const r = readyScore(S.days[k]?.plan); return r != null && r >= a && r < b }); return { l, v: ks.length ? sum(ks, k => days[k].pnl) / ks.length : 0, sub: ks.length + ' days', dim: !ks.length } });
  return html`<div class="card"><div class="ch"><h3>Readiness vs day P&L</h3><span class="sub">From the readiness you rate in your plan</span></div>${rows.some(r => !r.dim) ? html`<${Bars} data=${rows} h=${180}/>` : html`<div class="dim">Rate your readiness in the pre-market plan to see whether it predicts your days.</div>`}</div>`;
}

/* ---------- your mind today (Today panel) ---------- */
function MindToday({ S, D }) {
  const [, tick] = useState(0); useEffect(() => { const i = setInterval(() => tick(x => x + 1), 60000); return () => clearInterval(i) }, []);
  const k = todayKey(); const plan = S.days[k]?.plan; const r = readyScore(plan);
  const today = D.ts.filter(t => dayKey(t.t) === k && t.pnl != null).sort((a, b) => tTime(a) - tTime(b));
  let lossRun = 0; for (let i = today.length - 1; i >= 0 && today[i].pnl < 0; i--) lossRun++;
  const ruled = today.filter(t => t.rules === true || t.rules === false); const kept = ruled.filter(t => t.rules === true).length;
  const last = today[today.length - 1]; const since = last ? (Date.now() - tExit(last)) / 60000 : null;
  const revenge = last && last.pnl < 0 && since >= 0 && since < REVENGE_MIN;
  const h = useMemo(() => habitsOf(D.ts), [D]); const over = h.med && today.length >= Math.max(4, h.med * 2);
  return html`<div class="mind">
    <div class="mindr"><button class="mindscore" onClick=${() => UI.open('plan', { day: k })} title="Rate your readiness in today's plan"><b class="tn" style=${{ color: readyCol(r) }}>${r == null ? '—' : r.toFixed(1)}</b><small>${r == null ? 'Rate it' : readyWord(r)}</small></button>
      <div class="col" style=${{ gap: '4px', flex: 1, fontSize: '11.5px' }}>
        <div class="row" style=${{ justifyContent: 'space-between' }}><span class="mut">Losses in a row</span><b class=${'tn ' + (lossRun >= 2 ? 'neg' : '')}>${lossRun}</b></div>
        <div class="row" style=${{ justifyContent: 'space-between' }}><span class="mut">Rules kept today</span><b class="tn">${kept}/${ruled.length}</b></div>
        <div class="row" style=${{ justifyContent: 'space-between' }}><span class="mut">Trades today</span><b class=${'tn ' + (over ? 'neg' : '')}>${today.length}${h.med ? html`<span class="dim"> · usual ${h.med}</span>` : ''}</b></div></div></div>
    ${revenge && html`<div class="mindwarn"><${I} n="alert" s=${13}/>Revenge window: your last trade lost ${Math.round(since)} min ago. Wait ${Math.ceil(REVENGE_MIN - since)} more minutes.</div>`}
    ${over && html`<div class="mindwarn"><${I} n="alert" s=${13}/>${today.length} trades today, twice your usual. Overtrading days have cost you ${money(h.over.cost, { dec: 0 })}.</div>`}
    ${plan?.intent?.length > 0 && html`<div class="row" style=${{ gap: '4px', marginTop: '6px' }}>${plan.intent.map(x => html`<span key=${x} class="chip" style=${{ height: '22px', fontSize: '10.5px' }}>${x}</span>`)}</div>`}
  </div>`;
}

/* ---------- risk calculator ---------- */
function RiskCalc({ onClose }) {
  const S = store.s; const st = S.settings;
  const accs = Object.values(S.accounts).filter(a => a.status === 'active');
  const [f, setF] = useState(() => ({ acc: LS.get('compound.rc.acc', accs[0]?.id || ''), mode: LS.get('compound.rc.mode', 'usd'), risk: LS.get('compound.rc.risk', st.maxDailyLoss ? String(Math.round(st.maxDailyLoss / 3)) : '200'), sym: LS.get('compound.rc.sym', st.defaultSymbol || 'MNQ'), side: 'long', entry: '', stop: '', pts: LS.get('compound.rc.pts', '20') }));
  const up = x => setF(o => { const n = { ...o, ...x }; for (const k of ['acc', 'mode', 'risk', 'sym', 'pts']) LS.set('compound.rc.' + k, n[k]); return n });
  const a = S.accounts[f.acc]; const ins = instr(f.sym); const cfdA = a ? isCfdAcct(S, a.id) : !!ins.cfd;
  const allT = useMemo(() => computeTrades(S, { mode: 'all', dedupe: false }).all, [store.v]);
  const ast = a ? acctState(a, allT, Object.values(S.adjust).filter(x => x.account === a.id)) : null;
  const bal = ast?.bal ?? (a ? +a.size : null);
  const riskUsd = f.mode === 'pct' ? (bal ? bal * (+f.risk || 0) / 100 : 0) : +f.risk || 0;
  const hasPx = isNum(f.entry) && isNum(f.stop) && +f.entry !== +f.stop;
  const stopPts = hasPx ? Math.abs(+f.entry - +f.stop) : +f.pts || 0;
  const pv = ins.pv || 1; const perUnit = stopPts * pv; const com = (ins.com || 0) * 2;
  const raw = perUnit > 0 ? riskUsd / (perUnit + (cfdA ? 0 : com)) : 0;
  const size = cfdA ? Math.floor(raw * 100) / 100 : Math.floor(raw);
  const real = size * perUnit + (cfdA ? 0 : size * com);
  const fam = Object.entries(INSTR).filter(([k, v]) => v.fam === ins.fam && !!v.cfd === !!ins.cfd && k !== f.sym);
  const dir = (hasPx ? (+f.stop < +f.entry ? 1 : -1) : (f.side === 'long' ? 1 : -1));
  const entry = hasPx ? +f.entry : null;
  const room = ast ? Math.min(ast.left ?? Infinity, ast.dllLeft ?? Infinity) : null;
  return html`<${Modal} title="Risk calculator" icon=${html`<${I} n="calc"/>`} onClose=${onClose} size="wide" foot=${html`<button class="btn btn-g" onClick=${onClose}>Close</button>${size > 0 && html`<button class="btn btn-w" onClick=${() => { onClose(); UI.open('trade', { preset: { symbol: f.sym, qty: size, side: dir > 0 ? 'long' : 'short', ...(hasPx ? { entry: f.entry, stop: f.stop } : {}), ...(a ? { account: a.id } : {}) } }) }}><${I} n="plus"/>Log this trade</button>`}`}>
    <div class="grid g2" style=${{ gap: '18px' }}>
      <div class="col" style=${{ gap: '14px' }}>
        <${Field} label="Account"><select class="sel" value=${f.acc} onChange=${e => up({ acc: e.target.value })}><option value="">No account</option>${accs.map(x => html`<option value=${x.id}>${x.label} · ${firmById(x.firm).name}</option>`)}</select><//>
        <div class="grid g2 keep2"><${Field} label="Risk per trade"><div class="inwrap"><span class="pre">${f.mode === 'pct' ? '%' : '$'}</span><input class="in tn" inputmode="decimal" value=${f.risk} onInput=${e => up({ risk: e.target.value })}/></div><//>
          <${Field} label="As"><${Seg} v=${f.mode} set=${v => up({ mode: v })} opts=${[['usd', 'Dollars'], ['pct', '% of balance']]}/><//></div>
        <div class="grid g2 keep2"><${Field} label="Instrument"><input class="in" list="rcsyms" value=${f.sym} onInput=${e => up({ sym: e.target.value.toUpperCase() })}/><datalist id="rcsyms">${Object.keys(INSTR).map(k => html`<option value=${k}>${INSTR[k].name}</option>`)}</datalist><//>
          <${Field} label="Side"><${Seg} v=${f.side} set=${v => up({ side: v })} opts=${[['long', 'Long'], ['short', 'Short']]}/><//></div>
        <div class="grid g3 keep2"><${Field} label="Entry"><input class="in tn" inputmode="decimal" value=${f.entry} onInput=${e => up({ entry: e.target.value })}/><//><${Field} label="Stop"><input class="in tn" inputmode="decimal" value=${f.stop} onInput=${e => up({ stop: e.target.value })}/><//>
          <${Field} label="or stop in points"><input class="in tn" inputmode="decimal" disabled=${hasPx} value=${hasPx ? stopPts.toFixed(2) : f.pts} onInput=${e => up({ pts: e.target.value })}/><//></div>
        <div class="dim" style=${{ fontSize: '11px' }}>${ins.name || f.sym} · $${pv} a point per ${cfdA ? 'lot' : 'contract'}${!cfdA && com ? ` · about ${money(com, { show: true, dec: 2 })} round-trip fees each` : ''}</div>
      </div>
      <div class="col" style=${{ gap: '12px' }}>
        <div class="rcout"><span class="lbl">Position size</span><b class="tn">${size > 0 ? size : '0'}</b><span class="mut">${cfdA ? 'lots' : size === 1 ? 'contract' : 'contracts'} of ${f.sym}</span>
          <div class="tn mut" style=${{ fontSize: '12px', marginTop: '6px' }}>Risk at that size: <b style=${{ color: 'var(--fg)' }}>${money(real, { show: true, dec: 0 })}</b> of ${money(riskUsd, { show: true, dec: 0 })} · stop ${stopPts ? stopPts.toFixed(2) : '—'} pts</div>
          ${!cfdA && raw > 0 && raw < 1 && html`<div class="neg" style=${{ fontSize: '11.5px', marginTop: '6px' }}>Stop too wide for this risk on ${f.sym}. ${fam.find(([, v]) => v.pv < pv) ? 'Try ' + fam.find(([, v]) => v.pv < pv)[0] + '.' : 'Tighten the stop or risk more.'}</div>`}</div>
        ${fam.length > 0 && stopPts > 0 && html`<div class="rcfam">${fam.map(([k, v]) => { const n = cfdA ? Math.floor(riskUsd / (stopPts * v.pv) * 100) / 100 : Math.floor(riskUsd / (stopPts * v.pv + (v.com || 0) * 2)); return html`<button key=${k} class="chip" onClick=${() => up({ sym: k })}>${k}: <b class="tn">${n}</b></button>` })}</div>`}
        ${a && ast && html`<div class="rcacc"><span>${a.label} balance <b class="tn">${money(bal, { show: true, dec: 0 })}</b></span>${room != null && isFinite(room) && html`<span>Room to max loss <b class=${'tn ' + (real > room ? 'neg' : '')}>${money(room, { show: true, dec: 0 })}</b></span>`}${room != null && isFinite(room) && real > 0 && html`<span>That's <b class="tn">${Math.floor(room / real)}</b> full losses before the account is gone</span>`}</div>`}
        ${size > 0 && stopPts > 0 && html`<div class="rctargets">${[1, 2, 3].map(rr => html`<div key=${rr}><span class="lbl">${rr}R target</span><b class="tn pos">${money(real * rr, { show: true, dec: 0 })}</b>${entry != null && html`<small class="tn mut">${(entry + dir * stopPts * rr).toFixed(2)}</small>`}</div>`)}</div>`}
      </div>
    </div>
  <//>`;
}

/* ---------- tax report ---------- */
function taxRows(S, y) {
  const inY = d => String(d || '').slice(0, 4) === String(y);
  const allT = computeTrades(S, { mode: 'live', dedupe: false }).all.filter(t => t.pnl != null && inY(dayKey(t.t)));
  const personal = id => { const a = S.accounts[id]; return !a || a.firm === 'personal' };
  const months = [...Array(12)].map((_, m) => ({ m, label: MONTHS_L[m], trade: 0, fees: 0, payGross: 0, payNet: 0, spend: 0, n: 0 }));
  for (const t of allT) { if (!personal(t.account)) continue; const r = months[+dayKey(t.t).slice(5, 7) - 1]; r.trade += t.pnl; r.fees += +t.fees || 0; r.n++ }
  for (const p of Object.values(S.payouts)) { if (p.status !== 'paid' || !inY(p.d)) continue; const r = months[+p.d.slice(5, 7) - 1]; r.payGross += +p.amount || 0; r.payNet += payNet(p) }
  for (const a of Object.values(S.accounts)) { if (a.firm === 'personal') continue; const d = a.created ? dayKey(new Date(a.created)) : a.start; if (inY(d)) months[+d.slice(5, 7) - 1].spend += acctCost(a) }
  for (const b of Object.values(S.blown || {})) if (inY(b.d)) months[+b.d.slice(5, 7) - 1].spend += blownCost(b);
  for (const p of Object.values(S.payouts)) if (!p.account && +p.fee && inY(p.d)) months[+p.d.slice(5, 7) - 1].spend += +p.fee;
  return months;
}
function TaxReport({ C }) {
  const { S } = C; const years = [...new Set([new Date().getFullYear(), ...Object.values(S.trades).map(t => +String(t.t).slice(0, 4)), ...Object.values(S.payouts).map(p => +String(p.d).slice(0, 4))].filter(Boolean))].sort((a, b) => b - a);
  const [y, setY] = useState(years[0]); const rows = useMemo(() => taxRows(S, y), [store.v, y]);
  const T = k => sum(rows, r => r[k]); const prop = T('payNet') - T('spend'); const total = prop + T('trade');
  const csv = () => { const head = 'Month,Prop payouts requested,Prop payouts received in bank,Prop firm fees and costs,Prop net,Personal trading P&L,Personal trades,Total'; const lines = rows.map(r => [r.label, r.payGross.toFixed(2), r.payNet.toFixed(2), r.spend.toFixed(2), (r.payNet - r.spend).toFixed(2), r.trade.toFixed(2), r.n, (r.payNet - r.spend + r.trade).toFixed(2)].join(',')); lines.push(['Total', T('payGross').toFixed(2), T('payNet').toFixed(2), T('spend').toFixed(2), prop.toFixed(2), T('trade').toFixed(2), T('n'), total.toFixed(2)].join(','));
    (store.caps.downloads || fileDownloads).save({ filename: `compound-tax-${y}.csv`, data: head + '\n' + lines.join('\n') }).then(() => toast('Tax report saved')).catch(() => toast('Could not save the file here')) };
  return html`<div class="col" style=${{ gap: '14px' }}>
    <div class="row"><${Seg} v=${y} set=${setY} opts=${years.map(x => [x, String(x)])}/><span class="sp"></span><button class="btn btn-w sm" onClick=${csv}><${I} n="download" s=${14}/>Export CSV</button></div>
    <div class="grid g4 keep2"><${Kpi} small k="Payouts in your bank" v=${html`<span class="pos">${money(T('payNet'), { dec: 0 })}</span>`} s=${money(T('payGross'), { dec: 0 }) + ' requested'}/><${Kpi} small k="Prop firm costs" v=${html`<span class="neg">${money(T('spend'), { dec: 0 })}</span>`} s="Evals, activations, resets"/><${Kpi} small k="Personal trading" v=${html`<span class=${cls(T('trade'))}>${money(T('trade'), { sign: true, dec: 0 })}</span>`} s=${T('n') + ' live trades, own capital'}/><${Kpi} small k=${'Net for ' + y} v=${html`<span class=${cls(total)}>${money(total, { sign: true, dec: 0 })}</span>`} s="Payouts − costs + personal P&L"/></div>
    <div class="card"><div class="scroll-x"><table class="tbl"><thead><tr><th>Month</th><th class="r">Payouts requested</th><th class="r">In bank</th><th class="r">Prop costs</th><th class="r">Prop net</th><th class="r">Personal P&L</th><th class="r">Net</th></tr></thead><tbody>
      ${rows.map(r => html`<tr key=${r.m} class=${!r.payGross && !r.spend && !r.n ? 'dimrow' : ''}><td>${r.label}</td><td class="r tn mut">${r.payGross ? money(r.payGross, { dec: 0 }) : ''}</td><td class="r tn pos">${r.payNet ? money(r.payNet, { dec: 0 }) : ''}</td><td class="r tn neg">${r.spend ? money(r.spend, { dec: 0 }) : ''}</td><td class=${'r tn ' + cls(r.payNet - r.spend)}>${r.payNet || r.spend ? money(r.payNet - r.spend, { sign: true, dec: 0 }) : ''}</td><td class=${'r tn ' + cls(r.trade)}>${r.n ? money(r.trade, { sign: true, dec: 0 }) : ''}</td><td class=${'r tn ' + cls(r.payNet - r.spend + r.trade)} style=${{ fontWeight: 700 }}>${r.payNet || r.spend || r.n ? money(r.payNet - r.spend + r.trade, { sign: true, dec: 0 }) : ''}</td></tr>`)}
      <tr style=${{ fontWeight: 800 }}><td>Total</td><td class="r tn">${money(T('payGross'), { dec: 0 })}</td><td class="r tn pos">${money(T('payNet'), { dec: 0 })}</td><td class="r tn neg">${money(T('spend'), { dec: 0 })}</td><td class=${'r tn ' + cls(prop)}>${money(prop, { sign: true, dec: 0 })}</td><td class=${'r tn ' + cls(T('trade'))}>${money(T('trade'), { sign: true, dec: 0 })}</td><td class=${'r tn ' + cls(total)}>${money(total, { sign: true, dec: 0 })}</td></tr>
    </tbody></table></div></div>
    <div class="dim" style=${{ fontSize: '11px', lineHeight: 1.6 }}>Prop firm evals are not your money at risk, so their trades are left out: what counts is the payouts that reached your bank and what you paid the firms. Personal trading is live trades on accounts set to Personal / Broker. This is a summary for your records, not tax advice; check with an accountant how your country treats prop payouts.</div>
  </div>`;
}

/* ---------- focus music ---------- */
const STATIONS = [['jfKfPfyJRdk', 'Lofi hip hop', 'Lofi Girl'], ['4xDzrJKXOOY', 'Synthwave', 'Lofi Girl'], ['rUxyKA_-grg', 'Lofi sleep / ambient', 'Lofi Girl']];
const ytId = s => { s = String(s || '').trim(); const m = s.match(/(?:v=|youtu\.be\/|embed\/|live\/)([\w-]{11})/); return m ? m[1] : /^[\w-]{11}$/.test(s) ? s : null };
const MUSIC = { on: false, id: null, open: false, subs: new Set(), set(p) { Object.assign(this, p); this.subs.forEach(f => f()) } };
function useMusic() { const [, s] = useState(0); useEffect(() => { const f = () => s(x => x + 1); MUSIC.subs.add(f); return () => MUSIC.subs.delete(f) }, []); return MUSIC }
function MusicDock() {
  const m = useMusic(); const [url, setUrl] = useState(''); const custom = LS.get('compound.music.custom', []);
  if (!m.open && !m.on) return null;
  const play = id => { m.set({ on: true, id }); LS.set('compound.music.last', id) };
  const list = [...STATIONS, ...custom.map(c => [c.id, c.name || 'My stream', 'Added by you'])];
  return html`<div class=${'musicdock' + (m.open ? '' : ' mini')}>
    <div class="row" style=${{ gap: '8px' }}><${I} n="headphones" s=${15}/><b style=${{ fontSize: '13px' }}>Focus music</b><span class="sp"></span>${m.on && html`<button class="btn btn-t xs" onClick=${() => m.set({ on: false, id: null })}>Stop</button>`}<button class="ib" onClick=${() => m.set({ open: !m.open })} aria-label=${m.open ? 'Minimise' : 'Expand'}><${I} n=${m.open ? 'down' : 'up'} s=${14}/></button></div>
    ${m.on && m.id && html`<iframe class="ytf" src=${`https://www.youtube-nocookie.com/embed/${m.id}?autoplay=1&playsinline=1&modestbranding=1&rel=0`} allow="autoplay; encrypted-media" title="Focus music"></iframe>`}
    ${m.open && html`<div class="col" style=${{ gap: '6px' }}>${list.map(([id, n, by]) => html`<button key=${id} class=${'mrow' + (m.id === id ? ' on' : '')} onClick=${() => play(id)}><${I} n=${m.id === id ? 'pause' : 'play'} s=${13}/><span class="col" style=${{ gap: 0, flex: 1, minWidth: 0 }}><b>${n}</b><small>${by}</small></span></button>`)}
      <div class="row" style=${{ gap: '6px', flexWrap: 'nowrap' }}><input class="in" style=${{ height: '32px' }} placeholder="Paste a YouTube link" value=${url} onInput=${e => setUrl(e.target.value)}/><button class="btn btn-g xs" onClick=${() => { const id = ytId(url); if (!id) return toast('That does not look like a YouTube link'); LS.set('compound.music.custom', [...custom.filter(c => c.id !== id), { id, name: 'My stream ' + (custom.length + 1) }]); setUrl(''); play(id) }}>Add</button></div>
      <div class="dim" style=${{ fontSize: '10.5px' }}>Plays YouTube live streams. On iPhone, tap play inside the video if it does not start.</div></div>`}
  </div>`;
}
