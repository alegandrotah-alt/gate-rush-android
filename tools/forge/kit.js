// The forging kit: turns "a skull here, a blade there" into the numbers the renderer reads.
// Runs in the worker on the phone and in tools/bake.js. No DOM in here.
const D2R=Math.PI/180,I3=[1,0,0,0,1,0,0,0,1];
const mm=(A,B)=>{const o=new Array(9);for(let r=0;r<3;r++)for(let c=0;c<3;c++)o[r*3+c]=A[r*3]*B[c]+A[r*3+1]*B[3+c]+A[r*3+2]*B[6+c];return o};
const mv=(A,v)=>[A[0]*v[0]+A[1]*v[1]+A[2]*v[2],A[3]*v[0]+A[4]*v[1]+A[5]*v[2],A[6]*v[0]+A[7]*v[1]+A[8]*v[2]];
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],scl=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.sqrt(dot(a,a)),nrm=a=>{const l=len(a)||1;return scl(a,1/l)};
const crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const lerp=(a,b,t)=>a+(b-a)*t,mix3=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)],len2=(a,b)=>Math.sqrt(a*a+b*b);
// degrees: roll (z) first, then pitch (x), then yaw (y)
function eul(r){if(!r)return I3;const x=(r[0]||0)*D2R,y=(r[1]||0)*D2R,z=(r[2]||0)*D2R,cx=Math.cos(x),sx=Math.sin(x),cy=Math.cos(y),sy=Math.sin(y),cz=Math.cos(z),sz=Math.sin(z);
  return mm([cy,0,sy,0,1,0,-sy,0,cy],mm([1,0,0,0,cx,-sx,0,sx,cx],[cz,-sz,0,sz,cz,0,0,0,1]))}
