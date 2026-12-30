// The forge: distance fields drawn as black metal under hard light (the one Dreadgraft's creatures come out of; forge.c, kit.js). Only used for baking, nothing of it is in the game.
const fs = require('fs'), path = require('path'), cp = require('child_process'); const dir = __dirname;
const code = ['kit.js', 'models.js'].map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n'); const mod = { exports: {} };
new Function('module', code + '\nmodule.exports={Forge,Studio,RIDE,FOE,PROP,DECO,mats};')(mod); const K = mod.exports;
const st = new K.Studio(new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.join(dir, 'forge.wasm'))), {}).exports, 1024 * 1024);
const bin = '/tmp/forge_gr', T = (f) => fs.existsSync(f) ? fs.statSync(f).mtimeMs : 0;
if (T(bin) < Math.max(T(path.join(dir, 'native.c')), T(path.join(dir, 'forge.c')))) cp.execSync(`gcc -O3 -march=native -ffast-math -o ${bin} ${path.join(dir, 'native.c')} -lm -lpthread`);
// one picture, w x h, drawn twice as fine; gn: the second picture (which way it faces, how smooth, what glows ...), gn wide
K.shoot = (S, v, w, h, gn = 0, sharp = 45) => { const x = st.x, F = (p, n) => Buffer.from(x.memory.buffer.slice(p, p + n * 4)), n = S.q.length, m = S.m.length, o = Math.min(24, S.pr.length), l = Math.min(12, S.l.length);
  st.only = 1; st.load(S, { ...v, aa: v.aa ?? 9 }, w * 2, h * 2); st.only = 0;
  const r = cp.spawnSync(bin, [String(w * h * 4 + 4096)], { input: Buffer.concat([Buffer.from(new Int32Array([n, m, o, l, w * 2, h * 2, sharp, 0, 0, gn]).buffer), F(x.prims(), n * 28), F(x.mats(), m * 28), F(x.prof(), o * 34), F(x.lamps(), l * 8), F(x.cam(), 80)]), maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error('forge: ' + r.stderr); const px = new Uint8ClampedArray(r.stdout.subarray(0, w * h * 4)); if (gn) px.g = new Uint8Array(r.stdout.subarray(w * h * 4)); return px; };
K.sheet = (w, h) => { const b = Buffer.alloc(w * h * 4); return { w, h, b, put(px, pw, ph, x0, y0) { for (let y = 0; y < ph; y++) Buffer.from(px.buffer, px.byteOffset + y * pw * 4, pw * 4).copy(b, ((y0 + y) * w + x0) * 4); },
  save(file, q = 86) { const raw = file + '.rgba'; fs.writeFileSync(raw, b); cp.execFileSync('python3', ['-c', `from PIL import Image;im=Image.frombytes('RGBA',(${w},${h}),open(${JSON.stringify(raw)},'rb').read());im.save(${JSON.stringify(file)}${q ? `,quality=${q},method=6` : ''})`]); fs.unlinkSync(raw); } }; };
module.exports = K;
