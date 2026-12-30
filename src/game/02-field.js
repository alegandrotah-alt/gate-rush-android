// ---------- a run: everything that is on the field ----------
// S.E the Hollow, S.B your shots, S.H theirs, S.G gates (yours and red ones), S.X things to pick up, S.Z places where something is or will be, S.ev what just happened (the show plays it and empties it)
let S=null;
const MAXE=330,MAXB=460,MAXX=420;
// the first levels come fast: one in the first ten seconds, four in the first minute
const xpNeed=l=>l<6?[5,9,14,20,27][l-1]:round(5+l*5+max(0,l-6)*6+max(0,l-14)*11+max(0,l-24)*22);
function newRun(o={}){const k=RIDES[o.ride]?o.ride:'bolt',R=RIDES[k],seed=o.seed??(Math.random()*2**31|0);
  S={t:0,ride:k,world:WORLDS[o.world]?o.world:'flats',dp:o.dp||0,daily:o.daily||null,seed,rnd:rng(seed),rc:rng(seed*31+77|0),ev:[],E:[],B:[],H:[],G:[],X:[],Z:[],id:1,
    p:{x:0,y:0,vx:0,vy:0,a:-PI/2,hp:R.hp,max:R.hp,inv:0,rush:0,ra:0,still:0,hurtT:0,skin:0,near:0},
    w:[],m:{},c:{},lvl:1,xp:0,need:xpNeed(1),pend:0,kills:0,scrap:0,by:{},mode:'run',pick:null,roll:rank('roll'),ban:rank('ban'),out:{},
    gc:1+rank('gate'),gcT:0,gid:0,over:0,wards:[],boss:null,bosses:0,vx:215,vy:430,wind:null,windT:48,ventT:9,crateT:22,redT:78,dir:{q:[],next:0,n:0},pace:{},fk:{},won:0,stay:0,open:0,evo:0,hs:{},ease:o.ease||0,clean:0,lh:0};
  addWeapon(R.w);calc();S.p.hp=S.p.max;grid();return S}
const ev=(k,x,y,a,b,c)=>{if(S.ev.length<400)S.ev.push([k,x,y,a,b,c])};
const rnd=()=>S.rnd(),rr=(a,b)=>a+(b-a)*S.rnd(),ri=n=>S.rnd()*n|0,rp=L=>L[S.rnd()*L.length|0];
// what you own turned into numbers: called whenever that changes
function calc(){const R=RIDES[S.ride],M=k=>(S.m[k]||0)*MODS[k].v,p=S.p,was=p.max||R.hp;
  S.s={dmg:1+M('cap')+rank('dmg')*.04,cd:1/(1+M('over')),n:S.m.split||0,nh:(S.m.split||0)>1?1:0,ar:1+M('lens'),du:1+M('timer'),crit:M('scan'),sp:R.sp*(1+M('thr')),arm:R.ar+(S.m.plate||0)*.6,nano:S.m.nano?M('nano'):0,mag:R.mag*(1+M('mag')),gate:1+M('gatec'),ram:1+M('ram')};
  p.max=round(R.hp*(1+M('plate')+rank('hull')*.06));if(p.max>was)p.hp+=p.max-was;p.hp=min(p.hp,p.max);
  S.gmax=2+(S.ride==='bolt'?1:0)+(S.c.army?1:0);S.gcMax=2+(S.c.army?1:0);
  for(const w of S.w)w.v=wval(w.k,w.l)}
// the values of a weapon at a level
function wval(k,l){const D=WEAP[k],v=Object.assign({},D.b);for(let i=0;i<l-1&&i<D.u.length;i++)for(const q in D.u[i])v[q]=+(v[q]+D.u[i][q]).toFixed(3);return v}
function addWeapon(k){const w={k,l:1,cd:.3,a:0,ev:0,v:null};S.w.push(w);return w}
const hasW=k=>S.w.find(w=>w.k===k);
// ---- who stands where: cells of 52, made anew every step
const GC=52,GW=44,gHead=new Int16Array(GW*GW),gNext=new Int16Array(MAXE+90);let gx0=0,gy0=0;
function grid(){const E=S.E;gHead.fill(-1);gx0=S.p.x-GC*GW/2;gy0=S.p.y-GC*GW/2;for(let i=0;i<E.length;i++){const e=E[i],cx=(e.x-gx0)/GC|0,cy=(e.y-gy0)/GC|0;if(cx<0||cy<0||cx>=GW||cy>=GW)continue;const c=cy*GW+cx;gNext[i]=gHead[c];gHead[c]=i}}
function around(x,y,r,fn){const E=S.E,q=r+34,a=max(0,(x-q-gx0)/GC|0),b=min(GW-1,(x+q-gx0)/GC|0),c=max(0,(y-q-gy0)/GC|0),d=min(GW-1,(y+q-gy0)/GC|0);
  for(let cy=c;cy<=d;cy++)for(let cx=a;cx<=b;cx++)for(let i=gHead[cy*GW+cx];i>=0;i=gNext[i]){const e=E[i];if(!e||e.hp<=0)continue;const dx=e.x-x,dy=e.y-y,R=r+e.r;if(dx*dx+dy*dy<=R*R&&fn(e,dx,dy)===false)return}}
