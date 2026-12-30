// ---------- one step of the rules ----------
// inp: {x,y} where the thumb pulls (length up to 1), plant: 1 when it has tapped
function step(dt,inp){if(!S||S.mode!=='run')return;S.fr=(S.fr||0)+1;S.t+=dt;const p=S.p,I=inp||{x:0,y:0};let ix=I.x||0,iy=I.y||0;const il=hypot(ix,iy);if(il>1){ix/=il;iy/=il}
  if(p.inv>0)p.inv-=dt;if(p.hurtT>0)p.hurtT-=dt;if(S.s.nano)heal(S.s.nano*dt);
  if(I.plant){I.plant=0;if(plant(I.px,I.py))I.px=I.py=null}
  // driving
  if(p.rush>0){p.rush-=dt;if(il>.2)p.ra+=clamp(angD(p.ra,atan2(iy,ix)),-3.6*dt,3.6*dt);const v=max(390,S.s.sp*2.5);p.vx=cos(p.ra)*v;p.vy=sin(p.ra)*v;p.a=p.ra;
    if(p.rush<=0){p.inv=.45;S.jet=S.t+4;ev('rushend',p.x,p.y);if(p.echo){p.echo=0;const own=S.G.filter(g=>g.own);if(own.length>=S.gmax)shatter(own[0],1);addGate(p.x-cos(p.ra)*70,p.y-sin(p.ra)*70,p.ra+PI/2)}}}
  else{const f=1-exp(-(S.world==='cryo'?2.6:13)*dt),v=S.s.sp;p.vx+=(ix*v-p.vx)*f;p.vy+=(iy*v-p.vy)*f;if(il>.12)p.a+=angD(p.a,atan2(iy,ix))*min(1,12*dt)}
  p.still=il<.1&&p.rush<=0?p.still+dt:0;const ox=p.x,oy=p.y,w=S.wind;p.x+=(p.vx+(w&&p.rush<=0?w.x*34:0))*dt;p.y+=(p.vy+(w&&p.rush<=0?w.y*34:0))*dt;
  if(S.G.length)gateYou(ox,oy);
  director(dt);gates(dt);foes(dt);grid();arms(dt);shots(dt);theirShots(dt);places(dt);pickups(dt);
  const m=S.t/30|0;if(S.hs[m]==null)S.hs[m]=S.lvl; // how you stood every half minute, for the race against your best run
  if(S.mode==='run')queue()}
