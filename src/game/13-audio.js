// ---------- sound ----------
// Every effect is worked out here once, right after the start, as a short sample (the same kitchen as in Dreadgraft): engines, light, steel, throats and horns. Music comes from www/gr/music.
const AU={ctx:null,buf:{},raw:{},on:false,playing:0},mix=lerp;
const SR=32000;
function smp(sec,fn){const n=Math.floor(sec*SR),a=new Float32Array(n);fn(a,n);let m=0;for(let i=0;i<n;i++)m=Math.max(m,Math.abs(a[i]));const k=m?.9/m:1,e=Math.min(200,n>>3);for(let i=0;i<n;i++)a[i]*=k*(i>n-e?(n-i)/e:1);return a}
let nzs=9;const nz=()=>{nzs=nzs*16807%2147483647;return nzs/1073741824-1};
// building blocks: add a gliding tone, filtered noise, a struck bar
const tone=(a,t0,d,f0,f1,v,o={})=>{let p=0;const s=Math.floor(t0*SR),n=Math.floor(d*SR);for(let i=0;i<n&&s+i<a.length;i++){const u=i/n,f=o.exp?f0*Math.pow(f1/f0,u):mix(f0,f1,u);p+=f/SR*6.2832;const e=Math.min(1,i/(o.at||60))*Math.pow(1-u,o.dec||2);a[s+i]+=Math.sin(p+(o.fm?Math.sin(p*o.fmr)*o.fm*e:0))*v*e}};
const hiss=(a,t0,d,f0,f1,q,v,o={})=>{let l=0,b=0;const s=Math.floor(t0*SR),n=Math.floor(d*SR);for(let i=0;i<n&&s+i<a.length;i++){const u=i/n,f=mix(f0,f1,u),g=2*Math.sin(3.1416*Math.min(.24,f/SR));l+=g*b;const h=nz()-l-q*b;b+=g*h;const e=Math.min(1,i/(o.at||40))*Math.pow(1-u,o.dec||2);a[s+i]+=(o.lp?l:b)*v*e}};
// struck iron, a bell, a throat, horns from far off, rubble
const rod=(a,t0,f,d,v)=>{tone(a,t0,d,f,f,v,{dec:3});tone(a,t0,d*.5,f*2.76,f*2.75,v*.40,{dec:4});tone(a,t0,d*.2,f*5.40,f*5.38,v*.20,{dec:4})};
const iron=(a,t0,f,d,v)=>{for(const[r,g,k]of[[1,1,1],[1.71,.8,.8],[2.43,.7,.62],[3.19,.55,.5],[4.52,.4,.36],[6.1,.3,.24]])tone(a,t0,d*k,f*r,f*r*.996,v*g*.5,{at:4,dec:3.2});hiss(a,t0,.02,5200,2400,.6,v*.6,{at:2})};
const bell=(a,t0,f,d,v)=>{for(const[r,g,k]of[[.5,.6,1],[1,1,.8],[1.183,.55,.6],[1.506,.35,.45],[2,.45,.4],[2.66,.22,.25],[3.01,.15,.2]])tone(a,t0,d*k,f*r,f*r,v*g*.6,{at:10,dec:2.6})};
const growl=(a,t0,d,f0,f1,v,o={})=>{let p=0,l=0,b=0,l2=0,b2=0;const s=Math.floor(t0*SR),n=Math.floor(d*SR),am=o.am||31,F=o.f||620,Q=o.q||.35;for(let i=0;i<n&&s+i<a.length;i++){const u=i/n,f=f0*Math.pow(f1/f0,u)*(1+.05*Math.sin(i/SR*2*Math.PI*7.3));p+=f/SR;const x=(2*(p%1)-1)+(2*((p*1.013)%1)-1)*.7+nz()*(o.n??.5),m=.55+.45*Math.sin(i/SR*2*Math.PI*(am+9*u)),g=2*Math.sin(Math.PI*F*(1+.5*Math.sin(u*3.1))/SR);l+=g*b;b+=g*(x-l-Q*b);const g2=2*Math.sin(Math.PI*F*2.7/SR);l2+=g2*b2;b2+=g2*(x-l2-.5*b2);const e=Math.min(1,i/(o.at||900))*Math.min(1,(1-u)*(o.r||3));a[s+i]+=Math.tanh((b*1.3+b2*.5+l*.35)*1.6)*m*v*e}};
let HORN=null;const hornTable=()=>[.85,2.0].map(c=>{const N=2048,t=new Float32Array(N+1);for(let k=1;k<15;k++)for(let i=0;i<=N;i++)t[i]+=Math.sin(6.2832*k*i/N+k)/Math.pow(k,1.9-c*.55);return t}); // one turn of a dull horn and of a bright one
const horn_=(a,t0,f,d,v)=>{const s=Math.floor(t0*SR),n=Math.floor(d*SR),[A,B]=HORN=HORN||hornTable();let p=0,q=.3;for(let i=0;i<n&&s+i<a.length;i++){const u=i/n,t=i/SR,e=Math.min(1,t/.09)*Math.min(1,(1-u)*2.6),w=f*(1-.012*Math.exp(-t/.05))/SR;p=(p+w*1.002)%1;q=(q+w*.997)%1;const x=p*2048|0,z=q*2048|0,b=e*e;a[s+i]+=Math.tanh(((A[x]+A[z])*(1-b)+(B[x]+B[z])*b)*.55)*e*v}};
const boom=(a,t0,d,f0,f1,v)=>{const s=Math.floor(t0*SR),n=Math.floor(d*SR);let p=0,l=0;for(let i=0;i<n&&s+i<a.length;i++){const t=i/SR,f=f1+(f0-f1)*Math.exp(-t/.045);p+=f/SR*6.2832;l+=.09*(nz()-l);const e=Math.min(1,i/14)*Math.pow(1-i/n,2.2);a[s+i]+=Math.tanh((Math.sin(p)*1.7+.5*Math.sin(p*2)+l*2.2*Math.exp(-t/.06)))*v*e}};
const rubble=(a,t0,d,n,v)=>{for(let i=0;i<n;i++){const t=t0+d*Math.pow(Math.abs(nz()),1.5),f=300+Math.abs(nz())*1500;hiss(a,t,.018+.03*Math.abs(nz()),f*1.6,f*.6,.45,v*(.3+.7*Math.abs(nz())),{at:3});tone(a,t,.03,f*.5,f*.3,v*.5,{at:4,dec:3})}};
const glass=(a,t0,d,n,v)=>{for(let i=0;i<n;i++){const t=t0+d*Math.pow(Math.abs(nz()),1.7),f=1700+Math.abs(nz())*4800;tone(a,t,.05+.15*Math.abs(nz()),f,f*.985,v*(1-(t-t0)/(d*1.3)),{at:4,dec:4})}};
const zap=(a,t0,d,v)=>{for(let t=0;t<d;t+=.017+.02*Math.abs(nz()))hiss(a,t0+t,.012+.014*Math.abs(nz()),5600-3000*t/d,1800,.32,v,{at:2});tone(a,t0,d,2100,170,v*.45,{exp:1,fm:3,fmr:1.41})};

