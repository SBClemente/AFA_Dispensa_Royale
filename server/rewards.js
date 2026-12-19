// Recompensas por progressão: conquistas (caixas), subida de posto de carreira e competitivo (créditos, mais quanto mais alto),
// recordes batidos (caixas) e o primeiro raid do dia (caixa). Tudo é pago uma vez por conta: o que já foi pago fica em p.rw
// (data/profiles.json), por isso o mesmo cálculo serve para o retroativo (ao arrancar o servidor) e para o que acontece a jogar.
// As listas e os valores estão em client/ranks.js (ACH, promoCr); o menu (aba Postos) mostra as conquistas.
'use strict';
const RK = require('../client/ranks.js');
const PF = require('./profiles'), INV = require('./inventory'), DY = require('./daily');

const XP = { totalKills: 10, totalAssists: 5, roundsPlayed: 20, wins: 50, bonusXp: 1 }, XP_K = 10; // igual a XP e XP_K em src/game.html (patente de carreira)
const REC_N = { streak: 'maior série de abates', dayKills: 'mais abates num dia', dayDmg: 'mais dano num dia', dayWins: 'mais vitórias num dia' };
const RAID_DAY = 1; // caixas pelo primeiro raid do dia (pelo menos 1 vaga limpa)
const DAILY = 1, DAILY_BACK = 30; // caixa do dia: por cada dia em que entra; retroativo: um por dia desde a criação da conta até à última visita (no máximo 30)
const dayOf = (iso) => { const t = Date.parse(iso); return Number.isFinite(t) ? new Date(t).toLocaleDateString('en-CA', { timeZone: 'Europe/Lisbon' }) : ''; };
const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000); // datas AAAA-MM-DD
let H = null; // { send(c, o), toast(c, msg), clientsOf(key) -> [c], L }

const xpOf = (s) => { let n = 0; for (const k in XP) n += XP[k] * Math.max(0, +s[k] || 0); return Math.round(n); };
function values(key) { // valor de cada coisa que as conquistas contam
  const g = PF.progress(key); if (!g) return null;
  const v = { streak: DY.bestStreak(key), raids: g.raids, clear: g.clear, clear15: g.clear15 };
  for (const a of RK.ACH) if (!(a.v in v)) v[a.v] = Math.floor(+g.stats[a.v] || 0);
  return { v, g };
}
function view(key) { // o que o menu mostra: conquistas feitas e o valor atual de cada contador
  const rw = PF.rewards(key), x = values(key); if (!rw || !x) return null;
  return { t: 'ach', got: rw.ach.slice(), v: x.v, car: rw.car, comp: rw.comp };
}
const pl = (n, one, many) => n + ' ' + (n === 1 ? one : many);
const gotTxt = (crates, coins) => [crates && '+' + pl(crates, 'caixa', 'caixas'), coins && '+' + coins + ' 🪙'].filter(Boolean).join(' e ');
function pay(key, crates, coins, what) { // entrega e avisa: what = [texto curto de cada motivo]
  if (!crates && !coins) return;
  INV.give(key, crates, coins); PF.dirty();
  const got = gotTxt(crates, coins), on = H ? H.clientsOf(key) : [];
  if (on.length) for (const c of on) H.toast(c, (what.length === 1 ? what[0] : what.length + ' recompensas novas') + ': ' + got + '!');
  else { const rw = PF.rewards(key), o = rw.news || {}; rw.news = { n: (o.n | 0) + what.length, k: (o.k | 0) + crates, c: (o.c | 0) + coins }; } // fica para a próxima entrada
  if (H) H.L.info('NET', `🎁 ${PF.nameOf(key)}: ${what.join(', ')} (${got})`);
  push(key);
}
function push(key) { if (H) { const v = view(key); if (v) for (const c of H.clientsOf(key)) H.send(c, v); } }

