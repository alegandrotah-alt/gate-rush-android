// ---------- what just happened, for eyes and ears ----------
const eo=u=>1-(1-u)*(1-u)*(1-u),R_=Math.random,fxA=(k,x,y,T,o)=>{if(FX.L.length<110)FX.L.push(Object.assign({k,x,y,t:0,T},o))};
const FXK={
  ring(e,u){const q=eo(u);flat(e.p||'wave',e.x,e.y,e.r*(.2+.8*q),e.c,(1-u)*(e.a||1));if(e.l)lamp(e.x,e.y,e.r*2,e.c,(1-u)*e.l)},
  lamp(e,u){lamp(e.x,e.y,e.r,e.c,(1-u)*(1-u)*e.a);if(e.f)face('glow',e.x,e.y,e.z||10,e.f*(.6+.6*u),e.c,(1-u)*(e.fa||.9))},
  flare(e,u){face('flare',e.x,e.y,e.z||12,e.r*(.5+.6*eo(u)),e.c,(1-u)*(e.a||1),2,e.rot||0);lamp(e.x,e.y,e.r*2.4,e.c,(1-u)*1.2)},
  beam(e,u){const v=1-u;line(e.x,e.y,12,e.x2,e.y2,8,e.w*(1.25-u*.7),e.c,v*v);for(let i=1;i<4;i++)lamp(lerp(e.x,e.x2,i/3.4),lerp(e.y,e.y2,i/3.4),110,e.c,v*.9)},
  zap(e,u){const v=1-u,n=e.j.length/2;let x=e.x,y=e.y;for(let i=0;i<=n;i++){const q=(i+1)/(n+1),X=i===n?e.x2:lerp(e.x,e.x2,q)+e.j[i*2],Y=i===n?e.y2:lerp(e.y,e.y2,q)+e.j[i*2+1];line(x,y,14,X,Y,14,3.2,e.c,v);x=X;y=Y}lamp(e.x2,e.y2,90,e.c,v)},
  pillar(e,u){const v=1-u,[X,Y]=sxy(e.x,e.y),h=e.h*CAM.z*(.6+.4*eo(u)),w=e.r*CAM.z*(1-u*.6),k=FXU.spark;quad(X,Y-h*.9,0,h,w,0,k[0],k[1],k[2],k[3],0,2,e.c[0],e.c[1],e.c[2],v,0,0);flat('glow',e.x,e.y,e.r*3.4,e.c,v);lamp(e.x,e.y,e.r*7,e.c,v*1.4)},
  curtain(e,u){const v=1-u,c=cos(e.a),s=sin(e.a),w=60*(1+u*.5);const A=sxy(e.x-c*w,e.y-s*w),B=sxy(e.x+c*w,e.y+s*w),H=60*CAM.z*(1+u);quad((A[0]+B[0])/2,(A[1]+B[1])/2-H/2,(B[0]-A[0])/2,(B[1]-A[1])/2,0,H/2,0,0,1,1,0,4,e.c[0],e.c[1],e.c[2],v,0,0)},
};
const decal=(k,x,y,r,c,a,T,hot)=>{if(FX.D.length>90)FX.D.shift();FX.D.push({k,x,y,r,c,a,T:T||20,t:0,rot:R_()*TAU,hot:hot||0})};
const sparks=(x,y,z,n,c,v,o={})=>{for(let i=0;i<n;i++){const a=o.a!=null?o.a+(R_()-.5)*(o.w||1):R_()*TAU,q=v*(.35+R_()*.75);pt('spark',2,x,y,z,cos(a)*q,sin(a)*q,40+R_()*110,.22+R_()*.34,o.s||4.5,1,c,1,320,2.2,1)}};
const chunks=(x,y,n,v,c)=>{for(let i=0;i<n;i++){const a=R_()*TAU,q=v*(.3+R_()*.8);pt('shard',3,x,y,8,cos(a)*q,sin(a)*q,90+R_()*140,.55+R_()*.5,3.2+R_()*3.4,2.4,c,1,520,1,0,R_()*6,(R_()-.5)*16)}};
const puffs=(x,y,n,v,s,c,a,T=.7)=>{for(let i=0;i<n;i++){const q=R_()*TAU,l=v*R_();pt('smoke',3,x+cos(q)*l*.12,y+sin(q)*l*.12,6,cos(q)*l,sin(q)*l,16+R_()*20,T*(.7+R_()*.6),s*.5,s*(1.3+R_()*.6),c,a,0,2.4,0,R_()*6,(R_()-.5)*2)}};
let evN=0;// how much this picture has been given already: a hundred deaths at once are shown as twenty
const EV={
  fire(x,y,a,w){const c=RCOL[S.ride];if(w==='bolter'){fxA('lamp',x+cos(a)*24,y+sin(a)*24,.09,{r:60,c:C_.ice,a:.8,f:9});snd('bolt',.24,.94+R_()*.14)}else if(w==='sting')snd('launch',.34,.9+R_()*.2);else if(w==='mortar'){fxA('lamp',x,y,.14,{r:90,c:C_.fire,a:1,f:16,z:26});puffs(x,y,3,40,10,C_.smoke,.4);snd('thump',.5,.95+R_()*.1)}else if(w==='lance')snd('lance',.42,.94+R_()*.12);else if(w==='flak'){fxA('lamp',x+cos(a)*26,y+sin(a)*26,.12,{r:110,c:C_.hot,a:1.2,f:20});sparks(x+cos(a)*20,y+sin(a)*20,12,4,C_.hot,260,{a,w:.9});snd('flak',.42,.94+R_()*.12);shake(1.2)}},
  hit(x,y,d,c,e){if(evN++>60)return;if(d>=2)num(x,y-e.r,round(d),c?C_.gold:C_.w,c?21:min(18,11+d*.05),c?.8:.55);if(evN<26){sparks(x,y,10,c?4:1,c?C_.gold:C_.hot,c?190:120);if(R_()<.4)snd('tick',.12,.9+R_()*.35)}if(c)snd('crit',.22,.95+R_()*.1)},
  dot(x,y,d){if(evN++<30&&R_()<.35)num(x,y,max(1,round(d)),C_.green,11,.5)},
  kill(x,y,k,big,e){FX.combo++;FX.comboT=1.6;const D=FOES[FK[k]],r=D.r*(big?1.6:1),few=evN++>34;fxA('lamp',x,y,.22,{r:r*5,c:C_.blood,a:.9,f:r*1.5,fa:.9});if(!few){sparks(x,y,10,big?18:D.r>16?7:4,C_.fire,big?300:170);chunks(x,y,big?12:D.r>16?6:3,big?210:140,C_.dark);puffs(x,y,big?8:2,30,r*1.1,C_.smoke,.34)}decal('crack',x,y,r*(1+R_()*.5),C_.dark,.62,14,1.1);snd(D.r>18||big?'crush':'pop',big?.7:D.r>18?.4:.26,.85+R_()*.35);if(big){shake(7);FX.stop=max(FX.stop,.06);fxA('ring',x,y,.5,{r:120,c:C_.gold,l:1})}else if(D.r>20)shake(2)},
  gem(x,y,v){FX.gemT=.5;FX.gemP=min(18,FX.gemP+1);if(evN++<40)pt('glow',2,S.p.x,S.p.y,14,0,0,60,.28,v>=12?16:v>=3?11:7,2,SHC[v>=12?2:v>=3?1:0],.9);snd('gem',v>=12?.3:.17,.9+FX.gemP*.035)},
  level(x,y){fxA('pillar',x,y,.7,{r:20,h:150,c:C_.blue});fxA('ring',x,y,.6,{r:110,c:C_.blue,l:1.2})},
  offer(){snd('level',.55)},chose(x,y,q){const c=q.k==='c'?C_.ice:q.k==='m'?C_.gold:C_.blue;fxA('ring',x,y,.5,{r:130,c,l:1.4});sparks(x,y,14,16,c,220);snd('chose',.5);vib(12)},
  gate(x,y,a,k){const c=GCOL[k];fxA('curtain',x,y,.45,{a,c});for(const s of[-1,1]){fxA('pillar',x+cos(a)*60*s,y+sin(a)*60*s,.5,{r:12,h:120,c});sparks(x+cos(a)*60*s,y+sin(a)*60*s,6,8,c,150)}snd('gate',.6);shake(2.5);vib(14)},
  thru(x,y,g,n){const c=GCOL[g.k];if(evN++>40)return;fxA('lamp',x,y,.16,{r:70,c,a:.9,f:13});sparks(x,y,12,3,c,150);snd('thru',.17,.9+R_()*.3)},
  pass(x,y,g){if(evN++>40)return;const c=GCOL[g.k];sparks(x,y,10,2,c,120);if(R_()<.3)snd('pass',.16,.8+R_()*.3)},
  gnaw(x,y){sparks(x,y,8,5,C_.hot,150);snd('gnaw',.3,.9+R_()*.2)},
  shatter(x,y,a,g,quiet){const c=GCOL[g.k]||GCOL.red;fxA('curtain',x,y,.3,{a,c});for(let i=0;i<(quiet?10:26);i++){const s=(R_()-.5)*2*g.hw,q=R_()*TAU;pt('shard',2,x+cos(a)*s,y+sin(a)*s,8+R_()*34,cos(q)*(60+R_()*200),sin(q)*(60+R_()*200),60+R_()*160,.4+R_()*.5,3+R_()*4,1,c,1,380,1.4,0,R_()*6,(R_()-.5)*20)}snd('shatter',quiet?.25:.62,.94+R_()*.12);if(!quiet){fxA('ring',x,y,.45,{r:(S.c.shock?200:118)*S.s.ar,c,l:1.8});fxA('flare',x,y,.3,{r:84,c});decal('crack',x,y,54,C_.dark,.7,18,1.4);shake(6);vib(24)}},
  rush(x,y,a,g){const c=RCOL[S.ride];FX.ab=max(FX.ab,.022);FX.flash=max(FX.flash,.18);fxA('flare',x,y,.4,{r:110,c});sparks(x,y,12,22,c,340,{a:a+PI,w:1.3,s:7});snd('rush',.75);shake(5);FX.stop=max(FX.stop,.045);vib(30)},
  rushend(x,y){fxA('ring',x,y,.4,{r:80,c:RCOL[S.ride],a:.7})},charged(x,y){fxA('ring',x,y,.5,{r:46,c:GCOL[gKind()],p:'thin'});snd('charged',.4);UI.pulse&&UI.pulse()},
  red(x,y,a,lm){for(const s of[-1,1])fxA('pillar',x+cos(a)*50*s,y+sin(a)*50*s,.7,{r:16,h:170,c:C_.red});snd('red',lm?.35:.5);if(!lm)if(!say('A red gate','Drive through it and champions come out. Each carries a cache.','red'))call('A red gate','red')},
  open(x,y,a,g,n){fxA('flare',x,y,.6,{r:160,c:C_.red});fxA('ring',x,y,.7,{r:220,c:C_.red,l:2});FX.ab=.03;shake(9);snd('open',.8);call(n>1?n+' champions':'A champion','red')},
  pour(x,y){fxA('lamp',x,y,.25,{r:100,c:C_.red,a:1,f:24});sparks(x,y,12,4,C_.red,180)},fade(x,y,a,g){fxA('curtain',x,y,.4,{a,c:GCOL.red})},
  forge(x,y,k){FX.flash=max(FX.flash,.5);FX.slow=.9;for(let i=0;i<3;i++)fxA('ring',x,y,.7+i*.25,{r:150+i*90,c:i%2?C_.gold:C_.ice,l:1.6});fxA('pillar',x,y,1.2,{r:40,h:320,c:C_.gold});sparks(x,y,14,40,C_.gold,420,{s:8});snd('forge',.95);call(WEAP[k].ev.n,'gold',WEAP[k].ev.d,1);shake(10);vib(60)},
  boom(x,y,r,w){const foe=w==='foe',c=w==='well'?C_.vio:C_.fire,n=evN++>22;fxA('lamp',x,y,.28,{r:r*2.6,c,a:1.6,f:r*.95,fa:1});fxA('ring',x,y,.34,{r:r*1.12,c,a:.9});if(!n){sparks(x,y,10,8,C_.hot,r*4.4);puffs(x,y,4,r*1.5,r*.5,C_.smoke,.5,.9)}decal('crack',x,y,r*.75,C_.dark,.66,16,1.6);snd('boom',min(.6,.24+r*.0036),1.18-r*.0026+R_()*.1);if(r>50)shake(r*.045)},
  wave(x,y,r,g){const c=g?GCOL[g.k]:C_.blue;fxA('ring',x,y,.4,{r:r*1.08,c,l:1.2});fxA('ring',x,y,.3,{r:r*.8,c,a:.5,p:'thin'});snd('pulse',.42,.95+R_()*.1);shake(1.6)},
  hole(x,y,r){snd('well',.45);fxA('ring',x,y,.4,{r,c:C_.vio,l:1})},burst(x,y,r){fxA('flare',x,y,.4,{r:r*1.2,c:C_.vio});fxA('ring',x,y,.45,{r:r*1.5,c:C_.vio,l:2});sparks(x,y,12,16,C_.vio,360);snd('burst',.6);shake(4)},
  zap(x,y,x2,y2){const j=[];const l=hypot(x2-x,y2-y),n=min(5,1+(l/40|0));for(let i=0;i<n;i++)j.push((R_()-.5)*l*.24,(R_()-.5)*l*.24);fxA('zap',x,y,.17,{x2,y2,j,c:[.6,.82,1]});if(evN++<20){sparks(x2,y2,12,2,C_.ice,150);snd('zap',.2,.9+R_()*.3)}},
  beam(x,y,a,L,show){fxA('beam',x,y,show?.24:.1,{x2:x+cos(a)*L,y2:y+sin(a)*L,w:show?20:12,c:C_.vio});if(show)shake(1.4)},
  splint(x,y,r){fxA('ring',x,y,.3,{r,c:C_.ice});for(let i=0;i<9;i++){const a=R_()*TAU;pt('shard',2,x,y,10,cos(a)*200,sin(a)*200,90,.4,5,2,C_.ice,1,300,1,0,R_()*6,14)}snd('ice',.3,.9+R_()*.3)},
  gas(x,y,r){puffs(x,y,4,50,r*.55,C_.green,.26,.9)},lay(){snd('lay',.22,.9+R_()*.2)},
  spit(x,y,b){snd('spit',b?.45:.2,.9+R_()*.2)},splat(x,y){sparks(x,y,10,6,C_.fire,150)},aim(x,y,b){snd('aim',b?.6:.24,b?.7:1)},charge(x,y){snd('charge',.8);shake(6)},stomp(x,y){fxA('ring',x,y,.5,{r:170,c:C_.red,l:1.6});puffs(x,y,10,160,30,C_.smoke,.5,1);snd('stomp',.8);shake(9)},
  stun(x,y){fxA('flare',x,y,.5,{r:170,c:C_.blue});sparks(x,y,40,30,C_.blue,380);snd('stun',.8);call('Stunned','gold','It takes more than half again as much.',1);shake(10);FX.stop=.09;vib(50)},beams(x,y){snd('aim',.6,.6)},horn(){snd('horn',.6)},
  boss(x,y,k){FX.boss=k;UI.arrive&&UI.arrive(k);snd('boss',1);shake(8);tune()},
  bossdown(x,y,k){FX.flash=max(FX.flash,.7);FX.slow=1.5;FX.stop=.12;for(let i=0;i<4;i++)fxA('ring',x,y,.8+i*.3,{r:200+i*130,c:i%2?C_.fire:C_.gold,l:2});fxA('pillar',x,y,1.6,{r:70,h:420,c:C_.fire});sparks(x,y,30,60,C_.fire,520,{s:9});chunks(x,y,34,360,C_.dark);puffs(x,y,18,160,60,C_.smoke,.6,1.8);decal('crack',x,y,130,C_.dark,.8,40,5);snd('bossdown',1);shake(16);call(FOES[k].n+' falls','gold','',1);vib(120);tune()},
  champ(x,y,e){snd('champ',.55);call(TWISTS[e.tw[0]].n+' '+FOES[FK[e.k]].n,'gold')},ring(x,y,r){snd('horn',.7);call('They close in','red')},
  storm(x,y,a){snd('wind',.8);call('Dust storm','gold','It pushes everybody the same way.')},calm(){},crack(){snd('rumble',.35)},
  hurt(x,y,d,fx,fy){FX.hurt=max(FX.hurt,min(1,.3+d/S.p.max*2.4));FX.ab=max(FX.ab,.012);num(x,y-14,d,C_.red,20,.7);sparks(x,y,12,6,C_.red,200);shake(min(9,3+d*.2));snd('hurt',.5,.92+R_()*.16);vib(18)},
  dead(x,y){FX.flash=.6;FX.slow=2.4;FX.stop=.2;for(let i=0;i<3;i++)fxA('ring',x,y,.9+i*.3,{r:140+i*110,c:RCOL[S.ride],l:2});sparks(x,y,14,60,C_.fire,420,{s:8});chunks(x,y,30,280,C_.dark);puffs(x,y,16,120,46,C_.smoke,.6,1.8);snd('dead',1);shake(16);vib(200)},
  heal(x,y,v){if(v>=4){num(x,y-20,'+'+round(v),C_.mint,20,.9)}},fix(x,y){fxA('ring',S.p.x,S.p.y,.6,{r:90,c:C_.mint,l:1.4});sparks(S.p.x,S.p.y,10,14,C_.mint,150);snd('fix',.6)},
  mag(x,y){fxA('ring',S.p.x,S.p.y,.8,{r:420,c:C_.blue,p:'thin',l:1});snd('mag',.6)},bomb(x,y){FX.flash=max(FX.flash,.5);fxA('ring',x,y,.7,{r:350,c:C_.gold,l:2.4});fxA('flare',x,y,.5,{r:240,c:C_.gold});shake(13);snd('bossdown',.6,1.3);vib(60)},
  cache(x,y){fxA('pillar',x,y,.8,{r:30,h:220,c:C_.gold});sparks(x,y,12,24,C_.gold,260);snd('cache',.7)},core(x,y){fxA('pillar',x,y,1.1,{r:44,h:320,c:C_.ice});for(let i=0;i<3;i++)fxA('ring',x,y,.6+i*.2,{r:120+i*70,c:C_.ice,l:1.6});snd('forge',.7,1.2)},
  skin(x,y){FX.flash=.7;call('Second skin','gold','',1);snd('shatter',.9)},won(){FX.flash=.6;snd('win',.9);tune()},stay(){snd('open',.7);tune()},
};
function events(){evN=0;const L=S.ev;for(let i=0;i<L.length;i++){const e=L[i],f=EV[e[0]];if(f)f(e[1],e[2],e[3],e[4],e[5])}L.length=0}
function fxStep(dt){FX.t+=dt;FX.ed+=dt;FX.t2=FX.ed>1/50;if(FX.t2)FX.ed=0;const q=(k,v)=>{FX[k]=max(0,FX[k]-v*dt)};q('flash',2.2);q('hurt',2.4);q('ab',.045);if((FX.gemT-=dt)<0)FX.gemP=0;if((FX.comboT-=dt)<0)FX.combo=0;ptMove(dt);for(let i=FX.D.length-1;i>=0;i--){const d=FX.D[i];d.t+=dt;if(d.t>d.T)FX.D.splice(i,1)}}
function fxClear(){pc=0;FX.L.length=FX.N.length=FX.D.length=0;FX.flash=FX.hurt=FX.ab=FX.slow=FX.stop=FX.combo=0;FX.storm=0;CAM.sh=0}
const vib=ms=>{if(SET.vib&&typeof navigator!=='undefined'&&navigator.vibrate)try{navigator.vibrate(ms)}catch(e){}};
