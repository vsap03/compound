/* ================= Quarterly theory: every cycle split in four, New York time ================= */
const AMDX = [['Q1', 'Accumulation', 'A'], ['Q2', 'Manipulation', 'M'], ['Q3', 'Distribution', 'D'], ['Q4', 'Continuation / reversal', 'X']];
const NYZ = 'America/New_York';
/* wall-clock New York date+time → instant */
const nyAt = (y, mo, d, h = 0, mi = 0) => { const dd = new Date(Date.UTC(y, mo - 1, d)); return tzInstant(dd.toISOString().slice(0, 10), h, mi, NYZ) };
function cyclesAt(now = new Date()) {
  const p = nyParts(+now); const out = [];
  // Year
  { const q = Math.floor((p.mo - 1) / 3); const st = nyAt(p.y, q * 3 + 1, 1), en = q === 3 ? nyAt(p.y + 1, 1, 1) : nyAt(p.y, q * 3 + 4, 1);
    out.push({ k: 'year', n: 'Yearly', unit: 'Quarters of the year', q, st, en, parts: [0, 1, 2, 3].map(i => ({ l: ['Jan–Mar', 'Apr–Jun', 'Jul–Sep', 'Oct–Dec'][i], st: nyAt(p.y, i * 3 + 1, 1) })), cyc: [nyAt(p.y, 1, 1), nyAt(p.y + 1, 1, 1)], to: { l: 'True year open', at: nyAt(p.y, 4, 1), note: 'First trading day of April' } }) }
  // Month: weeks 1-4 by day of month (1–7, 8–14, 15–21, 22–end)
  { const q = Math.min(3, Math.floor((p.d - 1) / 7)); const dim = new Date(Date.UTC(p.y, p.mo, 0)).getUTCDate(); const nm = p.mo === 12 ? [p.y + 1, 1] : [p.y, p.mo + 1];
    const bounds = [1, 8, 15, 22].map(d => nyAt(p.y, p.mo, d)); const st = bounds[q], en = q === 3 ? nyAt(nm[0], nm[1], 1) : bounds[q + 1];
    out.push({ k: 'month', n: 'Monthly', unit: 'Weeks of the month', q, st, en, parts: [0, 1, 2, 3].map(i => ({ l: ['Days 1–7', '8–14', '15–21', '22–' + dim][i], st: bounds[i] })), cyc: [bounds[0], nyAt(nm[0], nm[1], 1)], to: { l: 'True month open', at: bounds[1], note: 'Start of the second week' } }) }
  // Week: each trading day starts 18:00 the evening before. Q1 Mon, Q2 Tue, Q3 Wed, Q4 Thu, then Friday closes the week
  { const td = new Date(Date.UTC(p.y, p.mo - 1, p.d + (p.h >= 18 ? 1 : 0))); let wd = (td.getUTCDay() + 6) % 7; const wknd = wd > 4;
    const mon = new Date(td); mon.setUTCDate(td.getUTCDate() - wd + (wknd ? 7 : 0)); if (wknd) wd = -1;
    const day = i => { const x = new Date(mon); x.setUTCDate(mon.getUTCDate() + i - 1); return nyAt(x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate(), 18, 0) };
    const parts = [0, 1, 2, 3, 4].map(i => ({ l: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'][i], st: day(i) })); const q = Math.max(0, wd);
    out.push({ k: 'week', n: 'Weekly', unit: wknd ? 'Weekend · next week starts Sunday 18:00' : 'Days of the week (from 18:00 the evening before)', q, st: wknd ? new Date(+now) : parts[q].st, en: wknd ? day(0) : (q === 4 ? new Date(+day(4) + 23 * 3600e3) : parts[q + 1].st), parts, cyc: [day(0), new Date(+day(4) + 23 * 3600e3)], five: true, to: { l: 'True week open', at: day(1), note: "Monday 18:00 (Tuesday's session)" } }) }
  // Day: 6h quarters from 18:00
  { const base = p.h >= 18 ? { ...p } : null; let dStart; if (p.h >= 18) dStart = nyAt(p.y, p.mo, p.d, 18); else { const x = new Date(Date.UTC(p.y, p.mo - 1, p.d)); x.setUTCDate(x.getUTCDate() - 1); dStart = nyAt(x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate(), 18) }
    const parts = [0, 1, 2, 3].map(i => ({ l: ['Asia 18–00', 'London 00–06', 'NY AM 06–12', 'NY PM 12–18'][i], st: new Date(+dStart + i * 6 * 3600e3) })); const q = Math.min(3, Math.floor((+now - +dStart) / (6 * 3600e3)));
    out.push({ k: 'day', n: 'Daily', unit: 'Six-hour sessions', q, st: parts[q].st, en: new Date(+parts[q].st + 6 * 3600e3), parts, cyc: [dStart, new Date(+dStart + 24 * 3600e3)], to: { l: 'True day open', at: parts[1].st, note: 'Midnight New York' } }) }
  // Session (90 min) and micro (22.5 min) inside the current 6h block
  { const d = out[3]; const s0 = d.st; const q = Math.min(3, Math.floor((+now - +s0) / (90 * 60e3))); const parts = [0, 1, 2, 3].map(i => ({ l: hmNY(new Date(+s0 + i * 90 * 60e3)), st: new Date(+s0 + i * 90 * 60e3) }));
    out.push({ k: 'sess', n: '90-minute', unit: 'Quarters of the ' + ['Asia', 'London', 'NY AM', 'NY PM'][d.q] + ' session', q, st: parts[q].st, en: new Date(+parts[q].st + 90 * 60e3), parts, cyc: [s0, new Date(+s0 + 6 * 3600e3)], to: { l: 'True session open', at: parts[1].st, note: 'Start of the second 90 minutes' } });
    const m0 = parts[q].st; const mq = Math.min(3, Math.floor((+now - +m0) / (22.5 * 60e3))); const mp = [0, 1, 2, 3].map(i => ({ l: hmNY(new Date(+m0 + i * 22.5 * 60e3)), st: new Date(+m0 + i * 22.5 * 60e3) }));
    out.push({ k: 'micro', n: 'Micro', unit: '22.5-minute quarters of this 90 minutes', q: mq, st: mp[mq].st, en: new Date(+mp[mq].st + 22.5 * 60e3), parts: mp, cyc: [m0, new Date(+m0 + 90 * 60e3)], to: { l: 'True 90-minute open', at: mp[1].st, note: 'Start of the second 22.5 minutes' } }) }
  return out.map(c => ({ ...c, prog: clamp((+now - +c.st) / (+c.en - +c.st), 0, 1), cprog: clamp((+now - +c.cyc[0]) / (+c.cyc[1] - +c.cyc[0]), 0, 1) }));
}
const hmNY = d => d.toLocaleTimeString('en-GB', { timeZone: NYZ, hour: '2-digit', minute: '2-digit' });
const dLocal = d => d.toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
/* price at an instant from hourly bars (first bar at or after it) */
function pxAt(S, at) { if (!S) return null; const t = +at / 1000; const B = +at > Date.now() - 28 * 864e5 ? S.H : S.D; if (!B?.t?.length) return null;
  const i = B.t.findIndex(x => x >= t - 60); if (i >= 0 && B.t[i] - t < 3600) return B.o[i];
  let j = -1; for (let k = B.t.length - 1; k >= 0; k--) if (B.t[k] <= t) { j = k; break } return j >= 0 ? B.c[j] : null }

function QRings({ cyc }) {
  const R0 = 34, step = 19, cx = 150, cy = 150; const arc = (r, a0, a1) => { const p = a => [cx + r * Math.sin(a), cy - r * Math.cos(a)]; const [x0, y0] = p(a0), [x1, y1] = p(a1); return `M${x0.toFixed(2)},${y0.toFixed(2)}A${r},${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1.toFixed(2)},${y1.toFixed(2)}` };
  const ring = (c, i) => { const r = R0 + i * step; const n = c.five ? 5 : 4; const gap = .05; const seg = 2 * Math.PI / n;
    return html`<g key=${c.k}>${[...Array(n)].map((_, j) => html`<path key=${j} d=${arc(r, j * seg + gap / 2, (j + 1) * seg - gap / 2)} class=${'qseg' + (j < c.q ? ' done' : j === c.q ? ' cur' : '')}/>`)}
      <path d=${arc(r, c.q * seg + gap / 2, c.q * seg + gap / 2 + Math.max(.001, (seg - gap) * c.prog))} class="qfill"/></g>` };
  const rev = [...cyc].reverse();
  return html`<svg viewBox="0 0 300 300" class="qrings">${rev.map((c, i) => ring(c, i))}
    <text x="150" y="146" class="qc1">${['Q1', 'Q2', 'Q3', 'Q4'][cyc[cyc.length - 1].q]}</text><text x="150" y="162" class="qc2">micro</text>
    ${rev.map((c, i) => html`<text key=${c.k} x="150" y=${150 - R0 - i * step + 4} class="qrl">${c.n.slice(0, 1)}</text>`)}</svg>`;
}
function Quarters({ C }) {
  const [now, setNow] = useState(() => new Date()); useEffect(() => { const i = setInterval(() => setNow(new Date()), 15000); return () => clearInterval(i) }, []);
  const cyc = useMemo(() => cyclesAt(now), [Math.floor(+now / 15000)]);
  const [M] = useMarket(); const [sym, setSym] = useState(LS.get('compound.qsym', 'NQ')); const S = M?.syms?.[sym]; const last = S?.px ?? (S ? S.H.c[S.H.c.length - 1] : null);
  const order = ['year', 'month', 'week', 'day', 'sess', 'micro'];
  const align = cyc.filter(c => ['day', 'sess', 'micro'].includes(c.k)).map(c => c.q);
  return html`<div class="page">
    <${PageHead} title="Quarterly theory" sub="Every cycle split into four: accumulation, manipulation, distribution, continuation or reversal. New York time, shown in yours."/>
    <div class="qtop">
      <div class="card qhero"><${QRings} cyc=${order.map(k => cyc.find(c => c.k === k))}/>
        <div class="col" style=${{ gap: '6px', minWidth: 0 }}><span class="lbl">Right now</span>
          ${cyc.map(c => html`<div key=${c.k} class="qnow"><span class="mut">${c.n}</span><b>${c.five && c.q === 4 ? 'Fri' : 'Q' + (c.q + 1)}</b><span class="qtag">${c.five && c.q === 4 ? 'Week close' : AMDX[c.q][1]}</span></div>`)}
          <div class="ubias" style=${{ marginTop: '6px' }}>${align.every(q => q === 1) ? 'Daily, session and micro cycles are all in Q2: manipulation stacked on manipulation. Watch for the Judas swing.' : align.every(q => q === 2) ? 'All three short cycles are in distribution. This is where the real move usually runs.' : `Day ${['Q1', 'Q2', 'Q3', 'Q4'][align[0]]} · 90-min ${['Q1', 'Q2', 'Q3', 'Q4'][align[1]]} · micro ${['Q1', 'Q2', 'Q3', 'Q4'][align[2]]}`}</div></div></div>
      <div class="card"><div class="ch"><h3>True opens</h3><span class="sub">The open of each cycle's second quarter</span><span class="sp"></span>
        <select class="sel" style=${{ width: 'auto', height: '30px', padding: '0 8px' }} value=${sym} onChange=${e => { setSym(e.target.value); LS.set('compound.qsym', e.target.value) }}>${Object.keys(M?.syms || { NQ: 1 }).map(k => html`<option value=${k}>${k}</option>`)}</select></div>
        <div class="qto">${cyc.map(c => { const px = +c.to.at <= +now ? pxAt(S, c.to.at) : null; const above = px != null && last != null ? last >= px : null;
          return html`<div key=${c.k} class="qtorow"><span class="col" style=${{ gap: 0 }}><b>${c.to.l}</b><small class="mut">${c.to.note} · ${dLocal(c.to.at)}</small></span>
            <span class="tn" style=${{ textAlign: 'right' }}>${+c.to.at > +now ? html`<span class="mut">in ${durTxt(+c.to.at - +now)}</span>` : px != null ? html`<b>${fmtPx(px, S.d)}</b><small class=${above ? 'pos' : 'neg'} style=${{ display: 'block' }}>${above ? 'Price above · premium' : 'Price below · discount'}</small>` : html`<span class="dim">—</span>`}</span></div>` })}</div>
        ${last != null && html`<div class="dim" style=${{ fontSize: '10.5px', marginTop: '6px' }}>${sym} last ${fmtPx(last, S.d)} · from ${ago(M.at)} ago. Opens older than four weeks use daily bars.</div>`}</div>
    </div>
    <div class="qlist">${cyc.map(c => html`<div key=${c.k} class="card qcard">
      <div class="row" style=${{ justifyContent: 'space-between', alignItems: 'baseline' }}><div><b class="qn">${c.n}</b><span class="mut" style=${{ fontSize: '11.5px', marginLeft: '8px' }}>${c.unit}</span></div><span class="tn mut" style=${{ fontSize: '11.5px' }}>${c.five && c.q === 4 ? 'Friday' : 'Q' + (c.q + 1)} ends in ${durTxt(+c.en - +now)}</span></div>
      <div class=${'qbar' + (c.five ? ' five' : '')}>${c.parts.map((pt, j) => html`<div key=${j} class=${'qb' + (j < c.q ? ' done' : j === c.q ? ' cur' : '')}>
        ${j === c.q && html`<i style=${{ width: c.prog * 100 + '%' }}></i>`}<span class="qbq">${c.five && j === 4 ? 'Fri' : 'Q' + (j + 1)} · ${c.five && j === 4 ? 'close' : AMDX[j][2]}</span><span class="qbl">${pt.l}</span></div>`)}</div>
      <div class="row" style=${{ justifyContent: 'space-between', fontSize: '11px' }}><span class="mut">${dLocal(c.st)} → ${dLocal(c.en)}</span><span class="mut">Cycle ${Math.round(c.cprog * 100)}% done</span></div></div>`)}</div>
    <div class="card"><div class="ch"><h3>How to read it</h3></div><div class="qhow">${AMDX.map(([q, n, l]) => html`<div key=${q}><b>${q} · ${l}</b><span>${n}</span><small class="mut">${{ Q1: 'Range builds. Liquidity forms on both sides; usually best to wait.', Q2: 'The false move. Price runs one side of Q1\'s range to grab stops; the true open is set here.', Q3: 'The real expansion away from the true open, usually opposite the Q2 fake-out.', Q4: 'Either continues Q3\'s move or reverses into the next cycle.' }[q]}</small></div>`)}</div></div>
  </div>`;
}

/* compact list for the Today panel */
function QuartersMini({ go }) {
  const [now, setNow] = useState(() => new Date()); useEffect(() => { const i = setInterval(() => setNow(new Date()), 15000); return () => clearInterval(i) }, []);
  const cyc = useMemo(() => cyclesAt(now), [Math.floor(+now / 15000)]);
  const sh = cyc.filter(c => ['day', 'sess', 'micro'].includes(c.k)).map(c => c.q);
  return html`<div class="qmini" onClick=${go} title="Open Quarterly theory">${cyc.map(c => { const fri = c.five && c.q === 4;
    return html`<div key=${c.k} class="qmrow"><span class="mut">${c.n}</span><b class=${'qmq q' + c.q}>${fri ? 'Fri' : 'Q' + (c.q + 1)}</b><span class="qmp">${fri ? 'Week close' : AMDX[c.q][1].replace(' / reversal', '')}</span><span class="qmbar"><i style=${{ width: c.prog * 100 + '%' }}></i></span><span class="tn dim">${(ms => ms > 48 * 3600e3 ? Math.round(ms / 864e5) + 'd' : durTxt(ms))(+c.en - +now)}</span></div>` })}
    ${sh.every(q => q === sh[0]) && html`<div class="qmnote">Day, 90-min and micro all in ${['Q1', 'Q2', 'Q3', 'Q4'][sh[0]]} · ${AMDX[sh[0]][1]}</div>`}</div>`;
}
