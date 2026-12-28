// The big coin in the pit turns while you mine. Frames are path-traced renders that match the picture behind them.
export class World{
  constructor(cv,src,n=20){ this.c=cv; this.g=cv.getContext('2d'); this.n=n; this.f=0; this.v=0; this.img=new Image(); this.img.onload=()=>{ this.w=this.img.width/n; cv.width=this.w; cv.height=this.img.height; this.ready=true; this.draw() }; this.img.src=src; this.calm=matchMedia('(prefers-reduced-motion:reduce)').matches }
  draw(){ if(this.ready) this.g.drawImage(this.img,Math.floor(this.f)%this.n*this.w,0,this.w,this.c.height,0,0,this.w,this.c.height) }
  dig(){} proof(){ const e=document.createElement('b'); e.className='plus'; e.textContent='+1 proof'; this.c.parentNode.append(e); setTimeout(()=>e.remove(),1300) }
  run(v){ this.on=v; if(this.live||this.calm) return; this.live=true; let l=performance.now(); const k=t=>{ const d=Math.min(.05,(t-l)/1000); l=t; this.v+=((this.on?14:0)-this.v)*Math.min(1,d*2.5); const o=Math.floor(this.f); this.f+=this.v*d;
    if(!this.on&&this.v<4){ if(Math.floor(this.f)%this.n===0||this.v<.05){ this.f=0; this.v=0; this.live=false; return this.draw() } this.v=Math.max(this.v,4) } if(Math.floor(this.f)!==o) this.draw(); requestAnimationFrame(k) }; requestAnimationFrame(k) }
}

// A coin's own mine: the coin face is the token's picture, hung on the crane.
export class Pit{ constructor(p){ this.p=p } dig(){} run(v){ this.on=v } proof(){ const e=document.createElement('b'); e.className='plus'; e.textContent='+1 proof'; this.p.append(e); setTimeout(()=>e.remove(),1300) } }
