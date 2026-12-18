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
  // ---------- só saem nas caixas de uniformes (crate = caixa, r = raridade como nas skins); os de cima são de todos ----------
  { id: 'paraquedista', crate: 'farda', r: 0, name: 'Paraquedista', desc: 'Camuflado, boina verde, arnês e paraquedas às costas.', sw: ['#3f6b34', '#2f5a2a', '#2a2a22'] },
  { id: 'artico', crate: 'farda', r: 0, name: 'Ártico', desc: 'Camuflado de neve, capuz e óculos de glaciar na testa.', sw: ['#e8edf0', '#a9b4bd', '#e07a20'] },
  { id: 'deserto', crate: 'farda', r: 0, name: 'Deserto', desc: 'Camuflado de areia, lenço ao pescoço e óculos escuros.', sw: ['#c8b088', '#8a6f48', '#d8ceb0'] },
  { id: 'farda_branca', crate: 'farda', r: 1, name: 'Farda Branca de Verão', desc: 'Dólmã branco de gola alta, botões dourados e boné branco.', sw: ['#f2f2ee', '#e0b44a', '#12141a'] },
  { id: 'piloto_caca', crate: 'farda', r: 1, name: 'Piloto de Caça', desc: 'Fato anti-g, capacete com viseira e máscara de oxigénio.', sw: ['#5a6450', '#4a5240', '#d9dcdc'] },
  { id: 'sar', crate: 'farda', r: 2, name: 'Busca e Salvamento', desc: 'Fato laranja com refletores, colete salva-vidas e capacete.', sw: ['#e8641e', '#f2c81e', '#d0d6dc'] },
  { id: 'ghillie', crate: 'farda', r: 3, name: 'Atirador Ghillie', desc: 'Fato de folhagem com tufos, capuz e cara pintada.', sw: ['#4a5a2a', '#6a6a3a', '#3a3020'] },
  { id: 'ops', crate: 'farda', r: 4, name: 'Operações Especiais', desc: 'Preto noturno, colete de placas, balaclava e visão noturna.', sw: ['#1d2026', '#2c3028', '#3aff6a'] },
  { id: 'pijama', crate: 'palha', r: 0, name: 'Pijama', desc: 'Às riscas, com barrete de dormir e pantufas.', sw: ['#3a5aa0', '#e8eef8', '#a05030'] },
  { id: 'havaiano', crate: 'palha', r: 0, name: 'Turista Havaiano', desc: 'Camisa florida, calções, chinelos, chapéu de palha e colar de flores.', sw: ['#1f8ad0', '#ff5a7a', '#e0c880'] },
  { id: 'banana', crate: 'palha', r: 0, name: 'Fato de Banana', desc: 'Amarelo dos pés à cabeça, com pé de banana no topo.', sw: ['#f2d43a', '#5a4a1a', '#c8a020'] },
  { id: 'palhaco', crate: 'palha', r: 1, name: 'Palhaço', desc: 'Bolinhas, peruca laranja, nariz vermelho e sapatos enormes.', sw: ['#f6f0e0', '#e8283a', '#ff6a1a'] },
  { id: 'astronauta', crate: 'palha', r: 1, name: 'Astronauta', desc: 'Fato pressurizado, capacete de viseira dourada e mochila.', sw: ['#eceeef', '#d8a840', '#2a5fb0'] },
  { id: 'dino', crate: 'palha', r: 2, name: 'Dinossauro Insuflável', desc: 'Escamas verdes, dentes no capuz, picos e cauda.', sw: ['#4aa03a', '#e8a020', '#f4f0c8'] },
  { id: 'disco', crate: 'palha', r: 3, name: 'Rei do Disco', desc: 'Lantejoulas, gola enorme, calças à boca de sino e penteado afro.', sw: ['#d8b040', '#f4f4f4', '#2a1a10'] },
  { id: 'capitao', crate: 'palha', r: 4, name: 'Capitão Bacalhau', desc: 'Super-herói da casa: capa vermelha, máscara e bacalhau ao peito.', sw: ['#1a4ab0', '#c8201a', '#e8c020'] },
];
const IDS = LIST.map((o) => o.id), FREE = LIST.filter((o) => !o.crate).map((o) => o.id); // FREE = de todos; os outros só para quem os tem no Arsenal
const norm = (v) => { const [id, s] = String(v).split(':'); return (IDS.includes(id) ? id : DEFAULT) + (s === 'F' ? ':F' : ''); };
if (typeof module !== 'undefined' && module.exports) { module.exports = { IDS, FREE, LIST, DEFAULT, norm }; return; } // no servidor pára aqui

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
  } else if (kind === 'arctic') { // neve: branco com manchas cinzentas
    g.fillStyle = '#e8edf0'; g.fillRect(0, 0, 128, 128); blob('#b4bec6', 22, 12, 5, 2); blob('#8a96a0', 14, 8, 3, 3); blob('#ffffff', 10, 9, 4, 3);
  } else if (kind === 'desert') { // areia: manchas castanhas largas
    g.fillStyle = '#c8b088'; g.fillRect(0, 0, 128, 128); blob('#a88a5c', 16, 16, 7, 2); blob('#e0d0a8', 14, 11, 5, 2); blob('#7a6242', 10, 7, 3, 3);
  } else if (kind === 'ghillie') { // folhagem: verdes e castanhos com fiapos
    g.fillStyle = '#4a5a2a'; g.fillRect(0, 0, 128, 128); blob('#6a6a3a', 30, 9, 4, 3); blob('#3a3020', 24, 7, 3, 3); blob('#7a8a44', 20, 6, 3, 3);
    for (let i = 0; i < 260; i++) { g.strokeStyle = ['#2a3418', '#8a8a4a', '#5a4a2a', '#6a7a3a'][i & 3]; g.lineWidth = 1; const x = r() * 128, y = r() * 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 6, y + 4 + r() * 6); g.stroke(); }
  } else if (kind === 'night') { // preto noturno com grão
    g.fillStyle = '#1d2026'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 700; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.25)' : 'rgba(90,100,110,.12)'; g.fillRect((r() * 128) | 0, (r() * 128) | 0, 2, 2); }
  } else if (kind === 'sequin') { // lantejoulas: escamas douradas e prateadas
    g.fillStyle = '#a88420'; g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 6) for (let x = (y / 6 & 1) * 3; x < 128; x += 6) { const k = r(); g.fillStyle = k < 0.15 ? '#fff8d0' : k < 0.3 ? '#d8dde8' : k < 0.65 ? '#e8c050' : '#c89a28'; g.beginPath(); g.arc(x, y, 3, 0, 6.2832); g.fill(); }
  } else if (kind === 'hawaii') { // camisa havaiana: flores e folhas sobre azul
    g.fillStyle = '#1f8ad0'; g.fillRect(0, 0, 128, 128); blob('#2aa860', 12, 10, 3, 3);
    for (let i = 0; i < 14; i++) { const x = r() * 128, y = r() * 128, c = ['#ff5a7a', '#ffd23a', '#ffffff', '#ff8a3a'][i & 3];
      for (const dx of [-128, 0, 128]) for (const dy of [-128, 0, 128]) { for (let k = 0; k < 5; k++) { const a = k * 1.2566; g.fillStyle = c; g.beginPath(); g.arc(x + dx + Math.cos(a) * 4, y + dy + Math.sin(a) * 4, 3.2, 0, 6.2832); g.fill(); } g.fillStyle = '#f7d417'; g.beginPath(); g.arc(x + dx, y + dy, 2, 0, 6.2832); g.fill(); } }
  } else if (kind === 'dots') { // palhaço: bolinhas grandes de cores
    g.fillStyle = '#f6f0e0'; g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 32) for (let x = 0; x < 128; x += 32) for (const [ox, oy, c] of [[8, 8, '#e8283a'], [24, 24, '#2a6ad8']]) { g.fillStyle = c; g.beginPath(); g.arc(x + ox, y + oy, 6, 0, 6.2832); g.fill(); }
  } else if (kind === 'pyjama') { // riscas azuis largas e finas
    g.fillStyle = '#e8eef8'; g.fillRect(0, 0, 128, 128); for (let x = 0; x < 128; x += 16) { g.fillStyle = '#3a5aa0'; g.fillRect(x, 0, 6, 128); g.fillStyle = '#8aa0d0'; g.fillRect(x + 10, 0, 2, 128); }
  } else if (kind === 'scales') { // escamas verdes de dinossauro
    g.fillStyle = '#3a8a2e'; g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 8) for (let x = (y / 8 & 1) * 4; x < 128; x += 8) { g.fillStyle = r() < 0.2 ? '#2e7024' : '#4aa03a'; g.beginPath(); g.arc(x, y, 3.6, 0, 3.1416); g.fill(); }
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
// ---------- Caixa Fardas (militares; designs próprios, não copiam nenhuma farda real ao pormenor) ----------
const txt = (p, t, x, y, px, c) => { p.g.font = `bold ${px}px system-ui,sans-serif`; p.g.textAlign = 'center'; p.g.fillStyle = c; p.g.fillText(t, x, y); };
const shades = (p, c, lens) => p.at('face', () => { p.rect(10, 19, 28, 8, c); p.rect(12, 20, 10, 6, lens || '#2a3a4a'); p.rect(26, 20, 10, 6, lens || '#2a3a4a'); p.rect(14, 21, 3, 1, 'rgba(255,255,255,.5)'); p.rect(28, 21, 3, 1, 'rgba(255,255,255,.5)'); });
function tufts(b, n, seed, cols) { // fiapos de folhagem espalhados pelo corpo (fato ghillie)
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const c = cols[i % cols.length], k = r(), w = 0.0016 + r() * 0.0018, h = 0.003 + r() * 0.004;
    let x, y, z;
    if (k < 0.45) { x = (r() - 0.5) * 0.033; y = 0.056 + r() * 0.042; z = r() < 0.5 ? 0.0094 : -0.0094 - h * 0.3; }          // tronco
    else if (k < 0.65) { const s = r() < 0.5 ? 1 : -1; x = s * (0.0175 + r() * 0.007); y = 0.072 + r() * 0.024; z = (r() - 0.5) * 0.01; } // ombros/braços
    else if (k < 0.85) { const s = r() < 0.5 ? 1 : -1; x = s * (0.003 + r() * 0.01); y = 0.016 + r() * 0.038; z = r() < 0.5 ? 0.0078 : -0.0078; } // pernas
    else { x = (r() - 0.5) * 0.019; y = 0.118 + r() * 0.006; z = (r() - 0.6) * 0.019; }                                       // capuz
    b.box(x - w, y - h, z - 0.0011, x + w, y + h * 0.4, z + 0.0011, 'white', c);
  }
}
DEF.paraquedista = { body: 'dpm', legs: 'dpm', hat: 'boina', hatCol: '#2f5a2a', boots: true, belt: '#2a2a22',
  paint(p) { p.at('front', () => { p.line([[40, 0], [40, 100]], 'rgba(0,0,0,.4)', 1.5); p.pocket(10, 62, 20, 22); p.pocket(50, 62, 20, 22); p.wings(62, 12); });
    p.at('armL', () => p.flag(9, 12, 22, 16)); p.at('armR', () => { p.patch(20, 20, 9, '#2f5a2a', '#e0b44a'); }); p.at('legO', () => p.pocket(6, 26, 26, 28)); },
  add(b) { // arnês do paraquedas + o paraquedas às costas
    const H = '#2a2a22';
    for (const s of [1, -1]) { b.mir(s, 0.0062, 0.056, 0.0094, 0.0092, 0.098, 0.0108, 'white', H); b.mir(s, 0.0062, 0.056, -0.0108, 0.0092, 0.098, -0.0094, 'white', H); b.mir(s, 0.0018, 0.046, -0.0082, 0.0138, 0.0495, 0.0082, 'white', H); }
    b.box(-0.0165, 0.0805, 0.0096, 0.0165, 0.0835, 0.011, 'white', H); b.box(-0.003, 0.0785, 0.0106, 0.003, 0.0855, 0.0122, 'white', '#b8bcc2'); // fivela de abertura rápida
    b.box(-0.0128, 0.06, -0.0182, 0.0128, 0.096, -0.0096, 'white', '#4a5032'); b.box(-0.0118, 0.088, -0.0188, 0.0118, 0.0905, -0.0098, 'white', H); b.box(-0.0035, 0.064, -0.0189, 0.0035, 0.0675, -0.018, 'white', '#c22030'); // pega vermelha
  } };
