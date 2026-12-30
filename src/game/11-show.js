// ---------- the show: turns the field into quads, and what just happened into sparks, light and sound ----------
const LOOK={
  flats:{amb:[.60,.53,.54],figs:[1.42,1.34,1.36],foe:[.86,1,1.2],vig:[.10,.025,.01],lift:[.3,.06,0],ember:0,wet:.45,dust:'#d08a58',col:'#ff9a5a',lamp:[.84,.86,1]},
  cryo:{amb:[.58,.68,.86],figs:[1.12,1.18,1.32],foe:[1.16,.98,.9],vig:[0,.03,.09],lift:[0,.06,.24],ember:0,wet:2.4,dust:'#d8ecff',col:'#7fd0ff',lamp:[.8,.92,1]},
  cinder:{amb:[.80,.73,.76],figs:[1.36,1.28,1.32],foe:[.86,1,1.2],vig:[.09,.012,0],lift:[.24,.03,0],ember:1,wet:.9,dust:'#ff8a3a',col:'#ff6a2a',lamp:[.86,.88,1]},
};
const CAM={x:0,y:0,cx:.5,cy:.5,z:.85,sh:0,sx:0,sy:0,pz:0,k:1};
const FX={t:0,ed:0,flash:0,dim:1,ab:0,sat:1.08,L:[],N:[],D:[],slow:0,stop:0,combo:0,comboT:0,gemP:0,gemT:0,seen:{}};
const sxy=(x,y)=>[(x-CAM.x)*CAM.z+VW_.w*CAM.cx+CAM.sx,(y-CAM.y)*CAM.z*KY+VW_.h*CAM.cy+CAM.sy];
const shake=v=>{CAM.sh=min(16,max(CAM.sh,v*SET.shake))};
// ---- particles in one block of numbers: where, how fast, how long, how big, what colour
const PN=1000,PF=20,PA=new Float32Array(PN*PF);let pc=0;const PCAP=()=>HQ()?PN:420;
// k picture, m how (2 light, 3 plain), z height, life, s0 to s1 its size, c colour, a how strong, g gravity, dr drag, st 1 drawn out along its way
function pt(k,m,x,y,z,vx,vy,vz,life,s0,s1,c,a,g=0,dr=0,st=0,rot=0,vr=0){if(pc>=PCAP())return;const i=pc++*PF;PA[i]=x;PA[i+1]=y;PA[i+2]=z;PA[i+3]=vx;PA[i+4]=vy;PA[i+5]=vz;PA[i+6]=0;PA[i+7]=life;PA[i+8]=s0;PA[i+9]=s1;PA[i+10]=c[0];PA[i+11]=c[1];PA[i+12]=c[2];PA[i+13]=a;PA[i+14]=g;PA[i+15]=dr;PA[i+16]=FXI[k]+m*100+(st?1000:0);PA[i+17]=rot;PA[i+18]=vr}
function ptMove(dt){for(let n=pc-1;n>=0;n--){const i=n*PF;PA[i+6]+=dt;if(PA[i+6]>=PA[i+7]){pc--;if(n!==pc)PA.copyWithin(i,pc*PF,pc*PF+PF);continue}const d=PA[i+15]?exp(-PA[i+15]*dt):1;PA[i+3]*=d;PA[i+4]*=d;PA[i+5]=PA[i+5]*d-PA[i+14]*dt;PA[i]+=PA[i+3]*dt;PA[i+1]+=PA[i+4]*dt;PA[i+2]+=PA[i+5]*dt;if(PA[i+2]<0){PA[i+2]=0;PA[i+5]*=-.35;PA[i+3]*=.6;PA[i+4]*=.6}PA[i+17]+=PA[i+18]*dt}}
function ptDraw(){const z=CAM.z,W=VW_.w,H=VW_.h;for(let n=0;n<pc;n++){const i=n*PF,u=PA[i+6]/PA[i+7],X=(PA[i]-CAM.x)*z+W*CAM.cx+CAM.sx,Y=(PA[i+1]-CAM.y)*z*KY-PA[i+2]*z+H*CAM.cy+CAM.sy;if(X<-60||Y<-60||X>W+60||Y>H+60)continue;let c=PA[i+16],st=0;if(c>=1000){st=1;c-=1000}const m=c/100|0,k=FXU[FXN[c%100]],s=(PA[i+8]+(PA[i+9]-PA[i+8])*u)*z,a=PA[i+13]*(u<.12?u/.12:1-(u-.12)/.88);
    if(st){const vx=PA[i+3],vy=PA[i+4]*KY-PA[i+5],v=sqrt(vx*vx+vy*vy)||1,l=s*(1+min(3.2,v*.012));quad(X,Y,vx/v*l,vy/v*l,-vy/v*s*.55,vx/v*s*.55,k[0],k[1],k[2],k[3],0,m,PA[i+10],PA[i+11],PA[i+12],a,0,0)}
    else{const c_=cos(PA[i+17])*s,s_=sin(PA[i+17])*s;quad(X,Y,c_,s_,-s_,c_,k[0],k[1],k[2],k[3],0,m,PA[i+10],PA[i+11],PA[i+12],a,0,0)}}}
