#!/usr/bin/env node
// What each weapon does by itself against a crowd that never dies: 90 Husks who keep coming at somebody driving in a wide circle, 25 seconds.
//   node tools/bench.js [--gate twin|...: a gate stands between you and them all the time] [--ride bolt]
const load = require('./engine.js'); const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; }, GATE = arg('gate', ''), RIDE = arg('ride', 'nova'), N = +arg('n', 90);
const G = load('09'), e = G.ev_; const WK = e('WK');
const one = e(`((k,l,evo,split)=>{newRun({ride:'${RIDE}',seed:5});S.w=[];const w=addWeapon(k);w.l=l;w.ev=evo;S.m={};if(split)S.m.split=2;calc();S.p.max=S.p.hp=1e9;
  for(let i=0;i<${N};i++){const a=i/${N}*TAU*7,r=90+i*2.4;const m=spawn(i%14===13?'brute':'husk',cos(a)*r,sin(a)*r);m.hp=m.max=1e9}
  const dir=director;let t=0;S.dir.off=1;while(t<25){t+=1/60;S.t=1;S.windT=99;S.redT=99;S.crateT=99;const p=S.p,ox=p.x,oy=p.y;const a=t*.5;p.vx=cos(a)*S.s.sp*.6;p.vy=sin(a)*S.s.sp*.6;p.a=a;p.x+=p.vx/60;p.y+=p.vy/60;S.fr=(S.fr||0)+1;p.inv=1;
    if('${GATE}'){let g=S.G[0];if(!g||hypot(g.x-p.x,g.y-p.y)>120){S.G.length=0;const q=nearest(p.x,p.y,300);const b=q?atan2(q.y-p.y,q.x-p.x):a;g=addGate(p.x+cos(b)*60,p.y+sin(b)*60,b+PI/2,{k:'${GATE}'})}g.hp=100}
    S.now=t;S.t=1+t;foes(1/60);grid();arms(1/60);shots(1/60);places(1/60);S.ev.length=0;S.X.length=0}
  let d=0;for(const q in S.by)if(q!=='gate')d+=S.by[q];return d/25})`);
console.log('dps against a crowd' + (GATE ? ', ' + GATE + ' gate' : '') + '\nweapon      L1    L4    L8    evolved  L8+split2');
for (const k of WK) { const r = [one(k, 1, 0, 0), one(k, 4, 0, 0), one(k, 8, 0, 0), one(k, 8, 1, 0), one(k, 8, 0, 1)]; console.log(k.padEnd(9) + r.map((v) => String(Math.round(v)).padStart(6)).join('')); }