DEF.artico = { body: 'arctic', legs: 'arctic', hat: 'capuz', hatCol: 'arctic', hoodRim: '#dfe4e8', boots: true, shoe: '#e4e8ec', sole: '#8a96a0', gloves: '#3a3f46', noHair: true,
  paint(p) { p.at('front', () => { p.zip(10, '#8a96a0'); p.pocket(10, 26, 20, 20); p.pocket(50, 26, 20, 20); p.rect(14, 18, 10, 6, '#b4bec6'); });
    p.at('armL', () => p.flag(9, 12, 22, 16)); p.at('legO', () => p.pocket(6, 26, 26, 28)); },
  add(b) { b.box(-0.0093, 0.1092, 0.0086, 0.0093, 0.1128, 0.0102, 'white', '#1a1c22'); for (const s of [1, -1]) b.mir(s, 0.0012, 0.1098, 0.0099, 0.0078, 0.1122, 0.0106, 'white', '#e07a20'); // óculos de glaciar
    b.box(-0.0078, 0.0958, -0.0078, 0.0078, 0.1005, 0.0082, 'white', '#cfd6dc'); } }; // gola alta
DEF.deserto = { body: 'desert', legs: 'desert', hat: 'cap', hatCol: 'desert', boots: true, shoe: '#b08a5a', sole: '#6b4f33',
  paint(p) { p.at('front', () => { p.line([[40, 10], [40, 100]], 'rgba(0,0,0,.35)', 2); p.pocket(10, 26, 20, 18); p.pocket(50, 26, 20, 18); p.plate(51, 14); });
    p.at('armL', () => p.flag(9, 12, 22, 16)); p.at('armR', () => p.patch(20, 20, 9, '#8a6f48', '#f0e0b0')); p.at('legO', () => p.pocket(6, 26, 26, 28)); shades(p, '#2a2218', '#3a2a1a'); },
  add(b) { b.box(-0.0084, 0.0952, -0.0084, 0.0084, 0.1012, 0.0086, 'white', '#d8ceb0'); for (let i = 0; i < 4; i++) b.box(-0.0086, 0.0958 + i * 0.0014, 0.0084, 0.0086, 0.0964 + i * 0.0014, 0.0089, 'white', '#3a3a3a'); // lenço aos quadrados
    b.box(-0.004, 0.084, 0.0082, 0.004, 0.0955, 0.0104, 'white', '#d8ceb0'); } }; // ponta do lenço
