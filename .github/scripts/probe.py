import urllib.request, http.cookiejar, json, socket
socket.setdefaulttimeout(20)
UA='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
cj=http.cookiejar.CookieJar(); op=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj)); op.addheaders=[('User-Agent',UA)]
def t(name,url,n=300):
    try:
        r=op.open(url); b=r.read(); print(name,'OK',r.status,len(b),b[:n])
        return b
    except Exception as e: print(name,'ERR',repr(e)[:150])
t('fc','https://fc.yahoo.com',50)
cr=t('crumb','https://query2.finance.yahoo.com/v1/test/getcrumb',50)
c=(cr or b'').decode()
t('y-crumb','https://query2.finance.yahoo.com/v8/finance/chart/NQ=F?interval=1d&range=5d&crumb='+c,200)
t('y-nocrumb','https://query1.finance.yahoo.com/v8/finance/chart/NQ=F?interval=1d&range=5d',200)
t('stooq-d','https://stooq.com/q/d/l/?s=nq.f&i=d',200)
t('stooq-5','https://stooq.com/q/d/l/?s=eurusd&i=5',200)
t('stooq-h','https://stooq.com/q/d/l/?s=nq.f&i=60',200)
t('binance','https://api.binance.com/api/v3/klines?symbol=BTCUSDT&interval=5m&limit=3',200)
t('cnbc','https://quote.cnbc.com/quote-html-webservice/restQuote/symbolType/symbol?symbols=@NQ.1&requestMethod=itv&noform=1&partnerId=2&fund=1&exthrs=1&output=json',300)
t('cnbc-bars','https://ts-api.cnbc.com/harmony/app/bars/@NQ.1/5M/20251201000000/20251203000000/adjusted/EST5EDT.json',300)
t('investing','https://api.investing.com/api/financialdata/8874/historical/chart/?period=P1W&interval=PT5M&pointscount=120',200)
t('twelvedemo','https://api.twelvedata.com/time_series?symbol=EUR/USD&interval=5min&apikey=demo',200)
t('nasdaq','https://api.nasdaq.com/api/quote/NQ/chart?assetclass=futures',200)
t('frankfurter','https://api.frankfurter.app/latest',100)
t('cmegroup','https://www.cmegroup.com/CmeWS/mvc/Quotes/Future/146/G',200)