// ---- pictures out of the sheets
const SZ={mite:32,husk:54,skit:52,brute:96,spit:62,lanc:88,gnaw:80,wisp:66,brood:82,ward:94,ram:216,loom:232,keep:276};
const dirOf=(a,n)=>((round(a/TAU*n)%n)+n)%n;
// a figure: name, direction and frame, where, how big its cell is on the field. o: a alpha, fl white, t tint, z height above the ground, sh 0 no shadow
function figQ(n,di,fr,x,y,size,al=1,fl=0,h=0,sd=.42,t0=1,t1=1,t2=1,sq=1){const T=ATLAS.t[n];if(!T)return;const at=T.at[fr%T.f*T.d+di%T.d];if(LOADED.a[at[0]]!==2&&gl)return;const Z=CAM.z,s=size*Z/2,X=(x-CAM.x)*Z+VW_.w*CAM.cx+CAM.sx,F=(y-CAM.y)*Z*KY+VW_.h*CAM.cy+CAM.sy;if(X<-s||X>VW_.w+s||F<-s-20||F>VW_.h+s*2)return;const Y=F-T.g*2*s-h*Z,c=T.c,u0=(at[1]+.5)/2048,v0=(at[2]+.5)/2048,u1=(at[1]+c-.5)/2048,v1=(at[2]+c-.5)/2048;
  if(sd&&al>.3){const D=F-(F-T.g*2*s)+h*Z*.8;SHD.push(X+.60*D,F-.30*D+1,s,0,-.60*s,.30*s,u0,v0,u1,v1,at[0],sd*al)}
  quad(X,Y,s,0,0,s*sq,u0,v0,u1,v1,at[0],0,t0,t1,t2,al,X,F,fl)}
