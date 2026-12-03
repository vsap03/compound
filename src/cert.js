/* ================= Certificates: rendered to an image (Porsche backdrop) so they can be saved and shared ================= */
let _certBg = null;
const certBg = () => _certBg || (_certBg = new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = 'bg-bw.jpg' }));
const loadImg = src => new Promise(res => { if (!src) return res(null); const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src });

function certList(S) {
  const accs = Object.values(S.accounts);
  const pays = Object.values(S.payouts).filter(p => p.status === 'paid');
  return [...accs.filter(a => a.status === 'passed' || a.type === 'funded').map(a => ({ id: 'a-' + a.id, k: 'pass', amount: +a.size || 0, firm: a.firm, label: a.label || '', plan: a.plan || '', d: String(a.passedAt || a.start || todayKey()).slice(0, 10) })),
    ...pays.map(p => { const a = S.accounts[p.account]; return { id: 'p-' + p.id, k: 'pay', amount: +p.amount || 0, firm: payoutFirm(S, p), label: a?.label || p.acctLabel || '', plan: a?.plan || '', d: String(p.d).slice(0, 10) } })]
    .sort((x, y) => x.d < y.d ? 1 : -1);
}

async function drawCert(cv, c, fmt, name) {
  const f = firmById(c.firm); const logo = await loadImg(store.s.settings.firmLogos?.[c.firm]); const dt = parseDay(c.d); const pay = c.k === 'pay';
  const look = LOOKS[([...c.id].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7) >>> 0) % LOOKS.length];
  await drawLiquidCard(cv, { fmt: fmt === 'story' ? 'story' : 'square', look,
    icon: logo ? { img: logo } : { text: f.mono, c: f.c }, title: f.name.length > 20 ? f.mono : f.name,
    sub: ((pay ? 'PAYOUT · ' : 'PASSED · ') + dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })).toUpperCase(),
    kicker: pay ? 'CERTIFICATE OF PAYOUT' : 'CERTIFICATE OF ACHIEVEMENT',
    big: (pay ? '+' : '') + money(c.amount, { dec: 2, show: true }),
    rows: [['Account', c.label || null], ['Plan', c.plan || null], [pay ? 'Paid on' : 'Passed on', dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })], ['Awarded to', name]],
    name: (name || 'Trader').split(' ')[0] });
}

function CertModal({ c, onClose }) {
  const S = useStore(); const cv = useRef(); const [fmt, setFmt] = useState(() => (v => v === 'landscape' ? 'square' : v)(LS.get('compound.certfmt', innerWidth < 760 ? 'story' : 'square'))); const [busy, setBusy] = useState(false);
  const name = S.settings.name || 'Trader';
  useEffect(() => { let live = true; const go = () => live && cv.current && drawCert(cv.current, c, fmt, name); Promise.all([document.fonts?.load?.('900 100px Satoshi'), document.fonts?.load?.('500 20px "Geist Mono"')].filter(Boolean)).then(go, go); go(); return () => { live = false } }, [c.id, fmt, name]);
  const blob = () => new Promise(r => cv.current.toBlob(r, 'image/png'));
  const fname = () => `compound-${c.k === 'pay' ? 'payout' : 'passed'}-${(firmById(c.firm).name || 'firm').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${c.d}.png`;
  const download = async b => { b = b || await blob(); const dl = store.caps.downloads || fileDownloads; try { await dl.save({ filename: fname(), data: b }); toast('Certificate saved') } catch (e) { toast('Could not save the image here') } };
  const share = async () => { setBusy(true); try { const b = await blob(); const file = new File([b], fname(), { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: c.k === 'pay' ? 'Payout certificate' : 'Evaluation passed' }); else await download(b) } catch (e) { if (e?.name !== 'AbortError') toast('Sharing was not available. Try Save.') } setBusy(false) };
  const copy = async () => { try { const b = await blob(); await navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]); toast('Certificate copied. Paste it anywhere.') } catch (e) { toast('Copy is not supported here. Use Save.') } };
  return html`<${Modal} title=${c.k === 'pay' ? 'Payout certificate' : 'Evaluation certificate'} size="wide" icon=${html`<${I} n="cert"/>`} onClose=${onClose} foot=${html`<${Seg} sm v=${fmt} set=${v => { setFmt(v); LS.set('compound.certfmt', v) }} opts=${[['square', 'Card'], ['story', 'Story']]}/><span class="sp"></span><button class="btn btn-g sm" onClick=${copy}><${I} n="copy"/>Copy</button><button class="btn btn-g sm" onClick=${() => download()}><${I} n="download"/>Save</button><button class="btn btn-w" disabled=${busy} onClick=${share}><${I} n="send"/>Share</button>`}>
    <div class=${'certwrap ' + fmt}><canvas ref=${cv} class="certcv" aria-label="Certificate image"></canvas></div>
  <//>`;
}

