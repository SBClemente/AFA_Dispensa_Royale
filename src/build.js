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
const csp = `default-src 'none'; script-src ${hashes.join(' ')}; style-src 'unsafe-inline'; img-src 'self'; connect-src 'self' ws: wss:; media-src 'self' blob: mediastream:; object-src 'none'; frame-src 'none'; worker-src 'none'; manifest-src 'self'; base-uri 'none'; form-action 'none'`;
html = html.replace(/<meta http-equiv="Content-Security-Policy" content="[^"]*">/, `<meta http-equiv="Content-Security-Policy" content="${csp}">`);
const out = process.argv[2] || path.join(__dirname, '..', 'client', 'index.html');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log('ok', out, hashes.length, 'scripts', (html.length / 1024).toFixed(0) + ' KB');
