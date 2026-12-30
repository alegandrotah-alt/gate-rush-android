// ---------- the Hollow: how they arrive and what they do ----------
// how late it is for them: at depth 5 everything comes a fifth sooner
const late=()=>S.dp>=5?S.t*1.25:S.t;
const hpT=()=>{const m=late()/60;return 1+m*.08+m*m*.04+m*m*m*.0055+(S.stay?(S.t-S.stay)/60*2.4:0)};
function spawn(k,x,y,big){if(S.E.length>=(big||FOES[k].boss?MAXE+60:MAXE))return null;const D=FOES[k],d=S.dp,m=D.boss?1+.28*d:hpT()*(d>=1?1.25:1)*(1-.28*S.ease*max(0,1-S.t/330)),hp=D.hp*m*(big?11:1),
  e={k:FI[k],x,y,hp,max:hp,r:D.r*(big?1.5:1),sp:D.sp*(d>=2?1.1:1)*rr(.93,1.07),dmg:D.dmg*(big?1.5:1)*(1+late()/600*.7),w:D.w*(big?4:1),hv:(D.hv??1)*(big?.15:1),a:0,kx:0,ky:0,vx:0,vy:0,t:rnd()*9,st:0,cd:rr(.5,2.4),hitT:0,cT:0,stun:0,slow:0,psn:0,psnT:0,psnS:'',psnC:0,big:big?1:0,tw:null,id:S.id++,o:rr(-.5,.5),dead:0,near:0,s2:0,n:0};
  e.a=atan2(S.p.y-y,S.p.x-x);if(big){e.tw=[rp(TWK)];if(d>=3){const q=rp(TWK.filter(t=>t!==e.tw[0]));e.tw.push(q)}if(e.tw.includes('swift'))e.sp*=1.5;else e.sp*=1.08}
  S.E.push(e);return e}