const SHD=[];const shadows=()=>{for(let i=0;i<SHD.length;i+=12)quad(SHD[i],SHD[i+1],SHD[i+2],SHD[i+3],SHD[i+4],SHD[i+5],SHD[i+6],SHD[i+7],SHD[i+8],SHD[i+9],SHD[i+10],1,0,0,.01,SHD[i+11],0,0);SHD.length=0};
// flat on the ground: a small picture lying down
function flat(k,x,y,r,c,a,m=2,rot=0,asp=1){const Z=CAM.z,X=(x-CAM.x)*Z+VW_.w*CAM.cx+CAM.sx,Y=(y-CAM.y)*Z*KY+VW_.h*CAM.cy+CAM.sy,s=r*Z;if(X<-s||Y<-s||X>VW_.w+s||Y>VW_.h+s)return;const u=FXU[k],c_=cos(rot),s_=sin(rot);quad(X,Y,c_*s,s_*s*KY,-s_*s*asp,c_*s*asp*KY,u[0],u[1],u[2],u[3],0,m,c[0],c[1],c[2],a,0,0)}
// facing you
function face(k,x,y,z,r,c,a,m=2,rot=0,asp=1){const Z=CAM.z,X=(x-CAM.x)*Z+VW_.w*CAM.cx+CAM.sx,Y=(y-CAM.y)*Z*KY-z*Z+VW_.h*CAM.cy+CAM.sy,s=r*Z;if(X<-s||Y<-s||X>VW_.w+s||Y>VW_.h+s)return;const u=FXU[k],c_=cos(rot),s_=sin(rot);quad(X,Y,c_*s,s_*s,-s_*s*asp,c_*s*asp,u[0],u[1],u[2],u[3],0,m,c[0],c[1],c[2],a,0,0)}
function lamp(x,y,r,c,k,z=0){if(!GL||!GL.hq)return;const Z=CAM.z,X=(x-CAM.x)*Z+VW_.w*CAM.cx+CAM.sx,Y=(y-CAM.y)*Z*KY-z*Z*.4+VW_.h*CAM.cy+CAM.sy,s=r*Z;if(X<-s||Y<-s||X>VW_.w+s||Y>VW_.h+s)return;light(X,Y,s,s*.86,c[0],c[1],c[2],k)}
// a line of light from a to b, both with a height
function line(x0,y0,z0,x1,y1,z1,w,c,a,m=6){const A=sxy(x0,y0),B=sxy(x1,y1),Z=CAM.z;A[1]-=z0*Z;B[1]-=z1*Z;const dx=(B[0]-A[0])/2,dy=(B[1]-A[1])/2,l=hypot(dx,dy)||1,s=w*Z/l;quad((A[0]+B[0])/2,(A[1]+B[1])/2,dx,dy,-dy*s,dx*s,0,0,1,1,0,m,c[0],c[1],c[2],a,0,0)}
const C_={w:[1,1,1],fire:[1,.55,.16],hot:[1,.8,.45],red:[1,.16,.08],blood:[1,.30,.10],blue:[.36,.78,1],ice:[.7,.92,1],green:[.62,1,.28],vio:[.72,.46,1],gold:[1,.80,.30],dark:[.05,.045,.05],smoke:[.17,.15,.15],mint:[.35,1,.7],pink:[1,.35,.9]};
const GCOL={};for(const k in GATES)GCOL[k]=HEX(GATES[k].col);GCOL.red=[1,.18,.10];const RCOL={};for(const k in RIDES)RCOL[k]=HEX(RIDES[k].col);
const SHC=[[.25,.72,1],[.25,1,.62],[1,.32,.88]];
// ---------- one picture ----------
function draw(dt){if(!S)return;const p=S.p,W=S.world,K=LOOK[W],t=FX.t;qn=0;ln=0;
  // the camera runs a little ahead and steps back in a rush and for a boss
  const ax=p.x+p.vx*.16,ay=p.y+p.vy*.16,f=1-exp(-6*dt);CAM.x+=(ax-CAM.x)*f;CAM.y+=(ay-CAM.y)*f;const bz=baseZ(),bx=(p.rush>0?-.07:0)+(S.boss?-.07:0)+(UI.menu?1.35:0);CAM.pz+=(bx-CAM.pz)*(1-exp(-3.4*dt));CAM.z=bz*(1+CAM.pz);if(CAM.sh>.05){CAM.sh*=exp(-7.5*dt);const a=t*61;CAM.sx=sin(a*1.31)*CAM.sh;CAM.sy=cos(a*1.73)*CAM.sh*.8}else CAM.sx=CAM.sy=0;
  // ---- on the ground
  for(const d of FX.D){flat(d.k,d.x,d.y,d.r,d.c,d.a*min(1,(d.T-d.t)/6),3,d.rot);if(d.hot>0&&d.t<d.hot)flat(d.k,d.x,d.y,d.r*.7,C_.blood,(1-d.t/d.hot)*.7,2,d.rot)}
  deco(1);
  for(const z of S.Z){const c=z.x-CAM.x;if(abs(c)>520)continue;switch(z.k){
      case'boom':{const T=z.T||.5,u=clamp(1-z.t/T,0,1);const c=z.vent?C_.fire:C_.red;flat('warn',z.x,z.y,z.r*1.04,c,.35+.5*u,2,t*.6);flat('disc',z.x,z.y,z.r*u,c,.10+.16*u);lamp(z.x,z.y,z.r*1.5,c,.25+.5*u*u);break}
      case'mine':{const on=z.arm<=0;figQ('mine',0,0,z.x,z.y,30,1,0,0,.3);if(on&&sin(t*9+z.x)>.2){face('glow',z.x,z.y,8,9,C_.red,.8);lamp(z.x,z.y,34,C_.red,.35)}break}
      case'fire':{const a=min(1,z.t*1.4,(z.T-z.t)*4);flat('glow',z.x,z.y,z.r*1.25,C_.fire,.42*a);lamp(z.x,z.y,z.r*2.1,C_.fire,.75*a*(.85+.15*sin(t*17+z.x)));if(FX.t2)for(let i=0;i<2;i++){const an=Math.random()*TAU,l=sqrt(Math.random())*z.r;pt('puff',2,z.x+cos(an)*l,z.y+sin(an)*l,2,0,0,46+Math.random()*50,.45+Math.random()*.3,9,2,C_.fire,.5*a,-30,1.2)}break}
      case'hole':{const u=1-z.t/z.T,a=min(1,u*6,z.t*5);flat('disc',z.x,z.y,z.r*.34,C_.dark,.95*a,3);flat('wave',z.x,z.y,z.r*(1.25-((t*1.6)%1)*1.1),C_.vio,.55*a*((t*1.6)%1),2,-t*3);flat('thin',z.x,z.y,z.r*1.02,C_.vio,.28*a,2,-t*2);flat('ring',z.x,z.y,z.r*.42,C_.vio,1*a,2,-t*6);lamp(z.x,z.y,z.r*1.9,C_.vio,.8*a);break}}}
  if(S.ride==='nova'||hasW('pulse')){}
  for(const w of S.wards){flat('thin',w.x,w.y,96,C_.red,.22+.06*sin(t*3));flat('disc',w.x,w.y,96,C_.red,.035)}
  gatesDraw(t);
  // ---- shots of theirs lie bright on everything, so they come later; first everybody who stands, from the back to the front
  const O=ORD;O.length=0;const E=S.E,xl=VW_.w/CAM.z/2+90,yl=VW_.h/CAM.z/KY/2+120;
  for(const e of E)if(abs(e.x-CAM.x)<xl&&abs(e.y-CAM.y)<yl){e._k=1;O.push(e)}for(const g of S.G){const c=cos(g.a)*g.hw,s=sin(g.a)*g.hw;for(const q of[-1,1])O.push({_k:2,y:g.y+s*q,x:g.x+c*q,g})}for(const x of S.X)if(x.k!=='s'&&abs(x.x-CAM.x)<xl&&abs(x.y-CAM.y)<yl){x._k=3;O.push(x)}for(const d of DEC)if(abs(d.x-CAM.x)<xl&&abs(d.y-CAM.y)<yl)O.push(d);YOU.x=p.x;YOU.y=p.y;if(S.mode!=='dead'&&!UI.menu)O.push(YOU);
  for(const w of S.w)if(w.k==='saws'&&w.L)for(let i=0;i<w.L.length;i+=2)O.push({_k:5,x:w.L[i],y:w.L[i+1],r:w.v.ar*S.s.ar});else if(w.k==='drones'&&w.L)for(const o of w.L){o._k=6;O.push(o)}
  O.sort(byY);
  // shards lie flat under everybody
  for(const x of S.X)if(x.k==='s'&&abs(x.x-CAM.x)<xl&&abs(x.y-CAM.y)<yl){const l=x.v>=12?2:x.v>=3?1:0,b=sin(t*3+x.x*.1)*1.6+3;figQ('s'+(l+1),0,0,x.x,x.y,l===2?30:l===1?24:20,1,0,b,.25);if(HQ())face('glow',x.x,x.y,b+7,l===2?17:12,SHC[l],.26)}
  const q0=qn;// shadows go under all figures: they are collected while the figures are set, then put before them
  const FIG=[];for(let i=0;i<O.length;i++)one(O[i],t);const nf=qn-q0,ns=SHD.length/12;if(ns&&qn+ns<MAXQ){QB.copyWithin((q0+ns)*QF,q0*QF,qn*QF);qn=q0;shadows();qn=q0+ns+nf}else SHD.length=0;
  shotsDraw(t);
  for(let i=FX.L.length-1;i>=0;i--){const e=FX.L[i];e.t+=dt;if(e.t>=e.T){FX.L.splice(i,1);continue}FXK[e.k](e,e.t/e.T)}
  ptDraw();weather(dt,t);marks(t);
  for(let i=FX.N.length-1;i>=0;i--){const n=FX.N[i];n.t+=dt;if(n.t>=n.T){FX.N.splice(i,1);continue}numDraw(n)}
  const F=FR;F.x=CAM.x-(CAM.sx+(CAM.cx-.5)*VW_.w)/CAM.z;F.y=CAM.y-(CAM.sy+(CAM.cy-.5)*VW_.h)/CAM.z/KY;F.z=CAM.z;F.t=t;F.world=W;const st=FX.storm;F.amb=[K.amb[0]*(1-st*.25),K.amb[1]*(1-st*.34),K.amb[2]*(1-st*.42)];F.figs=K.figs;F.vig=FX.hurt>0?[.5,.02,.01]:K.vig;F.lift=K.lift;F.ember=K.ember;F.wet=K.wet;F.edge=.55+FX.hurt*1.1+st*.4+(p.hp<p.max*.3&&S.mode==='run'?.35+.2*sin(t*5):0);F.flash=FX.flash*(SET.flash?1:.25);F.dim=FX.dim;F.ab=FX.ab;F.sat=FX.sat;
  if(p.hp<p.max*.3&&S.mode==='run')F.vig=[.42,.02,.01];if(gl)glDraw(F);else if(G2)drawPlain(F)}
