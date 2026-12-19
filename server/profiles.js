// Contas dos jogadores (Nome + PIN ou palavra-passe) em data/profiles.json. Sem dependências; a pasta data/ nunca vai para o GitHub.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const L = require('./log');
const REC = require('./recovery'), { keyOf, sha, same } = REC;
const BP = require('./botProfiles');
const { FREE, DEFAULT, norm } = require('../client/uniforms.js');
// uniformes: os FREE são de todos; os das caixas (Fardas/Palhaçada) só para quem tem o item 'u_<id>' no Arsenal
const freeNorm = (v) => { const o = norm(v), [id, s] = o.split(':'); return FREE.includes(id) ? o : DEFAULT + (s ? ':F' : ''); };
const owned = (p) => new Set([...FREE, ...((p.arsenal && p.arsenal.items) || []).map((it) => String(it.s)).filter((s) => s.startsWith('u_')).map((s) => s.slice(2))]);

const DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data'), FILE = path.join(DIR, 'profiles.json');
const MAX_PROFILES = 5000, MAX_TOKENS = 5, MAX_NEW_PER_HOUR = 10;
const STATS = ['totalKills', 'totalDeaths', 'totalAssists', 'totalDamage', 'roundsPlayed', 'wins', 'bonusXp']; // bonusXp: XP extra do bónus de sala
const PREFS = { sens: [0.05, 3], sfx: [0, 1], chat: [0, 1.5], music: [0, 1] };
const KEY = /^[A-Za-z0-9]{1,24}$/; // e.code de uma tecla (KeyW, Digit1, Space…) ou Mouse3/Mouse4

const profiles = new Map(); // nome em minúsculas -> perfil

