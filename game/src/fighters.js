// Ember Clash — the fighters.
// A fighter is a small state machine: idle, walk, jump, crouch, block,
// attack (startup / active / recovery), hitstun, and knocked out. The
// fighter owns its position, velocity, health and combo bookkeeping; the
// combat rules in combat.js decide when a hit lands.

(function () {
  'use strict';

  var Cfg = window.EmberConfig;

  function makeFighter(spec, x, facing) {
    return {
      spec: spec,
      x: x, y: Cfg.GROUND_Y, vx: 0, vy: 0,
      facing: facing, // 1 = looks right, -1 = looks left
      hp: spec.maxHp,
      state: 'idle',
      stateFrames: 0,
      move: null,       // the move definition currently swinging
      movePhase: '',    // 'startup' | 'active' | 'recovery'
      moveFrame: 0,
      hitDone: false,   // this swing already landed once
      crouching: false,
      blocking: false,
      onGround: true,
      combo: 0,         // hits landed in the current combo
      comboTimer: 0,    // frames left before the combo counter resets
      wins: 0,
      flash: 0,         // white flash frames after taking a hit
      walkCycle: 0
    };
  }

  function heightOf(f) {
    return f.crouching || f.state === 'crouch' ? f.spec.crouchHeight : f.spec.height;
  }

  function bodyBox(f) {
    var h = heightOf(f);
    var w = f.spec.width;
    return { left: f.x - w / 2, right: f.x + w / 2, top: f.y - h, bottom: f.y };
  }

  function startAttack(f, moveName) {
    var def = f.spec.moves[moveName];
    f.state = 'attack';
    f.stateFrames = 0;
    f.move = def;
    f.movePhase = 'startup';
    f.moveFrame = 0;
    f.hitDone = false;
    f.vx = 0;
  }

  function takeHit(f, damage, hitstun, knockback, fromX) {
    f.hp = Math.max(0, f.hp - damage);
    f.state = 'hitstun';
    f.stateFrames = 0;
    f.move = null;
    f.flash = 4;
    f.vx = (f.x < fromX ? -1 : 1) * knockback;
    f.hitstunLeft = hitstun;
    f.crouching = false;
    f.blocking = false;
  }

  function takeChip(f, fromX) {
    f.hp = Math.max(0, f.hp - 1);
    f.flash = 3;
    f.vx = (f.x < fromX ? -1 : 1) * 2;
  }

  function resetForRound(f, x, facing) {
    f.x = x; f.y = Cfg.GROUND_Y; f.vx = 0; f.vy = 0;
    f.facing = facing;
    f.hp = f.spec.maxHp;
    f.state = 'idle'; f.stateFrames = 0;
    f.move = null; f.movePhase = ''; f.moveFrame = 0;
    f.hitDone = false; f.crouching = false; f.blocking = false;
    f.onGround = true; f.combo = 0; f.comboTimer = 0; f.flash = 0;
  }

  // Advance one fighter one frame. Movement and jumping are handled here;
  // attacks advance through their phases and report when they end.
  function stepFighter(f, axis, attacks, jumpNow, frozen) {
    if (frozen) return;
    f.stateFrames++;
    if (f.flash > 0) f.flash--;
    if (f.comboTimer > 0) {
      f.comboTimer--;
      if (f.comboTimer === 0) f.combo = 0;
    }

    if (f.state === 'hitstun') {
      if (f.stateFrames >= (f.hitstunLeft || 12)) {
        f.state = 'idle'; f.stateFrames = 0;
      }
    } else if (f.state === 'attack' && f.move) {
      f.moveFrame++;
      var total = f.move.startup + f.move.active + f.move.recovery;
      if (f.moveFrame < f.move.startup) f.movePhase = 'startup';
      else if (f.moveFrame < f.move.startup + f.move.active) f.movePhase = 'active';
      else f.movePhase = 'recovery';
      // Attacks lunge a step forward while winding up and swinging, so a
      // fighter that just landed a hit stays in range for the next one.
      if (f.movePhase !== 'recovery') f.x += f.facing * 1.2;
      if (f.moveFrame >= total) {
        f.state = 'idle'; f.stateFrames = 0;
        f.move = null; f.movePhase = '';
      }
    } else if (f.state === 'ko') {
      // stays down
    } else {
      // Free to move.
      var wantBlock = axis.down && f.onGround;
      f.crouching = axis.down && f.onGround;
      f.blocking = wantBlock;
      if (wantBlock) {
        f.state = 'block'; f.vx = 0;
      } else if (axis.down && f.onGround) {
        f.state = 'crouch'; f.vx = 0;
      } else if (!f.onGround) {
        f.state = 'jump';
      } else if (axis.left || axis.right) {
        f.state = 'walk';
        var dir = axis.left ? -1 : 1;
        f.vx = dir * f.spec.walkSpeed;
        f.walkCycle += 0.35;
      } else {
        f.state = 'idle'; f.vx = 0;
      }
      if (jumpNow && f.onGround) {
        f.vy = -f.spec.jumpSpeed;
        f.onGround = false;
        f.state = 'jump';
        f.crouching = false; f.blocking = false;
      }
      if (attacks.length > 0 && f.onGround) {
        startAttack(f, attacks[0]);
      }
    }

    // Gravity and ground.
    if (!f.onGround) {
      f.vy += 0.85;
      f.y += f.vy;
      if (f.y >= Cfg.GROUND_Y) {
        f.y = Cfg.GROUND_Y; f.vy = 0; f.onGround = true;
        if (f.state === 'jump') { f.state = 'idle'; f.stateFrames = 0; }
      }
    }
    f.x += f.vx;
    // Friction on knockback while standing.
    if (f.state === 'hitstun' && f.onGround) f.vx *= 0.82;
    if (f.state !== 'walk' && f.state !== 'hitstun') f.vx = 0;
    if (f.x < Cfg.LEFT_WALL + f.spec.width / 2) f.x = Cfg.LEFT_WALL + f.spec.width / 2;
    if (f.x > Cfg.RIGHT_WALL - f.spec.width / 2) f.x = Cfg.RIGHT_WALL - f.spec.width / 2;
  }

  // The reach box of a swing that is currently in its active frames.
  function attackBox(f) {
    if (f.state !== 'attack' || !f.move || f.movePhase !== 'active') return null;
    var reach = f.move.reach;
    var front = f.x + f.facing * (f.spec.width / 2);
    var left = f.facing === 1 ? front : front - reach;
    var right = f.facing === 1 ? front + reach : front;
    var top = f.y - f.move.height;
    return { left: left, right: right, top: top, bottom: f.y - 8 };
  }

  // Bodies cannot pass through each other: on a horizontal overlap, push
  // the two fighters apart so a fight stays at striking distance.
  function separateBodies(a, b) {
    var ab = bodyBox(a);
    var bb = bodyBox(b);
    if (ab.bottom <= bb.top || bb.bottom <= ab.top) return;
    if (ab.right <= bb.left || bb.right <= ab.left) return;
    var overlap = Math.min(ab.right, bb.right) - Math.max(ab.left, bb.left);
    var push = overlap / 2 + 1;
    if (a.x < b.x) { a.x -= push; b.x += push; }
    else { a.x += push; b.x -= push; }
    var minA = Cfg.LEFT_WALL + a.spec.width / 2;
    var maxA = Cfg.RIGHT_WALL - a.spec.width / 2;
    var minB = Cfg.LEFT_WALL + b.spec.width / 2;
    var maxB = Cfg.RIGHT_WALL - b.spec.width / 2;
    a.x = Math.max(minA, Math.min(maxA, a.x));
    b.x = Math.max(minB, Math.min(maxB, b.x));
  }

  window.EmberFighters = {
    makeFighter: makeFighter,
    heightOf: heightOf,
    bodyBox: bodyBox,
    startAttack: startAttack,
    takeHit: takeHit,
    takeChip: takeChip,
    resetForRound: resetForRound,
    stepFighter: stepFighter,
    attackBox: attackBox,
    separateBodies: separateBodies
  };
})();
