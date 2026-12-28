import http.server,threading,functools,shutil
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
threading.Thread(target=http.server.ThreadingHTTPServer(('127.0.0.1',8301),functools.partial(Q,directory='.')).serve_forever,daemon=True).start()
with sync_playwright() as w:
    b=w.chromium.launch()
    for n,W,H,d,o in [('banner',1500,600,2,'brand/banner.png'),('launch',1600,900,1,'brand/launch.png'),('og',1200,630,1,'web/og.png')]:
        p=b.new_page(viewport={'width':W,'height':H},device_scale_factor=d); p.goto('http://127.0.0.1:8301/brand/src/art.html?'+n); p.evaluate("document.fonts.load('850 90px G')"); p.wait_for_timeout(900); p.screenshot(path=o); p.close()
for v in 'abc': shutil.copy(f'art/out/pfp-{v}.png',f'brand/pfp-{v}.png')
