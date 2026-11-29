// Ember Clash — combat rules.
// Hit detection, damage scaling, combos, chip damage, hitstop, the round
// timer, best-of-3 rounds and sudden death. This file decides who wins;
// fighters.js only moves bodies around.

(function () {
  'use strict';

  var Cfg = window.EmberConfig;
  var F = window.EmberFighters;

  function boxesOverlap(a, b) {
    return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  }

  // Combo damage scaling: the 1st hit lands full, the 2nd at 90%, then
  // 80%, 70%... never below 50%, so long combos stay rewarding but fair.
  function scaledDamage(base, comboCount) {
    var scale = Math.max(0.5, 1 - 0.1 * comboCount);
    return Math.max(1, Math.round(base * scale));
  }

  // Resolve one frame of attacks. Returns events for sound and sparks:
  // {type:'hit'|'block', attacker, defender, damage, x, y}.
  function resolveHits(a, b) {
    var events = [];
    var pairs = [[a, b], [b, a]];
    for (var i = 0; i < pairs.length; i++) {
      var atk = pairs[i][0];
      var def = pairs[i][1];
      if (atk.state !== 'attack' || !atk.move || atk.movePhase !== 'active') continue;
      if (atk.hitDone) continue;
      if (def.state === 'ko') continue;
      var box = F.attackBox(atk);
      if (!box) continue;
      var body = F.bodyBox(def);
      if (!boxesOverlap(box, body)) continue;
      atk.hitDone = true;
      var hx = (Math.max(box.left, body.left) + Math.min(box.right, body.right)) / 2;
      var hy = (box.top + body.bottom) / 2;
      var facingDefender = (atk.x - def.x) * def.facing > 0;
      if (def.blocking && facingDefender && def.onGround) {
        F.takeChip(def, atk.x);
        events.push({ type: 'block', attacker: atk, defender: def, damage: 1, x: hx, y: hy });
      } else {
        var dmg = scaledDamage(Math.round(atk.move.damage * atk.spec.damageScale), atk.combo);
        atk.combo++;
        atk.comboTimer = 90;
        F.takeHit(def, dmg, atk.move.hitstun, atk.move.knockback, atk.x);
        events.push({ type: 'hit', attacker: atk, defender: def, damage: dmg, x: hx, y: hy });
      }
    }
    return events;
  }

  // How many frames the action freezes after a landed blow. Heavy hits
  // and specials freeze longer; a block barely pauses.
  function hitstopFrames(ev) {
    if (ev.type === 'block') return 3;
    if (ev.attacker.move.name === 'special') return 9;
    if (ev.attacker.move.name === 'heavy') return 7;
    return 5;
  }

  function makeMatch() {
    return {
      round: 1,
      timerFrames: Cfg.ROUND_SECONDS * 60,
      phase: 'intro', // 'intro' | 'fight' | 'roundEnd' | 'matchEnd'
      phaseFrames: 0,
      suddenDeath: false,
      winner: null,
      roundWinner: null,
      message: '',
      hitstopLeft: 0
    };
  }

  function startRound(match, a, b) {
    var ax = 420, bx = 860;
    F.resetForRound(a, ax, 1);
    F.resetForRound(b, bx, -1);
    match.timerFrames = Cfg.ROUND_SECONDS * 60;
    match.phase = 'intro';
    match.phaseFrames = 0;
    match.suddenDeath = false;
    match.roundWinner = null;
    match.message = 'ROUND ' + match.round;
  }

  // One frame of match flow. Returns events for the renderer and audio.
  function stepMatch(match, a, b) {
    var events = [];
    match.phaseFrames++;
    if (match.hitstopLeft > 0) {
      match.hitstopLeft--;
      return events;
    }
    if (match.phase === 'intro') {
      if (match.phaseFrames >= 90) {
        match.phase = 'fight';
        match.phaseFrames = 0;
        match.message = 'FIGHT!';
      }
      return events;
    }
    if (match.phase === 'fight') {
      if (match.suddenDeath) {
        // The clock is dead: the round only ends on a knockout.
      } else if (--match.timerFrames <= 0) {
        endRoundOnTime(match, a, b);
        return events;
      }
      // Sudden death: both fighters critical, next hit wins the round.
      if (!match.suddenDeath && a.hp <= Cfg.SUDDEN_DEATH_HP && b.hp <= Cfg.SUDDEN_DEATH_HP && a.hp > 0 && b.hp > 0) {
        match.suddenDeath = true;
        match.message = 'SUDDEN DEATH';
        events.push({ type: 'sudden' });
      }
      if (a.hp <= 0 || b.hp <= 0) {
        finishRound(match, a, b);
      }
      return events;
    }
    if (match.phase === 'roundEnd') {
      if (match.phaseFrames >= 150) {
        if (match.winner) {
          match.phase = 'matchEnd';
          match.phaseFrames = 0;
        } else {
          match.round++;
          startRound(match, a, b);
        }
      }
      return events;
    }
    return events;
  }

  function endRoundOnTime(match, a, b) {
    if (a.hp === b.hp) {
      // A tied timer means sudden death, not a draw: first hit wins.
      match.suddenDeath = true;
      match.message = 'SUDDEN DEATH — NEXT HIT WINS';
      return;
    }
    var w = a.hp > b.hp ? a : b;
    var l = a.hp > b.hp ? b : a;
    awardRound(match, w, l);
  }

  function finishRound(match, a, b) {
    var w = a.hp > 0 ? a : b;
    var l = a.hp > 0 ? b : a;
    if (a.hp <= 0 && b.hp <= 0) {
      // Double KO: the round goes to nobody, replay it.
      match.roundWinner = null;
      match.message = 'DOUBLE KO — ROUND REPLAYED';
      match.phase = 'roundEnd';
      match.phaseFrames = 0;
      l.state = 'ko'; w.state = 'ko';
      return;
    }
    awardRound(match, w, l);
  }

  function awardRound(match, w, l) {
    w.wins++;
    l.state = 'ko';
    l.stateFrames = 0;
    match.roundWinner = w;
    match.phase = 'roundEnd';
    match.phaseFrames = 0;
    if (w.wins >= Cfg.ROUNDS_TO_WIN) {
      match.winner = w;
      match.message = w.spec.name.toUpperCase() + ' WINS THE MATCH';
    } else {
      match.message = w.spec.name.toUpperCase() + ' TAKES ROUND ' + match.round;
    }
  }

  window.EmberCombat = {
    boxesOverlap: boxesOverlap,
    scaledDamage: scaledDamage,
    resolveHits: resolveHits,
    hitstopFrames: hitstopFrames,
    makeMatch: makeMatch,
    startRound: startRound,
    stepMatch: stepMatch
  };
})();
