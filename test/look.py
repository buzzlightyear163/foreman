import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as w:
    b=w.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for n,o in [('h',dict(viewport={'width':1440,'height':900})),('hm',{k:v for k,v in w.devices['iPhone 13'].items() if k!='default_browser_type'}|{'device_scale_factor':1})]:
        c=b.new_context(**o); p=c.new_page(); p.on('pageerror',lambda e:print('ERR',e)); p.on('console',lambda m:m.type=='error' and print('CON',m.text[:160])); p.goto('http://127.0.0.1:8200/'); p.wait_for_timeout(2500); p.evaluate("document.querySelectorAll('img').forEach(i=>i.loading='eager')"); p.wait_for_timeout(1200); p.screenshot(path=f'/tmp/{n}.png',full_page=True); print(n,p.evaluate('document.documentElement.scrollWidth-innerWidth')); c.close()
