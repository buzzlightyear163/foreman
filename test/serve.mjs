// Whole system locally: real site, real SQL in Postgres, real engine code, simulated chain.
import http from 'http'; import fs from 'fs'; import path from 'path'; import {world} from './lib.mjs';
const R=+process.env.ROUND||40,W=await world({clock:false}); await W.pg.exec(`update fm.config set val='${R}' where key='round_s'; update fm.config set val='21' where key='bits'; create or replace function fm.ends(p_n bigint) returns timestamptz language sql stable as $$ select to_timestamp((p_n+1)*${R}) $$`);
const csp=JSON.parse(fs.readFileSync('web/vercel.json')).headers[0].headers.find(h=>h.key==='Content-Security-Policy').value.replace('https://ntujrnzpuquzidmyfqal.supabase.co',''); const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg','.mp4':'video/mp4'};
setInterval(()=>W.api('tick',{}),2000); let q=Promise.resolve();
http.createServer(async(r,s)=>{ const u=new URL(r.url,'http://x'); let b=''; for await(const c of r) b+=c; const j=(c,o)=>{ s.writeHead(c,{'content-type':'application/json'}); s.end(JSON.stringify(o)) };
  try{ if(u.pathname.startsWith('/rest/')){ const f=u.pathname.split('/').pop(); if(!['fm_job','fm_submit','fm_board','fm_mines','fm_me'].includes(f)) return j(404,{}); return j(200,await W.db(f,JSON.parse(b))) }
    if(u.pathname.startsWith('/functions/')){ const a=await W.rawApi(u.pathname.split('/').pop(),JSON.parse(b),r.headers.host); return j(a.status,a.body) }
    if(u.pathname==='/t/hold'){ const o=JSON.parse(b); W.hold(o.w,o.m,o.a); return j(200,{}) }
    let f=u.pathname==='/'?'/index.html':u.pathname.startsWith('/m/')?'/mine.html':u.pathname; if(f==='/config.js'){ s.writeHead(200,{'content-type':'text/javascript'}); return s.end("export const CONFIG={ca:'',x:'',api:'',key:'k'}") }
    const d=fs.readFileSync(path.join('web',path.normalize(f))); s.writeHead(200,{'content-type':T[path.extname(f)]||'text/plain','content-security-policy':csp}); s.end(d) }catch(e){ s.writeHead(404); s.end(String(e.message)) } }).listen(8200,()=>console.log('up'));