const FR={},ORD=[],YOU={_k:4,x:0,y:0},byY=(a,b)=>a.y-b.y;const baseZ=()=>{const w=VW_.w,h=VW_.h;return clamp(min(w/(w>h?760:455),h/(w>h?400:640)),.62,2.4)};
FX.storm=0;FX.hurt=0;
// one of those who stand
function one(o,t){switch(o._k){
  case 1:{const k=FK[o.k],D=FOES[k],T=ATLAS.t[k];let s=SZ[k]*(o.big?1.55:1),fl=o.hitT>0?min(.85,o.hitT*9):0,sp=k==='wisp'?7:D.boss?3.4:o.stun>0?0:o.sp*.12,fr=(o.t*sp|0)%T.f,h=k==='wisp'?26+sin(o.t*4)*4:0,a=o.a;if(o.st===1&&(k==='lanc'||k==='ram'))s*=1+.03*sin(t*40);const bn=o.slow>0?.86:1;
    let[r,g,b]=LOOK[S.world].foe;if(o.psnT>0){r=.75;g=1.15;b=.6}if(o.stun>0){r*=.8;g*=.95;b*=1.25}if(o.big){r*=1.12;g*=.96;b*=.9;flat('ring',o.x,o.y,o.r*1.7,C_.gold,.55+.2*sin(t*5),2,t);lamp(o.x,o.y,90,C_.gold,.4)}
    const pop=o.t0==null?(o.t0=t,0):min(1,(t-o.t0)*5);figQ(k,k==='loom'?((t*6)|0)%T.d:dirOf(a,T.d),fr,o.x,o.y,s*(.6+.4*pop),1,fl,h,.44,r,g,b);
    if(D.boss){lamp(o.x,o.y,250,C_.red,.75);if(o.stun>0)for(let i=0;i<4;i++){const n=t*3+i*1.57;face('star',o.x+cos(n)*46,o.y+sin(n)*30,130,8,C_.gold,.9,2,n)}}else if(o.big||k==='ward')lamp(o.x,o.y,o.k===FI.ward?130:70,C_.red,.45,40);else if(((o.id&3)===0))lamp(o.x,o.y,46,C_.blood,.22);
    if(o.st===1){const l=k==='ram'?460:235,c=cos(o.a),s_=sin(o.a);for(let i=1;i<7;i++){const q=i/7*l;flat('chev',o.x+c*q,o.y+s_*q,k==='ram'?30:13,C_.red,.25+.6*((t*3-i*.15)%1+1)%1,2,o.a)}}
    if((o.big||D.boss)&&o.hp<o.max&&!D.boss)bar(o.x,o.y,o.r*2.4+34,o.hp/o.max,C_.gold,o.r*2);if(o.beam)beamsDraw(o,t);break}
  case 2:{const g=o.g,n='post_'+g.k,h=min(1,g.t*4),a=g.own?1:1;figQ(ATLAS.t[n]?n:'post_red',0,0,o.x,o.y,g.lm?46:58,h,g.t<.12?.8:0,(1-h)*-20,.4,.8,.8,.8);break}
  case 3:{const b=sin(t*3.4)*2.4+4,k=o.k,big=k==='cache'||k==='core';flat('glow',o.x,o.y,big?46:30,k==='fix'?C_.mint:k==='mag'?C_.blue:k==='core'?C_.ice:C_.gold,.5+.18*sin(t*4));if(big){face('glow',o.x,o.y,48,26,k==='core'?C_.ice:C_.gold,.35,2,0,2.6);lamp(o.x,o.y,150,k==='core'?C_.blue:C_.gold,.9)}else lamp(o.x,o.y,80,k==='fix'?C_.mint:k==='mag'?C_.blue:C_.gold,.5);figQ(k,0,k==='core'?(t*8|0)%4:0,o.x,o.y,big?50:38,1,0,b,.4);break}
  case 4:you(t);break;
  case 5:{const s=o.r*3.1;figQ('saw',0,(t*34|0)%4,o.x,o.y,s,1,0,7,.35);if(HQ())lamp(o.x,o.y,40,C_.gold,.25);break}
  case 6:figQ('drone',dirOf(o.a,8),0,o.x,o.y,32,1,0,28+sin(t*5+o.x)*3,.35);break;
  case 7:figQ(o.n,0,0,o.x,o.y,o.s,1,0,0,.42,.72,.72,.76);break}}
