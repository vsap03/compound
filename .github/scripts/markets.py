"""Market data for Compound's Global Intelligence, Quarterly Theory and Backtest sections.
Free Yahoo Finance chart API. Usage: markets.py summary OUTDIR  |  markets.py bars OUTDIR"""
import json, sys, time, os, socket, urllib.request, urllib.parse, datetime as dt
socket.setdefaulttimeout(20)

SYMS = {  # app symbol: (yahoo ticker, display name, group, price decimals)
    'NQ': ('NQ=F', 'Nasdaq 100', 'Indices', 2), 'ES': ('ES=F', 'S&P 500', 'Indices', 2), 'YM': ('YM=F', 'Dow Jones', 'Indices', 0),
    'RTY': ('RTY=F', 'Russell 2000', 'Indices', 1), 'GC': ('GC=F', 'Gold', 'Metals', 1), 'SI': ('SI=F', 'Silver', 'Metals', 3),
    'CL': ('CL=F', 'Crude oil', 'Energy', 2), 'DXY': ('DX-Y.NYB', 'Dollar index', 'Dollar', 3),
    'EURUSD': ('EURUSD=X', 'EUR/USD', 'FX', 5), 'GBPUSD': ('GBPUSD=X', 'GBP/USD', 'FX', 5), 'USDJPY': ('USDJPY=X', 'USD/JPY', 'FX', 3),
    'AUDUSD': ('AUDUSD=X', 'AUD/USD', 'FX', 5), 'USDCAD': ('USDCAD=X', 'USD/CAD', 'FX', 5), 'USDCHF': ('USDCHF=X', 'USD/CHF', 'FX', 5),
    'NZDUSD': ('NZDUSD=X', 'NZD/USD', 'FX', 5), 'GBPJPY': ('GBPJPY=X', 'GBP/JPY', 'FX', 3), 'EURJPY': ('EURJPY=X', 'EUR/JPY', 'FX', 3),
    'BTC': ('BTC-USD', 'Bitcoin', 'Crypto', 0), 'VIX': ('^VIX', 'VIX', 'Volatility', 2), 'US10Y': ('^TNX', 'US 10Y yield', 'Rates', 3),
}
UA = {'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36', 'Accept': 'application/json'}

def chart(tk, interval, rng):
    for host in ('query1', 'query2'):
        url = f'https://{host}.finance.yahoo.com/v8/finance/chart/{urllib.parse.quote(tk)}?interval={interval}&range={rng}&includePrePost=true'
        for a in range(2):
            try:
                with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
                    j = json.load(r)
                res = j['chart']['result'][0]; q = res['indicators']['quote'][0]; ts = res.get('timestamp') or []
                rows = [(t, o, h, l, c) for t, o, h, l, c in zip(ts, q['open'], q['high'], q['low'], q['close']) if None not in (o, h, l, c)]
                return rows, res.get('meta', {})
            except Exception as e:
                print('retry', host, tk, interval, repr(e)[:120], flush=True); time.sleep(1 + a)
    return [], {}

def pack(rows, d):
    f = lambda v: round(v, d)
    return {'t': [r[0] for r in rows], 'o': [f(r[1]) for r in rows], 'h': [f(r[2]) for r in rows], 'l': [f(r[3]) for r in rows], 'c': [f(r[4]) for r in rows]}

def summary(out):
    data = {}
    for k, (tk, name, grp, d) in SYMS.items():
        daily, meta = chart(tk, '1d', '2y'); hourly, _ = chart(tk, '60m', '1mo'); print(k, len(daily), len(hourly), flush=True)
        if not daily: continue
        data[k] = {'name': name, 'g': grp, 'd': d, 'tz': meta.get('exchangeTimezoneName', ''), 'px': meta.get('regularMarketPrice'), 'prev': meta.get('chartPreviousClose'),
                   'D': pack(daily, d), 'H': pack(hourly, d)}
        time.sleep(.4)
    if not data: sys.exit('yahoo unreachable')
    json.dump({'at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'syms': data}, open(os.path.join(out, 'market.json'), 'w'), separators=(',', ':'))
    print('market.json', len(data), 'symbols')

BARS = {'5m': ('5m', '60d', ['NQ', 'ES', 'GC', 'EURUSD', 'GBPUSD', 'YM']), '15m': ('15m', '60d', None), '1h': ('60m', '730d', None), '1d': ('1d', '10y', None)}
REPLAY = ['NQ', 'ES', 'YM', 'RTY', 'GC', 'CL', 'EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'GBPJPY', 'BTC']
def bars(out):
    os.makedirs(os.path.join(out, 'bars'), exist_ok=True); idx = {}
    for tf, (iv, rng, only) in BARS.items():
        for k in (only or REPLAY):
            tk, name, grp, d = SYMS[k]; rows, _ = chart(tk, iv, rng)
            if len(rows) < 50: continue
            json.dump(pack(rows, d), open(os.path.join(out, 'bars', f'{k}_{tf}.json'), 'w'), separators=(',', ':'))
            idx.setdefault(k, {'name': name, 'd': d, 'tf': {}})['tf'][tf] = [rows[0][0], rows[-1][0], len(rows)]
            time.sleep(.4)
    json.dump({'at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'syms': idx}, open(os.path.join(out, 'bars', 'index.json'), 'w'), separators=(',', ':'))
    print('bars', sum(len(v['tf']) for v in idx.values()), 'files')

if __name__ == '__main__':
    os.makedirs(sys.argv[2], exist_ok=True)
    {'summary': summary, 'bars': bars}[sys.argv[1]](sys.argv[2])
