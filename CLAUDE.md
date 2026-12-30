# Gate Rush: notes for working on this repo

- Two games live here. **The new one** (since build 16): a survivors-style run of ten minutes in which you plant gates. **The first one** (until build 15), a lane shooter, unchanged in `classic/` and built into `www/classic.html`; the new game opens it from its settings. The owner asked for the change ("maybe change the gate rush into a vampire survivors game"): keep names, creatures, weapons and art our own, mechanics may be inspired.
- Edit in `src/`, never `www/index.html` or `www/classic.html` (generated). `node tools/build.js` assembles both. `src/game/*.js` are joined in name order into one script inside one function (opened in `00-core.js`, closed in `99-end.js`): one scope, so order matters for top-level `const`s, and a name may exist only once in the whole game.
- Before pushing: `node tools/build.js && node tools/rules-check.js && node tools/browser-check.js`, and after changing a screen `node tools/tour.js <w> <h> <out>` at 320 568, 360 640, 390 844, 568 320 and 844 390 (`--turn` turns the phone on every screen); look at the pictures.
- Pushing to `main` releases: checks, a signed app with the released one's key and a higher number (`tools/ci_same_app.sh`), an update test in an emulator (`tools/update_test.sh`), then GitHub Releases with `NEWS.md` as the notes, and GitHub Pages. Pushing to `app-check` does everything except releasing. A head commit with `[skip ci]` starts neither.

## Rules (00 to 09, no screen needed)
- `newRun(o)` makes the state `S`; `step(dt,{x,y,plant,px,py})` is one step; what happened is written with `ev(name,x,y,...)` into `S.ev`, and `12-events.js` has one small function per name (`browser-check.js` fails when one is missing). Rules never touch the page, `Math.random` or time: a run comes from `S.rnd` (its seed), the cards from a source of their own (`S.rc`), so the same seed deals the same first cards whatever happens on the field.
- All numbers and words are in `01-data.js`. A new weapon needs: an entry in `WEAP` (base, seven level steps, the module it changes with), its function in `ARMS`, an icon in `IC`, a look in `shotsDraw`, `spot` in `rules-check.js` and a check for what it becomes. `WTX` turns a level step into words with real percentages.
- **Gates are the game's own idea.** `gateShot` says what a shot becomes, `gateFoe` what happens to somebody who walks through, `gateYou` starts a rush (`p.rush`, nobody can touch you), `shatter` throws back. Beams, saws, lightning and shells go through gates too (`beam`, `ARMS.saws`, `chain`, `lob`). Red gates (`own:0`) are optional danger; the Loom's (`lm`) cost it 4.5% of its hull each.
- `hit(e,d,src,...)` is the only way to do damage (`S.by[src]` feeds the page at the end); `blast` spreads thin beyond six, otherwise area weapons were ten times stronger than single shots.
- `07-director.js`: `LINES` says who comes from when to when and how many a minute, plus rings, champions, bosses at 200, 400 and 600 s (a fifth sooner at depth 5), red gates and crates (never more than three lie about). There is always somebody on the field.
- `S.ease` makes the first run hit half as hard and send a third fewer, the second one half of that (`startRun`); nothing else is hidden from the player.
- `09-deeds.js`: `FEATS` (some open a ride `r` or a world `w`; `p()` is how far, the best is kept in `META.pb` and shown in the hangar), the night's run from the date alone, and `snap()`/`unsnap()`: a run written down small. Foes on the field come anew, the boss keeps its share of hull. New state worth keeping belongs in both.

