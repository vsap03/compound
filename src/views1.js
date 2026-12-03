/* ================= Compound · Dashboard, Journal, Showcase, Strategy ================= */
const RANGES = [['today', 'Today'], ['week', 'This week'], ['month', 'This month'], ['year', 'This year'], ['all', 'All time']];
function inRange(t, r) { const d = new Date(t.t); const now = new Date(); if (r === 'today') return dayKey(d) === todayKey(); if (r === 'week') return d >= weekStart(now); if (r === 'month') return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); if (r === 'year') return d.getFullYear() === now.getFullYear(); return true }

function PageHead({ title, sub, children }) { return html`<div class="ph"><div><h1>${title}</h1>${sub && html`<div class="sub">${sub}</div>`}</div><div class="act">${children}</div></div>` }
function Kpi({ k, v, s, c, info, small }) { return html`<div class=${'card kpi' + (small ? ' sm' : '')}><div class="k">${k}${info && html`<span class="info" title=${info}>i</span>`}</div><div class=${'v ' + (c || '')}>${v}</div>${s != null && html`<div class="s">${s}</div>`}</div>` }
function Empty({ icon = 'book', title, body, children }) { return html`<div class="empty"><div class="ico"><${I} n=${icon}/></div><h4>${title}</h4>${body && html`<p>${body}</p>`}${children && html`<div class="row">${children}</div>`}</div>` }

/* ---------------- Dashboard ---------------- */
const MOTTOS = ['Discipline is the edge. Execution is the payout.', 'Trade the plan. Let the money compound.', 'Patience pays more than prediction.', 'Protect the account. The upside takes care of itself.', 'One clean setup beats ten forced trades.', 'Small edges, repeated, become a fortune.', 'Funded traders are made in the boring days.', 'Sit on your hands until the A+ shows up.', 'Every rule kept is a deposit in your future.', 'Win the day by not losing it.', 'The market pays the ones who wait.', 'Consistency is the luxury. Everything else follows.'];
const dailyMotto = () => { const d = new Date(); return MOTTOS[(d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate()) % MOTTOS.length] };
function Dashboard({ C }) {
  const { S, D } = C; const [range, setRange] = useState(LS.get('compound.range', 'all')); const [rm, setRm] = useState(false);
  const ts = useMemo(() => D.ts.filter(t => inRange(t, range)), [D, range]);
  const s = useMemo(() => stats(ts), [ts]); const all = useMemo(() => stats(D.ts), [D]);
  const series = useMemo(() => equitySeries(D.ts), [D]);
  const sc = useMemo(() => scoreOf(D.ts, S.days), [D, S.days]);
  const today = S.days[todayKey()];
  const wk = useMemo(() => { const ws = weekStart(new Date()); return [0, 1, 2, 3, 4].map(i => { const k = dayKey(addDays(ws, i)); const dt = D.ts.filter(t => dayKey(t.t) === k); return { l: DOW[i][0], k, v: sum(dt, t => t.pnl), n: dt.length, sub: dt.length + ' trades' } }) }, [D]);
  const wkS = stats(D.ts.filter(t => new Date(t.t) >= weekStart(new Date())));
  const setR = r => { setRange(r); LS.set('compound.range', r); setRm(false) };
  const noTrades = !Object.keys(S.trades).length;
  return html`<div class="page">
    <${PageHead} title="Dashboard" sub=${fmtLong(new Date()) + ' · ' + scopeLabel(S, C.F)}><button class="btn btn-t sm" onClick=${() => UI.open('settings')}><${I} n="gear"/>Settings</button><//>
    ${!noTrades && (() => { const d = new Date(); const lm = d.getDate() <= 7; const P = rwPeriods(d).find(p => p.id === (lm ? 'lmonth' : 'month')); return html`<button class="rwdash" onClick=${() => UI.open('rewind', { pid: P.id, F: C.F })}><span class="rwdi"><${I} n="play" s=${16}/></span><span class="col" style=${{ gap: '1px', flex: 1, minWidth: 0 }}><b>Your ${P.name} Rewind${lm ? ' is ready' : ' so far'}</b><span class="mut" style=${{ fontSize: '11.5px' }}>Your month as a story: P&L, best day, top setups, golden hour, trader type.</span></span><${I} n="right" s=${16}/></button>` })()}
    ${noTrades && html`<div class="card" style=${{ padding: '22px 24px', background: 'radial-gradient(120% 160% at 0% 0%,var(--accs),transparent 55%),var(--card)' }}>
      <h3 style=${{ fontSize: '16.5px' }}>Log your first trade</h3><div class="mut" style=${{ marginTop: '4px' }}>Your numbers, calendar, score and coach fill in from your trades. Start with one.</div>
      <div class="row" style=${{ marginTop: '16px' }}><button class="btn btn-w" onClick=${() => UI.open('trade')}>Log a trade</button><button class="btn btn-g" onClick=${() => UI.open('import')}>Import trades</button><button class="btn btn-g" onClick=${() => UI.open('account')}>Add prop account</button><button class="btn btn-t" onClick=${() => { loadSample(); toast('Sample data loaded. Remove it any time in Settings → Data.') }}>Preview with sample data</button></div></div>`}
    <div class="hero"><div class="glow"></div>
      <div class="dd lbl" style=${{ justifyContent: 'center', display: 'flex' }} onClick=${() => setRm(!rm)}>Total P&L · ${RANGES.find(r => r[0] === range)[1]}<${I} n="down" s=${12}/>
        <${Menu} open=${rm} onClose=${() => setRm(false)} style=${{ top: '22px', left: '50%', transform: 'translateX(-50%)' }}>${RANGES.map(([k, l]) => html`<button key=${k} class=${range === k ? 'on' : ''} onClick=${e => { e.stopPropagation(); setR(k) }}>${l}</button>`)}<//></div>
      <div class=${'big ' + (s.net < 0 ? 'neg' : '')} style=${{ marginTop: '14px' }}><${CountUp} v=${s.net} fmt=${v => money(v, { dec: 0 })}/></div>
      <div class="meta"><span class="mut tn" style=${{ fontWeight: 600 }}>${s.w}W / ${s.l}L${s.be ? ' / ' + s.be + 'BE' : ''}</span>
        ${today?.plan ? html`<button class="chip on" onClick=${() => UI.open('plan', { day: todayKey() })}><${I} n="check" s=${12}/>Plan set${today.plan.bias ? ' · ' + ({ bull: 'Bullish', bear: 'Bearish', neutral: 'Neutral', wait: 'Waiting' })[today.plan.bias] : ''}</button>` : html`<button class="lnk" style=${{ fontSize: '12.5px' }} onClick=${() => UI.open('plan', { day: todayKey() })}>Start pre-market plan →</button>`}</div>
      <div class="motto">${dailyMotto()}</div></div>


    <div class="row"><span class="lbl">Performance</span><span class="sp"></span><button class="lnk" onClick=${() => C.go('analytics')}>Full analytics →</button><button class="btn btn-t xs" onClick=${C.toggleHide}><${I} n=${UIS.hide ? 'eye' : 'eyeoff'} s=${14}/>${UIS.hide ? 'Show' : 'Hide'} P&L</button></div>
    <div class="grid g4 keep2">
      <${Kpi} k="Win rate" v=${pct(s.wr)} s=${s.n + ' trades'} info="Wins ÷ (wins + losses)"/>
      <${Kpi} k="Avg win R" v=${s.avgWR != null ? s.avgWR.toFixed(2) + 'R' : '—'} s=${'Profit factor ' + (s.pf === Infinity ? '∞' : s.pf.toFixed(2))} info="Average R multiple on winning trades. Needs a stop on the trade."/>
      <${Kpi} k="Avg win / loss" v=${money(s.avgW, { dec: 0 })} s=${'Avg loss: ' + money(-s.avgL, { dec: 0 })}/>
      <${Kpi} k="Expectancy" v=${s.expR != null ? rfmt(s.expR) : money(s.exp, { sign: true, dec: 0 })} c=${cls(s.exp)} s=${money(s.exp, { sign: true, dec: 0 }) + ' per trade'} info="What one average trade is worth"/>
    </div>

    <div class="grid dashrow">
      <div class="card"><div class="ch"><span class="lbl">Cumulative P&L</span><span class="dim" style=${{ fontSize: '10.5px' }}>All time</span><span class="sp"></span><b class=${'tn ' + cls(all.net)}>${money(all.net, { sign: true, dec: 0 })}</b></div>
        ${series.length ? html`<${EquityChart} series=${series} h=${230}/>` : html`<div class="dim" style=${{ height: '230px', display: 'grid', placeItems: 'center' }}>Your equity curve draws itself here.</div>`}</div>
      <div class="card"><div class="ch"><span class="lbl">This week</span><span class="sp"></span><span class="dim" style=${{ fontSize: '10.5px' }}>${fmtDate(weekStart(new Date()))} to today</span></div>
        <div style=${{ fontSize: '24.5px', fontWeight: 800, letterSpacing: '-.03em' }} class=${'tn ' + cls(wkS.net)}>${wkS.n ? money(wkS.net, { sign: true, dec: 0 }) : '—'}</div>
        <div class="kv" style=${{ marginTop: '10px' }}><span>Trades</span><b>${wkS.n || '—'}</b></div><div class="kv" style=${{ marginTop: '6px' }}><span>Win rate</span><b>${wkS.n ? pct(wkS.wr, 0) : '—'}</b></div>
        <div style=${{ marginTop: '14px' }}><${Bars} data=${wk} h=${140} onPick=${d => C.go('journal', { day: d.k })}/></div></div>
      <div class="card" style=${{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}><div class="ch" style=${{ width: '100%' }}><span class="lbl">Compound score</span><span class="sp"></span><span style=${{ fontSize: '23px', fontWeight: 900, letterSpacing: '-.04em' }}>${sc.total}<span class="dim" style=${{ fontSize: '11.5px', fontWeight: 500 }}>/100</span></span></div>
        <div style=${{ display: 'grid', placeItems: 'center' }}><${Radar} spokes=${sc.spokes} size=${232}/></div><div class="dim" style=${{ fontSize: '10.5px', textAlign: 'center', marginTop: '4px' }}>${D.ts.length < 10 ? 'Gets reliable after ~20 trades' : 'Win rate · profit factor · expectancy · journaling · discipline'}</div></div>
    </div>

    <div class="grid g2">
      <div class="card"><${MonthCal} C=${C}/></div>
      <${DashInsights} C=${C}/>
    </div>

    <div class="card" style=${{ padding: '6px 0 0' }}><div class="ch" style=${{ padding: '12px 20px 0' }}><span class="lbl">Recent trades</span><span class="sp"></span><button class="lnk" onClick=${() => C.go('journal')}>Journal →</button></div>
      ${D.ts.length ? html`<${TradeTable} ts=${D.ts.slice(0, 8)} S=${S}/>` : html`<div class="dim" style=${{ padding: '20px' }}>Nothing logged yet.</div>`}</div>
  </div>`;
}

