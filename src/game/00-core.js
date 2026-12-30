// Gate Rush. The files in src/game are joined in name order into one script inside one function (opened here, closed in 99-end.js): one scope, so order matters for top-level consts.
// 00 to 09: the rules, which know nothing about the screen and also run in tools/sim.js. 10 and up: what is seen and heard.
(()=>{
'use strict';
/*@@BUILD@@*/
const DOM=typeof document!=='undefined'&&!!document.createElement,$=id=>DOM?document.getElementById(id):null;
const TAU=Math.PI*2,{abs,min,max,sin,cos,atan2,sqrt,floor,ceil,round,hypot,exp,PI}=Math,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const angD=(a,b)=>{let d=(b-a)%TAU;if(d>PI)d-=TAU;if(d<-PI)d+=TAU;return d};
// random numbers of a run come from its own seed, so a daily run is the same for everybody and the sim repeats itself
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
// ---------- what lasts: kept twice in the browser (more copies: 80-vault.js) ----------
const KM='gaterush-s1',KS='gaterush-s1-set';
const freshMeta=()=>({scrap:0,runs:0,kills:0,best:{},won:{},depth:{},res:{},own:{bolt:1,rivet:1},ride:'bolt',world:'flats',dp:0,feats:{},pb:{},wr:{},fk:{},tips:{},gh:{},hist:[],daily:null,news:0,born:Date.now()});
let META=freshMeta(),SET={mus:.55,sfx:.75,shake:1,flash:1,nums:1,q:'auto',vib:1,fps:0,hand:0};
const readKey=k=>{try{const m=JSON.parse(localStorage.getItem(k)||'null');return m&&typeof m==='object'?m:null}catch(e){return null}};
{const m=readKey(KM)||readKey(KM+'-b');if(m)META=Object.assign(META,m);const s=readKey(KS);if(s)Object.assign(SET,s)}
const saveSet=()=>{try{localStorage.setItem(KS,JSON.stringify(SET))}catch(e){}};
const keepB=()=>{try{localStorage.setItem(KM+'-b',JSON.stringify(META))}catch(e){}};
const saveMeta=()=>{META.t=Date.now();try{const s=JSON.stringify(META);localStorage.setItem(KM,s);toVault('game',s)}catch(e){}};
const rank=id=>META.res[id]||0;
