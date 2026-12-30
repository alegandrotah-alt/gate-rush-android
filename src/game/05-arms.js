// ---------- weapons: they fire by themselves; where you stand decides what they do ----------
function mkShot(w,x,y,a,v,o){if(S.B.length>=MAXB)return null;const sp=(o&&o.sp)||v.sp,b=Object.assign({k:w,x,y,vx:cos(a)*sp,vy:sin(a)*sp,sp,d:v.dmg,r:v.ar*(w==='sting'?.2:S.s.ar),pi:v.pi||0,kb:v.kb||0,t:(v.rg||300)*S.s.ar/sp*1.15,home:0,ar:0,seen:[],g:[],gn:0,w},o);b.x+=b.vx*.02;b.y+=b.vy*.02;S.B.push(b);return b}
// the Splitter gives light weapons one more a level, heavy ones only one at its second
// Lighthouse: where its beam i of n points. Each swings a little by itself, like searchlights: at even distances three or four of them stood there like a sign. The show draws them with this too
const houseA=(w,i,n)=>w.a+i/n*TAU+(n>2?.42*sin(w.a*.9+i*2.6):0);
const HEAVY={mortar:1,well:1,mines:1,lance:1},multi=w=>w.v.n+(HEAVY[w.k]?S.s.nh:S.s.n);
function arms(dt){const p=S.p,q=dt*S.s.cd*(S.over>0?1.5:1)*(S.ride==='zephyr'&&S.t<(S.jet||0)?1.5:1);for(const w of S.w){w.cd-=q;ARMS[w.k](w,w.v,dt,p,q)}}
const cdn=v=>({cd:1/S.s.cd});
const ARMS={
  bolter(w,v,dt,p){if(w.ev){w.a+=dt*2.7;while(w.cd<=0){w.cd+=.07;const n=3+S.s.n;for(let i=0;i<n;i++)mkShot('bolter',p.x,p.y,w.a+i/n*TAU,v,{pi:v.pi+1,d:v.dmg*.85});if(rnd()<.3)ev('fire',p.x,p.y,w.a,'bolter')}return}
    if(w.cd>0)return;const e=nearest(p.x,p.y,v.rg*S.s.ar);if(!e){w.cd=.1;return}w.cd=v.cd;const a=atan2(e.y-p.y,e.x-p.x),n=multi(w);for(let i=0;i<n;i++)mkShot('bolter',p.x,p.y,a+(i-(n-1)/2)*.115,v);p.aim=a;ev('fire',p.x,p.y,a,'bolter')},
  saws(w,v,dt,p){const n=v.n+S.s.n;w.a+=v.sp*dt;w.seen=w.seen||new Map();if((w.sw=(w.sw||0)-dt)<=0){w.sw=2;for(const [k,t] of w.seen)if(t<S.t)w.seen.delete(k)}
    const R=v.rg*S.s.ar,r=v.ar*S.s.ar,L=w.L=[];for(let k=0;k<(w.ev?2:1);k++)for(let i=0;i<n;i++){const a=(k?-w.a*1.15:w.a)+i/n*TAU,RR=k?R*1.72:R;L.push(p.x+cos(a)*RR,p.y+sin(a)*RR)}
    w.lp=w.lp||[];for(let i=0;i<L.length;i+=2){const x=L[i],y=L[i+1];around(x,y,r,(e,dx,dy)=>{if((w.seen.get(e.id)||0)>S.t)return;w.seen.set(e.id,S.t+v.cd);const d=hypot(e.x-p.x,e.y-p.y)||1;hit(e,v.dmg*(w.ev?1.1:1),'saws',(e.x-p.x)/d*v.kb,(e.y-p.y)/d*v.kb)});
      // a saw that swings through your gate throws another one off
      if(w.lp.length===L.length)for(const g of S.G)if(g.own&&(g.sawT||0)<S.t&&thru(g,w.lp[i],w.lp[i+1],x,y,4)){g.sawT=S.t+.3;const a=atan2(y-w.lp[i+1],x-w.lp[i]),b=mkShot('saw',x,y,a,{dmg:v.dmg*1.3,sp:330,ar:r*.8,rg:330,pi:3,kb:40},{k:'saw',w:'saws',g:[g.id],gn:1});if(b)gateSaw(b,g);ev('thru',x,y,g,1)}}w.lp=L},
  sting(w,v,dt,p){if(w.cd>0)return;const e=nearest(p.x,p.y,v.rg*S.s.ar);if(!e){w.cd=.1;return}w.cd=v.cd;const n=multi(w);for(let i=0;i<n;i++)mkShot('sting',p.x,p.y,p.a+PI+(i-(n-1)/2)*.5+rr(-.2,.2),v,{home:4.6,ar:v.ar*S.s.ar,t:2.6,brk:w.ev?.17:0,r:6});ev('fire',p.x,p.y,p.a+PI,'sting')},
  mortar(w,v,dt,p){if(w.cd>0)return;const n=multi(w);let any=0;for(let i=0;i<n;i++){const e=thickest(p.x,p.y,v.rg*S.s.ar);if(!e)break;any=1;lob('mortar',p.x,p.y,e.x+rr(-14,14)+e.vx*.3,e.y+rr(-14,14),.72+i*.1,v.dmg,v.ar*S.s.ar,v.kb,w.ev)}w.cd=any?v.cd:.15;if(any)ev('fire',p.x,p.y,-PI/2,'mortar')},
  lance(w,v,dt,p){const len=v.rg*S.s.ar,wd=v.ar*S.s.ar;if(w.ev){w.a+=dt*1.25*(1+S.s.n*.12);if(w.cd<=0){w.cd=.17;const n=v.n+S.s.nh;for(let i=0;i<n;i++)beam(p.x,p.y,houseA(w,i,n),len,wd,v.dmg*.55,v.kb*.4)}return}
    if(w.cd>0)return;const e=nearest(p.x,p.y,len);if(!e){w.cd=.1;return}w.cd=v.cd;const a=atan2(e.y-p.y,e.x-p.x),n=multi(w);for(let i=0;i<n;i++)beam(p.x,p.y,a+(i%2?PI:0)+(i>>1)*(i%4<2?.35:-.35),len,wd,v.dmg,v.kb,1);ev('fire',p.x,p.y,a,'lance')},
  spray(w,v,dt,p){if(w.ev&&(w.gt=(w.gt||0)-dt)<=0){w.gt=.45;around(p.x,p.y,96*S.s.ar,e=>poison(e,v.dmg*2.6*S.s.dmg,v.du*S.s.du,'spray'))}
    if(w.cd>0)return;w.cd+=max(v.cd,.02);if(w.cd<0)w.cd=0;const n=v.n+(S.s.n>0?1:0);for(let i=0;i<n;i++)mkShot('spray',p.x,p.y,p.a+rr(-.16,.16)+(n>1?(i-(n-1)/2)*.42:0),v,{t:v.rg*S.s.ar/v.sp,pi:9,psn:v.dmg*2*S.s.dmg,pt:v.du*S.s.du,r:v.ar*S.s.ar,soft:1})},
  drones(w,v,dt,p,q){const n=v.n+S.s.n,L=w.L=w.L||[];while(L.length<n)L.push({x:p.x,y:p.y,vx:0,vy:0,cd:rnd(),a:0});while(L.length>n)L.pop();w.cd=1;
    L.forEach((o,i)=>{const a=S.t*.9+i/n*TAU,R=58+(i%2)*16;let tx=p.x+cos(a)*R,ty=p.y+sin(a)*R;const e=nearest(o.x,o.y,(w.ev?150:v.rg)*S.s.ar);
      if(w.ev&&e&&hypot(e.x-p.x,e.y-p.y)<190){tx=e.x;ty=e.y;if(hypot(e.x-o.x,e.y-o.y)<e.r+16&&(o.h||0)<S.t){o.h=S.t+.28;hit(e,v.dmg*2.1,'drones',(e.x-o.x)*4,(e.y-o.y)*4)}}
      const f=1-exp(-(w.ev?8:4.5)*dt);o.x+=(tx-o.x)*f;o.y+=(ty-o.y)*f;o.cd-=q;if(e)o.a=atan2(e.y-o.y,e.x-o.x);if(o.cd<=0){if(e){o.cd=v.cd;mkShot('drones',o.x,o.y,o.a,v)}else o.cd=.1}
      if(S.ride==='buzz')for(const x of S.X)if(!x.on&&x.k==='s'&&(x.x-o.x)**2+(x.y-o.y)**2<60*60){x.on=1;x.s=60;break}})},
  arc(w,v,dt,p){S.zaps=max(0,(S.zaps||0)-dt*20);if(w.cd>0)return;const e=nearest(p.x,p.y,v.rg*S.s.ar);if(!e){w.cd=.1;return}w.cd=v.cd;chain(p.x,p.y,e,v.n+S.s.n,v.dmg,v.ar*S.s.ar)},
  mines(w,v,dt,p){if(w.cd>0)return;w.cd=v.cd;const n=multi(w),near=S.G.some(g=>g.own&&(g.x-p.x)**2+(g.y-p.y)**2<80*80);for(let i=0;i<n*(near?2:1);i++){const a=p.a+PI+rr(-.7,.7),l=i?rr(20,54):16;S.Z.push({k:'mine',x:p.x+cos(a)*l,y:p.y+sin(a)*l,t:v.du*S.s.du,arm:.45,d:v.dmg*(w.ev?1.45:1),r:v.ar*S.s.ar*(w.ev?1.15:1),kb:v.kb,ev:w.ev})}
    let c=0;for(let i=S.Z.length-1;i>=0;i--)if(S.Z[i].k==='mine'&&++c>26)S.Z.splice(i,1);ev('lay',p.x,p.y)},
  pulse(w,v,dt,p){if(w.cd>0)return;w.cd=v.cd;const n=w.ev?3:v.n;for(let i=0;i<n;i++)S.Z.push({k:'wave',at:1,x:p.x,y:p.y,t:i*.24,r:v.ar*S.s.ar*(w.ev?1+i*.42:1),d:v.dmg*(w.ev?1.15:1),kb:v.kb});
    // a gate the wave reaches gives one off as well
    for(const g of S.G)if(g.own&&hypot(g.x-p.x,g.y-p.y)<v.ar*S.s.ar+20)S.Z.push({k:'wave',x:g.x,y:g.y,t:.14,r:v.ar*S.s.ar,d:v.dmg*(S.c.light?1.5:1),kb:v.kb,g})},
  flak(w,v,dt,p){if(w.cd>0)return;const e=nearest(p.x,p.y,v.rg*S.s.ar);if(!e){w.cd=.08;return}w.cd=v.cd;const A=atan2(e.y-p.y,e.x-p.x);const n=v.n+S.s.n*2;for(let k=0;k<(w.ev?2:1);k++){for(let i=0;i<n;i++)mkShot('flak',p.x,p.y,A+k*PI+(i-(n-1)/2)*(.85/n)+rr(-.05,.05),v,{sp:v.sp*rr(.86,1.12),psn:w.ev?v.dmg*1.3*S.s.dmg:0,pt:2.6,fire:w.ev})}ev('fire',p.x,p.y,A,'flak')},
  well(w,v,dt,p){if(w.cd>0)return;const n=multi(w);let any=0;for(let i=0;i<n;i++){const e=thickest(p.x,p.y,v.rg*S.s.ar);if(!e)break;any=1;lob('well',p.x,p.y,e.x,e.y,.55+i*.12,v.dmg,v.ar*S.s.ar,v.du*S.s.du,w.ev)}w.cd=any?v.cd:.2},
};
// a saw thrown off by a gate gets what that gate gives (a grinder has made it already)
function gateSaw(b,g){const u=S.c.light?1:0;if(g.k==='twin'){copyShot(b,.35);if(u)copyShot(b,-.35)}else if(g.k==='slip'){b.vx*=1.6;b.vy*=1.6;b.d*=1.6;b.pi+=2}else if(g.k==='bast'){b.d*=2;b.r*=1.3}else if(g.k==='well')b.home=5;else if(g.k==='plague')b.psn=8+S.lvl;else if(g.k==='hatch')b.hop=2+u}
// a shell in the air: it only counts where it lands, but gates on its way see it pass
function lob(k,x,y,tx,ty,T,d,ar,kb,e){if(S.B.length>=MAXB)return;S.B.push({k,w:k,lob:1,x,y,tx,ty,vx:(tx-x)/T,vy:(ty-y)/T,sp:hypot(tx-x,ty-y)/T,t:T,T,d,ar,kb,r:6,pi:0,home:0,seen:[],g:[],gn:0,ev:e})}
function land(b){if(b.k==='well'){S.Z.push({k:'hole',x:b.x,y:b.y,t:b.kb*(b.home?1.3:1),T:b.kb,r:b.ar,d:b.d,ev:b.ev,c:0});ev('hole',b.x,b.y,b.ar);return}
  ev('boom',b.x,b.y,b.ar,b.w);blast(b.x,b.y,b.ar,b.d,b.w,b.kb,{burn:b.psn||0});if(b.k==='saw'||b.gsaw){for(let i=0;i<5;i++)mkShot('saw',b.x,b.y,i/5*TAU+rnd(),{dmg:b.d*.35,sp:300,ar:9,rg:170,pi:3,kb:30},{k:'saw',w:b.w})}
  if(b.ev)S.Z.push({k:'fire',x:b.x,y:b.y,r:b.ar*.8,t:3.4,T:3.4,d:b.d*.32,c:0,w:b.w});if(b.hop){b.hop--;const e=nearest(b.x,b.y,170);if(e)lob(b.k,b.x,b.y,e.x,e.y,.4,b.d*.7,b.ar*.85,b.kb,0)}}
