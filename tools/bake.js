#!/usr/bin/env node
// Bakes everything that moves into sheets of 2048 x 2048 (www/gr/a0.webp ...), beside each a second one of half the size with which way a spot faces and what glows (n0.webp ...),
// writes where everything lies to src/assets/atlas.json, and the big pictures for the hangar and the bosses (www/gr/p_*.webp).
//   node tools/bake.js [all|field|big]        OUT=/tmp/try puts the pictures there to look at first. About five minutes.
const fs = require('fs'), path = require('path'); const K = require('./forge'); const what = process.argv[2] || 'all', OUT = process.env.OUT || path.join(__dirname, '../www/gr'), N = 2048; fs.mkdirSync(OUT, { recursive: true });
const PITCH = 50, TAU = Math.PI * 2; let count = 0; const t0 = Date.now();
// [kind, name, cell, directions, frames, opts per frame]
const LIST = [];
for (const k in K.RIDE) LIST.push(['ride', k, 160, 16, 1, () => ({})]);
const F = { mite: [64, 8, 2], husk: [100, 8, 4], skit: [96, 8, 4], brute: [152, 8, 4], spit: [108, 8, 3], lanc: [132, 8, 4], gnaw: [128, 8, 4], wisp: [100, 8, 4], brood: [128, 8, 2], ward: [136, 8, 2] };
for (const k in F) LIST.push(['foe', k, ...F[k], (f, n) => ({ w: f / n * TAU })]);
LIST.push(['foe', 'ram', 320, 12, 2, (f) => ({ w: f * Math.PI, st: 0 })], ['foe', 'loom', 320, 3, 4, (f, n) => ({ w: f / n * TAU })], ['foe', 'keep', 384, 8, 2, (f) => ({ w: f * Math.PI })]);
const GC = { twin: '#38b6ff', grind: '#ffa24a', slip: '#ff6f92', bast: '#b6e060', well: '#a86aff', plague: '#8ae03a', hatch: '#ffc83a' };
for (const k in GC) LIST.push(['prop', 'post', 96, 1, 1, () => ({ g: GC[k] }), 'post_' + k]); LIST.push(['prop', 'post', 96, 1, 1, () => ({ g: '#ff2a1a', red: 1 }), 'post_red']);
LIST.push(['prop', 'saw', 76, 1, 4, (f) => ({ w: f / 4 * TAU / 10 })], ['prop', 'drone', 64, 8, 1, () => ({})], ['prop', 'mine', 56, 1, 1, () => ({})], ['prop', 'cache', 104, 1, 1, () => ({}), 0, 25], ['prop', 'core', 96, 1, 4, (f) => ({ w: f })], ['prop', 'fix', 80, 1, 1, () => ({}), 0, 20], ['prop', 'mag', 80, 1, 1, () => ({}), 0, 25], ['prop', 'bomb', 80, 1, 1, () => ({})], ['prop', 's1', 40, 1, 1, () => ({})], ['prop', 's2', 48, 1, 1, () => ({})], ['prop', 's3', 60, 1, 1, () => ({})]);
for (const w in K.DECO) K.DECO[w].forEach((fn, i) => LIST.push(['deco', w + i, 150, 1, 1, () => ({}), 'd_' + w + i, 30, fn]));
const sheets = [];
// lays blocks on shelves, the tallest first
const place = (group, L) => { let sh = null, x = 0, y = 0, sh_h = 0; const add = () => { sh = { a: K.sheet(N, N), g: K.sheet(N / 2, N / 2), group }; sheets.push(sh); x = y = sh_h = 0; };
  for (const q of L.sort((a, b) => b[2] - a[2])) { const [, name, c, D, Fr] = q; q.cells = []; for (let f = 0; f < Fr; f++) for (let d = 0; d < D; d++) { if (!sh) add(); if (x + c > N) { x = 0; y += sh_h; sh_h = 0; } if (y + c > N) add(); q.cells.push([sheets.length - 1, x, y]); x += c; sh_h = Math.max(sh_h, c); } } };