DEF.farda_branca = { ...coat, body: '#f2f2ee', legs: '#f2f2ee', hat: 'bone', hatCol: '#f6f6f4', band: '#12141a', gloves: null,
  paint(p) { p.at('front', () => { p.rect(0, 0, 80, 7, '#e8e8e2'); p.line([[40, 7], [40, 100]], 'rgba(0,0,0,.25)', 1.5); p.buttons(40, [16, 32, 48, 64, 80], GOLD); p.pocket(10, 22, 18, 14); p.pocket(52, 22, 18, 14); p.wings(61, 14); p.ribbons(11, 15, false); }); },
  add(b) { platinas(b, '#12151d', true); b.box(-0.0076, 0.0975, -0.0076, 0.0076, 0.1018, 0.0078, 'white', '#f6f6f2'); } }; // gola alta fechada
DEF.piloto_caca = { body: '#5a6450', legs: '#5a6450', hat: 'capacete', hatCol: '#d9dcdc', visor: '#2a3440', boots: true, gloves: '#2a2a26', belt: '#3a4236',
  paint(p) { flight(p); p.at('front', () => { p.zip(8, '#b8a878'); p.patch(21, 26, 9, '#1d2a4a', '#c23a30'); p.rect(50, 20, 20, 10, '#2a2c26'); txt(p, 'ÁS', 60, 29, 9, '#d8d8d8'); });
    p.at('armL', () => p.flag(10, 6, 20, 12)); p.at('armR', () => p.patch(20, 22, 10, '#e0b030', '#1d2a4a')); p.at('hat', (_, w, h) => { p.rect(0, h * 0.4, w, 8, '#c23a30'); p.wings(w / 2, h * 0.2); }); },
  add(b) {
    for (const s of [1, -1]) { b.mir(s, 0.0016, 0.022, -0.0089, 0.0142, 0.0505, 0.0089, 'white', '#4a5240'); b.mir(s, 0.0016, 0.03, 0.0089, 0.0142, 0.0325, 0.0094, 'white', '#2a2e26'); } // fato anti-g por cima das pernas
    b.box(-0.0142, 0.0505, -0.0092, 0.0142, 0.0555, 0.0092, 'white', '#4a5240'); b.box(0.0142, 0.038, -0.002, 0.0158, 0.048, 0.003, 'white', '#3a3e36'); // cintura e válvula
    b.box(-0.0038, 0.1002, 0.0088, 0.0038, 0.1068, 0.0124, 'white', '#3e4440'); b.box(-0.0016, 0.0985, 0.0105, 0.0016, 0.1005, 0.0118, 'white', '#2a2c2a'); // máscara de oxigénio
    for (let i = 0; i < 5; i++) b.box(-0.0055 + i * 0.0006, 0.097 - i * 0.0038, 0.0108 - i * 0.0003, -0.003 + i * 0.0006, 0.0995 - i * 0.0038, 0.0128, 'white', '#2a2c2a'); // tubo
  } };
