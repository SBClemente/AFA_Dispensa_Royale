// Postos da Força Aérea (Soldado -> Marechal) e pontos de posto ao estilo Elo, ganhos no deathmatch (FFA).
// O src/build.js mete este ficheiro dentro do index.html (divisas desenhadas em canvas); o servidor usa a tabela e as contas.
(function (root) {
'use strict';
// min = pontos para chegar ao posto. Os saltos crescem: subir fica cada vez mais difícil.
const LIST = [
  { name: 'Soldado', short: 'Sold', min: 0, g: 'Praças', ins: ['none'] },
  { name: '2.º Cabo', short: '2Cb', min: 100, g: 'Praças', ins: ['up', 1] },
  { name: '1.º Cabo', short: '1Cb', min: 220, g: 'Praças', ins: ['up', 2] },
  { name: 'Cabo-Adjunto', short: 'CbAdj', min: 360, g: 'Praças', ins: ['cadj'] },
  { name: '2.º Furriel', short: '2Fur', min: 520, g: 'Sargentos', ins: ['down', 3] },
  { name: 'Furriel', short: 'Fur', min: 700, g: 'Sargentos', ins: ['fur'] },
  { name: '2.º Sargento', short: '2Sar', min: 900, g: 'Sargentos', ins: ['up', 3] },
  { name: '1.º Sargento', short: '1Sar', min: 1120, g: 'Sargentos', ins: ['up', 4] },
  { name: 'Sargento-Ajudante', short: 'SAj', min: 1360, g: 'Sargentos', ins: ['med', 0] },
  { name: 'Sargento-Chefe', short: 'SCh', min: 1620, g: 'Sargentos', ins: ['med', 1] },
  { name: 'Sargento-Mor', short: 'SMor', min: 1900, g: 'Sargentos', ins: ['med', 2] },
  { name: 'Aspirante', short: 'Asp', min: 2200, g: 'Capitães e Subalternos', ins: ['diag'] },
  { name: 'Alferes', short: 'Alf', min: 2520, g: 'Capitães e Subalternos', ins: ['bars', 1] },
  { name: 'Tenente', short: 'Ten', min: 2860, g: 'Capitães e Subalternos', ins: ['bars', 2] },
  { name: 'Capitão', short: 'Cap', min: 3220, g: 'Capitães e Subalternos', ins: ['bars', 3] },
  { name: 'Major', short: 'Maj', min: 3600, g: 'Oficiais Superiores', ins: ['sup', 1] },
  { name: 'Tenente-Coronel', short: 'TCor', min: 4000, g: 'Oficiais Superiores', ins: ['sup', 2] },
  { name: 'Coronel', short: 'Cor', min: 4450, g: 'Oficiais Superiores', ins: ['sup', 3] },
  { name: 'Brigadeiro-General', short: 'BGen', min: 4950, g: 'Oficiais Generais', ins: ['stars', 1] },
  { name: 'Major-General', short: 'MGen', min: 5500, g: 'Oficiais Generais', ins: ['stars', 2] },
  { name: 'Tenente-General', short: 'TGen', min: 6100, g: 'Oficiais Generais', ins: ['stars', 3] },
  { name: 'General', short: 'Gen', min: 6800, g: 'Oficiais Generais', ins: ['stars', 4] },
  { name: 'Marechal', short: 'Mar', min: 7600, g: 'Oficiais Generais', ins: ['stars', 5, 1] },
];
const of = (pts) => { pts = +pts || 0; let i = 0; while (i + 1 < LIST.length && pts >= LIST[i + 1].min) i++; return i; };

// ---- Elo para várias pessoas: cada jogador é comparado com cada adversário pela classificação final ----
// E = probabilidade esperada de ficar à frente (pela diferença de pontos); ficar à frente vale K·(1-E), ficar atrás custa K·E·LOSS.
// Quem ganha a quem tem muito mais pontos recebe quase K inteiro; quem perde para um posto muito abaixo perde muito.
const ELO = { K: 48, D: 600, LOSS: 0.6 };
const expect = (a, b) => 1 / (1 + Math.pow(10, (b - a) / ELO.D));
// players = [{ pts, place }] (place 0 = 1.º; empatados têm o mesmo place). Devolve a variação de cada um.
function elo(players) {
  const n = players.length; if (n < 2) return players.map(() => 0);
  const size = Math.min(2, 1 + 0.2 * (n - 2)); // salas maiores valem um pouco mais
  return players.map((a, i) => {
    let sum = 0;
    players.forEach((b, j) => {
      if (i === j) return;
      const S = a.place < b.place ? 1 : a.place > b.place ? 0 : 0.5, d = S - expect(a.pts, b.pts);
      sum += d > 0 ? d : d * ELO.LOSS;
    });
    let v = Math.round(ELO.K * size * sum / (n - 1));
    if (a.place === 0 && v < 1) v = 1; // o vencedor sobe sempre pelo menos 1
    return Math.max(-a.pts, v) || 0; // nunca abaixo de 0
  });
}
// ---- recompensas por progressão (o servidor paga em server/rewards.js; o menu mostra a lista) ----
// Subir de posto (carreira ou competitivo) dá PROMO_CR × n.º do posto em créditos: 2.º Cabo 25 … Marechal 550. Cada posto paga uma vez por conta.
const PROMO_CR = 25, promoCr = (i) => PROMO_CR * Math.max(0, i | 0);
// Conquistas: v = valor que conta (k = estatística de carreira; 'streak' = melhor série de sempre; 'raids' = raids feitos;
// 'clear' = raids limpos até ao fim; 'clear15' = raids de 15 vagas limpos), n = quanto é preciso, c = caixas que dá.
const ACH = [
  { id: 'k10', name: 'Primeiro Sangue', v: 'totalKills', n: 10, c: 1 },
  { id: 'k100', name: 'Atirador', v: 'totalKills', n: 100, c: 1 },
  { id: 'k500', name: 'Veterano', v: 'totalKills', n: 500, c: 2 },
  { id: 'k1000', name: 'Ás da Dispensa', v: 'totalKills', n: 1000, c: 2 },
  { id: 'k2500', name: 'Lenda Viva', v: 'totalKills', n: 2500, c: 3 },
  { id: 'w1', name: 'Primeira Vitória', v: 'wins', n: 1, c: 1 },
  { id: 'w25', name: 'Habituado a Ganhar', v: 'wins', n: 25, c: 1 },
  { id: 'w100', name: 'Campeão', v: 'wins', n: 100, c: 2 },
  { id: 'w250', name: 'Invencível', v: 'wins', n: 250, c: 3 },
  { id: 'r10', name: 'Apresentou-se', v: 'roundsPlayed', n: 10, c: 1 },
  { id: 'r100', name: 'Assíduo', v: 'roundsPlayed', n: 100, c: 1 },
  { id: 'r500', name: 'Residente da Dispensa', v: 'roundsPlayed', n: 500, c: 2 },
  { id: 'a50', name: 'Bom Ala', v: 'totalAssists', n: 50, c: 1 },
  { id: 'a250', name: 'Ala de Confiança', v: 'totalAssists', n: 250, c: 2 },
  { id: 'd10k', name: 'Artilheiro', v: 'totalDamage', n: 10000, c: 1 },
  { id: 'd100k', name: 'Artilharia Pesada', v: 'totalDamage', n: 100000, c: 2 },
  { id: 's5', name: 'Em Série', v: 'streak', n: 5, c: 1 },
  { id: 's10', name: 'Imparável', v: 'streak', n: 10, c: 2 },
  { id: 'rr1', name: 'Batismo de Fogo', v: 'raids', n: 1, c: 1 },
  { id: 'rr25', name: 'Caçador de Bosses', v: 'raids', n: 25, c: 2 },
  { id: 'rc1', name: 'Raid Limpo', v: 'clear', n: 1, c: 2 },
  { id: 'rc15', name: 'Fim do Devorador', v: 'clear15', n: 1, c: 3 },
];
const ACH_TXT = { totalKills: 'abates', wins: 'vitórias', roundsPlayed: 'rondas', totalAssists: 'assistências', totalDamage: 'de dano (Deathmatch)', streak: 'abates seguidos sem morrer',
  raids: 'raids feitos', clear: 'raid com todas as vagas limpas', clear15: 'raid de 15 vagas limpo até ao fim' };
const ACH_ONE = { wins: 'vitória', raids: 'raid feito' }; // quando n = 1
const api = { LIST, ELO, of, elo, expect, PROMO_CR, promoCr, ACH, ACH_TXT, ACH_ONE };
if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; } // no servidor pára aqui

// ---------------- divisas (canvas, desenho base 40x56) ----------------
const cache = new Map();
function star(g, x, y, r, gold) {
  g.beginPath();
  for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  g.closePath(); g.fillStyle = gold ? '#e8c24a' : '#c9ccd2'; g.fill(); g.lineWidth = 0.8; g.strokeStyle = gold ? '#7a5a10' : '#555a63'; g.stroke();
}
function chev(g, y, up, w) { // divisa em ^ (up) ou V
  const a = up ? y + 7 : y, b = up ? y : y + 7;
  g.beginPath(); g.moveTo(8, a); g.lineTo(20, b); g.lineTo(32, a);
  g.lineCap = 'butt'; g.lineJoin = 'miter'; g.strokeStyle = '#3a3d48'; g.lineWidth = (w || 4) + 1.6; g.stroke();
  g.strokeStyle = '#dfe2ea'; g.lineWidth = w || 4; g.stroke();
}
function bar(g, y, h, x0 = 5, x1 = 35) { g.fillStyle = '#3a3d48'; g.fillRect(x0, y - 0.6, x1 - x0, h + 1.2); g.fillStyle = '#e2e5ec'; g.fillRect(x0, y, x1 - x0, h); }
function draw(i) {
  if (cache.has(i)) return cache.get(i);
  const c = document.createElement('canvas'), S = 2; c.width = 40 * S; c.height = 56 * S;
  const g = c.getContext('2d'); g.scale(S, S);
  // platina
  const gr = g.createLinearGradient(0, 0, 0, 56); gr.addColorStop(0, '#34373d'); gr.addColorStop(1, '#1b1c20');
  g.fillStyle = gr; g.beginPath(); g.moveTo(3, 4); g.lineTo(20, 0.5); g.lineTo(37, 4); g.lineTo(37, 55); g.lineTo(3, 55); g.closePath(); g.fill();
  g.strokeStyle = '#4c5058'; g.lineWidth = 1; g.stroke();
  // águia dourada
  g.fillStyle = '#c9a24a'; g.beginPath();
  g.moveTo(20, 8); g.quadraticCurveTo(13, 4.5, 6.5, 6.5); g.lineTo(12, 8.6); g.lineTo(9.5, 9.6); g.lineTo(17.5, 10.6); g.lineTo(20, 13);
  g.lineTo(22.5, 10.6); g.lineTo(30.5, 9.6); g.lineTo(28, 8.6); g.lineTo(33.5, 6.5); g.quadraticCurveTo(27, 4.5, 20, 8); g.fill();
  const [t, n, gold] = LIST[i].ins;
  if (t === 'up') for (let k = 0; k < n; k++) chev(g, 41 - k * 7, true);
  else if (t === 'down') for (let k = 0; k < n; k++) chev(g, 30 + k * 7, false);
  else if (t === 'cadj') { chev(g, 30, true); chev(g, 37, true); chev(g, 44, false, 3); }
  else if (t === 'fur') { chev(g, 30, true, 3); for (let k = 0; k < 3; k++) chev(g, 35 + k * 6, false, 3); }
  else if (t === 'med') {
    if (n >= 1) bar(g, 37.5, 1.6, 3, 37); if (n >= 2) bar(g, 41.5, 1.6, 3, 37);
    g.beginPath(); g.arc(20, 39.5 + (n === 2 ? 0 : 0), 8, 0, Math.PI * 2); g.fillStyle = '#2a2420'; g.fill(); g.lineWidth = 1.6; g.strokeStyle = '#c9a24a'; g.stroke();
    g.beginPath(); g.arc(20, 39.5, 5, 0, Math.PI * 2); g.lineWidth = 1; g.stroke(); star(g, 20, 39.5, 3.2, true);
  } else if (t === 'diag') {
    g.save(); g.beginPath(); g.rect(3, 14, 34, 41); g.clip();
    g.beginPath(); g.moveTo(3, 26); g.lineTo(37, 56); g.strokeStyle = '#3a3d48'; g.lineWidth = 5.6; g.stroke(); g.strokeStyle = '#e2e5ec'; g.lineWidth = 4; g.stroke(); g.restore();
  } else if (t === 'bars') for (let k = 0; k < n; k++) bar(g, 44 - k * 6, 3.6);
  else if (t === 'sup') { bar(g, 44, 6); for (let k = 0; k < n; k++) bar(g, 38.5 - k * 4.4, 2.4); }
  else if (t === 'stars') {
    const P = { 1: [[20, 40]], 2: [[13, 42], [27, 42]], 3: [[20, 33], [12, 44], [28, 44]], 4: [[13, 34], [27, 34], [13, 46], [27, 46]],
      5: [[20, 30], [11, 38], [29, 38], [13, 48], [27, 48]] }[n];
    for (const [x, y] of P) star(g, x, y, n >= 4 ? 5.2 : 6, gold);
  }
  cache.set(i, c); return c;
}
api.draw = draw;
api.canvas = (i, w) => { // cópia em tamanho w (px CSS) para o DOM
  const src = draw(i), c = document.createElement('canvas'), h = Math.round(w * 1.4), dpr = Math.min(2, root.devicePixelRatio || 1);
  c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); c.style.width = w + 'px'; c.style.height = h + 'px'; c.className = 'rk';
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, c.width, c.height);
  c.title = LIST[i].name; return c;
};
root.RANKS = api;
})(typeof window !== 'undefined' ? window : globalThis);