// everybody on a line. A gate the beam goes through splits it
function beam(x,y,a,len,wd,d,kb,show,dep){const c=cos(a),s=sin(a);let L=len;let g=null,gt=1e9;if(!dep)for(const q of S.G)if(q.own){const ex=x+c*len,ey=y+s*len;if(!thru(q,x,y,ex,ey,0))continue;const s0=(x-q.x)*q.nx+(y-q.y)*q.ny,s1=(ex-q.x)*q.nx+(ey-q.y)*q.ny,t=s0/(s0-s1)*len;if(t<gt){gt=t;g=q}}
  const n=ceil(L/48),got=new Set();for(let i=0;i<=n;i++){const l=min(L,i*48);around(x+c*l,y+s*l,30+wd,e=>{if(got.has(e.id))return;const dx=e.x-x,dy=e.y-y,al=dx*c+dy*s,of=abs(-dx*s+dy*c);if(al<-e.r||al>L+e.r||of>wd+e.r)return;got.add(e.id);let D=d;if(g&&al>gt){if(g.k==='bast')D*=2;else if(g.k==='slip'||g.k==='grind')D*=1.5;else D*=1.2;if(g.k==='plague')poison(e,8+S.lvl,3,'lance')}hit(e,D,'lance',c*kb,s*kb)})}
  ev('beam',x,y,a,L,show?1:0);if(g){ev('thru',x+c*gt,y+s*gt,g,1);const m=S.c.light?2:1,k=g.k==='twin'||g.k==='hatch'?1:.62;for(let i=1;i<=m;i++)for(const q of[-1,1])beam(x+c*gt,y+s*gt,a+q*.32*i,len*.8,wd*.8,d*k,kb,show,1)}}
