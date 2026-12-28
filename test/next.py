from playwright.sync_api import sync_playwright
with sync_playwright() as w:
    b=w.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for n,o in [('n1',dict(viewport={'width':1440,'height':900})),('n2',dict(viewport={'width':1920,'height':940})),('nm',{k:v for k,v in w.devices['iPhone 13'].items() if k!='default_browser_type'})]:
        c=b.new_context(**o); p=c.new_page(); p.on('pageerror',lambda e:print('ERR',e)); p.on('console',lambda m:m.type=='error' and print('CON',m.text[:160])); p.goto('http://127.0.0.1:8200/next.html'); p.wait_for_timeout(1200); p.click('#go'); p.wait_for_timeout(3500); p.screenshot(path=f'/tmp/{n}.png',full_page=n=='nm'); print(n,p.inner_text('.pan').replace('\n',' | '),p.evaluate('document.documentElement.scrollWidth-innerWidth')); c.close()
