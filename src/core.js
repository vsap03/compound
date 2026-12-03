/* ================= Compound · core ================= */
const {html, render, useState, useEffect, useMemo, useRef, useCallback, useLayoutEffect} = window.htmPreact;

/* ---------- small utils ---------- */
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
const sum = (a, f = x => x) => a.reduce((s, x) => s + (+f(x) || 0), 0);
const pad = n => String(n).padStart(2, '0');
const isNum = v => v !== '' && v != null && !isNaN(+v);
const num = v => isNum(v) ? +v : null;
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d } catch (e) { return d } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true } catch (e) { return false } },
  del(k) { try { localStorage.removeItem(k) } catch (e) { } }
};
const clean = o => JSON.parse(JSON.stringify(o, (k, v) => (v === undefined || (typeof v === 'number' && !isFinite(v))) ? null : v));
const dayKey = d => { d = d instanceof Date ? d : new Date(d); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` };
const todayKey = () => dayKey(new Date());
const parseDay = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d) };
const localISO = d => { d = d || new Date(); return `${dayKey(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}` };
const weekStart = d => { d = new Date(d); d.setHours(0, 0, 0, 0); const w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return d };
const addDays = (d, n) => { d = new Date(d); d.setDate(d.getDate() + n); return d };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const fmtDate = (d, o = {}) => { d = d instanceof Date ? d : new Date(d); if (isNaN(d)) return '—'; return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(o.year ? { year: 'numeric' } : {}), ...(o.wd ? { weekday: 'short' } : {}) }) };
const fmtTime = d => { d = d instanceof Date ? d : new Date(d); if (isNaN(d)) return ''; return `${pad(d.getHours())}:${pad(d.getMinutes())}` };
const fmtLong = d => (d instanceof Date ? d : new Date(d)).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
const fmtDur = m => { if (m == null || !isFinite(m)) return '—'; m = Math.round(m); if (m < 60) return m + 'm'; const h = Math.floor(m / 60); return h + 'h ' + (m % 60) + 'm' };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- money (respects Hide P&L) ---------- */
const UIS = { hide: LS.get('compound.hide', false) };
function money(v, o = {}) {
  if (v == null || !isFinite(v)) return o.inf && v === Infinity ? '∞' : '—';
  if (UIS.hide && !o.show) return '$•••';
  const dec = o.dec ?? (Math.abs(v) < 1000 && v % 1 !== 0 && o.cents !== false ? 2 : 0);
  const s = Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  const sign = v < 0 ? '-' : (o.sign && v > 0 ? '+' : '');
  return `${sign}$${s}`;
}
const moneyK = (v, o = {}) => { if (UIS.hide && !o.show) return '$•••'; const a = Math.abs(v); const s = a >= 1e6 ? (a / 1e6).toFixed(2) + 'M' : a >= 1e4 ? (a / 1e3).toFixed(1) + 'K' : a.toLocaleString('en-US', { maximumFractionDigits: 0 }); return (v < 0 ? '-' : (o.sign && v > 0 ? '+' : '')) + '$' + s };
const pct = (v, d = 1) => v == null || !isFinite(v) ? '—' : (v * 100).toFixed(d) + '%';
const rfmt = (v, d = 2) => v == null || !isFinite(v) ? '—' : (v > 0 ? '+' : '') + v.toFixed(d) + 'R';
const cls = v => v > 0 ? 'pos' : v < 0 ? 'neg' : '';

/* ---------- instruments ---------- */
const INSTR = {
  MNQ: { pv: 2, tick: .25, name: 'Micro E-mini Nasdaq-100', tv: 'CME_MINI:MNQ1!', fam: 'NQ', com: 0.74 },
  NQ: { pv: 20, tick: .25, name: 'E-mini Nasdaq-100', tv: 'CME_MINI:NQ1!', fam: 'NQ', com: 2.8 },
  MES: { pv: 5, tick: .25, name: 'Micro E-mini S&P 500', tv: 'CME_MINI:MES1!', fam: 'ES', com: 0.74 },
  ES: { pv: 50, tick: .25, name: 'E-mini S&P 500', tv: 'CME_MINI:ES1!', fam: 'ES', com: 2.8 },
  M2K: { pv: 5, tick: .1, name: 'Micro Russell 2000', tv: 'CME_MINI:M2K1!', fam: 'RTY', com: 0.74 },
  RTY: { pv: 50, tick: .1, name: 'E-mini Russell 2000', tv: 'CME_MINI:RTY1!', fam: 'RTY', com: 2.8 },
  MYM: { pv: .5, tick: 1, name: 'Micro Dow', tv: 'CBOT_MINI:MYM1!', fam: 'YM', com: 0.74 },
  YM: { pv: 5, tick: 1, name: 'E-mini Dow', tv: 'CBOT_MINI:YM1!', fam: 'YM', com: 2.8 },
  MGC: { pv: 10, tick: .1, name: 'Micro Gold', tv: 'COMEX_MINI:MGC1!', fam: 'GC', com: 0.94 },
  GC: { pv: 100, tick: .1, name: 'Gold', tv: 'COMEX:GC1!', fam: 'GC', com: 3.1 },
  MCL: { pv: 100, tick: .01, name: 'Micro Crude Oil', tv: 'NYMEX:MCL1!', fam: 'CL', com: 0.94 },
  CL: { pv: 1000, tick: .01, name: 'Crude Oil', tv: 'NYMEX:CL1!', fam: 'CL', com: 3.1 },
  SIL: { pv: 1000, tick: .005, name: 'Micro Silver', tv: 'COMEX:SIL1!', fam: 'SI', com: 0.94 },
  M6E: { pv: 12500, tick: .0001, name: 'Micro EUR/USD', tv: 'CME:M6E1!', fam: '6E', com: 0.5 },
  '6E': { pv: 125000, tick: .00005, name: 'Euro FX', tv: 'CME:6E1!', fam: '6E', com: 3 },
  NAS100: { pv: 10, tick: .1, name: 'Nasdaq 100 CFD', tv: 'OANDA:NAS100USD', fam: 'NQ', com: 0, cfd: true, idx: true },
  US30: { pv: 1, tick: .1, name: 'Dow 30 CFD', tv: 'OANDA:US30USD', fam: 'YM', com: 0, cfd: true, idx: true },
  US500: { pv: 1, tick: .1, name: 'S&P 500 CFD', tv: 'OANDA:SPX500USD', fam: 'ES', com: 0, cfd: true, idx: true },
  GER40: { pv: 1, tick: .1, name: 'DAX 40 CFD', tv: 'OANDA:DE30EUR', fam: 'DAX', com: 0, cfd: true, idx: true },
  XAUUSD: { pv: 100, tick: .01, name: 'Gold spot CFD', tv: 'OANDA:XAUUSD', fam: 'GC', com: 0, cfd: true },
};
const SYM_ALIAS = { USTEC: 'NAS100', NAS100USD: 'NAS100', NDX100: 'NAS100', US100: 'NAS100', USTECH: 'NAS100', NSDQ100: 'NAS100', US30USD: 'US30', DJ30: 'US30', SPX500: 'US500', US500USD: 'US500', SPX500USD: 'US500', DE40: 'GER40', DE30: 'GER40', GOLD: 'XAUUSD' };
const MONTH_CODE = /^[FGHJKMNQUVXZ]\d{1,4}$/;
function normSym(s) {
  s = String(s || '').toUpperCase().trim().split(/[\s.:]/)[0].replace(/!$/, '').replace(/1$/, '');
  if (!s) return '';
  if (INSTR[s]) return s; const al = s.replace(/[._-]?(CASH|SPOT|M|RAW|PRO|C)$/,''); if (SYM_ALIAS[s]) return SYM_ALIAS[s]; if (SYM_ALIAS[al]) return SYM_ALIAS[al]; if (INSTR[al] && INSTR[al].cfd) return al;
  for (let L = Math.min(4, s.length - 1); L >= 1; L--) { const p = s.slice(0, L); if (INSTR[p] && MONTH_CODE.test(s.slice(L))) return p }
  return s;
}
const instr = s => INSTR[normSym(s)] || { pv: 1, tick: .01, name: s, tv: s, fam: s, com: 0 };
const tvURL = s => 'https://www.tradingview.com/chart/?symbol=' + encodeURIComponent(instr(s).tv || s);

/* ---------- vocab ---------- */
const GRADES = ['A+', 'A', 'B', 'C', 'D'];
const gradeCls = g => g === 'A+' ? 'g-Ap' : 'g-' + (g || 'B');
const gradeScore = g => ({ 'A+': 4, A: 3.4, B: 2.5, C: 1.5, D: 0.5 }[g] ?? null);
/* daily journal helpers: plan levels used to be one text blob, now a list of chips; day rating moved from 1–5 to 1–10 */
function planLevels(p) { if (!p || !p.levels) return []; if (Array.isArray(p.levels)) return p.levels.filter(Boolean); return String(p.levels).split(/\n|·|;/).map(x => x.trim()).filter(Boolean) }
function levelsText(p) { return planLevels(p).join(' / ') }
function dayScore(d) { const r = d && d.review; if (!r) return null; if (r.score != null) return +r.score; if (r.rating != null) return Math.round(+r.rating * 2); return null }
function journaledDay(d) { return !!(d && (d.plan || d.review || d.noTrade)) }
const BIAS_L = { bull: 'Bullish', bear: 'Bearish', neutral: 'No bias', wait: 'Wait for it' };
const DEFAULT_SETTINGS = {
  name: 'Vivek',
  checklist: ['Have you done your high timeframe?', 'Do you have that FVG gap?', 'Do we have an inverse to the upside?', 'Did we think about this entry before entering?'],
  setups: ['FVG', 'Inverse FVG', 'Order block', 'Breaker', 'Liquidity sweep', 'MSS / CHoCH', 'BOS continuation', 'Silver Bullet', 'Judas swing', 'OTE retrace', 'SMT divergence', 'Opening range'],
  mistakes: ['FOMO entry', 'Moved stop', 'Early exit', 'Oversized', 'Revenge trade', 'No confirmation', 'Chased', 'Against HTF bias', 'Overtraded', 'Ignored plan', 'Held loser', 'News spike'],
  emotions: ['Calm', 'Confident', 'Patient', 'Focused', 'Anxious', 'FOMO', 'Greedy', 'Frustrated', 'Bored', 'Fearful', 'Euphoric', 'Tilted'],
  maxDailyLoss: 1200, maxTrades: 4, maxConsecLosses: 3, dailyGoal: 500,
  defaultSymbol: 'MNQ', defaultQty: 2, commissions: {}, dedupeCopies: true,
  theme: 'dark', accent: 'cobalt', skin: 'orbita', otheme: 'cosmos', oacc: '', themeV: 3, glass: true, glassT: 50, bgImg: true, dreamPrice: 1800000, firmLogos: {}, onboarded: false,
};
const POS_EMO = new Set(['Calm', 'Confident', 'Patient', 'Focused']);
const QUOTES = [
  { q: 'For a man cannot lose either the past or the future: for what a man has not, how can any one take this from him?', a: 'Marcus Aurelius · Meditations II.14 · tr. George Long' },
  { q: 'Men are disturbed not by the things which happen, but by the opinions about the things.', a: 'Epictetus · Enchiridion 5 · tr. George Long' },
  { q: 'We are more often frightened than hurt; and we suffer more from imagination than from reality.', a: 'Seneca · Letters 13 · tr. R. M. Gummere' },
  { q: 'The best way of avenging thyself is not to become like the wrong doer.', a: 'Marcus Aurelius · Meditations VI.6 · tr. George Long' },
  { q: 'Very little is needed to make a happy life.', a: 'Marcus Aurelius · Meditations VII.67 · tr. George Long' },
  { q: 'No man is free who is not master of himself.', a: 'Epictetus · Fragments · tr. George Long' },
];

/* ---------- prop firms (brand-coloured monograms; upload a real logo per firm in Propfirm) ---------- */
const FIRMS = [
  { id: 'lucid', name: 'Lucid Trading', mono: 'L', c: ['#1B1F3B', '#6C63FF'], plans: ['LucidFlex', 'LucidPro', 'LucidDirect', 'LucidBlack'], url: 'https://lucidtrading.com' },
  { id: 'tradeify', name: 'Tradeify', mono: 'T', c: ['#04342F', '#13D6B4'], plans: ['Growth', 'Select Flex', 'Select Daily', 'Lightning', 'Level Up'], url: 'https://tradeify.co' },
  { id: 'tradeifyfx', name: 'Tradeify FX', mono: 'FX', c: ['#032B2A', '#0FB5A0'], plans: ['1-Step', '2-Step', 'Instant'], url: 'https://tradeify.co', market: 'cfd', platform: 'MT5', presets: { 5000: { target: 500, mll: 250, dll: 0, cons: 40 }, 10000: { target: 1000, mll: 500, dll: 0, cons: 40 }, 25000: { target: 2500, mll: 1250, dll: 0, cons: 40 }, 50000: { target: 5000, mll: 2500, dll: 0, cons: 40 }, 100000: { target: 10000, mll: 5000, dll: 0, cons: 40 } } },
  { id: 'topstep', name: 'Topstep', mono: 'TS', c: ['#0F1E3A', '#2E7BFF'], plans: ['Trading Combine', 'Express Funded', 'Live Funded'], url: 'https://www.topstep.com' },
  { id: 'apex', name: 'Apex Trader Funding', mono: 'AX', c: ['#2A1600', '#FF8A00'], plans: ['EOD Eval', 'Intraday Eval', 'Performance Account'], url: 'https://apextraderfunding.com' },
  { id: 'mff', name: 'MyFundedFutures', mono: 'MF', c: ['#081A33', '#3BA0FF'], plans: ['Core', 'Rapid', 'Pro'], url: 'https://myfundedfutures.com' },
  { id: 'tpt', name: 'Take Profit Trader', mono: 'TP', c: ['#06281C', '#22C55E'], plans: ['Test', 'PRO', 'PRO+'], url: 'https://takeprofittrader.com' },
  { id: 'alpha', name: 'Alpha Futures', mono: 'α', c: ['#180B2E', '#A855F7'], plans: ['Standard', 'Advanced', 'Zero'], url: 'https://alpha-futures.com' },
  { id: 'fundednext', name: 'FundedNext Futures', mono: 'FN', c: ['#1C1035', '#7C3AED'], plans: ['Rapid', 'Legacy', 'Bolt'], url: 'https://fundednext.com' },
  { id: 'blueguardian', name: 'Blue Guardian', mono: 'BG', c: ['#05182F', '#1E90FF'], plans: ['Reserve', 'Instant', 'Futures Eval'], url: 'https://blueguardian.com' },
  { id: 'blueguardianfx', name: 'Blue Guardian CFD', mono: 'BG', c: ['#05182F', '#3FA9FF'], plans: ['Standard', 'Elite', 'Rapid', 'Instant'], url: 'https://blueguardian.com', market: 'cfd', platform: 'MT5' },
  { id: 'bulenox', name: 'Bulenox', mono: 'BX', c: ['#2B0A0A', '#F43F5E'], plans: ['Option 1 · Trailing', 'Option 2 · EOD', 'Master'], url: 'https://bulenox.com' },
  { id: 'etf', name: 'Elite Trader Funding', mono: 'E', c: ['#231A02', '#EAB308'], plans: ['1-Step', 'EOD Drawdown', 'Static', 'Fast Track'], url: 'https://elitetraderfunding.com' },
  { id: 'tradeday', name: 'TradeDay', mono: 'TD', c: ['#03252A', '#06B6D4'], plans: ['Intraday', 'EOD', 'Static'], url: 'https://tradeday.com' },
  { id: 'e2t', name: 'Earn2Trade', mono: 'E2', c: ['#0A2410', '#4ADE80'], plans: ['Gauntlet Mini', 'Trader Career Path'], url: 'https://earn2trade.com' },
  { id: 'phidias', name: 'Phidias', mono: 'Φ', c: ['#221005', '#FB923C'], plans: ['Static', 'Fundamental', 'Swing'], url: 'https://phidiaspropfirm.com' },
  { id: 'topone', name: 'Top One Futures', mono: '1', c: ['#111111', '#E5E7EB'], plans: ['Eval', 'Elite', 'Prime'], url: 'https://toponefutures.com' },
  { id: 'ffn', name: 'Funded Futures Network', mono: 'FF', c: ['#0B1F2E', '#38BDF8'], plans: ['Standard', 'Pro'], url: 'https://fundedfuturesnetwork.com' },
  { id: 'purdia', name: 'Purdia Capital', mono: 'PC', c: ['#0E1A2B', '#60A5FA'], plans: ["Eval", "Funded"], url: '' },
  { id: 'leeloo', name: 'Leeloo Trading', mono: 'LE', c: ['#1F0A24', '#E879F9'], plans: ["Eval", "Funded"], url: '' },
  { id: 'oneup', name: 'OneUp Trader', mono: '1U', c: ['#0A1E33', '#0EA5E9'], plans: ["Eval", "Funded"], url: '' },
  { id: 'uprofit', name: 'UProfit', mono: 'UP', c: ['#0B2A17', '#22C55E'], plans: ["Eval", "Funded"], url: '' },
  { id: 'aquafutures', name: 'Aqua Futures', mono: 'AQ', c: ['#032833', '#22D3EE'], plans: ["Eval", "Funded"], url: '' },
  { id: 'legends', name: 'Legends Trading', mono: 'LG', c: ['#2A1A05', '#F59E0B'], plans: ["Eval", "Funded"], url: '' },
  { id: 'daytraders', name: 'DayTraders.com', mono: 'DT', c: ['#10172A', '#818CF8'], plans: ["Eval", "Funded"], url: '' },
  { id: 'fundedtradingplus', name: 'Funded Trading Plus', mono: 'F+', c: ['#0A2433', '#38BDF8'], plans: ["Eval", "Funded"], url: '' },
  { id: 'thetradingpit', name: 'The Trading Pit', mono: 'TTP', c: ['#1B0B0B', '#EF4444'], plans: ["Eval", "Funded"], url: '' },
  { id: 'goatfutures', name: 'GOAT Funded Futures', mono: 'GF', c: ['#1A1A1A', '#FACC15'], plans: ["Eval", "Funded"], url: '' },
  { id: 'ftmo', name: 'FTMO', mono: 'FT', c: ['#0B1530', '#3B82F6'], plans: ["1-Step", "2-Step", "Instant"], url: '', market: "cfd", platform: "MT5" },
  { id: 'fundingpips', name: 'FundingPips', mono: 'FP', c: ['#06221D', '#10B981'], plans: ["1-Step", "2-Step", "Instant"], url: '', market: "cfd", platform: "MT5" },
  { id: 'the5ers', name: 'The5ers', mono: '5', c: ['#1E1405', '#F97316'], plans: ["1-Step", "2-Step", "Instant"], url: '', market: "cfd", platform: "MT5" },
  { id: 'e8', name: 'E8 Markets', mono: 'E8', c: ['#0D0D1F', '#6366F1'], plans: ["1-Step", "2-Step", "Instant"], url: '', market: "cfd", platform: "MT5" },
  { id: 'fundednextcfd', name: 'FundedNext (CFD)', mono: 'FN', c: ['#1C1035', '#A78BFA'], plans: ["1-Step", "2-Step", "Instant"], url: '', market: "cfd", platform: "MT5" },
  { id: 'alphacapital', name: 'Alpha Capital Group', mono: 'AC', c: ['#0F1720', '#94A3B8'], plans: ["1-Step", "2-Step", "Instant"], url: '', market: "cfd", platform: "MT5" },
  { id: 'maven', name: 'Maven Trading', mono: 'MV', c: ['#1A0F2E', '#C084FC'], plans: ["1-Step", "2-Step", "Instant"], url: '', market: "cfd", platform: "MT5" },
  { id: 'goat', name: 'Goat Funded Trader', mono: 'GT', c: ['#1A1A1A', '#EAB308'], plans: ["1-Step", "2-Step", "Instant"], url: '', market: "cfd", platform: "MT5" },
  { id: 'instantfunding', name: 'Instant Funding', mono: 'IF', c: ['#071E2A', '#06B6D4'], plans: ["1-Step", "2-Step", "Instant"], url: '', market: "cfd", platform: "MT5" },
  { id: 'aquafunded', name: 'AquaFunded', mono: 'AF', c: ['#032833', '#2DD4BF'], plans: ["1-Step", "2-Step", "Instant"], url: '', market: "cfd", platform: "MT5" },
  { id: 'brightfunded', name: 'BrightFunded', mono: 'BF', c: ['#231A02', '#FDE047'], plans: ["1-Step", "2-Step", "Instant"], url: '', market: "cfd", platform: "MT5" },
  { id: 'seacrest', name: 'Seacrest Funded', mono: 'SC', c: ['#04202B', '#0EA5E9'], plans: ["1-Step", "2-Step", "Instant"], url: '', market: "cfd", platform: "MT5" },
  { id: 'audacity', name: 'Audacity Capital', mono: 'AU', c: ['#1F0D0D', '#F87171'], plans: ["1-Step", "2-Step", "Instant"], url: '', market: "cfd", platform: "MT5" },
  { id: 'cti', name: 'City Traders Imperium', mono: 'CT', c: ['#0E1726', '#60A5FA'], plans: ["1-Step", "2-Step", "Instant"], url: '', market: "cfd", platform: "MT5" },
  { id: 'fxify', name: 'FXIFY', mono: 'FY', c: ['#130B26', '#8B5CF6'], plans: ["1-Step", "2-Step", "Instant"], url: '', market: "cfd", platform: "MT5" },
  { id: 'fundingtraders', name: 'Funding Traders', mono: 'FTr', c: ['#0A2216', '#34D399'], plans: ["1-Step", "2-Step", "Instant"], url: '', market: "cfd", platform: "MT5" },
  { id: 'ftuk', name: 'FTUK', mono: 'UK', c: ['#0B1B33', '#2563EB'], plans: ["1-Step", "2-Step", "Instant"], url: '', market: "cfd", platform: "MT5" },
  { id: 'myfundedfx', name: 'My Funded FX', mono: 'MX', c: ['#0A1A33', '#3B82F6'], plans: ["1-Step", "2-Step", "Instant"], url: '', market: "cfd", platform: "MT5" },
  { id: 'fundedpeaks', name: 'Funded Peaks', mono: 'PK', c: ['#0C1E1A', '#14B8A6'], plans: ["1-Step", "2-Step", "Instant"], url: '', market: "cfd", platform: "MT5" },
  { id: 'blueberry', name: 'Blueberry Funded', mono: 'BB', c: ['#0E0F2E', '#6366F1'], plans: ["1-Step", "2-Step", "Instant"], url: '', market: "cfd", platform: "MT5" },
  { id: 'fundyouredge', name: 'FundYourEdge', mono: 'FYE', c: ['#0B1A14', '#22C55E'], plans: ['Evaluation', 'Funded'], url: 'https://fundyouredge.com' },
  { id: 'vestmarkets', name: 'Vest Markets', mono: 'VM', c: ['#0A0F1F', '#6D7CFF'], plans: ['1-Step', '2-Step', 'Instant'], presets: { 5000: { target: 500, mll: 300, dll: 0 }, 10000: { target: 1000, mll: 600, dll: 0 }, 25000: { target: 2500, mll: 1500, dll: 0 }, 50000: { target: 5000, mll: 3000, dll: 0 } } },
  { id: 'personal', name: 'Personal / Broker', mono: '$', c: ['#151619', '#8B8F99'], plans: ['Live cash', 'Paper', 'Sim'], url: '' },
];
/* spending: fees paid per account (eval + resets + activation), times how many identical accounts a history entry stands for */
const blownCost = b => ((+b.fee || 0) + (+b.resets || 0) + (+b.activation || 0)) * Math.max(1, +b.count || 1);
const acctCost = a => (+a.cost || 0) + (+a.activation || 0) + (+a.resets || 0);
const payoutFees = S => sum(Object.values(S.payouts).filter(p => !p.account), p => +p.fee || 0);
const payoutFirm = (S, p) => p.firm || S.accounts[p.account]?.firm || '';
/* What actually reached the bank: requested × split − transfer fee (falls back to the amount for older payouts) */
function payRecv(p) { if (isNum(p.recv)) return +p.recv; if (isNum(p.split) && +p.split > 0) return Math.round((+p.amount || 0) * +p.split) / 100; return +p.amount || 0 }
function payNet(p) { if (isNum(p.net)) return +p.net; return Math.max(0, payRecv(p) - (+p.xfer || 0)) }
function firmSpend(S) {
  const m = {}; const row = f => (m[f] ||= { firm: f, blownN: 0, blownFees: 0, liveN: 0, liveFees: 0, paid: 0, payN: 0 });
  for (const b of Object.values(S.blown || {})) { const r = row(b.firm || 'personal'); r.blownN += Math.max(1, +b.count || 1); r.blownFees += blownCost(b) }
  for (const a of Object.values(S.accounts)) { const r = row(a.firm || 'personal'); if (a.status === 'blown') { r.blownN++; r.blownFees += acctCost(a) } else { r.liveN++; r.liveFees += acctCost(a) } }
  for (const p of Object.values(S.payouts)) { const r = row(payoutFirm(S, p) || 'personal'); if (!p.account && +p.fee) { r.liveFees += +p.fee; r.payFees = (r.payFees || 0) + +p.fee } if (p.status === 'paid') { r.paid += payNet(p); r.gross = (r.gross || 0) + (+p.amount || 0); r.payN++ } }
  return Object.values(m).map(r => ({ ...r, spent: r.blownFees + r.liveFees, net: r.paid - r.blownFees - r.liveFees })).filter(r => r.spent || r.paid || r.blownN || r.liveN);
}
/* firms typed in by hand are stored as "x:<name>" and get a generated monogram */
const firmHue = n => { let h = 0; for (const ch of n) h = (h * 31 + ch.charCodeAt(0)) % 360; return h };
const customFirm = id => { const n = id.slice(2) || 'Other'; const h = firmHue(n); return { id, name: n, mono: n.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase(), c: [`hsl(${h} 45% 12%)`, `hsl(${h} 70% 55%)`], plans: ['Eval', 'Funded'], url: '', custom: true } };
const firmById = id => (typeof id === 'string' && id.startsWith('x:')) ? customFirm(id) : (FIRMS.find(f => f.id === id) || FIRMS[FIRMS.length - 1]);
const SIZE_PRESETS = {
  10000: { target: 1000, mll: 500, dll: 0 }, 25000: { target: 1500, mll: 1500, dll: 500 }, 50000: { target: 3000, mll: 2000, dll: 1000 },
  75000: { target: 4500, mll: 2500, dll: 1500 }, 100000: { target: 6000, mll: 3000, dll: 2000 }, 150000: { target: 9000, mll: 4500, dll: 3000 }, 200000: { target: 12000, mll: 6000, dll: 4000 }, 300000: { target: 20000, mll: 7500, dll: 5000 },
};

/* ---------- trade math ---------- */
function tradeCalc(t, settings) {
  const ins = instr(t.symbol);
  const pv = num(t.pv) ?? ins.pv;
  const q = +t.qty || 1, dir = t.side === 'short' ? -1 : 1;
  const e = num(t.entry), x = num(t.exit), s = num(t.stop), tg = num(t.target);
  const comm = (num(t.comPer) ?? settings?.commissions?.[normSym(t.symbol)] ?? ins.com ?? 0) * q;
  const fees = num(t.fees) ?? comm;
  let pnl = null;
  if (t.pnlManual && isNum(t.pnl)) pnl = +t.pnl;
  else if (e != null && x != null) pnl = (x - e) * dir * pv * q - fees;
  else if (isNum(t.pnl)) pnl = +t.pnl;
  const pts = e != null && x != null ? (x - e) * dir : null;
  const risk = e != null && s != null && s !== e ? Math.abs(e - s) * pv * q : (num(t.riskUsd) ?? null);
  const rr = e != null && s != null && tg != null && s !== e ? Math.abs(tg - e) / Math.abs(e - s) : null;
  return { pnl: pnl == null ? null : Math.round(pnl * 100) / 100, pts, risk, rr, fees, pv };
}
const tR = t => (t.risk && t.risk > 0 && t.pnl != null) ? t.pnl / t.risk : null;
const tTime = t => new Date(t.t || t.created || 0).getTime();
const tExit = t => t.tx ? new Date(t.tx).getTime() : tTime(t);
const holdMin = t => t.tx && t.t ? (new Date(t.tx) - new Date(t.t)) / 60000 : null;
const NYF = (() => { try { return new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: 'numeric', hour12: false }) } catch (e) { return null } })();
function nyHM(d) { d = new Date(d); if (!NYF) return d.getHours() + d.getMinutes() / 60; const p = NYF.formatToParts(d); const h = +p.find(x => x.type === 'hour').value % 24; const m = +p.find(x => x.type === 'minute').value; return h + m / 60 }
function sessionOf(t) { const h = nyHM(t.t); if (h >= 18 || h < 2) return 'Asia'; if (h < 8) return 'London'; if (h < 9.5) return 'NY Pre'; if (h < 11) return 'NY Open'; if (h < 12) return 'NY Late AM'; if (h < 13.5) return 'NY Lunch'; if (h < 16) return 'NY PM'; return 'After hours' }
const SESSIONS = ['Asia', 'London', 'NY Pre', 'NY Open', 'NY Late AM', 'NY Lunch', 'NY PM', 'After hours'];

/* ---------- stats ---------- */
function stats(ts) {
  const a = [...ts].filter(t => t.pnl != null).sort((x, y) => tExit(x) - tExit(y));
  let w = 0, l = 0, be = 0, gw = 0, gl = 0, cw = 0, cl = 0, mcw = 0, mcl = 0, eq = 0, peak = 0, mdd = 0, best = null, worst = null;
  let rS = 0, rN = 0, rW = 0, rWN = 0, rL = 0, rLN = 0, holdW = 0, holdWN = 0, holdL = 0, holdLN = 0;
  for (const t of a) {
    const p = t.pnl;
    if (p > 0) { w++; gw += p; cw++; cl = 0 } else if (p < 0) { l++; gl -= p; cl++; cw = 0 } else { be++ }
    mcw = Math.max(mcw, cw); mcl = Math.max(mcl, cl);
    eq += p; peak = Math.max(peak, eq); mdd = Math.max(mdd, peak - eq);
    if (!best || p > best.pnl) best = t; if (!worst || p < worst.pnl) worst = t;
    const r = tR(t); if (r != null) { rS += r; rN++; if (p > 0) { rW += r; rWN++ } else if (p < 0) { rL += r; rLN++ } }
    const h = holdMin(t); if (h != null) { if (p > 0) { holdW += h; holdWN++ } else if (p < 0) { holdL += h; holdLN++ } }
  }
  const n = a.length;
  return {
    n, w, l, be, wr: (w + l) ? w / (w + l) : 0, net: gw - gl, gw, gl, pf: gl ? gw / gl : (gw ? Infinity : 0),
    avgW: w ? gw / w : 0, avgL: l ? gl / l : 0, exp: n ? (gw - gl) / n : 0, payoff: (l && w) ? (gw / w) / (gl / l) : null,
    expR: rN ? rS / rN : null, avgWR: rWN ? rW / rWN : null, avgLR: rLN ? rL / rLN : null, rN, totR: rS,
    best, worst, mcw, mcl, mdd, holdW: holdWN ? holdW / holdWN : null, holdL: holdLN ? holdL / holdLN : null, cur: cw ? cw : -cl,
  };
}
function groupBy(ts, f) { const m = new Map(); for (const t of ts) { const ks = f(t); for (const k of (Array.isArray(ks) ? ks : [ks])) { if (k == null || k === '') continue; if (!m.has(k)) m.set(k, []); m.get(k).push(t) } } return m }
function byDay(ts) { const m = {}; for (const t of ts) { if (t.pnl == null) continue; const k = dayKey(t.t); (m[k] ||= { pnl: 0, n: 0, w: 0, l: 0, trades: [] }); m[k].pnl += t.pnl; m[k].n++; if (t.pnl > 0) m[k].w++; else if (t.pnl < 0) m[k].l++; m[k].trades.push(t) } return m }
function equitySeries(ts) { const a = [...ts].filter(t => t.pnl != null).sort((x, y) => tExit(x) - tExit(y)); let eq = 0; return a.map(t => { eq += t.pnl; return { t: tExit(t), v: eq, tr: t } }) }

/* Compound Score — five spokes, 0-100 */
function scoreOf(ts, days) {
  const s = stats(ts);
  const wr = clamp((s.wr - .25) / (.65 - .25) * 100);
  const pf = s.pf === Infinity ? 100 : clamp((s.pf - .8) / (2.5 - .8) * 100);
  const ex = s.expR != null ? clamp((s.expR + .25) / .85 * 100) : (s.avgL ? clamp((s.exp / s.avgL + .25) / .85 * 100) : 50);
  const jr = ts.length ? sum(ts, t => ((t.notes || '').length > 12 ? .3 : 0) + (t.grade ? .2 : 0) + ((t.shots || []).length || t.tv ? .25 : 0) + (t.strategy ? .25 : 0)) / ts.length * 100 : 0;
  const traded = Object.keys(byDay(ts));
  const reviewed = traded.filter(k => (days[k]?.review?.text || '').trim().length > 5).length;
  const jour = clamp(jr * .7 + (traded.length ? reviewed / traded.length * 100 : 0) * .3);
  const kept = ts.filter(t => t.rules === true).length, broke = ts.filter(t => t.rules === false).length;
  const mist = ts.filter(t => (t.mistakes || []).length).length;
  const disc = ts.length ? clamp(((kept + (ts.length - kept - broke) * .6) / ts.length) * 100 - mist / ts.length * 35) : 0;
  const spokes = [{ k: 'Win rate', v: wr }, { k: 'Profit factor', v: pf }, { k: 'Expectancy', v: ex }, { k: 'Journaling', v: jour }, { k: 'Discipline', v: disc }];
  const total = Math.round(sum(spokes, x => x.v) / 5);
  return { total: ts.length ? total : 0, spokes, s };
}

/* Monte Carlo: pass vs blow probability against an account's limits */
function monteCarlo(pnls, { toGo, room, maxTrades = 200, runs = 3000, dll = 0, perDay = 3 }) {
  if (pnls.length < 5) return null;
  let pass = 0, blow = 0, tradesToPass = [];
  const curves = [];
  for (let r = 0; r < runs; r++) {
    let eq = 0, peak = 0, k = 0, day = 0, dayN = 0; const curve = r < 60 ? [0] : null; let res = 0;
    for (k = 0; k < maxTrades; k++) {
      const p = pnls[(Math.random() * pnls.length) | 0];
      if (dayN >= perDay) { day = 0; dayN = 0 }
      eq += p; day += p; dayN++;
      peak = Math.max(peak, eq);
      if (curve) curve.push(eq);
      if (toGo != null && eq >= toGo) { res = 1; break }
      if (room != null && eq <= -room) { res = -1; break }
      if (dll && day <= -dll) { day = 0; dayN = perDay }
    }
    if (res === 1) { pass++; tradesToPass.push(k + 1) } else if (res === -1) blow++;
    if (curve) curves.push(curve);
  }
  tradesToPass.sort((a, b) => a - b);
  return { pass: pass / runs, blow: blow / runs, open: (runs - pass - blow) / runs, med: tradesToPass.length ? tradesToPass[tradesToPass.length >> 1] : null, curves };
}

/* ---------- prop account math ---------- */
function acctState(a, trades, adj) {
  const start = +a.size || +a.start || 0;
  const mine = trades.filter(t => t.account === a.id && t.pnl != null).sort((x, y) => tExit(x) - tExit(y));
  const adjs = (adj || []).slice().sort((x, y) => new Date(x.d) - new Date(y.d));
  // balance events: trades + manual balance syncs
  const ev = [...mine.map(t => ({ d: tExit(t), v: t.pnl, k: dayKey(t.t) })), ...adjs.map(x => ({ d: new Date(x.d).getTime(), v: x.v, k: dayKey(x.d) }))].sort((x, y) => x.d - y.d);
  let bal = start, peak = start, eodPeak = start; const days = {}; const hist = [{ d: a.created || 0, b: start }];
  let lastK = null;
  for (const e of ev) {
    if (lastK && e.k !== lastK) eodPeak = Math.max(eodPeak, bal);
    bal += e.v; peak = Math.max(peak, bal); lastK = e.k; days[e.k] = (days[e.k] || 0) + e.v; hist.push({ d: e.d, b: bal });
  }
  if (lastK && lastK !== todayKey()) eodPeak = Math.max(eodPeak, bal);
  const mll = +a.mll || 0;
  const lockFloor = start + (a.lock != null && a.lock !== '' ? +a.lock : 100);
  let floor;
  if (a.dd === 'static' || !mll) floor = start - mll;
  else { const p = a.dd === 'intraday' ? peak : eodPeak; floor = Math.min(p - mll, lockFloor) }
  const profit = bal - start;
  const target = +a.target || 0;
  const today = days[todayKey()] || 0;
  const dll = +a.dll || 0;
  const profDays = Object.values(days).filter(v => v > 0);
  const maxDay = profDays.length ? Math.max(...profDays) : 0;
  const totPos = sum(profDays);
  const consUsed = profit > 0 && maxDay ? maxDay / profit : 0;
  const consLimit = +a.cons ? +a.cons / 100 : 0;
  const consNeed = consLimit && maxDay ? Math.max(0, maxDay / consLimit - profit) : 0;
  return {
    start, bal, peak, eodPeak, floor, left: bal - floor, profit, target, toGo: target ? Math.max(0, target - profit) : null,
    prog: target ? clamp(profit / target * 100, 0, 100) : null, today, dllLeft: dll ? dll + Math.min(0, today) : null, dll,
    days, tradingDays: Object.keys(days).length, maxDay, consUsed, consLimit, consOk: !consLimit || consUsed <= consLimit, consNeed, trades: mine, hist,
  };
}

/* ---------- CSV ---------- */
function parseCSV(text) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++ } else q = false } else f += c }
    else if (c === '"') q = true; else if (c === ',' || c === ';' || c === '\t') { row.push(f); f = '' } else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = '' } else f += c;
  }
  if (f !== '' || row.length) { row.push(f); rows.push(row) }
  return rows.filter(r => r.some(x => String(x).trim() !== ''));
}
const moneyParse = s => { if (s == null) return null; s = String(s).trim(); if (!s) return null; const neg = /^\(.*\)$/.test(s) || /^-/.test(s.replace(/[$\s]/g, '')); const v = parseFloat(s.replace(/[^0-9.]/g, '')); return isNaN(v) ? null : (neg ? -v : v) };
function parseDateLoose(s) { if (s == null || s === '') return null; s = String(s).trim(); if (/^\d{9,10}$/.test(s)) return new Date(+s * 1000); if (/^\d{12,13}$/.test(s)) return new Date(+s); let d = new Date(s); if (!isNaN(d)) return d; const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})[ T]?(\d{1,2})?:?(\d{2})?:?(\d{2})?\s*(AM|PM)?/i); if (m) { let y = +m[3]; if (y < 100) y += 2000; let h = +(m[4] || 0); if (m[7]) { if (/pm/i.test(m[7]) && h < 12) h += 12; if (/am/i.test(m[7]) && h === 12) h = 0 } return new Date(y, +m[1] - 1, +m[2], h, +(m[5] || 0), +(m[6] || 0)) } return null }

/* ---------- STORE: cloud (db capability, private to you) with local fallback ---------- */
const COLLS = ['trades', 'accounts', 'payouts', 'strategies', 'notes', 'days', 'chats', 'charts', 'boards', 'adjust', 'blown', 'media'];
const emptyState = () => { const s = { settings: { ...DEFAULT_SETTINGS }, report: null }; COLLS.forEach(c => s[c] = {}); return s };
const store = {
  s: emptyState(), v: 0, subs: new Set(), mode: 'boot', root: null, uid: null, q: new Map(), timers: {}, ready: {}, localPending: null, caps: {},
  on(f) { this.subs.add(f); return () => this.subs.delete(f) },
  emit() { this.v++; for (const f of this.subs) f(this.v); this.persistSoon() },
  load(x) { const s = emptyState(); if (x) { s.settings = { ...DEFAULT_SETTINGS, ...(x.settings || {}) }; s.report = x.report || null; COLLS.forEach(c => s[c] = { ...(x[c] || {}) }) } this.s = s },
  key() { return this.mode === 'cloud' ? 'compound.cache.' + this.uid : 'compound.local' },
  persistSoon() { clearTimeout(this.pt); this.pt = setTimeout(() => { if (this.mode === 'boot' || this.mode === 'connecting') return; if (!LS.set(this.key(), this.s) && this.mode === 'local') toast('Browser storage is full. Export a backup from Settings.') }, 700) },
  async boot() {
    const local = LS.get('compound.local', null);
    this.load(local); this.mode = 'connecting'; this.emit();
    if (typeof NEEDS_SETUP !== 'undefined' && NEEDS_SETUP) { this.mode = 'setup'; this.emit(); return }
    if (typeof STANDALONE !== 'undefined' && STANDALONE) {
      this.backend = 'supabase'; this.caps.sample = makeAnthropicSample(); this.caps.downloads = fileDownloads;
      this.sb = supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'compound.auth' } });
      this.sb.auth.onAuthStateChange((ev, ses) => { if (ev === 'SIGNED_OUT') { this.unsubs.forEach(u => { try { u() } catch (e) { } }); this.unsubs = []; this.mode = 'login'; this.emit() } });
      let ses = null; try { ses = (await this.sb.auth.getSession()).data.session } catch (e) { }
      if (local && COLLS.some(c => Object.keys(local[c] || {}).length)) this.localPending = local;
      if (!ses) { this.mode = 'login'; this.emit(); return }
      return this.startSb(ses.user.id);
    }
    let db = null, user = null, uidv = null;
    try { if (window.claude?.use) { [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); uidv = user ? await user.id() : null } } catch (e) { }
    try { if (window.claude?.use) { claude.use('sample').then(x => { this.caps.sample = x; this.emit() }); claude.use('assets').then(x => { this.caps.assets = x }); claude.use('downloads').then(x => { this.caps.downloads = x; this.emit() }) } } catch (e) { }
    if (!db || !uidv) { this.mode = 'local'; this.emit(); return }
    this.uid = uidv; this.mode = 'cloud';
    const cache = LS.get(this.key(), null); this.load(cache);
    if (local && COLLS.some(c => Object.keys(local[c] || {}).length)) this.localPending = local;
    this.root = db.doc(`data/users/${uidv}/j`);
    this.subscribe(); this.wakeOnce();
  },
  async startSb(uidv) {
    this.uid = uidv; this.mode = 'cloud'; this.email = (await this.sb.auth.getUser()).data.user?.email || '';
    const cache = LS.get(this.key(), null); this.load(cache);
    this.root = makeSbDB(this.sb, uidv).root;
    this.subscribe(); this.wakeOnce(); this.emit();
  },
  async signOut() { try { await this.sb.auth.signOut() } catch (e) { } this.load(null); this.mode = 'login'; this.emit() },
  wakeOnce() {
    if (this.woke) return; this.woke = true;
    // keep every device live: re-open listeners when the app returns to the foreground or the network comes back
    const wake = () => { if (document.visibilityState === 'visible' && this.mode === 'cloud') { if (this.dead) this.subscribe(); else this.refresh() } };
    document.addEventListener('visibilitychange', wake); addEventListener('online', wake); addEventListener('focus', wake); addEventListener('pageshow', wake);
    if (this.backend === 'supabase') setInterval(() => { if (document.visibilityState === 'visible') this.refresh() }, 120000);
  },
  unsubs: [], dead: false, lastSync: 0, syncErr: false,
  subscribe() {
    this.unsubs.forEach(u => { try { u() } catch (e) { } }); this.unsubs = []; this.dead = false;
    const err = e => { if (e?.code === 'revoked') { this.mode = 'local'; this.emit(); return } this.dead = true; this.syncErr = true; this.emit(); clearTimeout(this.rt); this.rt = setTimeout(() => this.mode === 'cloud' && this.subscribe(), 4000) };
    const seen = () => { this.lastSync = Date.now(); this.syncErr = false };
    this.unsubs.push(this.root.onSnapshot(snap => { if (snap.exists) { const d = snap.data(); this.s.settings = { ...DEFAULT_SETTINGS, ...(d.settings || {}) }; this.s.report = d.report || null } this.ready.root = true; seen(); this.emit() }, err));
    for (const c of COLLS) this.unsubs.push(this.root.collection(c).onSnapshot(snap => { const o = {}; for (const d of snap.docs) if (d.exists) o[d.id] = d.data(); this.s[c] = o; this.ready[c] = true; seen(); this.emit() }, err));
  },
  async refresh() {
    if (this.mode !== 'cloud' || Date.now() - this.lastSync < 5000) return;
    try {
      const [r, ...cs] = await Promise.all([this.root.get(), ...COLLS.map(c => this.root.collection(c).get())]);
      if (r.exists) { const d = r.data(); this.s.settings = { ...DEFAULT_SETTINGS, ...(d.settings || {}) }; this.s.report = d.report || null }
      COLLS.forEach((c, i) => { const o = {}; for (const d of cs[i].docs) if (d.exists) o[d.id] = d.data(); this.s[c] = o });
      this.lastSync = Date.now(); this.syncErr = false; this.emit();
    } catch (e) { this.subscribe() }
  },
  write(path, fn) { const prev = this.q.get(path) || Promise.resolve(); const p = prev.then(fn).catch(e => this.fail(e)); this.q.set(path, p); return p },
  fail(e) { console.warn('save failed', e); if (e?.code === 'quota_exceeded') toast('Storage is full. Delete old charts or screenshots.'); else if (e?.code === 'invalid_argument') toast('That item was too large to save.'); else if (e?.code === 'unavailable') toast('Connection hiccup. Retrying on next change.') },
  put(c, obj, delay) {
    obj = { ...obj, u: Date.now() }; if (!obj.id) obj.id = uid();
    this.s[c] = { ...this.s[c], [obj.id]: obj }; this.emit();
    if (this.mode === 'cloud') {
      const key = c + '/' + obj.id; const go = () => this.write(key, () => this.root.collection(c).doc(obj.id).set(clean(this.s[c][obj.id] || obj)));
      clearTimeout(this.timers[key]); if (delay) this.timers[key] = setTimeout(go, delay); else go();
    }
    return obj;
  },
  patch(c, id, p, delay) { const o = this.s[c][id]; if (!o) return; return this.put(c, { ...o, ...p }, delay) },
  del(c, id) { const n = { ...this.s[c] }; delete n[id]; this.s[c] = n; this.emit(); if (this.mode === 'cloud') this.write(c + '/' + id, () => this.root.collection(c).doc(id).delete()) },
  setSettings(p) { this.s.settings = { ...this.s.settings, ...p }; this.emit(); this.saveRoot() },
  setReport(r) { this.s.report = r; this.emit(); this.saveRoot() },
  saveRoot() { if (this.mode !== 'cloud') return; clearTimeout(this.timers.root); this.timers.root = setTimeout(() => this.write('root', () => this.root.set(clean({ settings: this.s.settings, report: this.s.report }))), 450) },
  async migrateLocal() { const L = this.localPending; if (!L) return; let n = 0; for (const c of COLLS) for (const o of Object.values(L[c] || {})) { if (!this.s[c][o.id]) { this.put(c, o); n++ } } if (L.settings) this.setSettings({ ...L.settings, ...this.s.settings }); this.localPending = null; LS.del('compound.local'); this.emit(); toast(`Moved ${n} items into your synced journal`) },
  dismissLocal() { this.localPending = null; this.emit() },
  /* bars for the price-action chart, chunked into docs */
  barCache: {},
  async putBars(id, bars) {
    this.barCache[id] = bars;
    const flat = bars.map(b => [b.time, b.open, b.high, b.low, b.close, b.volume || 0]);
    const CH = 3500, chunks = [];
    for (let i = 0; i < flat.length; i += CH) chunks.push(flat.slice(i, i + CH));
    if (this.mode === 'cloud') { const col = this.root.collection('bars'); for (let i = 0; i < chunks.length; i++) await this.write('bars/' + id + '_' + i, () => col.doc(id + '_' + i).set({ chartId: id, i, d: JSON.stringify(chunks[i]) })) }
    else LS.set('compound.bars.' + id, flat);
    return chunks.length;
  },
  async getBars(id) {
    if (this.barCache[id]) return this.barCache[id];
    let flat = [];
    if (this.mode === 'cloud') { const snap = await this.root.collection('bars').where('chartId', '==', id).get(); const docs = snap.docs.map(d => d.data()).sort((a, b) => a.i - b.i); for (const d of docs) flat = flat.concat(JSON.parse(d.d)) }
    else flat = LS.get('compound.bars.' + id, []);
    const bars = flat.map(r => ({ time: r[0], open: r[1], high: r[2], low: r[3], close: r[4], volume: r[5] }));
    this.barCache[id] = bars; return bars;
  },
  async delBars(id, chunks) { delete this.barCache[id]; if (this.mode === 'cloud') { for (let i = 0; i < (chunks || 20); i++) this.write('bars/' + id + '_' + i, () => this.root.collection('bars').doc(id + '_' + i).delete()) } else LS.del('compound.bars.' + id) },
};
function useStore() { const [, set] = useState(0); useEffect(() => { set(store.v); return store.on(v => set(v)) }, []); return store.s }

/* ---------- images: asset upload when available, else compressed inline ---------- */
async function shrinkImage(blob, max = 1600, q = .82) {
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url });
    const sc = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return await new Promise(res => c.toBlob(b => res(b), 'image/jpeg', q));
  } finally { URL.revokeObjectURL(url) }
}
const blobToData = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b) });
async function saveImage(blob) {
  const assets = store.caps.assets;
  if (assets && store.mode === 'cloud') {
    try { const small = await shrinkImage(blob, 2200, .88); const r = await assets.upload(small || blob); return { id: r.id, url: r.url } } catch (e) { console.warn(e) }
  }
  let b = await shrinkImage(blob, 1280, .74); let d = await blobToData(b);
  if (d.length > 170000) { b = await shrinkImage(blob, 900, .62); d = await blobToData(b) }
  return { id: uid(), url: d };
}

/* ---------- derived view of trades (filters, mode, copies) ---------- */
function computeTrades(S, f = {}) {
  const acc = S.accounts;
  let all = Object.values(S.trades).map(t => { const c = tradeCalc(t, S.settings); return { ...t, pnl: c.pnl, risk: c.risk, rr: c.rr, pts: c.pts, fees: c.fees } });
  all.sort((a, b) => tTime(b) - tTime(a));
  const mode = f.mode || 'live';
  let ts = all.filter(t => { const m = t.mode || (acc[t.account]?.mode) || 'live'; return mode === 'all' || m === mode });
  const sel = f.accounts && f.accounts.length ? new Set(f.accounts) : (f.account && f.account !== 'all' ? new Set([f.account]) : null);
  if (sel) ts = ts.filter(t => sel.has(t.account));
  if ((!sel || sel.size > 1) && S.settings.dedupeCopies && f.dedupe !== false) { const leads = new Set(ts.filter(t => t.group && t.lead).map(t => t.group)); const seen = new Set(); ts = ts.filter(t => { if (!t.group) return true; if (leads.has(t.group)) return !!t.lead; if (seen.has(t.group)) return false; seen.add(t.group); return true }) }
  return { all, ts };
}

function scopeLabel(S, F) { const ids = (F.accounts || []).filter(id => S.accounts[id]); if (!ids.length) return 'All accounts'; if (ids.length === 1) return S.accounts[ids[0]].label || firmById(S.accounts[ids[0]].firm).name; return ids.length + ' accounts' }

/* ---------- markets: futures (contracts) vs CFD (lots) ---------- */
function acctMarket(a) { return a ? (a.market || firmById(a.firm).market || 'futures') : 'futures' }
function isCfdAcct(S, id) { return acctMarket(S.accounts[id]) === 'cfd' }
/* per-trade fields an account forces: CFD lots use the account's $/point for index CFDs, its per-lot commission and pip size */
const CFD_PPL = 10; /* Tradeify FX / MT5 NAS100: contract size 10, so $10 per point per 1.00 lot */
/* v2: NAS100 used $1/pt/lot; real MT5 contract is $10. Fixes accounts still on the old default and their saved trades. */
function migrateCfdPV(S) {
  const ids = Object.values(S.accounts).filter(a => acctMarket(a) === 'cfd' && (a.ppl == null || a.ppl === '' || +a.ppl === 1)).map(a => a.id);
  for (const id of ids) store.put('accounts', { ...S.accounts[id], ppl: CFD_PPL });
  let n = 0; for (const t of Object.values(S.trades)) { if (!ids.includes(t.account) || !instr(t.symbol).idx) continue; if (t.pv == null || +t.pv === 1) { store.put('trades', { ...t, pv: CFD_PPL }); n++ } }
  store.setSettings({ cfdV: 2 }); return n;
}
function acctExtras(S, id, sym) {
  const a = S.accounts[id]; if (acctMarket(a) !== 'cfd') return { pv: undefined, comPer: undefined, unit: undefined, pip: undefined };
  const ins = instr(sym); const ppl = num(a.ppl) ?? CFD_PPL;
  return { pv: ins.idx ? ppl : undefined, comPer: num(a.lotCom) ?? 0, unit: 'lot', pip: num(a.pip) ?? 1 };
}
const unitOf = t => t && t.unit === 'lot' ? 'lots' : 'ct';
const qtyFmt = t => { const q = +t.qty || 0; return (t.unit === 'lot' ? (Math.round(q * 100) / 100).toString() : q) + ' ' + unitOf(t) };

/* equivalent symbol when a trade is copied across markets (NAS100 CFD <-> MNQ futures etc.) */
const FAM_FUT = { NQ: 'MNQ', ES: 'MES', YM: 'MYM', RTY: 'M2K', GC: 'MGC', CL: 'MCL' }, FAM_CFD = { NQ: 'NAS100', ES: 'US500', YM: 'US30', GC: 'XAUUSD', DAX: 'GER40' };
function symForAcct(S, id, sym) {
  if (!id || !S.accounts[id]) return sym; const cfd = isCfdAcct(S, id); const ins = instr(sym);
  if (cfd && !ins.cfd) return FAM_CFD[ins.fam] || sym;
  if (!cfd && ins.cfd) { const d = S.settings.defaultSymbol; if (d && instr(d).fam === ins.fam && !instr(d).cfd) return d; return FAM_FUT[ins.fam] || sym }
  return sym;
}
