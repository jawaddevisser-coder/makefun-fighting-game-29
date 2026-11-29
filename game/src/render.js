// Ember Clash — everything the player sees.
// The dusk-forest stage, the two fighters drawn as canvas vector art
// (a lithe orange fox, a broad dark bear), the HUD, hit sparks, drifting
// embers, and the start / round / KO screens. No images are loaded: every
// pixel comes from these drawing calls.

(function () {
  'use strict';

  var Cfg = window.EmberConfig;

  // ---- stage ------------------------------------------------------------

  var embers = [];
  for (var i = 0; i < 42; i++) {
    embers.push({
      x: Math.random() * Cfg.W, y: Math.random() * Cfg.H,
      r: 1 + Math.random() * 2.6, speed: 0.25 + Math.random() * 0.7,
      drift: (Math.random() - 0.5) * 0.4, phase: Math.random() * Math.PI * 2
    });
  }

  function drawSky(ctx, t) {
    var g = ctx.createLinearGradient(0, 0, 0, Cfg.GROUND_Y);
    g.addColorStop(0, Cfg.STAGE.skyTop);
    g.addColorStop(0.55, Cfg.STAGE.skyMid);
    g.addColorStop(1, Cfg.STAGE.skyLow);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, Cfg.W, Cfg.GROUND_Y);
    // Low sun.
    var sg = ctx.createRadialGradient(1000, 210, 8, 1000, 210, 130);
    sg.addColorStop(0, 'rgba(255, 190, 90, 0.95)');
    sg.addColorStop(0.35, 'rgba(255, 150, 60, 0.45)');
    sg.addColorStop(1, 'rgba(255, 150, 60, 0)');
    ctx.fillStyle = sg;
    ctx.fillRect(840, 60, 320, 300);
    ctx.fillStyle = Cfg.STAGE.sun;
    ctx.beginPath();
    ctx.arc(1000, 210, 46, 0, Math.PI * 2);
    ctx.fill();
    // Far and near tree lines.
    drawTreeLine(ctx, 300, Cfg.STAGE.hillFar, 90, 26);
    drawTreeLine(ctx, 430, Cfg.STAGE.hillNear, 130, 34);
    // Ground.
    ctx.fillStyle = Cfg.STAGE.ground;
    ctx.fillRect(0, Cfg.GROUND_Y, Cfg.W, Cfg.H - Cfg.GROUND_Y);
    ctx.fillStyle = Cfg.STAGE.groundTop;
    ctx.fillRect(0, Cfg.GROUND_Y, Cfg.W, 8);
    ctx.fillStyle = 'rgba(255, 179, 71, 0.10)';
    ctx.fillRect(0, Cfg.GROUND_Y + 8, Cfg.W, 3);
  }

  function drawTreeLine(ctx, baseY, color, treeH, gap) {
    ctx.fillStyle = color;
    for (var x = -20; x < Cfg.W + 20; x += gap) {
      var h = treeH * (0.7 + 0.6 * Math.abs(Math.sin(x * 0.37)));
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.lineTo(x + gap / 2, baseY - h);
      ctx.lineTo(x + gap, baseY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillRect(0, baseY - 2, Cfg.W, 4);
  }

  function drawEmbers(ctx, t) {
    for (var i = 0; i < embers.length; i++) {
      var e = embers[i];
      e.y -= e.speed;
      e.x += e.drift + Math.sin(t / 900 + e.phase) * 0.25;
      if (e.y < -8) { e.y = Cfg.H + 8; e.x = Math.random() * Cfg.W; }
      if (e.x < -8) e.x = Cfg.W + 8;
      if (e.x > Cfg.W + 8) e.x = -8;
      var tw = 0.45 + 0.45 * Math.sin(t / 260 + e.phase);
      ctx.fillStyle = 'rgba(255, 179, 71, ' + tw.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---- fighters ---------------------------------------------------------

  function drawFighter(ctx, f, t) {
    var spec = f.spec;
    var h = f.state === 'crouch' || f.state === 'block' ? spec.crouchHeight : spec.height;
    var flash = f.flash > 0;
    ctx.save();
    ctx.translate(f.x, f.y);
    if (f.state === 'ko') {
      // A knocked-out fighter lies flat on the ground.
      ctx.rotate(-f.facing * Math.PI * 0.46);
      ctx.translate(0, -10);
    }
    ctx.scale(f.facing, 1);
    // Soft shadow.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 4, spec.width * 0.62, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    if (spec.id === 'kira') drawFox(ctx, f, h, t, flash);
    else drawBear(ctx, f, h, t, flash);
    ctx.restore();
  }

  function limbSwing(f, t) {
    if (f.state === 'walk') return Math.sin(f.walkCycle) * 10;
    return 0;
  }

  function drawFox(ctx, f, h, t, flash) {
    var s = f.spec;
    var swing = limbSwing(f, t);
    var crouch = f.state === 'crouch' || f.state === 'block' ? 1 : 0;
    var body = flash ? '#ffffff' : s.body;
    var belly = flash ? '#ffffff' : s.belly;
    var dark = flash ? '#ffffff' : s.dark;
    var accent = flash ? '#ffffff' : s.accent;

    // Tail: a big flame-tipped plume behind the fox.
    ctx.fillStyle = flash ? '#ffffff' : s.dark;
    ctx.beginPath();
    ctx.moveTo(-14, -h * 0.42);
    ctx.quadraticCurveTo(-52, -h * 0.55 + Math.sin(t / 300) * 5, -58, -h * 0.18);
    ctx.quadraticCurveTo(-46, -h * 0.08, -16, -h * 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(-46, -h * 0.42);
    ctx.quadraticCurveTo(-60, -h * 0.5, -58, -h * 0.18);
    ctx.quadraticCurveTo(-52, -h * 0.3, -42, -h * 0.32);
    ctx.closePath();
    ctx.fill();

    // Back leg, front leg.
    ctx.fillStyle = dark;
    ctx.fillRect(-16, -34 + swing * 0.3, 12, 34);
    ctx.fillStyle = body;
    ctx.fillRect(6, -34 - swing * 0.3, 12, 34);

    // Body.
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.52, 26, h * 0.34, -0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = belly;
    ctx.beginPath();
    ctx.ellipse(10, -h * 0.48, 14, h * 0.22, -0.12, 0, Math.PI * 2);
    ctx.fill();

    // Head with pointed ears.
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(8, -h + 6);
    ctx.lineTo(16, -h - 22);
    ctx.lineTo(28, -h + 2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(28, -h + 2);
    ctx.lineTo(38, -h - 20);
    ctx.lineTo(46, -h - 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(16, -h - 14);
    ctx.lineTo(18, -h - 4);
    ctx.lineTo(24, -h - 8);
    ctx.closePath();
    ctx.fill();
    // Snout and eye.
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(28, -h * 0.86, 22, 13, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = belly;
    ctx.beginPath();
    ctx.ellipse(34, -h * 0.84, 12, 7, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a0d08';
    ctx.beginPath();
    ctx.arc(48, -h * 0.86, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(30, -h * 0.94, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a0d08';
    ctx.beginPath();
    ctx.arc(31, -h * 0.94, 2.2, 0, Math.PI * 2);
    ctx.fill();

    drawArm(ctx, f, s, h, swing, flash);
    if (crouch) {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(-26, -h * 0.2, 52, 6);
    }
  }

  function drawBear(ctx, f, h, t, flash) {
    var s = f.spec;
    var swing = limbSwing(f, t);
    var body = flash ? '#ffffff' : s.body;
    var belly = flash ? '#ffffff' : s.belly;
    var dark = flash ? '#ffffff' : s.dark;
    var accent = flash ? '#ffffff' : s.accent;

    // Legs: thick columns.
    ctx.fillStyle = dark;
    ctx.fillRect(-24, -40 + swing * 0.3, 20, 40);
    ctx.fillRect(6, -40 - swing * 0.3, 20, 40);
    // Massive torso.
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.5, 40, h * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = belly;
    ctx.beginPath();
    ctx.ellipse(8, -h * 0.46, 24, h * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    // Ember cracks across the chest.
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-8, -h * 0.62);
    ctx.lineTo(2, -h * 0.52);
    ctx.lineTo(-4, -h * 0.42);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(14, -h * 0.66);
    ctx.lineTo(20, -h * 0.54);
    ctx.stroke();
    // Round ears.
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(2, -h + 4, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(34, -h + 4, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = belly;
    ctx.beginPath();
    ctx.arc(2, -h + 4, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(34, -h + 4, 4.5, 0, Math.PI * 2);
    ctx.fill();
    // Head and muzzle.
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(18, -h * 0.88, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = belly;
    ctx.beginPath();
    ctx.ellipse(34, -h * 0.82, 16, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#120b08';
    ctx.beginPath();
    ctx.arc(48, -h * 0.83, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(24, -h * 0.94, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#120b08';
    ctx.beginPath();
    ctx.arc(25, -h * 0.94, 2.6, 0, Math.PI * 2);
    ctx.fill();
    // Heavy brow.
    ctx.strokeStyle = dark;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(12, -h * 0.99);
    ctx.lineTo(34, -h * 0.97);
    ctx.stroke();

    drawArm(ctx, f, s, h, swing, flash);
  }

  // The striking arm: tucked while idle, thrust forward through a swing.
  function drawArm(ctx, f, s, h, swing, flash) {
    var body = flash ? '#ffffff' : s.body;
    var dark = flash ? '#ffffff' : s.dark;
    var accent = flash ? '#ffffff' : s.accent;
    var reach = 0;
    var armY = -h * 0.58;
    if (f.state === 'attack' && f.move) {
      var prog = f.moveFrame / (f.move.startup + f.move.active);
      reach = Math.min(1, prog * 1.6) * f.move.reach * 0.62;
      armY = -f.move.height + 18;
    } else if (f.state === 'block' || f.state === 'crouch') {
      reach = 6;
      armY = -h * 0.5;
    }
    ctx.strokeStyle = body;
    ctx.lineCap = 'round';
    ctx.lineWidth = f.spec.id === 'bram' ? 17 : 12;
    ctx.beginPath();
    ctx.moveTo(10, armY);
    ctx.lineTo(18 + reach, armY + 4);
    ctx.stroke();
    // Fist / claw.
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(20 + reach, armY + 4, f.spec.id === 'bram' ? 11 : 8, 0, Math.PI * 2);
    ctx.fill();
    if (f.state === 'attack' && f.move && f.move.name === 'special') {
      // Specials trail fire.
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(20 + reach, armY + 4, 14 + Math.sin(Date.now() / 60) * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      ctx.arc(20 + reach, armY + 4, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---- effects ----------------------------------------------------------

  function drawSparks(ctx, sparks) {
    for (var i = 0; i < sparks.length; i++) {
      var s = sparks[i];
      var a = Math.max(0, s.life / s.maxLife);
      ctx.strokeStyle = s.block ? 'rgba(140, 200, 255, ' + a + ')'
        : 'rgba(255, ' + Math.floor(140 + 100 * a) + ', 40, ' + a + ')';
      ctx.lineWidth = 3;
      for (var k = 0; k < 6; k++) {
        var ang = s.angle + k * Math.PI / 3;
        var r1 = 4 + (1 - a) * 16;
        var r2 = r1 + 14 * a;
        ctx.beginPath();
        ctx.moveTo(s.x + Math.cos(ang) * r1, s.y + Math.sin(ang) * r1);
        ctx.lineTo(s.x + Math.cos(ang) * r2, s.y + Math.sin(ang) * r2);
        ctx.stroke();
      }
    }
  }

  // ---- HUD --------------------------------------------------------------

  function healthBar(ctx, x, y, w, hp, maxHp, flip, name, color) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(x - 3, y - 3, w + 6, 30);
    ctx.fillStyle = '#2a1210';
    ctx.fillRect(x, y, w, 24);
    var frac = Math.max(0, hp / maxHp);
    var bw = w * frac;
    var g = ctx.createLinearGradient(x, y, x + w, y);
    if (flip) {
      g.addColorStop(0, '#ff2e2e');
      g.addColorStop(1, '#ffb347');
    } else {
      g.addColorStop(0, '#ffb347');
      g.addColorStop(1, '#ff2e2e');
    }
    ctx.fillStyle = g;
    if (flip) ctx.fillRect(x + w - bw, y, bw, 24);
    else ctx.fillRect(x, y, bw, 24);
    ctx.fillStyle = hp <= 12 ? '#ff5a5a' : '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = flip ? 'right' : 'left';
    ctx.fillText(name.toUpperCase(), flip ? x + w : x, y + 48);
    // Chip flash when low.
    if (hp <= 12 && Math.floor(Date.now() / 250) % 2 === 0) {
      ctx.strokeStyle = '#ff5a5a';
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 3, y - 3, w + 6, 30);
    }
  }

  function roundPips(ctx, cx, y, wins, needed) {
    for (var i = 0; i < needed; i++) {
      ctx.fillStyle = i < wins ? '#ffb347' : 'rgba(255, 255, 255, 0.25)';
      ctx.beginPath();
      ctx.arc(cx + (i - (needed - 1) / 2) * 26, y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#00000088';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  function drawHud(ctx, a, b, match) {
    healthBar(ctx, 40, 28, 480, a.hp, a.spec.maxHp, false, 'Kira · P1', a.spec.body);
    healthBar(ctx, 760, 28, 480, b.hp, b.spec.maxHp, true, 'Bram · P2', b.spec.body);
    roundPips(ctx, 560, 40, a.wins, Cfg.ROUNDS_TO_WIN);
    roundPips(ctx, 720, 40, b.wins, Cfg.ROUNDS_TO_WIN);
    // Timer.
    var secs = Math.max(0, Math.ceil(match.timerFrames / 60));
    ctx.fillStyle = match.suddenDeath ? '#ff5a5a' : '#ffffff';
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(match.suddenDeath ? '!!' : String(secs), 640, 66);
    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText('ROUND ' + match.round, 640, 88);
    // Combo counters.
    if (a.combo >= 2) drawCombo(ctx, 60, 150, a.combo, false);
    if (b.combo >= 2) drawCombo(ctx, 1220, 150, b.combo, true);
    // Sudden death banner.
    if (match.suddenDeath && match.phase === 'fight') {
      ctx.fillStyle = '#ff2e2e';
      ctx.font = 'bold 30px sans-serif';
      ctx.fillText('SUDDEN DEATH — NEXT HIT WINS', 640, 140);
    }
  }

  function drawCombo(ctx, x, y, count, right) {
    ctx.textAlign = right ? 'right' : 'left';
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(count + ' HITS', x, y);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('COMBO', x, y + 22);
  }

  function centerText(ctx, text, y, size, color, stroke, x) {
    ctx.font = 'bold ' + size + 'px sans-serif';
    ctx.textAlign = 'center';
    var cx = x === undefined ? 640 : x;
    if (stroke) {
      ctx.lineWidth = 8;
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.65)';
      ctx.strokeText(text, cx, y);
    }
    ctx.fillStyle = color;
    ctx.fillText(text, cx, y);
  }

  function button(ctx, x, y, w, h, label, hover) {
    ctx.fillStyle = hover ? '#ff8c2e' : '#ff7a1a';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#1a0d08';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + w / 2, y + h / 2 + 9);
    return { x: x, y: y, w: w, h: h };
  }

  function drawStart(ctx, mx, my) {
    ctx.fillStyle = 'rgba(20, 8, 24, 0.55)';
    ctx.fillRect(0, 0, Cfg.W, Cfg.H);
    centerText(ctx, 'EMBER CLASH', 170, 92, '#ffb347', true);
    centerText(ctx, 'KIRA THE EMBER FOX  vs  BRAM THE COAL BEAR', 220, 28, '#ffffff', false);
    centerText(ctx, 'Best of 3 rounds · First to 2 round wins takes the match', 258, 20, '#ffd9a0', false);
    // Versus portraits.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(300, 300, 260, 150);
    ctx.fillRect(720, 300, 260, 150);
    centerText(ctx, 'KIRA', 330, 30, '#ff7a1a', false, 430);
    centerText(ctx, 'Fast · Long reach · Light hits', 420, 18, '#ffd9a0', false, 430);
    centerText(ctx, 'BRAM', 330, 30, '#ff8a6a', false, 850);
    centerText(ctx, 'Slow · Heavy hits · Long reach', 420, 18, '#ffd9a0', false, 850);
    centerText(ctx, 'VS', 380, 56, '#ff2e2e', true);
    var hover = mx >= 490 && mx <= 790 && my >= 490 && my <= 550;
    var btn = button(ctx, 490, 490, 300, 60, 'START FIGHT', hover);
    centerText(ctx, 'P1: A/D move · W jump · S block · F/G/H attack', 590, 19, '#ffffff', false);
    centerText(ctx, 'P2: Arrows move · Up jump · Down block · K/L// attack', 620, 19, '#ffffff', false);
    centerText(ctx, 'Click START or press any key', 660, 17, '#ffd9a0', false);
    return { start: btn };
  }

  function drawKo(ctx, match, a, b, mx, my) {
    ctx.fillStyle = 'rgba(20, 8, 24, 0.6)';
    ctx.fillRect(0, 0, Cfg.W, Cfg.H);
    var w = match.winner;
    centerText(ctx, 'K.O.!', 180, 110, '#ff2e2e', true);
    centerText(ctx, (w ? w.spec.name.toUpperCase() : 'DRAW') + ' WINS THE MATCH', 250, 48, '#ffb347', true);
    centerText(ctx, w ? w.spec.name + ' ' + w.spec.title + ' takes the ember crown.' : '', 300, 22, '#ffffff', false);
    centerText(ctx, 'Rounds: Kira ' + a.wins + ' — ' + b.wins + ' Bram', 340, 22, '#ffd9a0', false);
    var hover = mx >= 490 && mx <= 790 && my >= 460 && my <= 520;
    var btn = button(ctx, 490, 460, 300, 60, 'REMATCH', hover);
    centerText(ctx, 'Click REMATCH or press any key to fight again', 560, 18, '#ffffff', false);
    return { rematch: btn };
  }

  function drawBanner(ctx, text) {
    centerText(ctx, text, 330, 64, '#ffb347', true);
  }

  window.EmberRender = {
    drawSky: drawSky,
    drawEmbers: drawEmbers,
    drawFighter: drawFighter,
    drawSparks: drawSparks,
    drawHud: drawHud,
    drawStart: drawStart,
    drawKo: drawKo,
    drawBanner: drawBanner,
    button: button,
    centerText: centerText
  };
})();
