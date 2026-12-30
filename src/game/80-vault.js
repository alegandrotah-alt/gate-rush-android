// ---------- what you have earned, kept in more than one place ----------
// The page keeps it twice in the browser's storage (00-core.js). In the app there are two more copies outside the page: one with Android itself (tools/android/KeepPlugin.java:
// on disk at once, and in the phone's own backup) and a text file in Documents/Gate Rush, which stays when the app is removed. Anybody can also save a copy by hand and load it on another device.
const OWNER='alegandrotah-alt',REPO=OWNER+'/gate-rush-android',KR=KM+'-run';
const VAULT={p:null,t:0,due:0,doc:0,dp:-1,nw:null,s:{}};
const keepPlugin=()=>{const C=DOM&&window.Capacitor;return C&&C.Plugins&&C.Plugins.Keep||null};
const sumV=o=>Object.values(o||{}).reduce((a,b)=>a+(+b||0),0);
// how far somebody has come: only used to choose between two copies
const howFar=m=>(m.runs||0)*2+Object.keys(m.feats||{}).length*6+sumV(m.res)*5+sumV(m.won)*10+sumV(m.depth)*8+Object.keys(m.own||{}).length*4-8+floor((m.kills||0)/1000);
// is copy m the one to go on with, rather than mine? The same game: the later one, unless it lost something. Another game: only when mine hasn't begun
const outranks=(m,mine)=>!!m&&!!m.feats&&!!m.own&&(m.born===mine.born?(m.t||0)>(mine.t||0)+1500&&howFar(m)>=howFar(mine):howFar(mine)<=0&&(howFar(m)>0||(m.born||0)<(mine.born||0)));
const gameLine=m=>`${m.runs||0} run${m.runs===1?'':'s'}, ${Object.keys(m.own||{}).length} of ${RK.length} rides, ${(n=>n+(n===1?' deed':' deeds'))(Object.keys(m.feats||{}).length)}, ${m.scrap||0} scrap`;
const soon=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(()=>r(null),ms))]);
// an old or damaged copy gets whatever it lacks
function cleanMeta(m){const f=freshMeta(),o=Object.assign({},f,m);for(const k in f)if(f[k]&&typeof f[k]==='object'&&(typeof o[k]!=='object'||!o[k]))o[k]=f[k];o.scrap=max(0,floor(+o.scrap||0));o.own=Object.assign({},f.own,o.own);if(!RIDES[o.ride])o.ride='bolt';if(!WORLDS[o.world])o.world='flats';o.dp=clamp(+o.dp||0,0,DEPTHS.length);if(!Array.isArray(o.hist))o.hist=[];o.hist=o.hist.filter(h=>h&&RIDES[h.r]&&WORLDS[h.w]);for(const k in o.res)if(!RES[k])delete o.res[k];return o}
META=cleanMeta(META);
function takeMeta(m){META=cleanMeta(m);saveMeta();keepB()}
// ---- the run that is going on: written down every few seconds, so a phone that closes the app costs nothing
const saveRun=now=>{const q=snap();if(!q)return;q.at=Date.now();try{const s=JSON.stringify(q);localStorage.setItem(KR,s);toVault('run',s,now)}catch(e){}},readRun=()=>{const q=readKey(KR);return q&&q.v===1&&RIDES[q.ride]&&WORLDS[q.world]&&Array.isArray(q.w)&&q.t>5?q:null},dropRun=()=>{try{localStorage.removeItem(KR)}catch(e){}toVault('run','')};
const waitMs=ms=>new Promise(r=>setTimeout(r,ms));
// what Android holds under a key. {v} is an answer (v null: nothing there), null means that it never answered. A late answer is not an empty one:
// until 30 December 2026 no answer within 2.5 s counted as nothing there, and a game that had just begun was written over the kept one
async function kept(K,key){for(let i=0;i<5;i++){try{const r=await soon(Promise.resolve(K.get({key})).then(r=>({v:r&&r.value||null})),8000);if(r)return r}catch(e){}await waitMs(400*(i+1))}return null}
// two games that both have begun: nobody but the player can say which one goes on
const askTwo=(m,by)=>new Promise(r=>ask('Two games found',`<p><b>${by}:</b> ${gameLine(m)}.</p><p><b>Begun here:</b> ${gameLine(META)}.</p><p>Which one do you want to go on with? The other one will be gone.</p>`,[['The kept one','pri',()=>{takeMeta(m);openMenu();r()}],['The one here','',r]]));
// nothing is written to Android before it's settled which game goes on (toVault does nothing without VAULT.p)
async function openVault(){const K=keepPlugin();if(!K)return;const r=await kept(K,'game');if(!r)return;let m=null;if(r.v)try{m=JSON.parse(r.v)}catch(e){}
  if(m&&m.feats&&m.own&&(outranks(m,META)||m.born!==META.born&&howFar(m)>0)){while(!UI.menu)await waitMs(600);
    if(outranks(m,META)){takeMeta(m);if(!readRun()){const q=await kept(K,'run');if(q&&q.v)try{localStorage.setItem(KR,q.v)}catch(e){}}openMenu();VAULT.back=1;toast('Your progress is back')}
    else if(m.born!==META.born)await askTwo(m,'Kept by Android')}
  VAULT.p=K;saveMeta();
  try{K.put({key:'build',value:String(+BUILD_NO||0)})}catch(e){}
  setTimeout(()=>newerApp().then(n=>{if(n&&UI.menu)keepSheet('new')}),2500)}