// ---------------- disco (ficheiro temporário + rename: nunca fica a meio) ----------------
let readOnly = false, dirty = false, timer = null, writing = false;
function load() {
  let txt;
  try { fs.mkdirSync(DIR, { recursive: true }); txt = fs.readFileSync(FILE, 'utf8'); }
  catch (e) { if (e.code !== 'ENOENT') { readOnly = true; L.err('SYS', `contas: não consigo ler ${FILE} (${e.code}); nada será gravado`); } return; }
  let old = 0;
  try {
    for (const [k, p] of Object.entries(JSON.parse(txt).profiles)) if (p && p.name && (p.pinHash || p.googleSub)) {
      if (p.coop !== undefined || p.coopRuns !== undefined) { delete p.coop; delete p.coopRuns; old++; } // recordes do antigo co-op: limpos (só contam os do RAID)
      if (p.raid && !p.raidBy) p.raidBy = { ['10:' + raidG(p.raid.n)]: p.raid }; // recordes de antes das vagas à escolha: eram todos de 10 vagas
      if (!p.createdAt) { p.createdAt = p.created || new Date().toISOString(); delete p.created; } // contas antigas
      if (!p.lastSeen) p.lastSeen = p.createdAt;
      delete p.unlockedOutfits; // antigo: agora calcula-se (FREE + uniformes no Arsenal)
      p.tokens = (p.tokens || []).map((t) => (typeof t === 'string' ? { h: t, t: Date.now() } : t)); // sessões antigas passam a ter validade
      profiles.set(k, p);
    }
    L.info('SYS', `contas: ${profiles.size} perfil(s) carregado(s)`);
    if (old) { L.info('SYS', `recordes: ${old} recorde(s) do antigo co-op apagado(s); ficam só os do RAID`); save(); }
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

// ---------------- PIN / palavra-passe: scrypt, um de cada vez e fora da thread do jogo ----------------
const scrypt = (p, inner) => new Promise((res, rej) => crypto.scrypt(inner, p.salt, 32, { N: 32768, r: 8, p: 1, maxmem: 64 << 20 }, (e, k) => (e ? rej(e) : res('s1:' + k.toString('hex')))));
const inner = (p, pin) => sha(p.salt + ':' + pin); // o hash antigo; agora é só a entrada do scrypt
let tail = Promise.resolve(), queued = 0;
function queue(fn) { // em fila: tentativas em paralelo não passam à frente do limite nem ocupam o processador todo
  if (queued >= 40) return Promise.resolve(err('O servidor está ocupado. Tenta daqui a pouco.'));
  queued++; const r = tail.then(fn).catch((e) => { L.err('SYS', 'contas: ' + e.message); return err('Algo falhou no servidor. Tenta outra vez.'); }).then((v) => { queued--; return v; });
  tail = r; return r;
}
async function pinOk(p, pin) {
  if (!p.pinHash) return false; // conta só com Google
  const h = inner(p, pin); return same(p.pinHash.startsWith('s1:') ? await scrypt(p, h) : h, p.pinHash); }
async function setPin(p, pin) { const n = { salt: crypto.randomBytes(16).toString('hex') }; const h = await scrypt(n, inner(n, pin)); p.salt = n.salt; p.pinHash = h; p.weak = false; provider(p); }
function provider(p) { p.authProvider = p.googleSub ? (p.pinHash ? 'both' : 'google') : 'pin'; } // sem o campo (contas antigas) = 'pin'
async function upgrade() { // contas antigas: reforça o hash já ao arrancar, sem esperar que o jogador entre
  let n = 0;
  for (const p of profiles.values()) if (p.pinHash && !p.pinHash.startsWith('s1:')) await queue(async () => { if (!p.pinHash.startsWith('s1:')) { p.pinHash = await scrypt(p, p.pinHash); n++; } });
  if (n) { L.info('SYS', `contas: ${n} PIN(s) com proteção reforçada`); save(); }
}
function pinErr(pin, name) { // regras para um PIN novo (os antigos de 4 e 5 dígitos continuam a entrar)
  if (pin.length < 6 || pin.length > 64) return 'Usa pelo menos 6 caracteres (números, letras ou ambos).';
  const low = pin.toLowerCase(), step = new Set([...low].slice(1).map((c, i) => c.charCodeAt(0) - low.charCodeAt(i)));
  if (new Set(low).size < 3 || (step.size === 1 && Math.abs([...step][0]) <= 1) || low === keyOf(name) || ['password', 'qwerty', '123123'].includes(low)) return 'Esse é fácil de adivinhar. Escolhe outro.';
  return '';
}
const pinStr = (x) => (typeof x === 'string' ? x.slice(0, 65).normalize('NFC') : '');

// ---------------- limite de tentativas (um PIN de 4 dígitos só tem 10 000 combinações) ----------------
const fails = new Map(); // 'c:conta' ou 'i:ip' -> { n, until, t }
const news = new Map();  // ip -> horas a que criou contas
const FORGET = { c: 24 * 3600000, i: 30 * 60000, r: 24 * 3600000, g: 30 * 60000, m: 3600000 }; // conta, IP, códigos de recuperação por IP, tokens da Google e pedidos de email por IP
function blocked(k) { const f = fails.get(k); return f && f.until > Date.now() ? f.until - Date.now() : 0; }
function fail(k, free) { // depois de `free` falhas, espera 1 min, 2, 4… até 60
  const now = Date.now(), f = fails.get(k) || { n: 0, until: 0, t: 0 };
  if (now - f.t > FORGET[k[0]]) f.n = 0;
  f.n++; f.t = now; if (f.n >= free) f.until = now + Math.min(60, 2 ** (f.n - free)) * 60000;
  fails.set(k, f);
}
setInterval(() => {
  const now = Date.now();
  for (const [k, f] of fails) if (now - f.t > FORGET[k[0]]) fails.delete(k);
  for (const [k, a] of news) if (now - a[a.length - 1] > 3600000) news.delete(k);
}, 600000).unref();

// ---------------- contas ----------------
const err = (msg) => ({ err: msg });
const SESSION = 90 * 86400000; // uma sessão sem uso durante 90 dias deixa de entrar sozinha
const live = (p) => (p.tokens || []).filter((x) => Date.now() - x.t < SESSION);
const waitMsg = (ms) => err(`Demasiadas tentativas. Espera ${Math.ceil(ms / 60000)} min.`);
function newToken(p) { // o browser guarda o token (não o PIN); aqui fica só o hash
  const t = crypto.randomBytes(24).toString('hex'); p.tokens = [...live(p), { h: sha(t), t: Date.now() }].slice(-MAX_TOKENS); save(); return t;
}
function newRec(p) { const code = REC.newCode(); p.recHash = REC.hashCode(code); p.recAt = new Date().toISOString(); save(); return code; } // só o hash fica guardado
const login = (name, pin, ip, outfit, create) => queue(() => doLogin(name, pinStr(pin), ip, outfit, create)); // create: true = criar conta; false = entrar numa que já existe
async function doLogin(name, pin, ip, outfit, create) {
  if (String(name).length < 2) return err('O nome precisa de pelo menos 2 letras.');
  if (!pin) return err('Escreve o teu PIN.');
  const key = keyOf(name), wait = Math.max(create ? 0 : blocked('c:' + key), blocked('i:' + ip));
  if (wait) return waitMsg(wait);
  let p = profiles.get(key);
  if (p && create) return err(`O nome "${p.name}" já existe. Escolhe outro, ou usa ENTRAR se a conta é tua.`);
  if (!p && !create) { fail('i:' + ip, 15); return err('Não há nenhuma conta com esse nome. Usa CRIAR CONTA.'); }
  if (p) {
    if (!(await pinOk(p, pin))) { fail('c:' + key, 5); fail('i:' + ip, 15); return err(`PIN errado para "${p.name}".`); }
    fails.delete('c:' + key); p.weak = pin.length < 6;
    return { key, token: newToken(p), created: false };
  }
  const bad = pinErr(pin, name); if (bad) return err(bad);
  const no = canCreate(ip); if (no) return err(no);
  p = newProfile(name, outfit); await setPin(p, pin); profiles.set(key, p);
  return { key, token: newToken(p), created: true, code: newRec(p) };
}
function canCreate(ip) { // '' = pode
  if (readOnly || profiles.size >= MAX_PROFILES) return 'O servidor não consegue criar contas agora.';
  const recent = (news.get(ip) || []).filter((t) => Date.now() - t < 3600000);
  if (recent.length >= MAX_NEW_PER_HOUR) return 'Criaste muitas contas. Tenta daqui a uma hora.';
  news.set(ip, [...recent, Date.now()]); return '';
}
function newProfile(name, outfit) {
  const now = new Date().toISOString(), [outfitId, sex] = freeNorm(outfit).split(':');
  return { name: String(name), salt: '', pinHash: '', tokens: [], createdAt: now, lastSeen: now,
    outfitId, sex: sex || 'M', stats: Object.fromEntries(STATS.map((k) => [k, 0])), prefs: {} };
}
// recuperar: nome (ou email) + código (o da conta, um de 24 h dado pelo administrador, ou os 6 dígitos do email) + PIN novo. Fecha todas as sessões e troca o código.
const recover = (name, code, pin, ip) => queue(async () => {
  const key = whoKey(name), p = profiles.get(key), wait = blocked('r:' + ip), np = pinStr(pin), six = /^\s*(\d{6})\s*$/.exec(String(code)); if (wait) return waitMsg(wait);
  const bad = pinErr(np, p ? p.name : name); if (bad) return err(bad);
  const own = !six && p && p.recHash && same(p.recHash, REC.hashCode(code)), adm = !six && !own && p && REC.tempOk(key, code), mail = six && p && codeOk('rec:' + key, six[1]);
  if (!own && !adm && !mail) { fail('r:' + ip, 10); return err(six ? 'O código não está certo ou já passou do prazo.' : 'O nome ou o código não estão certos.'); }
  await setPin(p, np); REC.tempDrop(key); codes.delete('rec:' + key); p.tokens = []; fails.delete('c:' + key); fails.delete('r:' + ip);
  return { key, token: newToken(p), created: false, code: newRec(p), recovered: true };
});
// código novo. O primeiro não pede PIN (quem já tem sessão mas se esqueceu do PIN fica protegido); trocar um que já existe pede
const recNew = (key, pin, ip) => queue(async () => {
  const p = profiles.get(key); if (!p) return err('Conta inválida.');
  if (p.recHash) { const e = await confirm(key, p, pin, ip); if (e) return e; }
  return { code: newRec(p) };
});
const changePin = (key, pin, npin, ip) => queue(async () => { // fecha as outras sessões; a atual recebe um token novo
  const p = profiles.get(key); if (!p) return err('Conta inválida.');
  const np = pinStr(npin), bad = pinErr(np, p.name); if (bad) return err(bad);
  const e = await confirm(key, p, pin, ip); if (e) return e;
  await setPin(p, np); REC.tempDrop(key); codes.delete('rec:' + key); p.tokens = []; return { token: newToken(p) };
});
async function confirm(key, p, pin, ip) { // PIN atual, com o mesmo limite de tentativas do ENTRAR (conta só com Google: ainda não há PIN para pedir)
  if (!p.pinHash) return null;
  const wait = Math.max(blocked('c:' + key), blocked('i:' + ip)); if (wait) return waitMsg(wait);
  if (await pinOk(p, pinStr(pin))) { fails.delete('c:' + key); return null; }
  fail('c:' + key, 5); fail('i:' + ip, 15); return err('O PIN atual está errado.');
}
// ---------------- email: códigos de 6 dígitos (só o hash, em memória) para recuperar o PIN ('rec:conta') ou confirmar um email ('add:conta') ----------------
// Um email só fica no perfil depois de confirmado (código ou Google): assim ninguém prende o email de outra pessoa à sua conta.
const codes = new Map(), sent = new Map(); // id -> { h, exp, n, email } / id -> horas a que se pediram códigos
const CODE_MS = 10 * 60000, CODE_TRIES = 5, RESEND_MS = 60000, MAX_CODES_DAY = 10;
const EMAIL = /^[^\s@<>()[\]\\,;:"']{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)+$/;
const mailStr = (x) => { const e = String(x || '').trim().toLowerCase(); return e.length <= 254 && EMAIL.test(e) ? e : ''; };
const byEmail = (e) => { if (e) for (const [k, p] of profiles) if (p.email === e) return k; return ''; };
const bySub = (s) => { if (s) for (const [k, p] of profiles) if (p.googleSub === s) return k; return ''; };
const whoKey = (who) => (String(who).includes('@') ? byEmail(mailStr(who)) : keyOf(who));
const codeHash = (id, code) => sha('mail:' + id + ':' + code);
function newMailCode(id, email) { // null = ainda não passou 1 min, ou já chega por hoje
  const now = Date.now(), a = (sent.get(id) || []).filter((t) => now - t < 86400000);
  if (a.length >= MAX_CODES_DAY || (a.length && now - a[a.length - 1] < RESEND_MS)) return null;
  sent.set(id, [...a, now]);
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  codes.set(id, { h: codeHash(id, code), exp: now + CODE_MS, n: 0, email }); return code;
}
function codeOk(id, code) { // devolve o registo e gasta-o; à 5.ª falha o código deixa de servir
  const c = codes.get(id); if (!c) return null;
  if (c.exp < Date.now()) { codes.delete(id); return null; }
  if (same(c.h, codeHash(id, code))) { codes.delete(id); return c; }
  if (++c.n >= CODE_TRIES) codes.delete(id);
  return null;
}
setInterval(() => {
  const now = Date.now();
  for (const [k, c] of codes) if (c.exp < now) codes.delete(k);
  for (const [k, a] of sent) if (now - a[a.length - 1] > 86400000) sent.delete(k);
}, 600000).unref();
function recAsk(who, ip) { // pedir o código de recuperação: { mail } só se houver o que enviar. Quem pede recebe sempre a mesma resposta
  const wait = blocked('m:' + ip); if (wait) return waitMsg(wait);
  fail('m:' + ip, 12);
  const key = whoKey(who), p = profiles.get(key); if (!p || !p.email) return {};
  const code = newMailCode('rec:' + key, p.email); return code ? { mail: { to: p.email, code, name: p.name } } : {};
}
const mailAsk = (key, email, pin, ip) => queue(async () => { // Definições: ligar, trocar ou (vazio) tirar o email
  const p = profiles.get(key), e = mailStr(email); if (!p) return err('Conta inválida.');
  if (String(email || '').trim() && !e) return err('Esse email não parece certo.');
  const wait = blocked('m:' + ip); if (wait) return waitMsg(wait);
  const no = await confirm(key, p, pin, ip); if (no) return no;
  if (!e) { if (!p.pinHash) return err('Cria primeiro um PIN.'); delete p.email; codes.delete('rec:' + key); codes.delete('add:' + key); save(); return { gone: 1 }; }
  if (e === p.email) return err('Esse já é o email da tua conta.');
  fail('m:' + ip, 12);
  if (byEmail(e)) return {}; // já é de outra conta: não se diz, para não revelar emails
  const code = newMailCode('add:' + key, e); return code ? { mail: { to: e, code, name: p.name } } : err('Espera um minuto antes de pedires outro código.');
});
function mailOk(key, code, ip) { // confirmar com o código recebido
  const p = profiles.get(key), wait = blocked('r:' + ip); if (!p) return err('Conta inválida.'); if (wait) return waitMsg(wait);
  const c = codeOk('add:' + key, String(code || '').trim());
  if (!c || byEmail(c.email)) { fail('r:' + ip, 10); return err('O código não está certo ou já passou do prazo.'); }
  p.email = c.email; codes.delete('rec:' + key); save(); return { mailOk: 1 };
}
// ---------------- Google: o token já vem validado por server/auth.js (g = { sub, email }) ----------------
const googleWait = (ip) => { const w = blocked('g:' + ip); return w ? waitMsg(w) : null; };
const googleBad = (ip) => { fail('g:' + ip, 15); return err('Não consegui confirmar a tua conta Google. Tenta outra vez.'); };
const google = (g, o, ip) => queue(async () => { // o = { name, pin, outfit } só para criar uma conta nova
  let key = bySub(g.sub), p = profiles.get(key);
  if (!p && (key = byEmail(g.email))) {
    p = profiles.get(key); if (p.googleSub) return err('Esse email já está ligado a outra conta Google.');
    p.googleSub = g.sub; provider(p); save(); return { key, name: p.name, token: newToken(p), linked: true };
  }
  if (p) return { key, name: p.name, token: newToken(p) };
  const name = String(o.name || ''), pin = pinStr(o.pin), need = (msg) => ({ needsUsername: true, err: msg });
  if (!name) return need();
  if (name.length < 2) return need('O nome precisa de pelo menos 2 letras.');
  key = keyOf(name); if (profiles.has(key)) return need(`O nome "${profiles.get(key).name}" já existe. Escolhe outro.`);
  const bad = pin && pinErr(pin, name); if (bad) return need(bad);
  const no = canCreate(ip); if (no) return need(no);
  p = newProfile(name, o.outfit); p.googleSub = g.sub; p.email = g.email; if (pin) await setPin(p, pin); else provider(p);
  profiles.set(key, p); return { key, name: p.name, token: newToken(p), created: true };
});
const linkGoogle = (key, g, pin, ip) => queue(async () => { // Definições: ligar a Google a uma conta que já existe
  const p = profiles.get(key); if (!p) return err('Conta inválida.');
  const no = await confirm(key, p, pin, ip); if (no) return no;
  const a = bySub(g.sub), m = byEmail(g.email);
  if ((a && a !== key) || (m && m !== key)) return err('Essa conta Google já está ligada a outro jogador.');
  p.googleSub = g.sub; if (!p.email) p.email = g.email; provider(p); save(); return { linked: 1 };
});
function outOthers(key) { const p = profiles.get(key); if (!p) return err('Conta inválida.'); p.tokens = []; return { token: newToken(p) }; }
function resume(name, token) { // auto-login; usar a sessão renova os 90 dias
  const key = keyOf(name), p = profiles.get(key), h = sha(String(token)), s = p && live(p).find((x) => same(x.h, h));
  if (!s) return null; s.t = Date.now(); save(); return { key };
}
function logout(key, token) { const p = profiles.get(key), h = sha(String(token)); if (p) { p.tokens = (p.tokens || []).filter((x) => x.h !== h); save(); } }
function view(key) { // o que o próprio jogador pode ver (sem PIN nem tokens)
  const p = profiles.get(key); return p && { name: p.name, outfit: p.outfitId + (p.sex === 'F' ? ':F' : ''), ntfy: p.ntfyTopic || '', unlocked: [...owned(p)], stats: p.stats, prefs: p.prefs, coop: p.raid || null,
    rp: p.rp || 0, rpPeak: p.rpPeak || 0, rpGames: p.rpGames || 0, sec: { code: !!p.recHash, weak: !!p.weak, pin: !!p.pinHash, email: p.email || '', google: !!p.googleSub } };
}
function add(key, delta) { // estatísticas de carreira
  const p = profiles.get(key); if (!p) return;
  for (const k of STATS) if (delta[k]) p.stats[k] = Math.round(((+p.stats[k] || 0) + delta[k]) * 10) / 10;
  save();
}
function playstyle(key, round) { const p = profiles.get(key); if (p && round) { p.playstyle = BP.merge(p.playstyle, round); save(); } } // DNA de jogo (média móvel por ronda), ver server/botProfiles.js
function restoreStyle(key, h) { const p = profiles.get(key); if (!p || !h) return false; p.playstyle = h.style; p.botCal = h.cal || undefined; save(); return true; } // /meubot reverter (server/botDna.js)
function clearBotCal(key) { const p = profiles.get(key); if (p && p.botCal) { delete p.botCal; save(); } } // Modo Espelho: limpar calibração
function botCal(key, f, tgt) { const p = profiles.get(key); if (!p) return; const c = BP.calibrate(p.botCal, f, tgt ? { ...(p.playstyle || {}), ...tgt } : p.playstyle, p.stats); /* tgt: alvos desta sessão (Duelo Espelho) */ if (c && c !== p.botCal) { p.botCal = c; save(); } } // o _Bot jogou uma ronda: corrige-o para ficar ao nível do jogador
const players = () => [...profiles].map(([key, p]) => ({ key, name: p.name, outfitId: p.outfitId, sex: p.sex, stats: p.stats, playstyle: p.playstyle, botCal: p.botCal })); // só o que os bots precisam
function setOutfit(key, o) { // 'id' (homem) ou 'id:F' (mulher)
  const p = profiles.get(key), [id, sex] = norm(o).split(':'); if (!p || !owned(p).has(id)) return false;
  p.outfitId = id; p.sex = sex || 'M'; save(); return true;
}
function fixOutfit(key) { // vendeu/trocou o uniforme que tinha vestido: volta ao de origem. Devolve o novo (ou null se não mudou)
  const p = profiles.get(key); if (!p || owned(p).has(p.outfitId)) return null;
  p.outfitId = DEFAULT; save(); return DEFAULT + (p.sex === 'F' ? ':F' : '');
}
function touch(key) { const p = profiles.get(key); if (p) { p.lastSeen = new Date().toISOString(); save(); } } // ao entrar e ao sair
// aparelho: 'm' telemóvel, 'p' PC, 'x' misto, '' não se sabe (contas e recordes antigos). É o que o jogo diz, não uma prova
const mixDev = (a, b) => (!a || !b ? a || b || '' : a === b ? a : 'x');
function setDev(key, dev) { const p = profiles.get(key); if (p && (dev === 'm' || dev === 'p') && p.dev !== dev) { p.dev = dev; save(); } }
function devRound(key, dev) { const p = profiles.get(key); if (!p || (dev !== 'm' && dev !== 'p')) return; p.devRounds = { m: 0, p: 0, ...p.devRounds }; p.devRounds[dev]++; save(); }
// Hall of Fame (aba Records): os 10 melhores de carreira em cada tabela, [nome, valor]; guardado 10 s para não ordenar as contas a cada pedido
const HALL_MIN = 5; let hallC = null, hallAt = 0;
function hall() {
  if (hallC && Date.now() - hallAt < 10000) return hallC; hallAt = Date.now();
  const P = [...profiles.values()].filter((p) => p.stats), top = (f, ok = (p) => f(p) > 0) => P.filter(ok).map((p) => [p.name, Math.round(f(p) * 100) / 100]).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 10);
  return (hallC = { min: HALL_MIN, kd: top((p) => p.stats.totalKills / Math.max(1, p.stats.totalDeaths), (p) => p.stats.roundsPlayed >= HALL_MIN && p.stats.totalKills > 0), kills: top((p) => p.stats.totalKills), wins: top((p) => p.stats.wins), rounds: top((p) => p.stats.roundsPlayed) });
}
const list = () => [...profiles].map(([key, p]) => ({ key, dev: p.dev || '', name: p.name, seen: Date.parse(p.lastSeen) || 0, bot: !p.playstyle ? '' : BP.isCal(p.playstyle) ? p.playstyle.archetype : 'Em calibração' })); // bot: estilo do <Nome>_Bot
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
  // teclas escolhidas pelo jogador (só as que mudaram: { KeyR: ['KeyT', ''] }) e botões do comando trocados (16 índices); {} / null = predefinições
  if (o.keys && typeof o.keys === 'object' && !Array.isArray(o.keys)) {
    const k = {};
    for (const [a, v] of Object.entries(o.keys).slice(0, 40)) if (KEY.test(a) && Array.isArray(v) && v.length <= 2 && v.every((x) => x === '' || (typeof x === 'string' && KEY.test(x)))) k[a] = v.slice();
    if (Object.keys(k).length) p.prefs.keys = k; else delete p.prefs.keys;
  }
  if (Array.isArray(o.pad) && o.pad.length === 16 && o.pad.every((x) => Number.isInteger(x) && x >= 0 && x < 16) && new Set(o.pad).size === 16) p.prefs.pad = o.pad.slice();
  else if (o.pad === null) delete p.prefs.pad;
  save();
}

// ---------------- recordes do RAID (melhor raid de cada conta: mais vagas limpas, depois menos tempo, depois mais precisão) ----------------
// Há uma tabela por nº de vagas (5, 10 ou 15, escolhido ao criar a sala) e por tamanho da equipa (RAID_G): mais gente = raid mais difícil,
// mas não se comparam raids a solo com raids de 20. Cada conta tem o melhor de cada tabela em p.raidBy['<vagas>:<grupo>'];
// p.raid é o melhor de todos (para o perfil) e p.raidRuns conta os raids. Os recordes do antigo co-op (p.coop) são apagados ao arrancar.
// Para o cliente continuam a chamar-se "coop" (coop, coopRuns, mensagem coopRec), que é o id interno do modo.
const RAID_VN = [5, 10, 15], RAID_G = ['1', '2-4', '5-10', '11-25'];
function raidG(n) { n = Math.max(1, n | 0); return n === 1 ? '1' : n <= 4 ? '2-4' : n <= 10 ? '5-10' : '11-25'; }
const frac = (r) => (r.w | 0) / (r.vn || 10); // para comparar raids de tamanhos diferentes (só no p.raid do perfil)
const better = (a, b) => !b || a.w > b.w || (a.w === b.w && (a.t < b.t || (a.t === b.t && a.acc > b.acc)));
const betterAll = (a, b) => !b || frac(a) > frac(b) || (frac(a) === frac(b) && (a.vn || 10) > (b.vn || 10)) || (frac(a) === frac(b) && (a.vn || 10) === (b.vn || 10) && better(a, b));
function bestOf(p, vn, g) { // o melhor recorde da conta nessa tabela (g vazio = qualquer equipa)
  let best = null; if (!p.raidBy) return null;
  for (const gg of g ? [g] : RAID_G) { const r = p.raidBy[vn + ':' + gg]; if (r && r.w > 0 && better(r, best)) best = r; }
  return best;
}
function coopTop(n = 25, dev, vn = 10, g = '') { // dev: só recordes feitos nesse aparelho; vn: tabela de vagas; g: tamanho da equipa
  vn = RAID_VN.includes(vn) ? vn : 10; g = RAID_G.includes(g) ? g : '';
  const L = [];
  for (const [k, p] of profiles.entries()) {
    let best = null; // com filtro de aparelho, o melhor recorde dessa conta feito nesse aparelho
    for (const gg of g ? [g] : RAID_G) { const r = p.raidBy && p.raidBy[vn + ':' + gg]; if (r && r.w > 0 && (!dev || r.dev === dev) && better(r, best)) best = r; }
    if (best) L.push([k, p, best]);
  }
  return L.sort(([, , a], [, , b]) => b.w - a.w || a.t - b.t || b.acc - a.acc || String(a.at).localeCompare(String(b.at)))
    .slice(0, n).map(([k, p, r]) => ({ key: k, name: p.name, w: r.w, vn, t: r.t, acc: r.acc, n: r.n, runs: p.raidRuns || 1, at: r.at, dev: r.dev || '' }));
}
function coopRun(key, run) { // run = { w (vagas limpas), vn (vagas do raid), t (s), acc (%), n (jogadores), dev }
  const p = profiles.get(key); if (!p) return null;
  const vn = RAID_VN.includes(run.vn) ? run.vn : 10, g = raidG(run.n), slot = vn + ':' + g;
  const r = { w: Math.max(1, Math.min(vn, run.w | 0)), vn, t: Math.round(run.t * 10) / 10, acc: Math.max(0, Math.min(100, run.acc | 0)), n: Math.max(1, run.n | 0), at: new Date().toISOString() }; if (run.dev) r.dev = run.dev;
  if (!p.raidBy) p.raidBy = {};
  const prev = p.raidBy[slot], best = better(r, prev); if (best) p.raidBy[slot] = r;
  if (betterAll(r, p.raid)) p.raid = r;
  p.raidRuns = (p.raidRuns || 0) + 1; if (r.w >= vn) p.raidClears = (p.raidClears || 0) + 1; save(); // raidClears: raids limpos até ao fim (conquistas)
  const rank = coopTop(MAX_PROFILES, '', vn, g).findIndex((e) => e.key === key) + 1;
  return { best, rank, g, prev: best ? null : prev };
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
  const p = profiles.get(key); return p && { name: p.name, outfit: p.outfitId + (p.sex === 'F' ? ':F' : ''), stats: p.stats, style: p.playstyle ? p.playstyle.archetype : '', coop: p.raid || null, coopRuns: p.raidRuns || 0,
    rp: p.rp || 0, rpPeak: p.rpPeak || 0, rpGames: p.rpGames || 0, dev: p.dev || '', devRounds: p.devRounds || null, since: String(p.createdAt).slice(0, 10), seen: Date.parse(p.lastSeen) || 0, items: p.arsenal ? p.arsenal.items.map((it) => it.s) : [] };
}
const nameOf = (key) => (profiles.get(key) || {}).name || '';
// ---------------- recompensas por progressão (a lógica está em server/rewards.js) ----------------
function rewards(key, peek) { // registo vivo do que a conta já recebeu: conquistas, postos pagos, recordes e raid do dia (peek: não o cria)
  const p = profiles.get(key); if (!p || (peek && !p.rw)) return null;
  if (!p.rw) p.rw = { ach: [], car: 0, comp: 0, rec: {}, raidDay: '' }; // day = último dia com caixa do dia; news = { n, k, c }: o que ganhou enquanto estava fora
  return p.rw;
}
function progress(key) { // o que conta para as conquistas e para os postos
  const p = profiles.get(key); if (!p) return null;
  const by = Object.entries(p.raidBy || {}), full = by.filter(([, r]) => r && r.w >= (r.vn || 10));
  return { created: p.createdAt, seen: p.lastSeen, stats: p.stats || {}, rpPeak: Math.max(p.rpPeak || 0, p.rp || 0), raids: p.raidRuns || 0, clear: Math.max(p.raidClears || 0, full.length ? 1 : 0),
    clear15: full.some(([s]) => s.startsWith('15:')) ? 1 : 0, raidSlots: by.filter(([, r]) => r && r.w > 0).map(([s]) => s) };
}

load(); upgrade();
module.exports = { keys: () => [...profiles.keys()], rewards, progress, hall, playstyle, botCal, clearBotCal, restoreStyle, players, styleOf: (key) => (profiles.get(key) || {}).playstyle, calOf: (key) => (profiles.get(key) || {}).botCal, raidG, bestOf, recAsk, mailAsk, mailOk, google, linkGoogle, googleWait, googleBad, recover, recNew, changePin, outOthers, mixDev, setDev, devRound, arsenal, nameOf, pub, dirty: () => save(), rank, coopRun, coopTop, login, resume, logout, view, add, setOutfit, setPrefs, touch, list, setNtfy, ntfyOf, has: (name) => profiles.has(keyOf(name)), keyOf, fixOutfit, validOutfit: freeNorm, anyOutfit: norm };
