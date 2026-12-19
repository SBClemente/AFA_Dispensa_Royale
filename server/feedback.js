// Bugs & Sugestões (aba do menu) e opinião no fim da partida, em data/feedback.json.
// Qualquer conta publica, vota (+1) e comenta. Quem escreveu apaga o seu; os devs (ADMINS no .env, ver DEVS) também mudam o estado e apagam tudo.
'use strict';
const fs = require('fs'), path = require('path');
const L = require('./log');

const DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data'), FILE = path.join(DIR, 'feedback.json');
const MAX_POSTS = 500, SHOW = 150, MAX_TXT = 600, MAX_REP = 30, MAX_REP_TXT = 300, MAX_MATCH = 2000, SHOW_MATCH = 25;
const KINDS = ['bug', 'ideia'], STATES = ['', 'visto', 'feito', 'nao']; // '' = aberto · visto = a tratar · feito = corrigido/feito · nao = não vai acontecer
const MODES = ['coop', 'ffa', 'tdm', 'air', 'gun', 'pay', 'comp'];
const blank = () => ({ next: 1, posts: [], match: [] });
// posts[] = { id, k (bug|ideia), key (conta), n (nome), x (texto), at, st, v: [contas que votaram], rep: [{ key, n, x, at }] }
// match[] = { key, n, at, r (1 a 5), x (comentário opcional), mode, map }
let D = blank(), timer = null;
try { const o = JSON.parse(fs.readFileSync(FILE, 'utf8')); if (o && Array.isArray(o.posts) && Array.isArray(o.match)) D = { ...blank(), ...o }; }
catch (e) { if (e.code !== 'ENOENT') L.err('SYS', 'bugs e sugestões: feedback.json inválido, começo do zero'); }

function save() {
  if (timer) return;
  timer = setTimeout(() => {
    timer = null; const tmp = FILE + '.tmp';
    fs.mkdir(DIR, { recursive: true }, () => fs.writeFile(tmp, JSON.stringify(D), { mode: 0o600 }, (e) => e ? L.err('SYS', 'bugs e sugestões: ' + e.message) : fs.rename(tmp, FILE, () => {})));
  }, 2000); timer.unref();
}
process.on('exit', () => { if (timer) try { fs.writeFileSync(FILE, JSON.stringify(D), { mode: 0o600 }); } catch (e) { /* nada a fazer */ } });

// administradores (os devs do jogo, com a badge dourada DEV): nomes de conta separados por vírgulas em ADMINS (.env ou ambiente),
// sem distinguir maiúsculas. Sem ADMINS (ou vazio) valem os devs de origem
const DEVS = ['142710F', 'MikeMathew', 'ordePSTA', 'Texas', 'PenisPikino'];
const devs = () => { const a = String(process.env.ADMINS || '').split(',').map((s) => s.trim()).filter(Boolean); return a.length ? a : DEVS; };
const admins = () => new Set(devs().map((s) => s.normalize('NFC').toLowerCase()));
const isAdmin = (key) => !!key && admins().has(key);
// texto livre: sem HTML nem caracteres invisíveis; as quebras de linha ficam (no máximo 2 seguidas)
const txt = (x, n) => (typeof x === 'string' ? x.slice(0, n * 2).normalize('NFC').replace(/\r\n?/g, '\n').replace(/[<>]|[^\P{C}\n]|[\p{Zl}\p{Zp}]/gu, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, n) : '');
const rate = new Map(); // conta -> instantes das últimas publicações (anti-spam, em memória)
function tooFast(key, n, ms) { const now = Date.now(), a = (rate.get(key) || []).filter((t) => now - t < ms); if (a.length >= n) return true; a.push(now); rate.set(key, a); return false; }

function list(key) { // o que a aba mostra: publicações (as mais recentes primeiro) e o resumo das opiniões das partidas
  const adm = isAdmin(key);
  const posts = D.posts.slice(-SHOW).reverse().map((p) => ({ id: p.id, k: p.k, n: p.n, x: p.x, at: p.at, st: p.st, v: p.v.length, me: p.v.includes(key), mine: p.key === key, rep: p.rep.map((r) => ({ n: r.n, x: r.x, at: r.at })) }));
  const by = {}; let sum = 0;
  for (const m of D.match) { sum += m.r; const o = by[m.mode] || (by[m.mode] = [0, 0]); o[0] += m.r; o[1]++; }
  const recent = D.match.filter((m) => m.x).slice(-SHOW_MATCH).reverse().map((m) => ({ r: m.r, x: m.x, at: m.at, mode: m.mode, n: adm ? m.n : '' })); // os nomes só para os administradores
  return { t: 'fb', admin: adm, posts, match: { n: D.match.length, avg: D.match.length ? Math.round(10 * sum / D.match.length) / 10 : 0, by, recent } };
}
const last = () => (D.posts.length ? D.posts[D.posts.length - 1].at : 0); // para o ponto na aba
const find = (id) => D.posts.find((p) => p.id === (id | 0));

