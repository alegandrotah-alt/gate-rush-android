#!/usr/bin/env node
// Puts the game together from src/ into one page.
//   www/index.html      the game. It loads its pictures and music from www/gr
//   www/classic.html    the first Gate Rush, unchanged (classic/build.js)
//   --page              also dist/index.html: the same page without the head, for a private page on claude.ai
// The scripts in src/game are joined in name order into one script inside one function (opened in 00-core.js, closed in 99-end.js).
const fs = require('fs'), path = require('path'); const ROOT = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8'), b64 = (p) => fs.readFileSync(path.join(ROOT, p)).toString('base64');
const NO = process.env.BUILD_NUMBER || process.env.GITHUB_RUN_NUMBER || '';
const put = (s, a, b) => { if (!s.includes(a)) throw new Error('missing: ' + a); return s.replace(a, () => b); };
function script(o = {}) {
  let js = ''; for (const f of fs.readdirSync(path.join(ROOT, 'src/game')).filter((f) => f.endsWith('.js')).sort()) js += read('src/game/' + f) + '\n';
  const loops = fs.existsSync(path.join(ROOT, 'www/gr/music/loops.json')) ? read('www/gr/music/loops.json') : '{}';
  js = put(js, '/*@@BUILD@@*/', `const BUILD_NO=${JSON.stringify(NO)};const ATLAS=${JSON.stringify(JSON.parse(read('src/assets/atlas.json')))};const LOOPS=${JSON.stringify(JSON.parse(loops))};`);
  // checks reach into the game through this; it stays out of what is released
  return put(js, '/*@@HOOK@@*/', o.hook === false ? '' : "if(DOM)window.__GR={ev:s=>eval(s),errs:ERRS};");
}
const css = () => put(fs.readdirSync(path.join(ROOT, 'src/styles')).filter((f) => f.endsWith('.css')).sort().map((f) => read('src/styles/' + f)).join('\n'), '/*@@FONT@@*/', b64('src/assets/saira.woff2'));
const inner = (o) => `<style>${css()}</style>\n${read('src/page/body.html')}<script>\n${script(o)}</script>`;
const page = (o) => `${read('src/page/head.html')}</head><body>\n${inner(o)}\n</body></html>\n`;
module.exports = { page, inner, script, ROOT };
if (require.main === module) {
  const released = !!process.env.GITHUB_REF && process.env.GITHUB_REF === 'refs/heads/main' && !process.env.CHECKS, out = page({ hook: !released });
  fs.writeFileSync(path.join(ROOT, 'www/index.html'), out); console.log(`www/index.html ${Math.round(out.length / 1024)} KB${NO ? ', build ' + NO : ''}`);
  require('child_process').execFileSync(process.execPath, [path.join(ROOT, 'classic/build.js')], { stdio: 'inherit' });
  if (process.argv.includes('--page')) { fs.mkdirSync(path.join(ROOT, 'dist'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'dist/index.html'), put(out, '<title>Gate Rush</title>', '<title>Gate Rush</title>\n<meta name="claude:search" content="Gate Rush, a survivors-style action game for phones and computers. One thumb steers a hover runner, mech, jet, tank or saucer through a dark sci-fi desert, ice field or lava crust while its weapons fire by themselves at a horde. You plant gates of light that double or change every shot, level up twelve weapons, and face three bosses in ten minutes. A bullet heaven or reverse bullet hell with a hangar, workshop and records.">')); }
}
