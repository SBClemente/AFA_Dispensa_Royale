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

  // ---- controlos táteis. G = ligação ao jogo (ver game.html) ----
  function init(G) {
    const $ = (id) => document.getElementById(id), { P, input, canvas } = G;
    const layer = $('touch'), base = $('stickBase'), knob = $('stickKnob'), R = 50;
    const stick = { id: null, x: 0, y: 0 }, looks = new Map(), held = new Map(); // dedo -> posição / dedo -> botão
    const set = (on) => { G.on = on; root.classList.toggle('touch', on); };
    if (isTouch) set(true);
    addEventListener('touchstart', () => { if (!G.on) set(true); }, { passive: true });
    addEventListener('pointerdown', (e) => { if (!isTouch && e.pointerType === 'mouse' && G.on) { set(false); layer.hidden = true; } });

    // manter premido: [ao carregar, ao largar]; arrastar a partir do botão também aponta
    const HOLD = {
      btnFire: [() => { input.fire = true; }, () => { input.fire = false; }],
      btnShield: [() => { if (!P.shield) G.toggleShield(); }, () => { if (P.shield) G.toggleShield(); }],
      btnJump: [() => { input.jump = true; }, () => {}],
      btnUp: [() => { input.climb = 1; }, () => { input.climb = 0; }],
      btnDown: [() => { input.climb = -1; }, () => { input.climb = 0; }]
    };
    function stickOff() {
      stick.id = null; input.mx = input.mz = 0; input.sprint = false;
      base.classList.remove('run'); base.style.left = base.style.top = ''; knob.style.transform = '';
    }
    function release(id) {
      const b = held.get(id); if (!b) return; held.delete(id);
      for (const o of held.values()) if (o === b) return; // outro dedo ainda o segura
      HOLD[b.id][1](); b.classList.remove('down');
    }
    function reset() {
      stickOff(); looks.clear(); for (const b of held.values()) b.classList.remove('down'); held.clear();
      input.fire = input.jump = input.crouch = false; input.climb = 0; P.shield = false; G.tabBoard(false);
    }
    function start(e) {
      if (G.state !== 'play') return;
      e.preventDefault();
      for (const t of e.changedTouches) {
        const b = t.target;
        if (b.id === 'btnCrouch') { input.crouch = !input.crouch; continue; }
        if (HOLD[b.id]) { held.set(t.identifier, b); b.classList.add('down'); HOLD[b.id][0](); looks.set(t.identifier, [t.clientX, t.clientY]); continue; }
        if (t.clientX < innerWidth / 2) {
          if (stick.id !== null) continue;
          stick.id = t.identifier; stick.x = t.clientX; stick.y = t.clientY;
          base.style.left = t.clientX + 'px'; base.style.top = t.clientY + 'px';
        } else looks.set(t.identifier, [t.clientX, t.clientY]);
      }
    }
    function move(e) {
      if (e.cancelable) e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === stick.id) {
          let dx = t.clientX - stick.x, dy = t.clientY - stick.y; const m = Math.hypot(dx, dy);
          if (m > R) { dx *= R / m; dy *= R / m; }
          const live = m > R * 0.12; input.mx = live ? dx / R : 0; input.mz = live ? dy / R : 0;
          input.sprint = m >= R && dy < -R * 0.5; // até à borda, para a frente; stamina e escudo são regras do jogo
          base.classList.toggle('run', input.sprint); knob.style.transform = `translate(${dx}px,${dy}px)`;
          continue;
        }
        const l = looks.get(t.identifier); if (!l) continue;
        const k = 0.009 * G.sens * (P.scope ? G.zoom : 1);
        P.yaw -= (t.clientX - l[0]) * k; P.pitch -= (t.clientY - l[1]) * k;
        l[0] = t.clientX; l[1] = t.clientY;
      }
    }
    function end(e) {
      for (const t of e.changedTouches) {
        if (t.identifier === stick.id) stickOff();
        looks.delete(t.identifier); release(t.identifier);
      }
    }
    for (const el of [canvas, layer]) {
      el.addEventListener('touchstart', start, { passive: false }); el.addEventListener('touchmove', move, { passive: false });
      el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
    }
    // botões de toque simples: usam click (o fullscreen só é aceite num gesto completo)
    const tap = (id, fn) => { const b = $(id); b.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true }); b.addEventListener('click', fn); };
    tap('btnMPause', G.pause); tap('btnMBoard', () => G.tabBoard(!G.board)); tap('btnMMic', G.toggleMic); tap('btnMFs', toggleFs);
    tap('btnSpecOut', G.stopSpec);
    $('btnMFs').hidden = !fsReq || standalone;

    let last = '', shown = false, menu = true;
    return { // uma vez por frame
      tick() {
        const st = G.state;
        if (st === 'menu') menu = true; else if (st === 'play' && menu) { menu = false; if (G.on && isTouch) enterFs(); }
        $('btnSpecOut').hidden = !(G.on && st === 'spec');
        const show = G.on && st === 'play' && !P.afk;
        if (show !== shown) { shown = show; layer.hidden = !show; if (!show) reset(); }
        if (!show) return;
        const fly = !!P.inPlane; if (fly) input.crouch = false; else input.climb = 0;
        const mic = G.mic, key = [fly, input.crouch, G.board, mic].join();
        if (key === last) return; last = key;
        layer.classList.toggle('fly', fly); $('btnCrouch').classList.toggle('on', input.crouch); $('btnMBoard').classList.toggle('on', G.board);
        const mb = $('btnMMic'); mb.hidden = !mic; mb.classList.toggle('off', mic === 'off'); mb.classList.toggle('on', mic === 'talk');
      }
    };
  }
  return { isTouch, RATIO, MIN_RES, size, watchSize, init };
})();