function MonthCal({ C, compact }) {
  const { S, D } = C; const [m, setM] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) });
  const days = useMemo(() => byDay(D.ts), [D]);
  const first = (m.getDay() + 6) % 7; const n = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
  const cells = []; for (let i = 0; i < first; i++) cells.push(null); for (let i = 1; i <= n; i++) cells.push(new Date(m.getFullYear(), m.getMonth(), i));
  while (cells.length % 7) cells.push(null);
  const mo = Object.entries(days).filter(([k]) => k.startsWith(`${m.getFullYear()}-${pad(m.getMonth() + 1)}`)); const mNet = sum(mo, x => x[1].pnl);
  const mx = Math.max(1, ...mo.map(x => Math.abs(x[1].pnl)));
  const weeks = []; for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return html`<div class="ch"><span class="lbl">P&L calendar</span><span class="sp"></span><button class="ib" onClick=${() => setM(new Date(m.getFullYear(), m.getMonth() - 1, 1))} aria-label="Previous month"><${I} n="left"/></button><b style=${{ minWidth: '92px', textAlign: 'center' }}>${MON[m.getMonth()]} ${m.getFullYear()}</b><button class="ib" onClick=${() => setM(new Date(m.getFullYear(), m.getMonth() + 1, 1))} aria-label="Next month"><${I} n="right"/></button><b class=${'tn ' + cls(mNet)} style=${{ marginLeft: '8px' }}>${money(mNet, { sign: true, dec: 0 })}</b></div>
    <div class="cal">${DOW.map(d => html`<div class="dh" key=${d}>${d.toUpperCase()}</div>`)}
      ${cells.map((d, i) => { if (!d) return html`<div key=${i}></div>`; const k = dayKey(d); const x = days[k]; const a = x ? .14 + .5 * Math.abs(x.pnl) / mx : 0; const bg = x ? (x.pnl >= 0 ? `color-mix(in srgb,var(--pos) ${a * 100}%,var(--card2))` : `color-mix(in srgb,var(--neg) ${a * 100}%,var(--card2))`) : ''; return html`<button key=${k} class=${'cell' + (k === todayKey() ? ' today' : '')} style=${{ background: bg || undefined, borderColor: x ? 'transparent' : undefined }} onClick=${() => C.go('journal', { day: k })} title=${x ? `${x.n} trades · ${money(x.pnl, { sign: true })}` : ''}><span class="d">${d.getDate()}</span>${x && html`<span class="p">${moneyK(x.pnl, { sign: true })}</span><span class="n">${x.n}t · ${x.n ? Math.round(x.w / x.n * 100) : 0}%</span>`}</button>` })}
    </div>`;
}

function TradeTable({ ts, S, showAcct = true, sel, setSel }) {
  const tog = id => setSel(x => x.includes(id) ? x.filter(y => y !== id) : [...x, id]);
  return html`<div class="scroll-x"><table class="tbl"><thead><tr>${sel && html`<th style=${{ width: '34px' }}><input type="checkbox" class="cbx" aria-label="Select all" checked=${ts.length > 0 && ts.every(t => sel.includes(t.id))} onChange=${e => setSel(e.target.checked ? ts.map(t => t.id) : [])}/></th>`}<th>Date</th><th>Symbol</th><th>Side</th><th class="r">Qty</th><th class="r">Entry</th><th class="r">Exit</th><th>Setup</th><th>Grade</th>${showAcct && html`<th>Account</th>`}<th class="r">R</th><th class="r">P&L</th><th class="tdel"></th></tr></thead>
    <tbody>${ts.map(t => html`<tr key=${t.id} class=${'click' + (sel?.includes(t.id) ? ' selr' : '')} onClick=${() => sel ? tog(t.id) : UI.open('detail', { id: t.id, list: ts.map(x => x.id) })}>${sel && html`<td><input type="checkbox" class="cbx" aria-label="Select trade" checked=${sel.includes(t.id)} onClick=${e => e.stopPropagation()} onChange=${() => tog(t.id)}/></td>`}
      <td><span class="tn">${fmtDate(t.t)}</span> <span class="dim tn">${fmtTime(t.t)}</span></td><td><b>${t.symbol}</b></td><td><${Side} s=${t.side}/></td><td class="r">${t.qty}</td><td class="r">${t.entry || '—'}</td><td class="r">${t.exit || '—'}</td>
      <td class="mut">${(t.setups || []).slice(0, 2).join(', ') || (S.strategies[t.strategy]?.name || '—')}</td><td><${Grade} g=${t.grade}/></td>${showAcct && html`<td class="mut">${S.accounts[t.account]?.label || '—'}</td>`}
      <td class=${'r ' + cls(tR(t))}>${tR(t) != null ? rfmt(tR(t)) : '—'}</td><td class="r" style=${{ fontWeight: 700 }}><${Money} v=${t.pnl}/></td><td class="r tdel"><button class="ib xs" aria-label="Delete trade" title="Delete trade" onClick=${e => { e.stopPropagation(); askDelete([t.id]) }}><${I} n="trash" s=${14}/></button></td></tr>`)}</tbody></table></div>`;
}