const isBoss = (q) => ['ram', 'loom', 'keep'].includes(q[1]);
place('a', LIST.filter((q) => q[0] !== 'foe')); place('b', LIST.filter((q) => q[0] === 'foe' && !isBoss(q))); place('c', LIST.filter(isBoss));
const model = (S, q, o) => q[0] === 'ride' ? K.RIDE[q[1]](S, o) : q[0] === 'foe' ? K.FOE[q[1]](S, o) : q[0] === 'deco' ? q[8](S) : K.PROP[q[1]](S, o);
// the second picture comes three high: across, up, and a third of four small ones (smooth, near, glow, light through)
const relief = (g, n) => { const h = n >> 1, o = new Uint8ClampedArray(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, q = (2 * n + (y >> 1)) * n + (x >> 1), glow = g[q + h * n]; const near = g[q + h]; o[i * 4] = g[i]; o[i * 4 + 1] = g[n * n + i]; o[i * 4 + 2] = glow; o[i * 4 + 3] = 255; } return o; };
if (what !== 'big') { const A = {}; for (const q of LIST) { const [kind, name, c, D, Fr, fo, alias, yaw] = q; let R = 0, cy = 0; const S0 = new K.Forge(), m0 = model(S0, q, fo(0, Fr)); R = m0.R; cy = m0.cy; const half = R; let i = 0;
    for (let f = 0; f < Fr; f++) for (let d = 0; d < D; d++) { const S = new K.Forge(); model(S, q, fo(f, Fr)); const v = { yaw: D > 1 ? (name === 'loom' ? d * 20 : d / D * 360 - 90) : (yaw || 0), pitch: PITCH, half, ty: cy, floor: -9, exp: kind === 'foe' ? .98 : .92, bloom: kind === 'prop' ? .8 : .7 }; const px = K.shoot(S, v, c, c, c >> 1), [s, x, y] = q.cells[i++]; sheets[s].a.put(px, c, c, x, y); sheets[s].g.put(relief(px.g, c >> 1), c >> 1, c >> 1, x >> 1, y >> 1); count++; }
    // where a thing touches the ground, as a share of the cell below its middle
    A[alias || name] = { c, d: D, f: Fr, r: R, g: +(cy * Math.cos(PITCH * Math.PI / 180) / half / 2).toFixed(4), at: q.cells }; process.stdout.write(name + ' '); }
  sheets.forEach((s, i) => { s.a.save(path.join(OUT, `a${i}.webp`), 88); s.g.save(path.join(OUT, `n${i}.webp`), 82); }); if (!process.env.OUT) { fs.mkdirSync(path.join(__dirname, '../src/assets'), { recursive: true }); fs.writeFileSync(path.join(__dirname, '../src/assets/atlas.json'), JSON.stringify({ n: sheets.length, boss: sheets.findIndex((s) => s.group === 'c'), t: A })); } else fs.writeFileSync(path.join(OUT, 'atlas.json'), JSON.stringify({ n: sheets.length, t: A }));
  console.log('\n' + sheets.length + ' sheets, ' + count + ' pictures, ' + Math.round((Date.now() - t0) / 1000) + ' s'); }
if (what !== 'field') { const put = (n, px, w, h, q) => { const s = K.sheet(w, h); s.put(px, w, h, 0, 0); s.save(path.join(OUT, n + '.webp'), q); };
  for (const k in K.RIDE) { const S = new K.Forge(), m = K.RIDE[k](S, {}); put('p_' + k, K.shoot(S, { yaw: 34, pitch: 24, half: m.R * .98, ty: m.cy + .04, floor: -9, exp: .95 }, 520, 520), 520, 520, 86); process.stdout.write('p_' + k + ' '); }
  for (const [k, y] of [['ram', 28], ['loom', 10], ['keep', 26]]) { const S = new K.Forge(), m = K.FOE[k](S, { w: .6 }); put('p_' + k, K.shoot(S, { yaw: y, pitch: 14, half: m.R * .96, ty: m.cy + .18, floor: -9, exp: 1 }, 760, 760), 760, 760, 86); process.stdout.write('p_' + k + ' '); } console.log(Math.round((Date.now() - t0) / 1000) + ' s'); }
