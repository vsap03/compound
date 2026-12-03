/* ================= Liquid card: the shared look for trade cards and certificates =================
   Soft grey (or graphite) card, a cut-out Porsche 918 as the centre object, a thin white price line with
   Entry / Exit pills, a huge white headline number, a centred key/value list and a "Compound × you" footer. */
let _carCut = null;
const carCut = () => _carCut || (_carCut = loadImg('car-cut.webp'));
const LOOKS = [
  { n: 'Silver', bg: ['#C6C6C8', '#AFAFB2'], flip: false, z: 1 },
  { n: 'Graphite', bg: ['#2C2C30', '#141416'], flip: true, z: 1.05, dark: true },
  { n: 'Stone', bg: ['#C3BEB6', '#A9A39A'], flip: true, z: .96 },
  { n: 'Steel', bg: ['#B9C0C8', '#9EA7B2'], flip: false, z: 1.08 },
  { n: 'Onyx', bg: ['#151517', '#060607'], flip: false, z: 1, dark: true },
  { n: 'Ash', bg: ['#B5B5B7', '#98989B'], flip: true, z: 1.02 },
];
const INSTR_C = { NQ: '#1C9BE0', ES: '#E5484D', YM: '#7C5CFF', RTY: '#F2994A', GC: '#D4A017', CL: '#2E2E2E', DAX: '#111', SI: '#9CA3AF' };