function DashInsights({ C }) {
  const { S, D } = C; const ins = useMemo(() => insightsOf(D.ts, S), [D]);
  const open = () => { LS.set('compound.atab', 'insights'); C.go('analytics') };
  const col = t => t === 'pos' ? 'var(--pos)' : t === 'neg' ? 'var(--neg)' : 'var(--acc)';
  return html`<div class="card dins">
    <div class="ch"><span class="lbl">Insights</span><span class="sp"></span><button class="lnk" onClick=${open}>All insights →</button></div>
    ${D.ts.length < 8 ? html`<div class="mut" style=${{ fontSize: '12px' }}>Insights unlock at 8 trades. You have ${D.ts.length}. Keep logging: Compound will show your best hours, setups and leaks here.</div>`
      : !ins.length ? html`<div class="mut" style=${{ fontSize: '12px' }}>No strong patterns yet. Tag setups, mistakes and rules on your trades to sharpen these.</div>`
      : html`<div class="col" style=${{ gap: '8px' }}>${ins.slice(0, 5).map((x, i) => html`<button key=${i} class="dinsrow" style=${{ '--tc': col(x.tone) }} onClick=${open}>
          <span class="dinsic"><${I} n=${x.ic || 'spark'} s=${14}/></span>
          <span class="col" style=${{ gap: '2px', minWidth: 0, textAlign: 'left' }}><b>${x.title}</b><span class="mut">${x.body}</span></span></button>`)}</div>`}
  </div>`;
}

function PsychCard({ C }) {
  const r = store.s.report; const can = !!store.caps.sample;
  return html`<div class="glowcard" style=${{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
    <div class="row"><${I} n="brain" c="ai"/><h3 style=${{ margin: 0, fontSize: '13px' }}>Score & psychology</h3><span class="chip ai">AI</span><span class="sp"></span>${r && html`<span class="dim" style=${{ fontSize: '10.5px' }}>${fmtDate(r.at)}</span>`}</div>
    ${r ? html`<div style=${{ fontSize: '15px', fontWeight: 700, lineHeight: 1.35 }}>${r.headline}</div>
      <div class="col" style=${{ gap: '8px' }}>${(r.psych || []).slice(0, 5).map(p => html`<div key=${p.k} style=${{ display: 'grid', gridTemplateColumns: '110px 1fr 34px', gap: '10px', alignItems: 'center', fontSize: '11.5px' }}><span class="mut">${p.k}</span><div class="prog"><i style=${{ width: clamp(p.v) + '%', background: 'var(--ai)' }}></i></div><b class="tn" style=${{ textAlign: 'right' }}>${p.v}</b></div>`)}</div>
      <div class="col" style=${{ gap: '6px' }}>${(r.takeaways || []).slice(0, 3).map((x, i) => html`<div key=${i} class="row" style=${{ gap: '8px', flexWrap: 'nowrap', alignItems: 'flex-start', fontSize: '12px' }}><span class="ai" style=${{ fontWeight: 800 }}>→</span><span>${x}</span></div>`)}</div>
      <div class="row"><button class="btn btn-g sm" onClick=${() => C.go('ai', { tab: 'report' })}>Open full report</button></div>`
    : html`<div class="mut" style=${{ fontSize: '12px' }}>The AI reads your whole journal and turns it into a score, a picture of your head as charts, and the three things to fix next.</div>
      <div class="row"><button class="btn btn-ai sm" disabled=${!can} onClick=${() => C.go('ai', { tab: 'report', run: true })}><${I} n="spark"/>Run my report</button>${!can && html`<span class="dim" style=${{ fontSize: '10.5px' }}>Available when opened in Claude</span>`}</div>`}
  </div>`;
}