function you(t){const p=S.p,R=S.ride,c=RCOL[R],T=ATLAS.t[R],v=hypot(p.vx,p.vy),h=R==='rivet'||R==='bulwark'?0:5+sin(t*3)*1.6,ru=p.rush>0;
  lamp(p.x,p.y,ru?270:215,LOOK[S.world].lamp,ru?.9:.5);lamp(p.x+cos(p.a)*92,p.y+sin(p.a)*92,118,LOOK[S.world].lamp,.36);
  if(ru){for(let i=3;i>0;i--)figQ(R,dirOf(p.a,16),0,p.x-p.vx*.018*i,p.y-p.vy*.018*i,76,.26/i,1,h,0,c[0],c[1],c[2]);face('flare',p.x,p.y,h+12,54,c,.7,2,t*2);flat('glow',p.x,p.y,70,c,.7)}
  flat('thin',p.x,p.y,31,c,.42+.1*sin(t*4));flat('glow',p.x,p.y,40,c,.22);if(p.inv>.2&&!ru&&sin(t*40)>0)figQ(R,dirOf(p.a,16),0,p.x,p.y,76,1,.55,h);else figQ(R,dirOf(p.a,16),0,p.x,p.y,76,1,p.hurtT>0?p.hurtT*3:0,h,.5,1.06,1.06,1.06);
  // burners
  if(v>20&&R!=='rivet'&&R!=='bulwark'&&FX.t2){const a=p.a+PI;for(const s of R==='zephyr'||R==='nova'?[0]:[-1,1])pt('puff',2,p.x+cos(a)*24-sin(a)*s*9,p.y+sin(a)*24+cos(a)*s*9,h+5,cos(a)*v*.5,sin(a)*v*.5,0,.22,ru?9:5,1,c,.55)}else if(v>20&&FX.t2&&Math.random()<.5)pt('smoke',3,p.x-cos(p.a)*18,p.y-sin(p.a)*18,2,0,0,14,.7,5,16,HEX(LOOK[S.world].dust),.16);
  // hull under it, and a small light while a gate is ready
  if(!UI.menu){bar(p.x,p.y,46,p.hp/p.max,p.hp>p.max*.5?C_.mint:p.hp>p.max*.28?C_.gold:C_.red,-14)}}
