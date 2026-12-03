/* ================= Compound · standalone platform (own hosting) =================
   Supabase sync adapter with the same surface the store already uses (doc / collection /
   onSnapshot / set / delete / get / where), plus an Anthropic API bridge that mimics the
   `sample` capability so the AI coach works outside Claude. */
const CFG = (() => {
  let c = { ...(window.COMPOUND_CFG || {}) };
  try { const m = location.hash.match(/setup=([^&]+)/); if (m) { const x = JSON.parse(atob(decodeURIComponent(m[1]))); if (x.supabaseUrl && x.supabaseKey) LS.set('compound.cfg', x); history.replaceState(null, '', location.pathname + location.search) } } catch (e) { }
  if (!c.supabaseUrl || !c.supabaseKey) { const s = LS.get('compound.cfg', null); if (s?.supabaseUrl) c = s }
  return c;
})();
const STANDALONE = !window.claude && !!CFG.supabaseUrl && !!CFG.supabaseKey && !!window.supabase;
const NEEDS_SETUP = !window.claude && !!window.supabase && !STANDALONE;
const setupLink = () => location.origin + location.pathname + '#setup=' + encodeURIComponent(btoa(JSON.stringify({ supabaseUrl: CFG.supabaseUrl, supabaseKey: CFG.supabaseKey })));

function sbSnapDoc(id, data) { return { id, exists: data !== undefined, data: () => data, metadata: { fromCache: false, hasPendingWrites: false } } }
function sbErr(e) { const m = e?.message || String(e); return { code: /JWT|auth|permission|401|403/i.test(m) ? 'revoked' : /too large|payload/i.test(m) ? 'invalid_argument' : 'unavailable', message: m } }

function makeSbDB(sb, uid) {
  const listeners = new Map(); // coll -> Set(fn)
  const maps = new Map();      // coll -> Map(id -> data)
  let channel = null, errSubs = new Set();
  const deliver = c => { const m = maps.get(c); if (!m) return; const docs = [...m.entries()].map(([id, d]) => sbSnapDoc(id, d)); for (const f of (listeners.get(c) || [])) f(c === '_root' ? sbSnapDoc('j', m.get('j')) : { docs, size: docs.length, empty: !docs.length, docChanges: () => [], metadata: { fromCache: false, hasPendingWrites: false } }) };
  const ensureChannel = () => {
    if (channel) return;
    const onChange = p => {
      const row = p.new && Object.keys(p.new).length ? p.new : p.old; if (!row || row.user_id !== uid) return;
      const m = maps.get(row.coll); if (!m) return;
      if (p.eventType === 'DELETE') m.delete(row.id); else m.set(row.id, row.data);
      deliver(row.coll);
    };
    // Supabase can't filter DELETE events, so deletes are matched on the primary key (user_id, coll, id) here
    channel = sb.channel('docs-' + uid + '-' + Date.now())
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'docs', filter: 'user_id=eq.' + uid }, onChange)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'docs', filter: 'user_id=eq.' + uid }, onChange)
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'docs' }, onChange)
      .subscribe(st => { if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' || st === 'CLOSED') { if (!channel) return; const ch = channel; channel = null; try { sb.removeChannel(ch) } catch (e) { } for (const f of errSubs) f({ code: 'unavailable', message: 'realtime ' + st }) } });
  };
  async function loadColl(c) {
    const out = new Map(); let from = 0; const N = 1000;
    for (; ;) { const { data, error } = await sb.from('docs').select('id,data').eq('user_id', uid).eq('coll', c).range(from, from + N - 1); if (error) throw sbErr(error); for (const r of data) out.set(r.id, r.data); if (data.length < N) break; from += N }
    return out;
  }
  const listen = (c, next, error) => {
    if (!listeners.has(c)) listeners.set(c, new Set()); listeners.get(c).add(next); if (error) errSubs.add(error);
    ensureChannel();
    loadColl(c).then(m => { maps.set(c, m); deliver(c) }).catch(e => error && error(e));
    return () => { listeners.get(c)?.delete(next); if (error) errSubs.delete(error); if (![...listeners.values()].some(s => s.size) && channel) { const ch = channel; channel = null; try { sb.removeChannel(ch) } catch (e) { } } };
  };
  const setDoc = async (c, id, data) => { const { error } = await sb.from('docs').upsert({ user_id: uid, coll: c, id, data, updated_at: new Date().toISOString() }); if (error) throw sbErr(error) };
  const delDoc = async (c, id) => { const { error } = await sb.from('docs').delete().eq('user_id', uid).eq('coll', c).eq('id', id); if (error) throw sbErr(error) };
  const coll = c => ({
    onSnapshot: (n, e) => listen(c, n, e),
    get: async () => { const m = await loadColl(c); const docs = [...m.entries()].map(([id, d]) => sbSnapDoc(id, d)); return { docs, size: docs.length, empty: !docs.length } },
    doc: id => ({ set: d => setDoc(c, id, d), delete: () => delDoc(c, id), get: async () => { const { data, error } = await sb.from('docs').select('data').eq('user_id', uid).eq('coll', c).eq('id', id).maybeSingle(); if (error) throw sbErr(error); return sbSnapDoc(id, data ? data.data : undefined) } }),
    where: (f, op, v) => ({ get: async () => { const { data, error } = await sb.from('docs').select('id,data').eq('user_id', uid).eq('coll', c).eq('data->>' + f, String(v)); if (error) throw sbErr(error); const docs = data.map(r => sbSnapDoc(r.id, r.data)); return { docs, size: docs.length, empty: !docs.length } } }),
  });
  const root = { onSnapshot: (n, e) => listen('_root', n, e), set: d => setDoc('_root', 'j', d), get: async () => { const m = await loadColl('_root'); return sbSnapDoc('j', m.get('j')) }, collection: c => coll(c) };
  return { root };
}

