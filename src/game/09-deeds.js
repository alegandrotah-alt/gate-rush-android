// ---------- deeds: each pays once. Some open a ride or a world ----------
// p: how far this run (or all of them) has got, t: what it takes. The best p so far is kept in META.pb, so the hangar can say how near it was
const wonIn=()=>Object.keys(Object.assign({},META.won,S.won?{[S.world]:1}:{})),wonWith=()=>Object.keys(Object.assign({},META.wr,S.won?{[S.ride]:1}:{}));
const FEATS=[
  {id:'rush',n:'Through the light',d:'Rush 10 times in one run',t:10,g:20,r:'zephyr',p:()=>S.out.rush||0},
  {id:'ram',n:'It goes around now',d:'Bring down the Gatebreaker',t:1,g:30,r:'bulwark',p:()=>S.bosses>=1?1:0},
  {id:'lvl',n:'Fifteen',d:'Reach level 15',t:15,g:30,r:'nova',p:()=>S.lvl},
  {id:'k',n:'Crowd work',d:'Slay 1,200 in one run',t:1200,g:30,r:'blight',p:()=>S.kills},
  {id:'evo',n:'Something else',d:'Let a gate change a weapon',t:1,g:40,r:'buzz',p:()=>S.evo},
  {id:'loomF',n:'Unravelled',d:'Bring down the Loom on the Rust Flats',t:1,g:40,w:'cryo',p:()=>S.world==='flats'&&S.bosses>=2?1:0},
  {id:'loomC',n:'Unravelled in the cold',d:'Bring down the Loom on Cryo-9',t:1,g:60,w:'cinder',p:()=>S.world==='cryo'&&S.bosses>=2?1:0},
  {id:'keep',n:'The walls come down',d:'Bring down the Keep',t:1,g:80,p:()=>S.won?1:0},
  {id:'keep3',n:'Nowhere left to stand',d:'Bring down the Keep in all three worlds',t:3,g:200,p:()=>wonIn().length},
  {id:'red',n:'Asked for it',d:'Open 3 red gates in one run',t:3,g:30,p:()=>S.open},
  {id:'champ',n:'Headhunter',d:'Slay 8 champions in one run',t:8,g:30,p:()=>S.champs||0},
  {id:'gates',n:'Gatewright',d:'Plant 25 gates in one run',t:25,g:20,p:()=>S.out.gates||0},
  {id:'thru',n:'Worth twice as much',d:'Send 2,000 shots through your gates in one run',t:2000,g:30,p:()=>S.out.thru||0},
  {id:'stun',n:'Walls work both ways',d:'Stun the Gatebreaker 3 times in one run',t:3,g:40,p:()=>S.out.stun||0},
  {id:'clean',n:'Not a scratch',d:'Go 90 seconds without being hit',t:90,g:30,p:()=>max(S.clean||0,S.t-(S.lh||0))},
  {id:'evo3',n:'Nothing left as it was',d:'Let gates change 3 weapons in one run',t:3,g:80,p:()=>S.evo},
  {id:'stay',n:'Not done yet',d:'Stay 3 minutes after the Keep has fallen',t:180,g:100,p:()=>S.stay?S.t-S.stay:0},
  {id:'dp1',n:'Deeper',d:'Bring down the Keep at depth 1',t:1,g:80,p:()=>S.won&&S.dp>=1?1:0},
  {id:'dp3',n:'Much deeper',d:'Bring down the Keep at depth 3',t:1,g:160,p:()=>S.won&&S.dp>=3?1:0},
  {id:'dp5',n:'The bottom',d:'Bring down the Keep at depth 5',t:1,g:320,p:()=>S.won&&S.dp>=5?1:0},
  {id:'rides',n:'Seven keys',d:'Bring down the Keep with every ride',t:7,g:300,p:()=>wonWith().length},
  {id:'all',n:'There is always one more',d:'Slay 25,000 in all',t:25000,g:80,p:()=>META.kills+S.kills},
];
const featFor=(k,id)=>FEATS.find(f=>f[k]===id);
// looks at the run: gives back what has just been done, and pays for it
function feats(){const L=[];for(const f of FEATS){if(META.feats[f.id])continue;const v=f.p();if(v>(META.pb[f.id]||0))META.pb[f.id]=floor(v);if(v>=f.t){META.feats[f.id]=1;META.scrap+=f.g;if(f.r)META.own[f.r]=1;L.push(f);(S.fresh=S.fresh||[]).push(f)}}return L}
const openWorld=w=>!needWorld[w]||!!META.feats[featFor('w',w).id];
// ---------- tonight's run: worked out from the date alone, so it is the same for everybody ----------
const dayNo=()=>floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5);
const dailyOf=d=>{const r=rng(d*7919+13);r();return{daily:d,ride:RK[r()*RK.length|0],world:WLK[r()*WLK.length|0],dp:[0,0,1,1,2][r()*5|0],seed:d*104729|0}};
// ---------- a run written down small: what you own and how far you are. Who stood on the field comes anew ----------
function snap(){if(!S||S.demo||S.done||S.mode==='dead')return null;const p=S.p,w=S.pick&&S.pick.why;return{v:1,ride:S.ride,world:S.world,dp:S.dp,daily:S.daily,seed:S.seed,ease:S.ease,t:+S.t.toFixed(1),lvl:S.lvl,xp:+S.xp.toFixed(1),kills:S.kills,scrap:S.scrap,by:S.by,out:S.out,fk:S.fk,w:S.w.map(q=>[q.k,q.l,q.ev]),m:S.m,c:S.c,gc:S.gc,roll:S.roll,ban:S.ban,bosses:S.bosses,won:S.won,stay:S.stay,evo:S.evo,open:S.open,champs:S.champs||0,hs:S.hs,clean:S.clean||0,lh:S.lh||0,hp:+(p.hp/p.max).toFixed(3),skin:p.skin,
    pend:S.pend+(w==='level'?1:0),pendC:(S.pendC||0)+(w==='cache'?1:0),pendK:(S.pendK||0)+(w==='core'?1:0),pendW:S.mode==='won'||S.pendW?1:0,boss:S.boss?[FK[S.boss.k],+(S.boss.hp/S.boss.max).toFixed(3)]:null,ring:S.dir.ring,champ:S.dir.champ,more:S.dir.more,redT:S.redT}}
