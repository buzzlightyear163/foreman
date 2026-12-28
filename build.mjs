import fs from 'fs';
const b=f=>fs.readFileSync(f).toString('base64');
fs.writeFileSync('web/worker.js',fs.readFileSync('web/worker.src.js','utf8').replace('__SIMD__',b('build/simd.wasm')).replace('__PLAIN__',b('build/plain.wasm')));
