// Synthesised sound only: radial engine, wind, chimes, thumps. No audio files.
export function createSound() {
  let ctx = null, engineOsc = null, engineGain = null, windGain = null, muted = false;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engineOsc = ctx.createOscillator(); engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 62;
      const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
      engineGain = ctx.createGain(); engineGain.gain.value = 0;
      engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
      engineOsc.start();
      const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
      const band = ctx.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 700;
      windGain = ctx.createGain(); windGain.gain.value = 0;
      noise.connect(band).connect(windGain).connect(ctx.destination);
      noise.start();
      return true;
    } catch { return false; }
  }
  function tone(freq, dur, type = 'sine', vol = 0.16, slide = 0) {
    if (!ensure() || muted) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
  }
  return {
    unlock: ensure,
    toggleMute() { muted = !muted; if (engineGain) engineGain.gain.value = 0; return muted; },
    get muted() { return muted; },
    engine(throttle, speed, flying) {
      if (!ctx || muted) return;
      const t = ctx.currentTime;
      engineOsc.frequency.setTargetAtTime(48 + throttle * 74 + speed * 0.22, t, 0.08);
      engineGain.gain.setTargetAtTime(flying ? 0.028 + throttle * 0.045 : 0, t, 0.1);
      windGain.gain.setTargetAtTime(flying ? Math.min(0.05, speed / 2400) : 0, t, 0.15);
    },
    ring(centre) { tone(centre ? 1180 : 880, 0.28, 'sine', 0.18); if (centre) setTimeout(() => tone(1560, 0.34, 'sine', 0.16), 90); },
    drop() { tone(520, 0.4, 'triangle', 0.14, -320); },
    delivered() { tone(740, 0.22); setTimeout(() => tone(990, 0.3), 110); },
    thump() { tone(74, 0.4, 'sine', 0.3, -30); },
    alarm() { tone(1240, 0.16, 'square', 0.07); },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.42, 'triangle', 0.18), i * 140)); },
  };
}
