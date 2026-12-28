import http.server,threading,functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
threading.Thread(target=http.server.ThreadingHTTPServer(('127.0.0.1',8301),functools.partial(Q,directory='.')).serve_forever,daemon=True).start(); U='http://127.0.0.1:8301/brand/src/'
with sync_playwright() as w:
    b=w.chromium.launch()
    for v in 'abc':
        p=b.new_page(viewport={'width':1000,'height':1000}); p.on('pageerror',lambda e:print('ERR',e)); p.goto(U+'pfp.html?v='+v); p.wait_for_function('window.done',timeout=90000); p.screenshot(path=f'brand/pfp-{v}.png'); p.close()
    for n,W,H,d in [('banner',1500,600,2),('launch',1600,900,1)]:
        p=b.new_page(viewport={'width':W,'height':H},device_scale_factor=d); p.on('pageerror',lambda e:print('ERR',e)); p.goto(U+n+'.html'); p.wait_for_function('window.done'); p.evaluate('document.fonts.ready'); p.wait_for_timeout(400); p.screenshot(path=f'brand/{n}.png'); p.close()
