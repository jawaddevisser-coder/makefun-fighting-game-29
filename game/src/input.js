// Ember Clash — keyboard and mouse input.
// Two players share one keyboard. Every attack press is kept in a short
// buffer (0.15 s) so a press that lands a few frames early still comes out.

(function () {
  'use strict';

  var Cfg = window.EmberConfig;

  // Physical key codes, so layouts never remap the fight.
  var P1_KEYS = {
    left: 'KeyA', right: 'KeyD', jump: 'KeyW', down: 'KeyS',
    light: 'KeyF', heavy: 'KeyG', special: 'KeyH'
  };
  var P2_KEYS = {
    left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', down: 'ArrowDown',
    light: 'KeyK', heavy: 'KeyL', special: 'Slash'
  };

  var held = Object.create(null);
  var pressedQueue = [];
  var mouse = { x: 0, y: 0, clicked: false };
  var clickHandlers = [];
  var preventKeys = new Set([
    'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Slash'
  ]);

  function onKeyDown(e) {
    if (preventKeys.has(e.code)) e.preventDefault();
    if (e.repeat) return;
    held[e.code] = true;
    pressedQueue.push({ code: e.code, at: performance.now() / 1000 });
  }

  function onKeyUp(e) {
    held[e.code] = false;
  }

  function onMouseMove(e) {
    var r = e.target.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
  }

  function onMouseDown(e) {
    var r = e.target.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
    mouse.clicked = true;
    for (var i = 0; i < clickHandlers.length; i++) clickHandlers[i](mouse.x, mouse.y);
  }

  function isHeld(code) {
    return !!held[code];
  }

  // True while a key is physically down; used for walking, jumping, blocking.
  function axisHeld(keys) {
    return {
      left: isHeld(keys.left),
      right: isHeld(keys.right),
      jump: isHeld(keys.jump),
      down: isHeld(keys.down)
    };
  }

  // Pull attack presses out of the buffer that are still fresh (<= 0.15 s
  // old) and map them to move names for one player. A press that matches
  // this player is consumed; other players' presses stay queued. Stale
  // presses drop.
  function bufferedAttacks(keys, now) {
    var fresh = [];
    var kept = [];
    for (var i = 0; i < pressedQueue.length; i++) {
      var p = pressedQueue[i];
      if (now - p.at > Cfg.BUFFER_SECONDS) continue;
      if (p.code === keys.light) { fresh.push('light'); continue; }
      if (p.code === keys.heavy) { fresh.push('heavy'); continue; }
      if (p.code === keys.special) { fresh.push('special'); continue; }
      kept.push(p);
    }
    pressedQueue = kept;
    return fresh;
  }

  // Did this player just press jump (fresh press, not a hold)? Consumed.
  function jumpPressed(keys, now) {
    var hit = false;
    var kept = [];
    for (var i = 0; i < pressedQueue.length; i++) {
      var p = pressedQueue[i];
      if (now - p.at > Cfg.BUFFER_SECONDS) continue;
      if (p.code === keys.jump) { hit = true; continue; }
      kept.push(p);
    }
    pressedQueue = kept;
    return hit;
  }

  function onClick(fn) {
    clickHandlers.push(fn);
  }

  function attach(canvas) {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('mousedown', onMouseDown);
  }

  function anyKeyPressed() {
    return pressedQueue.length > 0;
  }

  window.EmberInput = {
    P1_KEYS: P1_KEYS, P2_KEYS: P2_KEYS,
    attach: attach, axisHeld: axisHeld,
    bufferedAttacks: bufferedAttacks, jumpPressed: jumpPressed,
    onClick: onClick, anyKeyPressed: anyKeyPressed
  };
})();
