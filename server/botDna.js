// Clone profundo de cada jogador: o que o DNA de server/botProfiles.js não guarda e que só o <Nome>_Bot precisa.
// Fica à parte, em data/botdna.json, para não pesar na lista de contas nem no lobby (data/profiles.json continua com o playstyle e o botCal).
// Por conta: { w: segundos com cada arma, x: hábitos extra (média móvel por ronda), n: rondas de cada hábito, clips: trechos reais de duelos, hist: versões anteriores }.
// - Hábitos extra: controlo do recuo (acerta tanto no fim da rajada como no início?), counter-strafe (para antes de disparar?) e o que faz com pouca vida (avança ou recua).
// - Trechos: até 8 duelos recentes do jogador, em passos de 0,2 s relativos ao inimigo (de lado, para a frente, postura, a disparar, salto).
//   O bot repete um quando entra num duelo; o movimento passa pelas mesmas colisões e grelha de navegação de sempre.
// - Versões: antes de cada ronda que muda o estilo, de 5 em 5 rondas, guarda-se uma cópia do playstyle e do botCal (até 5). /meubot reverter volta à anterior.
'use strict';
const fs = require('fs'), path = require('path'), L = require('./log');
const DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data'), FILE = path.join(DIR, 'botdna.json');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r3 = (v) => Math.round(v * 1000) / 1000;
// armas que os bots sabem usar (as mesmas regras dos jogadores: cadência, carregador, recarga, dano, queda com a distância, cone e peso)
const GUNS = ['ak47', 'hk416', 'g36', 'hkg3', 'evo', 'usp', 'glock', 'c96'];
const WEIGHT = 0.28, CLIPS = 8, CLIP_N = 15, HIST = 5, HIST_EVERY = 5;
let db = {}, timer = null, readOnly = false;
try { fs.mkdirSync(DIR, { recursive: true }); db = JSON.parse(fs.readFileSync(FILE, 'utf8')) || {}; }
catch (e) { if (e.code !== 'ENOENT') { readOnly = e instanceof SyntaxError ? false : true; L.err('SYS', `botdna: não consigo ler ${FILE} (${e.code || e.message})`); if (!readOnly) { try { fs.renameSync(FILE, FILE + '.bad-' + Date.now()); } catch (er) { readOnly = true; } } } }
function save() {
  if (timer || readOnly) return;
  timer = setTimeout(() => { timer = null; const tmp = FILE + '.tmp'; fs.writeFile(tmp, JSON.stringify(db), (e) => { if (e) return L.err('SYS', 'botdna: ' + e.message); fs.rename(tmp, FILE, (er) => { if (er) L.err('SYS', 'botdna: ' + er.message); }); }); }, 2000);
  timer.unref();
}
const get = (key) => db[key] || null;

// ---------------- medir (contadores da ronda, por jogador, em memória: c.dx) ----------------
const fresh = () => ({ w: {}, e: [0, 0, 0, 0, 0, 0, 0, 0], clips: [] });
// m.w: { arma: segundos } dos últimos 10 s · m.e: [tiros em duelo, desses parado, acertos 1.º-3.º tiro, 1.º-3.º tiros, acertos 4.º+, 4.º+ tiros, avanço com pouca vida -1..1, amostras] · m.cl: trechos
const E_MAX = [400, 400, 200, 200, 400, 400, 100, 100];
function add(c, m) {
  const S = c.dx || (c.dx = fresh());
  if (m.w && typeof m.w === 'object') for (const k of GUNS) { const v = +m.w[k]; if (v > 0) S.w[k] = (S.w[k] || 0) + Math.min(12, v); }
  if (Array.isArray(m.e) && m.e.length === E_MAX.length && m.e.every(Number.isFinite)) m.e.forEach((v, i) => { S.e[i] += clamp(v, i === 6 ? -E_MAX[i] : 0, E_MAX[i]); });
  if (Array.isArray(m.cl)) for (const cl of m.cl.slice(0, 2)) { const q = clip(cl); if (q && S.clips.length < 6) S.clips.push(q); }
}
function clip(a) { // [[lado -1..1, frente -1..1, postura 0-2, a disparar 0/1, salto 0/1], …]; só duelos com pelo menos 1,6 s
  if (!Array.isArray(a) || a.length < 8 || a.length > CLIP_N) return null;
  const f = a.map((s) => (Array.isArray(s) && s.length === 5 && s.every(Number.isFinite) ? [r3(clamp(s[0], -1, 1)), r3(clamp(s[1], -1, 1)), clamp(s[2] | 0, 0, 2), s[3] ? 1 : 0, s[4] ? 1 : 0] : null));
  return f.every(Boolean) && f.some((s) => s[3]) ? f : null; // um trecho sem um tiro não ensina nada sobre o duelo
}
const pause = (c) => { c.dx = null; };
function finish(c, key, style, cal, lw = 1) { // fim da ronda: junta o que se mediu à conta (média móvel, × lw: peso da ronda); devolve true se mudou
  const S = c.dx; c.dx = null; if (!S || !key) return false;
  const e = S.e, q = {};
  if (e[0] >= 10) q.counterStrafe = e[1] / e[0];
  if (e[3] >= 8 && e[5] >= 8) q.recoilCtl = clamp((e[4] / e[5]) / Math.max(0.05, e[2] / e[3]), 0, 1.2); // 1: acerta tanto no fim da rajada como no início
  if (e[7] >= 10) q.lowHpPush = clamp(0.5 + e[6] / e[7] / 2, 0, 1); // 1 avança com pouca vida, 0 recua
  const wt = Object.values(S.w).reduce((a, b) => a + b, 0);
  if (!Object.keys(q).length && wt < 20 && !S.clips.length) return false;
  const P = acct(key);
  if ((P.r % HIST_EVERY) === 0) snapshot(key, style, cal); // versão para reverter
  for (const k of Object.keys(q)) { const n = P.n[k] = Math.min(4, (P.n[k] | 0) + 1); P.x[k] = r3((+P.x[k] || 0) + (q[k] - (+P.x[k] || 0)) * clamp(Math.max(WEIGHT, 1 / n) * lw, 0.05, 1)); }
  if (wt >= 20) { const first = !Object.keys(P.w).length, W = {}; for (const k of GUNS) { const sh = (S.w[k] || 0) / wt * 100, v = first ? sh : (P.w[k] || 0) * (1 - WEIGHT) + sh * clamp(WEIGHT * lw, 0.05, 0.6); if (v >= 1) W[k] = Math.round(v); } P.w = W; } // % do tempo com cada arma
  P.clips = [...S.clips, ...P.clips].slice(0, CLIPS); P.r++; P.at = Date.now(); save(); return true;
}

