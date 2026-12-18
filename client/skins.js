// Skins (arma, escudo, AWP e faca), caixas, raridades e probabilidades. Tudo procedural: cada skin é um padrão desenhado em canvas
// e aplicado às peças por projeção triplanar (sem ficheiros de imagem). O src/build.js mete este ficheiro no index.html;
// o servidor usa só o catálogo (ids, raridades, caixas) e o sorteio — quem decide o que sai da caixa é sempre o servidor.
(function (root) {
'use strict';
const RARITY = [ // p = probabilidade (%) de cada raridade ao abrir uma caixa
  { name: 'Comum', color: '#b0b8c4', p: 55, sell: 8 },
  { name: 'Invulgar', color: '#4b8bff', p: 25, sell: 20 },
  { name: 'Rara', color: '#8847ff', p: 13, sell: 50 },
  { name: 'Épica', color: '#d32ce6', p: 5.5, sell: 140 },
  { name: 'Lendária', color: '#eb4b4b', p: 1.2, sell: 400 },
  { name: '★ Faca', color: '#e4ae39', p: 0.3, sell: 1500 },
];
// "gun" é a USP (a pistola com que todos começam): as skins da antiga arma laser passaram para ela; cada arma tem o seu espaço
const SLOTS = ['gun', 'glock', 'c96', 'evo', 'nova', 'ak47', 'hk416', 'g36', 'hkg3', 'laser', 'awp', 'sword', 'shield', 'knife', 'wings'];
const SLOT_NAME = { gun: 'Pistola (USP)', glock: 'Glock 18', c96: 'Mauser C96', evo: 'Scorpion Evo 3', nova: 'Benelli Supernova', ak47: 'AK-47', hk416: 'HK416', g36: 'HK G36', hkg3: 'HK G3', laser: 'Laser', awp: 'Espingarda de precisão (AWP)', sword: 'Espada longa', shield: 'Escudo', knife: 'Faca', wings: 'Asas' };
const CRATES = {
  mil: { name: 'Caixa Esquadra', desc: 'Skins militares a sério: camuflados, carbono, insígnias e ouro de oficial.', color: '#5a7a3a', price: 120 },
  fan: { name: 'Caixa Delírio', desc: 'Skins troll, fantásticas e fascinantes: néon, galáxias, pizza… e a lenda do dragão.', color: '#c03ad0', price: 120 },
  farda: { name: 'Caixa Fardas', desc: 'Uniformes militares: paraquedista, ártico, piloto de caça… até às Operações Especiais.', color: '#3a5a7a', price: 120, uni: true },
  palha: { name: 'Caixa Palhaçada', desc: 'Uniformes troll: pijama, banana, palhaço, dinossauro… e o lendário Capitão Bacalhau.', color: '#e8902a', price: 120, uni: true },
};
// p = padrão (t = tipo, c = cores), m = metal, r = rugosidade, g = brilho próprio (néon)
const LIST = [
  // ---------- Caixa Esquadra (militar) ----------
  { id: 'g_fap', w: 'gun', crate: 'mil', r: 0, name: 'Camuflado FAP', p: { t: 'camo', c: ['#4b5a32', '#2f3a22', '#6b6a44', '#1f241a'] } },
  { id: 'g_deserto', w: 'gun', crate: 'mil', r: 0, name: 'Deserto', p: { t: 'camo', c: ['#c2a878', '#9a7f55', '#d8c49a', '#7a6242'] } },
  { id: 's_naval', w: 'shield', crate: 'mil', r: 0, name: 'Cinzento Naval', p: { t: 'solid', c: ['#5d6670'] }, m: 0.55, r2: 0.45 },
  { id: 'a_oliva', w: 'awp', crate: 'mil', r: 0, name: 'Verde Oliva', p: { t: 'solid', c: ['#55603a'] } },
  { id: 'g_artico', w: 'gun', crate: 'mil', r: 1, name: 'Ártico', p: { t: 'digital', c: ['#e8edf0', '#a9b4bd', '#7d8a95', '#ffffff'] } },
  { id: 'g_urbano', w: 'gun', crate: 'mil', r: 1, name: 'Digital Urbano', p: { t: 'digital', c: ['#6b737c', '#3d434a', '#9aa3ab', '#2a3a52'] } },
  { id: 's_camo', w: 'shield', crate: 'mil', r: 1, name: 'Camuflado de Campanha', p: { t: 'camo', c: ['#a39a6c', '#6f7c45', '#4a5232', '#c9bc8a'] } },
  { id: 'a_noturna', w: 'awp', crate: 'mil', r: 1, name: 'Operação Noturna', p: { t: 'digital', c: ['#1d2229', '#2b333d', '#11151a', '#3a4654'] } },
  { id: 'g_carbono', w: 'gun', crate: 'mil', r: 2, name: 'Fibra de Carbono', p: { t: 'carbon', c: ['#1a1c20', '#3a3e46'] }, m: 0.4, r2: 0.3 },
  { id: 'g_comando', w: 'gun', crate: 'mil', r: 2, name: 'Comando', p: { t: 'tiger', c: ['#3d4a2a', '#14180f'] } },
  { id: 's_kevlar', w: 'shield', crate: 'mil', r: 2, name: 'Kevlar', p: { t: 'carbon', c: ['#8a7442', '#c9aa66'] }, m: 0.2, r2: 0.5 },
  { id: 'a_tigre', w: 'awp', crate: 'mil', r: 2, name: 'Tigre Caçador', p: { t: 'tiger', c: ['#d08a2a', '#1a120a'] } },
  { id: 'g_esquadrilha', w: 'gun', crate: 'mil', r: 3, name: 'Esquadrilha', p: { t: 'stripes', c: ['#f2f4f7', '#1d4fa3', '#f2f4f7', '#c8202a'] }, m: 0.35, r2: 0.25 },
  { id: 's_cruz', w: 'shield', crate: 'mil', r: 3, name: 'Cruz de Cristo', p: { t: 'cross', c: ['#eef0f2', '#c3141c'] } },
  { id: 'g_marechal', w: 'gun', crate: 'mil', r: 4, name: 'Marechal', p: { t: 'ornate', c: ['#141a2e', '#e8c24a'] }, m: 0.6, r2: 0.25 },
  { id: 'a_aguia', w: 'awp', crate: 'mil', r: 4, name: 'Águia Real', p: { t: 'ornate', c: ['#3a2414', '#f0c95a'] }, m: 0.55, r2: 0.28 },
  // ---------- Caixa Delírio (troll / fantástica) ----------
  { id: 'g_chiclete', w: 'gun', crate: 'fan', r: 0, name: 'Pastilha Elástica', p: { t: 'spots', c: ['#ff7ab8', '#ffffff', '#ffd1e6'] }, r2: 0.25 },
  { id: 'g_cartao', w: 'gun', crate: 'fan', r: 0, name: 'Cartão Canelado', p: { t: 'cardboard', c: ['#b88a55', '#8a6238', '#d8c08a'] }, m: 0, r2: 0.9 },
  { id: 's_pizza', w: 'shield', crate: 'fan', r: 0, name: 'Pizza Margherita', p: { t: 'pizza', c: ['#d8442a', '#f6e3a0', '#2f8a3a'] }, m: 0, r2: 0.7 },
  { id: 'a_arcoiris', w: 'awp', crate: 'fan', r: 0, name: 'Arco-Íris', p: { t: 'bands', c: ['#e8383d', '#f38b2a', '#f7d538', '#4cc24a', '#2f8ae0', '#8a4ad8'] } },
  { id: 'g_banana', w: 'gun', crate: 'fan', r: 1, name: 'Banana Madura', p: { t: 'spots', c: ['#f2d23a', '#5a3a14', '#e8c02a'] }, r2: 0.5 },
  { id: 's_troll', w: 'shield', crate: 'fan', r: 1, name: 'Smiley Troll', p: { t: 'smiley', c: ['#ffd52a', '#1a1a1a'] } },
  { id: 'a_zebra', w: 'awp', crate: 'fan', r: 1, name: 'Zebra Disco', p: { t: 'tiger', c: ['#f4f4f4', '#ff2aa6'] } },
  { id: 'g_miami', w: 'gun', crate: 'fan', r: 2, name: 'Néon Miami', p: { t: 'neon', c: ['#1a0f2e', '#ff3ab0', '#28e6ff'] }, g: 0.9 },
  { id: 's_disco', w: 'shield', crate: 'fan', r: 2, name: 'Bola de Espelhos', p: { t: 'disco', c: ['#cfd6e0', '#7a8aa8', '#ffffff', '#ff9adf'] }, m: 0.85, r2: 0.12 },
  { id: 'a_lava', w: 'awp', crate: 'fan', r: 2, name: 'Lava', p: { t: 'lava', c: ['#120806', '#ff6a10', '#ffd040'] }, g: 1.1 },
  { id: 'g_galaxia', w: 'gun', crate: 'fan', r: 3, name: 'Galáxia', p: { t: 'galaxy', c: ['#090a24', '#7a3ad8', '#2a8ae8', '#ff5ac8'] }, g: 0.55 },
  { id: 's_unicornio', w: 'shield', crate: 'fan', r: 3, name: 'Unicórnio', p: { t: 'unicorn', c: ['#ffb3d9', '#b3e0ff', '#d9b3ff', '#fff3b3'] }, g: 0.15 },
  { id: 'a_androide', w: 'awp', crate: 'fan', r: 3, name: 'Androide', note: 'inspirada na Asiimov', p: { t: 'android', c: ['#f2f2ee', '#f06a1a', '#16171a', '#8a8f96'] }, m: 0.2, r2: 0.35 },
  { id: 'g_holo', w: 'gun', crate: 'fan', r: 4, name: 'Holograma', p: { t: 'holo', c: [] }, g: 0.45, m: 0.6, r2: 0.2 },
  { id: 'a_dragao', w: 'awp', crate: 'fan', r: 4, name: 'Lenda do Dragão', note: 'inspirada na Dragon Lore', p: { t: 'dragon', c: ['#d8d2b0', '#b8281a', '#e8b030', '#3a6a4a'] }, m: 0.3, r2: 0.35 },
  // ---------- armas novas: 2 skins por caixa para cada uma ----------
  { id: 'c_bronze', w: 'c96', crate: 'mil', r: 0, name: 'Bronze de 1896', p: { t: 'brushed', c: ['#8a6a3a'] }, m: 0.7, r2: 0.35 },
  { id: 'c_oficial', w: 'c96', crate: 'mil', r: 3, name: 'Oficial', p: { t: 'ornate', c: ['#1a1410', '#d8b050'] }, m: 0.55, r2: 0.3 },
  { id: 'c_bolacha', w: 'c96', crate: 'fan', r: 0, name: 'Bolacha Maria', p: { t: 'cardboard', c: ['#e0b878', '#b8894a', '#f0d29a'] }, m: 0, r2: 0.8 },
  { id: 'c_fantasma', w: 'c96', crate: 'fan', r: 2, name: 'Fantasma', p: { t: 'holo', c: [] }, g: 0.35, m: 0.5, r2: 0.25 },
  { id: 'gl_urbano', w: 'glock', crate: 'mil', r: 0, name: 'Urbano', p: { t: 'digital', c: ['#4a4e52', '#2a2c30', '#7a7e84', '#1a1c1e'] } },
  { id: 'gl_policia', w: 'glock', crate: 'mil', r: 2, name: 'Polícia', p: { t: 'stripes', c: ['#141a2a', '#3a5aa0', '#141a2a', '#e8e8f0'] }, m: 0.3, r2: 0.4 },
  { id: 'gl_pastel', w: 'glock', crate: 'fan', r: 1, name: 'Pastel de Nata', p: { t: 'spots', c: ['#f0c868', '#8a4a1a', '#f8e0a0'] }, r2: 0.5 },
  { id: 'gl_arcoiris', w: 'glock', crate: 'fan', r: 3, name: 'Arco-Íris', p: { t: 'bands', c: ['#ff4a4a', '#ffd23a', '#4aff8a', '#4a8aff'] }, g: 0.5 },
  { id: 'e_mata', w: 'evo', crate: 'mil', r: 0, name: 'Mata', p: { t: 'camo', c: ['#3e4a2c', '#5a6a3a', '#2a3020', '#7a7448'] } },
  { id: 'e_noite', w: 'evo', crate: 'mil', r: 2, name: 'Visão Noturna', p: { t: 'digital', c: ['#0e1a10', '#1e3a20', '#3aff6a', '#12261a'] }, g: 0.35 },
  { id: 'e_chiclete', w: 'evo', crate: 'fan', r: 1, name: 'Pastilha de Morango', p: { t: 'spots', c: ['#ff5a8a', '#ffffff', '#ff9ab8'] }, r2: 0.3 },
  { id: 'e_vapor', w: 'evo', crate: 'fan', r: 3, name: 'Vaporwave', p: { t: 'neon', c: ['#2a0a3a', '#ff6ad5', '#6af0ff'] }, g: 0.8 },
  { id: 'h4_areia', w: 'hk416', crate: 'mil', r: 1, name: 'Areia do Deserto', p: { t: 'digital', c: ['#c8b088', '#a08858', '#e0d0a8', '#7a6a48'] } },
  { id: 'h4_forcas', w: 'hk416', crate: 'mil', r: 4, name: 'Forças Especiais', p: { t: 'tiger', c: ['#1a1c1e', '#6a7a3a'] }, m: 0.4, r2: 0.3 },
  { id: 'h4_bd', w: 'hk416', crate: 'fan', r: 0, name: 'Banda Desenhada', p: { t: 'smiley', c: ['#f4f0e0', '#1a1a1a'] } },
  { id: 'h4_magma', w: 'hk416', crate: 'fan', r: 4, name: 'Magma', p: { t: 'lava', c: ['#140604', '#ff3a10', '#ffb030'] }, g: 1.0 },
  { id: 'ak_madeira', w: 'ak47', crate: 'mil', r: 0, name: 'Madeira Velha', p: { t: 'brushed', c: ['#6a4a2a'] }, m: 0.2, r2: 0.6 },
  { id: 'ak_vermelha', w: 'ak47', crate: 'mil', r: 3, name: 'Estrela Vermelha', p: { t: 'ornate', c: ['#1a1414', '#c02a1a'] }, m: 0.4, r2: 0.35 },
  { id: 'ak_azulejo', w: 'ak47', crate: 'fan', r: 1, name: 'Azulejo', p: { t: 'marble', c: ['#f0f4f8', '#2a5aa8', '#8ab0e0'] }, r2: 0.3 },
  { id: 'ak_neon', w: 'ak47', crate: 'fan', r: 4, name: 'Néon Tóxico', p: { t: 'neon', c: ['#0a1a0a', '#6aff3a', '#e0ff4a'] }, g: 0.9 },
  { id: 'n_caca', w: 'nova', crate: 'mil', r: 0, name: 'Caça ao Javali', p: { t: 'camo', c: ['#5a4a2e', '#3a3220', '#7a6a42', '#2a2418'] } },
  { id: 'n_guarda', w: 'nova', crate: 'mil', r: 3, name: 'Guarda Republicana', p: { t: 'stripes', c: ['#1a2a1a', '#c8a040', '#1a2a1a', '#c8a040'] }, m: 0.4, r2: 0.35 },
  { id: 'n_sardinha', w: 'nova', crate: 'fan', r: 1, name: 'Sardinha Assada', p: { t: 'bands', c: ['#9ab0c0', '#e0e8ee', '#5a7080', '#c0d0da'] }, m: 0.5, r2: 0.3 },
  { id: 'n_trovao', w: 'nova', crate: 'fan', r: 4, name: 'Trovão', p: { t: 'neon', c: ['#0a0a1a', '#ffe23a', '#6ab0ff'] }, g: 0.9 },
  { id: 'g36_alpino', w: 'g36', crate: 'mil', r: 0, name: 'Alpino', p: { t: 'camo', c: ['#d8dde0', '#9aa4aa', '#f4f6f8', '#6a747a'] } },
  { id: 'g36_carbono', w: 'g36', crate: 'mil', r: 2, name: 'Carbono Azul', p: { t: 'carbon', c: ['#141a26', '#2a4a7a'] }, m: 0.4, r2: 0.3 },
  { id: 'g36_gelado', w: 'g36', crate: 'fan', r: 1, name: 'Gelado de Pistácio', p: { t: 'bands', c: ['#b8e0a0', '#f4e8c8', '#f0a8c0', '#b8e0a0'] }, r2: 0.6 },
  { id: 'g36_espelhos', w: 'g36', crate: 'fan', r: 3, name: 'Discoteca', p: { t: 'disco', c: ['#c8d0e0', '#6a7aa0', '#ffffff', '#8affe0'] }, m: 0.85, r2: 0.12 },
  { id: 'g3_ultramar', w: 'hkg3', crate: 'mil', r: 1, name: 'Ultramar', p: { t: 'camo', c: ['#6a6a3a', '#4a3a22', '#8a8050', '#2a2a1a'] } },
  { id: 'g3_quinas', w: 'hkg3', crate: 'mil', r: 3, name: 'Quinas', p: { t: 'cross', c: ['#1a3a8a', '#f0f2f4'] } },
  { id: 'g3_pizza', w: 'hkg3', crate: 'fan', r: 0, name: 'Pizza Quatro Queijos', p: { t: 'pizza', c: ['#f0d070', '#fff4c0', '#c89a3a'] }, m: 0, r2: 0.7 },
  { id: 'g3_nebulosa', w: 'hkg3', crate: 'fan', r: 2, name: 'Nebulosa', p: { t: 'galaxy', c: ['#0a0a1e', '#3a8ae8', '#e83a8a', '#8a3ae8'] }, g: 0.5 },
  { id: 'l_tropa', w: 'laser', crate: 'mil', r: 0, name: 'Verde Tropa', p: { t: 'solid', c: ['#4a5a34'] } },
  { id: 'l_alerta', w: 'laser', crate: 'mil', r: 2, name: 'Alerta Vermelho', p: { t: 'stripes', c: ['#1a1a1a', '#e8c020', '#1a1a1a', '#e8c020'] } },
  { id: 'l_plasma', w: 'laser', crate: 'fan', r: 1, name: 'Plasma', p: { t: 'neon', c: ['#06101e', '#2af0ff', '#8a5aff'] }, g: 0.9 },
  { id: 'l_cometa', w: 'laser', crate: 'fan', r: 4, name: 'Cometa', p: { t: 'galaxy', c: ['#04040e', '#ffb03a', '#3ad8ff', '#ff5ac8'] }, g: 0.6 },
  { id: 'sw_templario', w: 'sword', crate: 'mil', r: 1, name: 'Templário', p: { t: 'cross', c: ['#e8e8e8', '#b8141c'] }, m: 0.6, r2: 0.3 },
  { id: 'sw_damasco', w: 'sword', crate: 'mil', r: 4, name: 'Aço de Damasco', p: { t: 'marble', c: ['#4a4e56', '#c8ccd4', '#2a2c30'] }, m: 0.9, r2: 0.2 },
  { id: 'sw_baguete', w: 'sword', crate: 'fan', r: 0, name: 'Baguete', p: { t: 'cardboard', c: ['#d89a4a', '#a8682a', '#f0c88a'] }, m: 0, r2: 0.85 },
  { id: 'sw_arcoiris', w: 'sword', crate: 'fan', r: 3, name: 'Lâmina Arco-Íris', p: { t: 'fade', c: ['#ff3a3a', '#ffd23a', '#3aff6a', '#3a8aff', '#b03aff'] }, m: 0.8, r2: 0.15 },
];
// ---------- asas (Lendárias): as únicas peças que mudam o jogo; as regras do voo estão em WING (aqui em baixo) ----------
LIST.push(
  { id: 'x_fap', w: 'wings', crate: 'mil', r: 4, name: 'Asas da Força Aérea', note: 'salta e carrega outra vez no ar: voas sem levar dano', p: { t: 'stripes', c: ['#eef1f5', '#1d4fa3', '#eef1f5', '#c8202a'] }, m: 0.2, r2: 0.45 },
  { id: 'x_dragao', w: 'wings', crate: 'fan', r: 4, name: 'Asas de Dragão', note: 'salta e carrega outra vez no ar: voas sem levar dano', p: { t: 'lava', c: ['#1a0a14', '#a02ae8', '#ff6ad0'] }, g: 0.5, m: 0.3, r2: 0.4 },
);
const WING = { max: 6, min: 1, refill: 0.25 }; // segundos de voo com o depósito cheio, mínimo para abrir, e segundos que recupera por segundo sem voar
// ---------- facas: 4 modelos x acabamentos (a raridade mais alta de todas) ----------
const KNIVES = { karambit: 'Karambit', butterfly: 'Borboleta', baioneta: 'Baioneta', messe: 'Faca da Messe' };
const FINISH = {
  aco: { name: 'Aço', p: { t: 'brushed', c: ['#b8bec6'] }, m: 0.9, r2: 0.3 },
  endurecida: { name: 'Têmpera', crate: 'mil', p: { t: 'case', c: ['#8a8f96', '#2a4ab8', '#c89a2a', '#6a2a9a'] }, m: 0.85, r2: 0.25 },
  teia: { name: 'Teia Carmesim', crate: 'mil', p: { t: 'web', c: ['#7a0a12', '#120204'] }, m: 0.5, r2: 0.4 },
  matanca: { name: 'Matança', crate: 'mil', p: { t: 'slaughter', c: ['#c0141e', '#ff8a8a', '#5a0408'] }, m: 0.8, r2: 0.2 },
  noturna: { name: 'Noturna', crate: 'mil', p: { t: 'brushed', c: ['#2a2d33'] }, m: 0.6, r2: 0.45 },
  fade: { name: 'Fade', crate: 'fan', p: { t: 'fade', c: ['#ffe04a', '#ff4ab0', '#6a3ae8'] }, m: 0.85, r2: 0.15 },
  doppler: { name: 'Doppler', crate: 'fan', p: { t: 'doppler', c: ['#14040e', '#ff3aa8', '#3a8aff', '#8a2ad8'] }, m: 0.9, r2: 0.12 },
  marmore: { name: 'Fade Mármore', crate: 'fan', p: { t: 'marble', c: ['#e8281a', '#ffd23a', '#2a6aff'] }, m: 0.85, r2: 0.15 },
  dente: { name: 'Dente de Tigre', crate: 'fan', p: { t: 'tiger', c: ['#f0a42a', '#7a3a08'] }, m: 0.95, r2: 0.12 },
  ultravioleta: { name: 'Ultravioleta', crate: 'fan', p: { t: 'brushed', c: ['#3a1a5a'] }, m: 0.7, r2: 0.3 },
};
for (const [k, kn] of Object.entries(KNIVES)) for (const [f, fi] of Object.entries(FINISH)) {
  if (!fi.crate) continue;
  LIST.push({ id: 'k_' + k + '_' + f, w: 'knife', crate: fi.crate, r: 5, knife: k, fin: fi.name, name: '★ ' + kn + ' | ' + fi.name, p: fi.p, m: fi.m, r2: fi.r2 });
}
// ---------- uniformes das caixas Fardas e Palhaçada: o catálogo está em client/uniforms.js (carregado antes deste ficheiro) ----------
// w 'uniform' não é um espaço de arma: veste-se no vestiário (ou com o botão Vestir no Arsenal); ter o item = ter o uniforme desbloqueado
const UNI = typeof module !== 'undefined' && module.exports ? require('./uniforms.js').LIST : (root.RUFA && root.RUFA.LIST) || [];
for (const o of UNI) if (o.crate) LIST.push({ id: 'u_' + o.id, w: 'uniform', crate: o.crate, r: o.r, name: o.name, uni: o.id, note: o.desc });
const DEFAULT_KNIFE = { id: 'k_baioneta_aco', w: 'knife', r: -1, knife: 'baioneta', name: 'Faca de Combate', p: FINISH.aco.p, m: FINISH.aco.m, r2: FINISH.aco.r2 };
const BY = new Map(LIST.map((s) => [s.id, s])); BY.set(DEFAULT_KNIFE.id, DEFAULT_KNIFE);

// sorteio: primeiro a raridade (pelas probabilidades), depois uma skin dessa raridade dentro da caixa. rnd() -> [0, 1)
const GONE = new Set(); // armas cujas skins deixaram de sair nas caixas (vazio: o escudo voltou no RAID a 17/12)
const drops = (s) => !GONE.has(s.w);
function roll(crate, rnd) {
  let x = rnd() * 100, r = 0;
  for (; r < RARITY.length - 1; r++) { if (x < RARITY[r].p) break; x -= RARITY[r].p; }
  let pool = LIST.filter((s) => s.crate === crate && s.r === r && drops(s));
  while (!pool.length && r > 0) pool = LIST.filter((s) => s.crate === crate && s.r === --r && drops(s)); // caixa sem essa raridade (as de uniformes não têm facas): desce para a seguinte
  return pool[Math.floor(rnd() * pool.length)] || LIST.find((s) => s.crate === crate);
}
const pOf = (crate, r) => RARITY[r].p + (r === 4 && crate && CRATES[crate] && CRATES[crate].uni ? RARITY[5].p : 0); // nas caixas sem facas, os 0,3% passam para a Lendária
const chance = (crate, s) => pOf(crate, s.r) / LIST.filter((o) => o.crate === crate && o.r === s.r && drops(o)).length; // % de sair esta skin
const api = { RARITY, SLOTS, SLOT_NAME, CRATES, LIST, KNIVES, FINISH, DEFAULT_KNIFE, get: (id) => BY.get(id), roll, chance, drops, pOf, WING };
if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; } // no servidor pára aqui

// ---------------- padrões (canvas 256x256, sem costuras: tudo o que sai da borda volta do outro lado) ----------------
const S = 256;
function rng(str) { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; }; }
const wrap = (fn) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) fn(dx, dy); };
function blob(g, R, x, y, r, n) { for (let i = 0; i < n; i++) { const a = R() * 6.28, d = R() * r; wrap((dx, dy) => { g.beginPath(); g.arc(x + Math.cos(a) * d + dx, y + Math.sin(a) * d + dy, r * (0.45 + R() * 0.5), 0, 6.283); g.fill(); }); } }
function noise(g, R, n, a) { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '0,0,0' : '255,255,255'},${a * R()})`; g.fillRect(R() * S, R() * S, 2, 2); } }
function wave(g, R, x0, w, amp) { // faixa vertical ondulada (tigre/zebra), sem costura em y
  const pts = []; for (let y = 0; y <= S; y += 16) pts.push([x0 + Math.sin(y / S * 6.283 * 2 + R() * 0.6) * amp, y]);
  const wd = (y) => w * (0.35 + 0.65 * Math.abs(Math.sin(y / S * 6.283 * 1.5 + x0)));
  for (const dx of [-S, 0, S]) {
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x + dx - wd(y), y) : g.moveTo(x + dx - wd(y), y)));
    for (let i = pts.length - 1; i >= 0; i--) g.lineTo(pts[i][0] + dx + wd(pts[i][1]), pts[i][1]);
    g.closePath(); g.fill();
  }
}
const PAT = {
  solid(g, c, R) { g.fillStyle = c[0]; g.fillRect(0, 0, S, S); noise(g, R, 900, 0.08); },
  brushed(g, c, R) { g.fillStyle = c[0]; g.fillRect(0, 0, S, S); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${0.05 * R()})`; g.fillRect(0, R() * S, S, 1); } },
  camo(g, c, R) { g.fillStyle = c[0]; g.fillRect(0, 0, S, S); for (let k = 1; k < c.length; k++) { g.fillStyle = c[k]; for (let i = 0; i < 9; i++) blob(g, R, R() * S, R() * S, 16 + R() * 16, 6); } noise(g, R, 600, 0.06); },
  digital(g, c, R) { const q = 8; g.fillStyle = c[0]; g.fillRect(0, 0, S, S); for (let k = 1; k < c.length; k++) { g.fillStyle = c[k]; for (let i = 0; i < 26; i++) { let x = (R() * 32 | 0), y = (R() * 32 | 0); for (let j = 0; j < 10; j++) { g.fillRect(((x % 32 + 32) % 32) * q, ((y % 32 + 32) % 32) * q, q, q); x += (R() * 3 | 0) - 1; y += (R() * 3 | 0) - 1; } } } },
  tiger(g, c, R) { g.fillStyle = c[0]; g.fillRect(0, 0, S, S); g.fillStyle = c[1]; for (let i = 0; i < 9; i++) wave(g, R, i * S / 9 + R() * 10, 5 + R() * 6, 10 + R() * 10); noise(g, R, 500, 0.05); },
  carbon(g, c) { const q = 16; for (let y = 0; y < S; y += q) for (let x = 0; x < S; x += q) { const h = ((x + y) / q) % 2 === 0, gr = h ? g.createLinearGradient(x, y, x + q, y) : g.createLinearGradient(x, y, x, y + q); gr.addColorStop(0, c[0]); gr.addColorStop(0.5, c[1]); gr.addColorStop(1, c[0]); g.fillStyle = gr; g.fillRect(x, y, q, q); } },
  stripes(g, c) { const P = 64; g.fillStyle = c[0]; g.fillRect(0, 0, S, S); g.lineWidth = 10; for (let k = -8; k < 16; k++) { g.strokeStyle = c[1 + (k & 1) * 2] || c[1]; g.beginPath(); g.moveTo(k * P, 0); g.lineTo(k * P - S, S); g.stroke(); } },
  cross(g, c) { g.fillStyle = c[0]; g.fillRect(0, 0, S, S); g.fillStyle = c[1]; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const cx = x * 64 + 32 + (y & 1) * 32, cy = y * 64 + 32; wrap((dx, dy) => { const X = cx + dx, Y = cy + dy; g.fillRect(X - 4, Y - 18, 8, 36); g.fillRect(X - 18, Y - 4, 36, 8); g.fillRect(X - 9, Y - 18, 18, 5); g.fillRect(X - 9, Y + 13, 18, 5); g.fillRect(X - 18, Y - 9, 5, 18); g.fillRect(X + 13, Y - 9, 5, 18); }); } },
  ornate(g, c, R) { g.fillStyle = c[0]; g.fillRect(0, 0, S, S); noise(g, R, 500, 0.05); g.strokeStyle = c[1]; g.lineWidth = 2.2; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const cx = x * 64 + 32, cy = y * 64 + 32; g.beginPath(); g.arc(cx - 10, cy, 10, 0, 4.7); g.stroke(); g.beginPath(); g.arc(cx + 10, cy, 10, 3.14, 7.85); g.stroke(); g.beginPath(); g.moveTo(cx, cy - 22); g.lineTo(cx + 5, cy - 14); g.lineTo(cx, cy - 6); g.lineTo(cx - 5, cy - 14); g.closePath(); g.fillStyle = c[1]; g.fill(); g.fillRect(x * 64, y * 64, 64, 1.5); } },
  spots(g, c, R) { g.fillStyle = c[0]; g.fillRect(0, 0, S, S); g.fillStyle = c[2]; for (let i = 0; i < 6; i++) blob(g, R, R() * S, R() * S, 22, 4); g.fillStyle = c[1]; for (let i = 0; i < 70; i++) { const x = R() * S, y = R() * S, r = 1.5 + R() * 4; wrap((dx, dy) => { g.beginPath(); g.ellipse(x + dx, y + dy, r, r * (0.6 + R() * 0.6), R() * 3, 0, 6.283); g.fill(); }); } },
  cardboard(g, c, R) { g.fillStyle = c[0]; g.fillRect(0, 0, S, S); for (let y = 0; y < S; y += 6) { g.fillStyle = `rgba(0,0,0,${0.08 + 0.05 * R()})`; g.fillRect(0, y, S, 2); } g.fillStyle = c[2]; g.globalAlpha = 0.75; g.fillRect(0, 96, S, 40); g.globalAlpha = 1; g.fillStyle = '#c0281e'; g.font = 'bold 26px monospace'; g.fillText('FRÁGIL', 24, 126); g.fillText('FRÁGIL', 150, 126); noise(g, R, 800, 0.08); },
  pizza(g, c, R) { g.fillStyle = c[0]; g.fillRect(0, 0, S, S); g.fillStyle = c[1]; for (let i = 0; i < 12; i++) blob(g, R, R() * S, R() * S, 18, 5); g.fillStyle = c[2]; for (let i = 0; i < 14; i++) { const x = R() * S, y = R() * S, a = R() * 3; wrap((dx, dy) => { g.beginPath(); g.ellipse(x + dx, y + dy, 9, 4.5, a, 0, 6.283); g.fill(); }); } noise(g, R, 600, 0.1); },
  bands(g, c) { const h = S / c.length; c.forEach((col, i) => { g.fillStyle = col; g.fillRect(0, i * h, S, h + 1); }); },
  smiley(g, c) { g.fillStyle = c[0]; g.fillRect(0, 0, S, S); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const cx = x * 64 + 32 + (y & 1) * 32, cy = y * 64 + 32; wrap((dx, dy) => { const X = cx + dx, Y = cy + dy; g.strokeStyle = c[1]; g.lineWidth = 3; g.beginPath(); g.arc(X, Y, 20, 0, 6.283); g.stroke(); g.fillStyle = c[1]; g.fillRect(X - 9, Y - 8, 5, 7); g.fillRect(X + 4, Y - 8, 5, 7); g.beginPath(); g.arc(X, Y + 1, 12, 0.2, 2.94); g.stroke(); g.beginPath(); g.moveTo(X - 12, Y + 3); g.lineTo(X + 12, Y + 3); g.stroke(); }); } },
  neon(g, c) { g.fillStyle = c[0]; g.fillRect(0, 0, S, S); g.lineWidth = 2.5; for (let i = 0; i < 8; i++) { g.strokeStyle = i & 1 ? c[2] : c[1]; g.beginPath(); g.moveTo(0, i * 32 + 16); g.lineTo(S, i * 32 + 16); g.stroke(); g.beginPath(); g.moveTo(i * 32 + 16, 0); g.lineTo(i * 32 + 16, S); g.stroke(); } },
  galaxy(g, c, R) { g.fillStyle = c[0]; g.fillRect(0, 0, S, S); for (let i = 0; i < 14; i++) { const x = R() * S, y = R() * S, r = 30 + R() * 50, col = c[1 + (i % 3)]; wrap((dx, dy) => { const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); gr.addColorStop(0, col + 'aa'); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); }); } for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,255,255,${0.4 + 0.6 * R()})`; g.fillRect(R() * S, R() * S, R() < 0.1 ? 2 : 1, R() < 0.1 ? 2 : 1); } },
  holo(g, c, R) { for (let k = -S; k < S; k += 2) { g.strokeStyle = `hsl(${(k / S) * 360 * 2},90%,62%)`; g.lineWidth = 3; g.beginPath(); g.moveTo(k, 0); g.lineTo(k + S, S); g.stroke(); } for (let i = 0; i < 70; i++) { g.fillStyle = 'rgba(255,255,255,.9)'; const x = R() * S, y = R() * S; g.fillRect(x - 3, y, 7, 1); g.fillRect(x, y - 3, 1, 7); } },
  disco(g, c, R) { const q = 16; for (let y = 0; y < S; y += q) for (let x = 0; x < S; x += q) { g.fillStyle = c[(R() * c.length) | 0]; g.fillRect(x, y, q - 1, q - 1); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x, y, q - 1, 3); } g.fillStyle = '#222'; for (let k = 0; k < S; k += q) { g.fillRect(k + q - 1, 0, 1, S); g.fillRect(0, k + q - 1, S, 1); } },
  unicorn(g, c, R) { for (let k = -S; k < S; k += 2) { g.strokeStyle = c[Math.floor(((k + S) / 32)) % c.length]; g.lineWidth = 3; g.beginPath(); g.moveTo(k, 0); g.lineTo(k + S, S); g.stroke(); } g.fillStyle = '#fff'; for (let i = 0; i < 26; i++) { const x = R() * S, y = R() * S, r = 3 + R() * 4; wrap((dx, dy) => { g.beginPath(); for (let j = 0; j < 10; j++) { const a = -1.57 + j * 0.628, rr = j % 2 ? r * 0.45 : r; g.lineTo(x + dx + Math.cos(a) * rr, y + dy + Math.sin(a) * rr); } g.fill(); }); } },
  lava(g, c, R) { g.fillStyle = c[0]; g.fillRect(0, 0, S, S); for (let i = 0; i < 40; i++) { let x = R() * S, y = R() * S; g.strokeStyle = i % 3 ? c[1] : c[2]; g.lineWidth = 1 + R() * 3; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 6; j++) { x += (R() - 0.5) * 40; y += (R() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); } },
  android(g, c) { // branco, painéis laranja, cunhas pretas e riscas finas (estilo ficção científica)
    g.fillStyle = c[0]; g.fillRect(0, 0, S, S);
    g.fillStyle = c[2]; g.beginPath(); g.moveTo(150, 0); g.lineTo(256, 0); g.lineTo(256, 256); g.lineTo(200, 256); g.closePath(); g.fill();
    g.fillStyle = c[1]; g.beginPath(); g.moveTo(0, 150); g.lineTo(120, 150); g.lineTo(160, 206); g.lineTo(0, 206); g.closePath(); g.fill();
    g.fillRect(40, 30, 70, 26); g.beginPath(); g.moveTo(178, 60); g.lineTo(230, 60); g.lineTo(244, 90); g.lineTo(192, 90); g.closePath(); g.fill();
    g.fillStyle = c[3]; for (let i = 0; i < 5; i++) g.fillRect(0, 222 + i * 6, 150, 2); g.fillRect(124, 30, 2, 110); g.fillRect(20, 100, 110, 2);
    g.fillStyle = c[2]; g.fillRect(40, 64, 70, 6); g.fillRect(0, 210, 150, 4);
  },
  dragon(g, c, R) { // marfim com escamas de dragão vermelhas e douradas, volutas verdes
    g.fillStyle = c[0]; g.fillRect(0, 0, S, S); noise(g, R, 700, 0.06);
    for (let y = 0; y < 10; y++) for (let x = 0; x < 9; x++) {
      const cx = x * 32 + (y & 1) * 16, cy = 112 + y * 12; if (cy > S + 12) continue;
      const gr = g.createLinearGradient(cx, cy - 14, cx, cy + 4); gr.addColorStop(0, c[2]); gr.addColorStop(1, c[1]);
      wrap((dx) => { g.fillStyle = gr; g.beginPath(); g.arc(cx + dx, cy - 6, 16, 0, 3.1416); g.fill(); g.strokeStyle = '#5a1008'; g.lineWidth = 1.4; g.stroke(); });
    }
    g.strokeStyle = c[3]; g.lineWidth = 3; for (let i = 0; i < 5; i++) { const x = 20 + i * 52, y = 50; g.beginPath(); g.arc(x, y, 16, 0, 4.4); g.stroke(); g.beginPath(); g.arc(x + 18, y + 18, 9, 3.1, 7.2); g.stroke(); }
    g.strokeStyle = c[2]; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 96); for (let x = 0; x <= S; x += 16) g.lineTo(x, 96 + Math.sin(x / S * 6.283 * 2) * 6); g.stroke();
  },
  case(g, c, R) { g.fillStyle = c[0]; g.fillRect(0, 0, S, S); for (let i = 0; i < 26; i++) { const x = R() * S, y = R() * S, r = 14 + R() * 30, col = c[1 + (i % 3)]; wrap((dx, dy) => { const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); gr.addColorStop(0, col + 'dd'); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); }); } },
  web(g, c) { g.fillStyle = c[0]; g.fillRect(0, 0, S, S); g.strokeStyle = c[1]; g.lineWidth = 2; const cx = 128, cy = 128; for (let k = 0; k < 12; k++) { const a = k * 0.5236; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 190, cy + Math.sin(a) * 190); g.stroke(); } for (let r = 16; r < 190; r += 18) { g.beginPath(); for (let k = 0; k <= 12; k++) { const a = k * 0.5236; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.stroke(); } },
  slaughter(g, c, R) { g.fillStyle = c[0]; g.fillRect(0, 0, S, S); g.fillStyle = c[1]; for (let i = 0; i < 10; i++) blob(g, R, R() * S, R() * S, 14, 5); g.fillStyle = c[2]; for (let i = 0; i < 8; i++) blob(g, R, R() * S, R() * S, 10, 4); },
  fade(g, c) { const gr = g.createLinearGradient(0, 0, S, 0); c.forEach((col, i) => gr.addColorStop(i / (c.length - 1), col)); g.fillStyle = gr; g.fillRect(0, 0, S, S); },
  doppler(g, c, R) { g.fillStyle = c[0]; g.fillRect(0, 0, S, S); for (let i = 0; i < 30; i++) { const x = R() * S, y = R() * S, r = 18 + R() * 40, col = c[1 + (i % 3)]; wrap((dx, dy) => { const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); gr.addColorStop(0, col + 'cc'); gr.addColorStop(0.6, col + '44'); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); }); } for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(R() * S, R() * S, 3, 3); } },
  marble(g, c) { const gr = g.createLinearGradient(0, 0, S, S); gr.addColorStop(0, c[2]); gr.addColorStop(0.45, c[0]); gr.addColorStop(0.7, c[1]); gr.addColorStop(1, c[2]); g.fillStyle = gr; g.fillRect(0, 0, S, S); g.globalAlpha = 0.35; for (let i = 0; i < 12; i++) { g.strokeStyle = c[i % 3]; g.lineWidth = 8; g.beginPath(); g.moveTo(0, i * 22); g.bezierCurveTo(80, i * 22 - 40, 170, i * 22 + 40, S, i * 22); g.stroke(); } g.globalAlpha = 1; },
};
const texCache = new Map();
function canvas(s) { // canvas 256x256 do padrão da skin (cache)
  if (texCache.has(s.id)) return texCache.get(s.id);
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d');
  (PAT[s.p.t] || PAT.solid)(g, s.p.c, rng(s.id)); finish(g, s, rng(s.id + '#f')); texCache.set(s.id, cv); return cv;
}
function finish(g, s, R) { // acabamento: grão fino de tinta e, nas militares, riscos e desgaste (sem costuras: tudo dentro do quadrado)
  noise(g, R, 2600, 0.07);
  if (s.crate === 'mil' && s.w !== 'knife') {
    g.globalAlpha = 0.18; g.strokeStyle = '#d8d4c8'; g.lineWidth = 1;
    for (let i = 0; i < 26; i++) { const x = R() * S, y = R() * S, a = R() * 6.28, L = 6 + R() * 26; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
    g.globalAlpha = 0.12; g.fillStyle = '#000'; for (let i = 0; i < 18; i++) { g.beginPath(); g.arc(R() * S, R() * S, 2 + R() * 6, 0, 6.28); g.fill(); }
    g.globalAlpha = 1;
  }
}
// animação das skins raras (no jogo; o shader usa um relógio comum): flow = o padrão corre, hue = as cores rodam,
// sheen = um brilho passa ao longo da arma, pulse = o brilho pulsa. Épica (r 3) e acima: sempre pelo menos o brilho.
const ANIM_P = { galaxy: { flow: 0.05, pulse: 0.5 }, lava: { flow: 0.035, pulse: 0.6 }, neon: { flow: 0.06, pulse: 0.7 }, holo: { hue: 0.18 }, bands: { hue: 0.25 }, unicorn: { hue: 0.12 },
  fade: { hue: 0.06 }, doppler: { flow: 0.02, hue: 0.05 }, marble: { flow: 0.02 }, disco: { sheen: 1.2 }, android: { sheen: 0.7, pulse: 0.3 }, dragon: { sheen: 0.8, pulse: 0.2 } };
function anim(s) {
  if (!s || !s.p || !(s.r >= 3)) return null; // uniformes (sem padrão) não têm animação
  const a = Object.assign({ flow: 0, hue: 0, sheen: 0.55, pulse: 0 }, ANIM_P[s.p.t] || {});
  if (s.r >= 4) a.sheen = Math.max(a.sheen, 0.8); if (s.r === 5) a.sheen = Math.max(a.sheen, 1);
  return a;
}
api.anim = anim;
api.canvas = canvas;
root.SKINS = api;
})(typeof window !== 'undefined' ? window : globalThis);