// a place just outside of what you see; ahead: where you are driving to
function edge(ahead){const p=S.p,X=S.vx+44,Y=S.vy+44;let a;if(ahead&&hypot(p.vx,p.vy)>30)a=atan2(p.vy,p.vx)+rr(-.75,.75);else a=rnd()*TAU;const c=cos(a),s=sin(a),k=min(X/max(1e-4,abs(c)),Y/max(1e-4,abs(s)));return[p.x+c*k,p.y+s*k,a]}
function shot(x,y,a,sp,dmg,r,kind,life){if(S.H.length<240)S.H.push({x,y,vx:cos(a)*sp,vy:sin(a)*sp,r:r||6,dmg,t:life||5,k:kind||0})}
function foes(dt){const p=S.p,E=S.E,far=S.vx+S.vy+130;S.wards.length=0;for(const e of E)if(e.k===FI.ward&&e.hp>0)S.wards.push(e);
  for(let i=E.length-1;i>=0;i--){const e=E[i];if(e.dead){E[i]=E[E.length-1];E.pop();continue}const D=FOES[FK[e.k]];e.t+=dt;if(e.hitT>0)e.hitT-=dt;if(e.cT>0)e.cT-=dt;if(e.cd>0)e.cd-=dt;if(e.slow>0)e.slow-=dt;
    if(e.psnT>0){e.psnT-=dt;e.psnC+=dt;if(e.psnC>=.3){hit(e,e.psn*.3,e.psnS,0,0,{dot:1,gas:e.psnS==='spray'&&(hasW('spray')||{}).ev});e.psnC=0;if(e.dead)continue}}
    let dx=p.x-e.x,dy=p.y-e.y,d=sqrt(dx*dx+dy*dy)||1,ux=dx/d,uy=dy/d,mx=ux,my=uy,sp=e.sp;
    // too far behind: put back ahead of you
    if(d>far&&!D.boss){const q=edge(rnd()<.6);e.x=q[0];e.y=q[1];e.kx=e.ky=0;e.st=0;continue}
    if(e.stun>0){e.stun-=dt;sp=0}
    else switch(D.ai){
      case'walk':{const a=e.o*min(1,d/260);mx=ux*cos(a)-uy*sin(a);my=ux*sin(a)+uy*cos(a);break}
      case'keep':if(d<150){mx=-ux;my=-uy}else if(d<225){mx=-uy*(e.o>0?1:-1);my=ux*(e.o>0?1:-1);sp*=.7}if(e.cd<=0&&d<300){e.cd=2.7;e.s2=.35;shot(e.x,e.y,atan2(dy,dx),e.big?170:135,e.dmg,e.big?11:7,1);ev('spit',e.x,e.y)}break;
      case'keep2':if(d<120){mx=-ux;my=-uy}else if(d<165)sp=0;break;
      case'dash':if(e.st===0){if(d<235&&e.cd<=0){e.st=1;e.s2=.78;e.a=atan2(dy,dx);ev('aim',e.x,e.y)}}
        if(e.st===1){sp=0;e.s2-=dt;if(e.s2>.25)e.a+=clamp(angD(e.a,atan2(dy,dx)),-2*dt,2*dt);if(e.s2<=0){e.st=2;e.s2=.52}}
        else if(e.st===2){mx=cos(e.a);my=sin(e.a);sp=e.big?520:450;e.s2-=dt;if(e.s2<=0){e.st=3;e.s2=1}}
        else if(e.st===3){sp=0;e.s2-=dt;if(e.s2<=0){e.st=0;e.cd=rr(1.6,2.8)}}break;
      case'gate':{let g=null,gd=1e9;for(const q of S.G)if(q.own){const l=hypot(q.x-e.x,q.y-e.y);if(l<gd){gd=l;g=q}}if(g&&gd<620){const sd=(e.o>0?1:-1),X=g.x+cos(g.a)*g.hw*sd*.9,Y=g.y+sin(g.a)*g.hw*sd*.9,L=hypot(X-e.x,Y-e.y)||1;mx=(X-e.x)/L;my=(Y-e.y)/L;ux=mx;uy=my;if(L<20){sp=0;g.hp-=(e.big?30:15)*dt;e.near=1;if((e.t*3|0)!==((e.t-dt)*3|0))ev('gnaw',X,Y)}else{e.near=0;sp*=1.35}}break}
      case'fly':{const v=hypot(e.vx,e.vy);if(v<1){e.vx=ux*sp;e.vy=uy*sp}const a=atan2(e.vy,e.vx),t=atan2(dy,dx),n=a+clamp(angD(a,t),-1.7*dt,1.7*dt)+sin(e.t*2.6)*dt*1.1;mx=cos(n);my=sin(n);e.vx=mx*sp;e.vy=my*sp;break}
      case'ram':sp=bossRam(e,dt,dx,dy,d);mx=e.mx??ux;my=e.my??uy;break;
      case'loom':sp=bossLoom(e,dt,dx,dy,d);mx=e.mx??ux;my=e.my??uy;break;
      case'keepb':sp=bossKeep(e,dt,dx,dy,d);break}
    if(e.slow>0)sp*=.5;if(S.wind&&!D.boss)sp*=1+.35*(mx*S.wind.x+my*S.wind.y);
    let vx=mx*sp+e.kx,vy=my*sp+e.ky;const f=exp(-7*dt);e.kx*=f;e.ky*=f;
    // they push each other apart, so that a crowd is a crowd and not a point (every second step is enough)
    if(D.ai!=='fly'&&!D.boss&&((i+S.fr)&1)){const cx=(e.x-gx0)/GC|0,cy=(e.y-gy0)/GC|0;let n=0;for(let yy=max(0,cy-1);yy<=min(GW-1,cy+1)&&n<6;yy++)for(let xx=max(0,cx-1);xx<=min(GW-1,cx+1)&&n<6;xx++)for(let j=gHead[yy*GW+xx];j>=0&&n<6;j=gNext[j]){if(j===i)continue;const o=E[j];if(!o||o.k===FI.wisp)continue;const X=e.x-o.x,Y=e.y-o.y,R=(e.r+o.r)*.86,q=X*X+Y*Y;if(q<R*R&&q>.01){const l=sqrt(q),s=(R-l)/l*7*(o.r>=e.r?1:.35);vx+=X*s;vy+=Y*s;n++}}}
    const ox=e.x,oy=e.y;e.x+=vx*dt;e.y+=vy*dt;if(e.st!==1&&sp>1)e.a+=angD(e.a,atan2(my,mx))*min(1,9*dt);
    if(S.G.length&&e.w)gateFoe(e,ox,oy,D,dt);
    // touching you
    const R=e.r+13;if(d<R+4&&e.cT<=0&&e.stun<=0){if(p.rush>0){if(!e.ram||e.ram!==p.ri){e.ram=p.ri;hit(e,(34+S.lvl*5)*S.s.ram,'ram',ux*-380,uy*-380)}}else if(hurt(e.dmg,e.x,e.y,FK[e.k])){e.cT=.6;if(e.tw&&e.tw.includes('leech'))e.hp=min(e.max,e.hp+e.max*.08)}}}}