DEF.sar = { body: '#e8641e', legs: '#e8641e', hat: 'capacete', hatCol: '#f2f2f2', visor: '#2a3440', boots: true, gloves: '#1d1f26', belt: '#1d1f26',
  paint(p) { const RF = '#d0d6dc';
    p.at('front', () => { p.zip(8, '#2a2a2a'); p.rect(0, 64, 80, 5, RF); });
    p.at('back', () => { p.rect(0, 20, 80, 16, '#1d1f26'); txt(p, 'RESGATE', 40, 33, 12, '#f2f2f2'); p.rect(0, 64, 80, 5, RF); });
    for (const a of ['armL', 'armR']) p.at(a, (_, w) => { p.rect(0, 30, w, 5, RF); }); p.at('armL', () => p.flag(10, 6, 20, 12));
    for (const a of ['legF', 'legO', 'pant']) p.at(a, (_, w) => p.rect(0, 50, w, 5, RF)); p.at('legO', () => p.pocket(6, 18, 26, 24));
    p.at('hat', (_, w, h) => { p.rect(0, h * 0.45, w, 6, '#e8641e'); txt(p, '+', w / 2, h * 0.3, 20, '#c22030'); }); },
  add(b) { for (const s of [1, -1]) { b.mir(s, 0.0035, 0.07, 0.0094, 0.0158, 0.096, 0.0128, 'white', '#f2c81e'); b.mir(s, 0.0035, 0.07, -0.0124, 0.0158, 0.096, -0.0094, 'white', '#f2c81e'); } // colete salva-vidas
    b.box(-0.0024, 0.0715, 0.0118, 0.0024, 0.0765, 0.0134, 'white', '#b8bcc2'); } }; // argola do guincho
DEF.ghillie = { body: 'ghillie', legs: 'ghillie', hat: 'capuz', hatCol: 'ghillie', boots: true, shoe: '#2a2418', gloves: '#3a4030', noHair: true,
  paint(p) { p.at('face', () => { for (const [y, c] of [[14, '#3a4a22'], [28, '#5a6a32'], [34, '#2a3418']]) p.poly([[0, y], [48, y - 6], [48, y], [0, y + 5]], c); p.rect(13, 21, 7, 5, '#fff'); p.rect(29, 21, 7, 5, '#fff'); p.rect(15, 21, 4, 5, '#5a3a22'); p.rect(31, 21, 4, 5, '#5a3a22'); }); }, // cara pintada
  add(b) { tufts(b, 140, 4242, ['#4a5a2a', '#6a6a3a', '#3a3020', '#7a8a44', '#2a3418', '#5a4a2a']); } };
