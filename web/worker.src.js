// FOREMAN mining worker. Runs in its own thread, works in short slices and rests between them.
const SIMD='__SIMD__',PLAIN='__PLAIN__';
const dec=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
let X=null,mode='',job=null,duty=.25,gen=0,rate=0;
async function boot(){ for(const [m,b] of [['simd',SIMD],['wasm',PLAIN]]){ try{ X=(await WebAssembly.instantiate(dec(b),{})).instance.exports; mode=m; break }catch(e){} }
  if(!X) return postMessage({t:'fatal',e:'This browser cannot run the miner'}); postMessage({t:'ready',mode}) }
const ready=boot();
const hex8=n=>(n>>>0).toString(16).padStart(8,'0');
async function run(my){
  await ready; if(!X) return;
  const P=new Uint32Array(X.memory.buffer,X.prefix(),9), O=new Uint32Array(X.memory.buffer,X.out(),256);
  for(let i=0;i<8;i++) P[i]=parseInt(job.prefix.slice(i*8,i*8+8),16);
  let hi=crypto.getRandomValues(new Uint32Array(1))[0], lo=0, n=4096, done=0, last=performance.now(), found=[];
  P[8]=hi; X.prepare();
  while(my===gen){
    const t=performance.now(), k=X.mine(lo,n,job.bits);
    for(let i=0;i<k;i++) found.push(hex8(hi)+hex8(O[i]));
    const ms=performance.now()-t; done+=n; lo+=n;
    if(lo>4e9){ lo=0; hi=(hi+1)>>>0; P[8]=hi; X.prepare() }
    if(ms<12) n=Math.min(n*2,1<<22); else if(ms>28) n=Math.max(4096,n>>1);
    const now=performance.now();
    if(now-last>500||found.length){ postMessage({t:'work',hashes:done,ms:now-last,found,round:job.round}); done=0; found=[]; last=now }
    // a full rest of at least 1 ms keeps stop and settings responsive
    await new Promise(r=>setTimeout(r,Math.max(1,ms*(1-duty)/duty)));
  }
}
onmessage=({data:d})=>{
  if(d.t==='duty') duty=Math.min(1,Math.max(.05,d.v));
  if(d.t==='job'){ job=d.job; run(++gen) }
  if(d.t==='stop'){ gen++; postMessage({t:'stopped'}) }
};
