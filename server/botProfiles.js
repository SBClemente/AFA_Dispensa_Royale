// Estilo de jogo de cada jogador (medido aqui a partir do estado que ele já manda, sem nada novo na rede nem no jogo) e os bots que o imitam.
// Por sala e por jogador só há contadores em memória (c.mv); a média vai para data/profiles.json no fim da ronda (PF.skill).
'use strict';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;

// ---------------- medir (um jogador a pé, em jogo) ----------------
const STEP = 200, GAP = 1000, IDLE = 3, SPRINT = 0.9, LATERAL = 0.25, MIN_S = 20; // ms entre amostras · ms sem notícias · s parado · m/s a correr (a andar são 0,72) · m/s de lado · s mínimos para a ronda contar
const fresh = () => ({ at: 0, x: 0, z: 0, yaw: 0, side: 0, idle: 0, t: 0, cr: 0, pr: 0, sp: 0, sd: 0, st: 0, hd: 0, hn: 0 });
function sample(c, m, now = Date.now()) { // c.cr: postura já validada (0 de pé, 1 agachado, 2 deitado)
  const S = c.mv || (c.mv = fresh()), x = +m.x, z = +m.z, yaw = +m.yaw, ms = now - S.at;
  if (![x, z, yaw].every(Number.isFinite)) return;
  if (S.at && ms < STEP) return;
  const dt = ms / 1000, dx = x - S.x, dz = z - S.z, v = Math.hypot(dx, dz) / dt, still = dx === 0 && dz === 0 && yaw === S.yaw;
  const skip = !S.at || ms > GAP || v > 3; // primeira amostra, renasceu ou foi levado para outro sítio
  S.at = now; S.x = x; S.z = z; S.yaw = yaw; if (skip) { S.side = 0; return; }
  S.idle = still ? S.idle + dt : 0; if (S.idle > IDLE) return; // parado a olhar para o ar não diz nada do estilo
  S.t += dt; if (c.cr === 1) S.cr += dt; else if (c.cr === 2) S.pr += dt;
  if (v > SPRINT) S.sp += dt; if (m.sd === 1) S.sd += dt;
  const lat = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / dt, side = lat > LATERAL ? 1 : lat < -LATERAL ? -1 : 0;
  if (side && S.side && side !== S.side) S.st++; if (side) S.side = side;
}
const pause = (c) => { if (c.mv) c.mv.at = 0; }; // morto, a voar ou fora do jogo
function hitDist(c, t) { if (c.mv && Number.isFinite(c.px) && Number.isFinite(t.px)) { const d = Math.hypot(c.px - t.px, c.pz - t.pz); if (d < 20) { c.mv.hd += d; c.mv.hn++; } } }
function finish(c, o) { // fim da ronda: métricas desta ronda (só as que foram mesmo medidas), ou null se jogou pouco. o = { pvp, raid }
  const S = c.mv; c.mv = null; if (!S || S.t < MIN_S) return null;
  const q = { crouchRatio: S.cr / S.t, proneRatio: S.pr / S.t, sprintRatio: S.sp / S.t, strafeRate: S.st / S.t };
  if (o.raid) q.shieldRatio = S.sd / S.t; // só no RAID há escudo
  if (S.hn >= 3) q.avgKillDist = S.hd / S.hn;
  if (c.sf >= 10) q.accuracy = c.sh / c.sf;
  if (o.pvp && c.fk + c.fd > 0) q.kd = c.fk / Math.max(1, c.fd); // no RAID abatem-se dezenas de bots: não serve de K/D
  return q;
}
const WINDOW = 10; // média móvel simples: cada ronda nova pesa 1/n, até 1/10
function merge(old, q) { // old = p.skill (ou nada); n = quantas rondas entraram em cada média
  const s = { ...(old || {}), n: { ...((old && old.n) || {}) } };
  for (const k of Object.keys(q)) { const n = s.n[k] = Math.min(WINDOW, (s.n[k] | 0) + 1); s[k] = r3((+s[k] || 0) + (q[k] - (+s[k] || 0)) / n); }
  s.reactionMs = params(s, s.kd === undefined ? 1 : s.kd).reactionMs; s.archetype = archetype(s);
  return s;
}

