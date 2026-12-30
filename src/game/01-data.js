// ---------- the numbers and words of the game, in one place ----------
// one unit of the field is one pixel on a phone 430 wide
// ---- rides: speed, hull, armour (taken off every hit), reach for shards, the weapon it starts with, the gate it plants, what only it can do
const RIDES={
  bolt:{n:'Bolt',sp:152,hp:100,ar:0,mag:58,w:'bolter',g:'twin',d:'Hover runner. Good at everything, best at standing behind a gate and shooting.',tr:'One more gate may stand at a time.',col:'#7fd8ff'},
  rivet:{n:'Rivet',sp:130,hp:165,ar:1,mag:52,w:'saws',g:'grind',d:'Combat mech. Slow and thick-skinned: it wants to be in the middle of them.',tr:'Every 12 kills within arm’s reach mend 1 hull.',col:'#ffb45a'},
  zephyr:{n:'Zephyr',sp:186,hp:84,ar:0,mag:60,w:'sting',g:'slip',d:'Jet. The fastest and the frailest, always on its way out through a gate.',tr:'After every rush its weapons fire half again as fast for 4 seconds.',col:'#ff7f9a'},
  bulwark:{n:'Bulwark',sp:118,hp:180,ar:2,mag:50,w:'flak',g:'bast',d:'Mobile fortress. It holds a place instead of leaving it.',tr:'Standing still, it takes a quarter less damage and hits a quarter harder.',col:'#b8d07a'},
  nova:{n:'Nova',sp:160,hp:94,ar:0,mag:110,w:'lance',g:'well',d:'Stealth saucer. It gathers them in a line and draws one stroke through it.',tr:'Draws in shards from twice as far.',col:'#c08aff'},
  blight:{n:'Blight',sp:154,hp:92,ar:0,mag:56,w:'spray',g:'plague',d:'Crop-duster. What it touches dies later, and takes the neighbours along.',tr:'Whoever dies of venom passes it on.',col:'#a8e05a'},
  buzz:{n:'Buzz',sp:138,hp:98,ar:1,mag:56,w:'drones',g:'hatch',d:'Dropship. It steers, its drones do the killing.',tr:'Its drones also fetch shards.',col:'#ffd84a'},
};
const RK=Object.keys(RIDES);
// ---- gates: what a shot becomes that goes through, and what the light does to those who walk through it
const GATES={
  twin:{n:'Twin gate',d:'Every shot that goes through becomes two.',col:'#5ecbff'},
  grind:{n:'Grinder gate',d:'Shots come out as saws that cut on through three more. Whoever walks through is cut.',col:'#ffa24a'},
  slip:{n:'Slipstream gate',d:'Shots come out nearly twice as fast and hard and go through two more. A rush lasts longer.',col:'#ff6f92'},
  bast:{n:'Bastion gate',d:'Nobody walks through it, they have to break it down. Shots come out twice as heavy.',col:'#c6e070'},
  well:{n:'Gravity gate',d:'It pulls everybody near into its light. Shots come out turning towards somebody.',col:'#b478ff'},
  plague:{n:'Plague gate',d:'Shots come out poisoned, and so does everybody who walks through.',col:'#98e04a'},
  hatch:{n:'Hatchery gate',d:'Shots come out alive: after a hit they look for two more.',col:'#ffd23f'},
};
// ---- weapons: base values, then what each level adds. dmg damage, cd seconds between shots, n how many, sp speed, pi goes through, rg range, ar size, du how long, kb push
const W=(n,ic,d,b,u,ev)=>({n,ic,d,b,u,ev});
const WEAP={
  bolter:W('Bolter','bolt','Shoots at whoever is nearest.',{dmg:13,cd:.6,n:1,sp:520,pi:0,rg:330,ar:4,kb:26},[{n:1},{dmg:4},{pi:1},{n:1},{cd:-.12},{dmg:6},{n:2,pi:1}],{m:'over',n:'Hailstorm',d:'Never stops, and sweeps all around you.'}),
  saws:W('Saws','saw','Blades that circle you.',{dmg:14,cd:.45,n:2,sp:2.9,rg:62,ar:13,kb:46},[{n:1},{ar:3,rg:8},{dmg:6},{n:1},{sp:.8},{dmg:8},{n:2,rg:12}],{m:'thr',n:'Grindstone',d:'A second ring that turns against the first.'}),
  sting:W('Stingers','missile','Missiles that find somebody.',{dmg:15,cd:1.45,n:1,sp:300,pi:0,rg:420,ar:34,kb:40},[{n:1},{dmg:5},{ar:8},{n:1},{cd:-.3},{dmg:8},{n:2}],{m:'split',n:'Locusts',d:'Every missile breaks into three on its way.'}),
  mortar:W('Mortar','mortar','Lobs a shell where they stand thickest.',{dmg:20,cd:2,n:1,sp:0,rg:320,ar:54,kb:90},[{ar:10},{dmg:8},{n:1},{cd:-.35},{ar:12},{dmg:12},{n:1,ar:8}],{m:'plate',n:'Siege',d:'Every crater goes on burning.'}),
  lance:W('Lance','lance','A beam through all of them in a line.',{dmg:14,cd:1.6,n:1,rg:300,ar:11,kb:30},[{dmg:4},{rg:60},{n:1},{cd:-.3},{dmg:6},{ar:6},{n:1,dmg:5}],{m:'lens',n:'Lighthouse',d:'The beam stays on and turns around you.'}),
  spray:W('Spray','drop','Venom ahead of you, wherever you drive.',{dmg:9,cd:.13,n:1,sp:260,rg:128,ar:16,du:3,kb:4},[{rg:22},{dmg:3},{n:1},{du:1.5},{dmg:3},{rg:26,ar:4},{n:1,dmg:4}],{m:'nano',n:'Miasma',d:'A cloud hangs around you as well, and whoever dies in it bursts.'}),
  drones:W('Drones','drone','Little helpers that shoot for themselves.',{dmg:12,cd:.62,n:1,sp:430,pi:0,rg:230,ar:3,kb:14},[{n:1},{dmg:4},{cd:-.12},{n:1},{pi:1},{dmg:6},{n:2}],{m:'mag',n:'Carrier',d:'Drones ram whoever comes close, and never tire.'}),
  arc:W('Arc','arc','Lightning that jumps from one to the next.',{dmg:20,cd:1.05,n:3,rg:180,ar:110,kb:0},[{n:1},{dmg:9},{cd:-.2},{n:2},{rg:40,ar:20},{dmg:13},{n:3,cd:-.15}],{m:'cap',n:'Thunderhead',d:'Whoever it kills strikes once more.'}),
  mines:W('Mines','mine','Laid behind you, for those who follow.',{dmg:26,cd:1.7,n:1,ar:54,du:11,kb:70},[{ar:8},{cd:-.3},{dmg:10},{n:1},{ar:10},{dmg:14},{n:1,cd:-.25}],{m:'timer',n:'Minefield',d:'Mines pull them in before they go off.'}),
  pulse:W('Pulse','pulse','Throws back everybody around you.',{dmg:18,cd:2.6,n:1,ar:100,kb:210},[{ar:14},{dmg:9},{cd:-.4},{ar:16},{dmg:13},{cd:-.4},{n:1,ar:16}],{m:'ram',n:'Earthquake',d:'Three waves, each wider than the last.'}),
  flak:W('Flak','flak','A wide blast at whoever comes close.',{dmg:10,cd:1.05,n:5,sp:430,pi:0,rg:165,ar:4,kb:70},[{n:1},{dmg:4},{n:1},{pi:1},{cd:-.2},{dmg:6},{n:3}],{m:'scan',n:'Dragonmouth',d:'Fires behind you as well and sets them alight.'}),
  well:W('Singularity','well','A hole that pulls them together, then bursts.',{dmg:20,cd:5.6,n:1,rg:260,ar:88,du:2,kb:0},[{ar:12},{dmg:8},{cd:-.8},{du:.6},{ar:16},{dmg:12},{n:1}],{m:'gatec',n:'Black gate',d:'Swallows the small ones whole.'}),
};
const WK=Object.keys(WEAP);
const WTX={dmg:v=>`+${v} damage`,cd:(v,k,l)=>`fires ${round((wval(k,l-1).cd/wval(k,l).cd-1)*100)}% faster`,n:(v,k)=>k==='arc'?`+${v} jump${v>1?'s':''}`:k==='saws'?`+${v} saw${v>1?'s':''}`:k==='drones'?`+${v} drone${v>1?'s':''}`:k==='pulse'?'a second wave':k==='lance'?'+1 beam':k==='flak'?`+${v} pellet${v>1?'s':''}`:k==='spray'?'a wider cone':`+${v} shot${v>1?'s':''}`,pi:v=>`goes through ${v} more`,rg:(v,k,l)=>`${k==='saws'?'circle':'reach'} +${round((wval(k,l).rg/wval(k,l-1).rg-1)*100)}%`,ar:(v,k,l)=>`${round((wval(k,l).ar/wval(k,l-1).ar-1)*100)}% ${k==='lance'?'thicker':'bigger'}`,du:(v,k)=>`${k==='well'?'holds':'works'} ${v} s longer`,sp:(v,k,l)=>`turns ${round((wval(k,l).sp/wval(k,l-1).sp-1)*100)}% faster`};
// ---- modules: passive, five levels (three where it says so)
const MODS={
  over:{n:'Overclock',ic:'gauge',v:.08,d:v=>`Weapons fire ${v}% faster.`},
  cap:{n:'Capacitor',ic:'cell',v:.1,d:v=>`${v}% more damage.`},
  split:{n:'Splitter',ic:'fork',v:1,max:2,d:v=>`Weapons that shoot send ${v} more.`,raw:1},
  lens:{n:'Lens',ic:'eye',v:.09,d:v=>`Everything is ${v}% bigger and reaches further.`},
  timer:{n:'Timer',ic:'timer',v:.13,d:v=>`Everything lasts ${v}% longer.`},
  scan:{n:'Scanner',ic:'aim',v:.07,d:v=>`${v}% of all hits strike more than twice as hard.`},
  thr:{n:'Thrusters',ic:'speed',v:.06,d:v=>`You drive ${v}% faster.`},
  plate:{n:'Plating',ic:'shield',v:.14,d:v=>`${v}% more hull, and every hit loses a little.`},
  nano:{n:'Nanites',ic:'cross',v:.35,d:v=>`Mends ${v} hull a second.`,raw:1},
  mag:{n:'Magnet',ic:'magnet',v:.28,d:v=>`Shards come from ${v}% further away.`},
  gatec:{n:'Gate coil',ic:'gate',v:.16,d:v=>`Gates charge ${v}% faster and stand longer.`},
  ram:{n:'Ram',ic:'ram',v:.22,d:v=>`A rush lasts ${v}% longer and hits harder.`},
};
const MK=Object.keys(MODS),mMax=k=>MODS[k].max||5,WMAX=8,WSLOT=5,MSLOT=5;
// ---- cores: a boss leaves three, you take one. Each changes what a gate is
const CORES={
  light:{n:'Double light',ic:'gate',d:'Gates do their work twice as well.'},
  army:{n:'Third post',ic:'posts',d:'One more gate may stand, and you carry one more.'},
  shock:{n:'Aftershock',ic:'burst',d:'A gate that breaks hits twice as wide and stuns.'},
  echo:{n:'Echo',ic:'echo',d:'A rush leaves a new gate where it ends.'},
  toll:{n:'Toll',ic:'gem',d:'Whoever walks through your gate drops a shard.'},
  skin:{n:'Second skin',ic:'shield',d:'The first deadly hit breaks your gates instead of you. It needs one to stand.'},
  over:{n:'Overload',ic:'gauge',d:'For 6 seconds after a gate breaks, weapons fire half again as fast.'},
  pull:{n:'Lodestone',ic:'magnet',d:'Gates gather the shards around them and pass them on to you.'},
};
const CK=Object.keys(CORES);
// ---- the Hollow: hp, speed, damage, radius, weight (how much of a gate it wears off), xp, how it moves
const FOES={
  mite:{n:'Mite',hp:5,sp:88,dmg:3,r:9,w:.5,xp:1,ai:'walk',d:'Falls out of a Brood.'},
  husk:{n:'Husk',hp:12,sp:47,dmg:6,r:13,w:1,xp:1,ai:'walk',d:'Walks. There is always one more.'},
  skit:{n:'Skitter',hp:8,sp:104,dmg:5,r:11,w:.7,xp:1,ai:'walk',d:'Comes in packs, from one side.'},
  brute:{n:'Brute',hp:95,sp:37,dmg:14,r:23,w:5,xp:5,ai:'walk',hv:.25,d:'Hardly moves when it’s hit. Leave it to a saw or a shell.'},
  spit:{n:'Spitter',hp:24,sp:52,dmg:7,r:14,w:1.5,xp:2,ai:'keep',d:'Stays away and spits. The spit is slow: step aside.'},
  lanc:{n:'Lancer',hp:46,sp:56,dmg:16,r:16,w:3,xp:3,ai:'dash',hv:.5,d:'Stops, draws a line, and runs along it.'},
  gnaw:{n:'Gnawer',hp:52,sp:66,dmg:8,r:17,w:4,xp:3,ai:'gate',hv:.6,d:'Wants your gate, not you.'},
  wisp:{n:'Wisp',hp:15,sp:84,dmg:6,r:11,w:0,xp:2,ai:'fly',d:'Flies over everything, in waves.'},
  brood:{n:'Brood',hp:58,sp:42,dmg:9,r:19,w:3,xp:2,ai:'walk',hv:.5,d:'Bursts into five Mites.'},
  ward:{n:'Warder',hp:80,sp:40,dmg:8,r:18,w:3,xp:4,ai:'keep2',hv:.5,d:'Whoever stands in its light takes a third of the damage. Kill it first.'},
  // bosses
  ram:{n:'Gatebreaker',hp:2600,sp:60,dmg:24,r:48,w:99,xp:0,ai:'ram',hv:0,boss:1,d:'Runs you down in a straight line. Let it run into your gate: that stuns it.',ep:'It has never gone around anything'},
  loom:{n:'The Loom',hp:7200,sp:44,dmg:18,r:50,w:99,xp:0,ai:'loom',hv:0,boss:1,d:'Sets up gates of its own, and they pour out of them. Drive through one to break it.',ep:'What you can do, it can do'},
  keep:{n:'The Keep',hp:17500,sp:26,dmg:30,r:66,w:99,xp:0,ai:'keepb',hv:0,boss:1,d:'Walls that walk. It fires rings with a gap in them, and turns two beams.',ep:'You rushed it once. Now it comes to you'},
};
const FK=Object.keys(FOES),FI={};FK.forEach((k,i)=>FI[k]=i);
// champions: one twist each
const TWISTS={swift:{n:'Swift',d:'half again as fast'},plated:{n:'Plated',d:'every hit loses 6'},leech:{n:'Leech',d:'mends itself when it hits you'},burst:{n:'Volatile',d:'explodes when it dies'},split:{n:'Legion',d:'breaks into six Husks'}};
const TWK=Object.keys(TWISTS);
// ---- worlds: how they look (10-look.js) and the one thing that is different about each
const WORLDS={
  flats:{n:'Rust Flats',d:'Red desert under a dead star. From time to time a storm comes up and pushes everybody the same way.',haz:'storm',mus:'battle1'},
  cryo:{n:'Cryo-9',d:'Black ice. You slide, and the frozen dead burst into splinters that hurt the others.',haz:'ice',mus:'battle2'},
  cinder:{n:'Cinder',d:'Thin crust over fire. Vents open under your wheels and theirs: a glow first, then the blast.',haz:'vents',mus:'battle1'},
};
const WLK=Object.keys(WORLDS),needWorld={cryo:'flats',cinder:'cryo'};
// ---- depths: harder on purpose, paid for. Each one keeps the ones before it
const DEPTHS=[['They have a quarter more hull','hp'],['They are a tenth faster','sp'],['Champions carry two twists','tw'],['Your gates stand half as long','gl'],['Everything comes a fifth sooner, and the Keep calls a Gatebreaker','bs']];
const DPAY=.25; // more scrap a depth
// ---- the workshop: what scrap buys between runs
const RES={
  dmg:{n:'Barrels',d:'+4% damage',max:5,c:[40,80,140,220,320]},hull:{n:'Hull',d:'+6% hull',max:5,c:[40,80,140,220,320]},
  xp:{n:'Refinery',d:'+4% from shards',max:5,c:[50,90,150,230,330]},gate:{n:'Charged start',d:'Start with one more gate ready',max:1,c:[160]},
  roll:{n:'Second look',d:'+1 reroll a run',max:3,c:[60,140,260]},pick:{n:'Wide shelf',d:'Four cards instead of three',max:1,c:[420]},
  ban:{n:'Scrapyard',d:'+1 card a run you may throw out for good',max:3,c:[80,160,280]},luck:{n:'Salvage',d:'+8% scrap',max:5,c:[50,100,170,250,350]},
};
