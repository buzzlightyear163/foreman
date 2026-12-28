import {CONFIG} from './config.js'; import {Miner,lowCpu} from './miner.js';
export const $=(s,r=document)=>r.querySelector(s);
export const short=w=>w.slice(0,4)+'…'+w.slice(-4);
export const isCA=s=>/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s);
export const caFrom=s=>(String(s).match(/[1-9A-HJ-NP-Za-km-z]{32,44}/)||[''])[0];
export const el=(t,p={},...c)=>{ const e=document.createElement(t); for(const k in p) k in e&&k!=='list'?e[k]=p[k]:e.setAttribute(k,p[k]); e.append(...c.filter(x=>x!=null)); return e };
export const ERR={login:'Your sign-in ran out. Connect your wallet again.',no_mine:'There is no mine under this coin yet.',too_small:'This wallet holds less than $20 of the coin. Top up, then start again.',
  no_price:'This coin has no price yet. Try again once it trades.',try_again:'Could not read the chain just now. Try again in a moment.',slow_down:'Too many tries. Wait a minute.',ca:'That does not look like a contract address.',
  not_a_coin:'That address is not a coin. Paste the coin\'s contract address.',signature:'The signature did not match. Try again.',expired:'That took too long. Try again.',used:'That signature was already used. Try again.',round_over:'The round just ended. Starting the next one.',offline:'No connection to the mine. Check your internet and try again.'};
export const say=e=>ERR[e?.code||e]||ERR.try_again;
const fail=(code,more)=>Object.assign(new Error(code),{code,more});
async function post(url,body){ let r; try{ r=await fetch(url,{method:'POST',headers:{'content-type':'application/json',apikey:CONFIG.key},body:JSON.stringify(body)}) }catch{ throw fail('offline') }
  const j=await r.json().catch(()=>null); if(!r.ok||j?.error) throw fail(j?.error||'try_again',j); return j }
export const sql=(fn,a={})=>post(`${CONFIG.api}/rest/v1/rpc/${fn}`,a), engine=(n,b={})=>post(`${CONFIG.api}/functions/v1/fm/${n}`,b);