// ---------------- o que o bot lê ----------------
function weapons(P) { // [[arma, %]] por ordem, só as que os bots usam
  const W = (P && P.w) || {}, tot = GUNS.reduce((a, k) => a + (W[k] || 0), 0);
  return tot ? GUNS.filter((k) => W[k]).map((k) => [k, Math.round(100 * W[k] / tot)]).sort((a, b) => b[1] - a[1]) : [];
}
function confidence(style, cal, P) { // 0..1: quanto o clone já sabe do jogador (rondas, abates, hábitos extra, trechos e rondas do próprio bot)
  const s = style || {}, x = P || {};
  return r3(clamp(0.35 * Math.min(1, (s.r | 0) / 8) + 0.25 * Math.min(1, (s.k | 0) / 40) + 0.15 * Math.min(1, Object.keys(x.x || {}).length / 3) + 0.1 * Math.min(1, ((x.clips || []).length) / 4) + 0.15 * Math.min(1, ((cal && cal.r) | 0) / 4), 0, 1));
}
const confTxt = (c) => (c >= 0.75 ? 'Alta' : c >= 0.4 ? 'Média' : 'Baixa');
function ai(P, conf) { // parâmetros extra para o jogo (botAi em src/game.html valida e limita). Sem medidas: valores neutros
  const x = (P && P.x) || {}, W = weapons(P);
  return { recoilCtl: x.recoilCtl === undefined ? 0.5 : clamp(x.recoilCtl, 0, 1), counterStrafe: x.counterStrafe === undefined ? 0.4 : x.counterStrafe, lowHpPush: x.lowHpPush === undefined ? 0.5 : x.lowHpPush,
    guns: W.slice(0, 4), clips: conf >= 0.25 && P ? (P.clips || []).slice(0, CLIPS) : [], replay: r3(clamp(0.2 + 0.6 * conf, 0, 0.8)) };
}
function revert(key) { // volta à versão anterior: devolve { style, cal, at } para quem guarda (profiles.js), ou null
  const P = db[key]; if (!P || !P.hist.length) return null;
  const h = P.hist.pop(); P.clips = []; P.at = Date.now(); save(); return h;
}
const acct = (key) => db[key] || (db[key] = { v: 1, w: {}, x: {}, n: {}, clips: [], hist: [], r: 0 });
function snapshot(key, style, cal) { if (!style) return; const P = acct(key); P.hist.push({ at: Date.now(), r: P.r | 0, style, cal: cal || null }); if (P.hist.length > HIST) P.hist.shift(); save(); }
// Modo Espelho: o próprio jogador afina o seu bot. learn: aprender também com as partidas reais (ligado por defeito); tune: { aim, react, aggr } de -3 a 3; sim: última semelhança do Duelo Espelho
const learns = (key) => !db[key] || db[key].learn !== false;
function setLearn(key, on) { const P = acct(key); P.learn = !!on; save(); }
const TUNE = ['aim', 'react', 'aggr'], tuneOf = (P) => { const t = (P && P.tune) || {}; return { aim: t.aim | 0, react: t.react | 0, aggr: t.aggr | 0 }; };
function tune(key, k, d) { if (!TUNE.includes(k) && k !== 'reset') return false; const P = acct(key), t = tuneOf(P); if (k === 'reset') P.tune = {}; else { t[k] = clamp(t[k] + (d > 0 ? 1 : -1), -3, 3); P.tune = t; } save(); return true; }
function clearCal(key, style, cal) { snapshot(key, style, cal); const P = acct(key); P.tune = {}; P.clips = []; save(); } // quem chama apaga o botCal (profiles.js)
function setSim(key, score) { const P = acct(key); P.sim = { score, at: Date.now() }; save(); }
const info = (key) => { const P = db[key]; return P ? { r: P.r | 0, clips: (P.clips || []).length, hist: (P.hist || []).map((h) => [h.at, h.r | 0]) } : { r: 0, clips: 0, hist: [] }; };
module.exports = { GUNS, add, pause, finish, get, weapons, confidence, confTxt, ai, revert, info, snapshot, learns, setLearn, tune, tuneOf, clearCal, setSim };