function theirShots(dt){const H=S.H,p=S.p;for(let i=H.length-1;i>=0;i--){const h=H[i];h.x+=h.vx*dt;h.y+=h.vy*dt;h.t-=dt;let off=h.t<=0;const dx=p.x-h.x,dy=p.y-h.y,d2=dx*dx+dy*dy;if(d2<(h.r+10)**2){if(p.rush>0||hurt(h.dmg,h.x,h.y,h.by||'spit')){off=1;ev('splat',h.x,h.y,h.k)}}if(d2>900*900)off=1;if(off){H[i]=H[H.length-1];H.pop()}}}
// ---------- bosses ----------
function bossIn(k){const a=rnd()*TAU,q=edge(0),e=spawn(k,q[0],q[1]);e.boss=1;S.boss=e;e.half=0;ev('boss',e.x,e.y,k);return e}
function bossDown(e){const k=FK[e.k];S.boss=null;S.bosses++;S.pace.boss=S.t;for(let i=0;i<14;i++)drop('s',e.x+rr(-60,60),e.y+rr(-60,60),6);drop('core',e.x,e.y,1);drop('fix',e.x+34,e.y+20,1);S.scrap+=20+10*S.bosses;S.H.length=0;for(const g of S.G.slice())if(!g.own&&g.lm)shatter(g);for(const z of S.Z)if(z.by===e.id)z.off=1;ev('bossdown',e.x,e.y,k);
  // the rest of the horde is thrown back
  blast(e.x,e.y,420,30,'bomb',300,{stun:1.2});if(k==='keep'&&!S.won){S.won=S.t;S.pendW=1}}
// runs you down; a gate of yours in its way stuns it (gateFoe)
function bossRam(e,dt,dx,dy,d){const hot=e.hp<e.max*.5;e.s2-=dt;if(e.st===0){e.mx=dx/d;e.my=dy/d;if(e.s2<=0){e.st=1;e.s2=hot?.72:.95;e.a=atan2(dy,dx);ev('aim',e.x,e.y,1)}return d>130?e.sp:e.sp*.3}
  if(e.st===1){if(e.s2>.22)e.a+=clamp(angD(e.a,atan2(dy,dx)),-2.4*dt,2.4*dt);if(e.s2<=0){e.st=2;e.s2=1.05;e.n++;ev('charge',e.x,e.y)}return 0}
  if(e.st===2){e.mx=cos(e.a);e.my=sin(e.a);if(e.s2<=0){if(hot&&e.n%2){e.st=1;e.s2=.6}else{e.st=3;e.s2=.9;ev('stomp',e.x,e.y);const n=hot?18:13,o=rnd();for(let i=0;i<n;i++)shot(e.x,e.y,(i+o)/n*TAU,150,e.dmg*.5,8,2,3.2);for(let i=0;i<4;i++)spawn('husk',e.x+rr(-40,40),e.y+rr(-40,40))}}return 455}
  if(e.s2<=0){e.st=0;e.s2=hot?1.1:1.8}return 0}