// a bar on the field: h above the ground
function bar(x,y,w,q,c,h){const z=CAM.z,[X,Y]=sxy(x,y),b=max(2,2.6*z),W=w*z/2,YY=Y-h*z*(h<0?1:1.25);const u=FXU.cell;quad(X,YY,W+1.5,0,0,b+1.5,u[0]+.02,u[1]+.03,u[2]-.02,u[3]-.03,0,3,.02,.02,.03,.8,0,0);q=clamp(q,0,1);if(q>0)quad(X-W+W*q,YY,W*q,0,0,b,u[0]+.02,u[1]+.03,u[2]-.02,u[3]-.03,0,3,c[0],c[1],c[2],1,0,0)}
// ---- gates: a curtain of light between two posts, its foot on the ground
function gatesDraw(t){if(UI.aim&&S.gc>=1){const m=UI.aim,x=S.p.x+m.x*76,y=S.p.y+m.y*76,a=atan2(m.y,m.x)+PI/2,c=GCOL[gKind()],X=cos(a)*GHW,Y=sin(a)*GHW;line(x-X,y-Y,2,x+X,y+Y,2,5,c,.55+.25*sin(t*9));for(const q of[-1,1])flat('ring',x+X*q,y+Y*q,13,c,.9);for(let i=0;i<4;i++)flat('chev',x+m.x*(16+i*22),y+m.y*(16+i*22),9,c,.7-.14*i,2,atan2(m.y,m.x))}
  for(const g of S.G){const c=GCOL[g.k]||GCOL.red,k=min(1,g.t*3.2),hp=g.own?g.hp/100:g.open?1:min(1,g.life/6),w=g.hw*k,A=sxy(g.x-cos(g.a)*w,g.y-sin(g.a)*w),B=sxy(g.x+cos(g.a)*w,g.y+sin(g.a)*w),H=(g.lm?38:52)*CAM.z*(.6+.4*hp),fl=hp<.25&&sin(t*22)>0?.35:1,a=(g.own?.95:.85)*k*fl*(.45+.55*hp);
    // where shots will come out: chevrons on the ground, towards the side away from you
    const n=((S.p.x-g.x)*g.nx+(S.p.y-g.y)*g.ny)>0?-1:1;if(g.own)for(let i=0;i<3;i++){const u=((t*.9+i/3)%1);flat('chev',g.x+g.nx*n*(14+u*34),g.y+g.ny*n*(14+u*34),7,c,.5*(1-u)*hp,2,atan2(g.ny*n,g.nx*n))}
    quad((A[0]+B[0])/2,(A[1]+B[1])/2-H/2,(B[0]-A[0])/2,(B[1]-A[1])/2,0,H/2,0,0,1,1,0,4,c[0],c[1],c[2],a,0,0);flat('glow',g.x,g.y,w*1.25,c,.38*k*hp,2,g.a,.35);lamp(g.x,g.y,g.lm?130:190,c,.95*k*fl*(.4+.6*hp));
    if(!g.own&&!g.open&&!g.lm){flat('ring',g.x,g.y,86+sin(t*3)*5,c,.5,2,t*.4)}
    if(FX.t2&&Math.random()<.4)pt('spark',2,lerp(g.x-cos(g.a)*w,g.x+cos(g.a)*w,Math.random()),lerp(g.y-sin(g.a)*w,g.y+sin(g.a)*w,Math.random()),2,0,0,30+Math.random()*40,.7,3,1,c,.9,0,0,1)}}
