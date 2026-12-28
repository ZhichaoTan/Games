// node simplify.mjs <meshopt package folder> <job.json> : reduces triangle lists with meshoptimizer (MIT, only used here on the desk, nothing of it ships)
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url';
const [, , pkg, job] = process.argv; const { MeshoptSimplifier: S } = await import(pathToFileURL(path.join(pkg, 'meshopt_simplifier.js'))); await S.ready;
const J = JSON.parse(fs.readFileSync(job)), dir = path.dirname(job), rd = (n, T) => { const b = fs.readFileSync(path.join(dir, n)); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
for (const j of J) { const idx = rd(j.idx, Uint32Array), pos = rd(j.pos, Float32Array), att = rd(j.att, Float32Array), lock = j.lock ? rd(j.lock, Uint8Array) : null;
  const [r, e] = S.simplifyWithAttributes(idx, pos, 3, att, j.w.length, j.w, lock, Math.min(idx.length, j.target * 3), j.err, j.flags || []); fs.writeFileSync(path.join(dir, j.out), Buffer.from(r.buffer, r.byteOffset, r.byteLength)); if (process.env.V) console.log(j.name, idx.length / 3, '->', r.length / 3, 'of', j.target, 'err', e.toFixed(4)); }
