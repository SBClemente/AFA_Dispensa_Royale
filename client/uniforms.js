// 10 uniformes do RUFA (Regulamento de Uniformes da Força Aérea) + skins extra. Tudo procedural: 1 textura 256x256 + 1 malha por uniforme, em cache.
// Identificador: 'id' = homem, 'id:F' = mulher.
// O src/build.js mete este ficheiro dentro do index.html; o servidor usa só a lista de ids.
(function (root) {
'use strict';
const DEFAULT = 'instrucao';
const LIST = [ // sw = cores mostradas no vestiário
  { id: 'desporto', name: 'Desporto', desc: 'Fato de treino azul-marinho com faixas azul-celeste.', sw: ['#232a52', '#4aa3d0', '#c9ced3'] },
  { id: 'servico_interno', name: 'Serviço Interno', desc: 'Polo preto com vivos azuis, calças táticas e panamá.', sw: ['#1b1e26', '#1f8fd0', '#c9a24a'] },
  { id: 'instrucao', name: 'Instrução', desc: 'Camuflado clássico, barrete e botas pretas.', sw: ['#3f6b34', '#4a3424', '#a08f5c'] },
  { id: 'campanha', name: 'Campanha (FND)', desc: 'Camuflado claro, emblemas e botas de deserto.', sw: ['#a39a6c', '#6f7c45', '#a07a4c'] },
  { id: 'tripulante', name: 'Tripulante (Voo)', desc: 'Fato de voo verde-azeitona, emblemas e bivaque.', sw: ['#59604a', '#1d2a4a', '#c23a30'] },
  { id: 'tripulante_cabedal', name: 'Tripulante (Cabedal)', desc: 'Blusão de cabedal castanho e calças de voo.', sw: ['#4a2f22', '#59604a', '#1d2a4a'] },
  { id: 'num2', name: 'Uniforme N.º 2', desc: 'Blusão azul-escuro, camisa azul-clara e gravata.', sw: ['#202c50', '#bcd2ea', '#17181c'] },
  { id: 'grande_uniforme', name: 'Grande Uniforme', desc: 'Casaco azul, botões dourados, medalhas e luvas brancas.', sw: ['#1f2a4c', '#e0b44a', '#f4f4f4'] },
  { id: 'banda', name: 'Banda de Música', desc: 'Cordões e charlateiras douradas, faixa azul-clara nas calças.', sw: ['#1f2a4c', '#e0b44a', '#8fb0bd'] },
  { id: 'gala', name: 'Gala', desc: 'Casaca preta, laço branco, banda vermelha e galões dourados.', sw: ['#17181d', '#d0202c', '#e0b44a'] },
  { id: 'nu_bomboca', name: 'Nu com Bomboca', desc: 'Sem roupa, com censura à frente e bomboca atrás.', sw: ['#e0b090', '#c98f70', '#f2cbb0'], back: true },
];
const IDS = LIST.map((o) => o.id);
const norm = (v) => { const [id, s] = String(v).split(':'); return (IDS.includes(id) ? id : DEFAULT) + (s === 'F' ? ':F' : ''); };
if (typeof module !== 'undefined' && module.exports) { module.exports = { IDS, DEFAULT, norm }; return; } // no servidor pára aqui

// ================= TEXTURA: um atlas por uniforme (x, y, largura, altura) =================
const S = 256, R = {
  front: [0, 0, 80, 100], back: [80, 0, 80, 100], side: [160, 0, 44, 100], face: [208, 0, 48, 48], hair: [208, 48, 48, 48],
  armL: [0, 104, 40, 60], armR: [40, 104, 40, 60], sleeve: [80, 104, 60, 60], top: [144, 104, 60, 60], white: [212, 108, 36, 36],
  legF: [0, 168, 40, 88], legO: [40, 168, 40, 88], pant: [84, 168, 56, 88], hat: [144, 168, 112, 88],
};
const GOLD = '#e0b44a', SKIN = '#e0b090', NAVY = '#1c2544', OLIVE = '#59604a', SKY = '#4aa3d0', BLACK = '#1d1f26', SHIRT = '#bcd2ea';
function shade(hex, k) { // '#rrggbb' mais claro (k > 1) ou mais escuro (k < 1)
  const n = parseInt(hex.slice(1), 16), f = (v) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, '0');
  return '#' + f(n >> 16) + f((n >> 8) & 255) + f(n & 255);
}
function rng(s) { return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const tiles = {}; // padrões de tecido em cache
function tile(kind) {
  if (tiles[kind]) return tiles[kind];
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = rng(kind.length * 977 + 5);
  const blob = (col, n, w, h, bend) => { // pinceladas, repetidas nas bordas para o padrão encaixar
    g.fillStyle = col;
    for (let i = 0; i < n; i++) {
      const x = r() * 128, y = r() * 128, a = (r() - 0.5) * bend, sw = w * (0.6 + r() * 0.8), sh = h * (0.6 + r() * 0.8);
      for (const dx of [-128, 0, 128]) for (const dy of [-128, 0, 128]) {
        g.save(); g.translate(x + dx, y + dy); g.rotate(a);
        g.beginPath(); g.moveTo(-sw, 0); g.quadraticCurveTo(-sw * 0.4, -sh * 1.6, sw * 0.2, -sh * 0.5); g.quadraticCurveTo(sw * 0.7, -sh * 0.9, sw, sh * 0.2);
        g.quadraticCurveTo(sw * 0.3, sh * 0.6, 0, sh * 1.3); g.quadraticCurveTo(-sw * 0.5, sh * 0.5, -sw, 0); g.fill(); g.restore();
      }
    }
  };
  if (kind === 'dpm') { // camuflado clássico verde/castanho/areia/preto
    g.fillStyle = '#3f7036'; g.fillRect(0, 0, 128, 128);
    blob('#a3925f', 14, 15, 6, 2); blob('#533a28', 15, 17, 8, 2); blob('#3f7036', 7, 12, 5, 3); blob('#15171a', 17, 13, 2.6, 2.4);
  } else if (kind === 'multi') { // camuflado claro de manchas pequenas
    g.fillStyle = '#a89e70'; g.fillRect(0, 0, 128, 128);
    blob('#76844a', 46, 9, 4.5, 3); blob('#cdbb90', 34, 6, 3, 3); blob('#7a5a41', 30, 6, 2.6, 3); blob('#5c6b3a', 22, 6, 2.6, 3); blob('#3b3128', 22, 4, 1.8, 3);
  } else if (kind === 'leather') { // cabedal: grão + vincos claros
    g.fillStyle = '#4f3325'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? 'rgba(20,10,5,.22)' : 'rgba(160,110,80,.16)'; g.fillRect((r() * 128) | 0, (r() * 128) | 0, 2, 1); }
    for (let i = 0; i < 16; i++) { g.strokeStyle = i & 1 ? 'rgba(180,130,95,.28)' : 'rgba(15,8,4,.4)'; g.lineWidth = 1.5; const y = r() * 128; g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(64, y + 14 * (r() - 0.5), 128, y); g.stroke(); }
  }
  return (tiles[kind] = c);
}
function painter(g) {
  const p = {
    g,
    rect(x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); },
    poly(pts, c) { g.fillStyle = c; g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.fill(); },
    line(pts, c, w) { g.strokeStyle = c; g.lineWidth = w || 1; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.stroke(); },
    dot(x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); },
    cloth(reg, fab) { // enche uma zona com tecido (cor lisa com trama, ou padrão)
      const [x, y, w, h] = R[reg]; g.save(); g.beginPath(); g.rect(x - 2, y - 2, w + 4, h + 4); g.clip();
      if (fab[0] === '#') {
        p.rect(x - 2, y - 2, w + 4, h + 4, fab);
        for (let i = 0; i < h; i += 3) p.rect(x, y + i, w, 1, 'rgba(255,255,255,.035)');
        p.rect(x, y, 2, h, 'rgba(0,0,0,.18)'); p.rect(x + w - 2, y, 2, h, 'rgba(0,0,0,.18)');
      } else { g.fillStyle = g.createPattern(tile(fab), 'repeat'); g.fillRect(x - 2, y - 2, w + 4, h + 4); }
      g.restore();
    },
    at(reg, fn) { const [x, y, w, h] = R[reg]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); fn(p, w, h); g.restore(); },
    // ---- peças desenhadas (na frente, a esquerda da imagem é o lado direito do militar) ----
    vneck(shirt, depth, edge) { // abertura do casaco com bandas
      p.poly([[26, 0], [54, 0], [40, depth]], shirt);
      p.poly([[26, 0], [17, 13], [40, depth + 5], [40, depth - 2]], edge); p.poly([[54, 0], [63, 13], [40, depth + 5], [40, depth - 2]], edge);
      p.line([[26, 0], [40, depth]], 'rgba(0,0,0,.5)'); p.line([[54, 0], [40, depth]], 'rgba(0,0,0,.5)');
      p.line([[17, 13], [40, depth + 5]], 'rgba(255,255,255,.14)'); p.line([[63, 13], [40, depth + 5]], 'rgba(255,255,255,.14)');
      p.line([[40, depth + 4], [40, 100]], 'rgba(0,0,0,.45)', 1.5);
    },
    tie(c, len) { p.poly([[37, 1], [43, 1], [42, 7], [44, len - 4], [40, len], [36, len - 4], [38, 7]], c); },
    bow(c) { p.poly([[30, 1], [40, 5], [50, 1], [50, 11], [40, 7], [30, 11]], c); p.rect(38, 4, 4, 4, c); p.line([[38, 4], [38, 8]], 'rgba(0,0,0,.3)'); p.line([[42, 4], [42, 8]], 'rgba(0,0,0,.3)'); },
    buttons(x, ys, c) { for (const y of ys) { p.dot(x, y, 2.4, c); p.dot(x - 0.7, y - 0.7, 0.9, '#fff3c4'); } },
    pocket(x, y, w, h) { g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, w, h); p.rect(x, y, w + 1, 5, 'rgba(0,0,0,.22)'); },
    wings(x, y) { p.poly([[x - 7, y - 3], [x, y + 1], [x + 7, y - 3], [x + 3, y + 4], [x, y + 6], [x - 3, y + 4]], GOLD); p.dot(x, y + 1, 1.8, '#fff0b0'); },
    plate(x, y, gold) { p.rect(x, y, 18, 10, '#101216'); p.rect(x + 5, y + 2, 8, 3, gold || '#a9863c'); p.rect(x + 3, y + 7, 12, 1, gold || '#a9863c'); },
    zip(y0, c) { p.line([[40, y0], [40, 100]], 'rgba(0,0,0,.55)', 3); p.line([[40, y0], [40, 100]], c, 1); },
    flag(x, y, w, h) { p.rect(x, y, w, h, '#d8202c'); p.rect(x, y, w * 0.4, h, '#13803a'); p.dot(x + w * 0.4, y + h / 2, h * 0.27, '#f7d417'); p.dot(x + w * 0.4, y + h / 2, h * 0.13, '#fff'); },
    patch(x, y, r, a, b) { p.dot(x, y, r, a); p.dot(x, y, r - 1.8, b); p.poly([[x - r * 0.5, y + r * 0.3], [x, y - r * 0.55], [x + r * 0.5, y + r * 0.3]], '#f0e6c8'); },
    ribbons(x, y, medals) { const c = ['#8a1f3a', '#e8e8e8', '#1f7a3a', '#f0c22a', '#2a5fb0']; c.forEach((k, i) => { p.rect(x + i * 4, y, 4, medals ? 7 : 4, k); if (medals) p.dot(x + 2 + i * 4, y + 9.5, 2.2, i & 1 ? '#d8d8d8' : GOLD); }); },
    star(x, y, r) { for (let i = 0; i < 8; i++) { const a = i * 0.7854; p.poly([[x + Math.cos(a) * r, y + Math.sin(a) * r], [x + Math.cos(a + 1.2) * r * 0.4, y + Math.sin(a + 1.2) * r * 0.4], [x + Math.cos(a - 1.2) * r * 0.4, y + Math.sin(a - 1.2) * r * 0.4]], GOLD); } p.dot(x, y, r * 0.42, '#f7f3e6'); p.dot(x, y, r * 0.22, '#c22030'); },
  };
  return p;
}
function head(p, hair, fem) { // cara e cabelo
  p.at('face', () => {
    p.rect(0, 0, 48, 48, SKIN); p.rect(0, 0, 48, 10, hair); p.rect(0, 0, 4, 24, hair); p.rect(44, 0, 4, 24, hair);
    p.rect(4, 10, 40, 6, 'rgba(255,240,220,.12)'); // testa com luz
    for (const x of [13, 29]) {
      p.rect(x, 21, 7, 5, '#fff'); p.rect(x + 2, 21, 4, 5, '#5a3a22'); p.rect(x + 3, 22, 2, 3, '#140c08'); p.rect(x + 3, 21, 1, 1, '#fff'); // olho: íris, pupila e brilho
      p.rect(x - 1, 20, 9, 1, 'rgba(40,20,10,.55)'); p.rect(x, 26, 7, 1, 'rgba(120,60,40,.25)'); p.rect(x - 1, 17, 9, 2, hair); // pálpebras e sobrancelha
      p.dot(x + (x < 24 ? -1 : 8), 32, 3.5, 'rgba(220,110,90,.16)'); // bochechas
    }
    p.rect(22, 25, 4, 8, 'rgba(120,60,40,.28)'); p.rect(21, 32, 6, 2, 'rgba(110,55,35,.35)'); // nariz e a sombra por baixo
    p.rect(17, 38, 14, fem ? 3 : 2, fem ? '#c0403f' : '#8a4a3c'); p.rect(18, 40 + (fem ? 1 : 0), 12, 1, 'rgba(255,220,200,.25)'); if (fem) for (const x of [10, 35]) p.rect(x, 20, 3, 2, '#1a1210');
    p.rect(0, 42, 48, 6, 'rgba(90,50,35,.16)'); p.rect(0, 24, 3, 18, 'rgba(90,50,35,.12)'); p.rect(45, 24, 3, 18, 'rgba(90,50,35,.12)'); // queixo e lados da cara
  });
  p.at('hair', () => { p.rect(0, 0, 48, 48, hair); p.rect(0, 30, 48, 18, SKIN); for (let i = 0; i < 48; i += 4) p.rect(i, 0, 1, 30, 'rgba(255,255,255,.05)'); });
}

