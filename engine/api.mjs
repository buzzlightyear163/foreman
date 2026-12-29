// FOREMAN engine: login, holder checks and settlement. Same file runs in Node (tests) and Deno (Supabase).
// deps: db(fn,args) -> result · rpc(method,params) -> result (Helius) · price(mint) -> USD per whole token or null · host · now()
const A='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
export function b58d(s){ if(typeof s!=='string'||!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s)) return null; let n=0n; for(const c of s) n=n*58n+BigInt(A.indexOf(c));
  const o=[]; while(n){ o.unshift(Number(n&255n)); n>>=8n } for(const c of s){ if(c!=='1') break; o.unshift(0) } return o.length===32?Uint8Array.from(o):null }
export function b58e(b){ let n=0n; for(const x of b) n=n*256n+BigInt(x); let s=''; while(n){ s=A[Number(n%58n)]+s; n/=58n } for(const x of b){ if(x) break; s='1'+s } return s }
// A pot address belongs to one wallet (base) and one coin. Same maths as Solana's createWithSeed: only the base wallet can move the SOL, no key is stored here.
export async function potAddress(base,mint){ const b=b58d(base); if(!b) return null; const seed=new TextEncoder().encode(mint.slice(0,32)), all=new Uint8Array(64+seed.length); all.set(b); all.set(seed,32); return b58e(new Uint8Array(await crypto.subtle.digest('SHA-256',all))) }
const TOKEN=['TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA','TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'];
const hex=b=>[...b].map(x=>x.toString(16).padStart(2,'0')).join('');
const rnd=n=>hex(crypto.getRandomValues(new Uint8Array(n)));
class Bad extends Error{ constructor(code,status=400,more={}){ super(code); Object.assign(this,{code,status,more}) } }