/* ---------------- Journal ---------------- */
function useTradeFilter(ts) {
  const [f, setF] = useState({ q: '', side: '', grade: '', strategy: '', setup: '', out: '', from: '', to: '' });
  const out = useMemo(() => ts.filter(t => (!f.q || [t.symbol, t.notes, ...(t.setups || []), ...(t.mistakes || []), t.lessons].join(' ').toLowerCase().includes(f.q.toLowerCase())) && (!f.side || t.side === f.side) && (!f.grade || t.grade === f.grade) && (!f.strategy || t.strategy === f.strategy) && (!f.setup || (t.setups || []).includes(f.setup)) && (!f.out || (f.out === 'w' ? t.pnl > 0 : f.out === 'l' ? t.pnl < 0 : t.pnl === 0)) && (!f.from || dayKey(t.t) >= f.from) && (!f.to || dayKey(t.t) <= f.to)), [ts, f]);
  return [out, f, setF];
}
function FilterBar({ f, setF, S, count, total, view, setView }) {
  const [open, setOpen] = useState(false); const n = ['side', 'grade', 'strategy', 'setup', 'out', 'from', 'to'].filter(k => f[k]).length;
  return html`<div class="bar" style=${{ position: 'relative' }}>
    <button class="btn btn-g sm" onClick=${() => setOpen(!open)}><${I} n="filter"/>Filters${n ? ' · ' + n : ''}<${I} n="down" s=${12}/></button>
    ${n > 0 && html`<button class="btn btn-t xs" onClick=${() => setF({ ...f, side: '', grade: '', strategy: '', setup: '', out: '', from: '', to: '' })}>Clear</button>`}
    ${open && html`<div class="menu" style=${{ top: '50px', left: '10px', width: 'min(520px,calc(100vw - 40px))', padding: '14px' }}>
      <div class="grid g2" style=${{ gap: '12px' }}>
        <${Field} label="Outcome"><${Seg} sm v=${f.out} set=${v => setF({ ...f, out: v })} opts=${[['', 'All'], ['w', 'Wins'], ['l', 'Losses'], ['b', 'BE']]}/><//>
        <${Field} label="Side"><${Seg} sm v=${f.side} set=${v => setF({ ...f, side: v })} opts=${[['', 'All'], ['long', 'Long'], ['short', 'Short']]}/><//>
        <${Field} label="Grade"><select class="sel" value=${f.grade} onChange=${e => setF({ ...f, grade: e.target.value })}><option value="">Any</option>${GRADES.map(g => html`<option>${g}</option>`)}</select><//>
        <${Field} label="Strategy"><select class="sel" value=${f.strategy} onChange=${e => setF({ ...f, strategy: e.target.value })}><option value="">Any</option>${Object.values(S.strategies).map(s => html`<option value=${s.id}>${s.name}</option>`)}</select><//>
        <${Field} label="Setup"><select class="sel" value=${f.setup} onChange=${e => setF({ ...f, setup: e.target.value })}><option value="">Any</option>${S.settings.setups.map(s => html`<option>${s}</option>`)}</select><//>
        <div class="grid g2" style=${{ gap: '6px' }}><${Field} label="From"><input class="in" type="date" value=${f.from} onInput=${e => setF({ ...f, from: e.target.value })}/><//><${Field} label="To"><input class="in" type="date" value=${f.to} onInput=${e => setF({ ...f, to: e.target.value })}/><//></div>
      </div><div class="row" style=${{ marginTop: '12px', justifyContent: 'flex-end' }}><button class="btn btn-w sm" onClick=${() => setOpen(false)}>Done</button></div></div>`}
    <span class="sp"></span>
    <div class="search" style=${{ width: 'min(280px,100%)' }}><${I} n="search"/><input id="tsearch" placeholder="Search symbol, setup, notes…" value=${f.q} onInput=${e => setF({ ...f, q: e.target.value })}/></div>
    <span class="dim tn" style=${{ fontSize: '11px' }}>${count} / ${total}</span>
    ${setView && html`<${Seg} sm v=${view} set=${setView} opts=${[['grid', '', 'grid'], ['list', '', 'list']]}/>`}
  </div>`;
}
function TradeCard({ t, S, onClick, selected, selecting }) {
  const shot = (t.shots || [])[0]; const st = S.strategies[t.strategy];
  return html`<button class=${'tc' + (selected ? ' sel' : '')} onClick=${onClick}>
    ${selecting ? html`<span class=${'tcsel' + (selected ? ' on' : '')}>${selected && html`<${I} n="check" s=${13}/>`}</span>` : html`<span class="tcdel" role="button" tabindex="0" aria-label="Delete trade" title="Delete trade" onClick=${e => { e.stopPropagation(); askDelete([t.id]) }}><${I} n="trash" s=${14}/></span>`}
    <div class="shot">${shot ? html`<img src=${shot.url} alt="" loading="lazy"/>` : html`<div class="ph2"><${MiniLadder} t=${t}/></div>`}
      ${t.pin && html`<span class="pin chip gold"><${I} n="pin" s=${11}/>Pinned</span>`}</div>
    <div class="bd"><div class="row" style=${{ gap: '8px' }}><b>${t.symbol}</b><${Side} s=${t.side}/><${Grade} g=${t.grade}/><span class="sp"></span><span class="dim tn" style=${{ fontSize: '10.5px' }}>${fmtDate(t.t)} · ${fmtTime(t.t)}</span></div>
      <div class="row" style=${{ alignItems: 'baseline' }}><span class=${'pnl tn ' + cls(t.pnl)}>${money(t.pnl, { sign: true })}</span><span class=${'tn ' + cls(tR(t))} style=${{ fontWeight: 600 }}>${tR(t) != null ? rfmt(tR(t)) : ''}</span><span class="sp"></span>${t.group && html`<span class="chip on" title="Copy traded"><${I} n="copy" s=${11}/>×${groupOf(S, t).length}</span>`}${st && html`<span class="chip"><i style=${{ width: '7px', height: '7px', borderRadius: '50%', background: st.color }}></i>${st.name}</span>`}</div>
      ${(t.setups?.length || t.mistakes?.length) ? html`<div class="row" style=${{ gap: '5px' }}>${(t.setups || []).slice(0, 3).map(x => html`<span class="chip" key=${x}>${x}</span>`)}${(t.mistakes || []).slice(0, 2).map(x => html`<span class="chip neg" key=${x}>${x}</span>`)}</div>` : null}
    </div></button>`;
}
/* schematic of a trade's levels when there's no screenshot */
function MiniLadder({ t, h = 120 }) {
  const [ref, W] = useWidth(300);
  const e = num(t.entry), x = num(t.exit), s = num(t.stop), g = num(t.target);
  const lv = [['Target', g, 'var(--pos)'], ['Exit', x, t.pnl >= 0 ? 'var(--pos)' : 'var(--neg)'], ['Entry', e, 'var(--fg)'], ['Stop', s, 'var(--neg)']].filter(l => l[1] != null);
  if (lv.length < 2) return html`<div ref=${ref} class="dim" style=${{ fontFamily: 'var(--mono)', fontSize: '9.5px', letterSpacing: '.12em' }}>${t.symbol} · ${money(t.pnl, { sign: true })}</div>`;
  const vs = lv.map(l => l[1]); const mn = Math.min(...vs), mx = Math.max(...vs), sp = mx - mn || 1;
  const Y = v => 16 + (mx - v) / sp * (h - 32); const x1 = 14, x2 = Math.max(60, W - 118);
  const labs = lv.map(l => ({ n: l[0], v: l[1], c: l[2], y: Y(l[1]) })).sort((a, b) => a.y - b.y);
  for (let k = 1; k < labs.length; k++) if (labs[k].y - labs[k - 1].y < 13) labs[k].y = labs[k - 1].y + 13;
  const shift = Math.max(0, labs[labs.length - 1].y - (h - 6)); labs.forEach(l => l.y -= shift);
  return html`<div ref=${ref} style=${{ width: '100%', height: h + 'px' }}><svg width=${W} height=${h} viewBox=${`0 0 ${W} ${h}`} class="svgc" style=${{ display: 'block', maxWidth: '100%' }}>
    ${e != null && x != null && html`<rect x=${x1 + 24} y=${Math.min(Y(e), Y(x))} width=${x2 - x1 - 48} height=${Math.max(2, Math.abs(Y(e) - Y(x)))} rx="2" fill=${t.pnl >= 0 ? 'var(--poss)' : 'var(--negs)'}/>`}
    ${lv.map(([n, v, c]) => html`<line key=${n} x1=${x1} x2=${x2} y1=${Y(v)} y2=${Y(v)} stroke=${c} stroke-width="1.5" stroke-dasharray=${n === 'Stop' || n === 'Target' ? '4 4' : ''}/>`)}
    ${labs.map(l => html`<text key=${'l' + l.n} x=${x2 + 8} y=${l.y + 3.5} style=${{ fill: l.c }}>${l.n} ${l.v}</text>`)}</svg></div>`;
}