const SND={
 bolt:()=>smp(.13,a=>{tone(a,0,.11,1500,320,.8,{exp:1,at:6,dec:2.6,fm:1.2,fmr:1.5});hiss(a,0,.05,6200,2400,.5,.55,{at:3})}),
 launch:()=>smp(.42,a=>{hiss(a,0,.38,700,3600,.5,.9,{at:500,dec:1.6});tone(a,0,.24,180,90,.5,{exp:1,at:80})}),
 thump:()=>smp(.40,a=>{boom(a,0,.34,230,62,1.1);hiss(a,0,.06,2600,500,.5,.7,{at:4});iron(a,.01,240,.14,.22)}),
 lance:()=>smp(.50,a=>{tone(a,0,.42,620,160,.9,{exp:1,at:10,dec:1.8,fm:4,fmr:2.01});hiss(a,0,.30,7000,1800,.45,.6,{at:6});tone(a,0,.36,1240,330,.35,{exp:1,at:10,dec:2.4})}),
 flak:()=>smp(.36,a=>{boom(a,0,.28,300,70,1.1);hiss(a,0,.14,4600,700,.4,1,{at:3});iron(a,0,330,.10,.25)}),
 lay:()=>smp(.16,a=>{iron(a,0,520,.09,.7);tone(a,.03,.10,1760,1750,.3,{at:10,dec:4})}),
 pulse:()=>smp(.60,a=>{boom(a,0,.5,190,48,1);tone(a,0,.42,110,440,.5,{exp:1,at:300,dec:1.6,fm:1.4,fmr:1.5});hiss(a,0,.36,500,2600,.6,.4,{at:900})}),
 well:()=>smp(.90,a=>{tone(a,0,.86,440,70,.8,{exp:1,at:3000,dec:1,fm:2.4,fmr:1.02});hiss(a,0,.8,3000,300,.6,.35,{at:6000,dec:1})}),
 burst:()=>smp(.90,a=>{boom(a,0,.8,240,40,1.2);zap(a,0,.3,.4);glass(a,.02,.6,20,.25)}),
 tick:()=>smp(.05,a=>{hiss(a,0,.03,4200,1800,.5,.9,{at:2});tone(a,0,.04,880,520,.5,{exp:1,at:4,dec:3})}),
 crit:()=>smp(.16,a=>{iron(a,0,740,.13,.8);hiss(a,0,.04,6200,2600,.5,.6,{at:2})}),
 pop:()=>smp(.22,a=>{hiss(a,0,.10,2600,420,.4,1,{at:4});boom(a,0,.18,260,74,.7);for(let i=0;i<4;i++)hiss(a,.02+Math.abs(nz())*.10,.02,1800,700,.5,.4,{at:3})}),
 crush:()=>smp(.62,a=>{boom(a,0,.5,200,42,1.1);iron(a,0,140,.40,.40);rubble(a,.02,.34,14,.40);growl(a,0,.30,120,54,.5,{f:520,at:100})}),
 gem:()=>smp(.16,a=>{tone(a,0,.15,1319,1312,.8,{at:8,dec:3});tone(a,0,.10,2637,2630,.30,{at:6,dec:4})}),
 level:()=>smp(1.1,a=>{for(const[t,f]of[[0,392],[.07,523],[.14,659],[.21,784]]){tone(a,t,.7,f,f*1.002,.45,{at:60,dec:2,fm:.8,fmr:2});tone(a,t,.4,f*2,f*2,.16,{at:60,dec:3})}hiss(a,0,.5,1800,6000,.7,.16,{at:4000})}),
 chose:()=>smp(.50,a=>{iron(a,0,392,.30,.5);tone(a,0,.40,784,790,.5,{at:20,dec:2.4,fm:.8,fmr:1.5});boom(a,0,.22,200,70,.6)}),
 press:()=>smp(.11,a=>{tone(a,0,.05,1650,1500,.35,{at:3,dec:5});tone(a,0,.10,190,90,1,{exp:1,at:8,dec:3});hiss(a,0,.018,4200,1800,.6,.5,{at:2})}),
 no:()=>smp(.26,a=>{tone(a,0,.22,196,150,.8,{at:30,dec:2,fm:2,fmr:1.5})}),
 gate:()=>smp(.95,a=>{iron(a,0,196,.40,.7);iron(a,.06,247,.36,.6);tone(a,.04,.85,110,220,.7,{exp:1,at:1600,dec:1.1,fm:3,fmr:2.01});tone(a,.08,.8,440,880,.24,{exp:1,at:3000,dec:1.2,fm:1.4,fmr:1.01});boom(a,0,.3,170,54,.8)}),
 charged:()=>smp(.60,a=>{tone(a,0,.5,587,588,.6,{at:300,dec:2,fm:.6,fmr:2});tone(a,.09,.5,880,882,.5,{at:300,dec:2,fm:.6,fmr:2})}),
 thru:()=>smp(.26,a=>{tone(a,0,.24,1175,1760,.6,{exp:1,at:20,dec:2.6,fm:.8,fmr:1.5});tone(a,0,.14,2349,3520,.22,{exp:1,at:10,dec:3})}),
 pass:()=>smp(.20,a=>{tone(a,0,.18,330,220,.7,{exp:1,at:20,dec:2.4,fm:2.4,fmr:1.41})}),
 gnaw:()=>smp(.26,a=>{for(const t of[0,.08,.15]){iron(a,t,420+300*Math.abs(nz()),.05,.5);hiss(a,t,.03,3600,1200,.4,.7,{at:3})}}),
 shatter:()=>smp(1.3,a=>{boom(a,0,.9,250,40,1.1);hiss(a,0,.35,6200,1200,.45,.9,{at:4});glass(a,0,1.0,46,.42);iron(a,0,165,.5,.35)}),
 rush:()=>smp(1.1,a=>{hiss(a,0,1.0,500,5200,.42,1,{at:1400,dec:1.3});tone(a,0,.9,90,520,.8,{exp:1,at:700,dec:1.2,fm:2.6,fmr:1.01});boom(a,0,.5,230,52,1)}),
 red:()=>smp(1.5,a=>{horn_(a,0,98,1.3,.45);horn_(a,.02,147,1.2,.30);tone(a,0,1.2,196,185,.3,{at:4000,dec:1.2,fm:2,fmr:1.02})}),
 open:()=>smp(1.7,a=>{boom(a,0,1.2,200,34,1.2);growl(a,.05,1.4,110,60,.9,{f:560,at:2400,r:1.8,n:.8});iron(a,0,98,.9,.5)}),
 forge:()=>smp(2.2,a=>{tone(a,0,.55,82,660,.6,{exp:1,at:6000,dec:.7,fm:2.4,fmr:1.5});hiss(a,0,.5,600,6200,.45,.5,{at:12000,dec:.7});boom(a,.46,1.2,240,40,1.2);for(const f of[294,440,587,880])tone(a,.46,1.6,f,f*1.002,.24,{at:80,dec:1.8,fm:.8,fmr:2});iron(a,.46,196,.8,.4);glass(a,.5,1.0,22,.16)}),
 boom:()=>smp(.72,a=>{boom(a,0,.62,220,42,1.2);hiss(a,0,.12,3600,400,.4,.9,{at:3});rubble(a,.05,.40,11,.26)}),
 zap:()=>smp(.20,a=>{zap(a,0,.17,1);hiss(a,0,.03,7000,3000,.4,.6,{at:2})}),
 ice:()=>smp(.42,a=>{glass(a,0,.36,22,.6);hiss(a,0,.05,6000,2600,.5,.5,{at:3})}),
 spit:()=>smp(.28,a=>{hiss(a,0,.20,900,300,.35,1,{lp:1,at:200});tone(a,0,.20,300,120,.5,{exp:1,at:60})}),
 aim:()=>smp(.60,a=>{tone(a,0,.56,220,440,.6,{exp:1,at:2000,dec:.8,fm:1.6,fmr:1.5});tone(a,0,.56,233,466,.4,{exp:1,at:2000,dec:.8})}),
 charge:()=>smp(1.2,a=>{growl(a,0,1.1,120,58,1.1,{f:680,am:28,at:500,r:1.7,n:.9});boom(a,0,.5,150,44,.8);for(let i=0;i<6;i++)boom(a,.12+i*.15,.12,140,60,.5)}),
 stomp:()=>smp(1.0,a=>{boom(a,0,.9,210,36,1.3);iron(a,0,110,.5,.4);rubble(a,.04,.6,20,.32)}),
 stun:()=>smp(1.5,a=>{iron(a,0,147,1.1,.9);iron(a,.005,208,.8,.5);boom(a,0,.7,220,40,1);glass(a,.02,.9,34,.3);zap(a,.05,.5,.4)}),
 champ:()=>smp(1.0,a=>{horn_(a,0,175,.42,.42);horn_(a,.30,233,.66,.42);boom(a,.30,.4,150,50,.6)}),
 horn:()=>smp(1.5,a=>{for(const f of[117,175,233])horn_(a,0,f,1.35,.32);boom(a,0,.7,120,40,.7)}),
 boss:()=>smp(2.6,a=>{for(const[t,f,d]of[[0,98,1.0],[0,147,1.0],[.85,87,1.6],[.85,131,1.6],[.85,175,1.6]])horn_(a,t,f,d,.34);growl(a,.7,1.7,130,48,1,{f:640,am:23,at:3600,r:1.8,n:.8});boom(a,0,.8,140,38,.9);boom(a,.85,1.5,150,30,1.2);iron(a,.85,87,1.2,.4)}),
 bossdown:()=>smp(2.8,a=>{boom(a,0,2.2,260,28,1.4);hiss(a,0,1.2,4600,260,.42,.9,{at:6});rubble(a,.1,1.8,44,.34);iron(a,0,98,1.6,.5);growl(a,0,1.3,120,36,.8,{f:420,at:300});glass(a,.1,1.8,30,.18)}),
 wind:()=>smp(2.6,a=>{hiss(a,0,2.5,300,1300,.45,1,{at:22000,dec:1});hiss(a,.3,2.1,900,2600,.6,.4,{at:22000,dec:1})}),
 rumble:()=>smp(1.0,a=>{boom(a,0,.9,90,44,.9);rubble(a,0,.9,22,.5)}),
 hurt:()=>smp(.36,a=>{boom(a,0,.30,240,60,1.1);hiss(a,0,.06,3400,900,.4,.9,{at:3});iron(a,0,247,.20,.5)}),
 dead:()=>smp(3.0,a=>{boom(a,0,2.4,240,26,1.4);hiss(a,0,1.6,5200,220,.42,1,{at:5});rubble(a,.1,2.0,40,.34);iron(a,0,82,1.8,.6);tone(a,.1,2.4,220,55,.5,{exp:1,at:2000,dec:1.2,fm:2,fmr:1.01})}),
 fix:()=>smp(.80,a=>{for(const[t,f]of[[0,330],[.07,440],[.14,554],[.21,659]])tone(a,t,.5,f,f,.45,{at:500,dec:1.8,fm:.6,fmr:1.003});iron(a,0,494,.16,.3)}),
 mag:()=>smp(.90,a=>{tone(a,0,.8,220,880,.6,{exp:1,at:1200,dec:1.2,fm:2,fmr:1.01});tone(a,0,.8,227,900,.4,{exp:1,at:1200,dec:1.2})}),
 cache:()=>smp(1.1,a=>{iron(a,0,330,.30,.6);iron(a,.10,440,.30,.5);for(const[t,f]of[[.16,659],[.22,880],[.28,1109]])tone(a,t,.7,f,f,.36,{at:40,dec:2,fm:.7,fmr:2})}),
 win:()=>smp(3.4,a=>{boom(a,0,1.0,170,40,.9);for(const[t,f,d]of[[0,147,.6],[0,220,.6],[.5,175,.6],[.5,262,.6],[1.0,196,.6],[1.0,294,.6],[1.5,220,1.8],[1.5,330,1.8],[1.5,440,1.8],[1.5,165,1.8]])horn_(a,t,f,d,.28);boom(a,1.5,1.6,170,32,1)}),
};
// They are worked out in a worker of their own right after the start, so nothing stutters (some take a tenth of a second on a phone).
// Its program is the functions above, written out. Without a worker the page does it itself, one sound at a time.
const soundSrc=()=>`const SR=${SR};let nzs=9,HORN=null;`+Object.entries({mix,smp,nz,tone,hiss,rod,iron,bell,growl,hornTable,horn_,boom,rubble,glass,zap}).map(([k,f])=>`const ${k}=${f};`).join('\n')+`const SND={${Object.entries(SND).map(([k,f])=>k+':'+f).join(',')}};for(const k in SND){const a=SND[k]();postMessage({k,a},[a.buffer])}postMessage({end:1})`;
const toBuf=k=>{const a=AU.raw[k],b=AU.ctx.createBuffer(1,a.length,SR);b.copyToChannel(a,0);AU.buf[k]=b;delete AU.raw[k]},gotSound=(k,a)=>{if(AU.buf[k])return;AU.raw[k]=a;if(AU.ctx)toBuf(k)};
function brew(){if(AU.brewing||!DOM)return;AU.brewing=1;const slow=()=>{const ks=Object.keys(SND).filter(k=>!AU.buf[k]&&!AU.raw[k]),step=()=>{const k=ks.shift();if(!k)return;gotSound(k,SND[k]());setTimeout(step,30)};step()};
  try{const u=URL.createObjectURL(new Blob([soundSrc()],{type:'text/javascript'})),w=new Worker(u);w.onmessage=e=>{const m=e.data;if(m.end){w.terminate();URL.revokeObjectURL(u);return}gotSound(m.k,m.a)};w.onerror=()=>{w.terminate();slow()}}catch(e){slow()}}
