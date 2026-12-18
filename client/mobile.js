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
    const TAP_MS = 200, TAP_PX = 10; // um toque: curto e quase sem mexer
    let run = false, lookT = 0, lookDx = 0, slow = 1; // sprint pedido · última mira com o dedo · travão da mira perto de um alvo
    let armed = false, armShown = false; // shootingArmed: só um toque na zona da mira o liga; desligado, a arma nunca dispara
    function arm(on) { armed = on; hitT = 0; if (!on) { input.auto = false; if (G.on) G.cut(); } }
    const set = (on) => { G.on = on; root.classList.toggle('touch', on); };
    if (isTouch) set(true);
    addEventListener('touchstart', () => { if (!G.on) set(true); }, { passive: true });
    addEventListener('pointerdown', (e) => { if (!isTouch && e.pointerType === 'mouse' && G.on) { set(false); layer.hidden = true; } });

    // manter premido: [ao carregar, ao largar]; arrastar a partir do botão também aponta
    const HOLD = {
      btnShield: [() => { if (OPT.simple || !P.shield) G.toggleShield(); }, () => { if (!OPT.simple && P.shield) G.toggleShield(); }], // simples: um toque liga, outro desliga
      btnJump: [() => { input.jump = true; }, () => {}],
      btnUp: [() => { input.climb = 1; }, () => { input.climb = 0; }],
      btnDown: [() => { input.climb = -1; }, () => { input.climb = 0; }]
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
    function reset() {
      arm(false);
      stickOff(); looks.clear(); for (const b of held.values()) b.classList.remove('down'); held.clear();
      input.fire = input.auto = input.jump = input.crouch = P.prone = false; layer.classList.remove('more'); hitT = 0; slow = 1; input.climb = 0; P.shield = false; G.tabBoard(false);
    }
    function start(e) {
      const wait = G.state === 'dead'; // a renascer: o dedo que já está no ecrã fica a valer quando voltas ao jogo
      if (G.state !== 'play' && !wait) return;
      e.preventDefault();
      for (const t of e.changedTouches) {
        const b = t.target;
        if (wait) { if (t.clientX < innerWidth / 2 && stick.id === null) { stick.id = t.identifier; stick.x = stick.lx = t.clientX; stick.y = stick.ly = t.clientY; } else looks.set(t.identifier, [t.clientX, t.clientY]); continue; }
        if (b.id === 'btnMore') { layer.classList.toggle('more'); continue; }
        if (b.id === 'btnProne') { P.prone = !P.prone; input.crouch = false; layer.classList.remove('more'); continue; }
        if (b.id === 'btnCrouch') { input.crouch = P.prone || !input.crouch; P.prone = false; layer.classList.remove('more'); continue; }
        if (b.id === 'btnLamp') { G.lamp(); continue; }
        if (b.id === 'btnNvg') { G.nvg(); continue; }
        if (HOLD[b.id]) { held.set(t.identifier, b); b.classList.add('down'); HOLD[b.id][0](); looks.set(t.identifier, [t.clientX, t.clientY]); continue; }
        if (t.clientX < innerWidth / 2) {
          if (stick.id !== null) continue;
          stick.id = t.identifier; stick.x = stick.lx = t.clientX; stick.y = stick.ly = t.clientY;
          base.style.left = t.clientX + 'px'; base.style.top = t.clientY + 'px';
        } else looks.set(t.identifier, [t.clientX, t.clientY, b === canvas || b === layer ? performance.now() : 0, t.clientX, t.clientY]); // 3.º: hora, só se começou na zona livre (pode ser um toque)
      }
    }
    function move(e) {
      if (e.cancelable) e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === stick.id) {
          stick.lx = t.clientX; stick.ly = t.clientY; if (!shown) continue; // a renascer: só guarda onde está o dedo
          let dx = t.clientX - stick.x, dy = t.clientY - stick.y; const m = Math.hypot(dx, dy);
          if (m > R) { dx *= R / m; dy *= R / m; }
          const live = m > R * 0.12; input.mx = live ? dx / R : 0; input.mz = live ? dy / R : 0;
          run = m >= R && dy < -R * 0.5; input.sprint = run && !input.auto; // até à borda, para a frente; stamina e escudo são regras do jogo
          base.classList.toggle('run', run); knob.style.transform = `translate(${dx}px,${dy}px)`;
          continue;
        }
        const l = looks.get(t.identifier); if (!l) continue;
        const k = 0.009 * G.sens * (P.scope ? G.zoom : 1) * slow;
        if (l[2] && Math.hypot(t.clientX - l[3], t.clientY - l[4]) >= TAP_PX) l[2] = 0; // é um arrasto
        lookT = performance.now(); lookDx = t.clientX - l[0];
        P.yaw -= (t.clientX - l[0]) * k; P.pitch -= (t.clientY - l[1]) * k;
        l[0] = t.clientX; l[1] = t.clientY;
      }
    }
    function end(e) {
      for (const t of e.changedTouches) {
        if (t.identifier === stick.id) stickOff();
        const l = looks.get(t.identifier);
        if (e.type === 'touchcancel') arm(false); // o sistema ficou com o dedo (notificação, gesto): corta o fogo
        else if (l && l[2] && shown && performance.now() - l[2] < TAP_MS) arm(!armed);
        looks.delete(t.identifier); release(t.identifier);
      }
    }
    for (const el of [canvas, layer]) {
      el.addEventListener('touchstart', start, { passive: false }); el.addEventListener('touchmove', move, { passive: false });
      el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
    }
    document.addEventListener('visibilitychange', () => arm(false)); addEventListener('blur', () => arm(false));
    addEventListener('pointercancel', (e) => { if (e.pointerType === 'touch') arm(false); });
    // botões de toque simples: usam click (o fullscreen só é aceite num gesto completo)
    const tap = (id, fn) => { const b = $(id); b.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true }); b.addEventListener('click', fn); };
    tap('btnMPause', G.pause); tap('btnMBoard', () => G.tabBoard(!G.board)); tap('btnMMic', G.toggleMic); tap('btnMFs', toggleFs);
    $('btnMFs').hidden = !fsReq || standalone;

    $('btnKnife').addEventListener('touchstart', () => layer.classList.remove('more'), { passive: true });
    const hint = () => { $('hint').textContent = 'esquerda: mover · direita: apontar · toque rápido: armar/desarmar o fogo'; };
    options([[$('ovSet').querySelector('.panel'), $('ntfyBox')], [$('ovPause'), $('pauseNote')]], () => { input.auto = false; slow = 1; last = ''; hint(); }); hint();

    // armado, dispara quando a mira está mesmo em cima de um alvo à vista; o dano, a imprecisão e o calor são os mesmos de toda a gente
    const DELAY = 0.07, GRACE = 100, SLOW = [0, 0.3, 0.4], NUDGE = [[0, 0], [1.2, 0.22], [2.2, 0.4]]; // s com o alvo na mira · ms de folga · travão da mira · puxão lateral (força, máximo em rad/s)
    let hitT = 0, seenT = -1e9, sw = false, cool = false, jumpT = 0, t0 = 0, fly0 = false, msl = false;
    function assist() {
      const now = performance.now(), dt = Math.min(0.05, (now - t0) / 1000); t0 = now;
      input.auto = false; slow = 1;
      if (!!P.inPlane !== fly0) { fly0 = !!P.inPlane; arm(false); } // entrar ou sair do avião desarma
      if (G.missile !== msl) { msl = G.missile; arm(false); input.fire = false; }
      if (msl) { input.fire = armed; return; } // a guiar o míssil: o toque acelera
      if (P.chute || P.hp <= 0) { hitT = 0; return; }
      const mag = Math.hypot(input.mx, input.mz);
      if (OPT.simple && OPT.jump && !fly0 && P.ground && !input.crouch && !P.prone && mag > 0.5 && now - jumpT > 350 && G.ledge(input.mx / mag, input.mz / mag)) { input.jump = true; jumpT = now; }
      if (!armed && (!OPT.aim || fly0)) return;
      const a = G.target(fly0);
      if (OPT.aim && a.near && !fly0 && !P.knife) { // só com a mira já em cima (3°) de um inimigo à vista: nunca vira a câmara sozinha nem mexe na altura
        slow = 1 - SLOW[OPT.aim];
        if (now - lookT < 50 && !P.scope && lookDx * a.dy <= 0) { // só enquanto o dedo arrasta, e nunca contra ele
          const [k, cap] = NUDGE[OPT.aim], w = a.peer ? 0.5 : 1, m = dt * cap * w; // contra jogadores: metade
          P.yaw += Math.max(-m, Math.min(m, a.dy * dt * k * w));
        }
      }
      const heat = G.heat; if (heat > 0.9) cool = true; else if (heat < 0.45) cool = false; // pára antes de sobreaquecer
      if (a.hit) { hitT += dt; seenT = now; } else if (!a.near || now - seenT > GRACE) hitT = 0; // folga curta, só com o alvo ainda à vista e ao pé da mira
      if (!a.sw) sw = false; // interruptor: um tiro de cada vez que a mira lá chega
      input.auto = armed && (fly0 || !P.shield) && !cool && hitT > DELAY && (!a.sw || !sw);
      if (input.auto && a.sw && (P.fireCd <= 0 || P.wpn === 'laser')) sw = P.wpn !== 'laser' || hitT > 0.3;
      input.sprint = run && !input.auto; // a disparar não se corre: a correr não se acerta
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
        if (armed !== armShown) { armShown = armed; $('hud').classList.toggle('armed', armed); }
        if (!show) return;
        const fly = !!P.inPlane; if (fly) input.crouch = false; else input.climb = 0;
        const mic = G.mic, key = [fly, input.crouch, P.prone, G.board, mic, P.shield, OPT.simple, P.fl, P.nv].join();
        if (key === last) return; last = key;
        layer.classList.toggle('fly', fly); layer.classList.toggle('simple', OPT.simple); $('btnShield').classList.toggle('on', !!P.shield); $('btnMore').classList.toggle('on', input.crouch || P.prone); $('btnProne').classList.toggle('on', P.prone); $('btnCrouch').classList.toggle('on', input.crouch); $('btnLamp').classList.toggle('on', !!P.fl); $('btnNvg').classList.toggle('on', !!P.nv); $('btnMBoard').classList.toggle('on', G.board);
        const mb = $('btnMMic'); mb.hidden = !mic; mb.classList.toggle('off', mic === 'off'); mb.classList.toggle('on', mic === 'talk');
      }
    };
  }
  return { isTouch, RATIO, MIN_RES, size, watchSize, init };
})();
