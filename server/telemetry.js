// Telemetria leve (1x por segundo), só módulos nativos + /proc e /sys: CPU, RAM, temperatura, rede do jogo e lag do event loop.
'use strict';
const os = require('os'), fs = require('fs');
const { monitorEventLoopDelay } = require('perf_hooks');
const net = { msgIn: 0, msgOut: 0, bytesIn: 0, bytesOut: 0 }; // contadores (o servidor incrementa)
const stats = { ts: 0, cpu: { proc: 0, total: 0, cores: os.cpus().length, load: [0, 0, 0] }, mem: { rss: 0, heap: 0, used: 0, total: 0, avail: 0 },
  temp: null, net: { clients: 0, msgInS: 0, msgOutS: 0, kbInS: 0, kbOutS: 0 }, lag: { mean: 0, max: 0 } };
const cpuTimes = () => os.cpus().reduce((a, c) => { const t = c.times; a.idle += t.idle; a.all += t.user + t.nice + t.sys + t.idle + t.irq; return a; }, { idle: 0, all: 0 });
let lastCpu = cpuTimes(), lastProc = process.cpuUsage(), lastT = process.hrtime.bigint(), lastNet = { ...net };
const eld = monitorEventLoopDelay({ resolution: 10 }); eld.enable();
const r1 = (x) => Math.round(x * 10) / 10;
function memAvail() { // /proc/meminfo (MemAvailable) é mais honesto do que freemem()
  try { const m = /MemAvailable:\s+(\d+)/.exec(fs.readFileSync('/proc/meminfo', 'utf8')); if (m) return +m[1] * 1024; } catch (e) { /* não é Linux */ }
  return os.freemem();
}
function cpuTemp() { // maior temperatura das thermal_zone (Linux); null = N/A
  try {
    let best = null;
    for (const z of fs.readdirSync('/sys/class/thermal')) {
      if (!z.startsWith('thermal_zone')) continue;
      const v = +fs.readFileSync(`/sys/class/thermal/${z}/temp`, 'utf8') / 1000;
      if (v > 0 && v < 150 && (best === null || v > best)) best = v;
    }
    return best === null ? null : r1(best);
  } catch (e) { return null; }
}
function sample(clients) {
  const now = process.hrtime.bigint(), dt = Number(now - lastT) / 1e9 || 1; lastT = now;
  const cpu = cpuTimes(), dAll = cpu.all - lastCpu.all, dIdle = cpu.idle - lastCpu.idle; lastCpu = cpu;
  const pu = process.cpuUsage(lastProc); lastProc = process.cpuUsage();
  stats.ts = Date.now();
  stats.cpu.total = dAll > 0 ? r1(100 * (1 - dIdle / dAll)) : 0;
  stats.cpu.proc = r1(100 * ((pu.user + pu.system) / 1e6) / dt / stats.cpu.cores); // % do PC inteiro
  stats.cpu.load = os.loadavg().map((x) => Math.round(x * 100) / 100);
  const mu = process.memoryUsage(), total = os.totalmem(), avail = memAvail();
  stats.mem = { rss: r1(mu.rss / 1048576), heap: r1(mu.heapUsed / 1048576), total: r1(total / 1048576), avail: r1(avail / 1048576), used: r1((total - avail) / 1048576) };
  stats.temp = cpuTemp();
  stats.net = { clients, msgInS: Math.round((net.msgIn - lastNet.msgIn) / dt), msgOutS: Math.round((net.msgOut - lastNet.msgOut) / dt),
    kbInS: r1((net.bytesIn - lastNet.bytesIn) / 1024 / dt), kbOutS: r1((net.bytesOut - lastNet.bytesOut) / 1024 / dt) };
  lastNet = { ...net };
  stats.lag = { mean: r1(Math.max(0, eld.mean / 1e6 - 10)), max: r1(Math.max(0, eld.max / 1e6 - 10)) }; eld.reset(); // desconta a resolução (10 ms)
}
module.exports = { net, stats, start: (getClients) => setInterval(() => sample(getClients()), 1000).unref() };
