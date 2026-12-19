// Arena de Treino: comandos do terminal (/spawn, /give, /clear…). O servidor lê e valida cada linha; o jogo só faz o que sai daqui.
// Puro: não mexe em salas nem em contas (quem chama é o case 'cmd' em server.js, e só com mode === 'training').
'use strict';
const SK = require('../client/skins.js');

// pela ordem de FAC e de BOSS em src/game.html (o índice é o que vai para o jogo); o DEVORADOR fica de fora: precisa dos bosses de um raid
const MOBS = ['robo', 'infetado', 'soldado', 'demonio', 'anjo', 'feiticeiro', 'inseto', 'vazio', 'samurai', 'cultista', 'pirata', 'alien', 'fantasma', 'ent', 'elfo', 'orc', 'anao'];
const BOSSES = ['exterminador', 'asco', 'general', 'senhor_do_inferno', 'arcanjo', 'arquimago', 'aranha_rainha', 'errante_escravo', 'ronin', 'lamina_escarlate', 'capita_mare_negra', 'soberano_estelar', 'dama_do_veu', 'anciao_da_floresta', 'senhora_das_folhas', 'chefe_rompe_ossos', 'rei_da_forja', '', 'berts'];
const GUNS = ['ak47', 'hk416', 'g36', 'hkg3', 'nova', 'laser', 'evo', 'usp', 'glock', 'c96', 'awp', 'espada', 'faca'];
const GEAR = { colete: 'kev', capacete: 'kevh', he: 'he', flash: 'fl', fumo: 'sm' };
const PLANES = ['f16', 'chipmunk', 'tb30', 'koala', 'merlin', 'c295', 'p3', 'kc390', 'c130', 'a10']; // pela ordem de FLEET
const TEAMS = { alunos: 0, aliado: 0, comando: 1, inimigo: 1 };
// /remove: o que tira cada palavra ('bots' e 'bonecos' saem da sala no servidor; o resto é do jogo)
const REMOVE = { colete: 'kev', capacete: 'kevh', he: 'he', flash: 'fl', fumo: 'sm', granadas: 'nades', asas: 'wings', skins: 'skins', mobs: 'mobs', bots: 'bots', bonecos: 'dummies', tudo: 'all' };
const MAX_BOTS = 9, MAX_MOBS = 15, MAX_DUMMIES = 5;
const HELP = ['/meubot (versões do teu _Bot) · /meubot reverter', '/spawn mob <tipo> [1-15] · /spawn bot <nome> [inimigo|aliado]', '/give <arma, colete, capacete, he, flash, fumo, asas, avião ou skin>', '/remove <colete, capacete, asas, granadas, skins, mobs, bots, bonecos ou tudo>', '/boneco [colete|capacete] põe um boneco com medidor de dano onde tens a mira', '/bot <nome> mostra o que o bot usa e o que foi medido (só /bot fecha)', '/clear limpa a sala · /god · /heal · /ammo · basta o nome: “colete”, “robo 5”'];
const LISTS = { mobs: [...MOBS, ...BOSSES.filter(Boolean)], give: [...GUNS, ...Object.keys(GEAR), 'asas', ...PLANES], guns: GUNS, planes: PLANES, bosses: BOSSES.filter(Boolean), remove: Object.keys(REMOVE), max: MAX_MOBS };
const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const findBot = (x, bots) => { const t = norm(x); return t && bots.find((b) => norm(b.id) === t || norm(b.displayName) === t || norm(b.name) === t); };

// devolve { do, … } para executar, { help } ou { err }. bots: lista de server/botProfiles.js
function parse(line, bots) {
  const a = String(line || '').slice(0, 120).trim().replace(/^\//, '').split(/\s+/), cmd = norm(a[0]), x = norm(a[1]);
  if (cmd === 'help' || cmd === 'ajuda') return { help: HELP };
  if (['clear', 'god', 'heal', 'ammo'].includes(cmd)) return { do: cmd };
  if (cmd === 'bot') { // ficha de um bot: o que foi medido ao jogador e o que o bot usa
    if (!x) return { do: 'bot0' }; const q = findBot(a[1], bots);
    return q ? { do: 'info', q } : { err: 'Bot desconhecido. Carrega em Tab para ver a lista.' };
  }
  if (cmd === 'meubot') { if (!x) return { do: 'mybot' }; return x === 'reverter' ? { do: 'revert' } : { err: 'Usa /meubot ou /meubot reverter.' }; } // versões do teu _Bot (server/botDna.js)
  if (cmd === 'boneco') {
    if (x && x !== 'colete' && x !== 'capacete') return { err: 'Usa /boneco, /boneco colete ou /boneco capacete.' };
    return { do: 'dummy', ar: x === 'colete' ? 1 : x === 'capacete' ? 2 : 0 };
  }
  if (cmd === 'remove' || cmd === 'tirar') {
    const k = x === 'boneco' ? 'bonecos' : x;
    return Object.hasOwn(REMOVE, k) ? { do: 'rem', it: REMOVE[k] } : { err: 'Usa /remove ' + Object.keys(REMOVE).join(', ') + '.' };
  }
  if (cmd === 'spawn' && x === 'mob') {
    const t = norm(a[2]), k = MOBS.indexOf(t), b = t ? BOSSES.indexOf(t) : -1;
    if (k >= 0) return { do: 'mob', k, n: Math.max(1, Math.min(MAX_MOBS, parseInt(a[3], 10) || 1)) };
    return b >= 0 ? { do: 'boss', k: b } : { err: 'Mob desconhecido. Carrega em Tab para ver a lista.' };
  }
  if (cmd === 'spawn' && x === 'bot') {
    const q = findBot(a[2], bots);
    if (!q) return { err: 'Bot desconhecido. Carrega em Tab para ver a lista.' };
    const e = norm(a[3]); if (e && !Object.hasOwn(TEAMS, e)) return { err: 'Equipa: inimigo ou aliado.' };
    return { do: 'bot', q, tm: e ? TEAMS[e] : 1 };
  }
  if (cmd === 'spawn') return { err: 'Usa /spawn mob <tipo> ou /spawn bot <nome>.' };
  if (cmd === 'give') {
    if (GUNS.includes(x)) return { do: 'gun', it: x === 'espada' ? 'sword' : x === 'faca' ? 'knife' : x };
    if (Object.hasOwn(GEAR, x)) return { do: 'gear', it: GEAR[x] };
    if (PLANES.includes(x)) return { do: 'plane', ct: PLANES.indexOf(x) };
    const s = x && SK.get(x === 'asas' ? 'x_fap' : x); return s ? { do: 'skin', s: s.id } : { err: 'Item desconhecido. Carrega em Tab para ver a lista.' };
  }
  if (cmd) for (const p of ['give ', 'spawn mob ', 'spawn bot ']) { const r = parse(p + a.join(' '), bots); if (!r.err) return r; } // só o nome: “colete”, “robo 5”, “ás aliado”
  return { err: 'Comando desconhecido. Escreve /help.' };
}
module.exports = { parse, LISTS, MAX_BOTS, MAX_DUMMIES };
