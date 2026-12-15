// Logger leve: "HH:MM:SS NÍVEL [CAT] mensagem" na consola (com cor) e em logs/server.log (sem cor, com rotação).
'use strict';
const fs = require('fs'), path = require('path');
const DIR = path.join(__dirname, '..', 'logs'), FILE = path.join(DIR, 'server.log');
const MAX = 2 * 1024 * 1024; // 2 MB por ficheiro; guarda 1 antigo (server.log.1)
const COL = { INFO: '\x1b[32m', WARN: '\x1b[33m', ERR: '\x1b[31m' };
let out = null, size = 0;
function open() {
  try { fs.mkdirSync(DIR, { recursive: true }); size = fs.existsSync(FILE) ? fs.statSync(FILE).size : 0; out = fs.createWriteStream(FILE, { flags: 'a' }); out.on('error', () => { out = null; }); }
  catch (e) { out = null; }
}
function rotate() {
  try { out.end(); fs.renameSync(FILE, FILE + '.1'); } catch (e) { /* ignora */ }
  open();
}
const hhmmss = () => new Date().toTimeString().slice(0, 8);
function log(level, cat, msg) {
  const line = `${hhmmss()} ${level.padEnd(4)} [${cat}] ${msg}`;
  (level === 'ERR' ? console.error : console.log)(`${COL[level] || ''}${line}\x1b[0m`);
  if (!out) return;
  const buf = line + '\n'; out.write(buf); size += Buffer.byteLength(buf);
  if (size > MAX) rotate();
}
open();
module.exports = {
  info: (cat, ...a) => log('INFO', cat, a.join(' ')),
  warn: (cat, ...a) => log('WARN', cat, a.join(' ')),
  err: (cat, ...a) => log('ERR', cat, a.join(' ')),
  FILE,
};
