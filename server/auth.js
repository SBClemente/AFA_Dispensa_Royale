// Entrar com Google e envio de códigos por email. Configura-se no .env (ver .env.example); sem ele, ou sem "npm install",
// estas funções ficam desligadas e o login por nome + PIN continua igual.
'use strict';
const fs = require('fs'), path = require('path');
const L = require('./log');

const KEYS = ['GOOGLE_CLIENT_ID', 'GMAIL_USER', 'GMAIL_APP_PASSWORD', 'ADMINS']; // ADMINS: contas que gerem Bugs & Sugestões (server/feedback.js)
try { // só estas chaves; o que já vier do ambiente manda
  for (const line of fs.readFileSync(path.join(__dirname, '..', '.env'), 'utf8').replace(/^﻿/, '').split(/\r?\n/)) {
    const m = /^\s*(?:export\s+)?([A-Z_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (m && KEYS.includes(m[1]) && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^(["'])(.*)\1$/, '$2');
  }
} catch (e) { if (e.code !== 'ENOENT') L.warn('SYS', 'não consigo ler o .env: ' + e.code); }
const [CLIENT_ID, USER, PASS] = KEYS.map((k) => (process.env[k] || '').trim());

let google = null, mailer = null;
if (CLIENT_ID) {
  try { const { OAuth2Client } = require('google-auth-library'); google = new OAuth2Client(CLIENT_ID); } catch (e) { L.warn('SYS', 'Entrar com Google desligado: corre "npm install" (Node 22 ou mais recente)'); }
}
if (USER && PASS) {
  try {
    mailer = require('nodemailer').createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: USER, pass: PASS.replace(/\s+/g, '') },
      connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000 });
  } catch (e) { L.warn('SYS', 'Recuperação por email desligada: corre "npm install"'); }
}
L.info('SYS', `contas: Google ${google ? 'ligado' : 'desligado'} · email ${mailer ? 'ligado' : 'desligado'}`);

async function verify(credential) { // ID token da Google -> { sub, email } ou null. Os erros da biblioteca trazem o token: não vão para o log
  if (!google || typeof credential !== 'string' || credential.length > 8000) return null;
  try {
    const p = (await google.verifyIdToken({ idToken: credential, audience: CLIENT_ID })).getPayload();
    return p && p.sub && p.email && p.email_verified === true ? { sub: String(p.sub), email: String(p.email).trim().toLowerCase() } : null;
  } catch (e) { return null; }
}
function sendCode(to, code, name, why) { // não se espera pelo envio: a resposta ao jogador demora o mesmo haja ou não email
  if (!mailer) return;
  const add = why === 'add';
  mailer.sendMail({ from: { name: 'Dispensa Royale', address: USER }, to, subject: add ? 'Confirma o teu email' : 'Código para recuperares a conta',
    text: `Olá, ${name}!\n\n${add ? 'Código para confirmares este email' : 'Código para escolheres um PIN novo'}: ${code}\n\nVale 10 minutos e só serve uma vez. Se não foste tu, ignora esta mensagem e não dês o código a ninguém.\n\nDispensa Royale`,
  }).catch((e) => L.warn('SYS', 'email não enviado: ' + (e.code || 'erro') + (e.responseCode ? ' ' + e.responseCode : '')));
}
module.exports = { verify, sendCode, get mail() { return !!mailer; }, config: () => ({ googleEnabled: !!google, googleClientId: google ? CLIENT_ID : '', emailRecoveryEnabled: !!mailer }) };