// ================= CATÁLOGO =================
// body/legs = tecido; sleeve (se diferente); paint = pormenores na textura; add = peças 3D por cima
const coat = { long: true, shoes: true, gloves: '#f4f4f4' };
const DEF = {
  desporto: { body: '#22294e', legs: '#22294e', sleeve: SKY, hat: 'none', shoe: '#c9ced3', sole: '#f4f4f4',
    paint(p) {
      p.at('front', () => { p.poly([[27, 0], [53, 0], [40, 17]], '#5bb4e0'); p.poly([[0, 0], [24, 0], [5, 34], [0, 36]], SKY); p.poly([[80, 0], [56, 0], [75, 34], [80, 36]], SKY); p.zip(17, '#9aa4c8');
        p.line([[14, 62], [10, 84]], SKY, 2); p.line([[66, 62], [70, 84]], SKY, 2); p.poly([[54, 24], [64, 24], [64, 32], [59, 38], [54, 32]], SKY); p.rect(15, 26, 8, 14, '#15171c'); p.rect(15, 34, 8, 2, '#b8c4cc'); });
      p.at('back', () => { p.poly([[0, 0], [22, 0], [4, 34], [0, 36]], SKY); p.poly([[80, 0], [58, 0], [76, 34], [80, 36]], SKY); });
      for (const a of ['armL', 'armR']) p.at(a, () => p.rect(26, 22, 14, 38, '#22294e'));
      p.at('legO', () => p.rect(17, 0, 6, 88, SKY)); p.at('legF', () => p.rect(0, 0, 2, 88, SKY));
    },
    add(b) { b.box(-0.0095, 0.095, -0.0096, 0.0095, 0.1015, -0.003, 'top'); cuffs(b, '#22294e', 0.0125, 0.0165); } },
  servico_interno: { body: BLACK, legs: '#1a1b20', hat: 'panama', hatCol: '#1a1b20', boots: true, short: true, belt: '#2b3350', buckle: true,
    paint(p) {
      p.at('front', () => { p.poly([[27, 0], [40, 14], [34, 18], [20, 5]], BLACK); p.poly([[53, 0], [40, 14], [46, 18], [60, 5]], BLACK); p.poly([[30, 0], [50, 0], [40, 12]], SKIN);
        p.line([[20, 5], [34, 18], [40, 13], [46, 18], [60, 5]], '#1f9be0', 2.6); p.line([[40, 14], [40, 34]], 'rgba(0,0,0,.6)'); p.plate(52, 26); p.rect(14, 24, 9, 18, '#0c0d10'); p.rect(14, 35, 9, 2, '#c8ccd0'); p.rect(16, 27, 5, 2, GOLD); });
      for (const a of ['armL', 'armR', 'sleeve']) p.at(a, (_, w, h) => p.rect(0, h - 8, w, 5, '#1f9be0'));
      p.at('legO', () => p.pocket(6, 26, 26, 26));
    } },
  instrucao: { body: 'dpm', legs: 'dpm', hat: 'cap', hatCol: 'dpm', boots: true,
    paint(p) {
      p.at('front', () => { p.poly([[29, 0], [51, 0], [40, 14]], '#5a6238'); p.line([[29, 0], [40, 15], [51, 0]], 'rgba(0,0,0,.55)', 2); p.line([[40, 15], [40, 100]], 'rgba(0,0,0,.4)', 1.5);
        p.pocket(10, 26, 20, 20); p.pocket(50, 26, 20, 20); p.pocket(10, 68, 20, 22); p.pocket(50, 68, 20, 22); p.plate(51, 14); });
      p.at('armL', () => p.flag(9, 12, 22, 16)); p.at('armR', () => p.patch(20, 20, 9, '#1d2a4a', '#4aa3d0')); p.at('legO', () => p.pocket(6, 26, 26, 28));
    },
    add(b) { b.box(0.0125, 0.0965, -0.005, 0.0225, 0.0985, 0.005, 'white', '#15171a'); b.box(-0.0225, 0.0965, -0.005, -0.0125, 0.0985, 0.005, 'white', '#15171a'); } },
  campanha: { body: 'multi', legs: 'multi', hat: 'cap', hatCol: 'multi', boots: true, shoe: '#a07a4c', sole: '#6b4f33',
    paint(p) {
      p.at('front', () => { p.line([[40, 0], [40, 100]], 'rgba(0,0,0,.4)', 2); p.line([[18, 10], [30, 44]], 'rgba(0,0,0,.25)'); p.line([[62, 10], [50, 44]], 'rgba(0,0,0,.25)'); p.plate(52, 17); p.rect(14, 18, 10, 14, '#15171a'); p.line([[16, 27], [19, 24], [22, 27]], '#b8c4cc', 1.5); });
      p.at('armL', () => { p.rect(5, 12, 30, 22, '#3c452c'); p.flag(8, 16, 12, 10); p.poly([[23, 16], [32, 16], [32, 24], [27.5, 29], [23, 24]], '#77805a'); });
      p.at('armR', () => { p.rect(5, 6, 30, 42, '#3c452c'); p.patch(20, 17, 9, '#2a6fa8', '#9fd0ea'); p.patch(20, 37, 9, '#15171a', '#e07a20'); }); p.at('legO', () => p.pocket(6, 26, 26, 28));
    },
    add(b) { b.box(-0.0095, 0.095, -0.0092, 0.0095, 0.1025, 0.0085, 'top'); } },
  tripulante: { body: OLIVE, legs: OLIVE, hat: 'bivaque', boots: true, belt: '#4e5540',
    paint(p) { flight(p); p.at('front', () => { p.poly([[30, 0], [50, 0], [40, 14]], '#1d2a4a'); p.zip(14, '#b8a878'); p.patch(21, 28, 9.5, '#15171a', '#c8922a'); p.plate(52, 22, '#d8d8d8'); p.line([[14, 56], [28, 66]], '#b8a878', 1.5); p.line([[66, 56], [52, 66]], '#b8a878', 1.5); });
      p.at('armR', () => { p.flag(10, 6, 20, 12); p.patch(20, 32, 10.5, '#b0252c', '#8fc3dc'); }); p.at('armL', () => p.patch(20, 22, 10, '#e0b030', '#3a6ea0')); } },
  tripulante_cabedal: { body: 'leather', legs: OLIVE, hat: 'bivaque', boots: true, rib: '#2c1c14', leather: true,
    paint(p) { flight(p); p.at('front', () => { p.poly([[29, 0], [51, 0], [40, 16]], OLIVE); p.line([[27, 0], [40, 18], [53, 0]], '#2c1c14', 5); p.zip(17, '#d0a850'); p.plate(52, 24, GOLD); p.line([[12, 62], [26, 72]], 'rgba(0,0,0,.6)', 2); p.line([[68, 62], [54, 72]], 'rgba(0,0,0,.6)', 2); });
      p.at('armL', () => { p.line([[12, 12], [12, 38]], '#d0a850', 2); }); },
    add(b) { b.box(0.0125, 0.0965, -0.004, 0.0215, 0.0985, 0.004, 'white', '#20304f'); b.box(-0.0215, 0.0965, -0.004, -0.0125, 0.0985, 0.004, 'white', '#20304f'); } },
  num2: { body: '#1f294a', legs: '#1f294a', hat: 'bivaque', shoes: true, rib: '#151c36',
    paint(p) { p.at('front', () => { p.poly([[26, 0], [54, 0], [40, 24]], SHIRT); p.tie('#131a33', 24); p.line([[25, 0], [40, 26], [55, 0]], '#151c36', 5); p.zip(26, '#8b93a8'); p.plate(52, 24); p.line([[12, 66], [27, 76]], 'rgba(0,0,0,.6)', 2); p.line([[68, 66], [53, 76]], 'rgba(0,0,0,.6)', 2); p.dot(26, 77, 1.6, GOLD); }); },
    add(b) { for (const s of [1, -1]) { b.mir(s, 0.0115, 0.0965, -0.004, 0.0215, 0.0985, 0.004, 'white', '#12151d'); b.mir(s, 0.0165, 0.0985, -0.004, 0.0185, 0.0989, 0.004, 'white', '#c4ccd2'); } } },
  grande_uniforme: { ...coat, body: NAVY, legs: NAVY, hat: 'bone', hatCol: NAVY,
    paint(p) { p.at('front', () => { p.vneck('#f6f6f6', 32, '#26335a'); p.tie('#131a33', 31); p.buttons(40, [42, 56, 70, 84], GOLD); p.pocket(11, 32, 17, 14); p.pocket(52, 34, 17, 14); p.pocket(9, 72, 20, 16); p.pocket(51, 72, 20, 16); p.wings(62, 18); p.ribbons(52, 27, true); p.rect(12, 26, 16, 4, '#d8dde2'); p.rect(13, 27, 14, 2, '#1d2a4a'); }); },
    add(b) { platinas(b, '#12151d'); cuffs(b, '#9fb0b8', 0.0085, 0.0095); cuffs(b, '#9fb0b8', 0.0105, 0.0115); } },
  banda: { ...coat, body: NAVY, legs: NAVY, hat: 'bone', hatCol: NAVY, band: '#a9bcc4', gloves: '#f4f4f4',
    paint(p) {
      p.at('front', () => { p.vneck(SHIRT, 32, '#26335a'); p.tie('#131a33', 31); p.buttons(40, [42, 56, 70, 84], GOLD); p.pocket(52, 34, 17, 14); p.pocket(9, 72, 20, 16); p.pocket(51, 72, 20, 16); p.wings(62, 20);
        for (const [d, w] of [[0, 4], [7, 3.4], [14, 3]]) { p.line([[8, 0], [9 + d * 0.3, 24 + d], [18 + d * 0.4, 42 + d], [32, 44 + d * 0.6], [40, 42]], '#8a6512', w + 1.6); p.line([[8, 0], [9 + d * 0.3, 24 + d], [18 + d * 0.4, 42 + d], [32, 44 + d * 0.6], [40, 42]], '#f0cb62', w); } });
      for (const a of ['armL', 'armR']) p.at(a, () => { p.line([[8, 34], [20, 24], [32, 34]], '#9fb8c2', 4); p.line([[8, 41], [20, 31], [32, 41]], '#9fb8c2', 2.5); });
      p.at('legO', () => p.rect(13, 0, 14, 88, '#8fb0bd'));
    },
    add(b) { // charlateiras nos ombros + cordão pendurado no ombro direito
      for (const s of [1, -1]) { b.mir(s, 0.0125, 0.0965, -0.0065, 0.027, 0.0995, 0.0075, 'white', GOLD); for (let i = 0; i < 5; i++) b.mir(s, 0.0262, 0.0915, -0.006 + i * 0.0027, 0.0278, 0.097, -0.0042 + i * 0.0027, 'white', i & 1 ? '#b98a22' : '#f0cb62'); }
      for (let i = 0; i < 7; i++) { const t = i / 6, x = -0.0145 + t * 0.0145, y = 0.093 - Math.sin(t * 2.4) * 0.0185; b.box(x - 0.0012, y - 0.0016, 0.0095, x + 0.0016, y + 0.0016, 0.0118, 'white', i & 1 ? '#c99a30' : '#f5d470'); }
    } },
  gala: { ...coat, long: false, body: BLACK, legs: BLACK, hat: 'bone', hatCol: BLACK,
    paint(p) {
      p.at('front', () => {
        p.poly([[22, 0], [58, 0], [42, 78], [38, 78]], '#f6f6f6'); p.line([[40, 12], [40, 70]], 'rgba(0,0,0,.15)'); // camisa
        p.poly([[20, 0], [36, 0], [62, 66], [46, 78], [30, 46]], '#d0202c'); p.line([[28, 8], [50, 64]], 'rgba(0,0,0,.2)'); // banda vermelha
        p.poly([[22, 0], [13, 16], [40, 84], [40, 76]], '#2a2c36'); p.poly([[58, 0], [67, 16], [44, 84], [41, 76]], '#2a2c36');
        p.line([[22, 0], [40, 78]], 'rgba(0,0,0,.55)'); p.line([[58, 0], [41, 78]], 'rgba(0,0,0,.55)'); p.bow('#ffffff');
        p.buttons(15, [56, 70, 84], GOLD); p.buttons(49, [84], GOLD); p.wings(66, 24); p.ribbons(57, 34, true); p.star(63, 58, 9); p.star(59, 79, 9);
      });
    },
    add(b) {
      platinas(b, '#12151d', true); cuffs(b, GOLD, 0.0075, 0.0092); cuffs(b, GOLD, 0.0105, 0.0122);
      b.box(0.003, 0.044, 0.0085, 0.0125, 0.054, 0.0112, 'white', '#d0202c'); b.box(0.005, 0.046, 0.0112, 0.0105, 0.052, 0.0126, 'white', '#e8404a'); b.box(0.007, 0.038, 0.0105, 0.0086, 0.045, 0.0118, 'white', GOLD); // laço da banda
      for (const s of [1, -1]) b.mir(s, 0.001, 0.026, -0.0125, 0.0125, 0.058, -0.0098, 'back'); // abas da casaca
    } },
};
DEF.nu_bomboca = { body: SKIN, legs: SKIN, hat: 'none', shoe: SKIN, sole: '#b98468',
  paint(p, fem) {
    const pix = (x, y, w, h, q) => { const c = ['#e9c0a4', '#b57c5c', '#d39b7a', '#9c6548', '#f3d6c0']; for (let i = 0; i * q < w; i++) for (let j = 0; j * q < h; j++) p.rect(x + i * q, y + j * q, q, q, c[(i * 3 + j * 2 + i * j) % 5]); }; // censura
    p.at('front', () => {
      if (!fem) { p.line([[14, 34], [26, 38], [38, 34]], 'rgba(120,60,40,.35)', 2); p.line([[42, 34], [54, 38], [66, 34]], 'rgba(120,60,40,.35)', 2); p.line([[40, 22], [40, 66]], 'rgba(120,60,40,.22)', 2); }
      p.dot(40, 70, 2.2, 'rgba(110,55,35,.6)');
    });
    p.at('back', () => { p.line([[40, 8], [40, 92]], 'rgba(120,60,40,.25)', 2); p.line([[18, 20], [28, 34]], 'rgba(120,60,40,.2)', 2); p.line([[62, 20], [52, 34]], 'rgba(120,60,40,.2)', 2); });
    p.at('hat', () => pix(0, 0, 112, 88, 16));
  },
  add(b, fem) {
    b.box(-0.0068, 0.0475, 0.0078, 0.0068, 0.0585, 0.0112, 'hat');                                       // placa de censura
    for (const s of [1, -1]) {
      b.ball(s * 0.0093, 0.0535, -0.0152, 0.0112, 0.0118, 0.0125, 'white', SKIN);                          // a bomboca
      if (fem) b.ball(s * 0.0075, 0.0835, 0.0095, 0.0072, 0.0062, 0.0058, 'white', SKIN);
    }
    if (fem) b.box(-0.0155, 0.0765, 0.0095, 0.0155, 0.0905, 0.0162, 'hat');
  } };
