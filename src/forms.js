/* ================= Compound · forms ================= */
function ListEdit({ v, set, placeholder = 'Add item' }) {
  const [x, setX] = useState('');
  return html`<div class="col" style=${{ gap: '6px' }}>
    ${v.map((it, i) => html`<div class="row" key=${i} style=${{ gap: '6px', flexWrap: 'nowrap' }}><input class="in" value=${it} onInput=${e => { const n = [...v]; n[i] = e.target.value; set(n) }}/><button class="ib" onClick=${() => { if (i > 0) { const n = [...v];[n[i - 1], n[i]] = [n[i], n[i - 1]]; set(n) } }} aria-label="Move up"><${I} n="up" s=${14}/></button><button class="ib" onClick=${() => set(v.filter((_, j) => j !== i))} aria-label="Remove"><${I} n="x" s=${14}/></button></div>`)}
    <div class="row" style=${{ gap: '6px', flexWrap: 'nowrap' }}><input class="in" placeholder=${placeholder} value=${x} onInput=${e => setX(e.target.value)} onKeyDown=${e => { if (e.key === 'Enter' && x.trim()) { e.preventDefault(); set([...v, x.trim()]); setX('') } }}/><button class="btn btn-g sm" onClick=${() => { if (x.trim()) { set([...v, x.trim()]); setX('') } }}>Add</button></div></div>`;
}

function ShotsEdit({ shots, set, label = 'Screenshots' }) {
  const [busy, setBusy] = useState(false); const [over, setOver] = useState(false); const [lb, setLb] = useState(null); const inp = useRef();
  const add = async files => { const imgs = [...files].filter(f => f.type?.startsWith('image/')); if (!imgs.length) return; setBusy(true); const out = []; for (const f of imgs) { try { out.push(await saveImage(f)) } catch (e) { toast('Could not read that image') } } setBusy(false); set([...(shots || []), ...out]) };
  useEffect(() => { const h = e => { const fs = [...(e.clipboardData?.files || [])]; if (fs.length) { e.preventDefault(); add(fs) } }; addEventListener('paste', h); return () => removeEventListener('paste', h) }, [shots]);
  return html`<div class="col" style=${{ gap: '8px' }}>
    <div class=${'drop' + (over ? ' over' : '')} onClick=${() => inp.current.click()} onDragOver=${e => { e.preventDefault(); setOver(true) }} onDragLeave=${() => setOver(false)} onDrop=${e => { e.preventDefault(); setOver(false); add(e.dataTransfer.files) }}>
      <div class="row" style=${{ justifyContent: 'center', gap: '8px' }}><${I} n="image"/><b>${busy ? 'Saving…' : label}</b></div>
      <div style=${{ fontSize: '11px', marginTop: '4px' }}>Drop, click, or paste. In TradingView: camera icon → <b>Copy image</b>, then paste here.</div>
      <input ref=${inp} type="file" accept="image/*" multiple hidden onChange=${e => add(e.target.files)}/></div>
    ${shots?.length > 0 && html`<div class="shots">${shots.map((s, i) => html`<div class="s" key=${s.id || i}><img src=${s.url} alt="" onClick=${() => setLb(s.url)}/><button class="x" onClick=${() => set(shots.filter((_, j) => j !== i))} aria-label="Remove image"><${I} n="x" s=${13}/></button></div>`)}</div>`}
    ${lb && html`<${Lightbox} src=${lb} onClose=${() => setLb(null)}/>`}</div>`;
}

function AccountPicker({ v, set, multi, S, allowNone = true }) {
  const accs = Object.values(S.accounts).filter(a => a.status !== 'blown' && a.status !== 'closed').sort((a, b) => (a.created || 0) - (b.created || 0));
  if (!accs.length) return html`<div class="mut" style=${{ fontSize: '11.5px' }}>No accounts yet. <button class="lnk" onClick=${() => UI.open('account')}>Add one</button> to track it against prop rules.</div>`;
  const vv = multi ? (v || []) : v;
  return html`<div class="row" style=${{ gap: '6px' }}>${allowNone && !multi && html`<button type="button" class=${'chip' + (!v ? ' on' : '')} onClick=${() => set('')}>None</button>`}
    ${accs.map(a => { const on = multi ? vv.includes(a.id) : vv === a.id; return html`<button type="button" key=${a.id} class=${'chip' + (on ? ' on' : '')} style=${{ height: '30px', paddingLeft: '4px' }} onClick=${() => set(multi ? (on ? vv.filter(x => x !== a.id) : [...vv, a.id]) : (on && allowNone ? '' : a.id))}><${FirmLogo} id=${a.firm} s=${22}/>${a.label || firmById(a.firm).name}</button>` })}</div>`;
}