/* ---------- AI: Anthropic Messages API, shaped like claude.use('sample') ---------- */
const AI_MODELS = { quick: 'claude-haiku-5-5', default: 'claude-sonnet-5-5', complex: 'claude-opus-5-5' };
function aiKey() { return LS.get('compound.aikey', '') }
async function blobB64(b) { const d = await blobToData(b); return { media_type: (b.type && b.type.startsWith('image/') ? b.type : 'image/jpeg'), data: d.split(',')[1] } }
function makeAnthropicSample() {
  const fail = (code, message, text) => { throw { code, message, text } };
  async function sample(input, opts = {}) {
    const key = aiKey(); if (!key) fail('not_granted', 'Add your Anthropic API key in Settings → AI.');
    let msgs = typeof input === 'string' ? [{ role: 'user', content: input }] : input.map(m => ({ role: m.role, content: m.content }));
    const merged = []; for (const m of msgs) { const last = merged[merged.length - 1]; if (last && last.role === m.role) last.content += '\n\n' + m.content; else merged.push({ ...m }) }
    msgs = merged.map(m => ({ role: m.role, content: [{ type: 'text', text: m.content }] }));
    if (opts.images) { const imgs = [...(opts.images instanceof Blob ? [opts.images] : opts.images)].slice(0, 4); const blocks = []; for (const b of imgs) { const x = await blobB64(b); blocks.push({ type: 'image', source: { type: 'base64', ...x } }) } msgs[msgs.length - 1].content = [...blocks, ...msgs[msgs.length - 1].content] }
    const model = opts.model || (opts.modelTier === 'complex' ? AI_MODELS.complex : (LS.get('compound.aimodel', '') || AI_MODELS[opts.modelTier || 'default'] || AI_MODELS.default));
    const tools = (opts.tools || []).map(t => ({ name: t.name, description: t.description, input_schema: t.inputSchema || { type: 'object', properties: {} } }));
    let full = '', stop = null;
    for (let round = 0; round < 8; round++) {
      let res;
      try {
        res = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', signal: opts.signal, headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, body: JSON.stringify({ model, max_tokens: opts.modelTier === 'complex' ? 8000 : 4096, stream: true, messages: msgs, ...(tools.length ? { tools } : {}) }) });
      } catch (e) { if (e?.name === 'AbortError') fail('cancelled', 'Stopped', full); fail('upstream_error', 'Network error', full) }
      if (!res.ok) { let m = ''; try { m = (await res.json())?.error?.message || '' } catch (e) { } fail(res.status === 401 || res.status === 403 ? 'not_granted' : res.status === 429 ? 'rate_limited' : res.status === 400 && /too long|too large/i.test(m) ? 'prompt_too_large' : res.status === 400 ? 'invalid_request' : 'upstream_error', m || ('HTTP ' + res.status), full) }
      const blocks = []; const rd = res.body.getReader(); const dec = new TextDecoder(); let buf = '';
      const sep = full ? '\n\n' : ''; let roundText = '';
      try {
        for (; ;) {
          const { value, done } = await rd.read(); if (done) break; buf += dec.decode(value, { stream: true });
          let i; while ((i = buf.indexOf('\n')) >= 0) {
            const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (!line.startsWith('data:')) continue;
            let ev; try { ev = JSON.parse(line.slice(5)) } catch (e) { continue }
            if (ev.type === 'content_block_start') blocks[ev.index] = { ...ev.content_block, _json: '' };
            else if (ev.type === 'content_block_delta') { const b = blocks[ev.index]; if (ev.delta.type === 'text_delta') { b.text = (b.text || '') + ev.delta.text; roundText += ev.delta.text; opts.onText && opts.onText({ text: full + sep + roundText, delta: ev.delta.text }) } else if (ev.delta.type === 'input_json_delta') b._json += ev.delta.partial_json }
            else if (ev.type === 'message_delta') stop = ev.delta?.stop_reason || stop;
            else if (ev.type === 'error') fail('upstream_error', ev.error?.message || 'Stream error', full + sep + roundText);
          }
        }
      } catch (e) { if (e?.code) throw e; if (e?.name === 'AbortError') fail('cancelled', 'Stopped', full + sep + roundText); fail('upstream_error', 'Stream interrupted', full + sep + roundText) }
      if (roundText) full += sep + roundText;
      const uses = blocks.filter(b => b && b.type === 'tool_use');
      if (stop !== 'tool_use' || !uses.length) break;
      const content = blocks.filter(Boolean).map(b => b.type === 'text' ? { type: 'text', text: b.text || '' } : { type: 'tool_use', id: b.id, name: b.name, input: b._json ? JSON.parse(b._json) : {} });
      msgs.push({ role: 'assistant', content });
      const results = [];
      for (const u of content.filter(b => b.type === 'tool_use')) {
        const t = (opts.tools || []).find(x => x.name === u.name);
        try { const out = await t.execute(u.input, { signal: opts.signal }); results.push({ type: 'tool_result', tool_use_id: u.id, content: JSON.stringify(out ?? { ok: true }).slice(0, 20000) }) }
        catch (e) { results.push({ type: 'tool_result', tool_use_id: u.id, content: 'Error: ' + (e?.message || e), is_error: true }) }
      }
      msgs.push({ role: 'user', content: results });
    }
    if (!full) fail('empty_completion', 'No answer');
    return { text: full, truncated: stop === 'max_tokens', modelTierApplied: opts.modelTier || 'default', modelApplied: model };
  }
  sample.json = async (input, opts) => { const r = await sample(typeof input === 'string' ? input + '\n\nReply with the JSON only, no prose, no code fences.' : input, opts); const t = r.text; const a = t.indexOf('{'), b = t.lastIndexOf('}'); try { return JSON.parse(t.slice(a, b + 1)) } catch (e) { throw { code: 'invalid_json', message: 'Could not parse', text: t } } };
  sample.limits = async () => ({ maxPromptBytes: 600000, images: { maxCount: 4, maxInputBytes: 5e6, mediaTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] } });
  return sample;
}
const fileDownloads = { save: async ({ filename, data }) => { const b = data instanceof Blob ? data : new Blob([data], { type: filename.endsWith('.json') ? 'application/json' : 'text/csv' }); const u = URL.createObjectURL(b); const a = document.createElement('a'); a.href = u; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000) } };