// caixa do dia: a primeira vez que a conta aparece em cada dia (dia de Lisboa)
function daily(key) {
  const rw = PF.rewards(key), day = DY.today(); if (!rw || rw.day === day) return;
  rw.day = day; pay(key, DAILY, 0, ['📦 caixa do dia']);
}
// conquistas e postos: compara o progresso da conta com o que já foi pago e paga a diferença
function sync(key, noDaily) {
  if (!noDaily) daily(key);
  const rw = PF.rewards(key), x = values(key); if (!rw || !x) return;
  let crates = 0, coins = 0; const what = [];
  for (const a of RK.ACH) if (!rw.ach.includes(a.id) && x.v[a.v] >= a.n) { rw.ach.push(a.id); crates += a.c; what.push('🏅 conquista «' + a.name + '»'); }
  const ci = RK.of(xpOf(x.g.stats) / XP_K), pi = RK.of(x.g.rpPeak); // carreira nunca desce; competitivo pelo melhor de sempre (descer e voltar a subir não paga outra vez)
  for (let i = (rw.car | 0) + 1; i <= ci; i++) { coins += RK.promoCr(i); what.push('🎖 carreira: ' + RK.LIST[i].name); }
  for (let i = (rw.comp | 0) + 1; i <= pi; i++) { coins += RK.promoCr(i); what.push('🎖 competitivo: ' + RK.LIST[i].name); }
  rw.car = Math.max(rw.car | 0, ci); rw.comp = Math.max(rw.comp | 0, pi);
  if (crates || coins) pay(key, crates, coins, what); else PF.dirty();
}
// recorde batido: uma caixa, no máximo uma vez por dia por recorde e por conta
function record(key, id, day, txt) {
  const rw = PF.rewards(key); if (!rw) return;
  if (rw.rec[id] === day) return;
  rw.rec[id] = day; pay(key, 1, 0, ['🏆 recorde: ' + txt]);
}
// raid acabado (com pelo menos 1 vaga limpa): res = resultado de PF.coopRun
function raid(key, res, vn, group) {
  const rw = PF.rewards(key); if (!rw) return; const day = DY.today();
  if (rw.raidDay !== day) { rw.raidDay = day; pay(key, RAID_DAY, 0, ['⚔ raid do dia']); }
  if (res && res.best) {
    const slot = vn + ':' + group, txt = 'raid ' + vn + ' vagas (' + (group === '1' ? 'solo' : 'equipa ' + group) + ')';
    record(key, 'raid:' + slot, day, 'pessoal no ' + txt);
    if (res.rank === 1) record(key, 'raid1:' + slot, day, '1.º lugar no ' + txt);
  }
  sync(key);
}
// ao entrar: avisos guardados enquanto estava fora + lista das conquistas
function login(c) {
  const rw = PF.rewards(c.acct); if (!rw) return;
  sync(c.acct);
  const o = rw.news; delete rw.news;
  if (o && (o.k || o.c)) { PF.dirty(); H.toast(c, '🎁 Enquanto estiveste fora ganhaste ' + pl(o.n | 0, 'recompensa', 'recompensas') + ': ' + gotTxt(o.k | 0, o.c | 0) + '. Vê o Arsenal!'); }
  H.send(c, view(c.acct));
}
// retroativo (contas que ainda não têm p.rw, ao arrancar): recordes que já tem e recordes pessoais do RAID; depois conquistas e postos
function backfill() {
  const holders = new Map(); for (const [id, name, day] of DY.held()) holders.set(id, [String(name).toLowerCase(), day]);
  const top = new Map(); // tabela do raid -> conta em 1.º
  for (const vn of [5, 10, 15]) for (const g of ['1', '2-4', '5-10', '11-25']) { const t = PF.coopTop(1, '', vn, g)[0]; if (t) top.set(vn + ':' + g, t.key); }
  let n = 0;
  for (const key of PF.keys()) {
    if (PF.rewards(key, true)) continue; // já tem registo: já foi pago
    const rw = PF.rewards(key); if (!rw) continue; n++;
    const name = PF.nameOf(key).toLowerCase(), what = []; let crates = 0;
    for (const [id, [h, day]] of holders) if (h === name) { rw.rec[id] = day; crates++; what.push('🏆 recorde: ' + REC_N[id]); }
    for (const slot of PF.progress(key).raidSlots) {
      rw.rec['raid:' + slot] = '-'; crates++; what.push('🏆 recorde pessoal no raid ' + slot.replace(':', ' vagas, equipa '));
      if (top.get(slot) === key) { rw.rec['raid1:' + slot] = '-'; crates++; what.push('🏆 1.º lugar no raid ' + slot.replace(':', ' vagas, equipa ')); }
    }
    if (crates) pay(key, crates, 0, what);
    sync(key, true); // a caixa do dia retroativa vem a seguir
  }
  if (n && H) H.L.info('SYS', `recompensas: retroativo feito para ${n} conta(s)`);
  let m = 0;
  for (const key of PF.keys()) { // caixas do dia de antes deste update: contas que ainda não têm rw.day
    const rw = PF.rewards(key), g = PF.progress(key); if (!rw || !g || rw.day !== undefined) continue;
    const a = dayOf(g.created), b = dayOf(g.seen) || a; if (!a) { rw.day = ''; continue; }
    const days = Math.max(1, Math.min(DAILY_BACK, daysBetween(a, b) + 1));
    rw.day = b; m++; pay(key, DAILY * days, 0, ['📦 caixas do dia (' + days + (days === 1 ? ' dia)' : ' dias)')]);
  }
  if (m && H) H.L.info('SYS', `recompensas: caixas do dia retroativas para ${m} conta(s)`);
}

function init(h) {
  H = h;
  DY.onRecord((id, key, name) => record(key, id, DY.today(), REC_N[id] || id));
  backfill();
}
module.exports = { init, sync, raid, login, view };
