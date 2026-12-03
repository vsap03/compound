#!/usr/bin/env python3
"""Compound build: concatenate sources into dist/ (app.js, app.css, index.html, sw.js, version.json) + test.html."""
import hashlib, os, shutil
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); V = os.path.join(D, 'dist')
FILES = ['core.js','platform.js','ui.js','forms.js','views1.js','daily.js','views2.js','views3.js','views4.js','acct.js','lcard.js','cert.js','tcert.js','rewind.js','news.js','orbit.js','skin.js','worldmap.js','intel.js','quarters.js','backtest.js','app.js']
ASSETS = ['htm-preact.js','lightweight-charts.js','supabase.js','config.js','manifest.webmanifest','icon-192.png','icon-512.png','maskable-512.png','apple-touch-icon.png','favicon-64.png','bg-bw.jpg','car-cut.webp']
js = '\n'.join(open(os.path.join(D, f)).read() for f in FILES)
css = open(os.path.join(D, 'style.css')).read()
v = hashlib.sha1((js + css).encode()).hexdigest()[:10]
os.makedirs(V, exist_ok=True)
open(os.path.join(V, 'app.js'), 'w').write(js); open(os.path.join(V, 'app.css'), 'w').write(css)
for a in ASSETS: shutil.copy(os.path.join(D, a), os.path.join(V, a))
open(os.path.join(V, '.nojekyll'), 'w').write('')
tpl = open(os.path.join(D, 'index.tpl.html')).read()
open(os.path.join(V, 'index.html'), 'w').write(tpl.replace('{{V}}', v))
sw = open(os.path.join(D, 'sw.tpl.js')).read()
open(os.path.join(V, 'sw.js'), 'w').write(sw.replace('{{V}}', v))
open(os.path.join(V, 'version.json'), 'w').write('{"v": "%s"}' % v)
# local test page: same app, no cloud sync, no service worker
t = tpl.replace('{{V}}', v).replace('config.js?v=' + v, 'data:text/javascript,window.COMPOUND_CFG={};window.claude={};window.COMPOUND_DATA=\'mock/\';window.COMPOUND_BARS=\'mock/bars/\'').replace('app.js?v=' + v, 'dist/app.js').replace('app.css?v=' + v, 'dist/app.css')
t = t[:t.rfind("<script>if('serviceWorker'")] + '</body></html>'
open(os.path.join(D, 'test.html'), 'w').write(t)
print('dist ok', v)
