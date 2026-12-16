// Contas dos jogadores (Nome + PIN) em data/profiles.json. Sem dependências; a pasta data/ nunca vai para o GitHub.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const L = require('./log');
const { IDS, norm } = require('../client/uniforms.js');

const DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data'), FILE = path.join(DIR, 'profiles.json');
const MAX_PROFILES = 5000, MAX_TOKENS = 5, MAX_NEW_PER_HOUR = 10;
const STATS = ['totalKills', 'totalDeaths', 'totalAssists', 'totalDamage', 'roundsPlayed', 'wins'];
const PREFS = { sens: [0.05, 3], sfx: [0, 1], chat: [0, 1.5] };

const profiles = new Map(); // nome em minúsculas -> perfil
const keyOf = (name) => String(name).normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };

// ---------------- disco (ficheiro temporário + rename: nunca fica a meio) ----------------
let readOnly = false, dirty = false, timer = null, writing = false;
function load() {
  let txt;
  try { fs.mkdirSync(DIR, { recursive: true }); txt = fs.readFileSync(FILE, 'utf8'); }
  catch (e) { if (e.code !== 'ENOENT') { readOnly = true; L.err('SYS', `contas: não consigo ler ${FILE} (${e.code}); nada será gravado`); } return; }
  try {
    for (const [k, p] of Object.entries(JSON.parse(txt).profiles)) if (p && p.name && p.pinHash) {
      if (!p.createdAt) { p.createdAt = p.created || new Date().toISOString(); delete p.created; } // contas antigas
      if (!p.lastSeen) p.lastSeen = p.createdAt;
      p.unlockedOutfits = [...new Set([...(p.unlockedOutfits || []), ...IDS])]; // uniformes novos ficam logo disponíveis
      profiles.set(k, p);
    }
    L.info('SYS', `contas: ${profiles.size} perfil(s) carregado(s)`);
  } catch (e) { // ficheiro estragado: guarda-o à parte em vez de o apagar
    const bad = FILE + '.estragado-' + Date.now();
    try { fs.renameSync(FILE, bad); L.err('SYS', `contas: profiles.json inválido, guardado em ${bad}`); } catch (er) { readOnly = true; L.err('SYS', 'contas: profiles.json inválido; nada será gravado'); }
  }
}
const dump = () => JSON.stringify({ version: 1, profiles: Object.fromEntries(profiles) }, null, 1);
function save() { dirty = true; if (!timer && !readOnly) { timer = setTimeout(flush, 1500); timer.unref(); } }
function flush() {
  timer = null; if (!dirty || readOnly) return;
  if (writing) return save();
  writing = true; dirty = false;
  const tmp = FILE + '.tmp', done = (e) => { writing = false; if (e) { L.err('SYS', 'contas: falhou a gravação: ' + e.message); save(); } };
  fs.open(tmp, 'w', 0o600, (e, fd) => {
    if (e) return done(e);
    fs.writeFile(fd, dump(), (e1) => fs.fsync(fd, (e2) => fs.close(fd, (e3) => { const er = e1 || e2 || e3; if (er) done(er); else fs.rename(tmp, FILE, done); })));
  });
}
process.on('exit', () => { // ao desligar grava já o que faltar
  if (readOnly || !(dirty || writing)) return;
  try { const tmp = FILE + '.fim.tmp'; fs.writeFileSync(tmp, dump(), { mode: 0o600 }); fs.renameSync(tmp, FILE); } catch (e) { /* já não há nada a fazer */ }
});

// ---------------- limite de tentativas (um PIN de 4 dígitos só tem 10 000 combinações) ----------------
const fails = new Map(); // 'c:conta' ou 'i:ip' -> { n, until, t }
const news = new Map();  // ip -> horas a que criou contas
const FORGET = 30 * 60000;
function blocked(k) { const f = fails.get(k); return f && f.until > Date.now() ? f.until - Date.now() : 0; }
function fail(k, free) { // depois de `free` falhas, espera 1 min, 2, 4… até 15
  const now = Date.now(), f = fails.get(k) || { n: 0, until: 0, t: 0 };
  if (now - f.t > FORGET) f.n = 0;
  f.n++; f.t = now; if (f.n >= free) f.until = now + Math.min(15, 2 ** (f.n - free)) * 60000;
  fails.set(k, f);
}
setInterval(() => {
  const now = Date.now();
  for (const [k, f] of fails) if (now - f.t > FORGET) fails.delete(k);
  for (const [k, a] of news) if (now - a[a.length - 1] > 3600000) news.delete(k);
}, 600000).unref();

