/* ================= Compound · shell ================= */
const VIEWS = [
  ['dashboard', 'Dashboard', 'grid'], ['journal', 'Journal', 'book'], ['showcase', 'Showcase', 'star'], ['strategy', 'Strategy', 'target'], ['study', 'Study', 'column'],
  '|',
  ['chart', 'Chart', 'candle'], ['analytics', 'Analytics', 'bars'], ['propfirm', 'Propfirm', 'building'], ['ai', 'AI', 'spark'], ['progress', 'Progress', 'trophy'], ['rewind', 'Rewind', 'rewind'], ['intel', 'Intel', 'globe'], ['quarters', 'Quarters', 'quarter'], ['backtest', 'Backtest', 'replay'],
];

function Desk({ C, onPick }) {
  const { S, D } = C; const { all } = useMemo(() => computeTrades(S, { mode: 'all', dedupe: false }), [store.v]);
  const accs = Object.values(S.accounts).filter(a => a.status === 'active').sort((a, b) => (a.created || 0) - (b.created || 0));
  const st = S.settings; const today = D.ts.filter(t => dayKey(t.t) === todayKey()); const tp = sum(today, t => t.pnl);
  const used = Math.max(0, -tp); const lim = st.maxDailyLoss || 0; const usedPct = lim ? clamp(used / lim * 100) : 0;
  let cl = 0; for (const t of [...today].sort((a, b) => tTime(b) - tTime(a))) { if (t.pnl < 0) cl++; else break }
  const warn = (lim && used >= lim * .75) || (st.maxTrades && today.length >= st.maxTrades) || (st.maxConsecLosses && cl >= st.maxConsecLosses);
  return html`<aside class="desk" aria-label="Accounts">
    <div class="rhead"><span class="lbl" style=${{ color: 'var(--fg2)', letterSpacing: '.2em' }}>Desk</span><button class="ib" onClick=${C.toggleDesk} aria-label="Collapse"><${I} n="dleft" s=${14}/></button></div>
    <div class="row" style=${{ padding: '4px 2px 10px' }}><span class="lbl">Accounts</span><span class="sp"></span><span class="dim" style=${{ fontSize: '10.5px' }}>${accs.length} · Open</span></div>
    <div class="col" style=${{ gap: '8px', overflow: 'auto', flex: 1, minHeight: 0, paddingBottom: '10px' }}>
      ${accs.map(a => { const s = acctState(a, all, Object.values(S.adjust).filter(x => x.account === a.id)); const on = (C.F.accounts || []).includes(a.id); const lp = a.mll ? clamp(s.left / (+a.mll) * 100) : 100;
        return html`<button key=${a.id} class=${'acct' + (on ? ' on' : '')} onClick=${() => onPick(a.id)} title=${on ? 'Click to remove from the view' : 'Click to view this account (add more to combine)'}>
          <div class="row" style=${{ flexWrap: 'nowrap', gap: '8px' }}><${FirmLogo} id=${a.firm} s=${20}/><b style=${{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>${a.label}</b><span class=${'tn ' + cls(s.today)} style=${{ fontSize: '10.5px', fontWeight: 700 }}>${s.today ? moneyK(s.today, { sign: true }) : '—'}</span></div>
          <div class="prog"><i style=${{ width: lp + '%', background: lp < 30 ? 'var(--neg)' : lp < 60 ? 'var(--warn)' : 'var(--acc)' }}></i></div>
          <div class="kv"><span>${a.type === 'eval' ? 'EVAL' : a.type === 'funded' ? 'FUNDED' : 'LIVE'}</span><b>${money(s.left, { dec: 0 })} left</b></div>
          ${s.consLimit ? html`<div class="kv"><span>CONSISTENCY</span><b class=${s.consOk ? '' : 'neg'}>${s.consOk ? pct(s.consLimit, 0) + ' limit' : pct(s.consUsed, 0) + ' · over'}</b></div>` : s.toGo != null ? html`<div class="kv"><span>TARGET</span><b>${money(s.toGo, { dec: 0 })} to go</b></div>` : null}
        </button>` })}
      <button class="acct" style=${{ borderStyle: 'dashed', alignItems: 'center', color: 'var(--mut)', flexDirection: 'row', justifyContent: 'center' }} onClick=${() => UI.open('account')}><${I} n="plus" s=${14}/>Add account</button>
    </div>
    <div style=${{ borderTop: '1px solid var(--line)', paddingTop: '12px' }}>
      <div class="row"><span class="lbl" style=${{ color: warn ? 'var(--neg)' : undefined }}>Guardrails</span><span class="sp"></span><span class="tn" style=${{ fontSize: '11px', fontWeight: 700 }}>${money(tp, { dec: 0 })} / -${money(lim, { dec: 0 }).replace('$', '$')}</span></div>
      <div class="prog" style=${{ margin: '10px 0' }}><i style=${{ width: usedPct + '%', background: usedPct > 75 ? 'var(--neg)' : usedPct > 40 ? 'var(--warn)' : 'var(--pos)' }}></i></div>
      <div class="row" style=${{ fontSize: '11px' }}><span class=${warn ? 'neg' : 'mut'}>${warn ? (cl >= st.maxConsecLosses ? `${cl} losses in a row. Walk away.` : today.length >= st.maxTrades ? `Trade cap hit (${today.length}/${st.maxTrades}). Done for today.` : 'Close to your daily max loss.') : today.length ? `${today.length}/${st.maxTrades} trades today` : 'No loss today.'}</span><span class="sp"></span><button class="ib" onClick=${() => UI.open('settings', { tab: 'guard' })} aria-label="Edit guardrails"><${I} n="sliders" s=${14}/></button></div>
      <div style=${{ marginTop: '10px' }}><${Seg} v=${C.F.mode} set=${C.setMode} opts=${[['live', 'Live money'], ['paper', 'Paper money']]}/></div>
    </div></aside>`;
}

function Rail({ C }) {
  const { S, D } = C; const k = todayKey(); const day = S.days[k] || { id: k }; const st = S.settings;
  const [cl, setCl] = useState(LS.get('compound.rail', {})); const tog = x => { const n = { ...cl, [x]: !cl[x] }; setCl(n); LS.set('compound.rail', n) };
  const checks = day.checks || {}; const done = st.checklist.filter((_, i) => checks[i]).length;
  const today = D.ts.filter(t => dayKey(t.t) === k); const kept = today.filter(t => t.rules === true).length;
  const [, tick] = useState(0); useEffect(() => { if (!day.session?.start || day.session.end) return; const i = setInterval(() => tick(x => x + 1), 1000); return () => clearInterval(i) }, [day.session?.start, day.session?.end]);
  const sess = day.session; const elapsed = sess?.start ? ((sess.end || Date.now()) - sess.start) / 60000 : 0;
  const Sec = ({ id, title, right, children }) => html`<div class="sec"><div class=${'sech' + (cl[id] ? ' closed' : '')} onClick=${() => tog(id)}><${I} n="down" c="chev"/><span class="lbl">${title}</span><span onClick=${e => e.stopPropagation()}>${right}</span></div>${!cl[id] && children}</div>`;
  return html`<aside class="rail" aria-label="Today">
    <div class="rhead"><button class="ib" onClick=${C.toggleRail} aria-label="Collapse"><${I} n="dright" s=${14}/></button><b class="tn" style=${{ fontSize: '13px', letterSpacing: '.04em' }}>${pad(new Date().getMonth() + 1)}/${pad(new Date().getDate())}</b></div>
    <${Sec} id="plan" title="The plan" right=${html`<button class="lnk" onClick=${() => UI.open('plan', { day: k })}>${day.plan ? 'Edit' : 'Write'}</button>`}>
      ${day.plan ? html`<button class="card tight" style=${{ textAlign: 'left', width: '100%', fontSize: '11.5px', display: 'flex', flexDirection: 'column', gap: '6px' }} onClick=${() => UI.open('plan', { day: k })}>
        ${day.plan.bias && html`<span class=${'chip ' + (day.plan.bias === 'bull' ? 'pos' : day.plan.bias === 'bear' ? 'neg' : '')} style=${{ alignSelf: 'flex-start' }}>${({ bull: 'Bullish', bear: 'Bearish', neutral: 'Neutral', wait: 'Wait for it' })[day.plan.bias]}</span>`}
        ${day.plan.focus && html`<b>${day.plan.focus}</b>`}${planLevels(day.plan).length > 0 && html`<span class="mut mdtx" style=${{ fontSize: '11px', fontFamily: 'var(--mono)' }}>${levelsText(day.plan)}</span>`}${day.plan.rule && html`<span class="dim">Rule: ${day.plan.rule}</span>`}${day.plan.news && html`<span class="dim">News: ${day.plan.news}</span>`}</button>`
        : html`<button class="card tight dim" style=${{ width: '100%', fontSize: '11.5px', textAlign: 'center', borderStyle: 'dashed' }} onClick=${() => UI.open('plan', { day: k })}>No pre-market plan yet</button>`}<//>
    <${Sec} id="check" title="Checklist" right=${html`<span class="row" style=${{ gap: '4px' }}><span class="dim tn" style=${{ fontSize: '10.5px' }}>${done}/${st.checklist.length}</span><button class="ib" style=${{ width: '24px', height: '24px' }} onClick=${() => UI.open('settings', { tab: 'journal' })} aria-label="Edit checklist"><${I} n="edit" s=${12}/></button></span>`}>
      ${st.checklist.map((c, i) => html`<button key=${i} class=${'chk' + (checks[i] ? ' on' : '')} onClick=${() => store.put('days', { ...day, id: k, checks: { ...checks, [i]: !checks[i] } })}><span class="bx">${checks[i] && html`<${I} n="check" w=${3}/>`}</span><span>${c}</span></button>`)}
      ${done === st.checklist.length && st.checklist.length > 0 && html`<div class="chip pos" style=${{ marginTop: '6px' }}>Cleared to trade</div>`}<//>
    <${Sec} id="mind" title="Your mind today"><${MindToday} S=${S} D=${D}/><//>
    <${Sec} id="mkt" title="Markets"><${MarketClock} compact/><//>
    <${Sec} id="news" title="News today" right=${html`<button class="lnk" onClick=${() => { LS.set('compound.gitab', 'cal'); C.go('intel') }}>All</button>`}><${NewsMini}/><//>
    <${Sec} id="sess" title="Session" right=${sess?.start && !sess.end ? html`<span class="chip pos tn">● ${fmtDur(elapsed)}</span>` : null}>
      <div class="row" style=${{ alignItems: 'baseline' }}><span class="tn" style=${{ fontSize: '23px', fontWeight: 800, letterSpacing: '-.03em' }}>${sess?.start ? fmtDur(elapsed) : '—'}</span><span class="sp"></span>
        ${!sess?.start || sess.end ? html`<button class="btn btn-g xs" onClick=${() => store.put('days', { ...day, id: k, session: { start: Date.now() } })}><${I} n="play" s=${12}/>${sess?.end ? 'Restart' : 'Start'}</button>` : html`<button class="btn btn-g xs" onClick=${() => store.put('days', { ...day, id: k, session: { ...sess, end: Date.now() } })}><${I} n="stop" s=${12}/>End</button>`}</div>
      <div class="kv" style=${{ marginTop: '8px' }}><span>Rules kept</span><b>${today.length ? `${kept}/${today.length}` : '—'}</b></div>
      <div class="kv" style=${{ marginTop: '4px' }}><span>Today</span><b class=${cls(sum(today, t => t.pnl))}>${today.length ? money(sum(today, t => t.pnl), { sign: true, dec: 0 }) : '—'}</b></div><//>
    <${Sec} id="recent" title="Recent trades" right=${html`<button class="lnk" onClick=${() => C.go('journal')}>All</button>`}>
      ${D.ts.length ? D.ts.slice(0, 6).map(t => html`<button key=${t.id} class="row" style=${{ width: '100%', padding: '7px 0', flexWrap: 'nowrap', gap: '8px', fontSize: '11.5px' }} onClick=${() => UI.open('detail', { id: t.id, list: D.ts.slice(0, 30).map(x => x.id) })}><span class=${'dot ' + (t.pnl >= 0 ? 'ok' : '')} style=${{ background: t.pnl >= 0 ? 'var(--pos)' : 'var(--neg)', boxShadow: 'none' }}></span><b>${t.symbol}</b><span class="dim tn">${fmtDate(t.t)}</span><span class="sp"></span><${Money} v=${t.pnl}/></button>`) : html`<div class="dim" style=${{ fontSize: '11.5px' }}>Nothing logged yet.</div>`}<//>
  </aside>`;
}

function App() {
  const S = useStore(); useViewport();
  const hv = () => { const h = location.hash.slice(1); return VIEWS.find(v => v[0] === h) || h === 'flex' ? h : null };
  const [view, setView] = useState(() => hv() || LS.get('compound.view', 'dashboard'));
  const [params, setParams] = useState(null);
  const [modals, setModals] = useState([]);
  const [mode, setModeS] = useState(LS.get('compound.mode', 'live'));
  const [accts, setAcctsS] = useState(() => { const v = LS.get('compound.accts', null); if (Array.isArray(v)) return v; const o = LS.get('compound.acct', 'all'); return o && o !== 'all' ? [o] : [] });
  const [am, setAm] = useState(false);
  const [, setHideV] = useState(UIS.hide);
  const [lc, setLc] = useState(LS.get('compound.ldc', false)); const [rc, setRc] = useState(LS.get('compound.rdc', false));
  const [lo, setLo] = useState(false); const [ro, setRo] = useState(false);
  const mainRef = useRef();
  useLayoutEffect(() => applySkin(S.settings), [S.settings.theme, S.settings.accent, S.settings.skin, S.settings.otheme, S.settings.oacc]);
  useLayoutEffect(() => applyGlass(S.settings), [S.settings.glass, S.settings.glassT, S.settings.bgImg, S.settings.skin]);
  useEffect(() => { if (store.mode !== 'cloud' && store.mode !== 'local') return; if ((S.settings.themeV || 0) < 3) store.setSettings({ themeV: 4, accent: 'cobalt', skin: 'orbita', otheme: 'pitch' }); else if (S.settings.themeV < 4) store.setSettings({ themeV: 4, skin: 'orbita', otheme: 'pitch' }) }, [store.mode, S.settings.themeV]);
  useEffect(() => { if (store.mode !== 'cloud' && store.mode !== 'local') return; if (store.mode === 'cloud' && !(store.ready.root && store.ready.accounts && store.ready.trades)) return; if ((S.settings.cfdV || 0) < 2 && Object.keys(S.accounts).length) { const n = migrateCfdPV(S); if (n) toast(`Fixed NAS100 P&L on ${n} CFD trade${n > 1 ? 's' : ''} ($10 per point per lot)`) } }, [store.mode, S.settings.cfdV, Object.keys(S.accounts).length, store.ready.trades]);
  const go = (v, p) => { setView(v); setParams(p ? { ...p, _: Date.now() } : null); LS.set('compound.view', v); setModals([]); setLo(false); setRo(false); if (mainRef.current) mainRef.current.scrollTop = 0 };
  UI.go = go;
  UI.open = (kind, props = {}) => setModals(m => [...m.filter(x => !(kind === 'detail' && x.kind === 'detail')), { kind, props, id: uid() }]);
  UI.close = () => setModals(m => m.slice(0, -1));
  UI.confirm = p => UI.open('confirm', p);
  const setMode = v => { setModeS(v); LS.set('compound.mode', v) }; const setAccts = v => { setAcctsS(v); LS.set('compound.accts', v) };
  const togAcct = id => { const cur = accts.filter(x => S.accounts[x]); setAccts(cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id]) };
  const toggleHide = () => { UIS.hide = !UIS.hide; LS.set('compound.hide', UIS.hide); setHideV(UIS.hide); store.emit() };
  const validA = accts.filter(id => S.accounts[id]);
  const F = { mode, accounts: validA, account: validA.length === 1 ? validA[0] : 'all' };
  const D = useMemo(() => computeTrades(S, F), [store.v, F.mode, validA.join(',')]);
  const C = { S, D, F, go, setMode, toggleHide, toggleDesk: () => { if (deskNarrow()) setLo(false); else { setLc(!lc); LS.set('compound.ldc', !lc) } }, toggleRail: () => { if (railNarrow()) setRo(false); else { setRc(!rc); LS.set('compound.rdc', !rc) } } };
  useEffect(() => {
    const k = e => { if (e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return; if (e.metaKey || e.ctrlKey || e.altKey) return; if (modals.length) return;
      if (e.key === 'n') { e.preventDefault(); UI.open('trade', { mode }) } else if (e.key === 'q') { e.preventDefault(); UI.open('quick', { mode }) } else if (e.key === '/') { e.preventDefault(); go('journal'); setTimeout(() => document.getElementById('tsearch')?.focus(), 80) } else if (e.key === 'h') toggleHide(); else if (/^[1-9]$/.test(e.key)) { const v = VIEWS.filter(x => x !== '|')[+e.key - 1]; v && go(v[0]) } };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [modals.length, mode]);
  const scope = scopeLabel(S, F);
  const V = { flex: Flex, dashboard: Dashboard, journal: Journal, showcase: Showcase, strategy: Strategy, study: Study, chart: ChartPage, analytics: Analytics, propfirm: Propfirm, ai: AIPage, progress: Progress, rewind: Rewind, news: GlobalIntel, intel: GlobalIntel, quarters: Quarters, backtest: Backtest, flex: Flex }[view] || Dashboard;
  const tabs = VIEWS.filter(v => v !== '|');
  const sync = store.mode === 'cloud' ? (store.syncErr ? ['wait', 'Reconnecting…'] : ['ok', 'Synced across devices' + (store.lastSync ? ' · ' + fmtTime(store.lastSync) : '')]) : store.mode === 'local' ? ['loc', 'This browser only · not syncing'] : ['wait', 'Connecting…'];
  const full = view === 'ai'; const wide = view === 'chart' && LIVE_OK && LS.get('compound.chartmode', 'live') === 'live';
  if (store.mode === 'login') return html`<${Login}/><${Toasts}/>`;
  if (store.mode === 'setup') return html`<${Setup}/><${Toasts}/>`;
  return html`${S.settings.glass !== false && html`<div class="bgimg" aria-hidden="true"><i></i></div>`}<div class=${'shell' + (lc ? ' ldc' : '') + (rc || full || wide ? ' rdc' : '') + (lo ? ' ldo' : '') + (ro ? ' rdo' : '') + (full || wide ? ' ldc' : '')}>
    <header class="top">
      <div class="l"><button class="ib" style=${{ display: lc || deskNarrow() || full ? 'grid' : 'none' }} onClick=${() => { if (deskNarrow()) setLo(!lo); else { setLc(false); LS.set('compound.ldc', false) } }} aria-label="Accounts"><${I} n="dright" s=${14}/></button>
        <button class="mark" onClick=${() => go('dashboard')} aria-label="Compound home"><${Mark} s=${26}/><span class="wm mob-only" style=${{ fontSize: '15px' }}>Compound</span></button>
        <div style=${{ position: 'relative' }}><button class=${'pill' + (validA.length ? ' hot' : '')} onClick=${() => setAm(!am)} title="Choose which accounts everything shows"><${I} n="layers" s=${13}/><b>${scope}</b><${I} n="down" s=${12}/></button>
          <${AcctMenu} open=${am} onClose=${() => setAm(false)} S=${S} sel=${validA} setSel=${setAccts} tog=${togAcct}/></div>${F.mode === 'paper' && html`<span class="pill" style=${{ color: 'var(--gold)' }}>Paper</span>`}</div>
      <nav class="nav" aria-label="Sections">${VIEWS.map((v, i) => v === '|' ? html`<button key="wm" class="wmc mark" onClick=${() => go('dashboard')}><span class="wm" style=${{ textAlign: 'center' }}>Compound<small>${F.mode === 'paper' ? 'Paper money' : 'Live money'}</small></span></button>` : html`<button key=${v[0]} class=${'tab' + (view === v[0] ? ' on' : '')} onClick=${() => go(v[0])} title=${v[1] + ' (' + (tabs.indexOf(v) + 1) + ')'}><${I} n=${v[2]}/><span class="t">${v[1]}</span></button>`)}</nav>
      <div class="r"><button class="ib mob-only" onClick=${() => toast(sync[1])} aria-label=${sync[1]} title=${sync[1]}><span class=${'dot ' + sync[0]}></span></button><button class=${'ib flexbtn' + (view === 'flex' ? ' on' : '')} onClick=${() => go('flex')} title="Flex your results" aria-label="Flex"><span class="flexd">$</span></button><button class="ib hide-m" onClick=${toggleHide} title="Hide P&L (h)"><${I} n=${UIS.hide ? 'eyeoff' : 'eye'}/></button>
        <button class="ib hide-m" onClick=${() => UI.open('risk')} title="Risk calculator"><${I} n="calc"/></button>
        <button class=${'ib hide-m' + (MUSIC.on ? ' on' : '')} onClick=${() => MUSIC.set({ open: !MUSIC.open })} title="Focus music"><${I} n="headphones"/></button>
        <button class="ib" onClick=${() => UI.open('quick', { mode })} title="Quick log (q)"><${I} n="bolt"/></button>
        <button class="ib" onClick=${() => UI.open('settings')} title="Settings"><${I} n="palette"/></button>
        <button class="ib" style=${{ display: rc || railNarrow() || full ? 'grid' : 'none' }} onClick=${() => { if (railNarrow()) setRo(!ro); else { setRc(false); LS.set('compound.rdc', false) } }} aria-label="Today panel"><${I} n="cal"/></button>
        <span class="ava hide-m">${(S.settings.name || 'V')[0]}</span></div>
    </header>
    ${!full && !wide && html`<${Desk} C=${C} onPick=${id => togAcct(id)}/>`}
    <main class=${'main' + (full ? ' mainfull' : '')} ref=${mainRef} style=${full ? { overflow: 'hidden', display: 'flex', flexDirection: 'column' } : null}>
      ${store.mode === 'local' && html`<div class="card tight row" style=${{ margin: '14px 30px 0', borderColor: 'var(--warn)' }}><span class="dot wait"></span><span style=${{ flex: 1, fontSize: '12px' }}>Not syncing. This copy saves to this browser only. Use your Compound app (home-screen / taskbar icon) so trades show up on every device.</span></div>`}
      ${store.localPending && html`<div class="card tight row" style=${{ margin: '14px 30px 0', borderColor: 'var(--accg)' }}><${I} n="refresh"/><span style=${{ flex: 1 }}>You have journal data saved in this browser from before sync was on.</span><button class="btn btn-w sm" onClick=${() => store.migrateLocal()}>Move it into my synced journal</button><button class="btn btn-t sm" onClick=${() => store.dismissLocal()}>Not now</button></div>`}
      <${V} C=${C} params=${params}/></main>
    ${!full && !wide && html`<${Rail} C=${C}/>`}
    <footer class="foot"><span class="sync"><span class=${'dot ' + sync[0]}></span>${sync[1]}</span><span class="dim hide-m">n new trade · q quick log · / search · h hide P&L · 1–9 pages</span>
      <span class="mid"><a class="dim hide-m" href="https://www.tradingview.com/" target="_blank" rel="noopener" style=${{ fontSize: '10px', textDecoration: 'none' }}>Charts by TradingView</a></span><button class="btn btn-t xs" onClick=${() => UI.open('import', { mode })}><${I} n="upload" s=${13}/>Import</button><button class="btn btn-t xs" onClick=${() => UI.open('settings', { tab: 'data' })}><${I} n="download" s=${13}/>Backup</button></footer>
    <${PillNav} view=${view} go=${go} tabs=${tabs} mode=${mode}/>
  </div>
  ${view !== 'ai' && view !== 'chart' && html`<button class="fab" onClick=${() => go('ai')} aria-label="Ask your coach" title="Ask your coach"><${Mark} s=${26}/></button>`}
  ${modals.map((m, i) => { const close = () => setModals(x => x.filter(y => y.id !== m.id)); const p = { ...m.props, onClose: close, key: m.id };
    switch (m.kind) {
      case 'trade': return html`<${TradeForm} ...${p} mode=${p.mode || mode}/>`; case 'quick': return html`<${QuickLog} ...${p} mode=${p.mode || mode}/>`;
      case 'detail': return html`<${TradeDetail} ...${p}/>`; case 'account': return html`<${AccountForm} ...${p}/>`; case 'payout': return html`<${PayoutForm} ...${p}/>`;
      case 'strategy': return html`<${StrategyForm} ...${p}/>`; case 'plan': return html`<${PlanForm} ...${p}/>`; case 'review': return html`<${ReviewForm} ...${p}/>`;
      case 'import': return html`<${ImportTrades} ...${p} mode=${p.mode || mode}/>`; case 'settings': return html`<${SettingsWrap} ...${p}/>`; case 'confirm': return html`<${Confirm} ...${p}/>`;
      case 'assign': return html`<${AssignTrades} ...${p}/>`; case 'delacct': return html`<${DeleteAccount} ...${p}/>`; case 'balance': return html`<${BalanceSync} ...${p}/>`; case 'blown': return html`<${BlownForm} ...${p}/>`; case 'acct': return html`<${AccountDetail} ...${p}/>`; case 'risk': return html`<${RiskCalc} ...${p}/>`; case 'fund': return html`<${FundForm} ...${p}/>`; case 'rewind': return html`<${RewindPlayer} ...${p}/>`; case 'cert': return html`<${CertModal} ...${p}/>`; case 'tcard': return html`<${TradeCardModal} ...${p}/>`; case 'day': return html`<${DaySheet} ...${p} C=${C} days=${byDay(D.ts)}/>`; default: return null;
    } })}
  <${MusicDock}/><${Toasts}/><${Tip}/>`;
}
function SettingsWrap(p) { return html`<${Settings} ...${p}/>` }

store.boot();
render(html`<${App}/>`, document.getElementById('app'));
window.__compoundUp = true;

function AcctMenu({ open, onClose, S, sel, setSel, tog }) {
  const accs = Object.values(S.accounts).sort((a, b) => (a.status === 'active' ? 0 : 1) - (b.status === 'active' ? 0 : 1) || (a.created || 0) - (b.created || 0));
  const quick = (l, f) => { const ids = accs.filter(f).map(a => a.id); return ids.length ? html`<button class="chip" onClick=${() => setSel(ids)}>${l} · ${ids.length}</button>` : null };
  return html`<${Menu} open=${open} onClose=${onClose} style=${{ top: '36px', left: 0, width: 'min(320px,calc(100vw - 24px))', padding: '8px' }}>
    <button class=${!sel.length ? 'on' : ''} onClick=${() => setSel([])}><${I} n="layers"/><span style=${{ flex: 1 }}><b>All accounts</b><span class="dim" style=${{ display: 'block', fontSize: '10px' }}>Cumulative view of everything</span></span>${!sel.length && html`<${I} n="check"/>`}</button>
    <hr/>
    ${accs.length ? accs.map(a => { const on = sel.includes(a.id); return html`<button key=${a.id} class=${on ? 'on' : ''} onClick=${() => tog(a.id)}><span class=${'chk' + (on ? ' on' : '')} style=${{ width: 'auto', padding: 0 }}><span class="bx">${on && html`<${I} n="check" w=${3}/>`}</span></span><${FirmLogo} id=${a.firm} s=${20}/><span style=${{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>${a.label}</span><span class="dim" style=${{ fontSize: '9.5px' }}>${a.status === 'active' ? (a.type === 'eval' ? 'Eval' : a.type === 'funded' ? 'Funded' : 'Live') : a.status}</span></button>` }) : html`<div class="dim" style=${{ padding: '8px 10px', fontSize: '11.5px' }}>No accounts yet.</div>`}
    <hr/>
    <div class="row" style=${{ gap: '6px', padding: '4px 6px' }}>${quick('Evals', a => a.type === 'eval' && a.status === 'active')}${quick('Funded', a => a.type === 'funded' && a.status === 'active')}${quick('Active', a => a.status === 'active')}</div>
    <div class="row" style=${{ padding: '6px', justifyContent: 'space-between' }}><span class="dim" style=${{ fontSize: '10.5px' }}>${sel.length ? sel.length + ' selected' : 'Showing all'}</span><button class="btn btn-w xs" onClick=${onClose}>Done</button></div>
  <//>`;
}

/* standalone app: notice a newer build on GitHub Pages and switch to it.
   Reopening the app from the home screen does not reload it on iOS, so check whenever it comes back to the front. */
(function () {
  if (!window.COMPOUND_V || location.protocol === 'file:') return;
  let busy = false, pending = false, last = 0;
  const idle = () => !document.querySelector('.ov,.drw') && !(document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName));
  const go = v => { try { sessionStorage.setItem('compound.upd', v) } catch (e) { } try { navigator.serviceWorker?.getRegistration().then(r => r?.update()) } catch (e) { } location.reload() };
  const check = async (fromWake) => {
    if (busy || Date.now() - last < 15000) return; busy = true; last = Date.now();
    try {
      const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }); const j = await r.json();
      if (j.v && j.v !== window.COMPOUND_V) { let tried = null; try { tried = sessionStorage.getItem('compound.upd') } catch (e) { } if (fromWake && idle() && tried !== j.v) return go(j.v); if (!pending) { pending = true; toast('A new version of Compound is ready', { label: 'Update', fn: () => go(j.v) }) } }
    } catch (e) { } busy = false;
  };
  setTimeout(() => check(true), 3000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(true) });
  addEventListener('focus', () => check(true));
  setInterval(() => { if (document.visibilityState === 'visible') { pending = false; check(false) } }, 10 * 60000);
})();

/* ---------- bottom pill navigation (phone + tablet): a floating glass capsule with a sliding, stretching lens ---------- */
function PillNav({ view, go, tabs, mode }) {
  useViewport();
  const tablet = isTablet() && innerWidth > 760;
  const items = tablet ? tabs.map(v => v[0]) : ['dashboard', 'journal', 'analytics', 'propfirm', 'more'];
  const inMore = !items.includes(view);
  const active = inMore ? 'more' : view;
  const meta = k => k === 'more' ? (inMore && view !== 'more' ? [view, (tabs.find(t => t[0] === view) || [0, view === 'flex' ? 'Flex' : 'More'])[1], (tabs.find(t => t[0] === view) || [0, 0, 'dots'])[2]] : ['more', 'More', 'dots']) : tabs.find(t => t[0] === k);
  const wrap = useRef(); const btns = useRef({}); const [lens, setLens] = useState(null); const [drag, setDrag] = useState(null); const [stretch, setStretch] = useState(false); const [sheet, setSheet] = useState(false);
  const place = k => { const b = btns.current[k], w = wrap.current; if (!b || !w) return null; return { x: b.offsetLeft, w: b.offsetWidth } };
  useLayoutEffect(() => { const p = place(drag || active); if (p) setLens(p) }, [active, drag, innerWidth, items.length]);
  useEffect(() => { setStretch(true); const t = setTimeout(() => setStretch(false), 260); return () => clearTimeout(t) }, [active]);
  const keyAt = clientX => { const w = wrap.current.getBoundingClientRect(); const x = clientX - w.left; let best = null, bd = 1e9; for (const k of items) { const b = btns.current[k]; if (!b) continue; const c = b.offsetLeft + b.offsetWidth / 2; const d = Math.abs(c - x); if (d < bd) { bd = d; best = k } } return best };
  const tap = k => { try { navigator.vibrate && navigator.vibrate(6) } catch (e) { } if (k === 'more') setSheet(true); else { setSheet(false); go(k) } };
  const pd = useRef(null);
  const onDown = e => { if (e.pointerType === 'mouse') return; pd.current = { x: e.clientX, moved: false } };
  const onMove = e => { if (!pd.current) return; if (Math.abs(e.clientX - pd.current.x) > 8) pd.current.moved = true; if (pd.current.moved) { const k = keyAt(e.clientX); k && k !== drag && setDrag(k) } };
  const onUp = () => { const st = pd.current; pd.current = null; if (st?.moved && drag) { const k = drag; setDrag(null); if (k !== active || k === 'more') tap(k) } else setDrag(null) };
  const extra = tabs.filter(t => !items.includes(t[0]));
  useEffect(() => { document.body.classList.toggle('moreopen', sheet); return () => document.body.classList.remove('moreopen') }, [sheet]);
  return html`<div class=${'pillbar' + (tablet ? ' tab' : '')}>
    <nav class="gpill" ref=${wrap} aria-label="Sections" onPointerDown=${onDown} onPointerMove=${onMove} onPointerUp=${onUp} onPointerCancel=${() => { pd.current = null; setDrag(null) }}>
      ${lens && html`<span class=${'lens' + (stretch || drag ? ' st' : '') + (drag ? ' drag' : '')} style=${{ width: lens.w + 'px', transform: `translateX(${lens.x}px)` }}></span>`}
      ${items.map(k => { const [id, l, ic] = meta(k); return html`<button key=${k} ref=${el => btns.current[k] = el} class=${(active === k ? 'on' : '') + (drag === k ? ' hov' : '')} onClick=${() => !pd.current?.moved && tap(k)} aria-current=${active === k ? 'page' : undefined}><${I} n=${ic}/><span>${l}</span></button>` })}
    </nav>
    ${sheet && html`<div class="moreov" onPointerDown=${e => { if (e.target === e.currentTarget) setSheet(false) }}><div class="moresheet" role="dialog" aria-label="More sections">
      <div class="grab"></div>
      <div class="moregrid">${[...extra, ['flex', 'Flex', 'dollar']].map(([k, l, ic]) => html`<button key=${k} class=${view === k ? 'on' : ''} onClick=${() => { setSheet(false); go(k) }}><span class="mi"><${I} n=${ic}/></span><span>${l}</span></button>`)}</div>
      <div class="row" style=${{ gap: '8px', marginTop: '6px' }}><button class="btn btn-g sm" style=${{ flex: 1 }} onClick=${() => { setSheet(false); UI.open('import', { mode }) }}><${I} n="upload" s=${14}/>Import</button><button class="btn btn-g sm" style=${{ flex: 1 }} onClick=${() => { setSheet(false); UI.open('settings') }}><${I} n="palette" s=${14}/>Settings</button><button class="btn btn-g sm" style=${{ flex: 1 }} onClick=${() => { setSheet(false); UI.open('settings', { tab: 'data' }) }}><${I} n="download" s=${14}/>Backup</button></div>
      <div class="row" style=${{ gap: '8px', marginTop: '6px' }}><button class="btn btn-g sm" style=${{ flex: 1 }} onClick=${() => { setSheet(false); UI.open('risk') }}><${I} n="calc" s=${14}/>Risk calculator</button><button class="btn btn-g sm" style=${{ flex: 1 }} onClick=${() => { setSheet(false); MUSIC.set({ open: true }) }}><${I} n="headphones" s=${14}/>Focus music</button></div>
    </div></div>`}
  </div>`;
}
