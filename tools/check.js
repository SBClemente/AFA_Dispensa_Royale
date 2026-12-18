// Verificação rápida antes de um Pull Request (e no GitHub Actions): node tools/check.js  ou  npm run check
// 1. sintaxe de todos os .js  2. client/index.html igual ao que o build gera a partir de src/
// 3. scripts embutidos no index.html sem erros de sintaxe  4. o servidor arranca e responde
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm'), http = require('http');
const { spawnSync, spawn } = require('child_process');

const ROOT = path.join(__dirname, '..');
let fails = 0;
const ok = (m) => console.log('  ok   ' + m);
const bad = (m) => { fails++; console.log('  ERRO ' + m); };

// 1. sintaxe
console.log('1. Sintaxe dos ficheiros .js');
for (const dir of ['server', 'client', 'src', 'tools']) {
  for (const f of fs.readdirSync(path.join(ROOT, dir)).filter((n) => n.endsWith('.js'))) {
    const rel = dir + '/' + f, r = spawnSync(process.execPath, ['--check', path.join(ROOT, rel)], { encoding: 'utf8' });
    if (r.status === 0) ok(rel); else bad(rel + '\n' + r.stderr.trim());
  }
}

// 2. build em dia
console.log('2. client/index.html gerado a partir de src/');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'AFA_Dispensa_Royale-check-')), built = path.join(tmp, 'index.html');
const b = spawnSync(process.execPath, [path.join(ROOT, 'src', 'build.js'), built], { encoding: 'utf8' });
const html = b.status === 0 ? fs.readFileSync(built, 'utf8') : '';
if (b.status !== 0) bad('o build falhou\n' + b.stderr.trim());
else if (html !== fs.readFileSync(path.join(ROOT, 'client', 'index.html'), 'utf8')) {
  bad('client/index.html está desatualizado: corre "node src/build.js" e faz commit do resultado');
} else ok('client/index.html está em dia');
if (b.status === 0) {
  const a = fs.readFileSync(path.join(tmp, 'maps.json'), 'utf8'), f = path.join(ROOT, 'server', 'maps.json');
  if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8').trim() !== a.trim()) bad('server/maps.json está desatualizado: corre "node src/build.js" e faz commit do resultado'); else ok('server/maps.json está em dia');
}
// um "// comentário" a meio de uma linha comprida já escondeu código duas vezes (a entrada nas salas a 18/12 e as sombras do telemóvel)
for (const f of ['src/game.html', 'client/mobile.js', 'server/server.js']) {
  fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n').forEach((l, i) => {
    const m = /(?:^|[^:'"`])\/\/ (.*)$/.exec(l);
    if (m && /(?:[a-z)] |; )[\w$]+(?:\.[\w$]+)+ = [^;]+;|\) if \(.*\).*;\s*$/.test(m[1])) bad(f + ':' + (i + 1) + ': parece haver código escondido por um comentário: //' + m[1].slice(0, 90));
  });
}

// 3. scripts embutidos
console.log('3. Scripts dentro do index.html');
let n = 0;
html.replace(/<script>([\s\S]*?)<\/script>/g, (m, code) => {
  n++;
  try { new vm.Script(code, { filename: 'index.html <script> n.º ' + n }); ok('<script> n.º ' + n); }
  catch (e) { bad('<script> n.º ' + n + ': ' + e.message); }
  return m;
});
if (html && !n) bad('nenhum <script> encontrado');

// 4. servidor
console.log('4. Servidor arranca e responde');
const PORT = 18000 + Math.floor(Math.random() * 1000);
const srv = spawn(process.execPath, [path.join(ROOT, 'server', 'server.js')], {
  env: { ...process.env, PORT: String(PORT), DATA_DIR: path.join(tmp, 'data') }, stdio: 'ignore',
});
const get = (p) => new Promise((res, rej) => {
  const q = http.get({ host: '127.0.0.1', port: PORT, path: p, timeout: 3000 }, (r) => {
    let s = ''; r.setEncoding('utf8'); r.on('data', (d) => { s += d; }); r.on('end', () => res({ code: r.statusCode, body: s }));
  });
  q.on('error', rej); q.on('timeout', () => q.destroy(new Error('sem resposta')));
});
async function smoke() {
  let up = false;
  for (let i = 0; i < 40 && !up; i++) { try { await get('/status.json'); up = true; } catch (e) { await new Promise((r) => setTimeout(r, 250)); } }
  if (!up) return bad('o servidor não respondeu em 10 s (porta ' + PORT + ')');
  try { const s = await get('/status.json'), j = JSON.parse(s.body); if (s.code === 200 && j.port === PORT) ok('/status.json'); else bad('/status.json: resposta inesperada'); }
  catch (e) { bad('/status.json: ' + e.message); }
  try { const r = await get('/'); if (r.code === 200 && r.body.includes('<script>')) ok('/ (o jogo)'); else bad('/: código ' + r.code); }
  catch (e) { bad('/: ' + e.message); }
  try { const r = await get('/leaderboard.json'); JSON.parse(r.body); if (r.code === 200) ok('/leaderboard.json'); else bad('/leaderboard.json: código ' + r.code); }
  catch (e) { bad('/leaderboard.json: ' + e.message); }
}
smoke().finally(() => {
  srv.kill();
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(fails ? '\n' + fails + ' problema(s). Corrige antes de abrires o Pull Request.' : '\nTudo certo.');
  process.exitCode = fails ? 1 : 0;
});
