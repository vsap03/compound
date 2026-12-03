/* ================= Trade cards: every trade as a shareable image, each on a different 918 shot ================= */
/* Built-in "shots" are different crops of the 918 photo with different colour grades; photos you add join the rotation. */
const SHOTS = [
  { n: 'Hero', x: .5, y: .52, z: 1.0, grade: 'none' },
  { n: 'Front three-quarter', x: .3, y: .55, z: 1.7, grade: 'steel' },
  { n: 'Rear wheel', x: .78, y: .6, z: 3.0, grade: 'gold' },
  { n: 'Front wheel', x: .46, y: .62, z: 2.8, grade: 'none' },
  { n: 'Cockpit', x: .62, y: .47, z: 2.6, grade: 'night' },
  { n: 'Headlight', x: .2, y: .53, z: 3.2, grade: 'steel' },
  { n: 'Side profile', x: .58, y: .55, z: 1.45, grade: 'mono' },
  { n: 'Rear wing', x: .82, y: .46, z: 2.4, grade: 'gold' },
  { n: 'Nose', x: .14, y: .58, z: 2.2, grade: 'night' },
  { n: 'Door line', x: .66, y: .58, z: 2.1, grade: 'mono' },
];
const hashStr = s => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h) };
function shotPool(S) { const mine = Object.values(S.media || {}).filter(m => m.kind === '918' && m.url).sort((a, b) => (a.created || 0) - (b.created || 0)).map(m => ({ n: 'Your photo', src: m.url, x: .5, y: .5, z: 1, grade: 'none', mine: true, id: m.id })); return [...mine, ...LOOKS] }

async function drawShot(g, shot, W, H) {
  const im = shot.src ? await loadImg(shot.src) : await certBg();
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H); if (!im) return;
  const base = Math.max(W / im.width, H / im.height) * (shot.z || 1);
  const dw = im.width * base, dh = im.height * base;
  let x = W / 2 - shot.x * dw, y = H / 2 - shot.y * dh; x = Math.min(0, Math.max(W - dw, x)); y = Math.min(0, Math.max(H - dh, y));
  g.drawImage(im, x, y, dw, dh);
  const tint = (op, col, a) => { g.save(); g.globalCompositeOperation = op; g.globalAlpha = a; g.fillStyle = col; g.fillRect(0, 0, W, H); g.restore() };
  tint('saturation', '#808080', 1); /* everything in black and white, your photos included */
  if (shot.grade === 'steel') tint('soft-light', '#FFFFFF', .28);            /* bright, silvery */
  if (shot.grade === 'gold') { tint('overlay', '#000000', .25); tint('soft-light', '#FFFFFF', .2) } /* deep contrast */
  if (shot.grade === 'night') tint('multiply', '#555555', .55);              /* low key */
  if (shot.grade === 'mono') tint('screen', '#1A1A1A', .6);                 /* soft matte */
}

async function drawTradeCard(cv, t, S, fmt, shot, bars) {
  const ent = num(t.entry), ex = num(t.exit); const t0 = tTime(t) / 1000, t1 = Math.max(t0 + 60, (tExit(t) || tTime(t)) / 1000);
  let ser = null, smooth = false;
  if (bars && bars.length && ent != null && ex != null) { const dur = t1 - t0, padL = Math.max(dur * .8, 20 * 60), padR = Math.max(dur * .5, 10 * 60); const w = bars.filter(b => b.time >= t0 - padL && b.time <= t1 + padR); if (w.length >= 3) ser = w.map(b => ({ x: b.time, y: b.close })) }
  if (!ser && ent != null && ex != null) { const d = t1 - t0; ser = [{ x: t0 - d * .45, y: ent }, { x: t0, y: ent }, { x: t1, y: ex }, { x: t1 + d * .3, y: ex }]; smooth = true }
  const ins = instr(t.symbol); const dec = Math.abs(ent || 0) >= 10 ? 2 : 4;
  const nf = v => v == null ? null : v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  const r = tR(t); const q = +t.qty || 0;
  const size = t.unit === 'lot' ? (Math.round(q * 100) / 100) + ' lot' + (q === 1 ? '' : 's') : q + ' contract' + (q === 1 ? '' : 's');
  const look = shot && !shot.mine ? shot : LOOKS[hashStr(t.id) % LOOKS.length];
  const big = (t.pnl > 0 ? '+' : t.pnl < 0 ? '−' : '') + money(Math.abs(t.pnl), { dec: 2, show: true });
  const sub = ((t.side === 'short' ? 'SHORT' : 'LONG') + ' · ' + new Date(t.t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })).toUpperCase();
  await drawLiquidCard(cv, { fmt: fmt === 'story' ? 'story' : 'square', look, photo: shot?.mine ? shot.src : null,
    icon: { round: true, glyph: 'chart', c: [INSTR_C[ins.fam] || '#3B6EF6'] }, title: t.symbol, sub,
    chart: ser && ent != null && ex != null ? { ser, smooth, ent, ex, t0, t1 } : null, kicker: 'TRADE RECAP',
    big, rows: [['Entry', nf(ent)], ['Exit', nf(ex)], ['Size', q ? size : null], ['Return', r != null ? (r >= 0 ? '+' : '−') + Math.abs(r).toFixed(2) + 'R' : t.pts != null ? (t.pts > 0 ? '+' : '') + t.pts.toFixed(2) + ' pts' : null]],
    name: (S.settings.name || 'Trader').split(' ')[0] });
}