// ---------------- classificar ----------------
function archetype(s) { // o traço que mais passa do normal; nenhum = Equilibrado
  const T = [['Sniper Deitado', (s.proneRatio || 0) / 0.15], ['Tanque/Escudo', (s.shieldRatio || 0) / 0.25], ['Tático Agachado', (s.crouchRatio || 0) / 0.25], ['Rushador', (s.sprintRatio || 0) / 0.3]];
  const b = T.reduce((a, x) => (x[1] > a[1] ? x : a)); return b[1] >= 1 ? b[0] : 'Equilibrado';
}
function params(s, kd) { // métricas -> como o bot joga. Velocidades nunca acima das de um jogador; o dano e a física são os do jogo
  const sk = 0.45 + 0.28 * Math.log2(Math.max(0.15, kd)), ac = s.accuracy === undefined ? sk : (s.accuracy - 0.08) / 0.35;
  const k = clamp(0.75 * sk + 0.25 * clamp(ac, 0, 1), 0, 1), v = (x, d) => (x === undefined ? d : x); // k: 0 = fraco, 0,45 = médio, 1 = ás
  return { speed: r3(clamp(0.56 + 0.14 * k, 0.5, 0.72)), strafeCadence: r2(clamp(0.6 + 1.5 * v(s.strafeRate, 0.3), 0.5, 2.2)), crouchChance: r2(clamp(1.3 * v(s.crouchRatio, 0.08), 0, 0.8)), proneChance: r2(clamp(1.2 * v(s.proneRatio, 0), 0, 0.6)),
    aimSpread: r3(k < 0.45 ? 0.075 - 0.03 * k / 0.45 : 0.045 - 0.017 * (k - 0.45) / 0.55), reactionMs: Math.round(k < 0.45 ? 850 - 350 * k / 0.45 : 500 - 260 * (k - 0.45) / 0.55), burst: 3 + Math.round(2 * k), firePause: r2(1.5 - 0.95 * k),
    preferredRange: r2(clamp(v(s.avgKillDist, s.proneRatio >= 0.15 ? 2.2 : s.sprintRatio >= 0.3 ? 0.9 : 1.4), 0.6, 3)), sprintChance: r2(clamp(1.6 * v(s.sprintRatio, 0.15), 0, 0.9)), shieldUseChance: r2(clamp(v(s.shieldRatio, 0), 0, 0.9)) };
}

// ---------------- lista de bots ----------------
const preset = (id, name, kd, s) => ({ id, displayName: name, name, kdRef: kd, archetype: archetype(s), outfitId: '', gender: 'M', real: false, params: params(s, kd) });
const PRESETS = [
  preset('as', 'Ás', 4, { accuracy: 0.4, strafeRate: 0.7, crouchRatio: 0.2, sprintRatio: 0.28, avgKillDist: 1.6 }),
  preset('veterano', 'Veterano', 2, { accuracy: 0.28, strafeRate: 0.5, crouchRatio: 0.15, sprintRatio: 0.25, avgKillDist: 1.5 }),
  preset('medio', 'Médio', 1, { accuracy: 0.22, strafeRate: 0.3, crouchRatio: 0.06, sprintRatio: 0.15, avgKillDist: 1.4 }),
  preset('recruta', 'Recruta', 0.4, { accuracy: 0.12, strafeRate: 0.1, crouchRatio: 0.02, sprintRatio: 0.05, avgKillDist: 1.2 })];
const MAX_CLONES = 40, TTL = 30000;
function clone(p) { // p = PF.players(): { key, name, outfitId, sex, stats, skill }
  const s = p.skill || {}, kd = s.kd !== undefined ? s.kd : p.stats.totalKills / Math.max(1, p.stats.totalDeaths), w = Math.min(1, p.stats.roundsPlayed / 5); // com poucas rondas o bot fica mais perto do médio
  return { id: 'j:' + p.key, displayName: 'BOT • ' + p.name, name: p.name, kdRef: r2(kd), archetype: archetype(s), outfitId: p.outfitId, gender: p.sex === 'F' ? 'F' : 'M', real: true, rounds: p.stats.roundsPlayed, params: params(s, 1 + (Math.min(kd, 8) - 1) * w) };
}
let cache = null, at = 0;
function list(players) { // por K/D, do mais forte para o mais fraco. players: função, só chamada quando a lista guardada passa de 30 s
  if (!cache || Date.now() - at > TTL) {
    const C = players().filter((p) => p.stats && p.stats.roundsPlayed > 0 && p.stats.totalKills + p.stats.totalDeaths > 0).sort((a, b) => b.stats.roundsPlayed - a.stats.roundsPlayed).slice(0, MAX_CLONES).map(clone);
    cache = [...C, ...PRESETS].sort((a, b) => b.kdRef - a.kdRef); at = Date.now();
  }
  return cache;
}
const find = (L, id) => (typeof id === 'string' && id && L.find((b) => b.id === id)) || null;
function mixed(L, n) { // Automático: metade jogadores reais (enquanto houver), metade níveis, sem repetir antes de esgotar
  const mix = (a) => a.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]), C = mix(L.filter((b) => b.real)), out = []; let P = [];
  for (let i = 0; i < n; i++) { if (i % 2 === 0 && C.length) out.push(C.pop()); else { if (!P.length) P = mix(PRESETS); out.push(P.pop()); } }
  return out;
}
module.exports = { sample, pause, hitDist, finish, merge, archetype, params, list, find, mixed, PRESETS };
