# Gate Rush

Ten minutes, three bosses, and a gate you can put down anywhere. One thumb steers, the weapons fire by themselves.

The Hollow come from every side and don't stop coming. You drive one of seven rides, pick up what they drop, and choose what your weapons become. And you plant gates: whatever you shoot through one comes out changed, and when you drive through it yourself it breaks, throws everybody back and carries you out.

- **Seven rides, seven gates.** Bolt's gate turns every shot into two. Rivet's turns them into saws. Zephyr's makes them faster and its rush longer. Bulwark's is a wall. Nova's pulls the horde into the light, Blight's poisons, and shots out of Buzz's come alive.
- **Twelve weapons** with eight levels each. At the last level, with the right module aboard, driving through a gate turns a weapon into something else: missiles that break into three, a beam that never goes out, a hole that swallows the small ones.
- **Twelve modules, eight hearts.** Every boss leaves a heart, and a heart changes what your gates are.
- **Danger you choose.** Red gates open champions, each with a twist of its own and a cache on its back. Five depths make a world harder and pay more.
- **Three worlds** that play differently: storms on the Rust Flats push everybody the same way, on Cryo-9 you slide and the dead burst into splinters, on Cinder the ground glows before it blows up.
- **Three bosses** you can play against: the Gatebreaker is stunned when it runs into your gate, the Loom plants gates of its own, the Keep walks.
- After the Keep: go home with what you have, or stay and risk half of it.
- A workshop for scrap, 22 deeds that open rides and worlds, one run a night that is the same for everybody, your own best run as company, and a page after every run that says how near it was.
- Upright or sideways, thumb, keyboard or gamepad. A run goes on where it was when the phone closed the app.
- **The first Gate Rush** (everything until build 15) is still inside: Settings, then The first Gate Rush.

## Getting it

- **Android:** open this repository's **Releases** page on the phone and tap the newest `GateRush-<number>.apk`. It goes over the app you have and your progress stays. Don't remove the old app first.
- **iPhone, iPad, computer:** the GitHub Pages site of this repository. On an iPhone open it in Safari, tap Share, then Add to Home Screen.

## How it is put together

Plain JavaScript, HTML and CSS without a framework, small files joined into one page.

| Path | What it holds |
|---|---|
| `src/game/00` to `09` | The rules, which know nothing about a screen. All numbers and texts are in `01-data.js` |
| `src/game/10` to `13` | The show: a WebGL 2 renderer with lights, what a picture is made of, effects, sound |
| `src/game/20` to `90` | Icons, HUD, hangar, progress, the loop and the controls |
| `src/styles/`, `src/page/`, `src/assets/` | Styles, markup, the typeface and where every picture lies in its sheet |
| `www/gr/` | Sprite sheets, grounds, big pictures and music, all made by the scripts in `tools/` |
| `classic/` | The first Gate Rush, unchanged, built into `www/classic.html` |
| `tools/` | See below |

```
node tools/build.js              # www/index.html and www/classic.html
node tools/rules-check.js        # does every weapon, module, heart, gate, foe, boss, depth ... do what its text says?
node tools/sim.js --ride all     # whole runs without a screen (--bot good|careless|still|circle|noplant, --world, --dp, --res, --runs)
node tools/browser-check.js      # plays by tapping, draws everything once, tries what phones do to a game (needs playwright)
node tools/tour.js 390 844       # photographs every screen and says what lies on what (needs playwright)
node tools/bake.js               # makes all sprites with the forge (three minutes), tools/ground.py the grounds, tools/music.py the music, tools/icon.py the icon
```

Every push to `main` runs the checks, builds a signed app, puts it over the released one in an emulator to see that progress survives, releases it with the lines of `NEWS.md` and publishes the web version. A push to the branch `app-check` does all of that except releasing.

## Credits

The new game: pictures, sounds and music are made by the scripts in this repository. Typeface: Saira by Omnibus-Type (SIL Open Font License 1.1).
The first Gate Rush: 3D models from the Kenney Space Kit and Tower Defense Kit (kenney.nl), KayKit Space Base, Space Ranger and Combat Mech by Kay Lousberg (kaylousberg.com), particles and sounds by Kenney, all CC0.