function unsnap(q){newRun({ride:q.ride,world:q.world,dp:q.dp,daily:q.daily,ease:q.ease,seed:(q.seed+round(q.t*7))|0});S.seed=q.seed;for(const k of['t','lvl','xp','kills','scrap','by','out','m','c','gc','roll','ban','bosses','won','stay','evo','open','champs','hs','clean','lh','pend','pendC','pendK','pendW','redT'])if(q[k]!=null)S[k]=q[k];S.fk=q.fk||{};
  S.w.length=0;for(const[k,l,e]of q.w)if(WEAP[k]){const w=addWeapon(k);w.l=min(WMAX,l);w.ev=e?1:0}if(!S.w.length)addWeapon(RIDES[S.ride].w);S.need=xpNeed(S.lvl);S.dir.ring=q.ring;S.dir.champ=q.champ;S.dir.more=q.more;S.pace.boss=S.t;calc();S.p.hp=max(1,round(S.p.max*clamp(q.hp,.05,1)));S.p.skin=q.skin;S.p.inv=2.5;grid();
  if(q.boss&&FOES[q.boss[0]]){const e=bossIn(q.boss[0]);e.hp=max(1,e.max*q.boss[1])}return S}
// what a run is worth in the workshop
const payOf=q=>round(q.scrap*(1+rank('luck')*.08)*(1+q.dp*DPAY)+(q.won?60:0)+q.kills/40);