/* ================= Dream meter: payouts minus everything spent, measured in Porsche 918 Spyders ================= */
function DreamMeter({ S, paid, spent }) {
  const price = +S.settings.dreamPrice || 1800000;
  const net = paid - spent; const prog = clamp(net / price * 100, 0, 100); const toGo = Math.max(0, price - net);
  const units = net / price;
  const [anim, setAnim] = useState(0); const [edit, setEdit] = useState(false); const [pv, setPv] = useState(String(price));
  useEffect(() => { let raf, t0; const step = t => { t0 ??= t; const k = Math.min(1, (t - t0) / 1600); setAnim(prog * (1 - Math.pow(1 - k, 4))); if (k < 1) raf = requestAnimationFrame(step) }; raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf) }, [prog]);
  // 180° glass gauge; square-root scale so the first few percent are visible
  const vis = p => Math.sqrt(clamp(p, 0, 100) / 100);
  const R = 120, cx = 160, cy = 150; const pt = (f, r) => { const a = Math.PI * (1 - f); return [cx + r * Math.cos(a), cy - r * Math.sin(a)] };
  const arc = (f0, f1, r) => { const [x1, y1] = pt(f0, r), [x2, y2] = pt(f1, r); return `M${x1} ${y1} A${r} ${r} 0 0 1 ${x2} ${y2}` };
  const fv = vis(anim); const [nx, ny] = pt(fv, R - 30); const [kx, ky] = pt(fv, R);
  const fmtU = u => Math.abs(u) >= 1 ? u.toFixed(2) : Math.abs(u) >= .01 ? u.toFixed(3) : u.toFixed(4);
  const parts = [[1, 'the whole car'], [.25, 'the hybrid battery pack'], [.06, 'a set of magnesium wheels'], [.02, 'the carbon-ceramic brakes'], [.004, 'a year of fuel'], [0, 'the first tank of fuel']];
  const part = net <= 0 ? null : parts.find(([f]) => units >= f) || parts[parts.length - 1];
  const savePrice = () => { const v = Math.round(+String(pv).replace(/[^0-9.]/g, '')); if (v > 1000) store.setSettings({ dreamPrice: v }); setEdit(false) };
  const marks = [0, 1, 5, 10, 25, 50, 100];
  return html`<div class="card dream">
    <div class="dreamhead">
      <div class="col" style=${{ gap: '4px', minWidth: 0 }}><span class="lbl">The 918 meter</span><h3 class="dreamh">Porsche 918 Spyder</h3></div>
      <span class="sp"></span>
      ${edit ? html`<div class="inwrap" style=${{ width: '170px' }}><span class="pre">$</span><input class="in tn sm" autofocus inputmode="numeric" value=${pv} onInput=${e => setPv(e.target.value)} onKeyDown=${e => e.key === 'Enter' && savePrice()} onBlur=${savePrice}/></div>`
        : html`<button class="dreamtarget tn" onClick=${() => { setPv(String(price)); setEdit(true) }} title="Change the price">${money(price, { dec: 0, show: true })}<${I} n="edit" s=${11}/></button>`}
    </div>
    <div class="dreambody">
      <div class="dreamdial">
        <svg viewBox="0 0 320 190" role="img" aria-label=${pct(prog / 100, 2) + ' of the way to a Porsche 918 Spyder'}>
          <defs>
            <linearGradient id="dmg" x1="0" x2="1"><stop offset="0" stop-color="rgba(255,255,255,.35)"/><stop offset=".7" stop-color="rgba(255,255,255,.85)"/><stop offset="1" stop-color="#fff"/></linearGradient>
            <filter id="dmglow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
            <radialGradient id="dmknob" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="rgba(255,255,255,.55)"/><stop offset="1" stop-color="rgba(255,255,255,.15)"/></radialGradient>
          </defs>
          ${Array.from({ length: 61 }, (_, i) => { const f = i / 60; const big = i % 10 === 0; const [x1, y1] = pt(f, R + 14), [x2, y2] = pt(f, R + (big ? 24 : 19)); return html`<line key=${i} x1=${x1} y1=${y1} x2=${x2} y2=${y2} stroke=${f <= fv ? 'rgba(255,255,255,.7)' : 'rgba(255,255,255,.18)'} stroke-width=${big ? 1.6 : 1} stroke-linecap="round"/>` })}
          <path d=${arc(0, 1, R)} class="dmtrack" stroke-width="16" fill="none" stroke-linecap="round"/>
          <path d=${arc(0, 1, R)} stroke="rgba(255,255,255,.06)" stroke-width="1" fill="none" transform="translate(0,-7)"/>
          ${anim > 0 && html`<path d=${arc(0, Math.max(.004, fv), R)} stroke="#fff" stroke-width="16" fill="none" stroke-linecap="round" filter="url(#dmglow)" opacity=".35"/><path d=${arc(0, Math.max(.004, fv), R)} stroke="url(#dmg)" stroke-width="16" fill="none" stroke-linecap="round"/>`}
          ${marks.map(mk => { const [tx, ty] = pt(vis(mk), R - 30); return html`<text key=${mk} x=${tx} y=${ty + 3} text-anchor="middle" font-size="9" fill="rgba(255,255,255,.75)" font-family="Geist Mono, monospace">${mk}</text>` })}
          <circle cx=${kx} cy=${ky} r="13" fill="url(#dmknob)" stroke="rgba(255,255,255,.7)" stroke-width="1"/>
          <circle cx=${kx} cy=${ky} r="13" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="1" transform="translate(0,1)"/>
          <text x=${cx} y=${cy - 22} text-anchor="middle" class="dmpct">${pct(prog / 100, prog < 10 ? 2 : 1)}</text>
          <text x=${cx} y=${cy + 2} text-anchor="middle" font-size="9" letter-spacing="2.5" fill="rgba(255,255,255,.8)" font-family="Geist Mono, monospace">OF THE WAY THERE</text>
        </svg>
      </div>
      <div class="dreamside">
        <div class="dreamglass"><span class="lbl">Still to make</span><div class="tn dreambig">${money(toGo, { dec: 0 })}</div></div>
        <div class="dreamglass"><span class="lbl">You've earned</span><div class="dreamunits"><b class="tn">${fmtU(units)}</b><span>Porsche 918 Spyders</span></div>
          <div class="dim" style=${{ fontSize: '10.5px', marginTop: '4px' }}>${net <= 0 ? 'Payouts have not covered your fees yet. The next one moves the needle.' : `That's ${part[1]}${toGo > 0 ? ' so far.' : '. Go get it.'}`}</div></div>
      </div>
    </div>
    <div class="dreamstats">
      <div><span>Payouts</span><b class="tn pos">${money(paid, { dec: 0 })}</b></div>
      <div><span>Spent on firms</span><b class="tn neg">${money(-spent, { dec: 0 })}</b></div>
      <div><span>Net so far</span><b class=${'tn ' + cls(net)}>${money(net, { sign: true, dec: 0 })}</b></div>
    </div>
  </div>`;
}