/* ---------- copy trading: one idea, a main account and its copies ---------- */
function groupOf(S, t) { return t?.group ? Object.values(S.trades).filter(x => x.group === t.group) : (t ? [t] : []) }
function leadOf(S, t) { const g = groupOf(S, t); return g.find(x => x.lead) || g.sort((a, b) => (a.created || 0) - (b.created || 0))[0] || t }
/* deleting: a main trade takes its copies with it; a copy goes on its own. Always undoable for a few seconds. */
function delSet(S, ids) { const out = new Set(); for (const id of ids) { const t = S.trades[id]; if (!t) continue; if (t.group && t.role === 'copy' && !ids.includes(leadOf(S, t).id)) out.add(id); else groupOf(S, t).forEach(x => out.add(x.id)) } return [...out] }
function removeTrades(ids) {
  const S = store.s; const all = delSet(S, ids); const saved = all.map(id => S.trades[id]).filter(Boolean);
  saved.forEach(t => store.del('trades', t.id));
  toast(saved.length === 1 ? 'Trade deleted' : saved.length + ' trades deleted', { label: 'Undo', fn: () => { saved.forEach(t => store.put('trades', t)); toast('Restored') } });
  return saved.length;
}
function askDelete(ids, after) {
  const S = store.s; ids = ids.filter(id => S.trades[id]); if (!ids.length) return;
  const all = delSet(S, ids); const copies = all.length - ids.length; const one = ids.length === 1 ? S.trades[ids[0]] : null;
  const isCopy = one && one.group && one.role === 'copy';
  UI.confirm({
    title: ids.length === 1 ? 'Delete this trade?' : `Delete ${ids.length} trades?`,
    body: isCopy ? `Only the copy on ${S.accounts[one.account]?.label || 'this account'} is removed. The main trade and other copies stay.` : (copies > 0 ? `${copies} copied trade${copies > 1 ? 's' : ''} on your other accounts go too. ` : '') + 'They leave your journal and every stat. You can undo for a few seconds.',
    yes: all.length > 1 ? `Delete ${all.length}` : 'Delete',
    onYes: () => { removeTrades(ids); after && after() }
  });
}
function initialCopy(S, ex, force) {
  if (ex) { const lead = leadOf(S, ex); const sib = groupOf(S, ex).filter(x => x.id !== lead.id); return { main: lead.account || '', copies: sib.map(x => x.account).filter(Boolean), sizes: Object.fromEntries(sib.map(x => [x.account, x.qty])), lead } }
  const last = S.settings.copySet || {}; const live = id => S.accounts[id] && S.accounts[id].status === 'active';
  const def = Object.values(S.accounts).find(a => a.status === 'active' && a.def)?.id || '';
  const main = force && S.accounts[force] ? force : live(last.main) ? last.main : def;
  if (force) return { main, copies: [], sizes: {}, lead: null };
  return { main, copies: (last.on ? (last.copies || []) : []).filter(c => live(c) && c !== main), sizes: {}, lead: null };
}
/* Saves a trade idea to its main account and every copy; on edit, keeps the whole group in step */
function saveCopyGroup(S, base, cp, ex) {
  const mainQty = +base.qty || 1;
  const forCopy = (acc) => { const q = +(cp.sizes[acc] || mainQty) || mainQty; const o = { ...base, qty: q }; if (base.pnlManual && isNum(base.pnl)) o.pnl = Math.round(+base.pnl * q / mainQty * 100) / 100; delete o.fees; if (isNum(base.fees)) o.fees = Math.round(+base.fees * q / mainQty * 100) / 100; return o };
  const accs = cp.copies.filter(c => c && c !== cp.main);
  const group = accs.length ? (ex?.group || cp.lead?.group || uid()) : undefined;
  if (ex) {
    const lead = cp.lead || ex; const sibs = groupOf(S, ex).filter(x => x.id !== lead.id);
    store.put('trades', { ...lead, ...base, ...acctExtras(S, cp.main, base.symbol), id: lead.id, account: cp.main, group, lead: true, role: accs.length ? 'main' : undefined, copyOf: undefined });
    for (const sb of sibs) { if (!accs.includes(sb.account)) store.del('trades', sb.id) }
    for (const a of accs) { const sb = sibs.find(x => x.account === a); store.put('trades', { ...(sb || {}), ...forCopy(a), symbol: symForAcct(S, a, base.symbol), ...acctExtras(S, a, symForAcct(S, a, base.symbol)), id: sb?.id || uid(), account: a, group, lead: false, role: 'copy', copyOf: lead.id, created: sb?.created || Date.now() }) }
    return accs.length + 1;
  }
  const leadId = uid();
  store.put('trades', { ...base, ...acctExtras(S, cp.main, base.symbol), id: leadId, account: cp.main, group, lead: true, role: accs.length ? 'main' : undefined, created: Date.now() });
  for (const a of accs) store.put('trades', { ...forCopy(a), symbol: symForAcct(S, a, base.symbol), ...acctExtras(S, a, symForAcct(S, a, base.symbol)), id: uid(), account: a, group, lead: false, role: 'copy', copyOf: leadId, created: Date.now() });
  store.setSettings({ copySet: { main: cp.main, copies: accs, on: accs.length > 0 } });
  return accs.length + 1;
}
function CopyPicker({ S, cp, setCp, qty, symbol, base }) {
  const accs = Object.values(S.accounts).filter(a => a.status === 'active').sort((a, b) => (a.created || 0) - (b.created || 0));
  const on = cp.copyOn ?? cp.copies.length > 0;
  const chip = (a, active, onClick, extra) => html`<button type="button" key=${a.id} class=${'chip' + (active ? ' on' : '')} style=${{ height: '32px', paddingLeft: '4px' }} onClick=${onClick}><${FirmLogo} id=${a.firm} s=${22}/>${a.label || firmById(a.firm).name}${extra}</button>`;
  const others = accs.filter(a => a.id !== cp.main);
  const pnlFor = (q, acc) => { if (!base) return null; const sy = symForAcct(S, acc, base.symbol); const c = tradeCalc({ ...base, symbol: sy, ...acctExtras(S, acc, sy), qty: q, fees: undefined, pnl: base.pnlManual && isNum(base.pnl) ? +base.pnl * q / (+base.qty || 1) : base.pnl }, S.settings); return c.pnl };
  const total = base ? sum([cp.main, ...(on ? cp.copies : [])].filter(Boolean), a => pnlFor(a === cp.main ? (+qty || 1) : (+(cp.sizes[a] || qty) || 1), a) || 0) : null;
  return html`<div class="col" style=${{ gap: '10px' }}>
    <div><div class="lbl" style=${{ marginBottom: '7px' }}>Main account</div><div class="row" style=${{ gap: '6px' }}><button type="button" class=${'chip' + (!cp.main ? ' on' : '')} style=${{ height: '32px' }} onClick=${() => setCp({ ...cp, main: '' })}>None</button>${accs.map(a => chip(a, cp.main === a.id, () => setCp({ ...cp, main: a.id, copies: cp.copies.filter(c => c !== a.id) })))}<button type="button" class="chip" style=${{ height: '32px', borderStyle: 'dashed' }} onClick=${() => UI.open('account')}><${I} n="plus" s=${13}/>Add account</button></div></div>
    <button type="button" class=${'copytog' + (on ? ' on' : '')} onClick=${() => setCp({ ...cp, copyOn: !on, copies: !on ? cp.copies : [] })} aria-pressed=${on}><span class="sw"><i></i></span><${I} n="copy" s=${16}/><span style=${{ flex: 1, textAlign: 'left' }}><b>Copy traded into other accounts</b><span class="mut" style=${{ display: 'block', fontSize: '10.5px' }}>Log this idea on your main account and every account you copied it into</span></span></button>
    ${on && !others.length && html`<div class="card tight row" style=${{ background: 'var(--bg)' }}><span class="mut" style=${{ flex: 1, fontSize: '11.5px' }}>${accs.length ? 'You have only one account. Add the accounts you copy into and they will appear here.' : 'Add your accounts first: the main one and the ones you copy into.'}</span><button type="button" class="btn btn-w sm" onClick=${() => UI.open('account')}><${I} n="plus"/>Add account</button></div>`}
    ${on && others.length > 0 && html`<div class="card tight" style=${{ background: 'var(--bg)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <div class="lbl">Copied into</div>
      <div class="row" style=${{ gap: '6px' }}>${others.map(a => { const sel = cp.copies.includes(a.id); return chip(a, sel, () => setCp({ ...cp, copies: sel ? cp.copies.filter(x => x !== a.id) : [...cp.copies, a.id] })) })}</div>
      ${cp.copies.length > 0 && html`<div class="col" style=${{ gap: '6px' }}>${cp.copies.map(c => { const a = S.accounts[c]; if (!a) return null; const q = cp.sizes[c] ?? qty; const p = pnlFor(+q || 1, c); return html`<div key=${c} class="row" style=${{ flexWrap: 'nowrap', gap: '10px', fontSize: '11.5px' }}><${FirmLogo} id=${a.firm} s=${20}/><span style=${{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>${a.label}</span><span class="dim">${isCfdAcct(S, c) ? 'lots' : 'contracts'}</span><input class="in tn" style=${{ width: '64px', padding: '6px 8px' }} inputmode="decimal" value=${q} onInput=${e => setCp({ ...cp, sizes: { ...cp.sizes, [c]: e.target.value } })} aria-label=${'Contracts on ' + a.label}/><span class=${'tn ' + cls(p)} style=${{ minWidth: '74px', textAlign: 'right', fontWeight: 700 }}>${p == null ? '—' : money(p, { sign: true, show: true })}</span></div>` })}</div>`}
    </div>`}
    ${on && cp.copies.length > 0 && total != null && html`<div class="row" style=${{ fontSize: '11.5px' }}><span class="mut">1 idea · ${cp.copies.length + (cp.main ? 1 : 0)} accounts</span><span class="sp"></span><span class="mut">Total across accounts</span><b class=${'tn ' + cls(total)}>${money(total, { sign: true, show: true })}</b></div>`}
  </div>`;
}

function TradeForm({ id, onClose, preset = {}, mode }) {
  const S = store.s; const st = S.settings; const ex = id ? S.trades[id] : null;
  const [cp, setCp] = useState(() => initialCopy(S, ex, preset.account));
  const [t, setT] = useState(() => ex ? { ...(leadOf(S, ex)) } : {
    symbol: st.defaultSymbol || 'MNQ', side: 'long', qty: st.defaultQty || 1, t: localISO(), tx: '', entry: '', exit: '', stop: '', target: '', pnl: '', pnlManual: false,
    mode: mode || 'live', grade: '', setups: [], emoBefore: [], emoAfter: [], mistakes: [], rules: null, notes: '', lessons: '', shots: [], tv: '', strategy: '', conf: 3, mae: '', mfe: '', ...preset,
  });
  const up = p => setT(o => ({ ...o, ...p }));
  const cfd = isCfdAcct(S, cp.main); const mainA = S.accounts[cp.main];
  const calc = tradeCalc({ ...t, ...acctExtras(S, cp.main, t.symbol) }, st);
  const firstMain = useRef(true);
  useEffect(() => { if (firstMain.current) { firstMain.current = false; if (ex) return } const isC = !!instr(t.symbol).cfd; if (cfd && !isC) up({ symbol: mainA?.defSym || 'NAS100', qty: mainA?.defLots || 1 }); else if (!cfd && isC) up({ symbol: st.defaultSymbol || 'MNQ', qty: st.defaultQty || 1 }) }, [cp.main]);
  const strategies = Object.values(S.strategies);
  const save = () => {
    if (!t.symbol) return toast('Add a symbol');
    if (calc.pnl == null) return toast('Add entry and exit, or a P&L');
    const base = { ...t }; delete base.accounts; base.symbol = normSym(t.symbol) || t.symbol.toUpperCase();
    base.tx = base.tx || base.t;
    for (const k of ['id', 'account', 'group', 'lead', 'role', 'copyOf', 'created', 'u']) delete base[k];
    const n = saveCopyGroup(S, base, { ...cp, copies: (cp.copyOn ?? cp.copies.length > 0) ? cp.copies : [] }, ex);
    toast(ex ? (n > 1 ? `Updated on ${n} accounts` : 'Trade updated') : (n > 1 ? `Logged to main + ${n - 1} cop${n - 1 === 1 ? "y" : "ies"}` : 'Trade logged'));
    onClose();
  };
  return html`<${Modal} title=${ex ? 'Edit trade' : 'Log trade'} onClose=${onClose} size="wide" foot=${html`${ex && html`<button class="btn btn-d" style=${{ marginRight: 'auto' }} onClick=${() => askDelete([leadOf(S, ex).id], onClose)}><${I} n="trash"/>Delete${groupOf(S, ex).length > 1 ? ' all ' + groupOf(S, ex).length : ''}</button>`}<button class="btn btn-g" onClick=${onClose}>Cancel</button><button class="btn btn-w" onClick=${save}><${I} n="check"/>${ex ? 'Save' : 'Log trade'}</button>`}>
    <div class="grid tfg">
      <div class="col" style=${{ gap: '14px' }}>
        <div class="grid g3 keep2">
          <${Field} label="Symbol"><input class="in" list="syms" value=${t.symbol} onInput=${e => up({ symbol: e.target.value.toUpperCase() })}/><datalist id="syms">${Object.keys(INSTR).map(k => html`<option value=${k}>${INSTR[k].name}</option>`)}</datalist><//>
          <${Field} label="Side"><${Seg} v=${t.side} set=${v => up({ side: v })} opts=${[['long', 'Long'], ['short', 'Short']]}/><//>
          <${Field} label=${cfd ? 'Lots' : 'Contracts'}><input class="in tn" type="number" min=${cfd ? '0.01' : '1'} step=${cfd ? '0.01' : '1'} inputmode="decimal" value=${t.qty} onInput=${e => up({ qty: e.target.value })}/><//>
        </div>
        <div class="grid g2">
          <${Field} label="Entry time"><input class="in" type="datetime-local" value=${t.t} onInput=${e => up({ t: e.target.value })}/><//>
          <${Field} label="Exit time"><input class="in" type="datetime-local" value=${t.tx} onInput=${e => up({ tx: e.target.value })}/><//>
        </div>
        <div class="grid g4 keep2">
          <${Field} label="Entry"><input class="in tn" inputmode="decimal" value=${t.entry} onInput=${e => up({ entry: e.target.value })}/><//>
          <${Field} label="Exit"><input class="in tn" inputmode="decimal" value=${t.exit} onInput=${e => up({ exit: e.target.value })}/><//>
          <${Field} label="Stop"><input class="in tn" inputmode="decimal" value=${t.stop} onInput=${e => up({ stop: e.target.value })}/><//>
          <${Field} label="Target"><input class="in tn" inputmode="decimal" value=${t.target} onInput=${e => up({ target: e.target.value })}/><//>
        </div>
        <div class="card tight" style=${{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: '10px', background: 'var(--bg)' }}>
          <div><div class="lbl">Net P&L</div><div style=${{ fontSize: '19.5px', fontWeight: 800 }} class=${cls(calc.pnl)}>${calc.pnl == null ? '—' : money(calc.pnl, { sign: true, show: true })}</div></div>
          <div><div class="lbl">R multiple</div><div style=${{ fontSize: '19.5px', fontWeight: 800 }} class=${cls(calc.pnl)}>${calc.risk ? rfmt(calc.pnl / calc.risk) : '—'}</div></div>
          <div><div class="lbl">Risk</div><div style=${{ fontSize: '19.5px', fontWeight: 800 }}>${calc.risk ? money(calc.risk, { show: true }) : '—'}</div></div>
          <div><div class="lbl">Planned R:R</div><div style=${{ fontSize: '19.5px', fontWeight: 800 }}>${calc.rr ? '1:' + calc.rr.toFixed(2) : '—'}</div></div>
        </div>
        <div class="row" style=${{ gap: '14px' }}>
          <label class="row" style=${{ gap: '8px', cursor: 'pointer', fontSize: '11.5px' }}><input type="checkbox" checked=${t.pnlManual} onChange=${e => up({ pnlManual: e.target.checked })}/>Enter P&L by hand</label>
          ${t.pnlManual && html`<div class="inwrap" style=${{ width: '150px' }}><span class="pre">$</span><input class="in tn" inputmode="decimal" placeholder="-125.50" value=${t.pnl} onInput=${e => up({ pnl: e.target.value })}/></div>`}
          <span class="sp"></span><span class="dim" style=${{ fontSize: '10.5px' }}>${instr(t.symbol).name} · $${calc.pv}/pt per ${cfd ? 'lot' : 'contract'}${cfd && calc.pts != null ? ' · ' + (calc.pts / (num(mainA?.pip) ?? 1)).toFixed(1) + ' pips' : ''} · fees ${money(calc.fees, { show: true, dec: 2 })}</span>
          <div class="inwrap" style=${{ width: '110px' }}><span class="pre">$</span><input class="in tn" placeholder="fees" value=${t.fees ?? ''} onInput=${e => up({ fees: e.target.value })} aria-label="Fees override"/></div>
        </div>
        <${Field} label="Account" hint=${ex && groupOf(S, ex).length > 1 ? 'Edits apply to the main trade and every copy. Copy contracts and P&L scale from the main.' : 'Copy trading? Pick your main account, then tick the accounts you copied into.'}><${CopyPicker} S=${S} cp=${cp} setCp=${setCp} qty=${t.qty} symbol=${t.symbol} base=${calc.pnl == null ? null : { ...t }}/><//>
        <${Field} label="Screenshots & chart"><${ShotsEdit} shots=${t.shots} set=${v => up({ shots: v })}/><input class="in" style=${{ marginTop: '6px' }} placeholder="TradingView snapshot link (tradingview.com/x/…)" value=${t.tv} onInput=${e => up({ tv: e.target.value })}/><//>
      </div>
      <div class="col" style=${{ gap: '14px' }}>
        <${Field} label="Grade · plan adherence"><div class="row" style=${{ gap: '6px' }}>${GRADES.map(g => html`<button type="button" key=${g} class=${'grade ' + gradeCls(g)} style=${{ height: '32px', minWidth: '44px', fontSize: '12.5px', opacity: t.grade && t.grade !== g ? .3 : 1, outline: t.grade === g ? '2px solid var(--fg)' : 'none' }} onClick=${() => up({ grade: t.grade === g ? '' : g })}>${g}</button>`)}</div><//>
        <${Field} label="Strategy"><select class="sel" value=${t.strategy} onChange=${e => up({ strategy: e.target.value })}><option value="">No strategy</option>${strategies.map(s => html`<option value=${s.id}>${s.name}</option>`)}</select><//>
        <${Field} label="Setup"><${Chips} all=${st.setups} v=${t.setups} set=${v => up({ setups: v })}/><//>
        <${Field} label="Rules followed?"><${Seg} v=${t.rules === true ? 'y' : t.rules === false ? 'n' : '-'} set=${v => up({ rules: v === 'y' ? true : v === 'n' ? false : null })} opts=${[['y', 'Yes, all'], ['n', 'Broke one'], ['-', 'Not sure']]}/><//>
        <${Field} label="Mistakes"><${Chips} all=${st.mistakes} v=${t.mistakes} set=${v => up({ mistakes: v })}/><//>
        <${Field} label="Feeling before entry"><${Chips} all=${st.emotions} v=${t.emoBefore} set=${v => up({ emoBefore: v })}/><//>
        <${Field} label="Feeling after exit"><${Chips} all=${st.emotions} v=${t.emoAfter} set=${v => up({ emoAfter: v })}/><//>
        <div class="grid g3 keep2">
          <${Field} label=${'Confidence · ' + t.conf}><input type="range" min="1" max="5" value=${t.conf} onInput=${e => up({ conf: +e.target.value })}/><//>
          <${Field} label="MAE (pts)"><input class="in tn" value=${t.mae} onInput=${e => up({ mae: e.target.value })}/><//>
          <${Field} label="MFE (pts)"><input class="in tn" value=${t.mfe} onInput=${e => up({ mfe: e.target.value })}/><//>
        </div>
        <div class="execbox"><div class="lbl">Execution check</div>
          ${[['stopOk', 'Stop honoured'], ['exitOk', 'Exited as planned'], ['revenge', 'Revenge trade'], ['overLimit', 'Over your trade limit']].map(([k, l]) => html`<div key=${k} class="execq"><span>${l}</span><${Seg} sm v=${t[k] === true ? 'y' : t[k] === false ? 'n' : ''} set=${v => up({ [k]: t[k] === (v === 'y') ? null : v === 'y' })} opts=${[['y', 'Yes'], ['n', 'No']]}/></div>`)}
          ${[['focus10', 'Focus'], ['setup10', 'Setup quality'], ['fomo', 'Fear of missing out']].map(([k, l]) => html`<div key=${k} class="execq"><span>${l}${isNum(t[k]) ? html` <b class="tn">${t[k]}/10</b>` : ''}</span><${ScorePick} v=${t[k]} set=${n => up({ [k]: +t[k] === n ? '' : n })}/></div>`)}
          ${t.mode === 'paper' && html`<div class="execq"><span>Test type</span><${Seg} sm v=${t.test || ''} set=${v => up({ test: v })} opts=${[['back', 'Backtest'], ['forward', 'Forward test']]}/></div>`}
        </div>
        <${Field} label="Notes · why you took it, how you managed it"><textarea class="ta" rows="4" value=${t.notes} onInput=${e => up({ notes: e.target.value })}></textarea><//>
        <${Field} label="Lesson"><input class="in" value=${t.lessons} onInput=${e => up({ lessons: e.target.value })} placeholder="One line you want to remember"/><//>
        <div class="row"><label class="row" style=${{ gap: '8px', cursor: 'pointer', fontSize: '11.5px' }}><input type="checkbox" checked=${!!t.pin} onChange=${e => up({ pin: e.target.checked })}/>Pin to Showcase</label><span class="sp"></span><${Seg} sm v=${t.mode} set=${v => up({ mode: v })} opts=${[['live', 'Live money'], ['paper', 'Paper']]}/></div>
      </div>
    </div>
  <//>`;
}

function QuickLog({ onClose, mode }) {
  const S = store.s, st = S.settings;
  const [t, setT] = useState({ symbol: st.defaultSymbol || 'MNQ', side: 'long', qty: st.defaultQty || 1, pnl: '', grade: '', setups: [] }); const [cp, setCp] = useState(() => initialCopy(S, null));
  const up = p => setT(o => ({ ...o, ...p })); const ref = useRef();
  useEffect(() => ref.current?.focus(), []);
  const save = () => { if (!isNum(t.pnl)) return toast('Enter the P&L'); const n = saveCopyGroup(S, { ...t, symbol: normSym(t.symbol), pnlManual: true, t: localISO(), tx: localISO(), mode: mode || 'live', quick: true }, { ...cp, copies: (cp.copyOn ?? cp.copies.length > 0) ? cp.copies : [] }, null); toast(n > 1 ? `Logged to main + ${n - 1} cop${n - 1 === 1 ? "y" : "ies"}` : 'Logged. Add notes later from the journal.'); onClose() };
  return html`<${Modal} title="Quick log" icon=${html`<${I} n="bolt"/>`} onClose=${onClose} foot=${html`<button class="btn btn-g" onClick=${onClose}>Cancel</button><button class="btn btn-w" onClick=${save}>Log it</button>`}>
    <div class="grid g3 keep2"><${Field} label="Symbol"><input class="in" list="syms" value=${t.symbol} onInput=${e => up({ symbol: e.target.value.toUpperCase() })}/><datalist id="syms">${Object.keys(INSTR).map(k => html`<option value=${k}/>`)}</datalist><//><${Field} label="Side"><${Seg} v=${t.side} set=${v => up({ side: v })} opts=${[['long', 'Long'], ['short', 'Short']]}/><//><${Field} label=${isCfdAcct(S, cp.main) ? 'Lots' : 'Contracts'}><input class="in tn" type="number" step="any" inputmode="decimal" value=${t.qty} onInput=${e => up({ qty: e.target.value })}/><//></div>
    <${Field} label="Net P&L"><div class="inwrap"><span class="pre">$</span><input ref=${ref} class="in tn" style=${{ fontSize: '19.5px', fontWeight: 700, height: '52px' }} inputmode="decimal" placeholder="240" value=${t.pnl} onInput=${e => up({ pnl: e.target.value })} onKeyDown=${e => e.key === 'Enter' && save()}/></div><//>
    <${Field} label="Account"><${CopyPicker} S=${S} cp=${cp} setCp=${setCp} qty=${t.qty} symbol=${t.symbol} base=${isNum(t.pnl) ? { ...t, pnlManual: true } : null}/><//>
    <${Field} label="Grade"><${Chips} single all=${GRADES} v=${t.grade} set=${v => up({ grade: v })}/><//>
    <${Field} label="Setup"><${Chips} all=${st.setups} v=${t.setups} set=${v => up({ setups: v })}/><//>
  <//>`;
}

/* Eval passed → funded: the firm gives a funded account with its own rules */
const fundLabel = l => { l = String(l || ''); const m = l.match(/^(.*?)E(\d+)$/i); return m ? m[1] + 'F' + m[2] : l ? l + ' F' : '' };
function FundForm({ id, onClose }) {
  const S = store.s; const ev = S.accounts[id]; if (!ev) return null;
  const f = firmById(ev.firm);
  const [how, setHow] = useState('new');
  const [a, setA] = useState(() => ({ label: fundLabel(ev.label), size: ev.size, plan: ev.plan, mll: ev.mll, dd: ev.dd, lock: ev.lock, dll: ev.dll, cons: ev.cons, minDays: '', target: '', activation: '', buffer: '', payDays: '', maxPay: '', split: '', start: todayKey() }));
  const up = p => setA(o => ({ ...o, ...p }));
  const save = () => {
    if (!+a.size) return toast('Add the funded starting balance');
    const rules = { size: +a.size, plan: a.plan, mll: a.mll, dd: a.dd, lock: a.lock, dll: a.dll, cons: a.cons, minDays: a.minDays, target: a.target, activation: a.activation, buffer: a.buffer, payDays: a.payDays, maxPay: a.maxPay, split: a.split, start: a.start };
    if (how === 'new') {
      const { id: _i, created: _c, passedAt: _p, blownAt: _b, fundedId: _f, ...base } = ev;
      const nw = store.put('accounts', { ...base, ...rules, cost: '', type: 'funded', status: 'active', label: a.label || fundLabel(ev.label), fromEval: ev.id, created: Date.now(), def: true });
      store.put('accounts', { ...ev, status: 'passed', passedAt: ev.passedAt || todayKey(), fundedId: nw.id, def: false });
    } else store.put('accounts', { ...ev, ...rules, type: 'funded', status: 'active', label: a.label || ev.label, passedAt: ev.passedAt || todayKey(), evalRules: { size: ev.size, target: ev.target, mll: ev.mll, dd: ev.dd, lock: ev.lock, dll: ev.dll, cons: ev.cons, minDays: ev.minDays } });
    toast('Funded. Congrats, now protect it.'); onClose();
  };
  const D = (k, label, hint, pre = '$') => html`<${Field} label=${label} hint=${hint}>${pre ? html`<div class="inwrap"><span class="pre">${pre}</span><input class="in tn" inputmode="decimal" value=${a[k]} onInput=${e => up({ [k]: e.target.value })}/></div>` : html`<input class="in tn" inputmode="decimal" value=${a[k]} onInput=${e => up({ [k]: e.target.value })}/>`}<//>`;
  return html`<${Modal} title="Upgrade to funded" onClose=${onClose} size="wide" foot=${html`<button class="btn btn-g" onClick=${onClose}>Cancel</button><button class="btn btn-w" onClick=${save}><${I} n="check"/>${how === 'new' ? 'Create funded account' : 'Convert to funded'}</button>`}>
    <div class="fundhero"><${FirmLogo} id=${ev.firm} s=${44}/><div style=${{ minWidth: 0 }}><div class="lbl" style=${{ color: 'var(--pos)' }}>Eval passed</div><b>${f.name} ${(+ev.size / 1000)}K${ev.plan ? ' · ' + ev.plan : ''} · ${ev.label}</b></div><${I} n="right" s=${18}/><span class="status st-funded">Funded</span></div>
    <${Seg} v=${how} set=${setHow} opts=${[['new', 'New funded account'], ['convert', 'Convert this account']]}/>
    <p class="dim" style=${{ margin: 0, fontSize: '11.5px' }}>${how === 'new' ? 'Most firms issue a fresh funded account. Your eval stays in the archive as passed, with its trades and fees, and the funded account starts clean with the rules below.' : 'Keeps this account, its trades and balance, and switches it to funded with the rules below. Use this if your firm carries the eval over.'}</p>
    <div class="grid g3">
      <${Field} label="Funded account ID" hint="e.g. LDF06"><input class="in" value=${a.label} onInput=${e => up({ label: e.target.value })}/><//>
      ${D('size', 'Starting balance')}
      <${Field} label="Plan"><input class="in" list="fplans" value=${a.plan} onInput=${e => up({ plan: e.target.value })}/><datalist id="fplans">${f.plans.map(p => html`<option value=${p}/>`)}</datalist><//>
      <${Field} label="Started"><input class="in" type="date" value=${a.start} onInput=${e => up({ start: e.target.value })}/><//>
      ${D('activation', 'Activation fee', 'Counted in your spending')}
      ${D('split', 'Profit split', 'Your share, e.g. 90', '%')}
    </div>
    <div class="lbl">Funded rules</div>
    <div class="grid g3">
      ${D('mll', 'Max loss / drawdown')}
      <${Field} label="Drawdown type"><select class="sel" value=${a.dd} onChange=${e => up({ dd: e.target.value })}><option value="eod">End-of-day trailing</option><option value="intraday">Intraday trailing</option><option value="static">Static</option></select><//>
      ${D('lock', 'Trailing locks at start +', 'Usually $100 or $0')}
      ${D('dll', 'Daily loss limit', '0 = none')}
      ${D('cons', 'Consistency rule', 'Best day ÷ total profit. 0 = none', '%')}
      ${D('minDays', 'Min trading days', '', '')}
    </div>
    <div class="lbl">Payout rules</div>
    <div class="grid g3">
      ${D('buffer', 'Payout buffer', 'Profit to keep above start before withdrawing')}
      ${D('payDays', 'Winning days per payout', 'e.g. 5', '')}
      ${D('maxPay', 'Max payout', 'Per request, 0 = none')}
      ${D('target', 'Profit goal (optional)', 'Leave empty if there is none')}
    </div>
    <p class="dim" style=${{ margin: 0, fontSize: '11px' }}>Rules start from your eval's numbers. Check them against your firm's funded dashboard. You can edit them any time from the account.</p>
  <//>`;
}
function AccountForm({ id, firm, onClose }) {
  const S = store.s; const ex = id ? S.accounts[id] : null;
  const [a, setA] = useState(() => ex ? { ...ex } : { firm: firm || 'lucid', plan: firmById(firm || 'lucid').plans[0], size: 50000, type: 'eval', label: '', target: 3000, mll: 2000, dd: 'eod', lock: 100, dll: 1000, cons: 50, minDays: '', cost: '', activation: '', status: 'active', mode: 'live', def: true, start: todayKey() });
  const [step, setStep] = useState(ex || firm ? 2 : 1);
  const [fq, setFq] = useState(''); const [fmk, setFmk] = useState('all'); const fql = fq.trim().toLowerCase();
  const firmList = FIRMS.filter(x => (fmk === 'all' || (fmk === 'cfd' ? x.market === 'cfd' : x.market !== 'cfd')) && (!fql || x.name.toLowerCase().includes(fql) || x.name.toLowerCase().replace(/[^a-z0-9]/g, '').includes(fql.replace(/[^a-z0-9]/g, ''))));
  const up = p => setA(o => ({ ...o, ...p }));
  const f = firmById(a.firm); const presets = f.presets || SIZE_PRESETS; const mkt = acctMarket(a);
  const applySize = sz => { const p = presets[sz]; up({ size: sz, ...(p ? { target: a.type === 'eval' ? p.target : '', mll: p.mll, dll: p.dll, ...(p.cons != null ? { cons: p.cons } : {}) } : {}) }) };
  const pickFirm = x => { const p = x.presets ? (x.presets[10000] || Object.values(x.presets)[0]) : null; const sz = x.presets ? (x.presets[10000] ? 10000 : +Object.keys(x.presets)[0]) : a.size; up({ firm: x.id, plan: x.plans[0], market: x.market || 'futures', mode: x.id === 'personal' ? 'live' : a.mode, ...(x.market === 'cfd' ? { ppl: a.ppl ?? CFD_PPL, pip: a.pip ?? 1, lotCom: a.lotCom ?? 0, defSym: a.defSym || 'NAS100', defLots: a.defLots ?? 1, dd: 'static', lock: '' } : {}), ...(p ? { size: sz, target: p.target, mll: p.mll, dll: p.dll, cons: p.cons } : {}) }) };
  const save = () => { if (!+a.size) return toast('Add the starting balance'); const o = store.put('accounts', { ...a, size: +a.size, created: ex?.created || Date.now(), label: a.label || (f.name.split(' ')[0] + ' ' + (+a.size / 1000) + 'K') }); toast(ex ? 'Account saved' : 'Account added'); onClose() };
  return html`<${Modal} title=${ex ? 'Edit account' : step === 1 ? 'Pick your prop firm' : 'Account details'} onClose=${onClose} size="wide" foot=${step === 1 ? html`<button class="btn btn-g" onClick=${onClose}>Cancel</button><button class="btn btn-w" onClick=${() => setStep(2)}>Continue<${I} n="right"/></button>` : html`${ex && html`<button class="btn btn-d" style=${{ marginRight: 'auto' }} onClick=${() => UI.open('delacct', { id: ex.id, after: onClose })}><${I} n="trash"/>Delete</button>`}${!ex && html`<button class="btn btn-g" onClick=${() => setStep(1)}><${I} n="left"/>Firm</button>`}<button class="btn btn-w" onClick=${save}><${I} n="check"/>${ex ? 'Save' : 'Add account'}</button>`}>
    ${step === 1 ? html`<div class="row" style=${{ gap: '8px', flexWrap: 'nowrap' }}><div class="search" style=${{ flex: 1 }}><${I} n="search" s=${14}/><input autofocus placeholder=${'Search ' + (FIRMS.length - 1) + ' prop firms…'} value=${fq} onInput=${e => setFq(e.target.value)}/></div><${Seg} sm v=${fmk} set=${setFmk} opts=${[['all', 'All'], ['futures', 'Futures'], ['cfd', 'CFD']]}/></div>
      <div class="firms">${firmList.map(x => html`<button key=${x.id} class=${'firm' + (a.firm === x.id ? ' on' : '')} onClick=${() => pickFirm(x)} onDblClick=${() => { pickFirm(x); setStep(2) }}><${FirmLogo} id=${x.id}/><span class="nm">${x.name}<small>${x.market === 'cfd' ? 'CFD · ' + (x.platform || 'MT5') : x.plans.slice(0, 2).join(' · ')}</small></span></button>`)}
        ${fql && !firmList.length && html`<button class="firm" onClick=${() => { pickFirm(customFirm('x:' + fq.trim())); setStep(2) }}><span class="logo" style=${{ width: '34px', height: '34px', borderRadius: '9px' }}>+</span><span class="nm">Add “${fq.trim()}”<small>Custom firm</small></span></button>`}</div>
      <p class="dim" style=${{ margin: 0, fontSize: '11px' }}>Rules change often. Presets fill typical numbers; check them against your firm's dashboard and edit anything. You can upload each firm's real logo from the Propfirm page.</p>`
    : html`<div class="row" style=${{ gap: '12px' }}><${FirmLogo} id=${a.firm} s=${44}/><div><div style=${{ fontWeight: 800, fontSize: '15px' }}>${f.name}</div><div class="mut" style=${{ fontSize: '11.5px' }}>${f.url ? html`<a href=${f.url} target="_blank" rel="noopener">${f.url.replace('https://', '')}</a>` : (a.firm === 'personal' ? 'Your own capital' : f.market === 'cfd' ? 'CFD' : 'Prop firm')}</div></div></div>
      <div class="grid g3">
        <${Field} label="Plan"><input class="in" list="plans" value=${a.plan} onInput=${e => up({ plan: e.target.value })}/><datalist id="plans">${f.plans.map(p => html`<option value=${p}/>`)}</datalist><//>
        <${Field} label="Account size"><select class="sel" value=${presets[a.size] ? a.size : 'c'} onChange=${e => e.target.value !== 'c' && applySize(+e.target.value)}>${Object.keys(presets).map(k => html`<option value=${k}>$${(+k).toLocaleString()}</option>`)}<option value="c">Custom</option></select><//>
        <${Field} label="Starting balance"><div class="inwrap"><span class="pre">$</span><input class="in tn" value=${a.size} onInput=${e => up({ size: e.target.value })}/></div><//>
        <${Field} label="Stage"><${Seg} v=${a.type} set=${v => up({ type: v, target: v === 'eval' ? (SIZE_PRESETS[a.size]?.target || a.target) : '' })} opts=${[['eval', 'Eval'], ['funded', 'Funded'], ['live', 'Live']]}/><//>
        <${Field} label="Account ID / nickname" hint="e.g. LDE05"><input class="in" value=${a.label} onInput=${e => up({ label: e.target.value })}/><//>
        <${Field} label="Status"><select class="sel" value=${a.status} onChange=${e => up({ status: e.target.value })}><option value="active">Active</option><option value="passed">Passed</option><option value="blown">Blown</option><option value="closed">Closed / withdrawn</option></select><//>
      </div>
      <div class="lbl">Market</div>
      <${Seg} v=${mkt} set=${v => up({ market: v, ...(v === 'cfd' ? { ppl: a.ppl ?? 1, pip: a.pip ?? 1, lotCom: a.lotCom ?? 0, defSym: a.defSym || 'NAS100', defLots: a.defLots ?? 1 } : {}) })} opts=${[['futures', 'Futures · contracts'], ['cfd', 'CFD · lots (MT5)']]}/>
      ${mkt === 'cfd' && html`<div class="card tight col" style=${{ gap: '12px', background: 'var(--bg)' }}>
        <div class="grid g3">
          <${Field} label="NAS100: $ per point, per 1.00 lot" hint="MT5 → Symbol specification: contract size × $1. Tradeify FX NAS100 = 10."><div class="inwrap"><span class="pre">$</span><input class="in tn" inputmode="decimal" value=${a.ppl} onInput=${e => up({ ppl: e.target.value })}/></div><//>
          <${Field} label="1 pip = how many points" hint="Most brokers: 1 pip = 1.0 point on indices"><select class="sel" value=${String(a.pip ?? 1)} onChange=${e => up({ pip: +e.target.value })}><option value="1">1.0 point</option><option value="0.1">0.1 point</option><option value="0.01">0.01 point</option></select><//>
          <${Field} label="Commission per lot (round trip)"><div class="inwrap"><span class="pre">$</span><input class="in tn" inputmode="decimal" value=${a.lotCom} onInput=${e => up({ lotCom: e.target.value })}/></div><//>
          <${Field} label="Default symbol"><input class="in" list="syms" value=${a.defSym} onInput=${e => up({ defSym: e.target.value.toUpperCase() })}/><datalist id="syms">${Object.keys(INSTR).filter(k => INSTR[k].cfd).map(k => html`<option value=${k}>${INSTR[k].name}</option>`)}</datalist><//>
          <${Field} label="Default lots"><input class="in tn" inputmode="decimal" value=${a.defLots} onInput=${e => up({ defLots: e.target.value })}/><//>
        </div>
        <div class="row mut" style=${{ fontSize: '11.5px', gap: '14px' }}><${I} n="bolt" s=${14}/><span>1.00 lot × 10 points = <b class="pos">${money((num(a.ppl) ?? CFD_PPL) * 10, { show: true, dec: 2 })}</b></span><span>0.10 lot × 50 points = <b class="pos">${money((num(a.ppl) ?? CFD_PPL) * 5, { show: true, dec: 2 })}</b></span><span>1 pip on 1.00 lot = <b>${money((num(a.ppl) ?? CFD_PPL) * (num(a.pip) ?? 1), { show: true, dec: 2 })}</b></span></div>
      </div>`}
      <div class="lbl">Rules</div>
      <div class="grid g3">
        <${Field} label="Profit target" hint="Leave empty for funded"><div class="inwrap"><span class="pre">$</span><input class="in tn" value=${a.target} onInput=${e => up({ target: e.target.value })}/></div><//>
        <${Field} label="Max loss / drawdown"><div class="inwrap"><span class="pre">$</span><input class="in tn" value=${a.mll} onInput=${e => up({ mll: e.target.value })}/></div><//>
        <${Field} label="Drawdown type"><select class="sel" value=${a.dd} onChange=${e => up({ dd: e.target.value })}><option value="eod">End-of-day trailing</option><option value="intraday">Intraday trailing</option><option value="static">Static</option></select><//>
        <${Field} label="Trailing locks at start +" hint="Usually $100 or $0"><div class="inwrap"><span class="pre">$</span><input class="in tn" value=${a.lock} onInput=${e => up({ lock: e.target.value })}/></div><//>
        <${Field} label="Daily loss limit" hint="0 = none"><div class="inwrap"><span class="pre">$</span><input class="in tn" value=${a.dll} onInput=${e => up({ dll: e.target.value })}/></div><//>
        <${Field} label="Consistency rule %" hint="Best day ÷ total profit. 0 = none"><input class="in tn" value=${a.cons} onInput=${e => up({ cons: e.target.value })}/><//>
        <${Field} label="Min trading days"><input class="in tn" value=${a.minDays} onInput=${e => up({ minDays: e.target.value })}/><//>
        <${Field} label="Fee paid"><div class="inwrap"><span class="pre">$</span><input class="in tn" value=${a.cost} onInput=${e => up({ cost: e.target.value })}/></div><//>
        <${Field} label="Activation fee"><div class="inwrap"><span class="pre">$</span><input class="in tn" value=${a.activation} onInput=${e => up({ activation: e.target.value })}/></div><//>
      </div>
      ${a.type === 'funded' && html`<div class="lbl">Payout rules</div><div class="grid g3">
        <${Field} label="Payout buffer" hint="Profit to keep above start"><div class="inwrap"><span class="pre">$</span><input class="in tn" value=${a.buffer ?? ''} onInput=${e => up({ buffer: e.target.value })}/></div><//>
        <${Field} label="Winning days per payout"><input class="in tn" value=${a.payDays ?? ''} onInput=${e => up({ payDays: e.target.value })}/><//>
        <${Field} label="Max payout"><div class="inwrap"><span class="pre">$</span><input class="in tn" value=${a.maxPay ?? ''} onInput=${e => up({ maxPay: e.target.value })}/></div><//>
        <${Field} label="Profit split"><div class="inwrap"><span class="pre">%</span><input class="in tn" value=${a.split ?? ''} onInput=${e => up({ split: e.target.value })}/></div><//>
      </div>`}
      <div class="row" style=${{ gap: '16px' }}>
        <${Field} label="Started"><input class="in" type="date" value=${a.start} onInput=${e => up({ start: e.target.value })}/><//>
        <label class="row" style=${{ gap: '8px', cursor: 'pointer', fontSize: '11.5px' }}><input type="checkbox" checked=${!!a.def} onChange=${e => up({ def: e.target.checked })}/>Pre-select when logging trades</label>
        <${Seg} sm v=${a.mode} set=${v => up({ mode: v })} opts=${[['live', 'Live money'], ['paper', 'Paper']]}/>
      </div>`}
  <//>`;
}

function BalanceSync({ id, onClose }) {
  const S = store.s; const a = S.accounts[id]; const { ts } = computeTrades(S, { mode: 'all', account: id });
  const st = acctState(a, ts, Object.values(S.adjust).filter(x => x.account === id));
  const [v, setV] = useState(Math.round(st.bal * 100) / 100);
  return html`<${Modal} title="Update balance" onClose=${onClose} foot=${html`<button class="btn btn-g" onClick=${onClose}>Cancel</button><button class="btn btn-w" onClick=${() => { const d = +v - st.bal; if (Math.abs(d) > .004) { store.put('adjust', { id: uid(), account: id, v: Math.round(d * 100) / 100, d: new Date().toISOString(), note: 'Balance sync' }); toast(`Balance synced (${money(d, { sign: true, show: true })})`) } onClose() }}>Update</button>`}>
    <p class="mut" style=${{ margin: 0 }}>Enter the balance your firm shows. Compound records the difference from logged trades as a sync adjustment (fees, unlogged trades).</p>
    <${Field} label=${'Current computed: ' + money(st.bal, { show: true })}><div class="inwrap"><span class="pre">$</span><input class="in tn" style=${{ fontSize: '17.5px', fontWeight: 700 }} value=${v} onInput=${e => setV(e.target.value)}/></div><//>
  <//>`;
}

function FirmPick({ v, set }) {
  const [q, setQ] = useState(''); const [mk, setMk] = useState('all');
  const used = new Set([...Object.values(store.s.accounts).map(a => a.firm), ...Object.values(store.s.blown || {}).map(b => b.firm), ...Object.values(store.s.payouts).map(p => p.firm)].filter(Boolean));
  const customs = [...used].filter(x => String(x).startsWith('x:')).map(customFirm);
  const ql = q.trim().toLowerCase();
  const list = [...FIRMS.filter(f => f.id !== 'personal'), ...customs].filter(f => (mk === 'all' || (mk === 'cfd' ? f.market === 'cfd' : f.market !== 'cfd')) && (!ql || f.name.toLowerCase().includes(ql) || f.name.toLowerCase().replace(/[^a-z0-9]/g, '').includes(ql.replace(/[^a-z0-9]/g, ''))))
    .sort((a, b) => (used.has(b.id) ? 1 : 0) - (used.has(a.id) ? 1 : 0));
  const exact = list.some(f => f.name.toLowerCase().startsWith(ql) || f.name.toLowerCase().split(/\s+/).some(w => w.startsWith(ql)));
  return html`<div class="col" style=${{ gap: '8px' }}>
    <div class="row" style=${{ gap: '8px', flexWrap: 'nowrap' }}><div class="search" style=${{ flex: 1 }}><${I} n="search" s=${14}/><input placeholder=${'Search ' + (FIRMS.length - 1) + ' prop firms, or type a new one'} value=${q} onInput=${e => setQ(e.target.value)}/></div><${Seg} sm v=${mk} set=${setMk} opts=${[['all', 'All'], ['futures', 'Futures'], ['cfd', 'CFD / FX']]}/></div>
    <div class="firmpick">${list.map(f => html`<button type="button" key=${f.id} class=${'fp' + (v === f.id ? ' on' : '')} onClick=${() => set(f.id)}><${FirmLogo} id=${f.id} s=${20}/><span>${f.name}</span>${f.market === 'cfd' && html`<em>CFD</em>`}</button>`)}
      ${ql && !exact && html`<button type="button" class="fp add" onClick=${() => { set('x:' + q.trim()); setQ('') }}><span class="logo" style=${{ width: '20px', height: '20px', borderRadius: '6px', fontSize: '13px' }}>+</span><span>Add “${q.trim()}”</span></button>`}
      ${!list.length && !ql && html`<span class="dim" style=${{ fontSize: '11px' }}>No firms.</span>`}</div>
    ${v && html`<div class="row dim" style=${{ fontSize: '11px', gap: '6px' }}>Selected <${FirmLogo} id=${v} s=${16}/><b style=${{ color: 'var(--fg)' }}>${firmById(v).name}</b></div>`}
  </div>`;
}

function GlassSlider({ st, set }) {
  const [v, setV] = useState(st.glassT ?? 50);
  useEffect(() => setV(st.glassT ?? 50), [st.glassT]);
  return html`<${Field} label=${'Glass transparency · ' + v + '%'} hint="Left: more frosted and solid. Right: clearer, more of the background shows through."><div class="row" style=${{ gap: '10px', flexWrap: 'nowrap' }}><span class="dim" style=${{ fontSize: '10.5px' }}>Frosted</span><input type="range" min="0" max="100" step="1" value=${v} style=${{ flex: 1 }} onInput=${e => { const n = +e.target.value; setV(n); applyGlass(st, n) }} onChange=${e => set({ glassT: +e.target.value })}/><span class="dim" style=${{ fontSize: '10.5px' }}>Clear</span></div><//>`;
}

function PayoutForm({ id, account, firm, onClose }) {
  const S = store.s; const ex = id ? S.payouts[id] : null;
  const init = () => { if (ex) return { ...ex, firm: payoutFirm(S, ex) }; const a = account ? S.accounts[account] : null; return { account: account || '', firm: a?.firm || firm || '', acctLabel: '', amount: '', d: todayKey(), status: 'paid', note: '', deduct: true, split: String(a?.split || LS.get('compound.paysplit', 90)), xfer: String(LS.get('compound.payxfer', 10)), via: LS.get('compound.payvia', 'Rise'), recv: '', net: '' } };
  const [p, setP] = useState(init);
  const up = x => setP(o => ({ ...o, ...x }));
  const tracked = Object.values(S.accounts).filter(a => a.firm === p.firm && a.status !== 'closed').sort((a, b) => (b.created || 0) - (a.created || 0));
  const pickFirm = f => up({ firm: f, account: (S.accounts[p.account]?.firm === f) ? p.account : '' });
  const pickAcct = id => { const a = S.accounts[id]; up({ account: id, ...(a?.split && !ex ? { split: String(a.split) } : {}) }) };
  const calcRecv = isNum(p.amount) ? Math.round(+p.amount * (isNum(p.split) && p.split !== '' ? +p.split : 100)) / 100 : null;
  const recvV = isNum(p.recv) && p.recv !== '' ? +p.recv : calcRecv; const calcNet = recvV != null ? Math.max(0, Math.round((recvV - (+p.xfer || 0)) * 100) / 100) : null;
  const netV = isNum(p.net) && p.net !== '' ? +p.net : calcNet;
  const save = () => {
    if (!p.firm) return toast('Pick the prop firm');
    if (!isNum(p.amount)) return toast('Enter an amount');
    const past = !p.account;
    if (p.split !== '' && isNum(p.split)) LS.set('compound.paysplit', +p.split); if (isNum(p.xfer)) LS.set('compound.payxfer', +p.xfer); if (p.via) LS.set('compound.payvia', p.via);
    const o = store.put('payouts', { ...p, amount: +p.amount, split: p.split === '' ? '' : +p.split, xfer: +p.xfer || 0, recv: p.recv === '' ? '' : +p.recv, net: p.net === '' ? '' : +p.net, past, acctLabel: past ? (p.acctLabel || '') : '', fee: past ? (+p.fee || 0) : 0, deduct: past ? false : p.deduct });
    if (!ex && !past && p.deduct) store.put('adjust', { id: uid(), account: p.account, v: -Math.abs(+p.amount), d: p.d + 'T23:59', payout: o.id, note: 'Payout withdrawn' });
    toast(ex ? 'Payout updated' : 'Payout recorded · ' + firmById(p.firm).name, ex ? undefined : { label: 'Edit', fn: () => UI.open('payout', { id: o.id }) }); onClose();
  };
  return html`<${Modal} title=${ex ? 'Edit payout' : 'Record payout'} size="wide" icon=${html`<${I} n="wallet"/>`} onClose=${onClose} foot=${html`${ex && html`<button class="btn btn-d" style=${{ marginRight: 'auto' }} onClick=${() => { delPayout(ex); onClose() }}><${I} n="trash"/>Delete</button>`}<button class="btn btn-g" onClick=${onClose}>Cancel</button><button class="btn btn-w" onClick=${save}>Save payout</button>`}>
    <${Field} label="Prop firm"><${FirmPick} v=${p.firm} set=${pickFirm}/><//>
    ${p.firm && html`<${Field} label="Which account"><div class="row" style=${{ gap: '6px' }}>
      ${tracked.map(a => html`<button type="button" key=${a.id} class=${'chip' + (p.account === a.id ? ' on' : '')} onClick=${() => pickAcct(a.id)}><${FirmLogo} id=${a.firm} s=${14}/>${a.label}${a.status === 'blown' ? ' · blown' : ''}</button>`)}
      <button type="button" class=${'chip' + (!p.account ? ' on' : '')} onClick=${() => up({ account: '' })}>${tracked.length ? 'Not in Compound / previous' : 'Previous account (not in Compound)'}</button></div><//>`}
    ${p.firm && !p.account && html`<div class="grid g2"><${Field} label="Account (optional)" hint="Size or account ID, so you remember which one paid"><input class="in" placeholder="50K · BG-12345" value=${p.acctLabel || ''} onInput=${e => up({ acctLabel: e.target.value })}/><//>
      <${Field} label="Fees you paid for this account" hint="Eval + activation + resets. Counts in that firm's total spent. Enter it once per account."><div class="inwrap"><span class="pre">$</span><input class="in tn" inputmode="decimal" placeholder="0" value=${p.fee ?? ''} onInput=${e => up({ fee: e.target.value })}/></div><//></div>`}
    <div class="grid g2"><${Field} label="Payout requested" hint="The full amount taken off the account balance"><div class="inwrap"><span class="pre">$</span><input class="in tn" inputmode="decimal" style=${{ fontSize: '17.5px', fontWeight: 700 }} value=${p.amount} onInput=${e => up({ amount: e.target.value })}/></div><//><${Field} label="Date"><input class="in" type="date" value=${p.d} onInput=${e => up({ d: e.target.value })}/><//></div>
    <div class="grid g4 payg">
      <${Field} label="Profit split" hint="Your share"><div class="inwrap"><span class="pre">%</span><input class="in tn" inputmode="decimal" placeholder="100" value=${p.split ?? ''} onInput=${e => up({ split: e.target.value, recv: '' })}/></div><//>
      <${Field} label=${'Received on ' + (p.via || 'Rise')} hint=${isNum(p.recv) && p.recv !== '' ? 'Typed in · clear to auto' : 'Auto: requested × split'}><div class="inwrap"><span class="pre">$</span><input class="in tn" inputmode="decimal" placeholder=${calcRecv != null ? calcRecv.toFixed(2) : '0'} value=${p.recv ?? ''} onInput=${e => up({ recv: e.target.value, net: '' })}/></div><//>
      <${Field} label="Transfer fee" hint="To your bank"><div class="inwrap"><span class="pre">$</span><input class="in tn" inputmode="decimal" placeholder="0" value=${p.xfer ?? ''} onInput=${e => up({ xfer: e.target.value, net: '' })}/></div><//>
      <${Field} label="In your bank" hint=${isNum(p.net) && p.net !== '' ? 'Typed in · clear to auto' : 'Auto: received − fee'}><div class="inwrap"><span class="pre">$</span><input class="in tn" inputmode="decimal" style=${{ fontWeight: 700, color: 'var(--pos)' }} placeholder=${calcNet != null ? calcNet.toFixed(2) : '0'} value=${p.net ?? ''} onInput=${e => up({ net: e.target.value })}/></div><//>
    </div>
    ${isNum(p.amount) && +p.amount > 0 && html`<div class="payflow tn"><span><small>Requested</small><b>${money(+p.amount, { show: true })}</b></span><${I} n="right" s=${13}/><span><small>${p.split !== '' && isNum(p.split) ? p.split + '% split' : 'No split'} · ${p.via || 'Rise'}</small><b>${money(recvV, { show: true })}</b></span><${I} n="right" s=${13}/><span><small>−${money(+p.xfer || 0, { show: true })} transfer</small><b class="pos">${money(netV, { show: true })}</b></span><span class="sp"></span><span class="mut" style=${{ fontSize: '11px' }}>${money(+p.amount - netV, { show: true })} lost to split and fees</span></div>`}
    <${Field} label="Paid via" hint="Where the firm sends it"><div class="row" style=${{ gap: '6px' }}>${['Rise', 'Wise', 'Crypto', 'Bank wire', 'Deel'].map(v => html`<button type="button" key=${v} class=${'chip' + (p.via === v ? ' on' : '')} onClick=${() => up({ via: v })}>${v}</button>`)}<input class="in" style=${{ width: '140px', height: '30px' }} placeholder="Other…" value=${['Rise', 'Wise', 'Crypto', 'Bank wire', 'Deel'].includes(p.via) ? '' : p.via || ''} onInput=${e => up({ via: e.target.value })}/></div><//>
    <div class="row"><${Seg} v=${p.status} set=${v => up({ status: v })} opts=${[['requested', 'Requested'], ['paid', 'Paid']]}/>${!ex && p.account && html`<label class="row" style=${{ gap: '8px', fontSize: '11.5px', cursor: 'pointer' }}><input type="checkbox" checked=${p.deduct} onChange=${e => up({ deduct: e.target.checked })}/>Deduct from account balance</label>`}</div>
    <${Field} label="Note"><input class="in" value=${p.note} onInput=${e => up({ note: e.target.value })}/><//>
  <//>`;
}

const BLOWN_SIZES = [5000, 10000, 25000, 50000, 75000, 100000, 150000, 200000, 300000];
function BlownForm({ id, firm, onClose }) {
  const S = store.s; const ex = id ? S.blown[id] : null;
  const [b, setB] = useState(ex ? { ...ex } : { firm: firm || '', plan: '', size: 50000, fee: '', resets: '', activation: '', count: 1, stage: 'eval', bought: '', d: todayKey(), note: '' });
  const up = x => setB(o => ({ ...o, ...x }));
  const f = b.firm ? firmById(b.firm) : null; const total = blownCost(b);
  const save = (again) => {
    if (!b.firm) return toast('Pick the prop firm'); if (!isNum(b.fee) && !isNum(b.resets) && !isNum(b.activation)) return toast('Add what you paid');
    const saved = store.put('blown', { ...b, market: f?.market || 'futures', fee: +b.fee || 0, resets: +b.resets || 0, activation: +b.activation || 0, count: Math.max(1, Math.round(+b.count || 1)), size: +b.size || 0 });
    toast(ex ? 'Entry updated' : `${b.count > 1 ? b.count + ' blown accounts' : 'Blown account'} added · ${money(total, { dec: 0 })}`, ex ? undefined : { label: 'Edit', fn: () => UI.open('blown', { id: saved.id }) });
    if (again) setB(o => ({ ...o, id: undefined, fee: '', resets: '', activation: '', count: 1, note: '' })); else onClose();
  };
  return html`<${Modal} title=${ex ? 'Edit blown account' : 'Add blown account'} size="wide" icon=${html`<${I} n="flame"/>`} onClose=${onClose} foot=${html`${ex && html`<button class="btn btn-d" style=${{ marginRight: 'auto' }} onClick=${() => UI.confirm({ title: 'Remove this entry?', body: 'Its fees come off your spending totals.', onYes: () => { delBlown(ex); onClose() } })}><${I} n="trash"/>Delete</button>`}<button class="btn btn-g" onClick=${onClose}>Cancel</button>${!ex && html`<button class="btn btn-g" onClick=${() => save(true)}>Save & add another</button>`}<button class="btn btn-w" onClick=${() => save(false)}>Save</button>`}>
    <${Field} label="Prop firm"><${FirmPick} v=${b.firm} set=${v => up({ firm: v, plan: firmById(v).plans?.[0] || '' })}/><//>
    <div class="grid g3 keep2">
      <${Field} label="Plan"><select class="sel" value=${b.plan} onChange=${e => up({ plan: e.target.value })}><option value="">—</option>${(f?.plans || []).map(x => html`<option key=${x} value=${x} selected=${b.plan === x}>${x}</option>`)}</select><//>
      <${Field} label="Account size"><select class="sel" value=${b.size} onChange=${e => up({ size: +e.target.value })}>${BLOWN_SIZES.map(x => html`<option key=${x} value=${x}>$${(x / 1000)}K</option>`)}</select><//>
      <${Field} label="Blown at"><${Seg} v=${b.stage} set=${v => up({ stage: v })} opts=${[['eval', 'Eval'], ['funded', 'Funded']]}/><//>
    </div>
    <div class="grid g3 keep2">
      <${Field} label="Eval fee, per account"><div class="inwrap"><span class="pre">$</span><input class="in tn" inputmode="decimal" placeholder="0" value=${b.fee} onInput=${e => up({ fee: e.target.value })}/></div><//>
      <${Field} label="Resets / extra"><div class="inwrap"><span class="pre">$</span><input class="in tn" inputmode="decimal" placeholder="0" value=${b.resets} onInput=${e => up({ resets: e.target.value })}/></div><//>
      <${Field} label="Activation fee"><div class="inwrap"><span class="pre">$</span><input class="in tn" inputmode="decimal" placeholder="0" value=${b.activation} onInput=${e => up({ activation: e.target.value })}/></div><//>
    </div>
    <div class="grid g3 keep2">
      <${Field} label="Bought (optional)"><input class="in" type="date" value=${b.bought} onInput=${e => up({ bought: e.target.value })}/><//>
      <${Field} label="Blown on"><input class="in" type="date" value=${b.d} onInput=${e => up({ d: e.target.value })}/><//>
      <${Field} label="Note"><input class="in" placeholder="What blew it?" value=${b.note} onInput=${e => up({ note: e.target.value })}/><//>
    </div>
    <div class="mult">
      <div class="col" style=${{ gap: '2px' }}><b style=${{ fontSize: '12.5px' }}>Multiplier</b><span class="dim" style=${{ fontSize: '10.5px' }}>Same account blown more than once? Set how many. Fees multiply.</span></div>
      <span class="sp"></span>
      <div class="row" style=${{ gap: '5px' }}>${[2, 3, 5, 10].map(n => html`<button type="button" key=${n} class=${'chip tn' + (+b.count === n ? ' on' : '')} onClick=${() => up({ count: n })}>×${n}</button>`)}</div>
      <div class="stepper"><button type="button" aria-label="One less" onClick=${() => up({ count: Math.max(1, (+b.count || 1) - 1) })}>−</button><input class="tn" inputmode="numeric" aria-label="How many accounts" value=${b.count} onInput=${e => up({ count: e.target.value.replace(/[^0-9]/g, '') })} onBlur=${() => up({ count: Math.max(1, +b.count || 1) })}/><button type="button" aria-label="One more" onClick=${() => up({ count: (+b.count || 1) + 1 })}>+</button></div>
    </div>
    <div class="card tight row" style=${{ background: 'var(--negs)', borderColor: 'transparent' }}><span class="lbl">Total paid</span><span class="sp"></span><b class="tn neg" style=${{ fontSize: '19px' }}>${money(total, { dec: 0, show: true })}</b>${(+b.count || 1) > 1 && html`<span class="dim tn" style=${{ fontSize: '11px' }}>${b.count} × ${money(total / (+b.count || 1), { dec: 0, show: true })}</span>`}</div>
  <//>`;
}

const STRAT_COLORS = ['#5B8CFF', '#35D49A', '#F3B43F', '#FF8A4C', '#9D7BFF', '#FF5A6E', '#6FD3FF', '#E9EAEE'];
function StrategyForm({ id, onClose }) {
  const S = store.s; const ex = id ? S.strategies[id] : null;
  const [s, setS] = useState(ex ? { ...ex } : { name: '', color: STRAT_COLORS[Object.keys(S.strategies).length % 8], desc: '', tf: 'HTF 1H/15m · entry 1m', markets: 'MNQ', entry: [], invalid: '', minRR: 2, manage: '', checklist: [], setups: [], shots: [] });
  const up = x => setS(o => ({ ...o, ...x }));
  return html`<${Modal} title=${ex ? 'Edit strategy' : 'New strategy'} size="wide" onClose=${onClose} foot=${html`${ex && html`<button class="btn btn-d" style=${{ marginRight: 'auto' }} onClick=${() => UI.confirm({ title: 'Delete strategy?', body: 'Trades tagged to it keep their data but lose the tag.', onYes: () => { store.del('strategies', ex.id); onClose() } })}>Delete</button>`}<button class="btn btn-g" onClick=${onClose}>Cancel</button><button class="btn btn-w" onClick=${() => { if (!s.name.trim()) return toast('Name your strategy'); store.put('strategies', { ...s, created: ex?.created || Date.now() }); onClose() }}>Save strategy</button>`}>
    <div class="grid g2" style=${{ gap: '18px' }}>
      <div class="col" style=${{ gap: '14px' }}>
        <${Field} label="Name"><input class="in" style=${{ fontSize: '15px', fontWeight: 700 }} placeholder="NY Open FVG continuation" value=${s.name} onInput=${e => up({ name: e.target.value })}/><//>
        <div class="row" style=${{ gap: '6px' }}>${STRAT_COLORS.map(c => html`<button key=${c} onClick=${() => up({ color: c })} style=${{ width: '24px', height: '24px', borderRadius: '7px', background: c, outline: s.color === c ? '2px solid var(--fg)' : 'none', outlineOffset: '2px' }} aria-label=${'Colour ' + c}></button>`)}</div>
        <${Field} label="Thesis · what edge are you exploiting?"><textarea class="ta" rows="3" value=${s.desc} onInput=${e => up({ desc: e.target.value })}></textarea><//>
        <div class="grid g3 keep2"><${Field} label="Timeframes"><input class="in" value=${s.tf} onInput=${e => up({ tf: e.target.value })}/><//><${Field} label="Markets"><input class="in" value=${s.markets} onInput=${e => up({ markets: e.target.value })}/><//><${Field} label="Minimum R:R"><input class="in tn" value=${s.minRR} onInput=${e => up({ minRR: e.target.value })}/><//></div>
        <${Field} label="Setups it uses"><${Chips} all=${S.settings.setups} v=${s.setups} set=${v => up({ setups: v })}/><//>
        <${Field} label="Example charts"><${ShotsEdit} shots=${s.shots} set=${v => up({ shots: v })} label="Add example"/><//>
      </div>
      <div class="col" style=${{ gap: '14px' }}>
        <${Field} label="Entry conditions · all must be true"><${ListEdit} v=${s.entry} set=${v => up({ entry: v })} placeholder="e.g. 15m FVG in direction of 1H bias"/><//>
        <${Field} label="Invalidation · when the idea is wrong"><textarea class="ta" rows="2" value=${s.invalid} onInput=${e => up({ invalid: e.target.value })}></textarea><//>
        <${Field} label="Management · stops, partials, exits"><textarea class="ta" rows="3" value=${s.manage} onInput=${e => up({ manage: e.target.value })}></textarea><//>
        <${Field} label="Pre-trade checklist"><${ListEdit} v=${s.checklist} set=${v => up({ checklist: v })}/><//>
      </div>
    </div>
  <//>`;
}

function PlanForm({ day, onClose }) {
  const S = store.s; const d = S.days[day] || { id: day };
  const [p, setP] = useState(() => { const o = { bias: '', feeling: '', rule: '', news: '', a: '', b: '', focus: '', maxTrades: S.settings.maxTrades, maxLoss: S.settings.maxDailyLoss, mood: 3, ...(d.plan || {}) }; o.levels = planLevels(d.plan).join('\n'); return o });
  const up = x => setP(o => ({ ...o, ...x }));
  const save = () => { const levels = String(p.levels || '').split(/\n/).map(x => x.trim()).filter(Boolean); store.put('days', { ...d, id: day, plan: { ...p, levels, at: Date.now() } }); toast('Plan saved. Trade the plan.'); onClose() };
  return html`<${Modal} title=${'Pre-market plan · ' + fmtDate(parseDay(day), { wd: true })} size="wide" onClose=${onClose} foot=${html`<button class="btn btn-g" onClick=${onClose}>Cancel</button><button class="btn btn-w" onClick=${save}>Save plan</button>`}>
    <div class="grid g2" style=${{ gap: '18px' }}>
      <div class="col" style=${{ gap: '14px' }}>
        <${Field} label="Bias"><${Seg} v=${p.bias} set=${v => up({ bias: v })} opts=${[['bull', 'Bullish'], ['bear', 'Bearish'], ['neutral', 'No bias'], ['wait', 'Wait for it']]}/><//>
        <${Field} label="Feeling"><${Chips} single all=${['Calm', 'Focused', 'Tired', 'Rushed']} v=${p.feeling} set=${v => up({ feeling: v })}/><//>
        <${Field} label="Key levels · one per line"><textarea class="ta" rows="4" placeholder=${'PDH 21,450\nNY midnight open 21,330\n1H FVG 21,380'} value=${p.levels} onInput=${e => up({ levels: e.target.value })}></textarea><//>
        <${Field} label="News & events"><input class="in" placeholder="8:30 CPI, 10:00 ISM" value=${p.news} onInput=${e => up({ news: e.target.value })}/><//>
      </div>
      <div class="col" style=${{ gap: '14px' }}>
        <${Field} label="One rule for today"><input class="in" value=${p.rule} placeholder="Wait for the 15m FVG retest" onInput=${e => up({ rule: e.target.value })}/><//>
        <${Field} label="Scenario A · if this happens, I do this"><textarea class="ta" rows="2" value=${p.a} onInput=${e => up({ a: e.target.value })}></textarea><//>
        <${Field} label="Scenario B"><textarea class="ta" rows="2" value=${p.b} onInput=${e => up({ b: e.target.value })}></textarea><//>
        <${Field} label="One thing to focus on"><input class="in" value=${p.focus} onInput=${e => up({ focus: e.target.value })}/><//>
        <div class="grid g3 keep2"><${Field} label="Max trades"><input class="in tn" value=${p.maxTrades} onInput=${e => up({ maxTrades: e.target.value })}/><//><${Field} label="Max loss"><div class="inwrap"><span class="pre">$</span><input class="in tn" value=${p.maxLoss} onInput=${e => up({ maxLoss: e.target.value })}/></div><//><${Field} label=${'Readiness · ' + p.mood + '/5'}><input type="range" min="1" max="5" value=${p.mood} onInput=${e => up({ mood: +e.target.value })}/><//></div>
      </div>
    </div>
    <div class="lbl" style=${{ marginTop: '6px' }}>Readiness · how are you arriving?</div>
    <${ReadinessEdit} v=${p.ready || {}} set=${v => up({ ready: v })}/>
    <${Field} label="Intention for this session"><${Chips} all=${[...new Set([...INTENTS, ...(S.settings.intents || [])])]} v=${p.intent || []} set=${v => up({ intent: v })}/><//>
<//>`;
}

function ReviewForm({ day, onClose }) {
  const S = store.s; const d = S.days[day] || { id: day };
  const [r, setR] = useState(() => ({ text: '', lessons: '', mood: 3, plan: null, ...(d.review || {}), score: dayScore(d) ?? 7 }));
  const up = x => setR(o => ({ ...o, ...x }));
  return html`<${Modal} title=${'Day review · ' + fmtDate(parseDay(day), { wd: true })} onClose=${onClose} foot=${html`<button class="btn btn-g" onClick=${onClose}>Cancel</button><button class="btn btn-w" onClick=${() => { store.put('days', { ...d, id: day, review: { ...r, at: Date.now() } }); toast('Review saved'); onClose() }}>Save review</button>`}>
    <${Field} label="Did you follow your plan?"><${Seg} v=${r.plan === true ? 'y' : r.plan === false ? 'n' : r.plan === 'part' ? 'p' : ''} set=${v => up({ plan: v === 'y' ? true : v === 'n' ? false : 'part' })} opts=${[['y', 'Yes'], ['p', 'Partly'], ['n', 'No']]}/><//>
    <${Field} label=${'Rate your day · ' + r.score + '/10'}><${ScorePick} v=${r.score} set=${v => up({ score: v })}/><//>
    <${Field} label="What happened today?"><textarea class="ta" rows="4" value=${r.text} onInput=${e => up({ text: e.target.value })}></textarea><//>
    <${Field} label="One lesson"><textarea class="ta" rows="2" value=${r.lessons} onInput=${e => up({ lessons: e.target.value })}></textarea><//>
  <//>`;
}

function ScorePick({ v, set }) { return html`<div class="scorep">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => html`<button type="button" key=${n} class=${'tn' + (+v === n ? ' on' : '') + (n <= 4 ? ' lo' : n >= 8 ? ' hi' : '')} onClick=${() => set(n)}>${n}</button>`)}</div>` }

/* pairs individual fills (Tradesea / Rithmic order exports) into round-trip trades, FIFO per account + symbol */
function pairFills(fills) {
  const out = []; const by = new Map();
  for (const f of fills.sort((a, b) => a.time - b.time)) { const k = f.acc + '|' + f.sym; if (!by.has(k)) by.set(k, []); by.get(k).push(f) }
  for (const list of by.values()) {
    let cur = null;
    const open = (f, q) => { cur = { acc: f.acc, sym: f.sym, side: q > 0 ? 'long' : 'short', pos: q, eQ: Math.abs(q), eV: Math.abs(q) * f.price, xQ: 0, xV: 0, t: f.time, fee: f.fee * Math.abs(q) / Math.abs(f.q) } };
    for (const f of list) {
      let q = f.q;
      if (!cur) { open(f, q); continue }
      if (Math.sign(q) === Math.sign(cur.pos)) { cur.pos += q; cur.eQ += Math.abs(q); cur.eV += Math.abs(q) * f.price; cur.fee += f.fee; continue }
      const close = Math.min(Math.abs(q), Math.abs(cur.pos));
      cur.xQ += close; cur.xV += close * f.price; cur.fee += f.fee * close / Math.abs(q); cur.pos += Math.sign(q) * close;
      if (cur.pos === 0) {
        out.push({ acc: cur.acc, symbol: cur.sym, side: cur.side, qty: cur.eQ, entry: +(cur.eV / cur.eQ).toFixed(4), exit: +(cur.xV / cur.xQ).toFixed(4), t: cur.t, tx: f.time, fees: +cur.fee.toFixed(2) });
        cur = null; const left = Math.abs(q) - close;
        if (left > 0) open({ ...f, fee: f.fee * left / Math.abs(q) * Math.abs(q) / left }, Math.sign(q) * left), cur.fee = f.fee * left / Math.abs(q);
      }
    }
  }
  return out.sort((a, b) => a.t - b.t);
}

function ImportTrades({ onClose, mode }) {
  const S = store.s;
  const [rows, setRows] = useState(null); const [map, setMap] = useState({}); const [acct, setAcct] = useState(''); const [fmt, setFmt] = useState(''); const [fills, setFills] = useState(false);
  const [amap, setAmap] = useState(() => S.settings.importMap || {}); const [main, setMain] = useState(S.settings.copySet?.main || ''); const [grp, setGrp] = useState(true);
  const FIELDS = fills ? [['symbol', 'Symbol'], ['side', 'Side (Buy/Sell)'], ['qty', 'Qty'], ['price', 'Fill / avg price'], ['t', 'Time'], ['fee', 'Commission'], ['status', 'Status'], ['account', 'Account']]
    : [['symbol', 'Symbol'], ['side', 'Side'], ['qty', 'Qty'], ['entry', 'Entry price'], ['exit', 'Exit price'], ['t', 'Entry time'], ['tx', 'Exit time'], ['pnl', 'P&L'], ['account', 'Account']];
  const guess = hdr => {
    const h = hdr.map(x => x.toLowerCase().trim()); const f = re => { const i = h.findIndex(x => re.test(x)); return i < 0 ? '' : i };
    if (h.includes('boughttimestamp') || h.includes('buyprice')) { setFmt('Tradovate performance'); setFills(false); return { symbol: f(/^symbol$/), qty: f(/^qty$/), entry: f(/^buyprice$/), exit: f(/^sellprice$/), t: f(/^boughttimestamp$/), tx: f(/^soldtimestamp$/), pnl: f(/^pnl$/), side: '', account: f(/account/) } }
    const hasExit = h.some(x => /exit ?price|close ?price|exit ?time|profit|p&l|pnl/.test(x));
    const hasFill = h.some(x => /avg ?(fill )?price|fill ?price|^price$|avgprice|filled ?price/.test(x)) && h.some(x => /side|b\/s|buy\/sell|action/.test(x));
    if (!hasExit && hasFill) { setFmt(h.some(x => /status/.test(x)) ? 'Tradesea / Rithmic order history' : 'Fills (order history)'); setFills(true); return { symbol: f(/symbol|contract|instrument/), side: f(/^side$|b\/s|buy\/sell|action|side/), qty: f(/fill(ed)? ?qty|^qty$|quantity|filled|^size$/), price: f(/avg ?(fill )?price|avgprice|fill ?price|filled ?price|^price$/), t: f(/fill ?time|^time$|timestamp|date|time/), fee: f(/comm|fee/), status: f(/status/), account: f(/account/) } }
    setFills(false); if (h.includes('market pos.')) setFmt('NinjaTrader trades'); else setFmt('Generic CSV');
    return { symbol: f(/instrument|symbol|contract/), side: f(/market pos|side|direction|action|b\/s/), qty: f(/^qty|quantity|contracts|size/), entry: f(/entry ?price|avg ?entry|open ?price|^entry$/), exit: f(/exit ?price|avg ?exit|close ?price|^exit$/), t: f(/entry ?time|open ?time|entered|^date|opened/), tx: f(/exit ?time|close ?time|exited|closed/), pnl: f(/profit|p&l|pnl|net/), account: f(/account/) };
  };
  const load = async file => { const txt = await file.text(); const r = parseCSV(txt); if (r.length < 2) return toast('That file has no rows'); setRows(r); setMap(guess(r[0])) };
  const cell = (r, k) => map[k] === '' || map[k] == null ? null : r[map[k]];
  const extAccs = useMemo(() => rows && map.account !== '' && map.account != null ? [...new Set(rows.slice(1).map(r => String(r[map.account] || '').trim()).filter(Boolean))] : [], [rows, map.account]);
  const accFor = name => extAccs.length ? (amap[name] || '') : acct;
  const build = () => {
    const body = rows.slice(1); let list = [];
    if (fills) {
      const fl = [];
      for (const r of body) {
        const st = String(cell(r, 'status') || 'filled').toLowerCase(); if (map.status !== '' && map.status != null && !/fill|complete|executed|done/.test(st)) continue;
        const sym = normSym(cell(r, 'symbol')); const qn = Math.abs(num(String(cell(r, 'qty') || '').replace(/,/g, '')) || 0); const pr = num(String(cell(r, 'price') || '').replace(/[,$]/g, '')); const tm = parseDateLoose(cell(r, 't'));
        if (!sym || !qn || pr == null || !tm) continue;
        const sd = String(cell(r, 'side') || '').toLowerCase(); const sign = /sell|^s$|short/.test(sd) ? -1 : 1;
        fl.push({ acc: String(cell(r, 'account') || '').trim(), sym, q: sign * qn, price: pr, time: tm.getTime(), fee: Math.abs(moneyParse(cell(r, 'fee')) || 0) });
      }
      list = pairFills(fl).map(x => ({ symbol: x.symbol, side: x.side, qty: x.qty, entry: x.entry, exit: x.exit, t: localISO(new Date(x.t)), tx: localISO(new Date(x.tx)), fees: map.fee !== '' && map.fee != null ? x.fees : undefined, ext: x.acc }));
    } else {
      for (const r of body) {
        const sym = normSym(cell(r, 'symbol')); if (!sym) continue;
        const t = parseDateLoose(cell(r, 't')), tx = parseDateLoose(cell(r, 'tx'));
        let side = String(cell(r, 'side') || '').toLowerCase();
        side = /short|sell|^s$/.test(side) ? 'short' : /long|buy|^b$/.test(side) ? 'long' : (fmt === 'Tradovate performance' && t && tx && t > tx ? 'short' : 'long');
        let entry = num(String(cell(r, 'entry') || '').replace(/,/g, '')), exit = num(String(cell(r, 'exit') || '').replace(/,/g, ''));
        let t1 = t, t2 = tx;
        if (fmt === 'Tradovate performance' && side === 'short') { [entry, exit] = [exit, entry];[t1, t2] = [tx, t] }
        const pnl = moneyParse(cell(r, 'pnl'));
        list.push({ symbol: sym, side, qty: Math.abs(num(cell(r, 'qty')) || 1), entry: entry ?? '', exit: exit ?? '', t: t1 ? localISO(t1) : localISO(), tx: t2 ? localISO(t2) : '', pnl: pnl ?? '', pnlManual: pnl != null, ext: String(cell(r, 'account') || '').trim() });
      }
    }
    return list.map(tr => { const account = accFor(tr.ext); const o = { ...tr, account, mode: mode || 'live', imported: true }; delete o.ext; o.hash = [o.symbol, o.t, o.tx, o.qty, o.entry, o.exit, o.pnl, account].join('|'); return o });
  };
  const preview = rows ? build() : [];
  const exist = new Set(Object.values(S.trades).map(t => t.hash).filter(Boolean));
  const fresh = preview.filter(t => !exist.has(t.hash));
  const multi = new Set(fresh.map(t => t.account).filter(Boolean)).size > 1;
  const doImport = () => {
    const items = fresh.map(t => ({ ...t, id: uid(), created: Date.now() }));
    let groups = 0;
    if (multi && grp) {
      const used = new Set();
      for (const a of items) {
        if (used.has(a.id)) continue;
        const cl = items.filter(b => !used.has(b.id) && b.symbol === a.symbol && b.side === a.side && Math.abs(new Date(b.t) - new Date(a.t)) <= 15000 && b.account);
        const accs = new Set(cl.map(x => x.account)); if (cl.length < 2 || accs.size < 2) continue;
        const seen = new Set(); const members = cl.filter(x => !seen.has(x.account) && seen.add(x.account));
        const lead = members.find(x => x.account === main) || members[0]; const g = uid();
        members.forEach(x => { used.add(x.id); x.group = g; x.lead = x === lead; x.role = x === lead ? 'main' : 'copy'; if (x !== lead) x.copyOf = lead.id }); groups++;
      }
    }
    items.forEach(t => store.put('trades', t));
    if (extAccs.length) store.setSettings({ importMap: amap });
    toast(`Imported ${items.length} trades${groups ? ` · ${groups} copy-trade groups` : ''}`); onClose();
  };
  const activeAccs = Object.values(S.accounts).filter(a => a.status === 'active');
  return html`<${Modal} title="Import trades" icon=${html`<${I} n="upload"/>`} size="wide" onClose=${onClose} foot=${html`<button class="btn btn-g" onClick=${onClose}>Cancel</button><button class="btn btn-w" disabled=${!fresh.length} onClick=${doImport}>Import ${fresh.length || ''} trades</button>`}>
    ${!rows ? html`<label class="drop"><${I} n="upload" s=${22}/><div style=${{ marginTop: '6px' }}><b>Choose a CSV export</b></div><div style=${{ fontSize: '11px' }}>Tradesea (Orders / Trade history → export CSV), Rithmic R|Trader, Tradovate, NinjaTrader, or any CSV. Order-by-order fills are paired into full trades automatically.</div><input type="file" accept=".csv,text/csv,text/plain" hidden onChange=${e => e.target.files[0] && load(e.target.files[0])}/></label>`
    : html`<div class="row"><span class="chip on">${fmt}</span><span class="mut">${rows.length - 1} rows → ${preview.length} trades · ${fresh.length} new · ${preview.length - fresh.length} already in journal</span><span class="sp"></span><button class="btn btn-t xs" onClick=${() => setFills(!fills)}>${fills ? 'File has one row per trade' : 'File has one row per fill'}</button></div>
      <details><summary class="mut" style=${{ cursor: 'pointer', fontSize: '11.5px' }}>Column matching (auto-detected)</summary><div class="grid g4 keep2" style=${{ marginTop: '10px' }}>${FIELDS.map(([k, l]) => html`<${Field} label=${l} key=${k}><select class="sel" value=${map[k] ?? ''} onChange=${e => setMap({ ...map, [k]: e.target.value === '' ? '' : +e.target.value })}><option value="">—</option>${rows[0].map((h, i) => html`<option value=${i}>${h}</option>`)}</select><//>`)}</div></details>
      ${extAccs.length ? html`<div class="card tight col" style=${{ gap: '8px', background: 'var(--bg)' }}><div class="lbl">Match each account in the file to Compound</div>
          ${extAccs.map(n => html`<div class="row" key=${n} style=${{ flexWrap: 'nowrap' }}><span class="mono" style=${{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>${n}</span><select class="sel" style=${{ maxWidth: '260px' }} value=${amap[n] || ''} onChange=${e => setAmap({ ...amap, [n]: e.target.value })}><option value="">No account</option>${activeAccs.map(a => html`<option value=${a.id}>${a.label} · ${firmById(a.firm).name}</option>`)}</select></div>`)}
          <button class="btn btn-t xs" style=${{ alignSelf: 'flex-start' }} onClick=${() => UI.open('account')}><${I} n="plus" s=${12}/>Add an account</button></div>`
        : html`<${Field} label="Assign to account"><${AccountPicker} S=${S} v=${acct} set=${setAcct}/><//>`}
      ${multi && html`<div class="card tight col" style=${{ gap: '8px', background: 'var(--bg)' }}><label class="row" style=${{ gap: '8px', fontSize: '12px', cursor: 'pointer' }}><input type="checkbox" checked=${grp} onChange=${e => setGrp(e.target.checked)}/><${I} n="copy" s=${15}/><b>Group copy trades</b><span class="mut">Same symbol and side within 15 seconds across accounts</span></label>
        ${grp && html`<${Field} label="Main account"><select class="sel" value=${main} onChange=${e => setMain(e.target.value)}><option value="">First account in each group</option>${activeAccs.map(a => html`<option value=${a.id}>${a.label}</option>`)}</select><//>`}</div>`}
      <div class="scroll-x"><table class="tbl"><thead><tr><th>Time</th><th>Symbol</th><th>Side</th><th class="r">Qty</th><th class="r">Entry</th><th class="r">Exit</th><th>Account</th><th class="r">P&L</th></tr></thead><tbody>${preview.slice(0, 10).map((t, i) => { const c = tradeCalc(t, S.settings); return html`<tr key=${i}><td>${t.t.replace('T', ' ')}</td><td>${t.symbol}</td><td><${Side} s=${t.side}/></td><td class="r">${t.qty}</td><td class="r">${t.entry}</td><td class="r">${t.exit}</td><td class="mut">${S.accounts[t.account]?.label || '—'}</td><td class="r"><${Money} v=${c.pnl}/></td></tr>` })}</tbody></table></div>`}
  <//>`;
}

function Settings({ onClose, tab: tab0 }) {
  const S = useStore(); const st = S.settings; const [tab, setTab] = useState(tab0 || 'general');
  const set = p => store.setSettings(p);
  const exportJSON = async () => { const data = JSON.stringify({ app: 'compound', v: 1, at: new Date().toISOString(), ...S }, null, 1); const dl = store.caps.downloads; if (dl) { try { await dl.save({ filename: `compound-backup-${todayKey()}.json`, data }); toast('Backup saved') } catch (e) { toast('Backup was not saved') } } else { try { await navigator.clipboard.writeText(data); toast('Backup copied to clipboard') } catch (e) { toast('Open Compound inside Claude to save backups') } } };
  const exportCSV = async () => { const { all } = computeTrades(S, { mode: 'all' }); const cols = ['t', 'tx', 'symbol', 'side', 'qty', 'entry', 'exit', 'stop', 'target', 'pnl', 'risk', 'grade', 'account', 'strategy', 'setups', 'mistakes', 'notes']; const csv = [cols.join(','), ...all.map(t => cols.map(c => { let v = c === 'account' ? (S.accounts[t.account]?.label || '') : c === 'strategy' ? (S.strategies[t.strategy]?.name || '') : t[c]; if (Array.isArray(v)) v = v.join('|'); return '"' + String(v ?? '').replace(/"/g, '""') + '"' }).join(','))].join('\n'); const dl = store.caps.downloads; if (dl) { try { await dl.save({ filename: `compound-trades-${todayKey()}.csv`, data: csv }); toast('CSV saved') } catch (e) { } } else toast('Open Compound inside Claude to save files') };
  const importJSON = async f => { try { const d = JSON.parse(await f.text()); if (d.app !== 'compound') return toast('That is not a Compound backup'); let n = 0; for (const c of COLLS) for (const o of Object.values(d[c] || {})) { store.put(c, o); n++ } if (d.settings) set(d.settings); toast(`Restored ${n} items`) } catch (e) { toast('Could not read that backup') } };
  const sampleN = COLLS.reduce((n, c) => n + Object.values(S[c]).filter(o => o.sample).length, 0);
  return html`<${Modal} title="Settings" icon=${html`<${I} n="gear"/>`} size="wide" onClose=${onClose}>
    <${Seg} v=${tab} set=${setTab} opts=${[['general', 'General'], ['journal', 'Journal'], ['guard', 'Guardrails'], ['instr', 'Instruments'], ...(store.backend === 'supabase' ? [['ai', 'AI']] : []), ['data', 'Data']]}/>
    ${tab === 'general' && html`<div class="grid g2" style=${{ gap: '18px' }}>
      <${Field} label="Your name"><input class="in" value=${st.name} onInput=${e => set({ name: e.target.value })}/><//>
      <${SkinPicker} st=${st} set=${set}/>
      ${st.skin === 'glass' && html`      <${Field} label="Appearance"><${Seg} v=${st.theme} set=${v => set({ theme: v })} opts=${[['dark', 'Dark', 'moon'], ['light', 'Light', 'sun']]}/><//>
      <${Field} label="Accent"><div class="row" style=${{ gap: '8px' }}>${[['cobalt', '#5B8CFF'], ['violet', '#9D7BFF'], ['ember', '#FF8A4C'], ['ice', '#6FD3FF'], ['gold', '#F3B43F'], ['mono', '#E9EAEE']].map(([k, c]) => html`<button key=${k} onClick=${() => set({ accent: k })} title=${k} style=${{ width: '30px', height: '30px', borderRadius: '9px', background: c, outline: st.accent === k ? '2px solid var(--fg)' : 'none', outlineOffset: '2px' }}></button>`)}</div><//>
      <${Field} label="Liquid glass" hint="Frosted, see-through surfaces across the app"><${Seg} v=${st.glass === false ? 'off' : 'on'} set=${v => set({ glass: v === 'on' })} opts=${[['on', 'On'], ['off', 'Off']]}/><//>
      ${st.glass !== false && html`<${GlassSlider} st=${st} set=${set}/>`}
      ${st.glass !== false && html`<${Field} label="Background image"><${Seg} v=${st.bgImg === false ? 'off' : 'on'} set=${v => set({ bgImg: v === 'on' })} opts=${[['on', 'Leopard'], ['off', 'Plain black']]}/><//>`}
`}
      <${Field} label="Default symbol & size"><div class="row" style=${{ flexWrap: 'nowrap' }}><input class="in" list="syms" value=${st.defaultSymbol} onInput=${e => set({ defaultSymbol: e.target.value.toUpperCase() })}/><input class="in tn" style=${{ width: '90px' }} value=${st.defaultQty} onInput=${e => set({ defaultQty: +e.target.value || 1 })}/></div><//>
      <label class="row" style=${{ gap: '8px', fontSize: '12px', cursor: 'pointer' }}><input type="checkbox" checked=${st.dedupeCopies} onChange=${e => set({ dedupeCopies: e.target.checked })}/>Count copy-traded ideas once in analytics (when viewing all accounts)</label></div>`}
    ${tab === 'journal' && html`<div class="grid g2" style=${{ gap: '18px' }}>
      <${Field} label="Daily checklist"><${ListEdit} v=${st.checklist} set=${v => set({ checklist: v })}/><//>
      <${Field} label="Setup tags"><${ListEdit} v=${st.setups} set=${v => set({ setups: v })}/><//>
      <${Field} label="Mistake tags"><${ListEdit} v=${st.mistakes} set=${v => set({ mistakes: v })}/><//>
      <${Field} label="Emotion tags"><${ListEdit} v=${st.emotions} set=${v => set({ emotions: v })}/><//></div>`}
    ${tab === 'guard' && html`<div class="grid g2" style=${{ gap: '18px' }}>
      <${Field} label="Max daily loss" hint="The desk bar turns red as you approach it"><div class="inwrap"><span class="pre">$</span><input class="in tn" value=${st.maxDailyLoss} onInput=${e => set({ maxDailyLoss: +e.target.value || 0 })}/></div><//>
      <${Field} label="Daily profit goal"><div class="inwrap"><span class="pre">$</span><input class="in tn" value=${st.dailyGoal} onInput=${e => set({ dailyGoal: +e.target.value || 0 })}/></div><//>
      <${Field} label="Max trades per day"><input class="in tn" value=${st.maxTrades} onInput=${e => set({ maxTrades: +e.target.value || 0 })}/><//>
      <${Field} label="Stop after consecutive losses"><input class="in tn" value=${st.maxConsecLosses} onInput=${e => set({ maxConsecLosses: +e.target.value || 0 })}/><//></div>`}
    ${tab === 'instr' && html`<div class="scroll-x"><table class="tbl"><thead><tr><th>Symbol</th><th>Name</th><th class="r">$ / point</th><th class="r">Fees / contract (round trip)</th></tr></thead><tbody>${Object.entries(INSTR).map(([k, v]) => html`<tr key=${k}><td><b>${k}</b></td><td class="mut">${v.name}</td><td class="r">${v.pv}</td><td class="r"><input class="in tn" style=${{ width: '90px', textAlign: 'right' }} value=${st.commissions?.[k] ?? v.com} onInput=${e => set({ commissions: { ...st.commissions, [k]: isNum(e.target.value) ? +e.target.value : v.com } })}/></td></tr>`)}</tbody></table></div>`}
    ${tab === 'ai' && html`<${AISettings}/>`}
    ${tab === 'data' && html`<div class="col" style=${{ gap: '14px' }}>
      ${store.backend === 'supabase' && html`<div class="card tight row"><${I} n="user"/><div style=${{ flex: 1 }}><b>${store.email || 'Signed in'}</b><div class="mut" style=${{ fontSize: '11px' }}>Sign in with this account on any device to see the same journal.</div></div><button class="btn btn-g sm" onClick=${() => store.signOut()}>Sign out</button></div>`}
      ${store.backend === 'supabase' && html`<div class="card tight row"><${I} n="link"/><div style=${{ flex: 1 }}><b>Set up another device</b><div class="mut" style=${{ fontSize: '11px' }}>Copy this link and open it on your phone or laptop. It connects that device to your database, then you sign in.</div></div><button class="btn btn-g sm" onClick=${async () => { const l = setupLink(); try { await navigator.clipboard.writeText(l); toast('Setup link copied') } catch (e) { prompt && toast('Copy failed') } }}>Copy link</button></div>`}
      <div class="card tight row"><span class=${'dot ' + (store.mode === 'cloud' ? 'ok' : 'loc')}></span><div><b>${store.mode === 'cloud' ? 'Synced across your devices' : 'Saved in this browser only'}</b><div class="mut" style=${{ fontSize: '11px' }}>${store.mode === 'cloud' ? 'Private to you. Every change shows up on your other devices within seconds.' : 'Use your Compound app to sync across devices.'}</div></div></div>
      <div class="row"><button class="btn btn-g" onClick=${exportJSON}><${I} n="download"/>Back up everything</button><label class="btn btn-g"><${I} n="upload"/>Restore backup<input type="file" accept=".json" hidden onChange=${e => e.target.files[0] && importJSON(e.target.files[0])}/></label><button class="btn btn-g" onClick=${exportCSV}><${I} n="download"/>Export trades CSV</button></div>
      <div class="divider"></div>
      <div class="row"><button class="btn btn-g" onClick=${() => { loadSample(); toast('Sample data added. Everything is marked as sample.') }}>Load sample data</button>${sampleN > 0 && html`<button class="btn btn-d" onClick=${() => { clearSample(); toast('Sample data removed') }}>Remove ${sampleN} sample items</button>`}</div>
      <p class="dim" style=${{ margin: 0, fontSize: '11px' }}>Sample data lets you see every chart filled in. It is tagged so one click removes it without touching your own trades.</p></div>`}
  <//>`;
}

/* ---------- sample data (clearly marked, removable) ---------- */
function loadSample() {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const acc = store.put('accounts', { id: 'sample-acc', sample: true, firm: 'lucid', plan: 'LucidFlex', size: 50000, type: 'eval', label: 'SAMPLE-50K', target: 3000, mll: 2000, dd: 'eod', lock: 100, dll: 1200, cons: 50, cost: 120, status: 'active', mode: 'live', created: Date.now() - 50 * 864e5 });
  const s1 = store.put('strategies', { id: 'sample-s1', sample: true, name: 'NY Open FVG continuation', color: '#5B8CFF', desc: 'Sample strategy. Trade with the 1H bias after a 15m FVG forms in the first hour.', tf: '1H / 15m / 1m', markets: 'MNQ', entry: ['1H bias clear', '15m FVG in bias direction', '1m MSS into the FVG'], invalid: 'Close through the FVG', minRR: 2, manage: 'Partial at 1R, runner to liquidity', checklist: [], setups: ['FVG', 'MSS / CHoCH'] });
  const s2 = store.put('strategies', { id: 'sample-s2', sample: true, name: 'London sweep reversal', color: '#F3B43F', desc: 'Sample strategy. Fade the London high or low sweep at NY open.', tf: '15m / 1m', markets: 'MNQ', entry: ['London high/low swept', 'SMT with ES', 'iFVG confirms'], invalid: 'New extreme after entry', minRR: 2.5, manage: 'Stop to BE at 1R', checklist: [], setups: ['Liquidity sweep', 'Inverse FVG', 'SMT divergence'] });
  const today = new Date(); let d = addDays(today, -42); let price = 24100;
  const mist = DEFAULT_SETTINGS.mistakes, emo = DEFAULT_SETTINGS.emotions;
  while (d < today) {
    if (d.getDay() > 0 && d.getDay() < 6) {
      const n = 1 + Math.floor(rnd() * 3);
      for (let i = 0; i < n; i++) {
        const st = rnd() < .55 ? s1 : s2; const side = rnd() < .58 ? 'long' : 'short'; const qty = rnd() < .7 ? 2 : 3;
        const h = 9 + Math.floor(rnd() * 3), m = Math.floor(rnd() * 60);
        const t0 = new Date(d); t0.setHours(h, m, 0, 0); t0.setTime(t0.getTime() + Math.round(h - Math.floor(nyHM(t0))) * 36e5);
        const stopPts = 10 + Math.round(rnd() * 14); const entry = Math.round((price + (rnd() - .5) * 120) * 4) / 4;
        const good = rnd() < (st === s1 ? .56 : .47); const broke = rnd() < .22;
        const outR = good ? 1 + rnd() * 2.4 : -(broke ? 1 + rnd() * .8 : .3 + rnd() * .7);
        const dir = side === 'long' ? 1 : -1; const exit = Math.round((entry + dir * outR * stopPts) * 4) / 4;
        const hold = 4 + Math.floor(rnd() * (good ? 55 : 25));
        const g = broke ? (rnd() < .5 ? 'C' : 'D') : good ? (rnd() < .3 ? 'A+' : 'A') : (rnd() < .6 ? 'B' : 'A');
        store.put('trades', { id: 'sample-t' + uid(), sample: true, symbol: 'MNQ', side, qty, entry, exit, stop: entry - dir * stopPts, target: entry + dir * stopPts * (st.minRR || 2), t: localISO(t0), tx: localISO(new Date(t0.getTime() + hold * 60000)), account: acc.id, strategy: st.id, setups: st.setups.slice(0, 1 + Math.floor(rnd() * 2)), grade: g, rules: !broke, mistakes: broke ? [mist[Math.floor(rnd() * mist.length)]] : [], emoBefore: [emo[Math.floor(rnd() * (broke ? 12 : 4))]], emoAfter: [emo[Math.floor(rnd() * 6)]], conf: 2 + Math.floor(rnd() * 4), notes: good ? 'Sample: waited for the displacement, entered on the retrace into the gap.' : 'Sample: entry was early; no confirmation on the 1m.', mode: 'live', created: t0.getTime() });
        price += (rnd() - .48) * 60;
      }
      const k = dayKey(d); if (rnd() < .7) store.put('days', { id: k, sample: true, plan: { bias: rnd() < .6 ? 'bull' : 'bear', levels: 'Sample levels: PDH, PDL, NY midnight open', focus: 'Wait for displacement' }, review: rnd() < .8 ? { text: 'Sample review: patient on the first trade, rushed the second.', mood: 3 + Math.floor(rnd() * 2), rating: 2 + Math.floor(rnd() * 3), plan: rnd() < .7 } : null, study: Math.floor(rnd() * 50) });
    }
    d = addDays(d, 1);
  }
  store.put('payouts', { id: 'sample-p1', sample: true, account: acc.id, amount: 1250, d: dayKey(addDays(today, -12)), status: 'paid', note: 'Sample payout' });
}
function clearSample() { for (const c of COLLS) for (const o of Object.values(store.s[c])) if (o.sample) store.del(c, o.id) }

function AISettings() {
  const [k, setK] = useState(aiKey()); const [m, setM] = useState(LS.get('compound.aimodel', '')); const [show, setShow] = useState(false); const [st, setSt] = useState('');
  const test = async () => { LS.set('compound.aikey', k.trim()); setSt('Testing…'); try { const r = await store.caps.sample('Reply with exactly: ready', { modelTier: 'quick' }); setSt('Working. The coach is ready.'); } catch (e) { setSt(e.message || 'That key did not work.') } };
  return html`<div class="col" style=${{ gap: '14px' }}>
    <p class="mut" style=${{ margin: 0, fontSize: '12px' }}>Outside Claude, the coach calls Claude through your own Anthropic API key. Create one at console.anthropic.com → API keys. It is stored only on this device and sent only to Anthropic. Usage is billed to your API account.</p>
    <${Field} label="Anthropic API key"><div class="row" style=${{ flexWrap: 'nowrap' }}><input id="ai-key" class="in mono" type=${show ? 'text' : 'password'} placeholder="sk-ant-…" value=${k} onInput=${e => setK(e.target.value)} autocomplete="off"/><button class="btn btn-g sm" onClick=${() => setShow(!show)}>${show ? 'Hide' : 'Show'}</button></div><//>
    <${Field} label="Model" hint="Deep think in the coach always uses Opus."><select class="sel" value=${m} onChange=${e => { setM(e.target.value); LS.set('compound.aimodel', e.target.value) }}><option value="">Automatic (Sonnet, Opus for deep work)</option><option value="claude-sonnet-5-5">Claude Sonnet 5.5</option><option value="claude-opus-5-5">Claude Opus 5.5</option><option value="claude-haiku-5-5">Claude Haiku 5.5 (fastest, cheapest)</option></select><//>
    <div class="row"><button class="btn btn-w" onClick=${test}>Save & test</button>${k && html`<button class="btn btn-t" onClick=${() => { LS.del('compound.aikey'); setK(''); setSt('Key removed from this device.') }}>Remove key</button>`}<span class="mut" style=${{ fontSize: '11.5px' }}>${st}</span></div></div>`;
}

/* delete a prop account: optionally with its trades; keeps copy-trade groups consistent */
function deleteAccount(S, id, withTrades) {
  const mine = Object.values(S.trades).filter(t => t.account === id);
  if (withTrades) {
    for (const t of mine) {
      if (t.group && t.lead) { const next = Object.values(S.trades).find(x => x.group === t.group && x.id !== t.id && x.account !== id); if (next) store.put('trades', { ...next, lead: true, role: 'main', copyOf: undefined }) }
      store.del('trades', t.id);
    }
    for (const g of new Set(mine.map(t => t.group).filter(Boolean))) { const left = Object.values(store.s.trades).filter(x => x.group === g); if (left.length === 1) store.put('trades', { ...left[0], group: undefined, lead: true, role: undefined, copyOf: undefined }) }
    Object.values(S.payouts).filter(p => p.account === id).forEach(p => store.del('payouts', p.id));
  } else mine.forEach(t => store.put('trades', { ...t, account: '' }));
  Object.values(S.adjust).filter(x => x.account === id).forEach(x => store.del('adjust', x.id));
  if (S.settings.copySet?.main === id || (S.settings.copySet?.copies || []).includes(id)) store.setSettings({ copySet: { ...S.settings.copySet, main: S.settings.copySet.main === id ? '' : S.settings.copySet.main, copies: (S.settings.copySet.copies || []).filter(c => c !== id) } });
  store.del('accounts', id);
  try { const v = LS.get('compound.accts', []); if (Array.isArray(v) && v.includes(id)) { LS.set('compound.accts', v.filter(x => x !== id)); store.emit() } } catch (e) { }
}
function DeleteAccount({ id, after, onClose }) {
  const S = store.s; const a = S.accounts[id]; const [mode, setMode] = useState('keep'); const [txt, setTxt] = useState('');
  if (!a) return null;
  const n = Object.values(S.trades).filter(t => t.account === id).length; const np = Object.values(S.payouts).filter(p => p.account === id).length;
  const ok = mode === 'keep' || txt.trim().toUpperCase() === 'DELETE';
  return html`<${Modal} title="Delete account" icon=${html`<${I} n="trash"/>`} onClose=${onClose} foot=${html`<button class="btn btn-g" onClick=${onClose}>Cancel</button><button class="btn btn-d" disabled=${!ok} onClick=${() => { deleteAccount(store.s, id, mode === 'all'); toast(mode === 'all' ? `Deleted ${a.label} and ${n} trades` : `Deleted ${a.label}. Its trades are kept.`); onClose(); after && after() }}><${I} n="trash"/>Delete account</button>`}>
    <div class="row" style=${{ gap: '12px', flexWrap: 'nowrap' }}><${FirmLogo} id=${a.firm} s=${42}/><div><b style=${{ fontSize: '14px' }}>${a.label}</b><div class="mut" style=${{ fontSize: '11.5px' }}>${firmById(a.firm).name} · $${(+a.size || 0).toLocaleString()} · ${n} trades${np ? ' · ' + np + ' payouts' : ''}</div></div></div>
    <div class="col" style=${{ gap: '8px' }}>
      <button class=${'copytog' + (mode === 'keep' ? ' on' : '')} onClick=${() => setMode('keep')}><span class="sw"><i></i></span><span style=${{ flex: 1, textAlign: 'left' }}><b>Delete the account, keep its trades</b><span class="mut" style=${{ display: 'block', fontSize: '10.5px' }}>Trades stay in your journal and stats with no account. Payouts are kept.</span></span></button>
      <button class=${'copytog' + (mode === 'all' ? ' on' : '')} style=${mode === 'all' ? { borderColor: 'var(--neg)', background: 'var(--negs)', boxShadow: '0 0 0 3px var(--negs)' } : null} onClick=${() => setMode('all')}><span class="sw" style=${mode === 'all' ? { background: 'var(--neg)' } : null}><i></i></span><span style=${{ flex: 1, textAlign: 'left' }}><b>Delete the account and everything in it</b><span class="mut" style=${{ display: 'block', fontSize: '10.5px' }}>Removes its ${n} trades${np ? ' and ' + np + ' payouts' : ''} from every stat. Copy trades on other accounts are kept.</span></span></button>
    </div>
    ${mode === 'all' && html`<${Field} label="Type DELETE to confirm"><input id="del-confirm" class="in mono" value=${txt} onInput=${e => setTxt(e.target.value)} placeholder="DELETE" autocomplete="off"/><//>`}
    <p class="dim" style=${{ margin: 0, fontSize: '11px' }}>Not finished with it? Use Mark blown or Closed instead to move it to the archive and keep its history.</p>
  <//>`;
}
