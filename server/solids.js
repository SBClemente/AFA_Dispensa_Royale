// Cobertura no servidor: as mesmas caixas sólidas que o jogo usa (server/maps.json, gerado por src/build.js a partir de src/game.html).
// Um acerto só é recusado se NENHUM ponto do corpo do alvo for visível de NENHUMA posição recente do atirador: quem espreita por cima de
// um móvel continua a poder ser atingido, e o atraso normal da rede (LAG ms) não anula tiros certos.
'use strict';
const path = require('path'), RAMP_TH = 0.015, LAG = 250, PAY_X = 1.825, KEEP = 8;
let MAPS = {}; try { MAPS = require(path.join(__dirname, 'maps.json')); } catch (e) { console.error('server/maps.json em falta: os tiros não são confirmados (corre "node src/build.js")'); }

function cut(o, d, s) { // o segmento o → o+d (0..1) atravessa a caixa s?
  let t0 = 0, t1 = 1;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-9) { if (o[i] <= s[i] || o[i] >= s[i + 3]) return false; continue; }
    let a = (s[i] - o[i]) / d[i], b = (s[i + 3] - o[i]) / d[i]; if (a > b) { const x = a; a = b; b = x; }
    if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 >= t1) return false;
  }
  return true;
}
function clear(map, a, b, pz) { // há linha livre entre os dois pontos? (pz: posição da aeronave do Payload, que também tapa)
  const m = MAPS[map]; if (!m) return true;
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  for (const s of m.s) if (cut(a, d, s)) return false;
  if (pz !== undefined) for (const s of MAPS.pay || []) if (cut(a, d, [s[0] + PAY_X, s[1], s[2] + pz + 0.03, s[3] + PAY_X, s[4], s[5] + pz - 0.03])) return false;
  for (const [i, x0, z0, x1, z1, ya, yb] of m.r) { // tábua inclinada: desconta-se a inclinação e fica uma caixa direita
    const u0 = i ? z0 : x0, k = (yb - ya) / ((i ? z1 : x1) - u0);
    if (cut([a[0], a[1] - ya - k * (a[i] - u0), a[2]], [d[0], d[1] - k * d[i], d[2]], [x0, -RAMP_TH, z0, x1, 0, z1])) return false;
  }
  return true;
}
// guarda a posição que chegou no estado do jogador (h = altura do corpo agora; f = a voar: [x, y, z] do avião)
function seen(c, m, h, f) {
  const p = f ? [+f[0], +f[1], +f[2]] : [+m.x, +m.y, +m.z]; if (!p.every(Number.isFinite)) return;
  (c.trail = c.trail || []).push({ t: Date.now(), p, h, f: !!f }); if (c.trail.length > KEEP) c.trail.shift();
}
const recent = (c) => { const L = c.trail || [], t = Date.now() - LAG; return L.filter((e, i) => i === L.length - 1 || e.t >= t || (L[i + 1] && L[i + 1].t >= t)); };
const R = 0.036 * 0.8; // raio do corpo (CFG.pr em src/game.html), um pouco para dentro
function body(e, a) { // pontos do alvo a experimentar: tronco, cabeça, pernas e os dois lados vistos de a
  const [x, y, z] = e.p; if (e.f) return [[x, y, z], [x, y + 0.06, z], [x, y - 0.04, z], [x + 0.15, y, z], [x - 0.15, y, z], [x, y, z + 0.15], [x, y, z - 0.15]];
  const L = Math.hypot(x - a[0], z - a[2]) || 1, sx = (z - a[2]) / L * R, sz = -(x - a[0]) / L * R, o = [];
  for (const k of [0.55, 0.95, 0.2]) o.push([x, y + e.h * k, z], [x + sx, y + e.h * k, z + sz], [x - sx, y + e.h * k, z - sz]);
  return o;
}
// from: quem disparou; at: centro da explosão (mísseis, bombas, granadas de bala), em vez dos olhos do atirador
function hit(map, from, to, at, pz) {
  const T = recent(to); if (!T.length) return true; // ainda não se sabe onde está
  const A = at ? [at, [at[0], at[1] + 0.015, at[2]], [at[0], at[1] + 0.06, at[2]]] : recent(from).map((e) => e.f ? e.p : [e.p[0], e.p[1] + e.h * 0.88, e.p[2]]);
  if (!A.length) return true;
  for (const a of A) for (const e of T) for (const q of body(e, a)) {
    let s = a; if (at) { const L = Math.hypot(q[0] - a[0], q[1] - a[1], q[2] - a[2]) || 1; s = a.map((v, i) => v + (q[i] - v) / L * Math.min(0.006, L)); } // a explosão está encostada à face onde rebentou: começa 6 mm à frente
    if (clear(map, s, q, pz)) return true;
  }
  return false;
}
module.exports = { clear, seen, hit };
