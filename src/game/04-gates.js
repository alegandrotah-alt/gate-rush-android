// ---------- gates: what goes through comes out changed ----------
// yours: {x,y,a: the way the light runs,hw: half its width,k: kind,hp: 0 to 100 (runs out by itself, bodies wear it down faster)}. Red ones (own:0): what is behind them comes out when you drive through
const GHW=60;
const gKind=()=>RIDES[S.ride].g;
function plant(ax,ay){if(S.gc<1||S.mode!=='run')return null;const p=S.p;let dx=0,dy=0;
  if(ax!=null){dx=ax;dy=ay}else{around(p.x,p.y,300,(e,X,Y)=>{const d=hypot(X,Y)||1,w=1/(40+d);dx+=X/d*w;dy+=Y/d*w});if(S.boss){const X=S.boss.x-p.x,Y=S.boss.y-p.y,d=hypot(X,Y)||1;if(d<420){dx+=X/d*.03;dy+=Y/d*.03}}}
  let l=hypot(dx,dy);if(l<1e-4){dx=cos(p.a);dy=sin(p.a);l=1}dx/=l;dy/=l;S.gc--;const own=S.G.filter(g=>g.own);if(own.length>=S.gmax)shatter(own[0],1);return addGate(p.x+dx*76,p.y+dy*76,atan2(dy,dx)+PI/2)}
function addGate(x,y,a,o){const g=Object.assign({x,y,a,nx:-sin(a),ny:cos(a),hw:GHW,k:gKind(),own:1,hp:100,id:S.gid++,t:0,n:0},o);S.G.push(g);S.out.gates=(S.out.gates||0)+1;ev('gate',x,y,a,g.k,g);return g}
function redGate(x,y,o){const a=atan2(S.p.y-y,S.p.x-x)+PI/2;const g={x,y,a,nx:-sin(a),ny:cos(a),hw:o&&o.lm?44:64,k:'red',own:0,hp:100,id:S.gid++,t:0,n:0,life:(o&&o.life)||46,lm:o&&o.lm||0,out:.9};S.G.push(g);ev('red',x,y,a,g.lm,g);return g}
// did something moving from a to b go through the light? Gives back which way (1 or -1), or 0
function thru(g,ax,ay,bx,by,pad){const s0=(ax-g.x)*g.nx+(ay-g.y)*g.ny,s1=(bx-g.x)*g.nx+(by-g.y)*g.ny;if(s0===s1||s0>0===s1>0)return 0;const t=s0/(s0-s1),x=ax+(bx-ax)*t-g.x,y=ay+(by-ay)*t-g.y;return abs(x*cos(g.a)+y*sin(g.a))<=g.hw+(pad||0)?(s1>s0?1:-1):0}
function gates(dt){const G=S.G,p=S.p;if(S.gc<S.gcMax){S.gcT+=dt*S.s.gate/14;if(S.gcT>=1){S.gcT=0;S.gc++;ev('charged',p.x,p.y)}}
  if(S.over>0)S.over-=dt;
  for(let i=G.length-1;i>=0;i--){const g=G[i];if(!g)continue;g.t+=dt;
    if(g.own){g.hp-=dt*100/(24*S.s.gate*(S.dp>=4?.5:1));if(g.k==='well')around(g.x,g.y,150,(e,dx,dy)=>{if(FOES[FK[e.k]].boss||e.big)return;const d=hypot(dx,dy)||1;if(d>14){e.kx-=dx/d*210*dt;e.ky-=dy/d*210*dt}});if(g.hp<=0){shatter(g);continue}}
    else if(g.lm){g.life-=dt;g.out-=dt;if(g.out<=0){g.out=S.boss&&S.boss.hp<S.boss.max*.5?.42:.6;const m=spawn(rnd()<.7?'skit':'mite',g.x+rr(-20,20),g.y+rr(-20,20));if(m)ev('pour',g.x,g.y)}if(g.life<=0||!S.boss){G.splice(i,1);ev('fade',g.x,g.y,g.a,g)}}
    else if(g.open){g.out-=dt;if(g.out<=0&&g.left>0){g.out=.16;g.left--;const c=g.big>0&&g.left%5===0;if(c)g.big--;spawn(c?rp(champPool()):rp(['husk','skit','husk',S.t>240?'lanc':'husk']),g.x+rr(-26,26),g.y+rr(-26,26),c);ev('pour',g.x,g.y)}if(g.left<=0){G.splice(i,1);ev('fade',g.x,g.y,g.a,g)}}
    else{g.life-=dt;if(g.life<=0){G.splice(i,1);ev('fade',g.x,g.y,g.a,g)}}}}
// a gate breaks: a wave goes out from it. quiet: a new one took its place
function shatter(g,quiet){const i=S.G.indexOf(g);if(i<0)return;S.G.splice(i,1);ev('shatter',g.x,g.y,g.a,g,quiet);if(!g.own){if(g.lm&&S.boss){hit(S.boss,S.boss.max*.045/S.s.dmg,'gate',0,0,{crit:0})}blast(g.x,g.y,90,30,'gate',240,{stun:.4});return}
  if(quiet)return;const w=S.c.shock?1.9:1;blast(g.x,g.y,104*w*S.s.ar,26+S.lvl*2.4,'gate',330,{stun:S.c.shock?1.4:0,burn:g.k==='plague'?14:0});if(S.c.over)S.over=6}
