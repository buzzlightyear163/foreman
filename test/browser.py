import http.server,threading,functools,hashlib,time,os
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8123),functools.partial(Q,directory='web')); threading.Thread(target=srv.serve_forever,daemon=True).start()
pre=os.urandom(32).hex()
def frames(p,s):
    p.evaluate("F.length=0;LT=0;H=0"); t=time.time(); p.wait_for_timeout(s*1000); dt=time.time()-t
    return p.evaluate("(()=>{const f=F.slice(2).sort((a,b)=>a-b);return {fps:Math.round(1000*f.length/f.reduce((a,b)=>a+b,0)),p95:+f[Math.floor(f.length*.95)].toFixed(1),worst:+f.at(-1).toFixed(1),slow:f.filter(x=>x>50).length,long:LT,H}})()"),dt
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for name,opt,thr in [('Chrome, computer',{},1),('Phone view (Pixel 7, page slowed 4x)',pw.devices['Pixel 7'],4)]:
        c=br.new_context(**opt); p=c.new_page(); p.goto('http://127.0.0.1:8123/bench.html'); p.wait_for_function('window.m')
        c.new_cdp_session(p).send('Emulation.setCPUThrottlingRate',{'rate':thr})
        p.evaluate(f"job={{prefix:'{pre}',bits:18,round:1}}"); print('\n'+name,'· cores',p.evaluate('cores()'))
        p.wait_for_timeout(1500); print(' before click: threads',p.evaluate('m.w.length'),'hashes',p.evaluate('H')); print(' not mining ',frames(p,4)[0])
        p.click('#b'); p.wait_for_timeout(1000)
        for pct in (10,25,50,80):
            p.evaluate(f'm.setCpu({pct})'); p.wait_for_timeout(600); r,dt=frames(p,5); print(f" slider {pct:2}%  {r['H']/dt/1e6:5.1f} MH/s ",{k:v for k,v in r.items() if k!='H'},'mode',p.evaluate('m.mode'))
        t=p.evaluate("()=>{const t=performance.now();document.getElementById('s').click();return performance.now()-t}"); p.evaluate('H=0'); p.wait_for_timeout(1500); print(f' stop: {t:.1f} ms, hashes after stop',p.evaluate('H'),'threads',p.evaluate('m.w.length'))
        f=p.evaluate('found'); good=sum(int.from_bytes(hashlib.sha256(bytes.fromhex(pre+n)).digest()[:4],'big')<2**14 for n in f); print(f' proofs: {good} of {len(f)} valid, {len(set(f))} unique, error:',p.evaluate('window.err||null'))
        c.close()
