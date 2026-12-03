"""Market-moving headlines from free RSS feeds, scored by impact. Usage: headlines.py OUTDIR"""
import json, sys, os, re, html, socket, urllib.request, datetime as dt, email.utils, xml.etree.ElementTree as ET

FEEDS = [
    ('investingLive', 'https://investinglive.com/feed/'),
    ('FXStreet', 'https://www.fxstreet.com/rss/news'),
    ('CNBC', 'https://www.cnbc.com/id/100003114/device/rss/rss.html'),
    ('CNBC Markets', 'https://www.cnbc.com/id/20910258/device/rss/rss.html'),
    ('MarketWatch', 'https://feeds.content.dowjones.io/public/rss/mw_topstories'),
    ('Yahoo Finance', 'https://finance.yahoo.com/news/rssindex'),
    ('Investing.com', 'https://www.investing.com/rss/news_25.rss'),
    ('ForexLive', 'https://www.forexlive.com/feed/news'),
    ('BBC Business', 'https://feeds.bbci.co.uk/news/business/rss.xml'),
]
socket.setdefaulttimeout(15)
UA = {'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'}
KEYS = [  # (regex, weight, tags)
    (r'\bfed\b|fomc|powell|federal reserve|rate (cut|hike)|interest rate', 5, ['USD', 'Rates']),
    (r'\bcpi\b|inflation|\bpce\b|\bppi\b', 5, ['USD', 'Inflation']),
    (r'non-?farm|payrolls|\bnfp\b|jobless|unemployment|jobs report', 5, ['USD', 'Jobs']),
    (r'\bgdp\b|recession|ism\b|pmi\b|retail sales', 3, ['Growth']),
    (r'tariff|trade war|sanction|export control', 4, ['Trade']),
    (r'\becb\b|lagarde', 4, ['EUR']), (r'\bboe\b|bank of england|bailey', 4, ['GBP']), (r'\bboj\b|bank of japan|ueda|yen intervention', 4, ['JPY']),
    (r'opec|crude|oil price|brent', 3, ['Oil']), (r'gold|bullion', 3, ['Gold']),
    (r'nasdaq|s&p 500|dow jones|wall street|stocks (fall|rise|slide|rally|tumble|surge)|sell-?off', 3, ['Indices']),
    (r'treasur(y|ies)|yields?\b|bond market', 3, ['Rates']), (r'\bdollar\b|\bdxy\b', 2, ['USD']),
    (r'nvidia|apple|microsoft|amazon|alphabet|google|meta|tesla|earnings|guidance', 2, ['Earnings']),
    (r'bitcoin|crypto', 2, ['Crypto']), (r'china|pboc|yuan', 2, ['China']),
    (r'war|missile|attack|ceasefire|invasion|strike', 3, ['Geopolitics']), (r'trump|white house|treasury secretary|bessent', 2, ['Politics']),
    (r'breaking|flash|urgent|unexpected|surprise|plunge|soar|crash|record high', 2, []),
]
def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=25) as r: return r.read()
def clean(s): return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', s or ''))).strip()
def when(s):
    try: return email.utils.parsedate_to_datetime(s).astimezone(dt.timezone.utc)
    except Exception:
        try: return dt.datetime.fromisoformat(s.replace('Z', '+00:00')).astimezone(dt.timezone.utc)
        except Exception: return None
now = dt.datetime.now(dt.timezone.utc); items, ok = [], []
for src, url in FEEDS:
    try: root = ET.fromstring(get(url))
    except Exception as e: print('skip', src, repr(e)[:120], flush=True); continue
    print('ok', src, flush=True)
    ok.append(src); ns = {'a': 'http://www.w3.org/2005/Atom'}
    nodes = root.findall('.//item') or root.findall('.//a:entry', ns)
    for n in nodes[:60]:
        t = clean((n.findtext('title') or n.findtext('a:title', namespaces=ns)))
        link = (n.findtext('link') or '').strip() or (n.find('a:link', ns).get('href') if n.find('a:link', ns) is not None else '')
        d = when(n.findtext('pubDate') or n.findtext('a:updated', namespaces=ns) or n.findtext('a:published', namespaces=ns) or '')
        desc = clean(n.findtext('description') or n.findtext('a:summary', namespaces=ns))[:240]
        if not t or not link or not d or (now - d).total_seconds() > 3 * 86400: continue
        text = (t + ' ' + desc).lower(); score, tags = 0, []
        for rx, w, tg in KEYS:
            if re.search(rx, text): score += w; tags += [x for x in tg if x not in tags]
        if score < 3: continue
        age_h = (now - d).total_seconds() / 3600
        items.append({'t': t, 'u': link, 's': src, 'd': d.strftime('%Y-%m-%dT%H:%M:%SZ'), 'x': desc, 'tags': tags[:4], 'score': score, 'rank': round(score / (1 + age_h / 8), 3)})
seen, out = set(), []
for it in sorted(items, key=lambda x: -x['rank']):
    k = re.sub(r'[^a-z0-9]', '', it['t'].lower())[:60]
    if k in seen: continue
    seen.add(k); out.append(it)
out = out[:80]
os.makedirs(sys.argv[1], exist_ok=True)
json.dump({'at': now.strftime('%Y-%m-%dT%H:%M:%SZ'), 'sources': ok, 'items': out}, open(os.path.join(sys.argv[1], 'headlines.json'), 'w'), separators=(',', ':'))
print('headlines', len(out), 'from', ok)
