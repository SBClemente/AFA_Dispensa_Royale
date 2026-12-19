// Arsenal: créditos, caixas, abrir caixas (sorteio no servidor), equipar, vender e propostas de troca entre jogadores.
// Os itens ficam na conta (data/profiles.json, campo "arsenal"); as propostas de troca ficam em memória (24 h).
'use strict';
const crypto = require('crypto');
const SK = require('../client/skins.js');
const PF = require('./profiles'), DY = require('./daily');

const MAX_ITEMS = 400, CRATE_EVERY = 3, TRADE_TTL = 24 * 3600 * 1000, MAX_OUT = 10, MAX_SIDE = 12, MAX_COINS = 1e7;
const EARN = { kill: 2, perMin: 4, win: 1.6, loss: 0.8, minRound: 3, maxMin: 30 }; // ronda: perMin por minuto jogado × fator (vitória 1,6 / derrota ou empate 0,8), mínimo minRound, até maxMin minutos
const rnd = () => crypto.randomInt(0, 2 ** 30) / 2 ** 30; // sorteio com o gerador criptográfico do Node
let H = null; // { send(c, o), toast(c, msg, bad), clientsOf(key) -> [c], L }
const trades = new Map(); let nextTrade = 1;

const A = (key) => { // arsenal da conta; uma skin equipada no espaço de outra arma (a HK416 saiu e voltou) volta para o espaço dela
  const I = PF.arsenal(key);
  if (I && I.eq) for (const slot of Object.keys(I.eq)) {
    const it = itemOf(I, I.eq[slot]), s = it && SK.get(it.s);
    if (s && s.w && s.w !== slot && SK.SLOTS.includes(s.w)) { if (I.eq[s.w] == null) I.eq[s.w] = I.eq[slot]; delete I.eq[slot]; }
  }
  return I;
};
const crateOk = (k) => Object.prototype.hasOwnProperty.call(SK.CRATES, k);
const itemOf = (I, u) => I.items.find((it) => it.u === u);
function view(key) {
  const I = A(key); if (!I) return null;
  return { t: 'inv', coins: I.coins, crates: { ...I.crates }, items: I.items.map((it) => [it.u, it.s]), eq: { ...I.eq }, prog: I.prog, every: CRATE_EVERY, price: SK.CRATES.mil.price };
}
function skinsOf(key) { // skins equipadas (ids) para os outros verem: g = USP, s = escudo, a = AWP, k = faca; as outras armas pelo nome do espaço (hk416, g36…)
  const I = key && A(key), get = (slot) => { const it = I && I.eq[slot] && itemOf(I, I.eq[slot]); return it ? it.s : ''; };
  const o = { g: get('gun'), s: get('shield'), a: get('awp'), k: get('knife') || SK.DEFAULT_KNIFE.id };
  for (const slot of SK.SLOTS) if (!['gun', 'shield', 'awp', 'knife'].includes(slot)) { const id = get(slot); if (id) o[slot] = id; }
  return o;
}
function push(key, also) { // inventário atualizado para todas as janelas dessa conta (+ skins na sala, se mudaram)
  const v = view(key); if (!v) return;
  for (const c of H.clientsOf(key)) { H.send(c, v); if (also) H.skins(c, skinsOf(key)); }
}
function addItem(I, id) { const it = { u: I.nextU++, s: id, at: Date.now() }; I.items.push(it); return it; }
function dropItem(I, u) { const i = I.items.findIndex((it) => it.u === u); if (i < 0) return null; const [it] = I.items.splice(i, 1); for (const k of SK.SLOTS) if (I.eq[k] === u) delete I.eq[k]; return it; }

