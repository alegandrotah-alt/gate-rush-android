// Somebody who plays: looks where the crowd is thinnest, fetches shards, plants gates and dives through them.
//   good: plans ahead (evolutions, red gates). careless: steers alright, taps at random and takes the first card. still: never moves. circle: drives in a circle and never plants
module.exports = `(()=>{const B={kind:'good',inp:{x:0,y:0,plant:0},T:0,px:1,py:0,red:0};
B.start=k=>{B.kind=k||'good';B.dm=0;B.inp={x:0,y:0,plant:0};B.T=0;B.px=1;B.py=0;B.r=rng(7);B.wander=0};
B.card=()=>{const P=S.pick,c=P.c;if(B.kind!=='good')return B.kind==='careless'?0:(B.r()*c.length)|0;let b=0,bs=-1e9;const LK={core:0};
  c.forEach((q,i)=>{let s=B.r()*.6;if(q.k==='w'){const w=hasW(q.id);s+=w?3+q.l*.32:(S.w.length<3?3.6:S.w.length<4?2.4:1.2);if(q.l>=7)s+=1.5}else if(q.k==='m'){const ev=S.w.some(w=>WEAP[w.k].ev.m===q.id);s+=S.m[q.id]?2+({cap:1.2,over:1.4,plate:.9,lens:.8,nano:.7,split:2}[q.id]||0):(ev?3.2:1.4)+({cap:1.2,over:1.4,plate:1,split:2.2,nano:.9}[q.id]||0)}else if(q.k==='c')s+={light:3,over:2.6,army:2.2,shock:2.4,echo:1.8,skin:2,toll:1.5,pull:1.2}[q.id]||1;else s+=S.p.hp<S.p.max*.6&&q.id==='fix'?2:1;if(s>bs){bs=s;b=i}});return b};
B.drive=dt=>{const p=S.p,I=B.inp;if(B.kind==='still'){I.x=I.y=0;return I}if(B.kind==='circle'){I.x=cos(S.t*.55);I.y=sin(S.t*.55);return I}
  B.T-=dt;if(B.T>0)return I;B.T=.1;const E=S.E,near=[];let n240=0,cx=0,cy=0,close=0;B.near=S.t<200&&(S.w[0].k==='saws'||S.w[0].k==='spray'||S.w[0].k==='flak');for(const e of E){const dx=e.x-p.x,dy=e.y-p.y,d=hypot(dx,dy);if(d<300){near.push(e);if(d<240){n240++;cx+=dx/d;cy+=dy/d}if(d<74+e.r)close++}}
  const G=S.G.filter(g=>g.own),red=S.G.find(g=>!g.own&&!g.lm&&!g.open),lm=S.G.filter(g=>g.lm),ripe_=S.w.some(ripe);let best=-1e9,bx=0,by=0;const v=S.s.sp;
  for(let i=0;i<17;i++){const a=i/16*TAU,ux=i<16?cos(a):0,uy=i<16?sin(a):0;let s=0;
    for(const T of[.22,.5,.95]){const X=p.x+ux*v*T,Y=p.y+uy*v*T;let dg=0;for(const e of near){const dx=p.x-e.x,dy=p.y-e.y,d=hypot(dx,dy)||1,f=min(d,(e.st===2?430:e.sp)*T*.8),ex=e.x+dx/d*f*(e.st===2?0:1)+(e.st===2?cos(e.a)*f:0),ey=e.y+dy/d*f*(e.st===2?0:1)+(e.st===2?sin(e.a)*f:0),q=hypot(ex-X,ey-Y)-e.r-13;const W=B.near?20:34;if(q<W)dg+=(W-q)*(q<4?3:1)*(e.dmg/8)}
      for(const h of S.H){const q=hypot(h.x+h.vx*T-X,h.y+h.vy*T-Y);if(q<30)dg+=(30-q)*2.4}
      for(const z of S.Z)if(z.k==='boom'&&z.t<T+.5){const q=hypot(z.x-X,z.y-Y);if(q<z.r+16)dg+=(z.r+16-q)*2.4+20}
      const b=S.boss&&S.boss.beam;if(b&&b.t>-.6)for(let k=0;k<2;k++){const A=b.a+b.s*b.l*T+k*PI,x=X-S.boss.x,y=Y-S.boss.y,al=x*cos(A)+y*sin(A),of=abs(-x*sin(A)+y*cos(A));if(al>20&&al<400&&of<34)dg+=(34-of)*4}
      if(S.boss&&S.boss.st===1&&S.boss.k===FI.ram){const x=X-S.boss.x,y=Y-S.boss.y,al=x*cos(S.boss.a)+y*sin(S.boss.a),of=abs(-x*sin(S.boss.a)+y*cos(S.boss.a));if(al>0&&of<80)dg+=(80-of)*1.6}
      s-=dg*(T<.3?1.5:T<.6?1:.55)}
    const X=p.x+ux*60,Y=p.y+uy*60;let g=0;for(const x of S.X){const d=hypot(x.x-X,x.y-Y);if(d<360){const w=x.k==='s'?min(5,x.v):x.k==='cache'||x.k==='core'?70:x.k==='fix'?(p.hp<p.max*.7?80:4):16;g+=w*60/(30+d)}}s+=min(60,g)*1.1;
    // a little curiosity, a little steadiness
    s+=(ux*B.px+uy*B.py)*5;if(B.near&&n240&&p.hp>p.max*.45)s+=(ux*cx+uy*cy)/n240*14;if(i===16)s-=4;
    if(B.kind==='good'){for(const q of G){const x=(q.x-p.x),y=(q.y-p.y),d=hypot(x,y)||1,al=(ux*x+uy*y)/d;if((close>=6||p.hp<p.max*.45&&close>=3||ripe_)&&d<170)s+=al*70*(1-d/260)}
      if(red&&p.hp>p.max*.62&&S.lvl>=5+S.t/40){const x=red.x-p.x,y=red.y-p.y,d=hypot(x,y)||1;s+=(ux*x+uy*y)/d*26}
      for(const q of lm){const x=q.x-p.x,y=q.y-p.y,d=hypot(x,y)||1;if(d<260)s+=(ux*x+uy*y)/d*34}}
    if(s>best){best=s;bx=ux;by=uy}}
  I.x=bx;I.y=by;if(bx||by){B.px=B.px*.6+bx*.4;B.py=B.py*.6+by*.4}
  if(S.gc>=1&&B.kind!=='noplant'){if(B.kind==='careless'){if(B.r()<.004)I.plant=1}else if((n240>=9||S.boss&&hypot(S.boss.x-p.x,S.boss.y-p.y)<330)&&G.length<S.gmax||ripe_&&!G.length)I.plant=1}return I};
return B})()`;
