/* ================= Orbita look: 12 themes × accents, soft cards, dock nav ================= */
const OTHEMES = {
  pitch: { n: 'Pitch', d: 'Pure black, accent only', flat: true, bg: '#000000', bg2: '#0B0B0D', bg3: '#151518', surface: '#060607', hover: '#111114', border: '#1C1C21', border2: '#2C2C33', acc: '#7048F8', accD: '#5530D8', t1: '#F4F4F6', t2: '#B9B9C2', t3: '#85858F', pos: '#00E676', neg: '#FF2D55', warn: '#FFD400', grid: '#0E0E11' },
  obsidian: { n: 'Obsidian', d: 'Pure black, max contrast', bg: '#000000', bg2: '#07070B', bg3: '#0E0E15', surface: '#05050A', hover: '#0B0B12', border: '#14141D', border2: '#2A2A3A', acc: '#7048F8', accD: '#4F2BD6', t1: '#F5F6FC', t2: '#B0B5CC', t3: '#787C94', pos: '#00FF6A', neg: '#FF2D55', warn: '#FFD400', grid: '#101018' },
  lagoon: { n: 'Lagoon', d: 'Deep teal-tinted dark', bg: '#03181D', bg2: '#062B2F', bg3: '#0E3F42', surface: '#062B2F', hover: '#0F4347', border: '#1A565A', border2: '#2E7B80', acc: '#1FD4D8', accD: '#15A9AD', t1: '#DFFCFD', t2: '#94CFD2', t3: '#83ACAF', pos: '#00FF6A', neg: '#FF2D55', warn: '#FFD400', grid: '#0F3B3E' },
  admiral: { n: 'Admiral', d: 'Navy with brass details', bg: '#02091B', bg2: '#061638', bg3: '#0C2256', surface: '#091E4D', hover: '#102C66', border: '#1B3B78', border2: '#2F5DA8', acc: '#3F95FF', accD: '#1F77EA', t1: '#E5EEFF', t2: '#9EBAF0', t3: '#758EBC', pos: '#00FF6A', neg: '#FF2D55', warn: '#FFD400', grid: '#0F2654' },
  cosmos: { n: 'Cosmos', d: 'Indigo-violet dusk', bg: '#140832', bg2: '#22104C', bg3: '#321A66', surface: '#281256', hover: '#341A6A', border: '#48298C', border2: '#6642BA', acc: '#7048F8', accD: '#5530D8', t1: '#F2EAFF', t2: '#C2AAEE', t3: '#A08FCB', pos: '#00FF6A', neg: '#FF2D55', warn: '#FFD400', grid: '#2B1460' },
  carbon: { n: 'Carbon', d: 'Graphite black, soft and calm', bg: '#242528', bg2: '#2B2C30', bg3: '#37383D', surface: '#2E2F33', hover: '#34353A', border: '#3F4045', border2: '#52545A', acc: '#F2F2F4', accD: '#BDBDC2', t1: '#EDEDEF', t2: '#C2C2C9', t3: '#A3A4AD', pos: '#00FF6A', neg: '#FF2D55', warn: '#FFD400', grid: '#37383D' },
  merlot: { n: 'Merlot', d: 'Deep wine with hot magenta', bg: '#13060B', bg2: '#1F0B13', bg3: '#2C111C', surface: '#1A0910', hover: '#24101A', border: '#3A1826', border2: '#5A2A3D', acc: '#F061BA', accD: '#C93E95', t1: '#FBE9F0', t2: '#C9A7B5', t3: '#A0808D', pos: '#00FF6A', neg: '#FF2D55', warn: '#FFD400', grid: '#2A0F1A' },
  daylight: { n: 'Daylight', d: 'Clean minimal whites', light: true, bg: '#FFFFFF', bg2: '#FFFFFF', bg3: '#F2F5FB', surface: '#FFFFFF', hover: '#F6F8FD', border: '#E4E9F3', border2: '#C8D3E8', acc: '#7C72FF', accD: '#5E55E6', t1: '#0B1020', t2: '#2A3550', t3: '#4F5B7A', pos: '#00C461', neg: '#FF2D55', warn: '#E39C00', grid: '#E7ECF6' },
  arctic: { n: 'Arctic', d: 'Cool light blues', light: true, bg: '#DCEDFF', bg2: '#EEF6FF', bg3: '#BFD9F8', surface: '#EEF6FF', hover: '#DBEAFA', border: '#A5C5EE', border2: '#73A8E2', acc: '#3F95FF', accD: '#1F77EA', t1: '#071A2E', t2: '#204D7A', t3: '#395F82', pos: '#00B258', neg: '#FF2D55', warn: '#D08F00', grid: '#B0D0EE' },
  slate: { n: 'Slate', d: 'Warm light greys', light: true, bg: '#D9D9DC', bg2: '#E6E6E8', bg3: '#CBCBCF', surface: '#EDEDEF', hover: '#E2E2E5', border: '#C0C0C6', border2: '#A2A2AA', acc: '#2563EB', accD: '#1D4ED8', t1: '#111114', t2: '#3A3A42', t3: '#55555D', pos: '#009E4D', neg: '#FF2D55', warn: '#B98000', grid: '#D6D6DA' },
  lilac: { n: 'Lilac', d: 'Soft pastel purple light', light: true, bg: '#F4EFFC', bg2: '#F7F1FF', bg3: '#E5D8F8', surface: '#F7F1FF', hover: '#EFE5FD', border: '#DCCBF3', border2: '#C3A9EC', acc: '#A055FF', accD: '#7D2BE6', t1: '#150A28', t2: '#2E2046', t3: '#564273', pos: '#00B85B', neg: '#FF2D55', warn: '#D69300', grid: '#E2D3F6' },
  blush: { n: 'Blush', d: 'Rose daylight with raspberry', light: true, bg: '#FBEEF2', bg2: '#FFF8FA', bg3: '#F3DCE4', surface: '#FFF8FA', hover: '#F8E8EE', border: '#EDCFDA', border2: '#DDA9BC', acc: '#C33E93', accD: '#A12A77', t1: '#2A0E17', t2: '#5C3443', t3: '#7A5260', pos: '#00B85B', neg: '#FF2D55', warn: '#D69300', grid: '#F0D6DF' },
  sage: { n: 'Sage', d: 'Sage green daylight with olive', light: true, bg: '#E9EEE6', bg2: '#F6F8F4', bg3: '#DCE3D7', surface: '#F6F8F4', hover: '#EEF2EB', border: '#CBD5C4', border2: '#A9B8A0', acc: '#5F6935', accD: '#4A5228', t1: '#142016', t2: '#384636', t3: '#56644F', pos: '#009E4D', neg: '#FF2D55', warn: '#B98000', grid: '#D3DBCE' },
};
const OACCENTS = [['', 'Theme'], ['#7048F8', 'Violet'], ['#A855FF', 'Purple'], ['#3F95FF', 'Blue'], ['#1FD4D8', 'Cyan'], ['#3FFF7C', 'Green'], ['#FFD400', 'Gold'], ['#FF5BD0', 'Pink'], ['#F2F2F4', 'White']];
const hx = h => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)) };
const mixH = (a, b, t) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('') };
const rgba = (h, a) => { const [r, g, b] = hx(h); return `rgba(${r},${g},${b},${a})` };
const lum = h => { const [r, g, b] = hx(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }); return .2126 * r + .7152 * g + .0722 * b };
const SKIN_VARS = ['--bg', '--panel', '--card', '--card2', '--hover', '--line', '--line2', '--line3', '--fg', '--fg2', '--mut', '--dim', '--acc', '--acc2', '--accs', '--accg', '--pos', '--poss', '--neg', '--negs', '--gold', '--golds', '--warn', '--inv', '--invfg', '--shadow', '--frame', '--oshL', '--oshD', '--onacc', '--ktop', '--ai', '--ais', '--bg3', '--surf'];
function applySkin(st) {
  const r = document.documentElement; const on = (st.skin || 'orbita') === 'orbita';
  r.classList.toggle('orb', on);
  if (!on) { r.classList.remove('flat'); SKIN_VARS.forEach(v => r.style.removeProperty(v)); r.classList.toggle('lt', st.theme === 'light'); r.dataset.acc = st.accent || 'cobalt'; return }
  const T = OTHEMES[st.otheme] || OTHEMES.pitch; const L = !!T.light; const acc = st.oacc || T.acc;
  r.classList.toggle('lt', L); r.classList.toggle('flat', !!T.flat); r.dataset.acc = 'orb';
  const frame = T.flat ? '#000000' : L ? mixH(T.bg, '#000000', .05) : mixH(T.bg, '#000000', .42);
  const onAcc = lum(acc) > .45 ? '#0B0B10' : '#FFFFFF';
  const V = {
    '--frame': frame, '--bg': frame, '--panel': T.bg, '--card': T.flat ? T.surface : mixH(T.bg, T.t1, L ? 0 : .018), '--card2': T.bg2, '--bg3': T.bg3, '--surf': T.surface, '--hover': T.hover,
    '--line': T.flat ? 'rgba(255,255,255,.075)' : rgba(mixH(acc, T.t1, .78), L ? .14 : .09), '--line2': T.flat ? 'rgba(255,255,255,.12)' : rgba(mixH(acc, T.t1, .7), L ? .22 : .16), '--line3': T.border2,
    '--fg': T.t1, '--fg2': T.t2, '--mut': T.t3, '--dim': mixH(T.t3, T.bg, .3),
    '--acc': acc, '--acc2': st.oacc ? mixH(acc, '#000000', .26) : T.accD, '--accs': rgba(acc, L ? .12 : .18), '--accg': rgba(acc, L ? .3 : .36), '--onacc': onAcc, '--ktop': mixH(acc, '#ffffff', .16),
    '--pos': T.pos, '--poss': rgba(T.pos, L ? .1 : .12), '--neg': L ? T.neg : '#FF5C78', '--negs': rgba(T.neg, L ? .09 : .13),
    '--gold': T.warn, '--golds': rgba(T.warn, .14), '--warn': T.warn, '--ai': acc, '--ais': rgba(acc, .15),
    '--inv': acc, '--invfg': onAcc,
    '--oshD': L ? 'rgba(163,177,198,.6)' : 'rgba(0,0,0,.6)', '--oshL': L ? 'rgba(255,255,255,.55)' : mixH(T.bg, T.t1, .07),
    '--shadow': L ? '0 24px 60px rgba(40,50,80,.18)' : '0 30px 80px rgba(0,0,0,.7)',
  };
  for (const [k, v] of Object.entries(V)) r.style.setProperty(k, v);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', frame);
}
function SkinPicker({ st, set }) {
  const skin = st.skin || 'orbita'; const cur = st.otheme || 'pitch';
  return html`<div class="col" style=${{ gap: '14px', gridColumn: '1/-1' }}>
    <${Field} label="Look"><${Seg} v=${skin} set=${v => set({ skin: v })} opts=${[['orbita', 'Orbita'], ['glass', 'Liquid glass']]}/><//>
    ${skin === 'orbita' && html`<${Field} label="Theme"><div class="othemes">${Object.entries(OTHEMES).map(([k, T]) => html`<button key=${k} type="button" class=${'othm' + (cur === k ? ' on' : '')} onClick=${() => set({ otheme: k })} style=${{ background: T.bg, color: T.t1, borderColor: cur === k ? (st.oacc || T.acc) : T.border }}>
        <span class="othsw"><i style=${{ background: T.bg2 }}></i><i style=${{ background: st.oacc || T.acc }}></i><i style=${{ background: T.pos }}></i></span><b>${T.n}</b><small style=${{ color: T.t3 }}>${T.d}</small></button>`)}</div><//>
      <${Field} label="Accent"><div class="row" style=${{ gap: '8px' }}>${OACCENTS.map(([c, n]) => { const col = c || (OTHEMES[cur] || OTHEMES.pitch).acc; const on = (st.oacc || '') === c; return html`<button key=${n} type="button" title=${n} onClick=${() => set({ oacc: c })} class=${'oacc' + (on ? ' on' : '')} style=${{ background: col }}>${!c ? html`<span>T</span>` : ''}</button>` })}</div><//>`}
  </div>`;
}