function Journal({ C, params }) {
  const { S, D } = C; const [tab, setTab] = useState(params?.day ? 'daily' : (LS.get('compound.jtab', 'trades')));
  const [view, setView] = useState(LS.get('compound.jview', 'grid'));
  const [ts, f, setF] = useTradeFilter(D.ts); const s = stats(ts);
  const [planReq, setPlanReq] = useState(0);
  const [sel, setSel] = useState(null); const selTog = id => setSel(x => x.includes(id) ? x.filter(y => y !== id) : [...x, id]);
  useEffect(() => { if (params?.day) setTab('daily') }, [params]);
  return html`<div class="page">
    <${PageHead} title="Trade journal" sub=${D.ts.length + ' trades logged · ' + scopeLabel(S, C.F)}>
      <${Seg} v=${tab} set=${v => { setTab(v); LS.set('compound.jtab', v) }} opts=${[['trades', 'Trades', 'book'], ['daily', 'Daily', 'cal'], ['weekly', 'Weekly', 'cal']]}/>
      ${tab === 'daily' ? html`<button class="btn btn-g" onClick=${() => UI.open('trade')}><${I} n="plus"/>Log trade</button><button class="btn btn-w" onClick=${() => setPlanReq(n => n + 1)}><${I} n="check"/>${S.days[todayKey()]?.plan ? 'Edit today' : 'Plan today'}</button>`
        : html`<button class="btn btn-g" onClick=${() => UI.open('quick')}><${I} n="bolt"/>Quick log</button><button class="btn btn-w" onClick=${() => UI.open('trade')}><${I} n="plus"/>Log trade</button>`}
    <//>
    ${tab === 'trades' && html`
      <div class="row"><span class="lbl">Performance</span><span class="sp"></span><button class="btn btn-t xs" onClick=${() => UI.open('import')}><${I} n="upload" s=${14}/>Import</button><button class="btn btn-t xs" onClick=${C.toggleHide}><${I} n=${UIS.hide ? 'eye' : 'eyeoff'} s=${14}/>${UIS.hide ? 'Show' : 'Hide'} P&L</button></div>
      <div class="grid gk">
        <${Kpi} k="Total P&L" v=${html`<span class=${s.net < 0 ? 'neg' : 'acc'}>${money(s.net, { dec: 2 })}</span>`} s=${`${s.w}W / ${s.l}L`}/>
        <${Kpi} k="Win rate" v=${pct(s.wr)} s=${s.n + ' total trades'}/>
        <${Kpi} k="Avg win R" v=${s.avgWR != null ? s.avgWR.toFixed(2) + 'R' : '0.00R'} s=${'Profit factor ' + (s.pf === Infinity ? '∞' : s.pf.toFixed(2))}/>
        <${Kpi} k="Avg win / loss" v=${money(s.avgW, { dec: 2 })} s=${'Avg loss: ' + money(-s.avgL, { dec: 2 })}/>
      </div>
      <${FilterBar} f=${f} setF=${setF} S=${S} count=${ts.length} total=${D.ts.length} view=${view} setView=${v => { setView(v); LS.set('compound.jview', v) }}/>
      ${ts.length > 0 && html`<div class=${'row selbar' + (sel ? ' on' : '')}>${sel ? html`<b class="tn">${sel.length} selected</b><button class="btn btn-t xs" onClick=${() => setSel(ts.map(t => t.id))}>Select all ${ts.length}</button><span class="sp"></span><button class="btn btn-g sm" onClick=${() => setSel(null)}>Cancel</button><button class="btn btn-d sm" disabled=${!sel.length} onClick=${() => askDelete(sel, () => setSel(null))}><${I} n="trash"/>Delete${sel.length ? ' ' + sel.length : ''}</button>`
        : html`<span class="sp"></span><button class="btn btn-t xs" onClick=${() => setSel([])}><${I} n="check" s=${13}/>Select trades</button>`}</div>`}
      ${!ts.length ? html`<${Empty} title=${D.ts.length ? 'No trades match' : 'No trades yet'} body=${D.ts.length ? 'Loosen the filters to see more.' : 'Log one by hand, or bring your history in from your broker.'}>${!D.ts.length && html`<button class="btn btn-w" onClick=${() => UI.open('trade')}>Log a trade</button><button class="btn btn-t" onClick=${() => UI.open('import')}>Import trades</button>`}<//>`
        : view === 'grid' ? html`<div class="tgrid">${ts.map(t => html`<${TradeCard} key=${t.id} t=${t} S=${S} selecting=${!!sel} selected=${sel?.includes(t.id)} onClick=${() => sel ? selTog(t.id) : UI.open('detail', { id: t.id, list: ts.map(x => x.id) })}/>`)}</div>`
        : html`<div class="card" style=${{ padding: 0 }}><${TradeTable} ts=${ts} S=${S} sel=${sel} setSel=${setSel}/></div>`}`}
    ${tab === 'daily' && html`<${DailyView} C=${C} focus=${params?.day} planReq=${planReq}/>`}
    ${tab === 'weekly' && html`<${WeeklyView} C=${C}/>`}
  </div>`;
}

function WeeklyView({ C }) {
  const { S, D } = C;
  const wks = useMemo(() => { const m = {}; for (const t of D.ts) { const k = dayKey(weekStart(t.t)); (m[k] ||= []).push(t) } m[dayKey(weekStart(new Date()))] ||= []; return Object.entries(m).sort((a, b) => b[0] < a[0] ? -1 : 1) }, [D]);
  return html`<div class="col" style=${{ gap: '12px' }}>${wks.slice(0, 40).map(([k, ts]) => { const s = stats(ts); const ws = parseDay(k); const bars = [0, 1, 2, 3, 4].map(i => { const dk = dayKey(addDays(ws, i)); const dt = ts.filter(t => dayKey(t.t) === dk); return { l: DOW[i], v: sum(dt, t => t.pnl), k: dk } }); const rv = S.days['w-' + k];
    return html`<div class="card" key=${k}><div class="ch"><h3>Week of ${fmtDate(ws)}</h3><span class="sub">${fmtDate(ws)} – ${fmtDate(addDays(ws, 4))}</span><span class="sp"></span><span class=${'tn ' + cls(s.net)} style=${{ fontSize: '19.5px', fontWeight: 800 }}>${s.n ? money(s.net, { sign: true, dec: 0 }) : '—'}</span></div>
      <div class="grid wk">
        <${Bars} data=${bars} h=${150} onPick=${d => C.go('journal', { day: d.k })}/>
        <div class="col" style=${{ gap: '8px' }}>
          <div class="grid g4 keep2" style=${{ gap: '8px' }}><div><div class="lbl">Trades</div><b>${s.n}</b></div><div><div class="lbl">Win</div><b>${pct(s.wr, 0)}</b></div><div><div class="lbl">PF</div><b>${s.pf === Infinity ? '∞' : s.pf.toFixed(2)}</b></div><div><div class="lbl">Exp</div><b>${s.expR != null ? rfmt(s.expR) : money(s.exp, { dec: 0 })}</b></div></div>
          <textarea class="ta" rows="3" placeholder="Weekly review: what worked, what to cut, focus for next week" value=${rv?.text || ''} onInput=${e => store.put('days', { id: 'w-' + k, week: true, text: e.target.value }, 900)}></textarea>
          <div class="row"><${AskBtn} label="AI weekly recap" q=${`Give me a weekly recap for the week starting ${k}. Use my trades from that week. Grade the week, name the biggest leak with numbers, and set one measurable goal for next week.`} C=${C}/></div>
        </div></div></div>` })}</div>`;
}