// ---------------- contas ----------------
const err = (msg) => ({ err: msg });
function newToken(p) { // o browser guarda o token (não o PIN); aqui fica só o hash
  const t = crypto.randomBytes(24).toString('hex'); p.tokens = [...(p.tokens || []), sha(t)].slice(-MAX_TOKENS); save(); return t;
}
function login(name, pin, ip, outfit, create) { // create: true = criar conta; false = entrar numa que já existe
  if (String(name).length < 2) return err('O nome precisa de pelo menos 2 letras.');
  if (!/^\d{4,6}$/.test(String(pin))) return err('O PIN tem de ter 4 a 6 dígitos.');
  const key = keyOf(name), wait = Math.max(blocked('c:' + key), blocked('i:' + ip));
  if (wait) return err(`Demasiadas tentativas. Espera ${Math.ceil(wait / 60000)} min.`);
  let p = profiles.get(key);
  if (p && create) return err(`O nome "${p.name}" já existe. Escolhe outro, ou usa ENTRAR se a conta é tua.`);
  if (!p && !create) { fail('i:' + ip, 15); return err('Não há nenhuma conta com esse nome. Usa CRIAR CONTA.'); }
  if (p) {
    if (!same(sha(p.salt + ':' + pin), p.pinHash)) { fail('c:' + key, 5); fail('i:' + ip, 15); return err(`PIN errado para "${p.name}".`); }
    fails.delete('c:' + key);
    return { key, token: newToken(p), created: false };
  }
  if (readOnly || profiles.size >= MAX_PROFILES) return err('O servidor não consegue criar contas agora.');
  const recent = (news.get(ip) || []).filter((t) => Date.now() - t < 3600000);
  if (recent.length >= MAX_NEW_PER_HOUR) return err('Criaste muitas contas. Tenta daqui a uma hora.');
  news.set(ip, [...recent, Date.now()]);
  const salt = crypto.randomBytes(8).toString('hex');
  const now = new Date().toISOString(), [outfitId, sex] = norm(outfit).split(':');
  p = { name: String(name), salt, pinHash: sha(salt + ':' + pin), tokens: [], createdAt: now, lastSeen: now,
    outfitId, sex: sex || 'M', unlockedOutfits: [...IDS], stats: Object.fromEntries(STATS.map((k) => [k, 0])), prefs: {} };
  profiles.set(key, p);
  return { key, token: newToken(p), created: true };
}
function resume(name, token) { // auto-login
  const key = keyOf(name), p = profiles.get(key), h = sha(String(token));
  return p && (p.tokens || []).some((t) => same(t, h)) ? { key } : null;
}
function logout(key, token) { const p = profiles.get(key), h = sha(String(token)); if (p) { p.tokens = (p.tokens || []).filter((t) => t !== h); save(); } }
function view(key) { // o que o próprio jogador pode ver (sem PIN nem tokens)
  const p = profiles.get(key); return p && { name: p.name, outfit: p.outfitId + (p.sex === 'F' ? ':F' : ''), ntfy: p.ntfyTopic || '', unlocked: p.unlockedOutfits, stats: p.stats, prefs: p.prefs, coop: p.coop || null,
    rp: p.rp || 0, rpPeak: p.rpPeak || 0, rpGames: p.rpGames || 0 };
}
function add(key, delta) { // estatísticas de carreira
  const p = profiles.get(key); if (!p) return;
  for (const k of STATS) if (delta[k]) p.stats[k] = Math.round(((+p.stats[k] || 0) + delta[k]) * 10) / 10;
  save();
}
function setOutfit(key, o) { // 'id' (homem) ou 'id:F' (mulher)
  const p = profiles.get(key), [id, sex] = norm(o).split(':'); if (!p || !p.unlockedOutfits.includes(id)) return false;
  p.outfitId = id; p.sex = sex || 'M'; save(); return true;
}
function touch(key) { const p = profiles.get(key); if (p) { p.lastSeen = new Date().toISOString(); save(); } } // ao entrar e ao sair
// aparelho: 'm' telemóvel, 'p' PC, 'x' misto, '' não se sabe (contas e recordes antigos). É o que o jogo diz, não uma prova
const mixDev = (a, b) => (!a || !b ? a || b || '' : a === b ? a : 'x');
function setDev(key, dev) { const p = profiles.get(key); if (p && (dev === 'm' || dev === 'p') && p.dev !== dev) { p.dev = dev; save(); } }
function devRound(key, dev) { const p = profiles.get(key); if (!p || (dev !== 'm' && dev !== 'p')) return; p.devRounds = { m: 0, p: 0, ...p.devRounds }; p.devRounds[dev]++; save(); }
const list = () => [...profiles].map(([key, p]) => ({ key, dev: p.dev || '', name: p.name, seen: Date.parse(p.lastSeen) || 0 }));
function setNtfy(key, topic) { // tópico ntfy.sh opcional; vazio desliga. Nunca é mostrado aos outros jogadores
  const p = profiles.get(key), t = String(topic || '').trim().replace(/^(https?:\/\/)?ntfy\.sh\//i, '');
  if (!p || (t && !/^[A-Za-z0-9_-]{1,64}$/.test(t))) return false;
  if (t) p.ntfyTopic = t; else delete p.ntfyTopic;
  save(); return true;
}
const ntfyOf = (key) => (profiles.get(key) || {}).ntfyTopic || '';
function setPrefs(key, o) {
  const p = profiles.get(key); if (!p) return;
  for (const [k, [lo, hi]] of Object.entries(PREFS)) if (typeof o[k] === 'number' && Number.isFinite(o[k])) p.prefs[k] = Math.max(lo, Math.min(hi, o[k]));
  save();
}

// ---------------- recordes co-op (melhor ronda de cada conta: menos tempo, depois mais precisão) ----------------
const better = (a, b) => !b || a.t < b.t || (a.t === b.t && a.acc > b.acc);
function coopTop(n = 25, dev) { // dev: só recordes feitos nesse aparelho
  return [...profiles.entries()].filter(([, p]) => p.coop && p.coop.t > 0 && (!dev || p.coop.dev === dev))
    .sort(([, a], [, b]) => a.coop.t - b.coop.t || b.coop.acc - a.coop.acc || String(a.coop.at).localeCompare(String(b.coop.at)))
    .slice(0, n).map(([k, p]) => ({ key: k, name: p.name, t: p.coop.t, acc: p.coop.acc, n: p.coop.n, runs: p.coopRuns || 1, at: p.coop.at, dev: p.coop.dev || '' }));
}
function coopRun(key, run) { // run = { t (s), acc (%), n (jogadores na ronda), dev }
  const p = profiles.get(key); if (!p) return null;
  const r = { t: Math.round(run.t * 10) / 10, acc: Math.max(0, Math.min(100, run.acc | 0)), n: Math.max(1, run.n | 0), at: new Date().toISOString() }; if (run.dev) r.dev = run.dev;
  const best = better(r, p.coop); if (best) p.coop = r;
  p.coopRuns = (p.coopRuns || 0) + 1; save();
  const rank = coopTop(MAX_PROFILES).findIndex((e) => e.key === key) + 1;
  return { best, rank, prev: best ? null : p.coop };
}

// ---------------- postos (pontos de posto do deathmatch, ver client/ranks.js) ----------------
function rank(key, d) { // soma a variação de um deathmatch; devolve os pontos novos
  const p = profiles.get(key); if (!p) return null;
  p.rp = Math.max(0, Math.round((p.rp || 0) + d)); p.rpPeak = Math.max(p.rpPeak || 0, p.rp); p.rpGames = (p.rpGames || 0) + 1; save();
  return p.rp;
}

// ---------------- arsenal (skins, caixas e créditos; a lógica está em server/inventory.js) ----------------
function arsenal(key) { // objeto vivo do inventário da conta (criado na 1.ª vez, com um presente de boas-vindas)
  const p = profiles.get(key); if (!p) return null;
  if (!p.arsenal) p.arsenal = { coins: 150, crates: { mil: 1, fan: 1 }, items: [], eq: {}, nextU: 1, prog: 0 };
  return p.arsenal;
}
function pub(key) { // o que os outros jogadores veem no perfil (sem PIN, tokens, ntfy nem preferências)
  const p = profiles.get(key); return p && { name: p.name, outfit: p.outfitId + (p.sex === 'F' ? ':F' : ''), stats: p.stats, coop: p.coop || null, coopRuns: p.coopRuns || 0,
    rp: p.rp || 0, rpPeak: p.rpPeak || 0, rpGames: p.rpGames || 0, dev: p.dev || '', devRounds: p.devRounds || null, since: String(p.createdAt).slice(0, 10), seen: Date.parse(p.lastSeen) || 0, items: p.arsenal ? p.arsenal.items.map((it) => it.s) : [] };
}
const nameOf = (key) => (profiles.get(key) || {}).name || '';

load();
module.exports = { mixDev, setDev, devRound, arsenal, nameOf, pub, dirty: () => save(), rank, coopRun, coopTop, login, resume, logout, view, add, setOutfit, setPrefs, touch, list, setNtfy, ntfyOf, has: (name) => profiles.has(keyOf(name)), keyOf, validOutfit: norm };