function TradeCardModal({ id, onClose }) {
  const S = useStore(); const raw = S.trades[id]; const cv = useRef();
  const [fmt, setFmt] = useState(() => (v => v === 'landscape' ? 'square' : v)(LS.get('compound.tcfmt', innerWidth < 760 ? 'story' : 'square')));
  const [off, setOff] = useState(0); const [busy, setBusy] = useState(false); const fileRef = useRef();
  const pool = shotPool(S); const t = raw ? { ...raw, ...tradeCalc(raw, S.settings) } : null; const bb = useChartFor(raw, S);
  const shot = t ? pool[(hashStr(t.id) + off) % pool.length] : null;
  useEffect(() => { if (!t) return; let live = true; const go = () => live && cv.current && drawTradeCard(cv.current, t, S, fmt, shot, bb?.bars); Promise.all([document.fonts?.load?.('900 100px Satoshi'), document.fonts?.load?.('500 20px "Geist Mono"')].filter(Boolean)).then(go, go); go(); return () => { live = false } }, [id, fmt, off, pool.length, store.v, bb]);
  if (!t) return html`<${Modal} title="Trade card" onClose=${onClose}><${Empty} title="Trade deleted"/><//>`;
  const blob = () => new Promise(r => cv.current.toBlob(r, 'image/png'));
  const fname = () => `compound-${t.symbol.toLowerCase()}-${dayKey(t.t)}-${t.pnl >= 0 ? 'win' : 'loss'}.png`;
  const download = async b => { b = b || await blob(); const dl = store.caps.downloads || fileDownloads; try { await dl.save({ filename: fname(), data: b }); toast('Trade card saved') } catch (e) { toast('Could not save the image here') } };
  const share = async () => { setBusy(true); try { const b = await blob(); const file = new File([b], fname(), { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: t.symbol + ' trade' }); else await download(b) } catch (e) { if (e?.name !== 'AbortError') toast('Sharing was not available. Try Save.') } setBusy(false) };
  const copy = async () => { try { const b = await blob(); await navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]); toast('Trade card copied') } catch (e) { toast('Copy is not supported here. Use Save.') } };
  const addPhotos = async files => { let n = 0; for (const f of [...files].slice(0, 12)) { try { const r = await saveImage(f); store.put('media', { id: r.id || uid(), kind: '918', url: r.url, created: Date.now() }); n++ } catch (e) { } } if (n) toast(`${n} photo${n > 1 ? 's' : ''} added to your 918 rotation`) };
  const mine = pool.filter(p => p.mine).length;
  return html`<${Modal} title=${t.symbol + ' trade card'} size="wide" icon=${html`<${I} n="send"/>`} onClose=${onClose} foot=${html`<${Seg} sm v=${fmt} set=${v => { setFmt(v); LS.set('compound.tcfmt', v) }} opts=${[['square', 'Card'], ['story', 'Story']]}/><span class="sp"></span><button class="btn btn-g sm" onClick=${copy}><${I} n="copy"/>Copy</button><button class="btn btn-g sm" onClick=${() => download()}><${I} n="download"/>Save</button><button class="btn btn-w" disabled=${busy} onClick=${share}><${I} n="send"/>Share</button>`}>
    <div class=${'certwrap ' + fmt}><canvas ref=${cv} class="certcv" aria-label="Trade card image"></canvas></div>
    <div class="row" style=${{ gap: '8px', marginTop: '12px' }}>
      <button class="btn btn-g sm" onClick=${() => setOff(o => o + 1)}><${I} n="refresh" s=${14}/>Another look</button>
      <span class="dim" style=${{ fontSize: '11px' }}>${shot.n}${shot.mine ? '' : ' · ' + LOOKS.length + ' looks'}${mine ? ' · ' + mine + ' of your photos' : ''}</span>
      <span class="sp"></span>
      <input type="file" accept="image/*" multiple hidden ref=${fileRef} onChange=${e => { addPhotos(e.target.files); e.target.value = '' }}/>
      <button class="btn btn-t sm" onClick=${() => fileRef.current.click()}><${I} n="plus" s=${14}/>Add 918 photos</button>
      ${shot.mine && html`<button class="btn btn-t sm" onClick=${() => UI.confirm({ title: 'Remove this photo from the rotation?', onYes: () => store.del('media', shot.id) })}><${I} n="trash" s=${14}/></button>`}
    </div>
  <//>`;
}