/* ---------------- Trade detail ---------------- */
function TradeDetail({ id, list, onClose }) {
  const S = useStore(); const [cur, setCur] = useState(id); const [lb, setLb] = useState(null); const [ai, setAi] = useState(false); const [pa, setPa] = useState(LS.get('compound.pa', 'replay')); const [tsym, setTsym] = useState(() => tvSymFor(S.trades[id]?.symbol || 'MNQ'));
  list = list || [cur];
  const raw = S.trades[cur];
  const i = list.indexOf(cur); const nav = d => { const n = list[i + d]; n && setCur(n) };
  useEffect(() => { const k = e => { if (e.target.closest && e.target.closest('input,textarea')) return; if (e.key === 'ArrowRight' || e.key === 'j') nav(1); if (e.key === 'ArrowLeft' || e.key === 'k') nav(-1) }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) });
  const bars = useChartFor(raw, S);
  if (!raw) return html`<${Drawer} onClose=${onClose}><div class="mb"><${Empty} title="Trade deleted"/></div><//>`;
  const c = tradeCalc(raw, S.settings); const t = { ...raw, ...c }; const r = tR(t); const st = S.strategies[t.strategy]; const acc = S.accounts[t.account];
  const review = async () => {
    const smp = store.caps.sample; if (!smp) return toast('AI works when Compound is opened inside Claude'); setAi(true);
    try {
      const imgs = []; for (const s of (t.shots || []).slice(0, 2)) { try { const b = await (await fetch(s.url)).blob(); imgs.push(b) } catch (e) { } }
      const prompt = `You are a strict but supportive futures trading coach (ICT/SMC literate). Review this one trade. Be specific, short, and practical. Format: **Verdict** (one line), **What was right**, **What to fix** (bullets), **Rule to add** (one line).\n\nTrade:\n${tradeLine(t, S)}\nNotes: ${t.notes || '—'}\nLesson written: ${t.lessons || '—'}\n${st ? `Strategy "${st.name}": entry rules: ${(st.entry || []).join('; ')}; invalidation: ${st.invalid}; min R:R ${st.minRR}` : 'No strategy tagged.'}\n${imgs.length ? 'Chart screenshots attached.' : 'No screenshots.'}`;
      let res; try { res = await smp(prompt, { images: imgs.length ? imgs : undefined, modelTier: 'default' }) } catch (e) { if (imgs.length) res = await smp(prompt, { modelTier: 'default' }); else throw e }
      store.patch('trades', t.id, { ai: { text: res.text, at: Date.now() } });
    } catch (e) { toast(e?.code === 'rate_limited' ? 'AI is busy. Try again in a minute.' : 'AI review did not run') }
    setAi(false);
  };
  return html`<${Drawer} onClose=${onClose} head=${html`<div class="row" style=${{ gap: '10px' }}><button class="ib" disabled=${i <= 0} onClick=${() => nav(-1)} aria-label="Previous trade"><${I} n="left"/></button><button class="ib" disabled=${i < 0 || i >= list.length - 1} onClick=${() => nav(1)} aria-label="Next trade"><${I} n="right"/></button>
      <b style=${{ fontSize: '16px' }}>${t.symbol}</b><${Side} s=${t.side}/><${Grade} g=${t.grade}/><span class="mut hide-m" style=${{ fontSize: '11.5px' }}>${fmtLong(t.t)} · ${fmtTime(t.t)}</span></div>`}>
    <div class="mb" style=${{ gap: '18px' }}>
      <div class="row" style=${{ alignItems: 'flex-end', gap: '18px' }}>
        <div><div class="lbl">Net P&L</div><div class=${'tn ' + cls(t.pnl)} style=${{ fontSize: '35px', fontWeight: 900, letterSpacing: '-.04em', lineHeight: 1.05 }}>${money(t.pnl, { sign: true })}</div></div>
        <div><div class="lbl">R</div><div class=${'tn ' + cls(r)} style=${{ fontSize: '23px', fontWeight: 800 }}>${r != null ? rfmt(r) : '—'}</div></div>
        <span class="sp"></span>
        <button class=${'btn sm ' + (t.pin ? 'btn-a' : 'btn-g')} onClick=${() => store.patch('trades', t.id, { pin: !t.pin })}><${I} n="pin"/>${t.pin ? 'Pinned' : 'Pin'}</button>
        <button class="btn btn-g sm" onClick=${() => UI.open('trade', { id: t.id })}><${I} n="edit"/>Edit</button><button class="btn btn-g sm dangerh" onClick=${() => askDelete([t.id], onClose)} aria-label="Delete trade"><${I} n="trash"/><span class="hide-m">Delete</span></button>
        <button class="btn btn-w sm" onClick=${() => UI.open('tcard', { id: t.id })}><${I} n="send"/>Share</button><button class="btn btn-ai sm" onClick=${review} disabled=${ai}><${I} n="spark"/>${ai ? 'Reviewing…' : 'AI review'}</button>
      </div>
      <div class="card" style=${{ padding: '14px' }}><div class="ch"><span class="lbl">Price action</span>${LIVE_OK && html`<${Seg} sm v=${pa} set=${v => { setPa(v); LS.set('compound.pa', v) }} opts=${[['replay', 'Replay'], ['live', 'Live']]}/>`}<span class="sp"></span><a class="btn btn-t xs" href=${tvURL(t.symbol)} target="_blank" rel="noopener"><${I} n="ext" s=${13}/>Open ${t.symbol} in TradingView</a>${t.tv && html`<a class="btn btn-t xs" href=${t.tv} target="_blank" rel="noopener"><${I} n="link" s=${13}/>Snapshot</a>`}</div>
        ${pa === 'live' && LIVE_OK ? html`<div class="row" style=${{ marginBottom: '8px' }}><${TVSymPicker} sym=${tsym} setSym=${setTsym} fam=${instr(t.symbol).fam}/></div><${TVLive} symbol=${tsym} interval="1" h=${460}/><div class="dim" style=${{ fontSize: '10.5px', marginTop: '6px' }}>Live chart. Scroll back to ${fmtDate(t.t)} ${fmtTime(t.t)} to see this entry. The Replay tab marks it on the candles automatically.</div>`
        : bars ? html`<${PriceChart} bars=${bars.bars} trades=${[t]} focus=${t} h=${340}/>` : html`<div style=${{ height: '170px' }}><${MiniLadder} t=${t} h=${170}/></div><div class="dim" style=${{ fontSize: '11px', marginTop: '8px' }}>Import ${instr(t.symbol).fam} bars on the Chart page (TradingView → Export chart data) and this trade plots on real candles.</div>`}
      </div>
      ${(t.shots || []).length > 0 && html`<div class="shots" style=${{ gridTemplateColumns: 'repeat(auto-fill,minmax(240px,1fr))' }}>${t.shots.map(s => html`<div class="s" key=${s.id}><img src=${s.url} alt="Trade screenshot" onClick=${() => setLb(s.url)}/></div>`)}</div>`}
      <div class="grid g6 keep2" style=${{ gap: '8px' }}>${[['Entry', t.entry || '—'], ['Exit', t.exit || '—'], ['Stop', t.stop || '—'], ['Target', t.target || '—'], [t.unit === 'lot' ? 'Lots' : 'Contracts', t.qty], [t.unit === 'lot' ? 'Points · pips' : 'Points', t.pts != null ? (t.pts > 0 ? '+' : '') + t.pts.toFixed(2) + (t.unit === 'lot' ? ' · ' + (t.pts / (num(t.pip) || 1)).toFixed(1) : '') : '—'], ['Risk', t.risk ? money(t.risk) : '—'], ['Planned R:R', t.rr ? '1:' + t.rr.toFixed(2) : '—'], ['Hold', fmtDur(holdMin(t))], ['Session', sessionOf(t)], ['Fees', money(t.fees, { dec: 2 })], ['MAE / MFE', (t.mae || '—') + ' / ' + (t.mfe || '—')]].map(([k, v]) => html`<div class="card tight" key=${k}><div class="lbl">${k}</div><div class="tn" style=${{ fontWeight: 700, marginTop: '4px' }}>${v}</div></div>`)}</div>
      <div class="grid g2">
        <div class="col" style=${{ gap: '12px' }}>
          ${t.notes && html`<div><div class="lbl" style=${{ marginBottom: '6px' }}>Notes</div><div class="mdtx">${t.notes}</div></div>`}
          ${t.lessons && html`<div class="card tight" style=${{ borderColor: 'var(--accg)' }}><div class="lbl">Lesson</div><div style=${{ marginTop: '4px', fontWeight: 600 }}>${t.lessons}</div></div>`}
          <div class="row" style=${{ gap: '6px' }}>${(t.setups || []).map(x => html`<span class="chip" key=${x}>${x}</span>`)}${(t.mistakes || []).map(x => html`<span class="chip neg" key=${x}>${x}</span>`)}${t.rules === true && html`<span class="chip pos">Rules kept</span>`}${t.rules === false && html`<span class="chip neg">Rule broken</span>`}</div>
          <div class="row" style=${{ gap: '6px' }}>${(t.emoBefore || []).map(x => html`<span class="chip" key=${'b' + x}>Before: ${x}</span>`)}${(t.emoAfter || []).map(x => html`<span class="chip" key=${'a' + x}>After: ${x}</span>`)}</div>
          ${t.group ? html`<${CopyGroupCard} S=${S} t=${t}/>` : html`<div class="mut" style=${{ fontSize: '11.5px' }}>${acc ? html`<span class="row" style=${{ gap: '8px' }}><${FirmLogo} id=${acc.firm} s=${22}/>${acc.label}</span>` : 'No account'}</div>`}
        </div>
        <div class="col" style=${{ gap: '12px' }}>
          ${st && html`<div class="card tight"><div class="row"><i style=${{ width: '9px', height: '9px', borderRadius: '50%', background: st.color }}></i><b>${st.name}</b><span class="sp"></span><span class="dim" style=${{ fontSize: '10.5px' }}>min ${st.minRR}R</span></div>
            ${(st.entry || []).length > 0 && html`<div class="col" style=${{ gap: '2px', marginTop: '8px' }}>${st.entry.map((e, j) => { const ok = (t.ruleChecks || {})[j]; return html`<button key=${j} class=${'chk' + (ok ? ' on' : '')} onClick=${() => store.patch('trades', t.id, { ruleChecks: { ...(t.ruleChecks || {}), [j]: !ok } })}><span class="bx">${ok && html`<${I} n="check" w=${3}/>`}</span><span>${e}</span></button>` })}</div>`}
            ${t.rr && st.minRR && t.rr < +st.minRR && html`<div class="chip neg" style=${{ marginTop: '8px' }}>Planned R:R ${t.rr.toFixed(2)} is under this strategy's ${st.minRR}</div>`}</div>`}
          ${t.ai && html`<div class="glowcard" style=${{ padding: '14px 16px' }}><div class="row"><${I} n="spark" c="ai"/><b>Coach review</b><span class="sp"></span><span class="dim" style=${{ fontSize: '10.5px' }}>${fmtDate(t.ai.at)}</span></div><div class="msg a" style=${{ marginTop: '8px' }}><div class="tx" dangerouslySetInnerHTML=${{ __html: mdLite(t.ai.text) }}></div></div></div>`}
        </div>
      </div>
    </div>${lb && html`<${Lightbox} src=${lb} onClose=${() => setLb(null)}/>`}<//>`;
}
function tradeLine(t, S) { const c = tradeCalc(t, S.settings); const r = c.risk ? (c.pnl / c.risk).toFixed(2) + 'R' : 'n/a'; return `${t.t?.replace('T', ' ')} | ${t.symbol} ${t.side} x${t.qty} | entry ${t.entry || '?'} exit ${t.exit || '?'} stop ${t.stop || '?'} target ${t.target || '?'} | P&L ${c.pnl} | ${r} | hold ${fmtDur(holdMin(t))} | session ${sessionOf(t)} | grade ${t.grade || '-'} | strategy ${S.strategies[t.strategy]?.name || '-'} | setups ${(t.setups || []).join('/') || '-'} | mistakes ${(t.mistakes || []).join('/') || '-'} | rules ${t.rules === true ? 'kept' : t.rules === false ? 'broken' : '?'} | feel before ${(t.emoBefore || []).join('/') || '-'} after ${(t.emoAfter || []).join('/') || '-'} | acct ${S.accounts[t.account]?.label || '-'}` }