DEF.ops = { body: 'night', legs: 'night', hat: 'capacete', hatCol: '#2a2e2a', visor: false, boots: true, gloves: '#16171a', belt: '#16171a', noHair: true,
  paint(p) { p.at('face', () => { p.rect(0, 0, 48, 48, '#15161a'); p.rect(9, 18, 30, 11, SKIN); p.rect(9, 18, 30, 1, 'rgba(0,0,0,.5)'); for (const x of [13, 29]) { p.rect(x, 21, 7, 5, '#fff'); p.rect(x + 2, 21, 4, 5, '#3a4a5a'); p.rect(x + 3, 22, 2, 3, '#0a0a0a'); } }); // balaclava
    p.at('hair', () => p.rect(0, 0, 48, 48, '#15161a')); p.at('armL', () => { p.rect(8, 10, 24, 16, '#2a2c2a'); p.flag(11, 13, 18, 10); }); p.at('legO', () => p.pocket(6, 26, 26, 28)); },
  add(b) {
    const V = '#2c3028', P = '#3a3e34';
    b.box(-0.0158, 0.061, -0.0118, 0.0158, 0.095, 0.0118, 'white', V); for (const s of [1, -1]) b.mir(s, 0.0098, 0.094, -0.0108, 0.0145, 0.0985, 0.0108, 'white', V); // colete de placas + alças
    for (let i = 0; i < 3; i++) b.box(-0.0125 + i * 0.0088, 0.062, 0.0118, -0.0055 + i * 0.0088, 0.0745, 0.0146, 'white', P); // carregadores
    b.box(-0.011, 0.079, 0.0118, -0.003, 0.0895, 0.0132, 'white', '#1d2026'); b.box(0.003, 0.0805, 0.0118, 0.0105, 0.0885, 0.0126, 'white', '#4a5a8a'); // bolsa e emblema
    b.box(-0.0052, 0.1172, 0.0096, 0.0052, 0.1222, 0.0142, 'white', '#15171a'); for (const s of [1, -1]) { b.mir(s, 0.0008, 0.1115, 0.0118, 0.0046, 0.1185, 0.0168, 'white', '#20242a'); b.mir(s, 0.0014, 0.1124, 0.0167, 0.004, 0.1178, 0.0171, 'white', '#3aff6a'); } // visão noturna em baixo
  } };
// ---------- Caixa Palhaçada (troll) ----------
DEF.pijama = { body: 'pyjama', legs: 'pyjama', hat: 'gorro', hatCol: '#3a5aa0', pom: '#f4f4f4', shoe: '#c86a8a', sole: '#f4e0e8',
  paint(p) { p.at('front', () => { p.poly([[24, 0], [40, 16], [56, 0], [62, 6], [40, 22], [18, 6]], '#3a5aa0'); p.line([[40, 16], [40, 100]], 'rgba(0,0,0,.3)', 1.5); p.buttons(44, [30, 48, 66, 84], '#f4f4f4'); p.pocket(12, 28, 16, 14); }); },
  add(b) { for (const s of [1, -1]) b.mir(s, 0.0016, 0.0005, -0.0092, 0.0146, 0.0045, 0.0158, 'white', '#f0b8cc'); // pantufas felpudas
    b.ball(-0.0215, 0.064, 0.0205, 0.0042, 0.0048, 0.0036, 'white', '#a8764a'); b.ball(-0.0215, 0.0705, 0.0205, 0.0032, 0.003, 0.003, 'white', '#a8764a'); for (const s of [1, -1]) b.ball(-0.0215 + s * 0.0025, 0.0732, 0.0205, 0.0012, 0.0012, 0.0012, 'white', '#8a5a34'); } }; // ursinho na mão
DEF.havaiano = { body: 'hawaii', legs: '#d8c8a0', short: true, hat: 'panama', hatCol: '#e0c880', brim: '#d8bc6a', brimR: 0.0215, hatBand: '#c22030', shoe: SKIN, sole: '#2a8ad0',
  paint(p) { for (const a of ['legF', 'legO', 'pant']) p.at(a, (_, w, h) => { p.rect(0, h * 0.42, w, h * 0.58, SKIN); p.rect(0, h * 0.42, w, 2, 'rgba(0,0,0,.2)'); });
    p.at('front', () => { p.poly([[26, 0], [54, 0], [40, 18]], SKIN); p.line([[40, 18], [40, 100]], 'rgba(0,0,0,.3)', 1.5); p.buttons(44, [34, 56, 78], '#f4f4f4'); }); shades(p, '#1a1a1a', '#e05a2a');
    p.at('hat', (_, w, h) => { for (let i = 0; i < w; i += 6) p.rect(i, 0, 2, h, 'rgba(120,90,30,.25)'); }); },
  add(b) { const C = ['#ff5a7a', '#ffd23a', '#ffffff', '#ff8a3a', '#c05ad8']; // colar de flores
    for (let i = 0; i < 11; i++) { const t = i / 5 - 1, x = t * 0.0098, y = 0.0968 - (1 - t * t) * 0.0135; b.box(x - 0.0019, y - 0.0019, 0.0094, x + 0.0019, y + 0.0019, 0.0122, 'white', C[i % 5]); } // à frente, em U
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) b.mir(s, 0.0072 + i * 0.0001, 0.0975, -0.0085 + i * 0.006, 0.0108, 0.1005, -0.0048 + i * 0.006, 'white', C[(i + 2) % 5]); } }; // por cima dos ombros
DEF.banana = { body: '#f2d43a', legs: '#f2d43a', hat: 'capuz', hatCol: '#f2d43a', hoodRim: '#c8a020', shoe: '#f2d43a', sole: '#5a4a1a', gloves: '#f2d43a', noHair: true,
  paint(p) { const spot = (x, y, r) => p.dot(x, y, r, 'rgba(90,70,20,.55)');
    p.at('front', () => { spot(14, 70, 3); spot(60, 30, 2.4); spot(52, 84, 2); p.line([[20, 0], [16, 100]], 'rgba(160,120,20,.35)', 2); p.line([[60, 0], [64, 100]], 'rgba(160,120,20,.35)', 2); });
    p.at('back', () => { spot(30, 40, 3); spot(58, 76, 2.5); }); p.at('hat', (_, w, h) => { spot(w * 0.3, h * 0.5, 3); spot(w * 0.7, h * 0.3, 2); }); },
  add(b) { b.cyl(0.1245, 0.1312, 0.0062, 0.0035, 0, 'white', '#e8c82a'); b.cyl(0.1312, 0.1385, 0.0028, 0.0022, 0.0008, 'white', '#5a4a1a', 8); // pé da banana
    for (const s of [1, -1]) b.mir(s, 0.0165, 0.08, -0.004, 0.0178, 0.0985, 0.004, 'white', '#e8c82a'); } };
