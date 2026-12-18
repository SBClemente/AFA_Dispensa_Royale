// Códigos de recuperação das contas. Usado pelo servidor (profiles.js) e, no PC do servidor, como comando:
//   node server/recovery.js <nome da conta>   -> mostra um código de uso único, válido 24 h, para dares ao dono da conta
// O comando não mexe em profiles.json (o servidor tem-no em memória): deixa só o hash do código num ficheiro à parte em data/.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');

const DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // sem I, L, O e U, que se confundem; 16 letras = 80 bits
const TTL = 24 * 3600000;

const keyOf = (name) => String(name).normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const newCode = () => Array.from(crypto.randomBytes(16), (b) => ABC[b & 31]).join('').replace(/.{4}(?=.)/g, '$&-');
const hashCode = (code) => sha('rec:' + String(code).slice(0, 64).toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1')); // aceita espaços, minúsculas e letras trocadas
const fileOf = (key) => path.join(DIR, 'recuperar-' + sha(key).slice(0, 32) + '.json');

function tempOk(key, code) { // o código dado pelo administrador serve?
  try { const j = JSON.parse(fs.readFileSync(fileOf(key), 'utf8')); return j.until > Date.now() && same(j.h, hashCode(code)); } catch (e) { return false; }
}
const tempDrop = (key) => { try { fs.unlinkSync(fileOf(key)); } catch (e) { /* não havia */ } };

module.exports = { keyOf, sha, same, newCode, hashCode, tempOk, tempDrop };

if (require.main === module) {
  const name = process.argv.slice(2).join(' '), key = keyOf(name), die = (m) => { console.error('✗ ' + m); process.exit(1); };
  if (!key) die('uso: AFA_Dispensa_Royale recuperar <nome da conta>');
  let p; try { p = JSON.parse(fs.readFileSync(path.join(DIR, 'profiles.json'), 'utf8')).profiles; } catch (e) { die('Não consigo ler as contas: ' + e.message); }
  if (!Object.prototype.hasOwnProperty.call(p, key)) die(`Não há nenhuma conta "${name}".`);
  const code = newCode(), f = fileOf(key);
  try { fs.unlinkSync(f); } catch (e) { /* não havia */ }
  fs.writeFileSync(f, JSON.stringify({ h: hashCode(code), until: Date.now() + TTL }), { mode: 0o600 });
  console.log(`Código para "${p[key].name}" (uma utilização, 24 h):\n\n   ${code}\n\nConfirma que é mesmo o dono antes de lho dares. No jogo: ENTRAR > Esqueci-me do PIN.`);
}