/* ---------------- Showcase ---------------- */
function Showcase({ C }) {
  const { S, D } = C; const [ts, f, setF] = useTradeFilter(D.ts.filter(t => t.pin || t.grade === 'A+' || t.show)); const [pick, setPick] = useState(false);
  const pinned = D.ts.filter(t => t.pin).slice(0, 3);
  return html`<div class="page">
    <${PageHead} title="Showcase" sub="Your best setups, kept here to study."><span class="pill"><b>${ts.length}</b> added</span><button class="btn btn-w" onClick=${() => setPick(true)}><${I} n="plus"/>Add trade</button><//>
    ${pinned.length > 0 && html`<div><div class="lbl" style=${{ marginBottom: '10px' }}>Pinned · ${pinned.length}/3</div><div class="grid g3">${pinned.map(t => html`<${TradeCard} key=${t.id} t=${t} S=${S} onClick=${() => UI.open('detail', { id: t.id, list: pinned.map(x => x.id) })}/>`)}</div></div>`}
    <${FilterBar} f=${f} setF=${setF} S=${S} count=${ts.length} total=${ts.length}/>
    ${ts.length ? html`<div class="tgrid">${ts.map(t => html`<${TradeCard} key=${t.id} t=${t} S=${S} onClick=${() => UI.open('detail', { id: t.id, list: ts.map(x => x.id) })}/>`)}</div>`
      : html`<${Empty} icon="star" title="No trades in your playbook yet" body="Every trade you grade A+ lands here automatically. Pin up to 3 favourites from any trade's detail, or add trades by hand."><button class="btn btn-w" onClick=${() => setPick(true)}><${I} n="plus"/>Add a trade</button><//>`}
    ${pick && html`<${Modal} title="Add to showcase" onClose=${() => setPick(false)} size="wide"><div class="col" style=${{ gap: '6px', maxHeight: '60vh', overflow: 'auto' }}>${D.ts.slice(0, 200).map(t => html`<button key=${t.id} class="row" style=${{ padding: '9px 10px', borderRadius: '10px', background: 'var(--card)', flexWrap: 'nowrap', width: '100%', gap: '10px' }} onClick=${() => store.patch('trades', t.id, { show: !t.show })}><span class=${'chk' + (t.show || t.grade === 'A+' ? ' on' : '')} style=${{ width: 'auto' }}><span class="bx">${(t.show || t.grade === 'A+') && html`<${I} n="check" w=${3}/>`}</span></span><span class="dim tn">${fmtDate(t.t)}</span><b>${t.symbol}</b><${Side} s=${t.side}/><${Grade} g=${t.grade}/><span class="sp"></span><${Money} v=${t.pnl}/></button>`)}${!D.ts.length && html`<div class="dim">Log trades first.</div>`}</div><//>`}
  </div>`;
}

/* ---------------- Strategy ---------------- */
function Strategy({ C }) {
  const { S, D } = C; const list = Object.values(S.strategies).sort((a, b) => (a.created || 0) - (b.created || 0)); const [open, setOpen] = useState(null);
  const untagged = D.ts.filter(t => !t.strategy);
  return html`<div class="page">
    <${PageHead} title="Strategy" sub=${list.length + ' strategies defined'}><button class="btn btn-w" onClick=${() => UI.open('strategy')}><${I} n="plus"/>New strategy</button><//>
    <div class="card" style=${{ background: 'linear-gradient(90deg,var(--ais),transparent 60%),var(--card)', borderColor: 'rgba(157,123,255,.25)', display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
      <span class="logo" style=${{ width: '36px', height: '36px', background: 'linear-gradient(135deg,#5B35E8,#9D7BFF)' }}><${I} n="spark" s=${18}/></span>
      <div><b>Your AI coach reads these</b><div class="mut" style=${{ fontSize: '12px', marginTop: '3px' }}>Every strategy here goes to the coach alongside your journal. Tag a trade to one and the coach holds that trade to these rules (your entry conditions, your invalidation, your minimum R:R) rather than to a generic idea of a good trade. The more you write down, the more it can hold you to.</div></div></div>
    ${!list.length ? html`<${Empty} icon="target" title="No strategies yet" body="Create your first strategy to start tracking which setups actually pay you."><button class="btn btn-w" onClick=${() => UI.open('strategy')}><${I} n="plus"/>New strategy</button><//>`
    : html`<div class="grid g2">${list.map(s => { const ts = D.ts.filter(t => t.strategy === s.id); const st = stats(ts); const eq = equitySeries(ts).map(p => p.v); const grade = !st.n ? '—' : st.pf >= 2 && st.n >= 10 ? 'A' : st.pf >= 1.4 ? 'B' : st.pf >= 1 ? 'C' : 'D';
      return html`<div class="card" key=${s.id} style=${{ borderTop: `2px solid ${s.color}` }}>
        <div class="ch"><h3 style=${{ fontSize: '15px' }}>${s.name}</h3><${Grade} g=${grade === '—' ? '' : grade}/><span class="sp"></span><button class="ib" onClick=${() => UI.open('strategy', { id: s.id })} aria-label="Edit strategy"><${I} n="edit"/></button></div>
        ${s.desc && html`<div class="mut" style=${{ fontSize: '12px', marginBottom: '12px' }}>${s.desc}</div>`}
        <div class="row" style=${{ gap: '18px', alignItems: 'flex-end' }}>
          <div><div class="lbl">Net</div><div class=${'tn ' + cls(st.net)} style=${{ fontSize: '21px', fontWeight: 800 }}>${money(st.net, { sign: true, dec: 0 })}</div></div>
          <div><div class="lbl">Trades</div><b class="tn">${st.n}</b></div><div><div class="lbl">Win</div><b class="tn">${pct(st.wr, 0)}</b></div><div><div class="lbl">PF</div><b class="tn">${st.pf === Infinity ? '∞' : st.pf.toFixed(2)}</b></div><div><div class="lbl">Exp</div><b class="tn">${st.expR != null ? rfmt(st.expR) : '—'}</b></div>
          <span class="sp"></span><${Spark} vals=${[0, ...eq]} w=${130} h=${40} color=${s.color}/></div>
        <div class="divider" style=${{ margin: '14px 0' }}></div>
        <div class="grid g2" style=${{ gap: '14px', fontSize: '11.5px' }}>
          <div><div class="lbl" style=${{ marginBottom: '6px' }}>Entry conditions</div>${(s.entry || []).length ? s.entry.map((e, i) => html`<div key=${i} class="row" style=${{ gap: '8px', flexWrap: 'nowrap', alignItems: 'flex-start', margin: '3px 0' }}><span class="dim tn">${i + 1}</span><span>${e}</span></div>`) : html`<span class="dim">Not written yet</span>`}</div>
          <div class="col" style=${{ gap: '8px' }}><div><div class="lbl">Invalidation</div><div>${s.invalid || html`<span class="dim">—</span>`}</div></div><div><div class="lbl">Timeframes · markets</div><div>${s.tf} · ${s.markets}</div></div><div><div class="lbl">Minimum R:R</div><div>${s.minRR}</div></div></div>
        </div>
        ${(s.shots || []).length > 0 && html`<div class="shots" style=${{ marginTop: '12px' }}>${s.shots.slice(0, 3).map(x => html`<div class="s" key=${x.id}><img src=${x.url} alt="Example"/></div>`)}</div>`}
        ${st.n > 0 && html`<button class="btn btn-t xs" style=${{ marginTop: '12px' }} onClick=${() => setOpen(open === s.id ? null : s.id)}>${open === s.id ? 'Hide' : 'Show'} ${st.n} trades</button>`}
        ${open === s.id && html`<div style=${{ marginTop: '8px' }}><${TradeTable} ts=${ts} S=${S} showAcct=${false}/></div>`}
      </div>` })}</div>`}
    ${untagged.length > 0 && list.length > 0 && html`<div class="card tight row"><${I} n="target"/><span>${untagged.length} trades have no strategy. Tag them so each playbook's numbers are honest.</span><span class="sp"></span><button class="btn btn-g sm" onClick=${() => UI.open('detail', { id: untagged[0].id, list: untagged.map(t => t.id) })}>Review untagged</button></div>`}
  </div>`;
}

/* tiny markdown for AI replies */
function mdLite(s) {
  s = esc(s || '');
  s = s.replace(/^### (.*)$/gm, '<h4>$1</h4>').replace(/^## (.*)$/gm, '<h4>$1</h4>').replace(/^# (.*)$/gm, '<h4>$1</h4>');
  s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code>$1</code>').replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  const lines = s.split('\n'); let out = '', inL = null;
  for (const ln of lines) {
    const ul = ln.match(/^\s*[-•*] (.*)/), ol = ln.match(/^\s*\d+[.)] (.*)/);
    if (ul || ol) { const tg = ul ? 'ul' : 'ol'; if (inL !== tg) { if (inL) out += `</${inL}>`; out += `<${tg}>`; inL = tg } out += `<li>${(ul || ol)[1]}</li>`; continue }
    if (inL) { out += `</${inL}>`; inL = null }
    if (/^<h4>/.test(ln)) out += ln; else if (ln.trim()) out += `<p>${ln}</p>`;
  }
  if (inL) out += `</${inL}>`;
  return out;
}
function AskBtn({ label, q, C }) { return html`<button class="btn btn-t xs ai" onClick=${() => C.go('ai', { ask: q })}><${I} n="spark" s=${13}/>${label}</button>` }

function CopyGroupCard({ S, t }) {
  const g = groupOf(S, t).map(x => ({ ...x, ...tradeCalc(x, S.settings) })).sort((a, b) => (b.lead ? 1 : 0) - (a.lead ? 1 : 0));
  const tot = sum(g, x => x.pnl);
  return html`<div class="card tight" style=${{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
    <div class="row"><${I} n="copy" s=${15}/><b>Copy trade</b><span class="mut" style=${{ fontSize: '11px' }}>${g.length} accounts</span><span class="sp"></span><span class="mut" style=${{ fontSize: '11px' }}>Total</span><b class=${'tn ' + cls(tot)}>${money(tot, { sign: true })}</b></div>
    ${g.map(x => { const a = S.accounts[x.account]; return html`<button key=${x.id} class="row" style=${{ flexWrap: 'nowrap', gap: '9px', fontSize: '11.5px', padding: '6px 8px', borderRadius: '9px', background: x.id === t.id ? 'var(--card2)' : 'transparent', width: '100%' }} onClick=${() => UI.open('detail', { id: x.id, list: g.map(y => y.id) })}>${a ? html`<${FirmLogo} id=${a.firm} s=${20}/>` : null}<span style=${{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>${a?.label || 'No account'}</span><span class=${'chip ' + (x.lead ? 'on' : '')} style=${{ height: '20px', fontSize: '9.5px' }}>${x.lead ? 'Main' : 'Copy'}</span><span class="sp"></span><span class="dim tn">${qtyFmt(x)}</span><span class=${'tn ' + cls(x.pnl)} style=${{ minWidth: '70px', textAlign: 'right', fontWeight: 700 }}>${money(x.pnl, { sign: true })}</span></button>` })}
  </div>`;
}