/* ---------- wallet: Wallet Standard, message signing only. This site has no code that can ask for a transaction. ---------- */
const found=[]; const add=(...w)=>{ for(const x of w) if(x.features?.['standard:connect']&&x.features?.['solana:signMessage']&&!found.some(f=>f.name===x.name)) found.push(x); return ()=>{} };
try{ addEventListener('wallet-standard:register-wallet',e=>e.detail({register:add})); dispatchEvent(new CustomEvent('wallet-standard:app-ready',{detail:{register:add}})) }catch{}
let S={}; try{ S=JSON.parse(localStorage.getItem('foreman')||'{}') }catch{}
const save=()=>{ try{ localStorage.setItem('foreman',JSON.stringify(S)) }catch{} dispatchEvent(new Event('fm:session')) };
export const session=()=>S; export const signOut=()=>{ S={}; save() };
async function pick(){ const d=$('#wallets')||document.body.appendChild(el('dialog',{id:'wallets'})); d.replaceChildren();
  return new Promise((ok,no)=>{ const shut=()=>{ d.close(); no(fail('closed')) }; d.oncancel=e=>{ e.preventDefault(); shut() };
    d.append(el('h2',{textContent:found.length?'Connect a wallet':'Open in your wallet'}),el('p',{textContent:found.length?'You sign one message to prove the wallet is yours. No transaction, no cost.':'No Solana wallet was found in this browser. Open this page inside your wallet app instead, or install a wallet and reload.'}));
    for(const w of found) d.append(el('button',{className:'wal',onclick:()=>{ d.close(); ok(w) }},/^data:image\//.test(w.icon||'')?el('img',{src:w.icon,alt:''}):null,w.name));
    if(!found.length){ const u=encodeURIComponent(location.href),r=encodeURIComponent(location.origin); d.append(el('a',{className:'wal',href:`https://phantom.app/ul/browse/${u}?ref=${r}`,textContent:'Phantom'}),el('a',{className:'wal',href:`https://solflare.com/ul/v1/browse/${u}?ref=${r}`,textContent:'Solflare'})) }
    d.append(el('button',{className:'plain',textContent:'Close',onclick:shut})); d.showModal() }) }
export async function connect(){ const w=await pick(); let a; try{ a=(await w.features['standard:connect'].connect()).accounts.find(x=>x.features.includes('solana:signMessage')) }catch{ throw fail('closed') } if(!a) throw fail('closed');
  const h=await engine('hello',{wallet:a.address}); let s; try{ s=(await w.features['solana:signMessage'].signMessage({account:a,message:new TextEncoder().encode(h.message)}))[0].signature }catch{ throw fail('closed') }
  const {token}=await engine('login',{wallet:a.address,code:h.code,time:h.time,signature:btoa(String.fromCharCode(...s))}); S={token,wallet:a.address}; save(); return S }

/* ---------- one shift: practice (local only) or a real round ---------- */
export class Shift extends EventTarget{
  constructor(mint){ super(); this.mint=mint||null; this.on=false; this.status='idle'; this.reset(); this.log=[];
    this.m=new Miner({src:'/worker.js',onError:e=>{ this.stop(); this.note='This browser cannot run the miner'; this.emit() },onWork:d=>this.work(d)}); this.cpu=this.m.pct }
  reset(){ this.proofs=0; this.pending=[]; this.cap=this.mint?100:Infinity; this.entered=false }
  emit(){ this.dispatchEvent(new Event('change')) }
  setCpu(p){ this.cpu=p; this.m.setCpu(p) }
  get mhs(){ const n=performance.now(); this.log=this.log.filter(x=>n-x[0]<4000); return this.status==='mining'&&this.log.length?this.log.reduce((a,x)=>a+x[1],0)/Math.max(1000,n-this.log[0][0]+400)/1000:0 }
  left(){ return this.job?.ends?Math.max(0,this.job.ends-(Date.now()/1000+this.skew)):null }
  work(d){ if(!this.on) return; this.log.push([performance.now(),d.hashes]); this.dispatchEvent(new CustomEvent('dig',{detail:d.hashes}));
    if(d.round!==this.job.round) return; for(const n of d.found){ if(this.proofs+this.pending.length>=this.cap) break; if(this.mint) this.pending.push(n); else this.proofs++; this.dispatchEvent(new CustomEvent('proof')) } this.emit() }
  async start(){ if(this.on||this.busy) return; this.busy=true; this.note=''; this.reset();
    try{ if(!this.mint){ const b=crypto.getRandomValues(new Uint8Array(32)); this.job={prefix:[...b].map(x=>x.toString(16).padStart(2,'0')).join(''),bits:23,round:0} }
      else{ if(!S.token) await connect(); this.status='checking'; this.emit(); try{ await this.load() }catch(e){ if(e.code!=='login') throw e; signOut(); await connect(); await this.load() } await this.enter() }
      this.on=true; this.status='mining'; if(this.proofs>=this.cap) this.rest(); else this.m.start(this.job); this.sent=performance.now(); clearInterval(this.t); this.t=setInterval(()=>this.beat(),1000) }
    catch(e){ this.status='idle'; if(e.code!=='closed') this.note=say(e); if(e.code==='login') signOut() } finally{ this.busy=false; this.emit() } }
  stop(){ if(this.on&&this.mint) this.flush(); this.on=false; this.status='idle'; clearInterval(this.t); this.m.stop(); this.log=[]; this.emit() }
  async load(){ const j=await sql('fm_job',{p_token:S.token,p_mint:this.mint}); this.skew=j.now-Date.now()/1000; this.job=j; this.cap=j.cap; this.proofs=j.proofs; this.entered=j.entered }
  async enter(){ if(this.entered) return; const r=await engine('enter',{token:S.token,mint:this.mint}); this.entered=true; this.cap=r.cap }
  rest(){ this.status='rest'; this.m.stop() }
  async flush(){ if(!this.mint||!this.entered||!this.pending.length||this.sending) return; this.sending=true; const r=this.job.round, batch=this.pending.slice(0,64);
    try{ const a=await sql('fm_submit',{p_token:S.token,p_mint:this.mint,p_round:r,p_nonces:batch}); if(this.job.round===r){ this.proofs=a.proofs; this.cap=a.cap; this.pending=this.pending.filter(x=>!batch.includes(x)); if(a.proofs>=a.cap&&this.on) this.rest() } this.sent=performance.now(); this.dispatchEvent(new Event('sent')) }
    catch(e){ if(e.code==='login'){ this.stop(); signOut(); this.note=say(e) } else if(e.code==='round_over') this.pending=[] } finally{ this.sending=false; this.emit() } }
  async beat(){ this.emit(); if(!this.mint||!this.on||this.rolling) return; const l=this.left(), age=performance.now()-this.sent;
    if(l<=0) return this.roll(); if(this.pending.length&&(this.pending.length>=16||age>40000||l<4&&age>1500||this.proofs+this.pending.length>=this.cap)) this.flush();
    if(!this.entered&&Date.now()>this.checkAt){ this.checkAt=Date.now()+30000; try{ const had=this.job.round; const j=await sql('fm_job',{p_token:S.token,p_mint:this.mint}); if(j.round===had){ if(j.entered){ this.entered=true; this.cap=j.cap } else await this.enter() } }
      catch(e){ if(['too_small','login'].includes(e.code)){ this.stop(); this.note=say(e); this.emit() } } } }
  async roll(){ this.rolling=true; try{ await this.flush(); await new Promise(r=>setTimeout(r,800+Math.random()*3000)); if(!this.on) return; await this.load(); this.pending=[]; this.status='mining';
      // the clock carries holders over about 10 to 40 s into the round; until then proofs wait here
      this.checkAt=Date.now()+(this.entered?0:42000+Math.random()*8000); this.m.on?this.m.setJob(this.job):this.m.start(this.job); dispatchEvent(new Event('fm:round')) }
    catch(e){ if(e.code==='login'){ this.stop(); signOut(); this.note=say(e) } } finally{ this.rolling=false; this.emit() } }
}