// called with every save; written at most every five seconds, and at once when the game goes to the background
function toVault(key,s,now){const K=VAULT.p;if(!K)return;if(key)VAULT.s[key]=s;const go=()=>{clearTimeout(VAULT.due);VAULT.due=0;VAULT.t=Date.now();for(const k in VAULT.s){const v=VAULT.s[k];delete VAULT.s[k];try{Promise.resolve(K.put({key:k,value:v})).catch(()=>{})}catch(e){}}toDocs(now)};if(now||Date.now()-VAULT.t>5000)go();else if(!VAULT.due)VAULT.due=setTimeout(go,5000)}
async function toDocs(now){const n=howFar(META);if(n<8||n===VAULT.dp||!now&&Date.now()-VAULT.doc<3e5)return;const was=VAULT.dp;VAULT.dp=n;VAULT.doc=Date.now();try{const r=await VAULT.p.copy({name:`Gate Rush progress ${META.born.toString(36).slice(-4)}.txt`,text:await saveText()});VAULT.file=!!(r&&r.ok)}catch(e){VAULT.dp=was;VAULT.file=false}}
// ---- a game as text
const b64u=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')},ub64=s=>{const b=atob(s.replace(/-/g,'+').replace(/_/g,'/')),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
const flow_=async(u,T)=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(T)).arrayBuffer());
const sumOf=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(36)};
async function packT(t){const u=new TextEncoder().encode(t);if(typeof CompressionStream!=='undefined')try{return'z'+b64u(await flow_(u,new CompressionStream('deflate')))}catch(e){}return'j'+b64u(u)}
async function unpackT(s){const u=ub64(s.slice(1));return new TextDecoder().decode(s[0]==='z'?await flow_(u,new DecompressionStream('deflate')):u)}
async function saveText(){const p=await packT(JSON.stringify(META));return`This is your progress in Gate Rush. To go on with it: open Gate Rush, go to Settings, then Your progress, then Load a copy, and choose this file.\n\n${gameLine(META)}, ${new Date().toISOString().slice(0,10)}\n\nGRSAVE1.${p}.${sumOf(p)}\n`}
// gives back the game in a text, or says what is wrong with it
async function readSave(t){const q=String(t||'').replace(/\s+/g,'').match(/GRSAVE1\.([zj][\w-]+)(?:\.([0-9a-z]+))?/);if(!q)return{bad:'There is no Gate Rush game in that.'};if(!q[2]||sumOf(q[1])!==q[2])return{bad:'That copy isn’t complete. A piece of it is missing.'};try{const m=JSON.parse(await unpackT(q[1]));if(m.feats&&m.own)return{m}}catch(e){}return{bad:'That copy can’t be read.'}}
async function giveFile(name,text){try{if(VAULT.p){await VAULT.p.share({name,text,title:'Gate Rush'});return}if(CLOUD.dl){try{await CLOUD.dl.save({filename:name,data:new Blob([text],{type:'text/plain'})})}catch(e){if(e&&e.code!=='declined')toast('That didn’t work here')}return}const u=URL.createObjectURL(new File([text],name,{type:'text/plain'})),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2e4);toast('Saved to your downloads')}catch(e){toast('That didn’t work here')}}
// ---- a newer app: its number, the file (only one of ours; otherwise the page it's on)
const REL=`https://github.com/${REPO}/`,offerOf=j=>{const a=(j.assets||[]).find(a=>/\.apk$/.test(a.name)),url=a&&a.browser_download_url||'';return{no:+String(j.tag_name||'').replace(/\D/g,''),url:url.toLowerCase().startsWith(`https://github.com/${OWNER}/`)?url:REL+'releases/latest'}};
async function newerApp(asked){if(!VAULT.p||!+BUILD_NO)return null;try{if(!asked&&Date.now()-(+localStorage.getItem('gaterush-upd')||0)<4*36e5)return null;const r=await soon(fetch(`https://api.github.com/repos/${REPO}/releases/latest`,{cache:'no-store'}),8000);if(!r||!r.ok)return null;const n=offerOf(await r.json());localStorage.setItem('gaterush-upd',String(Date.now()));VAULT.nw=n.no>+BUILD_NO?n:null;return VAULT.nw||0}catch(e){return null}}
// ---- the page for all of it
function keepSheet(v,o){o=o||{};const app=!!VAULT.p;
  if(v==='load'){const found=async t=>{const r=await readSave(t);if(r.bad){toast(r.bad);keepSheet('load')}else keepSheet('ask',{m:r.m})};ask('Load a copy','<p>Choose the file you saved, or paste the text out of it.</p><label class="b fil">Choose a file<input type="file" id="kpI" accept=".txt,text/plain"></label><textarea id="kpA" rows="4" aria-label="The text of a copy" placeholder="Or paste it here"></textarea>',[['Read it','pri',()=>found($('kpA').value)],['Back','',()=>keepSheet()]]);$('kpI').addEventListener('change',async e=>{const f=e.target.files&&e.target.files[0];if(f&&f.size<3e6)found(await f.text());else if(f)toast('That file is too big to be a Gate Rush game')})}
  else if(v==='ask')ask('Found it',`<p><b>The copy:</b> ${gameLine(o.m)}.</p><p><b>On this device:</b> ${gameLine(META)}.</p><p>The copy takes its place, and a run you have going here ends.</p>`,[['Go on with the copy','pri',()=>{try{localStorage.setItem(KM+'-old',JSON.stringify(META))}catch(e){}dropRun();takeMeta(o.m);openMenu();toast('There it is. Your game goes on.')}],['Leave it','',()=>keepSheet()]]);
  else if(v==='new'){const n=VAULT.nw;ask('A new version is ready',`<p><b>Your progress stays.</b> Open the file when it has arrived and tap Update. Don’t remove the old app first.</p><p class="q">You have build ${BUILD_NO}, this is build ${n?n.no:'?'}.</p>`,[['Get it','pri',()=>{saveMeta();toVault('',0,1);if(!n)return;if(VAULT.p&&VAULT.p.open)Promise.resolve(VAULT.p.open({url:n.url})).catch(()=>window.open(n.url,'_blank'));else window.open(n.url,'_blank')}],['Later','',0]])}
  else ask('Your progress',`<p><b>${gameLine(META)}.</b></p>`+(app?`<p>A new version goes over the old app and everything stays. Never remove the old app first.</p><p>${VAULT.file===false?'':'A copy lies in the Documents folder of this phone, under Gate Rush. It stays even when the app is removed. '}If your phone makes backups, this game is in them.</p>`:'<p>Your game lives in this browser. If you clear the browser’s data it goes too, so save a copy now and then.</p>')+'<p>With a copy you can go on in the app, in a browser or on another phone.</p>',[['Save a copy','pri',async()=>giveFile(`gate-rush-${new Date().toISOString().slice(0,10)}.txt`,await saveText())],['Load a copy','',()=>keepSheet('load')],['Back','',0]])}
// ---- somebody who played the first Gate Rush doesn't start with nothing: once
function carryOver(){if(META.cl)return;META.cl=1;const m=readKey('gaterush-meta2');if(m&&!META.runs){UI.hello=1;const v=min(400,floor((+m.gems||0)/3+(+m.best||0)*8+sumV(m.shop)*10));if(v>=10){META.scrap+=v;UI.gift=v}}saveMeta()}
