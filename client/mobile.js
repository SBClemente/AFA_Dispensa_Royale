// Telemóvel: deteção, medidas do ecrã, fullscreen e controlos táteis.
// É embutido no index.html por src/build.js. No PC só conta a deteção: nada disto mexe no rato nem no teclado.
window.MOBILE = (() => {
  'use strict';
  const mm = (q) => !!(window.matchMedia && matchMedia(q).matches), root = document.documentElement;
  // portátil com ecrã tátil e rato/touchpad conta como PC (só passa a tátil se tocarem mesmo no ecrã)
  const isTouch = mm('(pointer: coarse)') || ('ontouchstart' in window && !mm('(any-pointer: fine)'));
  const RATIO = 1.5, MIN_RES = 0.6; // densidade máxima e resolução adaptativa mínima

  function size() { // área realmente visível (sem barra de endereços nem teclado)
    const v = window.visualViewport, ok = isTouch && v && v.width > 0 && Math.abs(v.scale - 1) < 0.02;
    const w = ok ? Math.round(v.width) : innerWidth, h = ok ? Math.round(v.height) : innerHeight;
    if (isTouch) root.style.setProperty('--vh', h + 'px');
    return [w, h];
  }
  function watchSize(fn) {
    const later = () => { fn(); setTimeout(fn, 120); setTimeout(fn, 450); }; // o iOS só dá as medidas certas depois de rodar
    addEventListener('resize', fn); addEventListener('orientationchange', later); document.addEventListener('fullscreenchange', later);
    if (window.visualViewport) visualViewport.addEventListener('resize', fn);
  }

  // ---- fullscreen + horizontal (no iPhone não há API: usar "Adicionar ao Ecrã Principal") ----
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  const fsReq = root.requestFullscreen || root.webkitRequestFullscreen;
  const standalone = mm('(display-mode: fullscreen)') || mm('(display-mode: standalone)') || navigator.standalone === true;
  function landscape() { try { const r = screen.orientation.lock('landscape'); if (r && r.catch) r.catch(() => {}); } catch (e) { /* sem bloqueio */ } }
  function enterFs() {
    if (!fsReq || fsEl() || standalone) return landscape();
    try { const r = fsReq.call(root, { navigationUI: 'hide' }); if (r && r.then) r.then(landscape).catch(() => {}); else landscape(); } catch (e) { /* recusado */ }
  }
  function toggleFs() {
    if (!fsEl()) return enterFs();
    try { const r = (document.exitFullscreen || document.webkitExitFullscreen).call(document); if (r && r.catch) r.catch(() => {}); } catch (e) { /* ignora */ }
  }

  // ---- opções (guardadas neste aparelho). Simples: o jogo salta sozinho e o escudo é um toque; Manual: tudo à mão ----
  const OPT = { simple: true, aim: 1, jump: true }, AIMS = ['OFF', 'Fraco', 'Médio']; // aim: nível da ajuda à mira
  try { const o = JSON.parse(localStorage.getItem('dr_touch') || '{}'); for (const k in OPT) { if (k === 'aim') { if (o.aim === false) OPT.aim = 0; else if ([0, 1, 2].includes(o.aim)) OPT.aim = o.aim; } else if (typeof o[k] === 'boolean') OPT[k] = o[k]; } } catch (e) { /* sem armazenamento */ }
  function options(hosts, changed) { // o mesmo bloco em Definições e na Pausa
    const all = [];
    const sync = () => { for (const [k, c] of all) { if (k === 'aim') c.value = String(OPT.aim); else { c.checked = OPT[k]; c.disabled = k === 'jump' && !OPT.simple; } } };
    for (const [host, before] of hosts) {
      const box = document.createElement('div'); box.className = 'tset';
      for (const [k, txt] of [['simple', 'Controlos simples'], ['jump', 'Salto automático'], ['aim', 'Aim Assist Mobile']]) {
        const l = document.createElement('label'), c = document.createElement(k === 'aim' ? 'select' : 'input'); if (k === 'aim') { AIMS.forEach((t, i) => c.add(new Option(t, i))); l.append(txt, c); } else { c.type = 'checkbox'; l.append(c, txt); } box.appendChild(l); all.push([k, c]);
        c.addEventListener('change', () => { OPT[k] = k === 'aim' ? +c.value : c.checked; sync(); changed(); try { localStorage.setItem('dr_touch', JSON.stringify(OPT)); } catch (e) { /* ignora */ } });
      }
      host.insertBefore(box, before);
    }
    sync();
  }

  // ---- controlos táteis. G = ligação ao jogo (ver game.html) ----
  function init(G) {
    const $ = (id) => document.getElementById(id), { P, input, canvas } = G;
    const layer = $('touch'), base = $('stickBase'), knob = $('stickKnob'), R = 50;
    const stick = { id: null, x: 0, y: 0 }, looks = new Map(), held = new Map(); // dedo -> posição / dedo -> botão
    const TAP = { t0: 0, far: false, at: 0, low: false }; // toque no analógico: 1 agacha (ou levanta), 2 deita
    function stanceTap() {
      if (P.inPlane || P.chute || P.wing || P.hp <= 0) return; const now = performance.now();
      if (now - TAP.at < 320) { TAP.at = 0; P.prone = !TAP.low; input.crouch = false; return; } // 2.º toque: deita; se já estavas deitado, ficas de pé
      TAP.at = now; TAP.low = P.prone; if (P.prone || input.crouch) P.prone = input.crouch = false; else input.crouch = true;
    }
    let run = false, lookT = 0, lookDx = 0, slow = 1, hold = 1, tgtDy = 0; // sprint pedido · última mira com o dedo · travão da mira perto de um alvo (hold: o mesmo, a sair devagar de cima dele)
    function fireOff() { input.fire = false; if (G.on) G.cut(); } // corta logo, também rajadas e o laser
    // AGACHAR: toque agacha/levanta · segurar deita/levanta (o mesmo que 1 e 2 toques no analógico)
    const STANCE_MS = 280; let stanceT = 0, stanceHeld = false;
    function stanceDown() { stanceHeld = false; clearTimeout(stanceT); stanceT = setTimeout(() => { stanceHeld = true; if (!P.inPlane && P.hp > 0) { P.prone = !P.prone; input.crouch = false; } }, STANCE_MS); }
    function stanceUp() { clearTimeout(stanceT); if (!stanceHeld && !P.inPlane && P.hp > 0) { input.crouch = P.prone || !input.crouch; P.prone = false; } stanceHeld = false; }
    // alavanca do motor (avião, à direita): arrasta para cima/baixo e fica onde a deixas. No helicóptero sobe/desce e volta ao meio (pairar) quando a largas
    const lever = $('thrLever'), leverKnob = $('thrKnob'), LV = { id: null, y: 0, v0: 0, v: 0, top: 1 };
    function leverShow() { const f = LV.v / LV.top; leverKnob.style.bottom = (f * 100).toFixed(1) + '%'; lever.classList.toggle('ab', LV.v > 1); }
    function leverSet(v) { LV.v = Math.max(0, Math.min(LV.top, v)); if (G.heli) { const c = (LV.v - 0.5) * 2; input.climb = Math.abs(c) < 0.12 ? 0 : Math.max(-1, Math.min(1, c)); } else input.thr = LV.v; leverShow(); }
    function leverInit() { const h = G.heli; LV.top = !h && G.ab ? 1.1 : 1; lever.classList.toggle('heli', h); lever.classList.toggle('hasab', LV.top > 1); LV.id = null; leverSet(h ? 0.5 : G.thr); }
    const set = (on) => { G.on = on; root.classList.toggle('touch', on); };
    if (isTouch) set(true);
    addEventListener('touchstart', () => { if (!G.on) set(true); }, { passive: true });
    addEventListener('pointerdown', (e) => { if (!isTouch && e.pointerType === 'mouse' && G.on) { set(false); layer.hidden = true; } });

    // manter premido: [ao carregar, ao largar]; arrastar a partir do botão também aponta
    const HOLD = {
      btnFire: [() => { input.fire = true; }, () => { input.fire = false; }], // dispara enquanto o dedo estiver no FOGO (como o analógico)
      btnCrouch: [stanceDown, stanceUp],
      btnShield: [() => { if (OPT.simple || !P.shield) G.toggleShield(); }, () => { if (!OPT.simple && P.shield) G.toggleShield(); }], // simples: um toque liga, outro desliga
      btnJump: [() => { input.jump = input.wing = true; }, () => {}]
    };
    function stickOff() {
      stick.id = null; input.mx = input.mz = 0; input.sprint = run = false;
      base.classList.remove('run'); base.style.left = base.style.top = ''; knob.style.transform = '';
    }
    function release(id) {
      const b = held.get(id); if (!b) return; held.delete(id);
      for (const o of held.values()) if (o === b) return; // outro dedo ainda o segura
      HOLD[b.id][1](); b.classList.remove('down');
    }
    const fireOffT = () => { if (G.on) fireOff(); }; // no PC não mexe no rato
    function reset() {
      fireOff();
      stickOff(); looks.clear(); for (const b of held.values()) b.classList.remove('down'); held.clear();
      input.fire = input.jump = input.crouch = P.prone = false; fly0 = false; slow = 1; input.climb = 0; input.thr = null; LV.id = null; clearTimeout(stanceT); P.shield = false; G.tabBoard(false);
    }
    function start(e) {
      const wait = G.state === 'dead'; // a renascer: o dedo que já está no ecrã fica a valer quando voltas ao jogo
      if (G.state !== 'play' && !wait) return;
      e.preventDefault();
      for (const t of e.changedTouches) {
        const b = (t.target.closest && t.target.closest('.tbtn')) || t.target; // toque no texto de dentro (ex.: <small>) conta como o botão
        if (wait) { if (t.clientX < innerWidth / 2 && stick.id === null) { stick.id = t.identifier; stick.x = stick.lx = t.clientX; stick.y = stick.ly = t.clientY; } else looks.set(t.identifier, [t.clientX, t.clientY]); continue; }
        if (lever.contains(b)) { if (LV.id === null) { LV.id = t.identifier; LV.y = t.clientY; LV.v0 = LV.v; lever.classList.add('down'); } continue; }
        if (b.id === 'btnLamp') { G.lamp(); continue; }
        if (b.id === 'btnNvg') { G.nvg(); continue; }
        if (HOLD[b.id]) { held.set(t.identifier, b); b.classList.add('down'); HOLD[b.id][0](); looks.set(t.identifier, [t.clientX, t.clientY]); continue; }
        if (t.clientX < innerWidth / 2) {
          if (stick.id !== null) continue;
          stick.id = t.identifier; stick.x = stick.lx = t.clientX; stick.y = stick.ly = t.clientY; TAP.t0 = performance.now(); TAP.far = false;
          base.style.left = t.clientX + 'px'; base.style.top = t.clientY + 'px';
        } else looks.set(t.identifier, [t.clientX, t.clientY]);
      }
    }
    function move(e) {
      if (e.cancelable) e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === LV.id) { const h = lever.clientHeight || 150; leverSet(LV.v0 + (LV.y - t.clientY) / h * LV.top); continue; }
        if (t.identifier === stick.id) {
          stick.lx = t.clientX; stick.ly = t.clientY; if (!shown) continue; // a renascer: só guarda onde está o dedo
          let dx = t.clientX - stick.x, dy = t.clientY - stick.y; const m = Math.hypot(dx, dy);
          if (m > R) { dx *= R / m; dy *= R / m; }
          if (m > 9) TAP.far = true; const live = m > R * 0.12; input.mx = live ? dx / R : 0; input.mz = live ? dy / R : 0;
          run = m >= R && dy < -R * 0.5; input.sprint = run; if (run && input.crouch) input.crouch = false; // correr levanta · até à borda, para a frente; stamina e escudo são regras do jogo
          base.classList.toggle('run', run); knob.style.transform = `translate(${dx}px,${dy}px)`;
          continue;
        }
        const l = looks.get(t.identifier); if (!l) continue;
        const k = 0.009 * G.sens * (P.scope ? G.zoom : 1) * ((t.clientX - l[0]) * tgtDy > 0 && Math.abs(t.clientX - l[0]) < 12 ? hold : slow);
        lookT = performance.now(); lookDx = t.clientX - l[0];
        P.yaw -= (t.clientX - l[0]) * k; P.pitch -= (t.clientY - l[1]) * k;
        l[0] = t.clientX; l[1] = t.clientY;
      }
    }
    function end(e) {
      for (const t of e.changedTouches) {
        if (t.identifier === stick.id) { if (e.type === 'touchend' && shown && TAP.t0 && !TAP.far && performance.now() - TAP.t0 < 220) stanceTap(); TAP.t0 = 0; stickOff(); }
        if (t.identifier === LV.id) { LV.id = null; lever.classList.remove('down'); if (G.heli) leverSet(0.5); }
        if (e.type === 'touchcancel') fireOff(); // o sistema ficou com o dedo (notificação, gesto): corta o fogo
        looks.delete(t.identifier); release(t.identifier);
      }
    }
    for (const el of [canvas, layer]) {
      el.addEventListener('touchstart', start, { passive: false }); el.addEventListener('touchmove', move, { passive: false });
      el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
    }
    document.addEventListener('visibilitychange', fireOffT); addEventListener('blur', fireOffT);
    addEventListener('pointercancel', (e) => { if (e.pointerType === 'touch') fireOffT(); });
    // botões de toque simples: usam click (o fullscreen só é aceite num gesto completo)
    const tap = (id, fn) => { const b = $(id); b.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true }); b.addEventListener('click', fn); };
    tap('btnMPause', G.pause); tap('btnMBoard', () => G.tabBoard(!G.board)); tap('btnMMic', G.toggleMic); tap('btnMFs', toggleFs);
    $('btnMFs').hidden = !fsReq || standalone;

    const hint = () => { $('hint').textContent = 'esquerda: mover · direita: apontar · FOGO: segura e arrasta'; };
    options([[$('ovSet').querySelector('.panel'), $('ntfyBox')], [$('ovPause'), $('pauseNote')]], () => { slow = 1; last = ''; hint(); }); hint();

    // ajuda à mira: nunca dispara, nunca vira a câmara sozinha e não mexe na altura. Contra jogadores só abranda, e pouco (quem está no PC não tem nada)
    // STICKY: resistência a mais quando o dedo, devagar, tira a mira de cima do alvo (um gesto rápido passa sempre); metade contra jogadores
    const STICKY = 0.12, SLOW = [0, 0.38, 0.48], SLOW_P = [0, 0.14, 0.24], NUDGE = [[0, 0], [1.4, 0.26], [2.5, 0.46]]; // travão contra bots do RAID · contra jogadores · puxão lateral, só no RAID (força, máximo em rad/s)
    let jumpT = 0, t0 = 0, fly0 = false, msl = false;
    function assist() {
      const now = performance.now(), dt = Math.min(0.05, (now - t0) / 1000); t0 = now;
      slow = hold = 1; tgtDy = 0;
      if (!!P.inPlane !== fly0 || G.missile !== msl) { // entrar ou sair do avião larga o fogo e acerta a alavanca do motor
        fly0 = !!P.inPlane; msl = G.missile; fireOff(); input.climb = 0; if (fly0) leverInit(); else { input.thr = null; LV.id = null; }
      }
      if (msl || fly0 || P.chute || P.hp <= 0) return;
      const mag = Math.hypot(input.mx, input.mz);
      if (OPT.simple && OPT.jump && P.ground && !input.crouch && !P.prone && mag > 0.5 && now - jumpT > 350 && G.ledge(input.mx / mag, input.mz / mag)) { input.jump = true; jumpT = now; }
      if (!OPT.aim || P.knife) return;
      const a = G.target(); if (!a.near) return; // só com a mira já em cima (3°) de um inimigo à vista
      slow = 1 - (a.peer ? SLOW_P : SLOW)[OPT.aim]; hold = slow - (a.peer ? STICKY / 2 : STICKY); tgtDy = a.dy;
      if (!a.peer && now - lookT < 50 && !P.scope && lookDx * a.dy <= 0) { // só enquanto o dedo arrasta, e nunca contra ele
        const [k, cap] = NUDGE[OPT.aim], m = dt * cap; P.yaw += Math.max(-m, Math.min(m, a.dy * dt * k));
      }
    }

    // os botões do topo (pausa… 3.ª pessoa, chat) ficam sempre à esquerda da caixa de abates/vagas, que muda de largura
    const mTop = $('mTop'), countEl = $('count'), portrait = window.matchMedia ? matchMedia('(orientation: portrait)') : null; let topT = 0, topR = '';
    function topBar() {
      const now = performance.now(); if (now - topT < 250) return; topT = now;
      const r = countEl.getBoundingClientRect(), v = portrait && portrait.matches || !r.width ? '' : Math.max(150, Math.ceil(innerWidth - r.left + 8)) + 'px';
      if (v !== topR) { topR = v; mTop.style.right = v; }
    }
    let last = '', shown = false, menu = true;
    return { get aimLevel() { return OPT.aim; }, // uma vez por frame:
      tick() {
        const st = G.state;
        if (st === 'menu') menu = true; else if (st === 'play' && menu) { menu = false; if (G.on && isTouch) enterFs(); }
        const show = G.on && st === 'play' && !P.afk;
        if (show !== shown) {
          const back = show && G.state === 'play' && stick.id !== null; // renasceste com o dedo no analógico: mexe-te logo
          shown = show; layer.hidden = !show;
          if (!show) { // morto à espera de renascer: larga tudo, mas o dedo no analógico continua a contar
            const k = G.state === 'dead' && stick.id !== null ? { ...stick } : null;
            reset(); if (k) Object.assign(stick, k);
          }
          if (back) { base.style.left = stick.x + 'px'; base.style.top = stick.y + 'px'; move({ changedTouches: [{ identifier: stick.id, clientX: stick.lx, clientY: stick.ly }] }); }
        }
        if (show) assist();
        if (!show) return;
        topBar();
        const fly = !!P.inPlane; if (fly) input.crouch = false; else input.climb = 0;
        const mic = G.mic, key = [fly, input.crouch, P.prone, G.board, mic, P.shield, OPT.simple, P.fl, P.nv].join();
        if (key === last) return; last = key;
        layer.classList.toggle('fly', fly); $('btnShield').classList.toggle('on', !!P.shield); const bc = $('btnCrouch'); bc.classList.toggle('on', input.crouch || P.prone); bc.firstChild.textContent = P.prone ? 'DEITADO' : input.crouch ? 'AGACHADO' : 'AGACHAR'; $('btnLamp').classList.toggle('on', !!P.fl); $('btnNvg').classList.toggle('on', !!P.nv); $('btnMBoard').classList.toggle('on', G.board);
        const mb = $('btnMMic'); mb.hidden = !mic; mb.classList.toggle('off', mic === 'off'); mb.classList.toggle('on', mic === 'talk');
      }
    };
  }
  return { isTouch, RATIO, MIN_RES, size, watchSize, init };
})();