function audioOn(){if(!DOM)return;if(!AU.ctx){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=AU.ctx=new C();AU.master=c.createGain();AU.comp=c.createDynamicsCompressor();AU.comp.threshold.value=-12;AU.comp.ratio.value=5;AU.master.connect(AU.comp);AU.comp.connect(c.destination);AU.sfx=c.createGain();AU.sfx.connect(AU.master);AU.mus=c.createGain();AU.mus.connect(AU.master);volumes();
      Object.keys(AU.raw).forEach(toBuf);brew()}catch(e){AU.ctx=null;return}}
  if(AU.ctx.state==='suspended')AU.ctx.resume().catch(()=>{});AU.on=true;if(AU.want)music(AU.want)}
function volumes(){if(!AU.ctx)return;AU.sfx.gain.value=(SET.sfx??.8)*.75;AU.mus.gain.value=(SET.mus??.6)*.8}
// n: which, v: how loud, r: how high. The same one never twice within 35 ms, never more than 16 at once
const LASTS={};
function snd(n,v=1,r=1){if(!AU.ctx||!AU.on||AU.ctx.state!=='running'||!AU.buf[n]||SET.sfx<=0)return;const t=AU.ctx.currentTime;if(LASTS[n]&&t-LASTS[n]<.035||AU.playing>16)return;LASTS[n]=t;const s=AU.ctx.createBufferSource(),g=AU.ctx.createGain();s.buffer=AU.buf[n];s.playbackRate.value=r;g.gain.value=v;s.connect(g);g.connect(AU.sfx);AU.playing++;s.onended=()=>AU.playing--;s.start(t)}
// music: one loop at a time, one fades into the next
function music(name){AU.want=name;if(!DOM||!AU.ctx||!AU.on||!name)return;if(AU.cur&&AU.cur.name===name)return;const c=AU.ctx,fade=(g,v,t)=>{g.gain.cancelScheduledValues(c.currentTime);g.gain.setValueAtTime(g.gain.value,c.currentTime);g.gain.linearRampToValueAtTime(v,c.currentTime+t)};
  const start=b=>{if(AU.want!==name)return;const s=c.createBufferSource(),g=c.createGain(),m=LOOPS[name];s.buffer=b;s.loop=true;if(m){s.loopStart=m.a;s.loopEnd=m.b}g.gain.value=0;s.connect(g);g.connect(AU.mus);s.start();fade(g,1,1.4);if(AU.cur){const o=AU.cur;fade(o.g,0,1.1);setTimeout(()=>{try{o.s.stop()}catch(e){}},1400)}AU.cur={name,s,g}};
  AU.mb=AU.mb||{};if(AU.mb[name]){start(AU.mb[name]);return}fetch('gr/music/'+name+'.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>c.decodeAudioData(b)).then(b=>{for(const k in AU.mb)if(k!==AU.want&&k!=='menu')delete AU.mb[k];AU.mb[name]=b;start(b)}).catch(()=>{})}
// what should be playing now
const tune=()=>music(UI.menu||!S?'menu':S.mode==='won'?'menu':S.boss?'boss':S.world==='flats'?'run1':S.world==='cryo'?'run2':'run3');
