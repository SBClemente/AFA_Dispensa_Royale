// Feitos do dia (melhores e piores de hoje) e recordes de sempre, em data/daily.json.
// O dia é a data de Lisboa: à meia-noite os feitos recomeçam; os recordes ficam.
'use strict';
const fs = require('fs'), path = require('path');
const L = require('./log');

const DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data'), FILE = path.join(DIR, 'daily.json');
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Lisbon' }); // AAAA-MM-DD
const blank = () => ({ day: today(), p: {}, rec: {}, best: {} });
// p[conta]    = { n: nome, k, d, a, dmg, w, r, st (série atual), bs (melhor série hoje), cr (caixas), lo (comuns), top: [raridade, skin] }
// best[conta] = melhor série de sempre dessa conta; rec = recordes do servidor: [nome, valor, data, extra, aparelho]
let D = blank(), timer = null, onRec = null; // onRec(id, key, nome): recorde do servidor batido (server/rewards.js dá a caixa)
const PRIZE = ['streak', 'dayKills', 'dayDmg', 'dayWins']; // recordes que dão caixa (mortes e sorte nas caixas não)
try { const o = JSON.parse(fs.readFileSync(FILE, 'utf8')); if (o && o.p && o.rec) D = { ...blank(), ...o }; }
catch (e) { if (e.code !== 'ENOENT') L.err('SYS', 'feitos do dia: daily.json inválido, começo do zero'); }

function save() {
  if (timer) return;
  timer = setTimeout(() => {
    timer = null; const tmp = FILE + '.tmp';
    fs.mkdir(DIR, { recursive: true }, () => fs.writeFile(tmp, JSON.stringify(D), { mode: 0o600 }, (e) => e ? L.err('SYS', 'feitos do dia: ' + e.message) : fs.rename(tmp, FILE, () => {})));
  }, 3000); timer.unref();
}
process.on('exit', () => { if (timer) try { fs.writeFileSync(FILE, JSON.stringify(D), { mode: 0o600 }); } catch (e) { /* nada a fazer */ } });

function roll() { if (D.day !== today()) { D.p = {}; D.day = today(); } } // dia novo: limpa os feitos
function me(key, name) { roll(); const p = D.p[key] || (D.p[key] = { n: name, k: 0, d: 0, a: 0, dmg: 0, w: 0, r: 0, st: 0, bs: 0, cr: 0, lo: 0, top: null, dv: '' }); p.n = name; return p; }
const dev = (p, d) => { if (d && p.dv !== undefined) p.dv = !p.dv || p.dv === d ? d : 'x'; }; // aparelho usado hoje: m, p ou x (misto)
function rec(id, name, v, extra, dv, key) {
  const o = D.rec[id]; if (o && v <= o[1]) return;
  D.rec[id] = [name, v, D.day, extra, dv || ''];
  if (key && onRec && PRIZE.includes(id)) onRec(id, key, name);
}

function add(key, name, d, dv) { // mesmo delta das estatísticas de carreira (PF.add); dv = aparelho
  if (!key) return; const p = me(key, name); dev(p, dv);
  if (d.totalKills) { p.k += d.totalKills; p.st += d.totalKills; p.bs = Math.max(p.bs, p.st); D.best[key] = Math.max(D.best[key] || 0, p.st); rec('streak', name, p.st, undefined, dv, key); rec('dayKills', name, p.k, undefined, p.dv, key); }
  if (d.totalDeaths) { p.d += d.totalDeaths; p.st = 0; rec('dayDeaths', name, p.d, undefined, p.dv); }
  if (d.totalAssists) p.a += d.totalAssists;
  if (d.totalDamage) { p.dmg = Math.round(p.dmg + d.totalDamage); rec('dayDmg', name, p.dmg, undefined, p.dv, key); }
  if (d.wins) { p.w += d.wins; rec('dayWins', name, p.w, undefined, p.dv, key); }
  if (d.roundsPlayed) p.r += d.roundsPlayed;
  save();
}
function crate(key, name, s, dv) { // caixa aberta (s = skin sorteada, com s.r = raridade)
  if (!key || !s) return; const p = me(key, name);
  p.cr++; if (s.r === 0) p.lo++;
  if (!p.top || s.r > p.top[0]) p.top = [s.r, s.name];
  rec('crate', name, s.r, s.name, dv); save();
}
function pick(f, ok) { // conta com o maior f(p) hoje: [nome, valor, aparelho]
  let b = null, v = 0; for (const p of Object.values(D.p)) { const x = f(p); if (x > v && (!ok || ok(p))) { v = x; b = p; } }
  return b ? [b.n, v, b.dv || ''] : null;
}
function feats() { // o que o menu "Feitos do dia" mostra
  roll(); const P = Object.values(D.p), luck = P.filter((p) => p.top).sort((a, b) => b.top[0] - a.top[0] || a.cr - b.cr)[0];
  const unl = P.filter((p) => p.cr >= 2 && p.top && p.top[0] <= 1).sort((a, b) => b.lo - a.lo || b.cr - a.cr)[0];
  return { t: 'feats', day: D.day, players: P.length, rec: D.rec, top: {
    kills: pick((p) => p.k), deaths: pick((p) => p.d), streak: pick((p) => p.bs), dmg: pick((p) => p.dmg), wins: pick((p) => p.w),
    assists: pick((p) => p.a), rounds: pick((p) => p.r), crates: pick((p) => p.cr),
    pacifist: pick((p) => p.r, (p) => p.k === 0 && p.r >= 2), // muitas rondas e zero abates
    feeder: pick((p) => p.d - p.k, (p) => p.d >= 5), // mais mortes do que abates
    luck: luck ? [luck.n, luck.top[0], luck.top[1], luck.dv || ''] : null, unlucky: unl ? [unl.n, unl.lo, unl.cr, unl.dv || ''] : null } };
}
function of(key) { roll(); const p = D.p[key]; return { today: p ? { k: p.k, d: p.d, a: p.a, dmg: p.dmg, w: p.w, r: p.r, bs: p.bs, cr: p.cr, top: p.top } : null, bestStreak: D.best[key] || 0 }; }

const held = () => PRIZE.filter((id) => D.rec[id]).map((id) => [id, D.rec[id][0], D.rec[id][2]]); // [recorde, nome de quem o tem, data]
module.exports = { add, crate, feats, of, held, PRIZE, today, bestStreak: (key) => D.best[key] || 0, onRecord: (f) => { onRec = f; } };
