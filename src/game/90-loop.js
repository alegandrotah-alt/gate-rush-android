// ---------- a run begins, goes on, ends ----------
const INP={x:0,y:0,plant:0,px:null,py:null};
function startRun(o){o=o||{};UI.lastRun=o;dropRun();KEPT=null;const e=o.daily||o.dp?0:META.runs===0?1:META.runs===1?.5:0;newRun({ride:o.ride,world:o.world,dp:o.dp,daily:o.daily,seed:o.seed,ease:e});intoRun();if(!o.daily){const g=ghost();if(g)UI.ghM=0}}
function goOn(){const q=KEPT||readRun();if(!q){openMenu();return}UI.lastRun=q.daily?dailyOf(q.daily):{ride:q.ride,world:q.world,dp:q.dp};unsnap(q);KEPT=null;intoRun();pause(1)}
function intoRun(){rideCol(S.ride);UI.menu=0;document.body.classList.remove('menu');PAUSED=0;for(const i of['menu','sheet','pick','pause','end'])$(i).hidden=true;fxClear();CAM.x=S.p.x;CAM.y=S.p.y;CAM.pz=.16;FX.dim=0;UI.last={};UI.kitS='';UI.ghM=S.t/30|0;UI.ftT=0;UI.svT=0;UI.joy=null;INP.x=INP.y=INP.plant=0;INP.px=INP.py=null;$('gIc').innerHTML=ic('gate');document.documentElement.style.setProperty('--gc',GATES[gKind()].col);$('pauseB').innerHTML=ic('pause',2.6);$('bossb').hidden=true;document.body.classList.remove('boss');loadGround(S.world);loadSheet(0);loadSheet(1);view();hudOn();hud();tune();
  const big=()=>{for(let i=ATLAS.boss;i<ATLAS.n;i++)loadSheet(i)};if(S.boss||S.t>120)big();else setTimeout(()=>{if(!UI.menu)big()},6000)}
// how much of the field can be seen: they come from just outside of it
function view(){CAM.cy=.5;CAM.cx=.5;if(UI.menu){const h=document.querySelector('.hp');if(h){const r=h.getBoundingClientRect();CAM.cy=(r.top+r.height*.80)/VW_.h;CAM.cx=(r.left+r.width/2)/VW_.w}}if(!S)return;const z=baseZ()*.93;S.vx=VW_.w/z/2;S.vy=VW_.h/z/KY/2}
// ---------- one picture after the other ----------
const STEP=1/60;let lastT=0,acc=0,cov=0,NOW=0;
const covered=()=>!$('pick').hidden||!$('pause').hidden||!$('end').hidden||!$('sheet').hidden;
function frame(now){requestAnimationFrame(frame);const raw=(now-lastT)/1000;lastT=now;if(document.hidden||!S)return;const dt=min(.05,max(0,raw));NOW=now;
  try{const c=covered(),live=!UI.menu&&!c&&!PAUSED;if(c!==UI.cv){UI.cv=c;document.body.classList.toggle('cov',c)}pace(raw,live);cov=c?cov+dt:0;pad(dt);
    if(FX.dim<1)FX.dim=min(1,FX.dim+dt*1.8);
    if(live&&S.mode==='run'){let k=1;if(FX.stop>0){FX.stop-=dt;k=0}else if(FX.slow>0){FX.slow-=dt;k=.3+.7*clamp(1-FX.slow*1.6,0,1)}
      stick();acc=min(acc+dt*k,.1);let n=0;while(acc>=STEP&&n<6&&S.mode==='run'){step(STEP,INP);acc-=STEP;n++}
      if((UI.ftT+=dt)>.5){UI.ftT=0;ghostTick();teach();for(const f of feats()){if(f.r)call(RIDES[f.r].n+' is yours','gold',f.d);else if(f.w)call(WORLDS[f.w].n+' is open','gold',f.d);else call(f.n,'gold',f.d);snd('cache',.6)}}
      if((UI.svT+=dt)>4){UI.svT=0;saveRun()}}
    // what comes up between two steps
    if(S.mode!=='pick'&&!$('pick').hidden)hidePick();
    if(!UI.menu&&!PAUSED){if(S.mode==='pick'&&$('pick').hidden&&$('sheet').hidden){if((UI.pkW=(UI.pkW||0)+dt)>(FX.slow>0?.5:.12)){UI.pkW=0;UI.joy=null;saveRun();showPick()}}else if(S.mode==='won'&&$('end').hidden){if((UI.pkW=(UI.pkW||0)+dt)>1.8){UI.pkW=0;UI.joy=null;saveRun();showWon()}}else if(S.mode==='dead'&&!S.done){if((UI.pkW=(UI.pkW||0)+dt)>1.7){UI.pkW=0;endRun()}}else UI.pkW=0}
    if(S.mode==='dead'&&FX.slow>0)FX.slow-=dt;
    if(UI.menu){S.p.x=sin(FX.t*.13)*16;S.p.y=cos(FX.t*.17)*10;if(S.G[0])S.G[0].t+=dt}
    // behind a page that lies over it the field comes to rest and isn't drawn any more
    if(cov>1.4&&!UI.redraw)return;UI.redraw=0;const sl=FX.stop>0&&live?.15:FX.slow>0?.45:1;events();fxStep(dt*sl);draw(dt*sl);joyDraw();if(!UI.menu){if(!c)callTick(dt);if((UI.hd=(UI.hd||0)+1)%3===0||S.mode!=='run')hud()}
  }catch(e){oops(e)}}
