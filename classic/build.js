#!/usr/bin/env node
// Assembles the first Gate Rush (everything until build 15) from classic/ into one page.
//   www/classic.html    Gate Rush as it was until build 15, kept as it is. The new game opens it from its menu; both share www/gfx3d and www/music
// Game scripts in classic/game/ are joined in file-name order into one script, so they share one scope.
// Images and sounds in classic/assets/ are embedded as data URIs so the page works offline.
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const b64 = (p) => fs.readFileSync(path.join(ROOT, p)).toString('base64');

function assetsJs() {
  const atlas = JSON.parse(read('classic/assets/atlas.json'));
  const sfx = fs.readdirSync(path.join(ROOT, 'classic/assets/sfx')).filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4)).sort();
  return 'const ATLAS=' + JSON.stringify(atlas) + ';\n' +
    `const ATLIMG={fx:'data:image/png;base64,${b64('classic/assets/fx.png')}',obj:'data:image/png;base64,${b64('classic/assets/obj.png')}'};\n` +
    'const SFXDATA={' + sfx.map((k) => `${k}:'${b64('classic/assets/sfx/' + k + '.mp3')}'`).join(',') + '};\n';
}

function gameScript() {
  const files = fs.readdirSync(path.join(ROOT, 'classic/game')).filter((f) => f.endsWith('.js')).sort();
  let js = '';
  for (const f of files) {
    let t = read('classic/game/' + f);
    if (t.includes('/*@@ASSETS@@*/\n')) t = t.replace('/*@@ASSETS@@*/\n', assetsJs());
    js += t;
  }
  return js;
}

function buildFragment() {
  return read('classic/page/meta.html') + '<style>' + read('classic/styles/game.css') + '</style>' +
    read('classic/page/body.html') + '<script>' + gameScript() + '</script>\n';
}

function buildPage(fragment) {
  return read('classic/page/app-head.html') + fragment + '\n</body></html>\n';
}

module.exports = { buildFragment, buildPage, gameScript, ROOT };

if (require.main === module) {
  const frag = buildFragment();
  const page = buildPage(frag);
  fs.writeFileSync(path.join(ROOT, 'www/classic.html'), page);
  console.log(`built www/classic.html (${(page.length / 1024).toFixed(0)} KB)`);
}