DEF.palhaco = { body: 'dots', legs: '#2a6ad8', sleeve: 'dots', hat: 'none', hair: '#ff6a1a', shoe: '#e8283a', sole: '#1a1a1a', gloves: '#f6f6f6', belt: '#e8283a',
  paint(p) { p.at('face', () => { p.rect(4, 10, 40, 34, '#f8f4f0'); p.poly([[16, 14], [19, 23], [16, 32], [13, 23]], '#2a6ad8'); p.poly([[32, 14], [35, 23], [32, 32], [29, 23]], '#2a6ad8');
      for (const x of [13, 29]) { p.rect(x, 21, 7, 5, '#fff'); p.rect(x + 2, 21, 4, 5, '#3a6a2a'); p.rect(x + 3, 22, 2, 3, '#140c08'); }
      p.poly([[12, 36], [24, 42], [36, 36], [34, 40], [24, 45], [14, 40]], '#e8283a'); });
    p.at('pant', (_, w) => p.rect(0, 0, w, 10, '#ffd23a')); p.at('legF', () => p.rect(0, 0, 40, 6, '#ffd23a')); },
  add(b) {
    b.ball(0, 0.1075, 0.0102, 0.0026, 0.0026, 0.0026, 'white', '#e8283a'); // nariz
    for (const s of [1, -1]) { b.ball(s * 0.011, 0.1125, -0.001, 0.0045, 0.006, 0.0075, 'white', '#ff6a1a'); b.mir(s, 0.0018, 0, 0.012, 0.0142, 0.0062, 0.0215, 'white', '#e8283a'); } // peruca e sapatos enormes
    b.box(-0.0085, 0.0922, 0.0092, 0.0085, 0.0985, 0.0118, 'white', '#ffd23a'); b.box(-0.0018, 0.0932, 0.0116, 0.0018, 0.0975, 0.0128, 'white', '#e8283a'); // laço gigante
    for (const y of [0.083, 0.072, 0.061]) b.ball(0, y, 0.0102, 0.0021, 0.0021, 0.0016, 'white', '#e8283a'); // pompons
  } };
DEF.astronauta = { body: '#eceeef', legs: '#eceeef', hat: 'astro', boots: true, shoe: '#dcdcdc', sole: '#8a9098', gloves: '#e0e2e4', noHair: true,
  paint(p) { p.at('front', () => { p.line([[40, 0], [40, 100]], 'rgba(0,0,0,.18)', 1.5); p.rect(8, 6, 18, 12, '#2a5fb0'); for (let i = 0; i < 5; i++) p.rect(10 + i * 3, 9, 1, 6, '#f4f4f4'); p.flag(56, 8, 16, 11); });
    for (const a of ['armL', 'armR']) p.at(a, (_, w) => { p.rect(0, 26, w, 3, '#c22030'); p.rect(0, 44, w, 3, '#2a5fb0'); });
    for (const a of ['legF', 'legO']) p.at(a, (_, w) => { p.rect(2, 36, w - 4, 14, '#d8dade'); p.rect(0, 70, w, 3, '#c22030'); }); },
  add(b) { b.box(-0.0135, 0.06, -0.0185, 0.0135, 0.0985, -0.0095, 'white', '#f2f3f4'); for (const s of [1, -1]) b.mir(s, 0.004, 0.064, -0.0192, 0.0105, 0.078, -0.0184, 'white', '#9aa4ae'); // mochila de suporte de vida
    b.box(-0.0085, 0.064, 0.0094, 0.0085, 0.076, 0.0135, 'white', '#d0d4d8'); const L = ['#ff3a3a', '#3aff6a', '#3a8aff', '#ffd23a'];
    L.forEach((c, i) => b.box(-0.0068 + i * 0.0036, 0.0715, 0.0134, -0.0045 + i * 0.0036, 0.0738, 0.0141, 'white', c)); // painel de comandos ao peito
    for (const s of [1, -1]) b.mir(s, 0.0062, 0.092, 0.0094, 0.0098, 0.0955, 0.0128, 'white', '#9aa4ae'); } };