function nearest(x,y,r,not){let b=null,bd=1e9;around(x,y,r,(e,dx,dy)=>{if(not&&not.includes(e.id))return;const d=sqrt(dx*dx+dy*dy)-e.r;if(d<bd){bd=d;b=e}});return b}
// where they stand thickest within reach: the one with the most neighbours out of a handful
function thickest(x,y,r){let b=null,bn=-1;const L=[];around(x,y,r,e=>{L.push(e)});if(!L.length)return null;for(let i=0;i<7;i++){const e=L[ri(L.length)];let n=e.r>20?2:0;around(e.x,e.y,56,()=>{n++});if(n>bn){bn=n;b=e}}return b}
// ---------- hits ----------
const warded=e=>{if(e.k===FI.ward)return 0;for(const w of S.wards)if((w.x-e.x)**2+(w.y-e.y)**2<96*96)return 1;return 0};
// src: a weapon's key (for the page at the end) or 'gate', 'ram', ... o.kx/ky: where to it is pushed, o.crit: 0 never
function hit(e,d,src,kx,ky,o){if(e.hp<=0)return;d*=S.s.dmg;const p=S.p;if(S.ride==='bulwark'&&p.still>.35)d*=1.25;
  let c=0;if(S.s.crit&&!(o&&o.dot)&&rnd()<S.s.crit){d*=2.2;c=1}
  if(e.tw&&e.tw.includes('plated'))d=max(1,d-6);if(S.wards.length&&warded(e))d*=.34;if(e.stun>0&&FOES[FK[e.k]].boss)d*=1.6;
  e.hp-=d;S.by[src]=(S.by[src]||0)+d;if(!(o&&o.dot)){e.hitT=.09;if(kx||ky){const h=e.hv;e.kx+=kx*h;e.ky+=ky*h}}
  ev(o&&o.dot?'dot':'hit',e.x,e.y,d,c,e);if(e.hp<=0)kill(e,src,o)}
function blast(x,y,r,d,src,kb,o){const L=[];around(x,y,r,(e,dx,dy)=>{L.push(e,dx,dy)});const n=L.length/3;if(n>6)d*=(6+(n-6)*.3)/n; // a blast has only so much to give: beyond six it spreads thin
  for(let i=0;i<L.length;i+=3){const e=L[i],q=hypot(L[i+1],L[i+2])||1;hit(e,d,src,L[i+1]/q*(kb||0),L[i+2]/q*(kb||0),o);if(o&&o.stun&&!FOES[FK[e.k]].boss)e.stun=max(e.stun,o.stun);if(o&&o.burn)poison(e,o.burn,2.5,src)}return L.length/3}
const poison=(e,dps,t,src)=>{if(e.hp<=0)return;e.psn=max(e.psnT>0?e.psn:0,dps)*1;e.psnT=max(e.psnT,t);e.psnS=src};
function kill(e,src,o){const D=FOES[FK[e.k]],p=S.p;e.hp=0;e.dead=1;S.kills++;S.fk[FK[e.k]]=(S.fk[FK[e.k]]||0)+1;ev('kill',e.x,e.y,e.k,e.big,e);
  if(D.boss&&e.boss){bossDown(e);return}
  // shards: one each, or one worth more
  const v=D.xp*(e.big?6:1);if(v)drop('s',e.x,e.y,v);
  if(e.big){S.champs=(S.champs||0)+1;drop('cache',e.x,e.y,1);if(e.tw.includes('burst')){S.Z.push({k:'boom',x:e.x,y:e.y,r:92,t:.5,d:26,foe:1})}if(e.tw.includes('split'))for(let i=0;i<6;i++)spawn('husk',e.x+cos(i)*24,e.y+sin(i)*24)}
  if(e.k===FI.brood)for(let i=0;i<5;i++){const m=spawn('mite',e.x+rr(-14,14),e.y+rr(-14,14));if(m){m.kx=rr(-150,150);m.ky=rr(-150,150)}}
  if(e.psnT>0&&(S.ride==='blight'||o&&o.gas)){let n=0;around(e.x,e.y,62,f=>{if(f!==e&&n<4){n++;poison(f,e.psn*.8,2.4,e.psnS)}});ev('gas',e.x,e.y,40)}
  if(S.ride==='rivet'&&(e.x-p.x)**2+(e.y-p.y)**2<105*105&&++p.near>=12){p.near=0;heal(1)}
  if(S.world==='cryo'&&rnd()<.14){ev('splint',e.x,e.y,58);blast(e.x,e.y,58,13,'ice',60,{crit:0})}
  const T=hasW('arc');if(T&&T.ev&&src==='arc'&&S.zaps<26){S.zaps++;S.Z.push({k:'zap',x:e.x,y:e.y,t:.07,d:T.v.dmg*.7})}}