/* login screen for the standalone app */
function Login() {
  const [email, setEmail] = useState(LS.get('compound.email', '')); const [pw, setPw] = useState(''); const [mode, setMode] = useState('in'); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const go = async e => {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      const f = mode === 'in' ? store.sb.auth.signInWithPassword({ email, password: pw }) : store.sb.auth.signUp({ email, password: pw });
      const { data, error } = await f; if (error) throw error;
      if (!data.session) { setErr('Account created, but email confirmation is on. Turn off "Confirm email" in Supabase → Authentication, then sign in.'); setMode('in') }
      else { LS.set('compound.email', email); await store.startSb(data.session.user.id) }
    } catch (x) { setErr(x.message === 'Invalid login credentials' ? 'Wrong email or password.' : x.message) }
    setBusy(false);
  };
  return html`<div style=${{ minHeight: '100%', display: 'grid', placeItems: 'center', padding: '24px max(16px,env(safe-area-inset-left,0px))', background: 'radial-gradient(60% 40% at 50% 30%,var(--accs),transparent),var(--bg)' }}>
    <form onSubmit=${go} class="col" style=${{ width: 'min(420px,100%)', gap: '14px' }}>
      <div class="col" style=${{ alignItems: 'center', gap: '10px', marginBottom: '10px' }}><${Mark} s=${54}/><div class="wm" style=${{ fontSize: '26.5px' }}>Compound</div><div class="mut" style=${{ textAlign: 'center' }}>${mode === 'in' ? 'Sign in to your journal. It syncs to every device you sign in on.' : 'Create your private journal account. Use it on every device.'}</div></div>
      <${Field} label="Email"><input id="lg-email" class="in" type="email" autocomplete="email" required value=${email} onInput=${e => setEmail(e.target.value)}/><//>
      <${Field} label="Password"><input id="lg-pw" class="in" type="password" autocomplete=${mode === 'in' ? 'current-password' : 'new-password'} minlength="6" required value=${pw} onInput=${e => setPw(e.target.value)}/><//>
      ${err && html`<div class="neg" style=${{ fontSize: '11.5px' }}>${err}</div>`}
      <button class="btn btn-w" style=${{ height: '46px' }} disabled=${busy}>${busy ? 'One moment…' : mode === 'in' ? 'Sign in' : 'Create account'}</button>
      <button type="button" class="btn btn-t" onClick=${() => { setMode(mode === 'in' ? 'up' : 'in'); setErr('') }}>${mode === 'in' ? 'First time? Create your account' : 'Have an account? Sign in'}</button>
    </form></div>`;
}

