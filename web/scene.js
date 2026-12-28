// The dig. Rock is removed only by real hashes, ore only appears on a real proof.
const C={r:['#E3A23F','#DA9634','#EBAF50','#D28C2C'],hole:'#4A2035',floor:'#38162A',ink:'#21142B',helm:'#FFD91A',skin:'#F3C39B',suit:'#2F6F86',ore:'#8FF3DC',wood:'#8C4A24',lamp:'rgba(255,233,130,.30)'};
const rnd=(x,y)=>{ let h=Math.imul(x,374761393)^Math.imul(y,668265263); h=Math.imul(h^h>>>13,1274126177); return ((h^h>>>16)>>>0)/4294967296 };
export class Scene{
  constructor(cv,{at=()=>.5}={}){ this.c=cv; this.at=at; this.x=0; this.goal=0; this.ore=[]; this.bits=[]; this.on=false; this.sw=0; this.calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
    this.ro=new ResizeObserver(()=>this.size()); this.ro.observe(cv); this.size() }
  size(){ const r=this.c.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1); this.w=r.width; this.h=r.height; this.c.width=r.width*d; this.c.height=r.height*d; this.g=this.c.getContext('2d'); this.g.setTransform(d,0,0,d,0,0); this.draw(0) }
  dig(h){ this.goal=Math.min(this.goal+h/6e6,this.x+3) }
  proof(){ if(this.ore.length<14) this.ore.push({p:0,y:rnd(this.ore.length,Date.now()&1023)}) }
  run(v){ this.on=v; if(this.live) return; this.live=true; let l=performance.now(),acc=0; const f=t=>{ const dt=Math.min(.05,(t-l)/1000); l=t; acc+=dt; if(acc>=.03){ this.step(acc); this.draw(t); acc=0 } if(this.on||this.ore.length||this.bits.length) requestAnimationFrame(f); else{ this.live=false; this.draw(0) } }; requestAnimationFrame(f) }
  step(dt){ const o=this.x; this.x+=(this.goal-this.x)*Math.min(1,dt*2.4); if(this.on) this.sw+=dt*5.2; const u=this.u, px=this.px;
    if(!this.calm&&this.on&&Math.floor(this.sw/Math.PI)!==Math.floor((this.sw-dt*5.2)/Math.PI)) for(let i=0;i<4;i++) this.bits.push({x:px-u*1.1,y:this.fy-u*(.6+Math.random()*1.6),vx:30+Math.random()*70,vy:-60-Math.random()*70,s:2+Math.random()*4,t:.7});
    for(const b of this.bits){ b.x+=b.vx*dt; b.y+=b.vy*dt; b.vy+=340*dt; b.t-=dt } this.bits=this.bits.filter(b=>b.t>0); for(const k of this.ore) k.p+=dt*(this.w<600?150:230); this.ore=this.ore.filter(k=>px+u*1.4+k.p<this.w+40) }
  draw(){ const g=this.g,{w,h}=this; if(!w) return; const u=this.u=Math.max(22,Math.min(44,h/7.2)); this.px=w*this.at(w); this.fy=Math.round(h*.66); const px=this.px,fy=this.fy,top=fy-u*2.9;
    const off=((this.x*u)%u+u)%u, base=Math.floor(this.x);
    for(let j=0;j*u<h+u;j++) for(let i=-1;i*u<w+u;i++){ const cx=i-base,r=rnd(cx,j); g.fillStyle=C.r[Math.floor(r*4)]; g.fillRect(i*u+off-.5,j*u-.5,u+1,u+1);
      if(r>.93){ g.fillStyle='#C27A20'; g.beginPath(); g.arc(i*u+off+u*.5,j*u+u*.5,u*.2,0,7); g.fill() } if(r<.012){ g.fillStyle=C.ore; g.beginPath(); const x=i*u+off+u*.5,y=j*u+u*.5,s=u*.24; g.moveTo(x,y-s); g.lineTo(x+s,y); g.lineTo(x,y+s); g.lineTo(x-s,y); g.fill() } }
    // tunnel with a rough working face
    g.fillStyle=C.hole; g.beginPath(); g.moveTo(w,top); const face=px-u*1.25; g.lineTo(face+u*.5,top); for(let k=0;k<=6;k++){ const y=top+(fy-top)*k/6; g.lineTo(face+(rnd(base,k)-.4)*u*.55,y) } g.lineTo(w,fy); g.fill(); g.fillStyle=C.floor; g.fillRect(face,fy-u*.14,w-face,u*.14);
    for(let i=-1;i*u*5<w+u*5;i++){ const x=i*u*5+((this.x*u)%(u*5)); if(x<px+u*1.2) continue; g.fillStyle=C.wood; g.fillRect(x,top,u*.26,fy-top); g.fillRect(x-u*.5,top,u*1.26,u*.24) }
    g.strokeStyle='#B9A6B4'; g.lineWidth=2; g.beginPath(); g.moveTo(px+u*.9,fy-u*.1); g.lineTo(w,fy-u*.1); g.stroke();
    const on=this.on, hy=fy-u*2.05, bob=on?Math.sin(this.sw)*1.2:0;
    if(on){ g.fillStyle=C.lamp; g.beginPath(); g.moveTo(px-u*.3,hy-u*.12); g.lineTo(px-u*4.4,hy-u*1.5); g.lineTo(px-u*4.4,hy+u*2.1); g.fill() }
    // miner, facing the rock
    g.fillStyle=C.ink; g.fillRect(px-u*.28,fy-u*.62,u*.24,u*.5); g.fillRect(px+u*.1,fy-u*.62,u*.24,u*.5); g.fillStyle=C.suit; g.beginPath(); g.roundRect(px-u*.36,fy-u*1.55+bob,u*.78,u*1.02,u*.16); g.fill(); g.fillStyle=C.skin; g.beginPath(); g.arc(px-.02*u,hy+u*.22+bob,u*.34,0,7); g.fill();
    g.fillStyle=C.helm; g.beginPath(); g.arc(px,hy+u*.1+bob,u*.42,Math.PI,0); g.fill(); g.fillRect(px-u*.62,hy+u*.06+bob,u*1.08,u*.11); g.fillStyle=on?'#fff':'#E8C300'; g.beginPath(); g.arc(px-u*.4,hy-u*.1+bob,u*.12,0,7); g.fill();
    g.save(); g.translate(px-u*.05,fy-u*1.2+bob); g.rotate(on?-.35+Math.sin(this.sw)*.75:-.95); g.strokeStyle=C.wood; g.lineWidth=u*.12; g.lineCap='round'; g.beginPath(); g.moveTo(0,0); g.lineTo(-u*1.12,0); g.stroke(); g.strokeStyle='#E9E4EE'; g.lineWidth=u*.14; g.beginPath(); g.moveTo(-u*1.0,-u*.55); g.quadraticCurveTo(-u*1.28,0,-u*1.0,u*.55); g.stroke(); g.strokeStyle=C.suit; g.lineWidth=u*.22; g.beginPath(); g.moveTo(0,0); g.lineTo(-u*.45,0); g.stroke(); g.restore();
    for(const b of this.bits){ g.fillStyle='#EBAF50'; g.fillRect(b.x,b.y,b.s,b.s) }
    for(const k of this.ore){ const x=px+u*1.4+k.p,y=fy-u*.12; g.fillStyle=C.ore; for(const [a,s] of [[-.22,.3],[.2,.34],[0,.42]]){ g.beginPath(); g.moveTo(x+a*u,y-u*(.62+s)); g.lineTo(x+a*u+u*.26,y-u*.6); g.lineTo(x+a*u-u*.26,y-u*.6); g.fill() } g.fillStyle=C.ink; g.beginPath(); g.moveTo(x-u*.6,y-u*.68); g.lineTo(x+u*.6,y-u*.68); g.lineTo(x+u*.44,y-u*.16); g.lineTo(x-u*.44,y-u*.16); g.fill(); g.fillStyle='#B9A6B4'; for(const a of [-.26,.26]){ g.beginPath(); g.arc(x+a*u,y-u*.1,u*.13,0,7); g.fill() } }
  }
}