function chain(x,y,e,n,d,ar){const got=[];let px=x,py=y,g=0;while(e&&n-->0){for(const q of S.G)if(q.own&&!g&&thru(q,px,py,e.x,e.y,4)){g=1;n+=S.c.light?4:2;d*=1.3;ev('thru',(px+e.x)/2,(py+e.y)/2,q,1)}ev('zap',px,py,e.x,e.y);got.push(e.id);px=e.x;py=e.y;hit(e,d,'arc',0,0);d*=.93;e=nearest(px,py,ar,got)}}
// ---------- shots on their way ----------
function shots(dt){const B=S.B;for(let i=B.length-1;i>=0;i--){const b=B[i];b.t-=dt;
    if(b.home){const e=b.he&&!b.he.dead?b.he:(b.he=nearest(b.x,b.y,200,b.seen));if(e){const a=atan2(b.vy,b.vx),n=a+clamp(angD(a,atan2(e.y-b.y,e.x-b.x)),-b.home*dt,b.home*dt);b.vx=cos(n)*b.sp;b.vy=sin(n)*b.sp}if(b.lob)b.home=0}
    const ox=b.x,oy=b.y;b.x+=b.vx*dt;b.y+=b.vy*dt;if(S.G.length)gateShot(b,ox,oy);
    if(b.lob){if(b.t<=0){if(b.g.length&&b.k==='saw')b.gsaw=1;land(b);B[i]=B[B.length-1];B.pop()}continue}
    let off=b.t<=0;if(b.brk&&(b.brk-=dt)<=0){b.brk=0;for(const s of[-.5,.5]){const c=Object.assign({},b,{seen:[],d:b.d*.8});B.push(c);turnShot(c,s)}b.d*=.8}
    if(!off){const r=b.r,a=max(0,(b.x-r-34-gx0)/GC|0),q=min(GW-1,(b.x+r+34-gx0)/GC|0),c=max(0,(b.y-r-34-gy0)/GC|0),z=min(GW-1,(b.y+r+34-gy0)/GC|0);
      scan:for(let cy=c;cy<=z;cy++)for(let cx=a;cx<=q;cx++)for(let j=gHead[cy*GW+cx];j>=0;j=gNext[j]){const e=S.E[j];if(!e||e.hp<=0)continue;const dx=e.x-b.x,dy=e.y-b.y,R=r+e.r;if(dx*dx+dy*dy>R*R||b.seen.includes(e.id))continue;
        b.seen.push(e.id);if(b.seen.length>14)b.seen.shift();const sp=b.sp||1;if(b.ar){ev('boom',b.x,b.y,b.ar,b.w);blast(b.x,b.y,b.ar,b.d,b.w,b.kb,{burn:b.psn||0})}else{hit(e,b.soft?b.d*.55:b.d,b.w,b.vx/sp*b.kb,b.vy/sp*b.kb,b.soft?{crit:0}:0);if(b.psn)poison(e,b.psn,b.pt||3,b.w)}
        if(b.hop){b.hop--;const f=nearest(b.x,b.y,210,b.seen);if(f){const n=atan2(f.y-b.y,f.x-b.x);b.vx=cos(n)*b.sp;b.vy=sin(n)*b.sp;b.t=max(b.t,.6);continue scan}}
        if(--b.pi<0){off=1;break scan}}}
    if(off){const l=B[B.length-1];B[i]=l;B.pop()}}}