function flight(p) { p.at('legF', () => { p.line([[8, 30], [30, 34]], '#b8a878', 1.5); p.pocket(5, 36, 28, 24); }); p.at('legO', () => p.pocket(6, 48, 26, 26)); }
function cuffs(b, c, z0, z1) { for (const s of [1, -1]) b.mir(s, 0.0165, 0.0635, z0, 0.0259, 0.0745, z1, 'white', c); }
function platinas(b, c, gold) { for (const s of [1, -1]) { b.mir(s, 0.0115, 0.0965, -0.005, 0.0225, 0.0982, 0.005, 'white', GOLD); b.mir(s, 0.0122, 0.098, -0.0038, 0.0215, 0.0988, 0.0038, 'white', gold ? '#e8c56a' : c); } }

// ================= GEOMETRIA: caixas fundidas com UV no atlas, virada para +z =================
const FACES = [['r', 1, 0, 0, 0, 0, -1, 0, 1, 0], ['l', -1, 0, 0, 0, 0, 1, 0, 1, 0], ['t', 0, 1, 0, 1, 0, 0, 0, 0, -1],
  ['d', 0, -1, 0, 1, 0, 0, 0, 0, 1], ['f', 0, 0, 1, 1, 0, 0, 0, 1, 0], ['b', 0, 0, -1, -1, 0, 0, 0, 1, 0]];