// sets up gates of its own; every one you break costs it a piece of its hull
function bossLoom(e,dt,dx,dy,d){const hot=e.hp<e.max*.5,sd=e.o>0?1:-1;if(d<170){e.mx=-dx/d;e.my=-dy/d}else if(d<250){e.mx=-dy/d*sd;e.my=dx/d*sd}else{e.mx=dx/d;e.my=dy/d}
  e.s2-=dt;if(e.s2<=0){e.s2=hot?2.3:3;const n=hot?7:5,a=atan2(dy,dx);for(let i=0;i<n;i++)shot(e.x,e.y,a+(i-(n-1)/2)*.2,155,e.dmg*.55,8,3,4);ev('spit',e.x,e.y,1)}
  if(e.cd<=0&&S.G.filter(g=>g.lm).length<(hot?4:3)){e.cd=hot?5:7;const a=rnd()*TAU,x=S.p.x+cos(a)*rr(130,190),y=S.p.y+sin(a)*rr(130,190);redGate(x,y,{lm:e.id,life:22})}return e.sp}
// walls that walk: rings with a gap, two beams that turn, shells, and its garrison
function bossKeep(e,dt,dx,dy,d){const hot=e.hp<e.max*.5;if(hot&&S.dp>=5&&!e.half){e.half=1;const q=edge(0),r=spawn('ram',q[0],q[1]);if(r){r.hp=r.max*=.6;ev('horn',e.x,e.y)}}e.s2-=dt;if(e.s2<=0){e.st=(e.st+1)%4;const A=e.st;
    if(A===0){e.s2=4.2;for(let k=0;k<(hot?3:2);k++)S.Z.push({k:'ringT',t:.6+k*1.05,by:e.id,e,n:22,g:rnd()*TAU})}
    else if(A===1){e.s2=5.4;e.beam={a:atan2(dy,dx)+PI/2,t:-1,s:rnd()<.5?-1:1,l:hot?.62:.48};ev('beams',e.x,e.y)}
    else if(A===2){e.s2=3.6;for(let i=0;i<(hot?9:6);i++){const a=rnd()*TAU,l=i?rr(40,210):0;S.Z.push({k:'boom',x:S.p.x+S.p.vx*.5+cos(a)*l,y:S.p.y+S.p.vy*.5+sin(a)*l,r:58,t:1.15+i*.1,T:1.15+i*.1,d:e.dmg*.8,foe:1,by:e.id})}ev('aim',e.x,e.y,1)}
    else{e.s2=2.6;for(let i=0;i<(hot?2:1);i++){const a=rnd()*TAU;spawn(rp(['brute','lanc','spit']),e.x+cos(a)*90,e.y+sin(a)*90,1)}for(let i=0;i<8;i++){const a=i/8*TAU;spawn('husk',e.x+cos(a)*84,e.y+sin(a)*84)}ev('horn',e.x,e.y)}}
  const b=e.beam;if(b){b.t+=dt;if(b.t>4)e.beam=null;else if(b.t>0){b.a+=b.s*b.l*dt;const L=390;for(let i=0;i<2;i++){const a=b.a+i*PI,x=S.p.x-e.x,y=S.p.y-e.y,al=x*cos(a)+y*sin(a),of=abs(-x*sin(a)+y*cos(a));if(al>30&&al<L&&of<15)hurt(e.dmg*.6,S.p.x,S.p.y,'keep')}}}return e.beam?e.sp*.4:e.sp}