// a picture that fails is counted, what only passes by is dropped, and the game goes on
const ERRS=[];function oops(e){ERRS.push(String(e&&e.stack||e).slice(0,600));if(ERRS.length>20)ERRS.length=20;try{fxClear();if(S)S.ev.length=0}catch(_){}if(ERRS.length<4&&typeof console!=='undefined')console.error('GR',e)}
// ---- how fast it goes, and what to do about it: first less sharp, then without the light
function pace(raw,live){PERF.n++;if(SET.fps){PERF.f=(PERF.f||0)+raw;PERF.c=(PERF.c||0)+1;if(PERF.f>.5){$('fps').textContent=round(PERF.c/PERF.f)+' a second';PERF.f=PERF.c=0}}
  if(!live||raw>.25||SET.q!=='auto'||!gl){return}PERF.avg+=(raw*1000-PERF.avg)*.02;if(PERF.avg>21.5){PERF.slow+=raw;if(PERF.slow>2.4){PERF.slow=0;PERF.avg=17;if(!PERF.low&&PERF.cut<2){PERF.cut++;measure()}else if(!PERF.low){PERF.low=1;PERF.cut=1;measure()}else if(PERF.cut<3){PERF.cut++;measure()}}}else PERF.slow=max(0,PERF.slow-raw*.5)}