function beamsDraw(o,t){const b=o.beam,on=b.t>0,L=390;for(let i=0;i<2;i++){const a=b.a+i*PI,c=cos(a),s=sin(a);line(o.x+c*34,o.y+s*34,30,o.x+c*L,o.y+s*L,4,on?17:3,C_.red,on?1:.5+.3*sin(t*30));if(on)for(let k=1;k<5;k++)lamp(o.x+c*k*85,o.y+s*k*85,80,C_.red,.7)}}
// ---- shots
function shotsDraw(t){const B=S.B;let li=0;for(const b of B){const v=hypot(b.vx,b.vy)||1,a=atan2(b.vy*KY,b.vx),gc=b.gn&&b.g.length?GCOL[gKind()]:null;
    if(b.lob){const u=1-b.t/b.T,h=sin(u*PI)*95;figQ(b.k==='well'?'core':b.k==='saw'?'saw':'mine',0,(t*20|0)%4,b.x,b.y,b.big?30:22,1,0,h,.3);if(b.k==='well'||gc)face('glow',b.x,b.y,h+4,16,gc||C_.vio,.8);if(FX.t2)pt('smoke',3,b.x,b.y,h,0,0,0,.5,4,9,C_.smoke,.4);flat('warn',b.tx,b.ty,b.ar*.6,gc||C_.gold,.12);continue}
    let c=C_.blue,r=6,k='streak',l=2.2;switch(b.k){case'bolter':c=C_.blue;r=7.5;break;case'drones':c=C_.gold;r=5;break;case'flak':c=b.fire?C_.fire:C_.hot;r=5;break;case'saw':figQ('saw',0,(t*34|0)%4,b.x,b.y,max(24,b.r*3),1,0,8,.3);if(gc)face('glow',b.x,b.y,8,13,gc,.5);continue;
      case'sting':c=C_.fire;r=7;l=1.7;if(FX.t2)pt('smoke',3,b.x,b.y,10,0,0,4,.5,3,8,C_.smoke,.35);break;case'spray':{const u=1-b.t*b.sp/(b.rg_||(b.rg_=b.t*b.sp+1));face('smoke2',b.x,b.y,9,b.r*(.5+u*.75),gc||C_.green,.34*(1-u*.7),2,b.x*.05);continue}}
    if(gc){c=gc;r*=1.15}if(b.big)r*=1.5;if(b.psn&&b.k!=='spray')c=C_.green;const u=FXU[k],[X,Y0]=sxy(b.x,b.y),Y=Y0-11*CAM.z,s=r*CAM.z,q=s*l*(b.fast?1.7:1);quad(X-cos(a)*q*.5,Y-sin(a)*q*.5,cos(a)*q,sin(a)*q,-sin(a)*s,cos(a)*s,u[0],u[1],u[2],u[3],0,3,c[0],c[1],c[2],.95,0,0);const w=FXU.glow;quad(X,Y,s*2,0,0,s*2,w[0],w[1],w[2],w[3],0,2,c[0],c[1],c[2],.7,0,0);quad(X,Y,s*.8,0,0,s*.8,w[0],w[1],w[2],w[3],0,2,1,1,1,1,0,0);if(li++<38)lamp(b.x,b.y,42,c,.42)}
  for(const w of S.w)if(w.k==='lance'&&w.ev){const n=w.v.n+S.s.nh,L=w.v.rg*S.s.ar;for(let i=0;i<n;i++){const a=houseA(w,i,n);line(S.p.x,S.p.y,12,S.p.x+cos(a)*L,S.p.y+sin(a)*L,8,w.v.ar*S.s.ar*1.1,C_.vio,.85);for(let k=1;k<4;k++)lamp(S.p.x+cos(a)*L*k/3.4,S.p.y+sin(a)*L*k/3.4,90,C_.vio,.55)}}
  for(const h of S.H){const c=h.k===1?C_.hot:C_.red;face('glow',h.x,h.y,11,h.r*2.7,c,.75);face('disc',h.x,h.y,11,h.r*1.05,c,1,3);face('disc',h.x,h.y,11,h.r*.55,[1,.95,.85],1,3);if(li++<60)lamp(h.x,h.y,48,c,.45)}}
// ---- where something lies that you can't see: at the edge
function marks(t){if(UI.menu)return;const W=VW_.w,H=VW_.h,m=30,top=UI.top||96,bot=H-(UI.bot||40);const at=(x,y,c,k)=>{const[X,Y]=sxy(x,y);if(X>10&&X<W-10&&Y>top&&Y<bot)return;const cx=W/2,cy=(top+bot)/2,a=atan2(Y-cy,X-cx),q=min((W/2-m)/max(1e-3,abs(cos(a))),((bot-top)/2-m*.6)/max(1e-3,abs(sin(a)))),px=cx+cos(a)*q,py=cy+sin(a)*q,s=15+sin(t*6)*2,u=FXU.arrow,w=FXU.glow;quad(px,py,30,0,0,30,w[0],w[1],w[2],w[3],0,2,c[0],c[1],c[2],.5,0,0);quad(px,py,cos(a)*s,sin(a)*s,-sin(a)*s,cos(a)*s,u[0],u[1],u[2],u[3],0,3,c[0],c[1],c[2],1,0,0)};
  if(S.boss)at(S.boss.x,S.boss.y,C_.red);for(const g of S.G)if(!g.own&&!g.lm&&!g.open)at(g.x,g.y,GCOL.red);for(const x of S.X)if(x.k!=='s'&&!x.on)at(x.x,x.y,x.k==='fix'?C_.mint:x.k==='mag'?C_.blue:x.k==='core'?C_.ice:C_.gold)}
