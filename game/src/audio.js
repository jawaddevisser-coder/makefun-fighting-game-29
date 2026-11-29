// Ember Clash — procedural sound.
// Every sound is synthesized with WebAudio: no audio files, no network.
// A short thump for hits, a metallic tick for blocks, a deep boom for
// knockouts, and a quiet pentatonic loop underneath the fight.

(function () {
  'use strict';

  var ctx = null;
  var musicTimer = null;
  var musicOn = false;
  var step = 0;

  // A minor pentatonic walk over a low drone: calm enough to fight over.
  var MELODY = [220, 261.63, 293.66, 329.63, 392, 440, 392, 329.63,
                293.66, 261.63, 220, 196, 220, 261.63, 293.66, 329.63];
  var BASS = [110, 110, 130.81, 98];

  function ensureCtx() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    var c = ensureCtx();
    if (!c) return;
    var t = c.currentTime;
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noiseBurst(dur, vol, lowFreq) {
    var c = ensureCtx();
    if (!c) return;
    var t = c.currentTime;
    var len = Math.max(1, Math.floor(c.sampleRate * dur));
    var buf = c.createBuffer(1, len, c.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = c.createBufferSource();
    src.buffer = buf;
    var filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowFreq;
    var gain = c.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(t);
  }

  function playHit(heavy) {
    noiseBurst(0.09, heavy ? 0.5 : 0.35, heavy ? 900 : 1400);
    tone(heavy ? 110 : 160, 0.12, 'sine', 0.5, 55);
  }

  function playBlock() {
    tone(880, 0.05, 'square', 0.12);
    tone(1320, 0.04, 'square', 0.08);
  }

  function playJump() {
    tone(300, 0.12, 'sine', 0.12, 520);
  }

  function playKo() {
    noiseBurst(0.5, 0.6, 500);
    tone(90, 0.6, 'sine', 0.6, 35);
    tone(180, 0.35, 'triangle', 0.3, 60);
  }

  function playRound() {
    tone(523.25, 0.1, 'triangle', 0.25);
    setTimeout(function () { tone(659.25, 0.1, 'triangle', 0.25); }, 110);
    setTimeout(function () { tone(783.99, 0.22, 'triangle', 0.3); }, 220);
  }

  function playSudden() {
    tone(440, 0.15, 'sawtooth', 0.15, 880);
    tone(466, 0.15, 'sawtooth', 0.15, 932);
  }

  function musicStep() {
    if (!musicOn) return;
    var bar = Math.floor(step / 4) % BASS.length;
    if (step % 4 === 0) tone(BASS[bar], 0.9, 'sine', 0.10);
    tone(MELODY[step % MELODY.length], 0.28, 'triangle', 0.07);
    step++;
  }

  function startMusic() {
    ensureCtx();
    if (musicOn) return;
    musicOn = true;
    step = 0;
    musicTimer = setInterval(musicStep, 300);
  }

  function stopMusic() {
    musicOn = false;
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  }

  window.EmberAudio = {
    ensureCtx: ensureCtx,
    playHit: playHit,
    playBlock: playBlock,
    playJump: playJump,
    playKo: playKo,
    playRound: playRound,
    playSudden: playSudden,
    startMusic: startMusic,
    stopMusic: stopMusic
  };
})();