function builder(T) {
  const P = [], N = [], U = [], C = [], I = [], col = new T.Color();
  const uv = (reg, u, v) => { const r = R[reg]; U.push((r[0] + 1 + u * (r[2] - 2)) / S, 1 - (r[1] + 1 + (1 - v) * (r[3] - 2)) / S); };
  const vert = (x, y, z, nx, ny, nz, reg, u, v, sh) => { P.push(x, y, z); N.push(nx, ny, nz); uv(reg, u, v); C.push(col.r * sh, col.g * sh, col.b * sh); };
  const b = {
    I,
    // reg = zona do atlas para todas as faces, ou { f, b, l, r, t, d, x (as outras) }
    box(x0, y0, z0, x1, y1, z1, reg, tint) {
      col.set(tint || '#ffffff'); const c = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], h = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2];
      for (const [k, nx, ny, nz, ux, uy, uz, vx, vy, vz] of FACES) {
        const rg = typeof reg === 'string' ? reg : reg[k] || reg.x, sh = ny > 0 ? 1 : ny < 0 ? 0.7 : nx ? 0.88 : 0.96, i = P.length / 3;
        for (const [a, e] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) vert(c[0] + (nx + ux * a + vx * e) * h[0], c[1] + (ny + uy * a + vy * e) * h[1], c[2] + (nz + uz * a + vz * e) * h[2], nx, ny, nz, rg, (a + 1) / 2, (e + 1) / 2, sh);
        I.push(i, i + 1, i + 2, i, i + 2, i + 3);
      }
    },
    mir(s, x0, y0, z0, x1, y1, z1, reg, tint) { if (s > 0) b.box(x0, y0, z0, x1, y1, z1, reg, tint); else b.box(-x1, y0, z0, -x0, y1, z1, reg, tint); },
    cyl(y0, y1, r0, r1, zc, reg, tint, n = 14, tilt = 0) { // cilindro/cone vertical com tampas; tilt = inclina o topo para a frente
      col.set(tint || '#ffffff');
      for (let k = 0; k < n; k++) {
        const a = k / n * 6.2832, e = (k + 1) / n * 6.2832, ca = Math.sin(a), sa = Math.cos(a), ce = Math.sin(e), se = Math.cos(e), top = (s) => y1 - s * tilt; let i = P.length / 3;
        vert(ca * r0, y0, zc + sa * r0, ca, 0, sa, reg, k / n, 0, 0.9); vert(ce * r0, y0, zc + se * r0, ce, 0, se, reg, (k + 1) / n, 0, 0.9);
        vert(ce * r1, top(se), zc + se * r1, ce, 0, se, reg, (k + 1) / n, 0.6, 0.96); vert(ca * r1, top(sa), zc + sa * r1, ca, 0, sa, reg, k / n, 0.6, 0.96);
        I.push(i, i + 1, i + 2, i, i + 2, i + 3); i += 4;
        vert(0, y1, zc, 0, 1, 0, reg, 0.5, 0.8, 1); vert(ca * r1, top(sa), zc + sa * r1, 0, 1, 0, reg, 0.5 + ca * 0.19, 0.8 + sa * 0.19, 1); vert(ce * r1, top(se), zc + se * r1, 0, 1, 0, reg, 0.5 + ce * 0.19, 0.8 + se * 0.19, 1);
        vert(0, y0, zc, 0, -1, 0, reg, 0.5, 0.8, 0.7); vert(ce * r0, y0, zc + se * r0, 0, -1, 0, reg, 0.5 + ce * 0.19, 0.8 + se * 0.19, 0.7); vert(ca * r0, y0, zc + sa * r0, 0, -1, 0, reg, 0.5 + ca * 0.19, 0.8 + sa * 0.19, 0.7);
        I.push(i, i + 1, i + 2, i + 3, i + 4, i + 5);
      }
    },
    ball(x, y, z, rx, ry, rz, reg, tint, n = 10, m = 6) { // elipsoide low-poly
      col.set(tint || '#ffffff'); const o = P.length / 3;
      for (let j = 0; j <= m; j++) for (let k = 0; k <= n; k++) {
        const a = j / m * Math.PI, e = k / n * 6.2832, nx = Math.sin(a) * Math.sin(e), ny = Math.cos(a), nz = Math.sin(a) * Math.cos(e);
        vert(x + nx * rx, y + ny * ry, z + nz * rz, nx, ny, nz, reg, 0.5, 0.5, 0.86 + 0.14 * ny);
        if (j < m && k < n) { const i = o + j * (n + 1) + k; I.push(i, i + n + 1, i + n + 2, i, i + n + 2, i + 1); }
      }
    },
    quad(pts, n, reg, uvs, tint) { col.set(tint || '#ffffff'); const i = P.length / 3; pts.forEach((q, k) => vert(q[0], q[1], q[2], n[0], n[1], n[2], reg, uvs[k][0], uvs[k][1], 0.95)); I.push(i, i + 1, i + 2, i, i + 2, i + 3); },
    done(fem) {
      if (fem) for (let i = 0; i < P.length; i += 3) if (P[i + 1] > 0.0545 && P[i + 1] < 0.1) P[i] *= 0.9; // tronco mais estreito (a hitbox é a mesma)
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
      g.setIndex(I); g.computeBoundingSphere(); return g;
    },
  };
  return b;
}
const HATS = {
  none(b) { b.box(-0.0092, 0.1135, -0.0094, 0.0092, 0.1215, 0.0086, 'white', '#3a2a1e'); b.box(-0.0092, 0.117, 0.0086, 0.0092, 0.1212, 0.0094, 'white', '#3a2a1e'); },
  cap(b) { b.cyl(0.113, 0.1245, 0.0119, 0.0112, -0.0004, 'hat'); b.box(-0.0085, 0.1135, 0.0085, 0.0085, 0.1148, 0.0185, 'hat'); },
  panama(b) { b.cyl(0.113, 0.1255, 0.0118, 0.0104, 0, 'hat'); b.cyl(0.1118, 0.1138, 0.0198, 0.0116, 0, 'hat', '#d8d8d8'); },
  bivaque(b) { // chapéu em cunha: duas abas inclinadas com vivo claro + emblema
    const w = 0.0102, y0 = 0.1135, y1 = 0.1295, z0 = -0.0125, z1 = 0.013, t = 0.0012;
    for (const s of [1, -1]) { const p = [[s * w, y0, z1], [s * w, y0, z0], [s * t, y1 - 0.001, z0 + 0.003], [s * t, y1, z1 - 0.005]], u = [[0.02, 0], [0.98, 0], [0.9, 1], [0.2, 1]]; b.quad(s > 0 ? p : [p[1], p[0], p[3], p[2]], [s * 0.86, 0.5, 0], 'hat', s > 0 ? u : [u[1], u[0], u[3], u[2]]); }
    b.quad([[-w, y0, z1], [w, y0, z1], [t, y1, z1 - 0.005], [-t, y1, z1 - 0.005]], [0, 0.35, 0.94], 'white', [[0, 0], [1, 0], [1, 1], [0, 1]], '#1d2a4a');
    b.quad([[w, y0, z0], [-w, y0, z0], [-t, y1 - 0.001, z0 + 0.003], [t, y1 - 0.001, z0 + 0.003]], [0, 0.3, -0.95], 'white', [[0, 0], [1, 0], [1, 1], [0, 1]], '#1d2a4a');
    b.quad([[-t, y1, z1 - 0.005], [t, y1, z1 - 0.005], [t, y1 - 0.001, z0 + 0.003], [-t, y1 - 0.001, z0 + 0.003]], [0, 1, 0], 'white', [[0, 0], [1, 0], [1, 1], [0, 1]], '#1d2a4a');
  },
  bone(b, d) { // boné: fita, copa larga, pala e francalete dourado
    b.cyl(0.113, 0.1195, 0.0117, 0.0117, 0, 'white', d.band || '#12141a'); b.cyl(0.1195, 0.127, 0.0118, 0.0158, 0, 'hat', null, 16); b.cyl(0.127, 0.1282, 0.0158, 0.0135, 0, 'hat', null, 16);
    b.box(-0.0088, 0.1128, 0.0085, 0.0088, 0.114, 0.0168, 'white', '#0f1014'); b.box(-0.0088, 0.1126, 0.0164, 0.0088, 0.1142, 0.0171, 'white', GOLD);
    b.box(-0.0095, 0.1145, 0.0098, 0.0095, 0.116, 0.0122, 'white', GOLD); b.box(-0.0026, 0.1165, 0.0108, 0.0026, 0.1222, 0.0136, 'white', GOLD); b.box(-0.0013, 0.1178, 0.0134, 0.0013, 0.1205, 0.0142, 'white', '#f4f4f4'); b.box(-0.0013, 0.1235, 0.0128, 0.0013, 0.1256, 0.0154, 'white', GOLD);
  },
};
const cache = {};
function build(T, id) { // devolve { geo, mat } partilhados: NUNCA fazer dispose por jogador
  id = norm(id); if (cache[id]) return cache[id];
  const [base, fem] = id.split(':'), d = DEF[base], cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d'), p = painter(g), sleeve = d.sleeve || d.body;
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, S, S);
  for (const r of ['front', 'back', 'side', 'top']) p.cloth(r, d.body);
  for (const r of ['armL', 'armR', 'sleeve']) p.cloth(r, sleeve);
  for (const r of ['legF', 'legO', 'pant']) p.cloth(r, d.legs);
  p.cloth('hat', d.hat === 'bivaque' ? '#1d2a4a' : d.hatCol || d.body);
  if (d.hat === 'bivaque') { // vivo claro nas abas e emblema
    p.at('hat', (_, w, h) => { p.line([[4, h * 0.62], [w * 0.3, h * 0.42], [w * 0.65, h * 0.3], [w, h * 0.34]], '#c8d4e4', 3); p.wings(16, h * 0.74); });
  }
  p.at('legF', (_, w, h) => p.line([[w / 2, 0], [w / 2, h]], 'rgba(0,0,0,.14)'));
  head(p, '#3a2a1e', fem); if (d.paint) d.paint(p, fem);
  p.rect(R.white[0] - 4, R.white[1] - 4, R.white[2] + 8, R.white[3] + 8, '#ffffff');

  const b = builder(T), skin = SKIN, hand = d.gloves || skin, shoe = d.shoe || '#17181c', sole = d.sole || '#0c0d10';
  // --- tronco e mangas primeiro (grupo do cabedal) ---
  b.box(-0.0165, 0.055, -0.0095, 0.0165, 0.098, 0.0095, { f: 'front', b: 'back', l: 'side', r: 'side', x: 'top' });
  if (d.long) { b.box(-0.0171, 0.049, -0.0101, 0.0171, 0.0605, 0.0099, { x: 'top' }); } // aba do casaco
  for (const s of [1, -1]) {
    b.mir(s, 0.0168, 0.07, -0.0055, 0.0256, 0.0972, 0.0055, s > 0 ? { r: 'armL', x: 'sleeve' } : { l: 'armR', x: 'sleeve' });
    if (!d.short) b.mir(s, 0.017, 0.064, -0.005, 0.0254, 0.074, 0.016, 'sleeve');
  }
  const split = b.I.length;
  // --- resto ---
  for (const s of [1, -1]) {
    if (d.short) b.mir(s, 0.0178, 0.0648, -0.0045, 0.0246, 0.0728, 0.016, 'white', skin);
    b.mir(s, 0.0181, 0.0648, 0.016, 0.0243, 0.0732, 0.0212, 'white', hand);                    // mão
    b.mir(s, 0.0182, 0.0652, 0.0212, 0.0242, 0.0714, 0.0226, 'white', shade(hand, 0.9));       // dedos fechados
    b.mir(s, 0.0194, 0.0732, 0.0174, 0.0224, 0.0742, 0.0208, 'white', shade(hand, 0.95));      // polegar por cima do punho
    const low = d.boots ? 0.013 : 0.006;
    b.mir(s, 0.0022, low, -0.0078, 0.0136, 0.0562, 0.0078, s > 0 ? { f: 'legF', r: 'legO', x: 'pant' } : { f: 'legF', l: 'legO', x: 'pant' });
    b.mir(s, 0.0024, 0.0018, -0.0082, 0.0134, d.boots ? 0.0155 : 0.0075, 0.0075, 'white', shoe); // cano
    b.mir(s, 0.0024, 0.0018, 0.0075, 0.0134, 0.0072, 0.0135, 'white', shoe);                      // biqueira
    b.mir(s, 0.0018, 0, -0.0088, 0.014, 0.002, 0.0142, 'white', sole);
  }
  if (d.belt) b.box(-0.0169, 0.0545, -0.0099, 0.0169, 0.0585, 0.0099, 'white', d.belt);
  if (d.buckle) b.box(-0.0028, 0.0542, 0.0098, 0.0028, 0.0588, 0.0105, 'white', GOLD);
  if (d.rib) { b.box(-0.017, 0.053, -0.01, 0.017, 0.0588, 0.01, 'white', d.rib); cuffs(b, d.rib, 0.0115, 0.0165); } // elástico do blusão
  b.box(-0.006, 0.0965, -0.0055, 0.006, 0.102, 0.0055, 'white', skin); // pescoço
  if (d.body !== SKIN) { b.box(-0.0072, 0.0978, -0.0068, 0.0072, 0.1003, -0.0035, 'top'); for (const s of [1, -1]) b.mir(s, 0.0058, 0.0978, -0.0035, 0.0074, 0.1003, 0.0045, 'top'); } // gola à volta do pescoço (aberta à frente)
  const top = d.hat === 'none' ? 0.1185 : 0.1138, fh = top - 0.1;
  b.box(-0.0088, 0.1, -0.0088, 0.0088, top, 0.0088, { f: 'face', t: 'white', d: 'white', x: 'hair' });
  b.box(-0.0012, top - fh * 0.7, 0.0088, 0.0012, top - fh * 0.5, 0.0101, 'white', shade(skin, 0.94)); // nariz
  for (const s of [1, -1]) b.mir(s, 0.0088, top - fh * 0.66, -0.0016, 0.0101, top - fh * 0.38, 0.0022, 'white', shade(skin, 0.9)); // orelhas
  HATS[d.hat](b, d);
  if (d.hat === 'bivaque') b.box(0.0022, 0.1165, 0.0112, 0.0062, 0.1205, 0.0128, 'white', GOLD);
  if (fem) { b.box(-0.0093, 0.0965, -0.0112, 0.0093, 0.114, -0.0078, 'white', '#3a2a1e'); b.box(-0.0045, 0.082, -0.013, 0.0045, 0.0985, -0.0095, 'white', '#3a2a1e'); for (const s of [1, -1]) b.mir(s, 0.0086, 0.0965, -0.0085, 0.0104, 0.1138, 0.0035, 'white', '#3a2a1e'); } // cabelo comprido
  if (d.add) d.add(b, fem);

  const tex = new T.CanvasTexture(cv); tex.anisotropy = 4;
  const glow = { onBeforeCompile(s) { // um pouco de luz própria: sem isto o contraste do jogo engole os azuis e pretos
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.28;');
  } };
  const mat = new T.MeshLambertMaterial({ vertexColors: true, map: tex, dithering: true, ...glow }), geo = b.done(fem);
  if (d.leather) { // cabedal com brilho: 2 materiais na mesma malha
    geo.addGroup(0, split, 0); geo.addGroup(split, b.I.length - split, 1);
    return (cache[id] = { geo, mat: [new T.MeshStandardMaterial({ vertexColors: true, map: tex, roughness: 0.42, metalness: 0.05, dithering: true, ...glow }), mat] });
  }
  return (cache[id] = { geo, mat });
}
root.RUFA = { LIST, IDS, DEFAULT, build, valid: norm };
})(typeof window !== 'undefined' ? window : globalThis);
