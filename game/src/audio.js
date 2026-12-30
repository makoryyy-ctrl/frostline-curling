// Frostline Curling — all sound is synthesised with WebAudio: the rumble of a
// sliding stone, brush swishes, granite clacks and little UI chimes. No assets.
'use strict';
window.FC = window.FC || {};

FC.audio = (function () {
  let ctx = null, master = null, muted = false;
  let slideGain = null, slideFilter = null, sweepGain = null;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.55;
    master.connect(ctx.destination);
    // Looping filtered noise = stone rumble; gain/filter follow stone speed.
    const noise = makeNoiseSource();
    slideFilter = ctx.createBiquadFilter();
    slideFilter.type = 'lowpass'; slideFilter.frequency.value = 420;
    slideGain = ctx.createGain(); slideGain.gain.value = 0;
    noise.connect(slideFilter).connect(slideGain).connect(master);
    noise.start();
    // A second, brighter noise loop for sweeping.
    const brush = makeNoiseSource();
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 0.7;
    sweepGain = ctx.createGain(); sweepGain.gain.value = 0;
    brush.connect(bp).connect(sweepGain).connect(master);
    brush.start();
    return true;
  }

  function makeNoiseSource() {
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {           // pinkish noise
      const white = Math.random() * 2 - 1;
      last = last * 0.72 + white * 0.28;
      data[i] = last * 2.4;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    return src;
  }

  function setSlide(speed, sweeping) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const g = FC.clamp(speed / 520, 0, 1) * 0.20;
    slideGain.gain.setTargetAtTime(g, t, 0.08);
    slideFilter.frequency.setTargetAtTime(240 + speed * 1.15, t, 0.08);
    sweepGain.gain.setTargetAtTime(sweeping ? 0.11 : 0, t, 0.05);
  }

  function clack(strength) {
    if (!ensure()) return;
    const t = ctx.currentTime;
    const vol = FC.clamp(strength, 0.05, 1);
    // Granite knock: short pitched body + a click of noise.
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1180 + vol * 500, t);
    osc.frequency.exponentialRampToValueAtTime(620, t + 0.07);
    const og = ctx.createGain();
    og.gain.setValueAtTime(vol * 0.5, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    osc.connect(og).connect(master);
    osc.start(t); osc.stop(t + 0.13);
    const src = makeNoiseSource();
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2600;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(vol * 0.32, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
    src.connect(hp).connect(ng).connect(master);
    src.start(t); src.stop(t + 0.06);
  }

  function tone(freq, when, dur, vol, type) {
    if (!ensure()) return;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    osc.type = type || 'triangle';
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(master);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  return {
    unlock: ensure,
    setSlide,
    clack,
    release() { tone(196, 0, 0.16, 0.16, 'sine'); },
    click() { tone(880, 0, 0.06, 0.10, 'square'); },
    score(good) {
      const base = good ? [523, 659, 784] : [392, 330, 262];
      base.forEach((f, i) => tone(f, i * 0.11, 0.34, 0.16));
    },
    fanfare() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.42, 0.17)); },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.55;
      return muted;
    },
    isMuted() { return muted; },
  };
})();