DEF.dino = { body: 'scales', legs: 'scales', sleeve: 'scales', hat: 'capuz', hatCol: 'scales', shoe: '#2e7024', sole: '#f4f0c8', gloves: '#3a8a2e', noHair: true,
  paint(p) { p.at('front', () => { p.poly([[18, 6], [62, 6], [58, 100], [22, 100]], '#d8e0a0'); for (let y = 14; y < 100; y += 10) p.line([[22, y], [58, y]], 'rgba(90,110,40,.45)', 1.5); }); },
  add(b) {
    for (const s of [1, -1]) { b.ball(s * 0.0052, 0.1262, 0.0058, 0.0026, 0.0026, 0.0026, 'white', '#ffffff'); b.ball(s * 0.0052, 0.1264, 0.0082, 0.0012, 0.0012, 0.0008, 'white', '#111111'); } // olhos no capuz
    for (let i = 0; i < 7; i++) { const x = -0.0084 + i * 0.0028; b.box(x - 0.0009, 0.1112, 0.0098, x + 0.0009, 0.1136, 0.0112, 'white', '#f8f8f0'); } // dentes
    for (let i = 0; i < 7; i++) { const y = 0.124 - i * 0.0105, h = 0.0034 - i * 0.0002, z = i < 2 ? -0.0104 : -0.0095; b.box(-0.0008, y - h, z - h * 0.9, 0.0008, y + h, z, 'white', '#e8a020'); } // picos nas costas
    for (let i = 0; i < 6; i++) { const t = i / 5, w = 0.0062 * (1 - t * 0.75), y = 0.052 - t * 0.04, z = -0.0095 - t * 0.03 - 0.003; b.box(-w, y - w * 0.8, z - 0.0035, w, y + w * 0.8, z + 0.0035, 'white', i & 1 ? '#3a8a2e' : '#4aa03a');
      b.box(-0.0007, y + w * 0.8, z - 0.0018, 0.0007, y + w * 0.8 + 0.0022, z + 0.0018, 'white', '#e8a020'); } // cauda
  } };
DEF.disco = { body: 'sequin', legs: '#f4f4f4', hat: 'afro', shoe: '#f4f4f4', sole: '#d0a020', belt: '#f4f4f4', buckle: true, noHair: true,
  paint(p) { p.at('front', () => { p.poly([[22, 0], [58, 0], [40, 46]], SKIN); p.line([[34, 14], [40, 30], [46, 14]], 'rgba(60,30,20,.45)', 2); p.dot(40, 36, 4.5, GOLD); p.dot(40, 36, 2.4, '#fff0b0'); p.line([[28, 0], [40, 34], [52, 0]], GOLD, 1); }); shades(p, '#d0a020', '#ff3a9a'); },
  add(b) {
    for (const s of [1, -1]) b.quad(s > 0 ? [[0.0035, 0.097, 0.0098], [0.0165, 0.0985, 0.0098], [0.0172, 0.0855, 0.0118], [0.0072, 0.082, 0.0118]] : [[-0.0165, 0.0985, 0.0098], [-0.0035, 0.097, 0.0098], [-0.0072, 0.082, 0.0118], [-0.0172, 0.0855, 0.0118]], [0, 0.4, 0.92], 'white', [[0, 0], [1, 0], [1, 1], [0, 1]], '#f4f4f4'); // gola enorme
    for (const s of [1, -1]) b.mir(s, 0.0006, 0.0055, -0.0096, 0.0154, 0.022, 0.0098, 'white', '#f0f0f0'); // boca de sino
    for (const s of [1, -1]) b.mir(s, 0.002, 0, -0.0088, 0.014, 0.0045, 0.0142, 'white', '#d0a020'); // sola de plataforma
  } };
