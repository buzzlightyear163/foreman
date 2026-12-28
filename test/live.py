from playwright.sync_api import sync_playwright
with sync_playwright() as w:
    b=w.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for n,o in [('h',dict(viewport={'width':1440,'height':900})),('hm',{k:v for k,v in w.devices['iPhone 13'].items() if k!='default_browser_type'})]:
        c=b.new_context(**o); p=c.new_page(); p.on('pageerror',lambda e:print('ERR',e)); p.on('console',lambda m:m.type=='error' and print('CON',m.text[:160]))
        for path,k in (('/',''),('/m/7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU','x')):
            p.goto('http://127.0.0.1:8200'+path); p.wait_for_timeout(2500); q="(()=>{const v=document.querySelector('#pit video');return [v.currentTime.toFixed(2),v.paused,v.playbackRate,v.videoWidth,v.src.split('/').pop()]})()"; print(n,path[:4],p.evaluate(q),end=' '); p.wait_for_timeout(700); print(p.evaluate(q)[:1]); p.screenshot(path=f'/tmp/{n}{k}.png')
            if not k: p.click('#go'); p.wait_for_timeout(2500); print('  mining',p.evaluate(q),p.inner_text('#mhs')); p.click('#stop')
        c.close()
