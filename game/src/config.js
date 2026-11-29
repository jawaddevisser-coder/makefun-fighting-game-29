// Ember Clash — shared tuning numbers and move data.
// One place holds every number the fighters, the combat rules and the
// renderer agree on, so a balance tweak never needs a hunt through files.

(function () {
  'use strict';

  var W = 1280;
  var H = 720;
  var GROUND_Y = 600;
  var LEFT_WALL = 60;
  var RIGHT_WALL = W - 60;
  var ROUND_SECONDS = 60;
  var ROUNDS_TO_WIN = 2;
  var BUFFER_SECONDS = 0.15;
  var SUDDEN_DEATH_HP = 12;

  // A move: how far it reaches, how hard it hits, how long the attacker
  // is busy, and how long the victim staggers. Light is quick and short,
  // heavy is slow and long, special is the longest reach of all.
  function moveDef(name, reach, damage, startup, active, recovery, hitstun, knockback, height) {
    return {
      name: name, reach: reach, damage: damage,
      startup: startup, active: active, recovery: recovery,
      hitstun: hitstun, knockback: knockback, height: height
    };
  }

  var MOVES = {
    light:   moveDef('light',   78,  6, 5, 3, 10, 14,  4, 92),
    heavy:   moveDef('heavy',  104, 12, 11, 4, 20, 22, 10, 96),
    special: moveDef('special', 150, 18, 16, 5, 30, 30, 16, 100)
  };

  // Kira the Ember Fox: quick, light-footed, a little fragile.
  var KIRA = {
    id: 'kira', name: 'Kira', title: 'the Ember Fox',
    body: '#ff7a1a', belly: '#ffd9a0', dark: '#c24e00', accent: '#ffb347',
    width: 64, height: 118, crouchHeight: 78,
    walkSpeed: 5.4, jumpSpeed: 15.5,
    maxHp: 100, damageScale: 1.0,
    moves: {
      light:   moveDef('light',   82,  6, 4, 3,  9, 14,  4, 92),
      heavy:   moveDef('heavy',  108, 11, 10, 4, 18, 22, 10, 96),
      special: moveDef('special', 158, 17, 15, 5, 28, 30, 16, 100)
    }
  };

  // Bram the Coal Bear: slow, heavy, hits like a falling log.
  var BRAM = {
    id: 'bram', name: 'Bram', title: 'the Coal Bear',
    body: '#3a2e2a', belly: '#8a6f5c', dark: '#171010', accent: '#ff5a2a',
    width: 96, height: 148, crouchHeight: 96,
    walkSpeed: 3.4, jumpSpeed: 13.5,
    maxHp: 100, damageScale: 1.12,
    moves: {
      light:   moveDef('light',   92,  7, 6, 3, 12, 15,  5, 100),
      heavy:   moveDef('heavy',  118, 14, 13, 4, 24, 24, 12, 106),
      special: moveDef('special', 160, 21, 18, 5, 34, 32, 18, 110)
    }
  };

  var STAGE = {
    skyTop: '#2b1a4d', skyMid: '#7a2e4d', skyLow: '#e2603a',
    sun: '#ffb347', hillFar: '#3d2350', hillNear: '#241536',
    ground: '#1d1420', groundTop: '#4a2c1e', ember: '#ffb347'
  };

  window.EmberConfig = {
    W: W, H: H, GROUND_Y: GROUND_Y,
    LEFT_WALL: LEFT_WALL, RIGHT_WALL: RIGHT_WALL,
    ROUND_SECONDS: ROUND_SECONDS, ROUNDS_TO_WIN: ROUNDS_TO_WIN,
    BUFFER_SECONDS: BUFFER_SECONDS, SUDDEN_DEATH_HP: SUDDEN_DEATH_HP,
    MOVES: MOVES, KIRA: KIRA, BRAM: BRAM, STAGE: STAGE
  };
})();
