import {CONFIG} from './config.js'; import {$,short,caFrom,isCA,say,ERR,session,signOut,connect,engine,Shift} from './core.js'; import {Scene} from './scene.js';
export function frame(){ if($('#sky')){ const g=()=>document.querySelector('main').style.setProperty('--ground',$('#sky').offsetHeight+'px'); new ResizeObserver(g).observe($('#sky')); g() }
  const who=$('#who'), show=()=>{ who.textContent=session().wallet?short(session().wallet):'Connect wallet'; who.title=session().wallet?'Sign out':'' }; show(); addEventListener('fm:session',show);
  who.onclick=()=>session().wallet?signOut():connect().catch(e=>{ if(e.code!=='closed') alertBar(say(e)) });
  if(CONFIG.x) document.querySelectorAll('[data-x]').forEach(a=>{ a.hidden=false; a.href=CONFIG.x; a.target='_blank'; a.rel='noopener' });
  if(CONFIG.ca) document.querySelectorAll('[data-ca]').forEach(b=>{ b.hidden=false; b.textContent='Copy CA '+short(CONFIG.ca); b.onclick=()=>copy(CONFIG.ca,b) });
  document.querySelectorAll('[data-open]').forEach(f=>f.onsubmit=e=>{ e.preventDefault(); const c=caFrom(f.ca.value); if(!isCA(c)){ f.nextElementSibling.textContent=ERR.ca; f.ca.focus(); return } location.href='/m/'+c }) }
export function alertBar(t){ const h=$('#hint'); if(h) h.textContent=t }
export function copy(t,b){ const o=b.textContent; navigator.clipboard?.writeText(t).then(()=>{ b.textContent='Copied'; setTimeout(()=>b.textContent=o,1200) },()=>{}) }
export function rig(mint,idle,sc=new Scene($('#cv'),{at:w=>w<900?.38:.56})){ const s=new Shift(mint), go=$('#go'),st=$('#stop'); let count=0;
  const draw=()=>{ const on=s.on; document.body.classList.toggle('on',s.status==='mining'); go.hidden=on; st.hidden=!on; go.disabled=s.busy; go.textContent=s.busy?(s.status==='checking'?'Checking your wallet':'Waiting for your wallet'):idle.start; $('#mhs').textContent=s.mhs.toFixed(1);
    const p=s.proofs+s.pending.length; $('#prf').textContent=mint?`${p}/${s.cap}`:p; $('#prl').textContent=mint?'proofs this round':'practice proofs';
    $('#hint').textContent=s.note||(s.status==='rest'?'You reached the limit. The miner rests until the next round.':on?(mint?(s.entered?(s.pending.length?`${s.pending.length} waiting to be sent.`:'All proofs sent and checked.'):'New round. Your wallet is being checked again.'):idle.on):idle.off);
    if(!!sc.on!==(s.status==='mining')) sc.run(s.status==='mining') };
  s.addEventListener('change',draw); s.addEventListener('dig',e=>sc.dig(e.detail)); s.addEventListener('proof',()=>sc.proof());
  go.onclick=()=>s.start(); st.onclick=()=>s.stop(); const cpu=$('#cpu'); cpu.oninput=()=>{ s.setCpu(+cpu.value); $('#pc').value=cpu.value+'%' }; s.setCpu(+cpu.value); $('#pc').value=cpu.value+'%';
  addEventListener('pagehide',()=>s.stop()); draw(); return s }
export const face=(m,cls='')=>{ const ph=()=>{ const d=document.createElement('div'); d.className='ph '+cls; d.textContent=(m.symbol||'?')[0].toUpperCase(); return d }; if(!/^https:\/\//.test(m.image||'')) return ph(); const i=new Image(); i.alt=''; i.loading='lazy'; i.referrerPolicy='no-referrer'; i.className=cls; i.onerror=()=>i.replaceWith(ph()); i.src=m.image; return i };
export const sol=l=>l==null?'0 SOL':(l/1e9).toLocaleString('en',{maximumFractionDigits:3})+' SOL';
export const ago=t=>{ const s=(Date.now()-new Date(t))/1000; return s<3600?Math.max(1,Math.round(s/60))+' min ago':s<86400?Math.round(s/3600)+' h ago':Math.round(s/86400)+' d ago' };
