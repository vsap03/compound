"""Market data for Compound's Global Intelligence, Quarterly Theory and Backtest sections.
Free Yahoo Finance chart API. Usage: markets.py summary OUTDIR  |  markets.py bars OUTDIR"""
import json, sys, time, os, socket, urllib.request, urllib.parse, datetime as dt
socket.setdefaulttimeout(20)

SYMS = {  # app symbol: (CNBC symbol, display name, group, price decimals)
    'NQ': ('@ND.1', 'Nasdaq 100', 'Indices', 2), 'ES': ('@SP.1', 'S&P 500', 'Indices', 2), 'YM': ('@DJ.1', 'Dow Jones', 'Indices', 0),
    'GC': ('@GC.1', 'Gold', 'Metals', 1), 'SI': ('@SI.1', 'Silver', 'Metals', 3), 'CL': ('@CL.1', 'Crude oil', 'Energy', 2), 'DXY': ('.DXY', 'Dollar index', 'Dollar', 3),
    'EURUSD': ('EUR=', 'EUR/USD', 'FX', 5), 'GBPUSD': ('GBP=', 'GBP/USD', 'FX', 5), 'USDJPY': ('JPY=', 'USD/JPY', 'FX', 3), 'AUDUSD': ('AUD=', 'AUD/USD', 'FX', 5),
    'USDCAD': ('CAD=', 'USD/CAD', 'FX', 5), 'USDCHF': ('CHF=', 'USD/CHF', 'FX', 5), 'NZDUSD': ('NZD=', 'NZD/USD', 'FX', 5), 'GBPJPY': ('GBPJPY=', 'GBP/JPY', 'FX', 3), 'EURJPY': ('EURJPY=', 'EUR/JPY', 'FX', 3),
    'BTC': ('BTC.CM=', 'Bitcoin', 'Crypto', 0), 'VIX': ('.VIX', 'VIX', 'Volatility', 2), 'US10Y': ('US10Y', 'US 10Y yield', 'Rates', 3),
}
UA = {'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36', 'Accept': 'application/json'}
CHUNK = {'5M': 12, '1H': 120, '1D': 4000}  # days per request

def chart(tk, bt, days):
    """CNBC bars, fetched in chunks, oldest first: list of (unix sec, o, h, l, c)."""
    end = dt.datetime.now(dt.timezone.utc) + dt.timedelta(days=1); start = end - dt.timedelta(days=days); rows = {}; cur = start
    while cur < end:
        nxt = min(end, cur + dt.timedelta(days=CHUNK[bt])); f = lambda d: d.strftime('%Y%m%d%H%M%S')
        url = f'https://ts-api.cnbc.com/harmony/app/bars/{urllib.parse.quote(tk, safe="@.=")}/{bt}/{f(cur)}/{f(nxt)}/adjusted/EST5EDT.json'
        for a in range(2):
            try:
                with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r: j = json.load(r)
                for b in (j.get('barData') or {}).get('priceBars') or []:
                    try: rows[int(b['tradeTimeinMills']) // 1000] = (float(b['open']), float(b['high']), float(b['low']), float(b['close']))
                    except Exception: pass
                break
            except Exception as e:
                print('retry', tk, bt, repr(e)[:120], flush=True); time.sleep(1 + a)
        cur = nxt; time.sleep(.15)
    return [(t, *rows[t]) for t in sorted(rows)], {}

def agg(rows, sec):
    out = []; cur = None
    for t, o, h, l, c in rows:
        k = t - t % sec
        if cur and cur[0] == k: cur = (k, cur[1], max(cur[2], h), min(cur[3], l), c)
        else:
            if cur: out.append(cur)
            cur = (k, o, h, l, c)
    if cur: out.append(cur)
    return out

def pack(rows, d):
    f = lambda v: round(v, d)
    return {'t': [r[0] for r in rows], 'o': [f(r[1]) for r in rows], 'h': [f(r[2]) for r in rows], 'l': [f(r[3]) for r in rows], 'c': [f(r[4]) for r in rows]}

def summary(out):
    data = {}
    for k, (tk, name, grp, d) in SYMS.items():
        daily, meta = chart(tk, '1D', 760); hourly, _ = chart(tk, '1H', 35); print(k, len(daily), len(hourly), flush=True)
        if not daily: continue
        data[k] = {'name': name, 'g': grp, 'd': d, 'px': (hourly or daily)[-1][4], 'prev': daily[-2][4] if len(daily) > 1 else None,
                   'D': pack(daily, d), 'H': pack(hourly, d)}
    if not data: sys.exit('cnbc unreachable')
    json.dump({'at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'syms': data}, open(os.path.join(out, 'market.json'), 'w'), separators=(',', ':'))
    print('market.json', len(data), 'symbols')

REPLAY = ['NQ', 'ES', 'YM', 'GC', 'SI', 'CL', 'EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'GBPJPY', 'BTC']
def bars(out):
    os.makedirs(os.path.join(out, 'bars'), exist_ok=True); idx = {}
    def save(k, tf, rows, name, d):
        if len(rows) < 50: return
        json.dump(pack(rows, d), open(os.path.join(out, 'bars', f'{k}_{tf}.json'), 'w'), separators=(',', ':'))
        idx.setdefault(k, {'name': name, 'd': d, 'tf': {}})['tf'][tf] = [rows[0][0], rows[-1][0], len(rows)]
    for k in REPLAY:
        tk, name, grp, d = SYMS[k]
        m5, _ = chart(tk, '5M', 60); save(k, '5m', m5, name, d); save(k, '15m', agg(m5, 900), name, d)
        h1, _ = chart(tk, '1H', 730); save(k, '1h', h1, name, d)
        d1, _ = chart(tk, '1D', 3650); save(k, '1d', d1, name, d)
        print(k, len(m5), len(h1), len(d1), flush=True)
    json.dump({'at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'syms': idx}, open(os.path.join(out, 'bars', 'index.json'), 'w'), separators=(',', ':'))
    print('bars', sum(len(v['tf']) for v in idx.values()), 'files')

if __name__ == '__main__':
    os.makedirs(sys.argv[2], exist_ok=True)
    {'summary': summary, 'bars': bars}[sys.argv[1]](sys.argv[2])