// ---- numbers
function num(x,y,v,c,s,T=.62){if(!SET.nums&&!(v+'').startsWith('+'))return;if(FX.N.length>46)FX.N.shift();FX.N.push({x:x+(Math.random()-.5)*14,y,v:''+v,c,s,t:0,T})}
function numDraw(n){const u=n.t/n.T,[X,Y]=sxy(n.x,n.y),s=n.s*CAM.z*(u<.12?.6+u*4.2:1.1-u*.15),a=u>.6?1-(u-.6)/.4:1,w=s*.56,L=n.v.length;let x=X-(L-1)*w*.5;const y=Y-(34+u*26)*CAM.z;for(let i=0;i<L;i++,x+=w){const k='0123456789+!'.indexOf(n.v[i]);if(k<0)continue;const v=numUV(k);quad(x+1,y+1.5,s*.44,0,0,s*.62,v[0],v[1],v[2],v[3],0,5,0,0,0,a*.7,0,0);quad(x,y,s*.44,0,0,s*.62,v[0],v[1],v[2],v[3],0,5,n.c[0],n.c[1],n.c[2],a,0,0)}}
// ---- what lies about: made from the place itself, the same every time you come by
const DEC=[];let decK='';function deco(){const c=260,x0=floor(CAM.x/c),y0=floor(CAM.y/c),k=S.world+x0+','+y0;if(k===decK)return;decK=k;DEC.length=0;const n=Object.keys(ATLAS.t).filter(q=>q.startsWith('d_'+S.world));for(let y=y0-4;y<=y0+4;y++)for(let x=x0-3;x<=x0+3;x++){let h=(x*73856093^y*19349663)>>>0;h=(h^h>>>13)*1274126177>>>0;if(h%100>46||!x&&!y||x===-1&&!y||y===-1&&!x||x===-1&&y===-1)continue;const a=(h>>>7)%1000/1000,b=(h>>>13)%1000/1000;DEC.push({_k:7,x:(x+a)*c,y:(y+b)*c,n:n[(h>>>5)%n.length],s:74+((h>>>9)%46)})}}
// ---- the air
const AIR=Array.from({length:46},()=>({x:Math.random(),y:Math.random(),z:.4+Math.random()*1.2,p:Math.random()*TAU}));
function weather(dt,t){const W=VW_.w,H=VW_.h,h=WORLDS[S.world].haz,w=S.wind;FX.storm+=((w?1:0)-FX.storm)*min(1,dt*1.2);const n=HQ()?46:20;const c=HEX(LOOK[S.world].dust);
  for(let i=0;i<n;i++){const q=AIR[i];let vx,vy;if(h==='storm'){const s=.05+FX.storm*1.5;vx=(w?w.x:.6)*s;vy=(w?w.y:.25)*s*KY;FX.wx=w}else if(h==='ice'){vx=.03*sin(t*.7+q.p);vy=.07}else{vx=.03*sin(t+q.p);vy=-.08}
    q.x+=(vx*q.z-(S.p.vx*dt?S.p.vx*.0009*q.z:0))*dt*1;q.y+=(vy*q.z-S.p.vy*.0006*q.z)*dt;q.x=(q.x%1+1)%1;q.y=(q.y%1+1)%1;const X=q.x*W,Y=q.y*H;
    if(h==='storm'){const a=w?atan2(w.y*KY,w.x):.4,l=(4+FX.storm*44)*q.z,u=FXU.spark;quad(X,Y,cos(a)*l,sin(a)*l,-sin(a)*1.4*q.z,cos(a)*1.4*q.z,u[0],u[1],u[2],u[3],0,2,c[0],c[1],c[2],.16+FX.storm*.5,0,0)}
    else{const u=FXU.glow,s=(h==='ice'?2.6:2.2)*q.z*(h==='vents'?.8+.4*sin(t*9+q.p):1);quad(X,Y,s,0,0,s,u[0],u[1],u[2],u[3],0,2,c[0],c[1],c[2],h==='ice'?.55:.9,0,0)}}
  if(FX.storm>.03){const u=FXU.smoke2,a=FX.storm;for(let i=0;i<5;i++){const q=AIR[i],s=W*.62;quad(((q.x*2.2+t*.05*(i+2))%1.8-.4)*W,q.y*H,s,0,0,s*.62,u[0],u[1],u[2],u[3],0,3,c[0]*.5,c[1]*.5,c[2]*.5,.30*a,0,0)}}}
