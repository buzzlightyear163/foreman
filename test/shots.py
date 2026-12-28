import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as w:
    b=w.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for n,o in [('d',dict(viewport={'width':1440,'height':900})),('m',w.devices['iPhone 13'])]:
        c=b.new_context(**{k:v for k,v in o.items() if k!='default_browser_type'}); p=c.new_page(); p.on('pageerror',lambda e:print('ERR',e)); p.on('console',lambda m:m.type=='error' and print('CON',m.text[:200])); p.goto('http://127.0.0.1:8200/'); p.click('#go'); p.wait_for_timeout(5000)
        p.screenshot(path=f'/tmp/{n}1.png'); print(n,p.inner_text('.panel').replace('\n',' | '),'overflow',p.evaluate('document.documentElement.scrollWidth-innerWidth')); p.click('#stop'); p.screenshot(path=f'/tmp/{n}full.png',full_page=True); c.close()