DEF.capitao = { body: '#1a4ab0', legs: '#1a4ab0', hat: 'none', hair: '#1a1210', boots: true, shoe: '#c8201a', sole: '#7a1010', gloves: '#e8c020', belt: '#e8c020', buckle: true,
  paint(p) { p.at('face', () => { p.poly([[6, 17], [42, 17], [42, 28], [24, 30], [6, 28]], '#c8201a'); for (const x of [13, 29]) { p.rect(x, 21, 7, 5, '#fff'); p.rect(x + 2, 21, 4, 5, '#2a4a8a'); p.rect(x + 3, 22, 2, 3, '#0a0a0a'); } }); // máscara
    p.at('front', () => { p.dot(40, 38, 20, '#e8c020'); p.dot(40, 38, 17, '#c8201a'); // bacalhau ao peito
      p.poly([[24, 38], [32, 31], [48, 31], [54, 38], [48, 45], [32, 45]], '#e8e0c8'); p.poly([[54, 38], [60, 31], [60, 45]], '#e8e0c8'); p.dot(29, 36, 1.4, '#1a1a1a'); p.line([[36, 35], [46, 35]], 'rgba(0,0,0,.25)'); p.line([[36, 41], [46, 41]], 'rgba(0,0,0,.25)'); });
    p.at('pant', (_, w) => p.rect(0, 0, w, 18, '#c8201a')); p.at('legF', (_, w) => p.rect(0, 0, w, 12, '#c8201a')); p.at('legO', (_, w) => p.rect(0, 0, w, 12, '#c8201a')); },
  add(b) {
    b.box(-0.0182, 0.024, -0.0128, 0.0182, 0.0975, -0.0104, 'white', '#c8201a'); b.box(-0.0175, 0.022, -0.0122, 0.0175, 0.0245, -0.0106, 'white', '#e8c020'); // capa
    for (const s of [1, -1]) b.mir(s, 0.0098, 0.0955, -0.0108, 0.017, 0.0995, 0.0, 'white', '#c8201a'); // pontas da capa nos ombros
    for (const s of [1, -1]) b.mir(s, 0.0166, 0.0635, -0.0065, 0.0262, 0.0745, 0.0125, 'white', '#e8c020'); // luvas altas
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
  none(b, d) { const hc = d.hair || '#3a2a1e'; b.box(-0.0092, 0.1135, -0.0094, 0.0092, 0.1215, 0.0086, 'white', hc); b.box(-0.0092, 0.117, 0.0086, 0.0092, 0.1212, 0.0094, 'white', hc); },
  cap(b) { b.cyl(0.113, 0.1245, 0.0119, 0.0112, -0.0004, 'hat'); b.box(-0.0085, 0.1135, 0.0085, 0.0085, 0.1148, 0.0185, 'hat'); },
  panama(b, d) { b.cyl(0.113, 0.1255, 0.0118, 0.0104, 0, 'hat'); b.cyl(0.1118, 0.1138, d.brimR || 0.0198, 0.0116, 0, 'hat', d.brim || '#d8d8d8'); if (d.brim) b.cyl(0.1138, 0.117, 0.0119, 0.0117, 0, 'white', d.hatBand || '#2a1a10'); },
  boina(b) { b.cyl(0.1125, 0.1155, 0.0112, 0.0114, 0, 'white', '#1a1c14'); b.ball(-0.0022, 0.1168, 0.0002, 0.0122, 0.0036, 0.0116, 'hat'); b.box(0.0045, 0.1148, 0.0108, 0.0072, 0.1178, 0.0118, 'white', GOLD); }, // boina descaída para a direita + emblema
  capacete(b, d) { // capacete de voo/tático: copa, abas nas orelhas e viseira (escura ou subida)
    b.cyl(0.1085, 0.1215, 0.0112, 0.0108, -0.0004, 'hat'); b.ball(0, 0.1212, -0.0004, 0.0108, 0.0048, 0.0108, 'hat');
    for (const s of [1, -1]) b.mir(s, 0.0086, 0.1015, -0.0072, 0.0109, 0.112, 0.0058, 'hat');
    if (d.visor !== false) b.box(-0.0095, 0.1118, 0.0086, 0.0095, 0.1172, 0.0124, 'white', d.visor || '#20262e');
  },
  capuz(b, d) { // capuz que deixa a cara à mostra
    b.box(-0.0104, 0.0985, -0.0104, 0.0104, 0.1248, -0.004, 'hat'); for (const s of [1, -1]) b.mir(s, 0.0088, 0.0985, -0.004, 0.0106, 0.1248, 0.0099, 'hat');
    b.box(-0.0104, 0.1138, -0.004, 0.0104, 0.1248, 0.0104, 'hat'); if (d.hoodRim) b.box(-0.0106, 0.1134, 0.0099, 0.0106, 0.1146, 0.0108, 'white', d.hoodRim);
  },
  gorro(b, d) { b.cyl(0.1125, 0.116, 0.0117, 0.0117, 0, 'white', d.pom || '#f4f4f4'); b.cyl(0.116, 0.1345, 0.0113, 0.0018, -0.002, 'hat', null, 12, -0.006); b.ball(0, 0.1318, -0.0108, 0.0032, 0.0032, 0.0032, 'white', d.pom || '#f4f4f4'); }, // barrete de dormir caído para trás
  astro(b) { b.ball(0, 0.1075, 0, 0.0138, 0.0138, 0.0138, 'white', '#f2f3f4', 14, 9); b.box(-0.0084, 0.1018, 0.0098, 0.0084, 0.115, 0.0141, 'white', '#c89a38'); b.box(-0.0074, 0.113, 0.0139, -0.0035, 0.1142, 0.0144, 'white', '#fff2c0'); b.cyl(0.094, 0.0975, 0.0108, 0.0112, 0, 'white', '#9aa4ae'); },
  afro(b) { b.ball(0, 0.1172, -0.0016, 0.0148, 0.0108, 0.0138, 'white', '#2a1a10', 12, 7); b.box(-0.0006, 0.1185, 0.0088, 0.006, 0.126, 0.0122, 'white', '#f4c8a0'); }, // com o pente espetado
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
  head(p, d.hair || '#3a2a1e', fem); if (d.paint) d.paint(p, fem);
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
  if (fem && !d.noHair) { const hc = d.hair || '#3a2a1e'; b.box(-0.0093, 0.0965, -0.0112, 0.0093, 0.114, -0.0078, 'white', hc); b.box(-0.0045, 0.082, -0.013, 0.0045, 0.0985, -0.0095, 'white', hc); for (const s of [1, -1]) b.mir(s, 0.0086, 0.0965, -0.0085, 0.0104, 0.1138, 0.0035, 'white', hc); } // cabelo comprido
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
