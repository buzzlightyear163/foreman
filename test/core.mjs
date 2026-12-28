import fs from 'fs';import {createHash,randomBytes} from 'crypto';
for(const m of ['simd','plain']){const X=(await WebAssembly.instantiate(fs.readFileSync(`build/${m}.wasm`),{})).instance.exports;
 const P=new Uint32Array(X.memory.buffer,X.prefix(),9),O=new Uint32Array(X.memory.buffer,X.out(),256);const pre=randomBytes(36);
 for(let i=0;i<9;i++)P[i]=pre.readUInt32BE(i*4);X.prepare();
 const N=200000,k=X.mine(0,N,12);const got=[...O.slice(0,k)].join();const want=[];
 for(let n=0;n<N;n++){const b=Buffer.alloc(40);pre.copy(b);b.writeUInt32BE(n,36);if(createHash('sha256').update(b).digest().readUInt32BE(0)<2**20)want.push(n)}
 const t=performance.now();X.mine(0,4e6,30);console.log(m,'lanes',X.lanes(),'found',k,'matches node crypto:',got===want.join(),(4e3/(performance.now()-t)).toFixed(1),'MH/s')}