const heal=v=>{const p=S.p;if(p.hp<p.max){p.hp=min(p.max,p.hp+v);if(v>=1)ev('heal',p.x,p.y,v)}};
// ---------- things on the ground ----------
function drop(k,x,y,v){const X=S.X;if(k==='s'&&X.length>=MAXX){const q=X[ri(X.length)];if(q&&q.k==='s'){q.v+=v;return}}X.push({k,x,y,v,on:0,s:0,t:0})}
function pickups(dt){const p=S.p,X=S.X,mg=S.s.mag*(p.rush>0?1.9:1),m2=mg*mg,lod=S.c.pull;
  for(let i=X.length-1;i>=0;i--){const q=X[i];q.t+=dt;let dx=p.x-q.x,dy=p.y-q.y,d2=dx*dx+dy*dy;
    if(!q.on&&(q.k==='s'?d2<m2:d2<max(m2*.5,46*46))){q.on=1;q.s=-90}
    if(!q.on&&lod&&q.k==='s')for(const g of S.G)if(g.own&&(g.x-q.x)**2+(g.y-q.y)**2<190*190){q.on=1;q.s=0;break}
    if(q.on){q.s=min(620,q.s+1150*dt);const d=sqrt(d2)||1,s=min(d,q.s*dt);q.x+=dx/d*s;q.y+=dy/d*s;d2=(p.x-q.x)**2+(p.y-q.y)**2;if(d2<22*22){X[i]=X[X.length-1];X.pop();take(q)}}
    // what lies too far behind comes along in bigger lumps
    else if(q.k==='s'&&d2>950*950){X[i]=X[X.length-1];X.pop();S.lost=(S.lost||0)+q.v}}
  if(S.lost>=12){const a=rnd()*TAU;drop('s',p.x+cos(a)*(S.vx+60),p.y+sin(a)*min(S.vy,300),S.lost);S.lost=0}}
function take(q){if(q.k==='s'){gain(q.v);ev('gem',q.x,q.y,q.v)}
  else if(q.k==='fix'){ev('fix',q.x,q.y);heal(max(24,round(S.p.max*.25)))}
  else if(q.k==='mag'){ev('mag',q.x,q.y);for(const x of S.X)if(x.k==='s'){x.on=1;x.s=max(x.s,120)}}
  else if(q.k==='bomb'){ev('bomb',q.x,q.y);blast(q.x,q.y,330,60,'bomb',240,{stun:.8})}
  else if(q.k==='cache'){ev('cache',q.x,q.y);S.scrap+=4;S.pendC=(S.pendC||0)+1}
  else if(q.k==='core'){ev('core',q.x,q.y);S.pendK=(S.pendK||0)+1}}
function gain(v){S.xp+=v*(1+rank('xp')*.04);while(S.xp>=S.need){S.xp-=S.need;S.lvl++;S.need=xpNeed(S.lvl);S.pend++;ev('level',S.p.x,S.p.y,S.lvl)}}
function hurt(d,x,y,by){const p=S.p;if(p.inv>0||p.rush>0||S.mode!=='run')return 0;d=max(1,d*(1+S.dp*.08)*(1-.5*S.ease)-S.s.arm);if(S.ride==='bulwark'&&p.still>.35)d*=.75;d=max(1,round(d));p.hp-=d;p.inv=.2;p.hurtT=.25;S.clean=max(S.clean,S.t-S.lh);S.lh=S.t;S.took=(S.took||0)+d;S.lastBy=by||S.lastBy;ev('hurt',p.x,p.y,d,x,y);
  if(p.hp<=0){if(S.c.skin&&!p.skin&&S.G.some(g=>g.own)){p.skin=1;p.hp=round(p.max*.35);for(const g of S.G.slice())if(g.own)shatter(g);p.inv=1.4;ev('skin',p.x,p.y)}else{p.hp=0;S.mode='dead';ev('dead',p.x,p.y)}}return 1}