PERF.cut=0;
function measure(){if(!DOM)return;const w=innerWidth,h=innerHeight;if(w<50||h<50)return;VW_.w=w;VW_.h=h;const px=devicePixelRatio||1,cap=SET.q==='low'?1.25:SET.q==='high'?2.25:[2,1.6,1.3,1][PERF.cut]||1;VW_.d=min(px,cap,sqrt(3.4e6/(w*h)));const land=w>h*1.02,was=document.body.classList.contains('land');document.body.classList.toggle('land',land);glSize();view();UI.top=land?(S&&S.boss?104:84):S&&S.boss?166:116;UI.bot=land?30:118;UI.redraw=1;if(land!==was&&UI.menu&&S&&$('mBody').firstChild)show(TAB)}
// ---------- hands ----------
// the ring under the thumb: moved, never laid out anew
function joyDraw(){const j=UI.joy,e=$('joy'),on=!!j&&!covered()&&!UI.menu&&hypot(j.x-j.x0,j.y-j.y0)>6;if(on===e.hidden)e.hidden=!on;if(on){e.style.transform=`translate(${j.x0|0}px,${j.y0|0}px)`;e.firstElementChild.style.transform=`translate(${j.x-j.x0|0}px,${j.y-j.y0|0}px)`}}
// the first finger steers, wherever it lands; the stick comes along when it goes further. A short tap plants a gate, and so does a second finger
const JR=52,PT={};
function stick(){if(UI.auto){UI.auto(INP);return}const j=UI.joy;if(j){const dx=j.x-j.x0,dy=j.y-j.y0,l=hypot(dx,dy);if(l<7){INP.x=INP.y=0}else{const k=min(1,(l-5)/(JR*.62));INP.x=dx/l*k;INP.y=dy/l*k}}else{let x=(KEYS.ArrowRight||KEYS.KeyD?1:0)-(KEYS.ArrowLeft||KEYS.KeyA?1:0),y=(KEYS.ArrowDown||KEYS.KeyS?1:0)-(KEYS.ArrowUp||KEYS.KeyW?1:0);if(!x&&!y&&PAD.x!=null){x=PAD.x;y=PAD.y}const l=hypot(x,y);INP.x=l>1?x/l:x;INP.y=l>1?y/l:y}}
const KEYS={},PAD={x:null,y:null,b:[]};
function plantNow(ax,ay){if(!S||UI.menu||S.mode!=='run'||covered())return;if(S.gc<1){snd('no',.4);const b=$('gateB');b.classList.remove('pulse');return}INP.plant=1;INP.px=ax??null;INP.py=ay??null}
if(DOM&&cv){
  cv.addEventListener('pointerdown',e=>{audioOn();if(UI.menu||covered())return;e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(_){}PT[e.pointerId]={x0:e.clientX,y0:e.clientY,t:performance.now(),mv:0};if(!UI.joy)UI.joy={id:e.pointerId,x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY};else plantNow()});
  addEventListener('pointermove',e=>{const j=UI.joy,q=PT[e.pointerId];if(q)q.mv=max(q.mv,hypot(e.clientX-q.x0,e.clientY-q.y0));if(j&&j.id===e.pointerId){j.x=e.clientX;j.y=e.clientY;const dx=j.x-j.x0,dy=j.y-j.y0,l=hypot(dx,dy);if(l>JR){j.x0=j.x-dx/l*JR;j.y0=j.y-dy/l*JR}}});
  const up=e=>{const q=PT[e.pointerId];delete PT[e.pointerId];if(UI.joy&&UI.joy.id===e.pointerId){UI.joy=null;if(q&&e.type==='pointerup'&&q.mv<12&&performance.now()-q.t<240)plantNow()}};addEventListener('pointerup',up);addEventListener('pointercancel',up);
  // the button: a tap plants towards the horde, a drag chooses the direction
  const gb=$('gateB');gb.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();audioOn();try{gb.setPointerCapture(e.pointerId)}catch(_){}UI.aimP={id:e.pointerId,x:e.clientX,y:e.clientY};UI.aim=null});gb.addEventListener('pointermove',e=>{const a=UI.aimP;if(!a||a.id!==e.pointerId)return;const dx=e.clientX-a.x,dy=(e.clientY-a.y)/KY,l=hypot(dx,dy);UI.aim=l>16?{x:dx/l,y:dy/l}:null});
  const gu=e=>{const a=UI.aimP;if(!a||a.id!==e.pointerId)return;UI.aimP=null;const m=UI.aim;UI.aim=null;if(e.type==='pointerup')m?plantNow(m.x,m.y):plantNow()};gb.addEventListener('pointerup',gu);gb.addEventListener('pointercancel',gu);gb.addEventListener('click',e=>{if(e.detail===0)plantNow()});
  cv.addEventListener('contextmenu',e=>{e.preventDefault()});addEventListener('contextmenu',e=>{if(!/TEXTAREA|INPUT/.test(e.target.tagName))e.preventDefault()});
  $('pauseB').addEventListener('click',()=>{snd('press',.5);pause(1)});$('goB').addEventListener('click',()=>{snd('press',.5);pause(0)});$('pzSet').addEventListener('click',()=>{snd('press',.5);if(UI.pzs){pause(1)}else pzTab(1)});
  $('quitB').addEventListener('click',()=>{snd('press',.5);ask('Give this run up?',`It pays the ${payOf(S)} scrap you have made so far.`,[['Give up','warn',()=>{$('pause').hidden=true;PAUSED=0;endRun()}],['Go on driving','',0],['Later','',()=>{saveRun(1);openMenu()}]]);$('shB').insertAdjacentHTML('beforeend','<p class="q" style="margin:9px 0 0">Later leaves it as it stands. You find it in the hangar.</p>')});
  addEventListener('keydown',e=>{if(/TEXTAREA|INPUT/.test(e.target.tagName)&&e.key!=='Escape')return;KEYS[e.code]=1;if(e.repeat)return;audioOn();if(e.key==='Escape'||e.code==='KeyP'){back();e.preventDefault()}else if(e.code==='Space'){if(!UI.menu&&!covered()){plantNow();e.preventDefault()}}else if(/^Digit[1-4]$/.test(e.code)&&!$('pick').hidden){const b=$('pkL').children[+e.code.slice(5)-1];b&&b.click()}else if(/^Arrow/.test(e.key)&&(UI.menu||covered())){focusBy(/Down|Right/.test(e.key)?1:-1);e.preventDefault()}});addEventListener('keyup',e=>{delete KEYS[e.code]});addEventListener('blur',()=>{for(const k in KEYS)delete KEYS[k]});
  addEventListener('resize',()=>measure());addEventListener('orientationchange',()=>setTimeout(measure,150));
  document.addEventListener('visibilitychange',()=>away(document.hidden));addEventListener('pagehide',()=>away(true));
}
// keys and a controller walk through the buttons of whatever lies on top
const topPage=()=>['sheet','pick','pause','end','menu'].map($).find(e=>e&&!e.hidden),focusBy=d=>{const P=topPage();if(!P)return;const L=[...P.querySelectorAll('button:not([disabled]),input,textarea')].filter(b=>b.offsetParent),i=L.indexOf(document.activeElement);const n=L[i<0?(d>0?0:L.length-1):(i+d+L.length)%L.length];n&&n.focus()};
function pad(dt){if(!navigator.getGamepads)return;let g=null;try{for(const q of navigator.getGamepads())if(q&&q.connected){g=q;break}}catch(e){}if(!g){PAD.x=null;return}const x=g.axes[0]||0,y=g.axes[1]||0,l=hypot(x,y);PAD.x=l>.18?x:0;PAD.y=l>.18?y:0;const on=i=>!!(g.buttons[i]&&g.buttons[i].pressed),hit1=i=>{const v=on(i),w=PAD.b[i];PAD.b[i]=v;return v&&!w};
  const pages=UI.menu||covered();if(on(14)||on(15)||on(12)||on(13)){if(!pages){PAD.x=(on(15)?1:0)-(on(14)?1:0);PAD.y=(on(13)?1:0)-(on(12)?1:0)}}const nx=hit1(13)|hit1(15),pv=hit1(12)|hit1(14),A=hit1(0),B=hit1(1),st=hit1(9),tr=hit1(7)|hit1(5);if(pages){if(nx)focusBy(1);if(pv)focusBy(-1);if(A){audioOn();const a=document.activeElement;if(a&&a!==document.body&&topPage()&&topPage().contains(a))a.click();else focusBy(1)}if(B||st)back()}else{if(A||tr)plantNow();if(st)pause(1)}}
