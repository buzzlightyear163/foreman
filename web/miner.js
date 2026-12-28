// FOREMAN miner: owns the worker threads. Nothing starts until start() is called from a click.
export const cores=()=>Math.max(1,navigator.hardwareConcurrency||2);
export const isPhone=()=>matchMedia('(pointer:coarse)').matches;
export const lowCpu=()=>10;                          // percent of the whole processor
export class Miner{
  constructor({src='worker.js',onWork=()=>{},onError=()=>{}}={}){ Object.assign(this,{src,onWork,onError}); this.w=[]; this.job=null; this.pct=lowCpu(); this.on=false; this.mode='' }
  plan(){ const want=cores()*this.pct/100, max=Math.max(1,cores()-1), n=Math.min(max,Math.max(1,Math.ceil(want))); return {n,duty:Math.min(1,Math.max(.05,want/n))} }
  setCpu(p){ this.pct=Math.min(80,Math.max(5,p)); if(this.on) this.fit() }
  setJob(j){ this.job=j; if(this.on) this.w.forEach(w=>w.postMessage({t:'job',job:j})) }
  start(j){ if(j) this.job=j; if(this.on||!this.job) return; this.on=true; this.fit() }
  stop(){ this.on=false; this.w.forEach(w=>w.terminate()); this.w=[] }
  fit(){ const {n,duty}=this.plan();
    while(this.w.length>n) this.w.pop().terminate();
    this.w.forEach(w=>w.postMessage({t:'duty',v:duty}));
    while(this.w.length<n){ const w=new Worker(this.src);
      w.onmessage=({data:d})=>{ if(!this.on) return; if(d.t==='work') this.onWork(d); if(d.t==='ready') this.mode=d.mode; if(d.t==='fatal'){ this.stop(); this.onError(d.e) } };
      w.onerror=()=>{ this.stop(); this.onError('The miner could not start') };
      w.postMessage({t:'duty',v:duty}); w.postMessage({t:'job',job:this.job}); this.w.push(w) } }
}