// ---------------- ganhar créditos e caixas a jogar ----------------
function kill(key) { const I = A(key); if (I) { I.coins += EARN.kill; PF.dirty(); } }
function round(key, won, secs) { // fim de ronda jogada: créditos pelo tempo de jogo e pelo resultado; a cada 3 rondas, uma caixa
  const I = A(key); if (!I) return null;
  const mins = Math.max(0, Math.min(EARN.maxMin, (+secs || 0) / 60)), f = won ? EARN.win : EARN.loss;
  const coins = Math.max(EARN.minRound, Math.round(EARN.perMin * mins * f)); I.coins += coins;
  let crate = null; I.prog = (I.prog || 0) + 1;
  if (I.prog >= CRATE_EVERY) { I.prog = 0; crate = anyCrate(I); } // qualquer das 4 caixas
  PF.dirty(); push(key);
  return { coins, crate, mins: Math.round(mins), f };
}
function anyCrate(I) { const ks = Object.keys(SK.CRATES), k = ks[Math.floor(rnd() * ks.length)]; I.crates[k] = (I.crates[k] || 0) + 1; return k; }
function give(key, crates, coins) { // recompensas (server/rewards.js): n caixas sorteadas entre as 4 e créditos; devolve as caixas que saíram
  const I = A(key); if (!I) return null;
  const out = []; for (let i = 0; i < (crates | 0); i++) out.push(anyCrate(I));
  I.coins += Math.max(0, coins | 0); PF.dirty(); if (H) push(key);
  return out;
}

// ---------------- propostas de troca ----------------
const tradeView = (t) => ({ id: t.id, from: PF.nameOf(t.from), to: PF.nameOf(t.to), give: t.give.map((u) => [u, (itemOf(A(t.from), u) || {}).s || '']),
  get: t.get.map((u) => [u, (itemOf(A(t.to), u) || {}).s || '']), gc: t.gc, wc: t.wc, at: t.at, msg: t.msg });
function tradesOf(key) {
  const now = Date.now();
  for (const [id, t] of trades) if (now - t.at > TRADE_TTL) trades.delete(id);
  return { t: 'trades', list: [...trades.values()].filter((t) => t.from === key || t.to === key).map(tradeView) };
}
function pushTrades(...keys) { for (const k of new Set(keys)) for (const c of H.clientsOf(k)) H.send(c, tradesOf(k)); }
function tradeValid(t) {
  const F = A(t.from), T = A(t.to);
  return F && T && t.give.every((u) => itemOf(F, u)) && t.get.every((u) => itemOf(T, u)) && F.coins >= t.gc && T.coins >= t.wc;
}
const uList = (a, I) => [...new Set((Array.isArray(a) ? a : []).slice(0, MAX_SIDE).map((u) => u | 0))].filter((u) => itemOf(I, u));
const coinsArg = (v) => Math.max(0, Math.min(MAX_COINS, Math.floor(+v || 0)));
function newTrade(c, m) {
  const to = PF.keyOf(String(m.to || '')), F = A(c.acct), T = A(to);
  if (!T || to === c.acct) return H.toast(c, 'Escolhe outro jogador para a troca.', 1);
  if ([...trades.values()].filter((t) => t.from === c.acct).length >= MAX_OUT) return H.toast(c, 'Já tens ' + MAX_OUT + ' propostas abertas: cancela alguma primeiro.', 1);
  const t = { id: nextTrade++, from: c.acct, to, give: uList(m.give, F), get: uList(m.get, T), gc: coinsArg(m.gc), wc: coinsArg(m.wc), at: Date.now(), msg: String(m.msg || '').replace(/[\u0000-\u001f<>]/g, '').slice(0, 80) };
  if (!t.give.length && !t.get.length && !t.gc && !t.wc) return H.toast(c, 'A proposta está vazia.', 1);
  if (t.gc > F.coins) return H.toast(c, 'Não tens créditos suficientes.', 1);
  trades.set(t.id, t);
  H.L.info('NET', `⇄ ${PF.nameOf(t.from)} propôs uma troca a ${PF.nameOf(to)} (${t.give.length}+${t.gc}🪙 por ${t.get.length}+${t.wc}🪙)`);
  for (const o of H.clientsOf(to)) H.toast(o, PF.nameOf(t.from) + ' fez-te uma proposta de troca: abre o Arsenal › Trocas.');
  H.toast(c, 'Proposta enviada a ' + PF.nameOf(to) + '.');
  pushTrades(t.from, t.to);
}
function answer(c, id, ok) {
  const t = trades.get(id | 0); if (!t) return pushTrades(c.acct);
  if (t.to !== c.acct && !(t.from === c.acct && !ok)) return; // aceitar/recusar: o destinatário; cancelar: quem propôs
  trades.delete(t.id);
  if (!ok) { pushTrades(t.from, t.to); for (const o of H.clientsOf(t.from === c.acct ? t.to : t.from)) H.toast(o, PF.nameOf(c.acct) + (t.from === c.acct ? ' cancelou a proposta de troca.' : ' recusou a tua proposta de troca.')); return; }
  if (!tradeValid(t)) { H.toast(c, 'A troca já não é possível: algum item ou os créditos mudaram.', 1); return pushTrades(t.from, t.to); }
  const F = A(t.from), T = A(t.to);
  for (const u of t.give) { const it = dropItem(F, u); addItem(T, it.s); }
  for (const u of t.get) { const it = dropItem(T, u); addItem(F, it.s); }
  F.coins += t.wc - t.gc; T.coins += t.gc - t.wc; PF.dirty();
  for (const [id2, o] of trades) if (!tradeValid(o)) trades.delete(id2); // propostas que ficaram impossíveis
  H.L.info('NET', `⇄ troca feita: ${PF.nameOf(t.from)} ↔ ${PF.nameOf(t.to)}`);
  for (const o of H.clientsOf(t.from)) H.toast(o, PF.nameOf(t.to) + ' aceitou a troca! Os itens já estão no teu Arsenal.');
  H.toast(c, 'Troca feita!');
  push(t.from, true); push(t.to, true); pushTrades(t.from, t.to); H.outfit(t.from); H.outfit(t.to); // quem deu o uniforme vestido fica com o de origem
}