export function makeApi({db,rpc,price,now=()=>Date.now()}){
  const text=(host,w,n,t)=>`${host} wants you to sign in to FOREMAN with your wallet.\n\nThis only proves the wallet is yours. It is not a transaction and costs nothing.\n\nWallet: ${w}\nTime: ${new Date(t).toISOString()}\nCode: ${n}`;
  // parsed token account -> amount in base units, only if it still belongs to this wallet and coin
  const amt=(acc,w,mint)=>{ const i=acc?.data?.parsed?.info; return TOKEN.includes(acc?.owner)&&i&&i.owner===w&&i.mint===mint&&i.state!=='frozen'?BigInt(i.tokenAmount.amount):0n };
  async function holding(w,mint){
    const r=await rpc('getTokenAccountsByOwner',[w,{mint},{encoding:'jsonParsed',commitment:'confirmed'}]);
    if(!Array.isArray(r?.value)) throw new Error('rpc'); let a=0n; const acc=[];
    for(const x of r.value){ const v=amt(x.account,w,mint); if(v>0n){ a+=v; acc.push(x.pubkey) } } return {a,acc:acc.slice(0,8)} }
  async function need(mint,dec,usd){ const p=await price(mint); if(!(p>0)) return null; return {need:BigInt(Math.ceil(usd/p*1e6))*10n**BigInt(dec)/1000000n,price:p} }
  const routes={
    async hello({wallet},host){ if(!b58d(wallet)) throw new Bad('wallet'); const n=rnd(12),t=now(); return {message:text(host,wallet,n,t),code:n,time:t} },
    async login({wallet,code,time,signature},host){
      const pk=b58d(wallet); if(!pk) throw new Bad('wallet');
      if(!/^[0-9a-f]{24}$/.test(code||'')||!Number.isInteger(time)||time>now()+30e3||time<now()-300e3) throw new Bad('expired',401);
      let sig; try{ sig=Uint8Array.from(atob(signature),c=>c.charCodeAt(0)) }catch{ throw new Bad('signature',401) }
      const key=await crypto.subtle.importKey('raw',pk,{name:'Ed25519'},false,['verify']).catch(()=>null);
      if(!key||sig.length!==64||!await crypto.subtle.verify({name:'Ed25519'},key,sig,new TextEncoder().encode(text(host,wallet,code,time)))) throw new Bad('signature',401);
      const token=rnd(32); if(!await db('fm_login',{p_wallet:wallet,p_nonce:code,p_token:token})) throw new Bad('used',401); return {token} },
    async open({token,mint}){
      if(!b58d(mint)) throw new Bad('ca'); const c=await db('fm_ctx',{p_token:token||'',p_mint:mint}); if(c.mine) return {ok:true,existed:true}; if(!c.wallet) throw new Bad('login',401); if(!await db('fm_hit',{p_wallet:c.wallet,p_max:8})) throw new Bad('slow_down',429);
      const r=await rpc('getAccountInfo',[mint,{encoding:'jsonParsed',commitment:'confirmed'}]); const v=r?.value;
      if(!v||!TOKEN.includes(v.owner)||v.data?.parsed?.type!=='mint') throw new Bad('not_a_coin');
      const as=await rpc('getAsset',{id:mint}).catch(()=>null), md=as?.content?.metadata||{};
      await db('fm_open',{p_mint:mint,p_symbol:String(md.symbol||'').slice(0,16),p_name:String(md.name||'').slice(0,48),p_image:String(as?.content?.links?.image||'').slice(0,300),p_dec:v.data.parsed.info.decimals,p_by:c.wallet});
      return {ok:true} },
    async enter({token,mint}){
      const c=await db('fm_ctx',{p_token:token||'',p_mint:mint||''}); if(!c.wallet) throw new Bad('login',401); if(!c.mine) throw new Bad('no_mine',404); if(!await db('fm_hit',{p_wallet:c.wallet,p_max:8})) throw new Bad('slow_down',429);
      const [h,f,q]=await Promise.all([holding(c.wallet,mint),c.foreman_mint?holding(c.wallet,c.foreman_mint):{a:0n,acc:[]},c.rate||need(mint,c.mine.decimals,c.min_usd)]);
      if(!q) throw new Bad('no_price',503);
      // the $FOREMAN bonus takes the same value as a mine does: min_usd worth
      if(f.a>0n&&mint!==c.foreman_mint){ const fq=await need(c.foreman_mint,6,c.min_usd).catch(()=>null); if(!fq||f.a<fq.need) f.a=0n }
      const r=await db('fm_enter',{p_mint:mint,p_wallet:c.wallet,p_round:c.round,p_need:String(q.need),p_price:q.price,p_amt:String(h.a),p_acc:h.acc,p_fm:String(f.a),p_fmacc:f.acc});
      if(r.error) throw new Bad(r.error,403,r); return r },
    // called every 30 s by the database clock. A failed read never punishes a miner: the round simply waits for the next tick.
    async tick(_,__,key){
      if(!await db('fm_cron_ok',{p_key:key||''})) throw new Bad('not_found',404);
      const due=await db('fm_due',{}), log=[];
      for(const d of due){ try{
        const keys=[...new Set(d.entries.flatMap(e=>[...e.a,...e.f]))], got=new Map();
        for(let i=0;i<keys.length;i+=100){ const r=await rpc('getMultipleAccounts',[keys.slice(i,i+100),{encoding:'jsonParsed',commitment:'confirmed'}]);
          if(r?.value?.length!==keys.slice(i,i+100).length) throw new Error('rpc'); r.value.forEach((v,j)=>got.set(keys[i+j],v)) }
        const sum=(k,w,m)=>String(k.reduce((s,x)=>s+amt(got.get(x),w,m),0n)), end={};
        for(const e of d.entries){ const f=d.foreman_mint?sum(e.f,e.w,d.foreman_mint):'0'; end[e.w]={a:sum(e.a,e.w,d.mint),f:BigInt(f)>=BigInt(e.s.split('.')[0])?f:'0'} }
        const c=await db('fm_ctx',{p_token:'',p_mint:d.mint}), q=await need(d.mint,c.mine.decimals,d.min_usd).catch(()=>null)||{need:d.need,price:d.price};
        log.push({mint:d.mint,n:d.n,...await db('fm_settle',{p_mint:d.mint,p_n:d.n,p_end:end,p_need:String(q.need),p_price:q.price})});
      }catch(e){ log.push({mint:d.mint,n:d.n,retry:e.message}) } }
      let pots=0; try{ const p=await db('fm_pots',{}); if(p.mines.length){ const ad=await Promise.all(p.mines.map(m=>potAddress(p.base,m))); const r=await rpc('getMultipleAccounts',[ad,{commitment:'confirmed'}]);
        await db('fm_pots',{p_set:p.mines.map((m,i)=>({m,a:ad[i],l:r.value[i]?.lamports||0}))}); pots=ad.length } }catch{}
      return {settled:log,pots} }
  };
  return async (name,body,host='foreman',key='')=>{ try{ if(!Object.hasOwn(routes,name)) throw new Bad('not_found',404); return {status:200,body:await routes[name](body||{},host,key)} }
    catch(e){ if(!(e instanceof Bad)) console.error(name,e?.message); return e instanceof Bad?{status:e.status,body:{...e.more,error:e.code}}:{status:503,body:{error:'try_again'}} } };
}
export const heliusRpc=(url,f=fetch)=>async(method,params)=>{ const r=await f(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(8000)});
  if(!r.ok) throw new Error('rpc '+r.status); const j=await r.json(); if(j.error) throw new Error('rpc '+j.error.code); return j.result };
export const dexPrice=(f=fetch)=>async mint=>{ const r=await f('https://api.dexscreener.com/tokens/v1/solana/'+mint,{signal:AbortSignal.timeout(8000)}); if(!r.ok) throw new Error('price');
  const p=(await r.json()).filter(x=>x.baseToken?.address===mint&&+x.priceUsd>0).sort((a,b)=>(b.liquidity?.usd||0)-(a.liquidity?.usd||0))[0]; return p?+p.priceUsd:null };
// Coins still on a bonding curve (Raydium LaunchLab) are mostly missing on DexScreener. Jupiter prices those.
export const jupPrice=(f=fetch)=>async mint=>{ const r=await f('https://lite-api.jup.ag/price/v3?ids='+mint,{signal:AbortSignal.timeout(8000)}); if(!r.ok) throw new Error('price'); const p=+(await r.json())?.[mint]?.usdPrice; return p>0?p:null };
export const firstPrice=(...src)=>async mint=>{ for(const s of src){ const p=await s(mint).catch(()=>null); if(p>0) return p } return null };
