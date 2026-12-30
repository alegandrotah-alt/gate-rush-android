// ---------- growing: what you may choose, and what a choice does ----------
// a card: {k:'w'|'m'|'c'|'x', id, l: the level it leads to}
const owned=(k,id)=>k==='w'?(hasW(id)||{l:0}).l:k==='m'?S.m[id]||0:0;
const wText=(id,l)=>{const D=WEAP[id];if(l<=1)return D.d;const u=D.u[l-2]||{};return Object.keys(u).map(q=>WTX[q](u[q],id,l)).filter(Boolean).join(', ')};
const mText=(id,l)=>{const M=MODS[id],v=M.raw?+(M.v*l).toFixed(2):round(M.v*l*100);return M.d(v)};
// everything that could come up now
function pool(){const L=[],nw=S.w.length,nm=Object.keys(S.m).length;
  for(const w of S.w)if(w.l<WMAX&&!w.ev)L.push({k:'w',id:w.k,l:w.l+1,p:w.l>=6?2.4:1.9});
  for(const id in S.m)if(S.m[id]<mMax(id))L.push({k:'m',id,l:S.m[id]+1,p:1.35});
  if(nw<WSLOT)for(const id of WK)if(!hasW(id)&&!S.out['x'+id])L.push({k:'w',id,l:1,p:nw<2?1.6:nw<4?.8:.5});
  if(nm<MSLOT)for(const id of MK)if(!S.m[id]&&!S.out['x'+id]){
      // the module that makes one of your weapons into something else comes up more often
      const need=S.w.some(w=>WEAP[w.k].ev.m===id);L.push({k:'m',id,l:1,p:need?1.5:.62})}
  return L}
function deal(n,L){const out=[];while(out.length<n&&L.length){let t=0;for(const c of L)t+=c.p;let r=S.rc()*t,i=0;while(i<L.length-1&&(r-=L[i].p)>0)i++;out.push(L.splice(i,1)[0])}return out}
const cards=()=>3+rank('pick');
function offer(why){const L=pool();let c;
  if(why==='core'){c=deal(3,CK.filter(k=>!S.c[k]).map(id=>({k:'c',id,l:1,p:1})))}
  // a champion's cache raises something you already have
  else if(why==='cache'){c=deal(3,L.filter(q=>q.l>1));if(c.length<2)c=c.concat(deal(3-c.length,L))}
  else c=deal(cards(),L);
  if(!c.length)c=[{k:'x',id:'fix',l:0},{k:'x',id:'scrap',l:0}];S.mode='pick';S.pick={why,c};ev('offer',S.p.x,S.p.y,why)}
function choose(i){const q=S.pick&&S.pick.c[i];if(!q)return false;if(q.k==='w'){const w=hasW(q.id)||addWeapon(q.id);w.l=q.l}else if(q.k==='m')S.m[q.id]=q.l;else if(q.k==='c'){S.c[q.id]=1;if(q.id==='army')S.gc++}else if(q.id==='fix')heal(S.p.max*.3);else S.scrap+=8;
  (S.took_=S.took_||[]).push(q.k+q.id+q.l);calc();S.pick=null;S.mode='run';S.p.inv=max(S.p.inv,.5);ev('chose',S.p.x,S.p.y,q);queue();return true}
function reroll(){if(!S.pick||S.roll<1||S.pick.why==='core')return false;S.roll--;const w=S.pick.why;S.pick=null;offer(w);return true}
// throws a card out for the rest of the run (only something you don't own yet)
function banish(i){const q=S.pick&&S.pick.c[i];if(!q||S.ban<1||q.l!==1||q.k==='c'||q.k==='x')return false;S.ban--;S.out['x'+q.id]=1;const L=pool().filter(c=>!S.pick.c.some(o=>o.k===c.k&&o.id===c.id));const n=deal(1,L)[0];if(n)S.pick.c[i]=n;else S.pick.c.splice(i,1);if(!S.pick.c.length){S.pick=null;S.mode='run'}return true}
// one choice after the other: cores first, then caches, then levels
function queue(){if(S.mode!=='run')return;if(S.pendK){S.pendK--;offer('core')}else if(S.pendC){S.pendC--;offer('cache')}else if(S.pend){S.pend--;offer('level')}else if(S.pendW){S.pendW=0;S.mode='won';ev('won',S.p.x,S.p.y)}}
// after the Keep has fallen: hold on for more, or go home
function stay(){S.mode='run';S.stay=S.t;S.p.hp=S.p.max;S.p.inv=2;ev('stay',S.p.x,S.p.y);queue()}
