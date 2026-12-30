// ---------- who comes when ----------
// lines: who, from when to when (seconds), how many a minute at the start and at the end, how they come
const LINES=[
  ['husk',0,75,34,104,'edge'],['husk',75,205,108,180,'edge'],['husk',212,400,185,285,'edge'],['husk',408,1e9,310,520,'edge'],
  ['skit',38,200,18,52,'pack'],['skit',220,395,62,112,'pack'],['skit',420,1e9,105,210,'pack'],
  ['brute',95,200,3,10,'edge'],['brute',220,400,14,32,'edge'],['brute',412,1e9,28,60,'edge'],
  ['spit',135,200,7,14,'edge'],['spit',230,400,13,22,'edge'],['spit',420,1e9,17,28,'edge'],
  ['gnaw',115,1e9,4,16,'edge'],
  ['wisp',160,205,34,50,'wave'],['wisp',280,360,50,84,'wave'],['wisp',440,1e9,56,130,'wave'],
  ['lanc',240,400,6,14,'edge'],['lanc',418,1e9,14,30,'edge'],
  ['brood',300,400,10,22,'edge'],['brood',430,1e9,18,40,'edge'],
  ['ward',335,400,4,7,'edge'],['ward',445,1e9,6,12,'edge'],
];
const champPool=()=>{const t=S.t,L=['husk','skit'];if(t>95)L.push('brute');if(t>140)L.push('spit');if(t>250)L.push('lanc');if(t>310)L.push('brood','gnaw');return t>200?L.slice(1):L};
const BOSST=[200,400,600],bossT=i=>BOSST[i]*(S.dp>=5?.8:1);
function director(dt){const D=S.dir,t=late(),load=S.E.length/MAXE,calm=S.boss?.45:S.t-(S.pace.boss||-99)<9?.25:1;
  for(let i=0;i<LINES.length;i++){const L=LINES[i];if(t<L[1]||t>=L[2])continue;const f=min(1,(t-L[1])/(min(L[2],L[1]+240)-L[1])),per=lerp(L[3],L[4],f)/60*calm*(S.dp>=1?1.1:1)*(S.stay?1.25:1)*(1-.35*S.ease*max(0,1-t/240));
    D[i]=(D[i]??rnd())+per*dt;const pk=L[5]==='pack'?6+(t/120|0):L[5]==='wave'?7:1;
    if(D[i]>=pk){D[i]-=pk;if(load>.94){D[i]=0;continue}
      if(L[5]==='edge'){const q=edge(rnd()<.4);spawn(L[0],q[0],q[1])}
      else{const q=edge(rnd()<.55),n=pk;for(let j=0;j<n;j++){const sd=L[5]==='wave'?(j-(n-1)/2)*30:rr(-46,46),dp=L[5]==='wave'?abs(j-(n-1)/2)*12:rr(0,70);spawn(L[0],q[0]+cos(q[2])*dp-sin(q[2])*sd,q[1]+sin(q[2])*dp+cos(q[2])*sd)}}}}
  // never an empty field
  if(S.E.length<8+min(22,t/9)&&!S.boss&&calm===1){const q=edge(rnd()<.5);spawn(t>300&&rnd()<.3?'skit':'husk',q[0],q[1])}
  // a ring closes around you every two minutes
  if(t>=(D.ring??105)&&!S.boss){D.ring=t+118;const n=30+min(22,t/16|0),R=max(S.vx,min(S.vy,330))+40;ev('ring',S.p.x,S.p.y,R);for(let i=0;i<n;i++){const a=i/n*TAU;spawn(t>420?'skit':'husk',S.p.x+cos(a)*R,S.p.y+sin(a)*R)}}
  // a champion alone, with a cache on its back
  if(t>=(D.champ??62)){D.champ=t+(S.boss?30:70);if(!S.boss){const q=edge(1),e=spawn(rp(champPool()),q[0],q[1],1);if(e)ev('champ',e.x,e.y,e)}}
  // the bosses
  if(!S.boss&&S.bosses<3&&S.t>=bossT(S.bosses))bossIn(['ram','loom','keep'][S.bosses]);
  else if(!S.boss&&S.stay&&S.t>=(D.more??(D.more=S.stay+90))){D.more=S.t+120;const e=bossIn(rp(['ram','loom','keep']));e.hp=e.max*=1+(S.t-S.stay)/140}
  // red gates: optional, never closer than the edge of what you see
  S.redT-=dt;if(S.redT<=0&&!S.boss){S.redT=rr(58,72);const q=edge(1);redGate(lerp(S.p.x,q[0],.92),lerp(S.p.y,q[1],.92))}
  // a crate now and then: what is in it can be seen
  S.crateT-=dt;if(S.crateT<=0){S.crateT=rr(30,42);const q=edge(rnd()<.6),r=rnd(),low=S.p.hp<S.p.max*.5,old=S.X.filter(x=>x.k==='fix'||x.k==='mag'||x.k==='bomb');if(old.length>2)S.X.splice(S.X.indexOf(old[0]),1);drop(low?(r<.8?'fix':'bomb'):r<.5?'fix':r<.8?'mag':'bomb',lerp(S.p.x,q[0],.85),lerp(S.p.y,q[1],.85),1)}
  hazard(dt)}
// the one thing that is different about each world
function hazard(dt){const p=S.p,h=WORLDS[S.world].haz;if(h==='storm'){S.windT-=dt;if(S.wind){if(S.windT<=0){S.wind=null;S.windT=rr(42,60);ev('calm',p.x,p.y)}}else if(S.windT<=0){const a=rnd()*TAU;S.wind={x:cos(a),y:sin(a),a};S.windT=13;ev('storm',p.x,p.y,a)}}
  else if(h==='vents'){S.ventT-=dt;if(S.ventT<=0){S.ventT=rr(5,8);const n=2+min(4,S.t/140|0);for(let i=0;i<n;i++){const l=i?rr(60,240):0,a=rnd()*TAU,T=1.25+i*.12;S.Z.push({k:'boom',x:p.x+p.vx*.8+cos(a)*l,y:p.y+p.vy*.8+sin(a)*l,r:60,t:T,T,d:20,vent:1,foe:1})}ev('crack',p.x,p.y)}}}