async function drawLiquidCard(cv, o) {
  try { await Promise.all([document.fonts?.load?.('900 100px Satoshi'), document.fonts?.load?.('500 20px "Geist Mono"')].filter(Boolean)) } catch (e) { }
  const carImg = o.photo ? await loadImg(o.photo) : await carCut();
  /* everything below is synchronous, so overlapping redraws can't interleave */
  const story = o.fmt === 'story'; const W = 1080, H = story ? 1920 : 1080; cv.width = W; cv.height = H;
  const g = cv.getContext('2d'); const look = o.look || LOOKS[0]; const cx = W / 2;
  const SANS = 'Satoshi, -apple-system, Segoe UI, sans-serif', MONO = '"Geist Mono", ui-monospace, Menlo, monospace';
  const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath() };
  g.clearRect(0, 0, W, H); g.save(); rr(0, 0, W, H, story ? 72 : 64); g.clip();
  // backdrop
  let gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, look.bg[0]); gr.addColorStop(1, look.bg[1]); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  gr = g.createRadialGradient(cx, H * .28, 0, cx, H * .28, W * .8); gr.addColorStop(0, look.dark ? 'rgba(255,255,255,.09)' : 'rgba(255,255,255,.28)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  gr = g.createRadialGradient(cx, H * .5, W * .45, cx, H * .5, W * .95); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, look.dark ? 'rgba(0,0,0,.45)' : 'rgba(0,0,0,.12)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const white = '#FFFFFF', mut = look.dark ? 'rgba(255,255,255,.5)' : 'rgba(255,255,255,.72)';
  const soft = (blur = 18, a = .16) => { g.shadowColor = `rgba(0,0,0,${look.dark ? a * 2 : a})`; g.shadowBlur = blur; g.shadowOffsetY = 2 };
  const noShadow = () => { g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0 };
  g.textBaseline = 'alphabetic';
  // layout
  const Lh = story ? { head: 340, cTop: 500, cBot: 900, carW: 1000, carB: 1250, big: 1290, rows: 1420, step: 70, foot: 1775 } : { head: 128, cTop: 220, cBot: 450, carW: 720, carB: 650, big: 660, rows: 742, step: 50, foot: 985 };
  if (!o.chart) { Lh.carB -= story ? 90 : 60; Lh.carW *= 1.1 }
  // header: icon + title + sub, centred as a group
  {
    const is = story ? 72 : 60; g.font = `800 ${story ? 54 : 46}px ${SANS}`; const tw = g.measureText(o.title).width;
    const sub = o.sub || ''; g.font = `600 ${story ? 25 : 21}px ${SANS}`; try { g.letterSpacing = '2px' } catch (e) { } const sw = o.sub ? g.measureText(sub).width + 22 : 0; try { g.letterSpacing = '0px' } catch (e) { }
    const total = is + 22 + tw + sw; let x = cx - total / 2; const y = Lh.head;
    g.save(); soft(14, .12);
    if (o.icon?.img) { rr(x, y - is / 2 - 14, is, is, o.icon.round ? is / 2 : is * .28); g.save(); g.clip(); g.drawImage(o.icon.img, x, y - is / 2 - 14, is, is); g.restore() }
    else { const ic = o.icon || {}; if (ic.round) { g.beginPath(); g.arc(x + is / 2, y - 14, is / 2, 0, Math.PI * 2) } else rr(x, y - is / 2 - 14, is, is, is * .28); const lg = g.createLinearGradient(x, y - is, x + is, y); lg.addColorStop(0, ic.c?.[0] || '#1C9BE0'); lg.addColorStop(1, ic.c?.[1] || ic.c?.[0] || '#1C9BE0'); g.fillStyle = lg; g.fill(); noShadow();
      if (ic.glyph === 'chart') { const a = x + is * .27, b = x + is * .73, yy = y - 14; g.strokeStyle = '#fff'; g.lineWidth = is * .09; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(a, yy + is * .16); g.lineTo(a + is * .14, yy - is * .14); g.lineTo(a + is * .26, yy + is * .1); g.lineTo(b, yy - is * .18); g.stroke() }
      else { g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `800 ${is * (String(ic.text || '').length > 1 ? .36 : .5)}px ${SANS}`; g.fillText(ic.text || '', x + is / 2, y - 14 + is * .17); g.textAlign = 'left' } }
    g.restore(); x += is + 22;
    g.save(); soft(16, .14); g.fillStyle = white; g.font = `800 ${story ? 54 : 46}px ${SANS}`; g.fillText(o.title, x, y); x += tw + 22;
    if (o.sub) { g.font = `600 ${story ? 25 : 21}px ${SANS}`; try { g.letterSpacing = '2px' } catch (e) { } g.fillStyle = mut; g.fillText(sub, x, y - (story ? 7 : 6)); try { g.letterSpacing = '0px' } catch (e) { } } g.restore();
  }
  // centre object: the cut-out car (or the trader's own photo, faded in)
  {
    const car = carImg;
    if (car) {
      const w = Lh.carW * (look.z || 1); const h = car.height * (w / car.width); const x = cx - w / 2, y = Lh.carB - h;
      // contact shadow
      const sg = g.createRadialGradient(cx, Lh.carB - h * .04, 0, cx, Lh.carB - h * .04, w * .55); sg.addColorStop(0, look.dark ? 'rgba(0,0,0,.6)' : 'rgba(0,0,0,.32)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
      g.save(); g.translate(0, Lh.carB - h * .04); g.scale(1, .12); g.translate(0, -(Lh.carB - h * .04)); g.fillStyle = sg; g.fillRect(0, Lh.carB - h * .04 - w * .55, W, w * 1.1); g.restore();
      g.save();
      if (o.photo) { const off = document.createElement('canvas'); const s = Math.max(w / car.width, (w * .75) / car.height); off.width = w; off.height = w * .75; const og = off.getContext('2d'); og.drawImage(car, (w - car.width * s) / 2, (w * .75 - car.height * s) / 2, car.width * s, car.height * s); og.globalCompositeOperation = 'saturation'; og.fillStyle = '#808080'; og.fillRect(0, 0, off.width, off.height); og.globalCompositeOperation = 'destination-in'; const m = og.createRadialGradient(w / 2, w * .375, w * .15, w / 2, w * .375, w * .5); m.addColorStop(0, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)'); og.fillStyle = m; og.fillRect(0, 0, off.width, off.height); g.drawImage(off, x, Lh.carB - w * .75) }
      else { if (look.flip) { g.translate(cx * 2, 0); g.scale(-1, 1) } g.drawImage(car, x, y, w, h) }
      g.restore();
    }
  }
  // price line with Entry / Exit pills
  if (o.chart) {
    const c = o.chart; const x0 = story ? 130 : 200, x1 = W - x0, y0 = Lh.cTop, y1 = Lh.cBot;
    const pts = c.ser; const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
    const lo = Math.min(...ys, c.ent ?? Infinity, c.ex ?? Infinity), hi = Math.max(...ys, c.ent ?? -Infinity, c.ex ?? -Infinity); const pad = (hi - lo || 1) * .1;
    const X = x => x0 + (x - xs[0]) / ((xs[xs.length - 1] - xs[0]) || 1) * (x1 - x0), Y = v => y1 - (v - lo + pad) / ((hi - lo) + 2 * pad) * (y1 - y0);
    g.save(); soft(12, .14); g.strokeStyle = white; g.lineWidth = story ? 5 : 4; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath();
    if (c.smooth) { g.moveTo(X(pts[0].x), Y(pts[0].y)); for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i]; const mx = (X(p.x) + X(q.x)) / 2; g.bezierCurveTo(mx, Y(p.y), mx, Y(q.y), X(q.x), Y(q.y)) } }
    else pts.forEach((p, i) => i ? g.lineTo(X(p.x), Y(p.y)) : g.moveTo(X(p.x), Y(p.y)));
    g.stroke(); g.restore();
    const pill = (px, py, txt, up) => { g.font = `700 ${story ? 30 : 25}px ${SANS}`; const tw = g.measureText(txt).width + (story ? 40 : 34), th = story ? 54 : 46; let bx = Math.min(Math.max(px - tw / 2, 24), W - 24 - tw); const by = up ? py - th - 22 : py + 22;
      g.save(); soft(16, .18); rr(bx, by, tw, th, 14); g.fillStyle = '#fff'; g.fill(); noShadow(); g.beginPath(); const tx = Math.min(Math.max(px, bx + 18), bx + tw - 18); if (up) { g.moveTo(tx - 10, by + th - 1); g.lineTo(tx, by + th + 11); g.lineTo(tx + 10, by + th - 1) } else { g.moveTo(tx - 10, by + 1); g.lineTo(tx, by - 11); g.lineTo(tx + 10, by + 1) } g.fill();
      g.fillStyle = '#111'; g.textAlign = 'center'; g.fillText(txt, bx + tw / 2, by + th * .68); g.textAlign = 'left'; g.restore() };
    if (c.ent != null && c.ex != null) { const ey = Y(c.ent), xy = Y(c.ex); const exUp = xy <= ey; pill(X(c.t0), ey, 'Entry', !exUp); pill(X(c.t1), xy, 'Exit', exUp) }
  } else if (o.kicker) {
    g.save(); soft(10, .1); g.font = `600 ${story ? 25 : 21}px ${SANS}`; try { g.letterSpacing = '5px' } catch (e) { } g.fillStyle = mut; g.textAlign = 'center'; g.fillText(o.kicker, cx, Lh.cTop + (story ? 40 : 10)); try { g.letterSpacing = '0px' } catch (e) { } g.restore();
  }
  // headline number
  {
    let fs = story ? 196 : 172; g.font = `900 ${fs}px ${SANS}`; while (g.measureText(o.big).width > W - 120 && fs > 80) { fs -= 6; g.font = `900 ${fs}px ${SANS}` }
    g.save(); g.textAlign = 'center'; soft(40, .22); g.fillStyle = 'rgba(255,255,255,.94)'; g.fillText(o.big, cx, Lh.big); g.restore();
    g.textAlign = 'left';
  }
  // key / value list
  {
    const rows = o.rows.filter(r => r[1] != null && r[1] !== ''); const lf = `500 ${story ? 34 : 28}px ${SANS}`, vf = `700 ${story ? 36 : 30}px ${SANS}`;
    g.font = lf; const lw = Math.max(...rows.map(r => g.measureText(r[0]).width)); g.font = vf; const vw = Math.max(...rows.map(r => g.measureText(String(r[1])).width));
    const gap = story ? 70 : 60; const x = cx - (lw + gap + vw) / 2;
    rows.forEach(([k, v], i) => { const y = Lh.rows + i * Lh.step; g.save(); soft(10, .1); g.font = lf; g.fillStyle = mut; g.fillText(k, x, y); g.font = vf; g.fillStyle = white; g.fillText(String(v), x + lw + gap, y); g.restore() });
  }
  // footer: Compound × you
  {
    const y = Lh.foot; const name = o.name || 'Trader'; const fs = story ? 34 : 29;
    g.font = `800 ${fs}px ${SANS}`; const bw = g.measureText('Compound').width, nw = g.measureText(name).width; const lg = fs * 1.05, av = fs * 1.25, xw = fs * .9;
    const total = lg + 12 + bw + xw + av + 12 + nw + 10 + fs * .8; let x = cx - total / 2;
    g.save(); soft(12, .12);
    // mark: three nested arcs
    g.strokeStyle = white; g.lineCap = 'round'; const mx = x + lg / 2, my = y - fs * .34;
    [[.5, 3.2], [.33, 3], [.16, 2.8]].forEach(([r, lw], i) => { g.lineWidth = lw * (story ? 1.2 : 1); g.beginPath(); g.arc(mx, my, lg * r, Math.PI * (.75 + i * .1), Math.PI * (2.35 + i * .1)); g.stroke() });
    x += lg + 12; g.fillStyle = white; g.fillText('Compound', x, y); x += bw;
    g.font = `500 ${fs * .7}px ${SANS}`; g.fillStyle = mut; g.textAlign = 'center'; g.fillText('×', x + xw / 2, y - 2); g.textAlign = 'left'; x += xw;
    noShadow(); g.beginPath(); g.arc(x + av / 2, y - fs * .34, av / 2, 0, Math.PI * 2); const ag = g.createLinearGradient(x, y - av, x + av, y); ag.addColorStop(0, '#3B6EF6'); ag.addColorStop(1, '#8FB0FF'); g.fillStyle = ag; g.fill();
    g.fillStyle = '#fff'; g.font = `800 ${av * .5}px ${SANS}`; g.textAlign = 'center'; g.fillText(name[0].toUpperCase(), x + av / 2, y - fs * .34 + av * .18); g.textAlign = 'left'; x += av + 12;
    soft(12, .12); g.font = `800 ${fs}px ${SANS}`; g.fillStyle = white; g.fillText(name, x, y); x += nw + 10;
    noShadow(); const br = fs * .4; g.beginPath(); g.arc(x + br, y - fs * .34, br, 0, Math.PI * 2); g.fillStyle = '#22C55E'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = story ? 3.4 : 3; g.beginPath(); g.moveTo(x + br * .55, y - fs * .34); g.lineTo(x + br * .9, y - fs * .34 + br * .35); g.lineTo(x + br * 1.5, y - fs * .34 - br * .35); g.stroke();
    g.restore();
    g.font = `500 ${story ? 24 : 20}px ${SANS}`; g.fillStyle = mut; g.textAlign = 'center'; g.fillText(o.foot || 'vsap03.github.io/compound', cx, y + (story ? 56 : 46)); g.textAlign = 'left';
  }
  g.restore();
}