const cols=(x,y,z)=>[x[0],y[0],z[0],x[1],y[1],z[1],x[2],y[2],z[2]];
function along(d,face){const y=nrm(d);let u=face||(Math.abs(y[2])>.95?[1,0,0]:[0,0,1]);let x=crs(y,u);if(len(x)<1e-3)x=crs(y,[1,0,.01]);x=nrm(x);const z=crs(x,y);return cols(x,y,z)} // +y points along d; the flat side turns to face
function facing(n){const z=nrm(n),u=Math.abs(z[1])>.97?[0,0,-Math.sign(z[1])]:[0,1,0],x=nrm(crs(u,z)),y=crs(z,x);return cols(x,y,z)} // +z points along n
const lin=c=>{c/=255;return c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4)};
const rgb=h=>{const n=parseInt(h.slice(1),16);return [lin(n>>16&255),lin(n>>8&255),lin(n&255)]};
const hexOf=a=>'#'+a.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
const mixHex=(a,b,t)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),A=p(a),B=p(b);return hexOf(A.map((v,i)=>lerp(v,B[i],t)))};
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function rng32(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// a smooth line through points
function cat(pts,u){const N=pts.length-1,w=Math.max(0,Math.min(1,u))*N,j=Math.min(N-1,Math.floor(w)),t=w-j,g=k=>pts[Math.max(0,Math.min(N,k))],a=g(j-1),b=g(j),c=g(j+1),d=g(j+2);
  return[0,1,2].map(x=>.5*((2*b[x])+(-a[x]+c[x])*t+(2*a[x]-5*b[x]+4*c[x]-d[x])*t*t+(-a[x]+3*b[x]-3*c[x]+d[x])*t*t*t))}
const heading=(pts,u)=>nrm(sub(cat(pts,Math.min(1,u+.03)),cat(pts,Math.max(0,u-.03))));
// the line a sweep() really takes through its points (it rounds the corners off)
function rail(pts,u){const n=pts.length;u=Math.max(0,Math.min(1,u));if(n<3)return mix3(pts[0],pts[n-1],u);if(n===3){const c=sub(scl(pts[1],2),scl(add(pts[0],pts[2]),.5)),v=1-u;return[0,1,2].map(i=>v*v*pts[0][i]+2*u*v*c[i]+u*u*pts[2][i])}
  let a=pts[0],ua=0;for(let i=1;i<n-1;i++){const z=i===n-2,e=z?pts[n-1]:mix3(pts[i],pts[i+1],.5),ue=z?1:(i+.5)/(n-1);if(u<=ue||z){const t=(u-ua)/(ue-ua),v=1-t,c=pts[i];return[0,1,2].map(k=>v*v*a[k]+2*t*v*c[k]+t*t*e[k])}a=e;ua=ue}}
const railDir=(pts,u)=>nrm(sub(rail(pts,Math.min(1,u+.02)),rail(pts,Math.max(0,u-.02))));
const ride=(pts,n,fn,u0=0,u1=1)=>{for(let i=0;i<n;i++){const u=n===1?(u0+u1)/2:lerp(u0,u1,i/(n-1));fn(rail(pts,u),railDir(pts,u),u,i)}};

class Forge{
  constructor(){this.q=[];this.m=[];this.mk=new Map();this.pr=[];this.pk=new Map();this.l=[];this.T={R:I3,t:[0,0,0],s:1}}
  // a material. r roughness, m metal, e glow, g its colour, bump [kind, strength, size], crack [share, size], soft, worn, dirt, back (light through it), graft {c, n, seed, f}
  // film: an oil sheen, coat: a clear coat, brush: highlights drawn out across the strokes (beaten metal has some by itself)
  // kinds: 1 char, 2 scales, 3 muscle, 4 beaten metal, 5 bone, 6 cloth, 7 chitin
  mat(c,o={}){const k=c+JSON.stringify(o);if(this.mk.has(k))return this.mk.get(k);const a=rgb(c),g=rgb(o.g||'#000000'),b=o.bump||[0,0,1],x=o.crack||[0,1],G=o.graft||{},gc=rgb(G.c||c),i=this.m.length;
    this.m.push([a[0],a[1],a[2],o.r??.5,o.m||0,o.e||0,g[0],g[1],g[2],b[0],b[1],b[2],x[0],x[1],o.soft||0,o.worn||0,gc[0],gc[1],gc[2],G.n||0,G.seed||0,G.f||1.3,o.dirt||0,o.back||0,o.film||0,o.coat||0,o.brush??(b[0]===4&&(o.m||0)>.5?.62:0),0]);this.mk.set(k,i);return i}
  place(p,R){const T=this.T;return{t:add(T.t,mv(T.R,scl(p,T.s))),R:R?mm(T.R,R):T.R}}
  in(t,r,s,fn){const T=this.T,p=this.place(t,Array.isArray(r)&&r.length===9?r:eul(r));this.T={R:p.R,t:p.t,s:T.s*(s||1)};const v=fn();this.T=T;return v}
  at(F,fn,s=1){const T=this.T;this.T={R:F.R,t:F.t,s:F.s*s};const v=fn();this.T=T;return v}
  mark(t=[0,0,0],r,s=1){const p=this.place(t,Array.isArray(r)&&r.length===9?r:eul(r));return{R:p.R,t:p.t,s:this.T.s*s}}
  // a fire that lights what is near it: colour, strength, reach
  lamp(p,c,e,r){const w=this.place(p),a=rgb(c);this.l.push([w.t[0],w.t[1],w.t[2],a[0]*e,a[1]*e,a[2]*e,r*this.T.s,0])}
  put(ty,p,R,a,b,c,d,br,m,o={}){const w=this.place(p,R),T=w.R,s=this.T.s,i=[ty,o.op||0,m,(o.k||0)*s,w.t[0],w.t[1],w.t[2],T[0],T[3],T[6],T[1],T[4],T[7],T[2],T[5],T[8],a,b,c,d,br,(o.lift||0)*s,(o.edge||0)*s,o.str||0,(o.r0||0)*s,(o.r1||0)*s,o.pow??1,0];
    if(i.some(v=>!Number.isFinite(v))){if(typeof console!=='undefined')console.warn('bad shape',ty,p,a,b,c,d);return i}
    if(this.q.length<638)this.q.push(i);return i}
  r(o){return o&&o.rot?(o.rot.length===9?o.rot:eul(o.rot)):null}
  ell(p,r,m,o){const s=this.T.s;if(typeof r==='number')r=[r,r,r];return this.put(0,p,this.r(o),r[0]*s,r[1]*s,r[2]*s,0,Math.max(...r)*s,m,o)}
  cone(p,q,r1,r2,m,o={}){const s=this.T.s,d=sub(q,p),h=len(d);if(h<=Math.abs(r1-r2)*1.02+1e-4)return this.ell(r1>r2?p:q,Math.max(r1,r2),m,o);
    let R=along(d,o.face);if(o.spin)R=mm(R,eul([0,o.spin,0]));return this.put(1,p,R,r1*s,r2*s,h*s,o.flat||1,(h+Math.max(r1,r2))*s,m,o)}
  box(p,h,r,m,o){const s=this.T.s;return this.put(2,p,this.r(o),h[0]*s,h[1]*s,h[2]*s,Math.min(r,...h)*s,len(h)*s,m,o)}
  block(p,h,b,m,o){const s=this.T.s;return this.put(8,p,this.r(o),h[0]*s,h[1]*s,h[2]*s,b*s,len(h)*s,m,o)} // every edge cut off by b
  ring(p,R,r,m,o={}){const s=this.T.s,a=(o.arc??180)*D2R;return this.put(3,p,this.r(o),R*s,r*s,Math.sin(a),Math.cos(a),(R+r)*s,m,o)}
  cyl(p,r,h,e,m,o){const s=this.T.s;return this.put(4,p,this.r(o),r*s,h*s,Math.min(e,r,h)*s,0,len2(r,h)*s,m,o)}
  cut(p,r,y,m,o){const s=this.T.s;return this.put(5,p,this.r(o),r[0]*s,r[1]*s,r[2]*s,y*s,Math.max(...r)*s,m,o)} // the part of an egg above height y
  leaf(p,l,w,t,m,o={}){const s=this.T.s;w=Math.min(w,l*.49);return this.put(6,p,this.r(o),l*s,w*s,t*s,(o.bend||0)/s,l*(1.05+Math.abs(o.bend||0)*l*.3)*s,m,o)}
  star(p,r,t,m,o={}){const s=this.T.s;return this.put(7,p,this.r(o),r*s,(o.in||.5),t*s,0,(r+t)*s,m,o)}
  bolt(p,h,t,m,o){const s=this.T.s;return this.put(9,p,this.r(o),h*s,0,t*s,0,h*1.25*s,m,o)}
  prof(pts){const k=JSON.stringify(pts);if(this.pk.has(k))return this.pk.get(k);const n=Math.min(16,pts.length),v=[n,0];for(let i=0;i<n;i++)v.push(pts[i][0],pts[i][1]);const i=this.pr.length;this.pr.push(v);this.pk.set(k,i);return i}
  turn(p,pts,m,o={}){const s=this.T.s;return this.put(10,p,this.r(o),this.prof(pts),(o.sc||1)*s,(o.round??.01)*s,0,Math.max(...pts.map(q=>len2(q[0],q[1])))*(o.sc||1)*s+.05*s,m,o)}
  word(p,h,t,m,o={}){const s=this.T.s;return this.put(11,p,this.r(o),h*s,t*s,(o.round??.02)*s,(o.bevel||0)*s,h*(o.wide||1)*s,m,o)}
  gem(p,r,b,h,m,o){const s=this.T.s;return this.put(12,p,this.r(o),r*s,b*s,h*s,0,(h+r*.4)*s,m,o)}
  // a blade from p along d: length, half width, half thickness, sideways bend; face = where its flat side looks
  blade(p,d,l,w,t,m,o={}){const s=this.T.s;return this.put(13,p,along(d,o.face),l*s,w*s,t*s,(o.bend||0)/s,(l*(1+Math.abs(o.bend||0)*l*.6)+w)*s,m,o)}
  hook(p,r,r2,off,t,m,o={}){const s=this.T.s;return this.put(14,p,this.r(o),r*s,r2*s,off*s,t*s,r*1.05*s,m,o)} // a sickle: disc r less a disc r2 moved by off
  sheet(p,pts,t,m,o={}){const s=this.T.s;return this.put(15,p,this.r(o),this.prof(pts),(o.sc||1)*s,t*s,(o.bend||0)/s,Math.max(...pts.map(q=>len2(q[0],q[1])))*(o.sc||1)*(1.05+Math.abs(o.bend||0)*.5)*s,m,o)}
  // a groove where the shape made by fn meets what is there: width, depth, material (a glowing one makes a seam of light)
  seam(fn,w,d,m){const n=this.q.length;fn();for(let i=n;i<this.q.length;i++){const q=this.q[i];q[1]=3;q[2]=m;q[21]=d*this.T.s;q[22]=w*this.T.s}}
  // one bow through three points, thick r0 at the start and r1 at the end (pow: 1 even, 2 thin late, .5 thin early)
  bow(p,q,e,r0,r1,m,o={}){const ax=sub(e,p),h=len(ax),c=sub(scl(q,2),scl(add(p,e),.5)),v=sub(c,p);if(h<1e-4)return;const y=scl(ax,1/h);let x=sub(v,scl(y,dot(v,y)));const xl=len(x);x=xl>1e-4?scl(x,1/xl):along(y).filter((_,i)=>i%3===0);const z=crs(x,y),s=this.T.s;
    return this.put(16,p,cols(x,y,z),dot(v,x)*s,dot(v,y)*s,h*s,o.flat||1,(Math.max(h,xl*.6)+Math.max(r0,r1)+xl*.5)*s,m,{...o,r0,r1})}
  // a line of bows through many points, smooth where they meet. r(u) or [r0,r1]
  sweep(pts,r,m,o={}){const R=typeof r==='function'?r:u=>lerp(r[0],r[1],u),n=pts.length;if(n===2){this.cone(pts[0],pts[1],R(0),R(1),m,o);return pts[1]}if(n===3){this.bow(pts[0],pts[1],pts[2],R(0),R(1),m,{k:o.k??Math.min(R(0),R(1))*.5,...o});return pts[2]}
    let a=pts[0],ua=0;for(let i=1;i<n-1;i++){const e=i===n-2?pts[n-1]:mix3(pts[i],pts[i+1],.5),ue=i===n-2?1:(i+.5)/(n-1),c=pts[i],mid=add(scl(add(a,e),.25),scl(c,.5));this.bow(a,mid,e,R(ua),R(ue),m,{...o,k:o.k??Math.min(R(ua),R(ue))*.35});a=e;ua=ue}return pts[n-1]}
  tube(pts,rs,m,o={}){const n=pts.length;for(let i=0;i<n-1;i++){const a=typeof rs==='number'?rs:rs[Math.min(i,rs.length-1)],b=typeof rs==='number'?rs:rs[Math.min(i+1,rs.length-1)];this.cone(pts[i],pts[i+1],a,b,m,{k:o.k??Math.min(a,b)*.8,flat:o.flat,op:o.op,edge:o.edge,face:o.face})}}
  curve(pts,n,r0,r1,m,o={}){const P=[],Rr=[];for(let i=0;i<=n;i++){P.push(cat(pts,i/n));Rr.push(typeof r0==='function'?r0(i/n):lerp(r0,r1,i/n))}this.tube(P,Rr,m,o);return P[n]}
  // an egg you can fix things on by angle. E = {T, r}
  egg(p,r,m,o={}){if(typeof r==='number')r=[r,r,r];this.ell(p,r,m,o);const w=this.place(p,this.r(o)||undefined);return{T:{R:w.R,t:w.t,s:this.T.s},r}}
  shell(p,r,o={}){if(typeof r==='number')r=[r,r,r];const w=this.place(p,this.r(o)||undefined);return{T:{R:w.R,t:w.t,s:this.T.s},r}} // the same without drawing it
  spot(E,y,p){const a=y*D2R,b=p*D2R,d=[Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)];return{p:[d[0]*E.r[0],d[1]*E.r[1],d[2]*E.r[2]],n:nrm([d[0]/E.r[0],d[1]/E.r[1],d[2]/E.r[2]])}}
  on(E,y,p,fn,up=0){const s=this.spot(E,y,p);return this.at(E.T,()=>this.in(add(s.p,scl(s.n,up)),facing(s.n),1,fn))} // +z points out of the surface
  anchor(E,y,p,up=0,s=1){return this.on(E,y,p,()=>this.mark([0,0,0],[90,0,0],s),up)} // +y points out of the surface
  line(E,pts,r,m,o={}){this.at(E.T,()=>{const P=pts.map(a=>{const s=this.spot(E,a[0],a[1]);return add(s.p,scl(s.n,o.up||0))});this.tube(P,typeof r==='number'?P.map((_,i)=>r*(i===0||i===P.length-1?.6:1)):r,m,{k:.01,...o})})}
}
// what the camera and the lamps do; angles in degrees. key from the upper left, a coloured lamp low behind on either side
const VIEW={yaw:30,pitch:7,dist:8,half:1.5,ty:.98,key:[-.62,.88,.42],keyc:[2.5,2.4,2.45],sky:[.10,.11,.16],gnd:[.05,.035,.05],rim:[.92,.32,-.55],rimc:[2.3,.62,.36],rim2:[-.86,.18,-.62],rim2c:[.42,.95,2.4],hor:[.14,.13,.20],cor:[1.15,1.0,.92],back:1.5,side:0,sat:1.16,env:1,exp:.86,lump:.005,bump:1,shade:14,off:0,bloom:1.0,br:.022,fade:[0,.45,.35],gi:1.5,haze:.62}; // gi: how much of the glow falls on the body itself, haze: how much hangs before it
class Studio{
  constructor(ex,maxPx=512*512){this.x=ex;ex._initialize&&ex._initialize();ex.init(maxPx)}
  f32(p,n){return new Float32Array(this.x.memory.buffer,p,n)}
  load(S,v,w,h,boil=0){const x=this.x,n=S.q.length,P=this.f32(x.prims(),n*28),M=this.f32(x.mats(),S.m.length*28),L=this.f32(x.prof(),24*34),C=this.f32(x.cam(),80),Q=this.f32(x.lamps(),12*8);
    for(let i=0;i<n;i++)P.set(S.q[i],i*28);S.m.forEach((a,i)=>M.set(a,i*28));S.pr.slice(0,24).forEach((a,i)=>L.set(a,i*34));const lp=S.l.slice(0,12);lp.forEach((a,i)=>Q.set(a,i*8));
    const c={...VIEW,...v},y=c.yaw*D2R,p=c.pitch*D2R,cy=Math.cos(y),sy=Math.sin(y),turn=d=>nrm([d[0]*cy+d[2]*sy,d[1],-d[0]*sy+d[2]*cy]);
    C.fill(0);C[2]=c.dist;C[3]=c.half;C[4]=c.tx||0;C[5]=c.ty;C[6]=c.tz||0;C.set(turn(c.key),7);C.set(c.keyc,10);C.set(c.sky,13);C.set(c.gnd,16);C.set(turn(c.rim),19);C.set(c.rimc,22);
    C[25]=c.exp;C[26]=c.lump;C[27]=boil*5.3;C[28]=c.bump;C[30]=c.half/w*.5;C[31]=c.shade;C[32]=sy;C[33]=cy;C[34]=Math.sin(p);C[35]=Math.cos(p);C[36]=c.off;C[37]=c.aa??.10;C[38]=c.lite||0;C[39]=c.floor??-.03;
    C.set(turn(c.rim2),40);C.set(c.rim2c,43);C.set(c.hor,46);C.set(c.cor,55);C[58]=c.side;C[59]=c.back;C[61]=c.sat;C[49]=c.env;C[50]=c.bloom;C[51]=c.br;C[60]=c.debug||0;C[62]=c.gi;C[63]=c.haze;C[52]=c.fade[0];C[53]=c.fade[1];C[54]=c.fade[2];
    if(!this.only)x.prep(n,w,h,lp.length)}
  fit(figs,v,o={}){const c={...VIEW,...v},n=90,H=o.wide||2.3;let x0=9,x1=-9,y0=9,y1=-9,out=0;
    for(const S of figs){this.load(S,{...c,half:H,lump:0,ty:.95},n,n);const b=this.f32(this.x.box(),4);if(b[1]<b[0])continue;if(b[0]<1||b[2]<1||b[1]>n-2)out=1;const X=i=>((i+.5)/n*2-1)*H;x0=Math.min(x0,X(b[0]));x1=Math.max(x1,X(b[1]));y0=Math.min(y0,-X(b[3]));y1=Math.max(y1,-X(b[2]))}
    if(out&&H<3.6)return this.fit(figs,v,{...o,wide:H*1.35}); // wings that reach out of the window: step back
    if(x1<x0)return c;if(o.from!=null)y0=o.from-.95; // a bust: cut off below that height
    const m=H/n*2.4+(o.pad||.05);let cx=(x0+x1)/2,cy=(y0+y1)/2,half=Math.max((x1-x0)/2,(y1-y0)/2)+m;if(o.from!=null){half=Math.max((x1-x0)/2+m,(y1-y0+m)/2);c.near=1/(2*(o.max?Math.min(half,Math.max(o.max,(y1-y0+m)/2)):half));cy=y0+half}
    const Y=c.yaw*D2R,P=c.pitch*D2R,rt=[Math.cos(Y),0,-Math.sin(Y)],up=[-Math.sin(Y)*Math.sin(P),Math.cos(P),-Math.cos(Y)*Math.sin(P)];
    const t=[0,1,2].map(i=>rt[i]*cx+up[i]*cy+[0,.95,0][i]);
    return{...c,tx:t[0],ty:t[1],tz:t[2],half,gx:.5-cx/(2*half),gy:o.from!=null?1:.5+(.95*Math.cos(P)+cy)/(2*half),u:1/(2*half)}}
  // twice as fine and then made smaller, for pictures that are baked
  fine(S,v,w,h,sharp=45){this.load(S,{...v,aa:v.aa??9},w*2,h*2);this.x.rows(0,h*2);this.x.finish(0,h*2,0);const o=this.x.halve(sharp);const px=new Uint8ClampedArray(this.x.memory.buffer.slice(o,o+w*h*4));if(v.relief)px.g=this.relief(v.relief);return px}
  // the second picture that belongs to the last one: n wide, 3n high, one byte a point (forge.c says what lies where)
  relief(n){const p=this.x.relief(n);return new Uint8Array(this.x.memory.buffer.slice(p,p+n*n*3))}
  shoot(S,v,w,h,boil=0,all=0){this.load(S,v,w,h,boil);this.x.rows(0,h);const o=this.x.finish(0,h,all);return new Uint8ClampedArray(this.x.memory.buffer.slice(o,o+w*h*4))}
}
