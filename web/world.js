// The pits never stand still. Mining makes the whole site work faster, and every real proof pops out of the big coin.
export class World{
  constructor(p){ this.p=p; this.v=p.querySelector('video'); this.calm=matchMedia('(prefers-reduced-motion:reduce)'); const v=this.v; if(!v) return;
    const small=matchMedia('(max-width:820px)'); const src=()=>{ const s=small.matches?v.dataset.m:v.dataset.d; if(v.getAttribute('src')!==s){ v.src=s; this.go() } }; src(); small.onchange=src; this.calm.onchange=()=>this.go();
    this.seen=true; new IntersectionObserver(e=>{ this.seen=e[0].isIntersecting; this.go() }).observe(p); document.addEventListener('visibilitychange',()=>this.go()); addEventListener('pointerdown',()=>this.go(),{once:true}) }
  go(){ const v=this.v; if(this.calm.matches||!this.seen||document.hidden) return v.pause(); v.play()?.catch(()=>{}) }
  run(on){ this.on=on; const v=this.v; if(!v) return; clearInterval(this.t); const to=on?2.2:1; this.t=setInterval(()=>{ const d=to-v.playbackRate; if(Math.abs(d)<.06){ v.playbackRate=v.defaultPlaybackRate=to; clearInterval(this.t) } else v.playbackRate=v.defaultPlaybackRate=v.playbackRate+Math.sign(d)*.06 },60) }
  dig(){} proof(){ const e=document.createElement('b'); e.className='plus'; e.textContent='+1 proof'; this.p.append(e); setTimeout(()=>e.remove(),1300) }
}