## Balance (30 December 2026; `tools/sim.js`, a bot that steers well)
- Rust Flats, no workshop, 14 runs a ride (noise about ±25 points): Bolt 4 won, Rivet 4, Zephyr 4, Bulwark 7, Nova 3, Blight 5, Buzz 7. Medians 551 to 685 s, 1.7 to 2.4 bosses, level 26 to 32, 35 to 47 gates planted, 17 to 31 rushes, 1.6 to 3.1 weapons changed. With a full workshop Bolt wins about 6 of 10.
- Other worlds (10 runs each): Cryo-9 Bolt 3, Rivet 2; it was 0 of 30 when you slid further (2.6 instead of 4 in `step`). Cinder Bolt 5, Blight 6, Rivet 0.
- Depths with a full workshop (Bolt and Rivet, 20 runs): depth 1 seven won, depth 3 two; at depth 5 `late()` lets everything come a fifth sooner: Bolt and Rivet 0 of 20, Bulwark and Buzz 3 of 28. When only the bosses came sooner it was no harder than depth 3 (3 of 20), because the run was shorter.
- Gates are what it is about: the same bot that never plants one wins 0 of 14 and is gone after 379 s. Careless (taps at random, takes the first card): 0 won, about 380 to 420 s. Standing still: 69 s. Driving in a circle: 115 s.
- Changed weapons against their last level in a crowd (`SHOW=1 node tools/rules-check.js`): 1.4 (Locusts) to 3.9 times (Black gate). Locusts and Minefield were 1.1 until 30 December. The check fails under 1.25.
- What moved things: how long you can't be hurt after a hit (`p.inv` .2 s: at .14 a crowd killed in two seconds), the first five levels (5, 9, 14, 20, 27 shards), how many come between 330 and 400 s. A single number in `LINES` or `hpT` moves the median by a minute.

## The show
- `10-gl.js`: one long list of quads and a few passes: lights into a small picture (colour, and beside it from which side it comes), the ground lit by them, every quad in order, bloom, the whole onto the screen. `quad()` modes: 0 a lit figure, 1 its shadow, 2 light (added), 3 plain, 4 a curtain of light, 5 numbers, 6 a beam. Light over an orange ground must also cover it (alpha), or blue turns pink. In low quality (`HQ()` false) there are no lights and no bloom: never sample `L0`/`L1` there. Without WebGL 2 `drawPlain` draws the same list on a plain canvas.
- `11-show.js` turns the field into quads. `LOOK` holds each world's light; the ground is seen at 50 degrees (`KY`). Foes are tinted against the ground (`foe`), your ride is the brightest thing. Whoever stands goes through `figQ` (figure, shadow), what lies through `flat`, what faces you through `face`, light on the ground through `lamp`.
- `90-loop.js`: fixed steps of 1/60 s, slow motion (`FX.slow`), a blink of standstill (`FX.stop`). Behind a page that lies over it the field comes to rest and isn't drawn. `pace()` first lowers the sharpness, then switches the lights off when pictures take longer than 21 ms for a while.
- Sprites: `node tools/bake.js` renders the models in `tools/forge/models.js` with our own distance-field renderer (from Dreadgraft) into four sheets `www/gr/a0..a3.webp` with `n*.webp` beside them (which way a spot faces, what glows) and writes `src/assets/atlas.json`. Sheets 2 and 3 hold the bosses and are loaded later. No crosses, halos or other signs of real faiths on models (a repair kit, red wings and a warder's ring had them once).

## Screens
- One look: dark glass, Saira, and **every card is a gate** (two posts of light in the colour of the thing: weapons blue, modules gold, hearts ice). `--c` is the colour of the ride, `--k` of a card.
- Nothing lies on anything: while a page is open the field's own signs are hidden (`.cov`), while a boss arrives the clock and the kit are (`.arriving`), messages (`call`) take turns under the bars, big ones (`big`) lower down, `toast` stands where the title is in the hangar. `tour.js` measures all of that.
- A phone held sideways (`.land`) has its own arrangement everywhere: cards beside each other, results in two columns, the name under the ride.
- `back()` closes what lies on top; every new page must be known there, in `covered()` and in `topPage()`.
- The first runs teach by doing (`teach()`, `tip()`): one line at a time, once each, kept in `META.tips`.

## Progress
- `80-vault.js`: twice in localStorage (`gaterush-s1`, `-b`), with Android itself (`tools/android/KeepPlugin.java`, `shared_prefs/keep.xml`, the only file in the phone's backup), as a text in Documents/Gate Rush. `outranks()` decides which copy goes on. The run that is going on lies in `gaterush-s1-run`, written every four seconds and when the app goes away. New fields in `META` need a default in `freshMeta()`.
- The first game keeps its own (`gaterush-meta2` and others): never touch those keys. `carryOver()` turns some of it into scrap, once.
- Keep `appId` and the storage keys: changing one loses the game people have. `www/sw.js` only clears caches with this game's name (the owner's games share one address on GitHub Pages).

## Music
- `tools/music.py` composes and renders five pieces (menu, one a world, boss) with loop points in `www/gr/music/loops.json`; `13-audio.js` works out all effects in a worker right after the start. Nobody who worked on it could hear any of it: check loudness and loops by numbers, and ask.