// somebody of theirs meets the light
function gateFoe(e,ox,oy,D,dt){for(const g of S.G){if(!g.own)continue;const dx=e.x-g.x,dy=e.y-g.y;if(dx*dx+dy*dy>150*150)continue;const w=thru(g,ox,oy,e.x,e.y,e.r*.5);if(!w)continue;
    if(D.ai==='ram'&&e.st===2){shatter(g);e.st=3;e.s2=.1;e.stun=3.4;S.out.stun=(S.out.stun||0)+1;hit(e,e.max*.05/S.s.dmg,'gate',0,0,{crit:0});ev('stun',e.x,e.y);continue}
    if(D.boss){shatter(g);continue}
    if(g.k==='bast'){e.x=ox;e.y=oy;const s=((ox-g.x)*g.nx+(oy-g.y)*g.ny)>0?1:-1;e.kx+=g.nx*s*70;e.ky+=g.ny*s*70;g.hp-=e.w*.32;continue}
    g.hp-=e.w*(e.k===FI.gnaw?.3:1)*.85;g.n++;e.slow=max(e.slow,.9);ev('pass',e.x,e.y,g);if(S.c.toll&&!e.paid){e.paid=1;drop('s',e.x,e.y,1)}
    const u=S.c.light?1.7:1;if(g.k==='grind')hit(e,(15+S.lvl)*u,'gate',g.nx*w*-60,g.ny*w*-60);else if(g.k==='plague')poison(e,(7+S.lvl*.7)*u,4,'gate');else if(g.k==='slip'){e.kx-=g.nx*w*230;e.ky-=g.ny*w*230}
    if(e.dead)return}}
// one of your shots meets the light
function gateShot(b,ox,oy){for(const g of S.G){if(!g.own||b.g.includes(g.id))continue;const dx=b.x-g.x,dy=b.y-g.y;if(dx*dx+dy*dy>170*170)continue;if(!thru(g,ox,oy,b.x,b.y,2))continue;b.g=b.g.concat(g.id);b.gn++;S.out.thru=(S.out.thru||0)+1;const u=S.c.light?1:0;ev('thru',b.x,b.y,g,b.gn);
    switch(g.k){
      case'twin':for(let i=0;i<1+u;i++)copyShot(b,(i?-1:1)*.17);turnShot(b,u?0:-.09);break;
      case'grind':b.k='saw';b.pi+=3+u*2;b.d*=1.25+u*.25;b.r=max(b.r,9);b.sp=min(b.sp||400,400);b.home=0;break;
      case'slip':b.vx*=1.8;b.vy*=1.8;b.pi+=2+u;b.d*=1.75+u*.5;b.fast=1;break;
      case'bast':b.d*=2+u*.7;b.kb*=1.8;b.r*=1.35;if(b.ar)b.ar*=1.25;b.big=1;break;
      case'well':b.home=max(b.home,5.5);b.d*=1.4+u*.3;b.t+=.7;break;
      case'plague':b.psn=max(b.psn||0,(6+S.lvl*.8)*(1+u*.6));b.d*=1.1;break;
      case'hatch':b.hop=(b.hop||0)+2+u;b.d*=1.15;b.t+=.8;break}}}
function copyShot(b,da){if(S.B.length>=MAXB)return;const c=Object.assign({},b);c.seen=b.seen.slice();S.B.push(c);turnShot(c,da);if(c.lob){c.tx+=rr(-46,46);c.ty+=rr(-46,46)}}
function turnShot(b,da){const c=cos(da),s=sin(da),x=b.vx*c-b.vy*s;b.vy=b.vx*s+b.vy*c;b.vx=x}
// you drive through one
function gateYou(ox,oy){const p=S.p;for(const g of S.G.slice()){if(g.open||g.t<.28&&g.own)continue;if(!thru(g,ox,oy,p.x,p.y,7))continue;
    p.rush=(g.k==='slip'?1.5:1)*1.05*S.s.ram;p.ra=atan2(p.y-oy,p.x-ox);p.ri=S.id++;p.zt=0;S.out.rush=(S.out.rush||0)+1;ev('rush',p.x,p.y,p.ra,g);
    if(g.own){p.echo=S.c.echo?1:0;shatter(g);forge()}
    else if(g.lm){shatter(g)}
    else{const n=1+(S.t/170|0)+(rnd()<.35?1:0);g.open=1;g.big=n;g.left=n*5+6;g.out=.25;S.open++;ev('open',g.x,g.y,g.a,g,n)}
    return}}
// a weapon at its last level whose module you own comes out of the gate as something else
const ripe=w=>w.l>=WMAX&&!w.ev&&!!S.m[WEAP[w.k].ev.m];
function forge(){const w=S.w.find(ripe);if(!w)return;w.ev=1;w.cd=0;S.evo++;ev('forge',S.p.x,S.p.y,w.k)}