// ---------- places: mines, fires, holes, waves, vents and what is about to go off ----------
function places(dt){const Z=S.Z,p=S.p;for(let i=Z.length-1;i>=0;i--){const z=Z[i];z.t-=dt;let off=0;if(z.off){Z[i]=Z[Z.length-1];Z.pop();continue}
    switch(z.k){
      case'mine':if(z.arm>0){z.arm-=dt;break}if(z.ev)around(z.x,z.y,96,(e,dx,dy)=>{const d=hypot(dx,dy)||1;e.kx-=dx/d*460*dt*e.hv;e.ky-=dy/d*460*dt*e.hv});let on=z.t<=0;if(!on)around(z.x,z.y,17,()=>{on=1;return false});if(on){off=1;ev('boom',z.x,z.y,z.r,'mines');blast(z.x,z.y,z.r,z.d,'mines',z.kb)}break;
      case'fire':z.c-=dt;if(z.c<=0){z.c=.3;blast(z.x,z.y,z.r,z.d*.3,z.w,0,{dot:1,crit:0})}off=z.t<=0;break;
      case'hole':z.c-=dt;around(z.x,z.y,z.r*1.25,(e,dx,dy)=>{if(FOES[FK[e.k]].boss)return;const d=hypot(dx,dy)||1;e.kx-=dx/d*560*dt*(e.big?.25:1);e.ky-=dy/d*560*dt*(e.big?.25:1);if(z.ev&&d<20&&!e.big&&e.max<e.w*200)hit(e,e.hp*1.2,'well',0,0,{crit:0})});if(z.c<=0){z.c=.25;blast(z.x,z.y,z.r*.7,z.d*.16,'well',0,{dot:1,crit:0})}if(z.t<=0){off=1;ev('burst',z.x,z.y,z.r);blast(z.x,z.y,z.r,z.d,'well',190)}break;
      case'wave':if(z.at){z.x=p.x;z.y=p.y}if(z.t<=0){off=1;ev('wave',z.x,z.y,z.r,z.g);blast(z.x,z.y,z.r,z.d,'pulse',z.kb)}break;
      case'zap':if(z.t<=0){off=1;const e=nearest(z.x,z.y,130);if(e)chain(z.x,z.y,e,4,z.d,120)}break;
      case'ringT':if(z.t<=0){off=1;if(!z.e.dead){const gap=3;for(let j=0;j<z.n;j++){if(j<gap)continue;shot(z.e.x,z.e.y,z.g+j/z.n*TAU,165,z.e.dmg*.55,8,2,4.2)}ev('stomp',z.e.x,z.e.y)}}break;
      case'boom':if(z.t<=0){off=1;ev('boom',z.x,z.y,z.r,'foe');if((p.x-z.x)**2+(p.y-z.y)**2<(z.r+6)**2)hurt(z.d,z.x,z.y,z.vent?'vent':'keep');if(z.vent)blast(z.x,z.y,z.r,46,'vent',220)}break}
    if(off){Z[i]=Z[Z.length-1];Z.pop()}}}
