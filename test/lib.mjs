import {PGlite} from '@electric-sql/pglite'; import {ed25519} from '@noble/curves/ed25519.js'; import bs58m from 'bs58'; import fs from 'fs'; import {createHash,randomBytes} from 'crypto';
import {makeApi} from '../engine/api.mjs';
const bs58=bs58m.default||bs58m;
export async function world({clock=true}={}){
  const pg=new PGlite(); await pg.exec(fs.readFileSync('engine/schema.sql','utf8'));
  if(clock) await pg.exec("create table fm.t(v timestamptz); insert into fm.t values('2027-01-01 00:00:01+00'); create or replace function fm.now() returns timestamptz language sql volatile as $$ select v from fm.t $$;");
  const db=async(fn,a={})=>{ const k=Object.keys(a); const r=await pg.query(`select public.${fn}(${k.map((x,i)=>`${x}=>$${i+1}`).join(',')}) as r`,k.map(x=>x==='p_end'||x==='p_set'?JSON.stringify(a[x]):a[x])); return r.rows[0].r };
  const chain=new Map(); let down=false; const calls={}; const TK='TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';
  const rpc=async(m,p)=>{ calls[m]=(calls[m]||0)+1; if(down) throw new Error('rpc 500'); const acc=x=>({owner:TK,data:{parsed:{type:'account',info:{owner:x.o,mint:x.m,state:'initialized',tokenAmount:{amount:String(x.a)}}}}});
    if(m==='getTokenAccountsByOwner') return {value:[...chain].filter(([,x])=>x.o===p[0]&&x.m===p[1].mint).map(([k,x])=>({pubkey:k,account:acc(x)}))};
    if(m==='getMultipleAccounts') return {value:p[0].map(k=>chain.has(k)?acc(chain.get(k)):null)};
    if(m==='getAccountInfo') return {value:{owner:TK,data:{parsed:{type:'mint',info:{decimals:6}}}}}; if(m==='getAsset') return {content:{metadata:{symbol:'TEST',name:'Test'}}} };
  const W={pg,db,chain,calls,price:0.0001,setDown:v=>down=v,key:()=>bs58.encode(randomBytes(32)),
    set:t=>pg.query('update fm.t set v=$1',[t]),
    hold(w,m,a){ for(const [k,x] of chain) if(x.o===w&&x.m===m){ x.a=a; return k } const k=W.key(); chain.set(k,{o:w,m,a}); return k }};
  const cron=(await pg.query("select val from fm.config where key='cron'")).rows[0].val; const api0=makeApi({db,rpc,price:async()=>W.price,now:()=>clock?Date.UTC(2027,0,1):Date.now()}); W.rawApi=api0; W.api=(n,b)=>api0(n,b,'foreman.test',cron);
  W.wallet=()=>{ const sk=randomBytes(32); return {sk,w:bs58.encode(ed25519.getPublicKey(sk)),sign:m=>Buffer.from(ed25519.sign(Buffer.from(m),sk)).toString('base64')} };
  W.login=async u=>{ const h=(await W.api('hello',{wallet:u.w})).body; return u.token=(await W.api('login',{wallet:u.w,code:h.code,time:h.time,signature:u.sign(h.message)})).body.token };
  return W }
export function mine(prefix,bits,count,from=0){ const p=Buffer.from(prefix,'hex'),o=[]; for(let i=from;o.length<count;i++){ const n=Buffer.alloc(8); n.writeBigUInt64BE(BigInt(i)); if(createHash('sha256').update(p).update(n).digest().readUInt32BE(0)<2**(32-bits)) o.push(n.toString('hex')) } return o }
