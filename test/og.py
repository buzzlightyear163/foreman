from playwright.sync_api import sync_playwright
with sync_playwright() as w:
    b=w.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); p=b.new_page(viewport={'width':1200,'height':630}); p.goto('http://127.0.0.1:8200/')
    p.add_style_tag(content=':root{--sx:56px!important}.panel,nav .l,#who,.ca,.msg{display:none!important}.hero h1{font-size:112px!important}.hero p{font-size:25px!important;margin:30px 0 14px!important}.hero{padding-block:4px 20px!important}.tower{width:300px!important;right:-64px!important}'); p.click('#go',force=True) if False else p.evaluate("document.querySelector('#go').click()"); p.wait_for_timeout(2500); p.screenshot(path='web/og.png')
