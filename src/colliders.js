// Caixas sólidas dos mapas para o servidor. A fonte única é src/game.html: o mesmo código que desenha cada móvel regista a caixa dele
// (SOLIDS / MAPx.solids / RAMPS). Aqui corre-se só esse código, sem browser: tudo o que é desenho (malhas, materiais, luzes) é um objeto
// faz-de-conta que aceita qualquer chamada. O build grava o resultado em server/maps.json e o tools/check.js confirma que está em dia.
'use strict';
const vm = require('vm');
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error('colliders: não encontro "' + (i < 0 ? a : b) + '" em src/game.html'); return s.slice(i, j); };
module.exports = (src) => {
  const dims = /\blet W = [\d.]+, D = [\d.]+, H = [\d.]+;/.exec(src); if (!dims) throw new Error('colliders: não encontro as medidas do quarto');
  const code = dims[0] + '\n' + cut(src, 'function rng(seed)', '\n') + '\n' + cut(src, 'const SOLIDS = [];', '// Luz: céu (hemisférica)') + '\n' + cut(src, 'const MAPQ = {', 'const SUN_Q = ');
  const ctx = vm.createContext({});
  const maps = vm.runInContext(`(function () {
    const fake = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () {} : k === 'length' ? 0 : fake, set: () => true, apply: () => fake, construct: () => fake, has: () => true });
    const real = new Set(Object.getOwnPropertyNames(globalThis));
    const env = new Proxy({}, { has: (t, k) => typeof k === 'string' && !real.has(k), get: (t, k) => k === Symbol.unscopables ? undefined : fake });
    with (env) { return (function () { ${code}
      return { quarto: MAPQ, sala: MAPS, wc: MAPW, anf: MAPA }; })(); }
  })()`, ctx, { timeout: 10000, filename: 'src/game.html (mapas)' });
  const r = (v) => { if (!Number.isFinite(v)) throw new Error('colliders: caixa com um valor inválido'); return Math.round(v * 1e4) / 1e4; }, out = {};
  for (const k in maps) {
    const m = maps[k];
    out[k] = { s: Array.from(m.solids, (s) => [...s.a, ...s.b].map(r)), r: Array.from(m.ramps, (p) => [p.axis === 'x' ? 0 : 2, ...[p.x0, p.z0, p.x1, p.z1, p.ya, p.yb].map(r)]) };
    if (out[k].s.length < 20) throw new Error('colliders: o mapa ' + k + ' ficou só com ' + out[k].s.length + ' caixas');
  }
  const pay = /PAY\.box = (\[\[[\s\S]*?\]\]);/.exec(src); if (!pay) throw new Error('colliders: não encontro PAY.box em src/game.html');
  out.pay = vm.runInNewContext(pay[1].replace(/\/\/.*$/gm, '')).map((b) => Array.from(b, r)); // aeronave do Payload, relativa ao centro do carrinho
  return out;
};