// ---------------- mensagens do cliente (só com conta) ----------------
function handle(c, m) {
  if (!c.acct) return false;
  const I = A(c.acct); if (!I) return false;
  switch (m.t) {
    case 'inv': H.send(c, view(c.acct)); H.send(c, tradesOf(c.acct)); return true;
    case 'buy': {
      const k = String(m.c), price = crateOk(k) && SK.CRATES[k].price; if (!price) return true;
      if (I.coins < price) { H.toast(c, 'Faltam ' + (price - I.coins) + ' créditos.', 1); return true; }
      I.coins -= price; I.crates[k] = (I.crates[k] || 0) + 1; PF.dirty(); push(c.acct); return true;
    }
    case 'open': {
      const k = String(m.c); if (!crateOk(k)) return true;
      if (!(I.crates[k] > 0)) { H.toast(c, 'Não tens nenhuma ' + SK.CRATES[k].name + '.', 1); return true; }
      if (I.items.length >= MAX_ITEMS) { H.toast(c, 'O Arsenal está cheio (' + MAX_ITEMS + '): vende alguma coisa.', 1); return true; }
      I.crates[k]--; const s = SK.roll(k, rnd), it = addItem(I, s.id); PF.dirty();
      H.send(c, { t: 'opened', c: k, u: it.u, s: s.id }); push(c.acct); DY.crate(c.acct, PF.nameOf(c.acct), s, c.dev);
      if (s.r >= 3) H.L.info('NET', `🎁 ${c.name} abriu ${SK.CRATES[k].name}: ${s.name} (${SK.RARITY[s.r].name})`);
      return true;
    }
    case 'equip': {
      const slot = String(m.slot), u = m.u | 0; if (!SK.SLOTS.includes(slot)) return true;
      if (u) { const it = itemOf(I, u), s = it && SK.get(it.s); if (!s || s.w !== slot) return true; I.eq[slot] = u; } else delete I.eq[slot];
      PF.dirty(); push(c.acct, true); return true;
    }
    case 'sell': {
      const it = itemOf(I, m.u | 0), s = it && SK.get(it.s); if (!s) return true;
      if ([...trades.values()].some((t) => (t.from === c.acct && t.give.includes(it.u)) || (t.to === c.acct && t.get.includes(it.u)))) { H.toast(c, 'Esse item está numa proposta de troca.', 1); return true; }
      dropItem(I, it.u); I.coins += SK.RARITY[s.r].sell; PF.dirty(); push(c.acct, true); if (s.w === 'uniform') H.outfit(c.acct); return true;
    }
    case 'invOf': { // itens de outro jogador (para pedir numa troca)
      const key = PF.keyOf(String(m.name || '')), O = key !== c.acct && A(key);
      H.send(c, { t: 'invOf', name: O ? PF.nameOf(key) : '', items: O ? O.items.map((it) => [it.u, it.s]) : [] }); return true;
    }
    case 'trades': H.send(c, tradesOf(c.acct)); return true;
    case 'tradeNew': newTrade(c, m); return true;
    case 'tradeAns': answer(c, m.id, !!m.ok); return true;
  }
  return false;
}
module.exports = { init: (h) => { H = h; }, handle, view, skinsOf, kill, round, give, tradesOf, EARN };