// ---------- the back button closes what lies on top; the app is only left from the hangar, on a second press ----------
let backT=0;function back(){if(!$('sheet').hidden){$('sheet').hidden=true;return true}if(!$('pick').hidden)return true;if(!$('pause').hidden){if(UI.pzs)pause(1);else pause(0);return true}if(!$('end').hidden){if(S.mode==='won')return true;$('end').hidden=true;openMenu();return true}if(!UI.menu){if(S.mode==='run')pause(1);return true}if(TAB!=='go'){show('go');return true}if(Date.now()-backT<2000)return false;backT=Date.now();toast('Once more to leave');return true}
function away(h){if(h){if(S&&!UI.menu&&S.mode==='run'&&!covered())pause(1);if(S&&!UI.menu)saveRun(1);saveMeta();toVault('',0,1);if(AU.ctx&&AU.ctx.state==='running')AU.ctx.suspend().catch(()=>{})}else{if(AU.ctx&&AU.on)AU.ctx.resume().catch(()=>{});lastT=performance.now();UI.redraw=1;for(const k in PT)delete PT[k];UI.joy=null}}
function bindApp(){const A=window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.App;if(!A)return;A.addListener('backButton',()=>{if(!back())A.exitApp()});A.addListener('pause',()=>away(true));A.addListener('resume',()=>away(false))}
// ---------- the start ----------
function boot(){if(!DOM||!cv)return;document.body.classList.toggle('lefty',!!SET.hand);$('fps').hidden=!SET.fps;try{glStart()}catch(e){oops(e);gl=null;GL=null;const c=cv.cloneNode();cv.replaceWith(c);location.hash!=='#plain'&&(SET.q='plain')}measure();loadSheet(0);loadSheet(1);carryOver();openMenu();measure();if(document.fonts&&document.fonts.ready)document.fonts.load('800 40px Saira').then(()=>{fxUp();P2=null}).catch(()=>{});bindApp();openVault();openCloud();// somebody who knows the first game is told at once what has become of it
  if(UI.hello)ask('This is a new Gate Rush',`<p>One thumb steers, your weapons fire by themselves, and the gates are yours to plant.</p><p><b>The first Gate Rush is still here</b> with everything you had in it: Settings, then The first Gate Rush.</p>${UI.gift?`<p>${UI.gift} scrap came along for the workshop.</p>`:''}`,[['Have a look','pri',0],['Open the first one','',()=>{location.href='classic.html'}]]);requestAnimationFrame(t=>{lastT=t;frame(t)})}
boot();
