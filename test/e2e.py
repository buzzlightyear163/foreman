import json,urllib.request
from playwright.sync_api import sync_playwright
W='''(()=>{const A='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';const e=b=>{let n=0n;for(const x of b)n=n*256n+BigInt(x);let s='';while(n){s=A[Number(n%58n)]+s;n/=58n}for(const x of b){if(x)break;s='1'+s}return s};
window.__w=(async()=>{let j=localStorage.tk;if(!j){const k=await crypto.subtle.generateKey('Ed25519',true,['sign','verify']);j=localStorage.tk=JSON.stringify([await crypto.subtle.exportKey('jwk',k.privateKey),e(new Uint8Array(await crypto.subtle.exportKey('raw',k.publicKey)))])}const [p,a]=JSON.parse(j);window.__a=a;const k=await crypto.subtle.importKey('jwk',p,'Ed25519',false,['sign']);
const acc={address:a,publicKey:new Uint8Array(32),features:['solana:signMessage'],chains:['solana:mainnet']};window.__msgs=[];const w={name:'Test wallet',icon:'data:image/svg+xml,<svg/>',version:'1.0.0',accounts:[],features:{'standard:connect':{connect:async()=>({accounts:[acc]})},'solana:signMessage':{signMessage:async({message})=>{__msgs.push(new TextDecoder().decode(message));return[{signature:new Uint8Array(await crypto.subtle.sign('Ed25519',k,message))}]}}}};
const r=({register})=>register(w);window.addEventListener('wallet-standard:app-ready',e=>r(e.detail));window.dispatchEvent(new CustomEvent('wallet-standard:register-wallet',{detail:r}))})()})()'''
U='http://127.0.0.1:8200'; M='7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU'
def hold(w,a): urllib.request.urlopen(urllib.request.Request(U+'/t/hold',json.dumps({'w':w,'m':M,'a':a}).encode(),method='POST')).read()
def rpc(f,a): return json.load(urllib.request.urlopen(urllib.request.Request(U+'/rest/v1/rpc/'+f,json.dumps(a).encode(),method='POST')))
ok=lambda n,c,x='':print('PASS' if c else 'FAIL',n,'' if c else x)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); P=[]
    for i,o in enumerate([dict(viewport={'width':1440,'height':900}),pw.devices['iPhone 13']]):
        c=b.new_context(**{k:v for k,v in o.items() if k!='default_browser_type'}); c.add_init_script(W); p=c.new_page(); p.on('pageerror',lambda e:print('ERR',e)); p.on('console',lambda m:m.type=='error' and 'status of' not in m.text and print('CON',m.text[:200])); P.append(p)
    a,m=P; a.goto(U+'/'); a.fill('.ca input','not a coin'); a.click('.ca .btn'); ok('bad CA gets a clear message','contract address' in a.inner_text('[data-msg]'))
    a.fill('.ca input','https://pump.fun/coin/'+M); a.click('.ca .btn'); a.wait_for_url('**/m/'+M); a.wait_for_selector('#open:visible'); a.screenshot(path='/tmp/new.png')
    a.click('#open'); a.click('.wal'); a.wait_for_selector('#live:visible'); ok('mine opened from a pasted pump.fun link',a.inner_text('#sym')=='$TEST',a.inner_text('#sym')); ok('one message signed, no transaction',a.evaluate('__msgs.length')==1 and 'not a transaction' in a.evaluate('__msgs[0]'))
    a.click('#go'); a.wait_for_timeout(1500); ok('no coins: refused with reason','less than $20' in a.inner_text('#hint'),a.inner_text('#hint'))
    hold(a.evaluate('__a'),300000*10**6); m.goto(U+'/m/'+M); m.wait_for_selector('#live:visible'); m.evaluate('__w'); hold(m.evaluate('__a'),900000*10**6)
    for p in P: p.evaluate("()=>{const c=document.querySelector('#cpu');c.value=40;c.dispatchEvent(new Event('input'))}")
    a.click('#go'); m.click('#go'); m.click('.wal'); a.wait_for_timeout(1000); r0=rpc('fm_board',{'p_mint':M})['round']; ok('both mining',a.is_visible('#stop') and m.is_visible('#stop'),a.inner_text('#hint')+m.inner_text('#hint'))
    for _ in range(200):
        a.wait_for_timeout(1000); B=rpc('fm_board',{'p_mint':M})
        if B['round']>r0 and len(B['top'])==2 : break
    ok('round 2 runs by itself, both on the board',len(B['top'])==2,B); a.wait_for_timeout(1500); a.screenshot(path='/tmp/mine.png'); m.screenshot(path='/tmp/minem.png',full_page=True); a.screenshot(path='/tmp/minef.png',full_page=True)
    hold(m.evaluate('__a'),0); r1=B['round']
    for _ in range(140):
        a.wait_for_timeout(1000); B=rpc('fm_board',{'p_mint':M}); L={x['n']:x for x in B['last']}
        if r1 in L: break
    ok('seller dropped, holder counted',L.get(r1,{}).get('miners')==1,B['last']); m.wait_for_timeout(1000); m.reload(); m.wait_for_timeout(1500); ok('seller sees why','balance dropped' in m.inner_text('#mine'),m.inner_text('#mine'))
    a.click('#stop'); a.wait_for_timeout(500); ok('stop works',a.evaluate("document.querySelector('#mhs').textContent")=='0.0'); a.goto(U+'/'); a.wait_for_selector('a.row'); ok('mine is on the front page',a.inner_text('a.row strong')=='$TEST'); a.screenshot(path='/tmp/home.png'); a.screenshot(path='/tmp/homef.png',full_page=True)