// m.t: fbList · fbNew { k, x } · fbVote { id } · fbRep { id, x } · fbDel { id } · fbSt { id, st } · fbMatch { r, x, mode, map }
// devolve: null (não era para aqui) · { list: true } (responder com a lista) · { toast, bad } · { news: true } (publicação nova: avisar todos)
function handle(key, name, m) {
  if (!key) return { toast: 'Entra na tua conta para participar.', bad: 1 };
  if (m.t === 'fbList') return { list: true };
  if (m.t === 'fbNew') {
    const k = KINDS.includes(m.k) ? m.k : 'ideia', x = txt(m.x, MAX_TXT);
    if (x.length < 5) return { toast: 'Escreve um pouco mais (pelo menos 5 letras).', bad: 1 };
    if (tooFast(key, 4, 10 * 60000)) return { toast: 'Já publicaste muito nos últimos minutos. Espera um bocadinho.', bad: 1 };
    D.posts.push({ id: D.next++, k, key, n: name, x, at: Date.now(), st: '', v: [key], rep: [] });
    if (D.posts.length > MAX_POSTS) D.posts.splice(0, D.posts.length - MAX_POSTS);
    L.info('SYS', `${k === 'bug' ? '🐞 bug' : '💡 sugestão'} de ${name}: ${x.slice(0, 80).replace(/\n/g, ' ')}`);
    save(); return { list: true, news: true, toast: k === 'bug' ? 'Bug enviado. Obrigado!' : 'Sugestão enviada. Obrigado!' };
  }
  const p = m.t === 'fbMatch' ? null : find(m.id);
  if (m.t === 'fbVote') {
    if (!p) return { list: true };
    const i = p.v.indexOf(key); if (i < 0) p.v.push(key); else p.v.splice(i, 1);
    save(); return { list: true };
  }
  if (m.t === 'fbRep') {
    if (!p) return { list: true };
    const x = txt(m.x, MAX_REP_TXT); if (x.length < 2) return { toast: 'O comentário está vazio.', bad: 1 };
    if (p.rep.length >= MAX_REP) return { toast: 'Esta publicação já tem comentários demais.', bad: 1 };
    if (tooFast('r:' + key, 6, 5 * 60000)) return { toast: 'Estás a comentar depressa demais.', bad: 1 };
    p.rep.push({ key, n: name, x, at: Date.now() }); save(); return { list: true };
  }
  if (m.t === 'fbDel') {
    if (!p) return { list: true };
    if (p.key !== key && !isAdmin(key)) return { toast: 'Só podes apagar o que escreveste.', bad: 1 };
    D.posts.splice(D.posts.indexOf(p), 1); save(); return { list: true, toast: 'Apagado.' };
  }
  if (m.t === 'fbSt') {
    if (!isAdmin(key)) return { toast: 'Só os administradores mudam o estado.', bad: 1 };
    if (p && STATES.includes(m.st)) { p.st = m.st; save(); }
    return { list: true };
  }
  if (m.t === 'fbMatch') {
    const r = m.r | 0; if (r < 1 || r > 5) return { toast: 'Escolhe de 1 a 5.', bad: 1 };
    if (tooFast('m:' + key, 1, 45000)) return { toast: 'Já deste a tua opinião sobre esta partida.' };
    D.match.push({ key, n: name, at: Date.now(), r, x: txt(m.x, MAX_REP_TXT), mode: MODES.includes(m.mode) ? m.mode : '', map: typeof m.map === 'string' ? m.map.slice(0, 8) : '' });
    if (D.match.length > MAX_MATCH) D.match.splice(0, D.match.length - MAX_MATCH);
    save(); return { toast: 'Obrigado pela opinião!' };
  }
  return null;
}

module.exports = { handle, list, last, isAdmin, devs };
