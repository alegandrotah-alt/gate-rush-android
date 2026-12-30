// loads the rules (src/game/00 to 09) without a screen and gives back what they hold
const fs = require('fs'), path = require('path');
module.exports = (upto = '09', extra = '') => { const dir = path.join(__dirname, '../src/game'); let js = '';
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.js') && f.slice(0, 2) <= upto && f[0] !== '9').sort()) js += fs.readFileSync(path.join(dir, f), 'utf8') + '\n';
  const store = {}; const G = {}; const localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } };
  js = js.replace('/*@@BUILD@@*/', "const BUILD_NO='';") + (js.includes('function toVault') ? '' : 'function toVault(){}\n') + `\nG.ev_=s=>eval(s);${extra}\n})();`;
  globalThis.G=G;new Function("G","localStorage",js)(G,localStorage); return G; };