function Setup() {
  const [u, setU] = useState(''); const [k, setK] = useState(''); const [err, setErr] = useState('');
  const save = e => { e.preventDefault(); let url = u.trim().replace(/\/+$/, ''); if (/^[a-z0-9]{20}$/.test(url)) url = 'https://' + url + '.supabase.co'; if (!/^https:\/\/.+\.supabase\.co$/.test(url)) return setErr('Paste the Project URL, like https://abcd1234.supabase.co'); const key = k.trim(); if (/^sb_secret_/.test(key)) return setErr('That is the secret key. Use the publishable key (sb_publishable_…) instead.'); if (!/^(sb_publishable_|eyJ)/.test(key)) return setErr('Paste the publishable key (starts with sb_publishable_).'); LS.set('compound.cfg', { supabaseUrl: url, supabaseKey: key }); location.reload() };
  return html`<div style=${{ minHeight: '100%', display: 'grid', placeItems: 'center', padding: '24px max(16px,env(safe-area-inset-left,0px))' }}>
    <form onSubmit=${save} class="col" style=${{ width: 'min(440px,100%)', gap: '14px' }}>
      <div class="col" style=${{ alignItems: 'center', gap: '10px', marginBottom: '6px' }}><${Mark} s=${50}/><div class="wm" style=${{ fontSize: '24.5px' }}>Connect Compound</div><div class="mut" style=${{ textAlign: 'center' }}>One-time setup on this device. Supabase → Project Settings → API (or Data API).</div></div>
      <${Field} label="Project URL"><input class="in mono" placeholder="https://xxxx.supabase.co" value=${u} onInput=${e => setU(e.target.value)} autocomplete="off" autocapitalize="off"/><//>
      <${Field} label="Publishable key"><input class="in mono" placeholder="sb_publishable_…" value=${k} onInput=${e => setK(e.target.value)} autocomplete="off" autocapitalize="off"/><//>
      ${err && html`<div class="neg" style=${{ fontSize: '11.5px' }}>${err}</div>`}
      <button class="btn btn-w" style=${{ height: '46px' }}>Connect</button>
      <div class="dim" style=${{ fontSize: '11px', textAlign: 'center' }}>Already set up on another device? Open Settings → Data there and send yourself the setup link.</div>
    </form></div>`;
}
