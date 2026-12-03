import urllib.request, urllib.parse, json, socket
socket.setdefaulttimeout(20)
UA={'User-Agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'}
def t(name,url,n=260):
    try:
        b=urllib.request.urlopen(urllib.request.Request(url,headers=UA)).read(); print(name,'OK',len(b),b[:n])
    except Exception as e: print(name,'ERR',repr(e)[:150])
for s in ['@ND.1','@SP.1','@DJ.1','@GC.1','@CL.1','EUR=','GBP=','JPY=','.DXY','BTC.CM=','.VIX','US10Y','@RTY.1','@SI.1']:
    t('bars5m '+s,f'https://ts-api.cnbc.com/harmony/app/bars/{urllib.parse.quote(s) if False else s}/5M/20261125000000/20261203230000/adjusted/EST5EDT.json',220)
t('bars1D','https://ts-api.cnbc.com/harmony/app/bars/@ND.1/1D/20240101000000/20261203230000/adjusted/EST5EDT.json',220)
t('bars1H','https://ts-api.cnbc.com/harmony/app/bars/@ND.1/1H/20260901000000/20261203230000/adjusted/EST5EDT.json',220)
t('bars15','https://ts-api.cnbc.com/harmony/app/bars/@ND.1/15M/20261001000000/20261203230000/adjusted/EST5EDT.json',220)
t('quote','https://quote.cnbc.com/quote-html-webservice/restQuote/symbolType/symbol?symbols=@ND.1|EUR=|@GC.1&requestMethod=itv&noform=1&partnerId=2&fund=1&exthrs=1&output=json',500)
