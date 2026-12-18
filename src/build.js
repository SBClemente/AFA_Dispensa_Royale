// junta as partes e recalcula a CSP (hashes dos <script> inline)
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const A = fs.readFileSync(path.join(__dirname, 'partA.html'), 'utf8');
const B = fs.readFileSync(path.join(__dirname, 'game.html'), 'utf8');
const U = fs.readFileSync(path.join(__dirname, '..', 'client', 'uniforms.js'), 'utf8'); // uniformes RUFA
const RK = fs.readFileSync(path.join(__dirname, '..', 'client', 'ranks.js'), 'utf8'); // postos da Força Aérea
const SKS = fs.readFileSync(path.join(__dirname, '..', 'client', 'skins.js'), 'utf8'); // skins / caixas / facas
const MB = fs.readFileSync(path.join(__dirname, '..', 'client', 'mobile.js'), 'utf8'); // telemóvel: controlos táteis
let html = A + '<script>\n' + U + '</script>\n<script>\n' + RK + '</script>\n<script>\n' + MB + '</script>\n<script>\n' + SKS + '</script>\n' + B;
const hashes = [];
html.replace(/<script>([\s\S]*?)<\/script>/g, (m, code) => {
  hashes.push("'sha256-" + crypto.createHash('sha256').update(code, 'utf8').digest('base64') + "'");
  return m;
});
const csp = `default-src 'none'; script-src ${hashes.join(' ')} https://accounts.google.com/gsi/client; style-src 'unsafe-inline' https://accounts.google.com/gsi/style; img-src 'self' data:; connect-src 'self' ws: wss: https://accounts.google.com/gsi/; media-src 'self' blob: mediastream:; object-src 'none'; frame-src https://accounts.google.com/gsi/; worker-src 'none'; manifest-src 'self'; base-uri 'none'; form-action 'none'`;
html = html.replace(/<meta http-equiv="Content-Security-Policy" content="[^"]*">/, `<meta http-equiv="Content-Security-Policy" content="${csp}">`);
// versão da página = hash do conteúdo: o servidor anuncia-a e os separadores antigos recarregam (ver verIn em game.html)
const ver = crypto.createHash('sha256').update(html.replace(/\r\n/g, '\n'), 'utf8').digest('hex').slice(0, 12);
html = html.replace('<meta name="dr-build" content="">', `<meta name="dr-build" content="${ver}">`);
const out = process.argv[2] || path.join(__dirname, '..', 'client', 'index.html');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
// caixas sólidas dos mapas para o servidor confirmar os tiros (ver src/colliders.js)
fs.writeFileSync(process.argv[2] ? path.join(path.dirname(out), 'maps.json') : path.join(__dirname, '..', 'server', 'maps.json'), JSON.stringify(require('./colliders')(B)) + '\n');
console.log('ok', out, hashes.length, 'scripts', (html.length / 1024).toFixed(0) + ' KB');
