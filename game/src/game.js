// Ember Clash — the main loop.
// Owns the canvas, the game states (start, fight, KO), the 60 fps loop,
// hitstop freezes, hit sparks, and the screenshot poses (?shot=start,
// ?shot=fight, ?shot=ko) the maker uses to photograph the game.

(function () {
  'use strict';

  var Cfg = window.EmberConfig;
  var Input = window.EmberInput;
  var Fighters = window.EmberFighters;
  var Combat = window.EmberCombat;
  var Render = window.EmberRender;
  var Audio = window.EmberAudio;

  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  canvas.width = Cfg.W;
  canvas.height = Cfg.H;

  var kira = Fighters.makeFighter(Cfg.KIRA, 420, 1);
  var bram = Fighters.makeFighter(Cfg.BRAM, 860, -1);
  var match = Combat.makeMatch();
  var state = 'start'; // 'start' | 'fight' | 'ko'
  var sparks = [];
  var mouse = { x: -1, y: -1 };
  var frame = 0;
  var lastRoundStartAt = 0;

  var params = new URLSearchParams(window.location.search);
  var shot = params.get('shot');
  // While posing for a screenshot the fight holds still mid-swing, so the
  // photograph catches the clash instead of the frames after it.
  var poseFrozen = false;

  function addSparks(x, y, block) {
    sparks.push({
      x: x, y: y, block: block,
      angle: Math.random() * Math.PI * 2,
      life: 14, maxLife: 14
    });
  }

  function stepSparks() {
    for (var i = sparks.length - 1; i >= 0; i--) {
      sparks[i].life--;
      if (sparks[i].life <= 0) sparks.splice(i, 1);
    }
  }

  function faceEachOther() {
    kira.facing = kira.x < bram.x ? 1 : -1;
    bram.facing = bram.x < kira.x ? 1 : -1;
  }

  function beginMatch() {
    kira.wins = 0;
    bram.wins = 0;
    match = Combat.makeMatch();
    Combat.startRound(match, kira, bram);
    state = 'fight';
    Audio.ensureCtx();
    Audio.startMusic();
    Audio.playRound();
    lastRoundStartAt = frame;
  }

  function toStartScreen() {
    state = 'start';
    Audio.stopMusic();
    kira.wins = 0;
    bram.wins = 0;
    match = Combat.makeMatch();
    Fighters.resetForRound(kira, 420, 1);
    Fighters.resetForRound(bram, 860, -1);
  }

  function fightStep() {
    var now = performance.now() / 1000;
    faceEachOther();

    var a1 = Input.axisHeld(Input.P1_KEYS);
    var a2 = Input.axisHeld(Input.P2_KEYS);
    var atk1 = Input.bufferedAttacks(Input.P1_KEYS, now);
    var atk2 = Input.bufferedAttacks(Input.P2_KEYS, now);
    var jump1 = Input.jumpPressed(Input.P1_KEYS, now);
    var jump2 = Input.jumpPressed(Input.P2_KEYS, now);

    var frozen = match.hitstopLeft > 0;
    Fighters.stepFighter(kira, a1, atk1, jump1, frozen);
    Fighters.stepFighter(bram, a2, atk2, jump2, frozen);
    Fighters.separateBodies(kira, bram);

    var events = [];
    if (!frozen && match.phase === 'fight') {
      events = Combat.resolveHits(kira, bram);
    }
    for (var i = 0; i < events.length; i++) {
      var ev = events[i];
      addSparks(ev.x, ev.y, ev.type === 'block');
      match.hitstopLeft = Combat.hitstopFrames(ev);
      if (ev.type === 'hit') Audio.playHit(ev.attacker.move.name !== 'light');
      else Audio.playBlock();
    }

    var flow = Combat.stepMatch(match, kira, bram);
    for (var j = 0; j < flow.length; j++) {
      if (flow[j].type === 'sudden') Audio.playSudden();
    }
    if (match.phase === 'roundEnd' && match.phaseFrames === 1) Audio.playKo();
    if (match.phase === 'matchEnd' && match.phaseFrames === 1) {
      state = 'ko';
      Audio.stopMusic();
    }
    if (match.phase === 'intro' && match.phaseFrames === 90) Audio.playRound();
    stepSparks();
  }

  function draw() {
    var t = performance.now();
    Render.drawSky(ctx, t);
    Render.drawEmbers(ctx, t);
    if (state === 'start') {
      Render.drawFighter(ctx, kira, t);
      Render.drawFighter(ctx, bram, t);
      var startBtns = Render.drawStart(ctx, mouse.x, mouse.y);
      window.__emberButtons = startBtns;
    } else if (state === 'ko') {
      Render.drawFighter(ctx, kira, t);
      Render.drawFighter(ctx, bram, t);
      Render.drawHud(ctx, kira, bram, match);
      var koBtns = Render.drawKo(ctx, match, kira, bram, mouse.x, mouse.y);
      window.__emberButtons = koBtns;
    } else {
      Render.drawFighter(ctx, kira, t);
      Render.drawFighter(ctx, bram, t);
      Render.drawSparks(ctx, sparks);
      Render.drawHud(ctx, kira, bram, match);
      if (match.phase === 'intro' || match.phaseFrames < 50) {
        Render.drawBanner(ctx, match.message);
      } else if (match.phase === 'roundEnd') {
        Render.drawBanner(ctx, match.message);
      }
    }
  }

  function loop() {
    frame++;
    if (state === 'fight' && !poseFrozen) fightStep();
    draw();
    requestAnimationFrame(loop);
  }

  // Mouse: Start and Rematch buttons.
  Input.onClick(function (x, y) {
    mouse.x = x;
    mouse.y = y;
    var b = window.__emberButtons;
    if (!b) return;
    if (state === 'start' && b.start &&
        x >= b.start.x && x <= b.start.x + b.start.w &&
        y >= b.start.y && y <= b.start.y + b.start.h) {
      beginMatch();
    } else if (state === 'ko' && b.rematch &&
        x >= b.rematch.x && x <= b.rematch.x + b.rematch.w &&
        y >= b.rematch.y && y <= b.rematch.y + b.rematch.h) {
      beginMatch();
    }
  });

  canvas.addEventListener('mousemove', function (e) {
    var r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
  });

  // Any key starts the fight from the start or KO screen.
  window.addEventListener('keydown', function () {
    if (state === 'start' || state === 'ko') beginMatch();
  });

  // Screenshot poses, driven by the game's own code: the maker photographs
  // the game by asking it to pose. ?shot=fight puts both fighters mid-swing
  // with sparks flying; ?shot=ko ends the match on a knockout.
  function applyShot() {
    if (!shot) return;
    // A screenshot is a photograph of the game alone: hide the page chrome
    // and let the canvas fill the 1280x720 frame.
    var h1 = document.querySelector('h1');
    var foot = document.querySelector('p');
    if (h1) h1.style.display = 'none';
    if (foot) foot.style.display = 'none';
    canvas.style.width = '1280px';
    canvas.style.height = '720px';
    canvas.style.maxWidth = 'none';
    canvas.style.maxHeight = 'none';
    document.body.style.justifyContent = 'flex-start';
    if (shot === 'start') {
      toStartScreen();
    } else if (shot === 'fight') {
      beginMatch();
      match.phase = 'fight';
      match.phaseFrames = 100;
      match.timerFrames = 47 * 60;
      kira.x = 560; bram.x = 700;
      kira.hp = 78; bram.hp = 64;
      kira.combo = 4; kira.comboTimer = 80;
      Fighters.startAttack(kira, 'heavy');
      kira.moveFrame = kira.move.startup;
      kira.movePhase = 'active';
      Fighters.startAttack(bram, 'light');
      bram.moveFrame = bram.move.startup;
      bram.movePhase = 'active';
      addSparks(640, 500, false);
      addSparks(620, 480, false);
      poseFrozen = true;
    } else if (shot === 'ko') {
      beginMatch();
      match.phase = 'matchEnd';
      match.phaseFrames = 2;
      kira.wins = 2; bram.wins = 1;
      kira.hp = 34; bram.hp = 0;
      bram.state = 'ko';
      match.timerFrames = 0;
      match.winner = kira;
      match.roundWinner = kira;
      match.message = 'KIRA WINS THE MATCH';
      state = 'ko';
      Audio.stopMusic();
    }
  }

  // Small read-only hook for the maker's own play-tests: lets a test read
  // the live state without touching the game.
  window.__emberClash = {
    state: function () { return state; },
    phase: function () { return match.phase; },
    hp: function () { return { kira: kira.hp, bram: bram.hp }; },
    wins: function () { return { kira: kira.wins, bram: bram.wins }; },
    timer: function () { return Math.ceil(match.timerFrames / 60); },
    suddenDeath: function () { return match.suddenDeath; },
    start: beginMatch
  };

  Input.attach(canvas);
  applyShot();
  requestAnimationFrame(loop);
})();
