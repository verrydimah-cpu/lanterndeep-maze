// WebAudio synthesis only — no audio files. A soft flooded-ruin drone,
// footsteps, chimes and fanfares are all oscillators and filtered noise.
// Starts on first user interaction (browser autoplay rules), M mutes.

export class AudioSynth {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambientNodes = null;
  }

  ensureStarted() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    this.startAmbientDrone();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  startAmbientDrone() {
    const ctx = this.ctx;
    const gain = ctx.createGain();
    gain.gain.value = 0.035;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    const oscA = ctx.createOscillator(); oscA.type = 'sine'; oscA.frequency.value = 73.4;  // D2
    const oscB = ctx.createOscillator(); oscB.type = 'sine'; oscB.frequency.value = 110;   // A2
    const oscC = ctx.createOscillator(); oscC.type = 'triangle'; oscC.frequency.value = 146.8;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.016;
    lfo.connect(lfoGain); lfoGain.connect(gain.gain);
    oscA.connect(filter); oscB.connect(filter); oscC.connect(filter);
    filter.connect(gain); gain.connect(this.master);
    oscA.start(); oscB.start(); oscC.start(); lfo.start();
    this.ambientNodes = { gain };
  }

  tone(freq, dur, type = 'sine', volume = 0.16, slideTo = null, delay = 0) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain); gain.connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  noiseBurst(dur, volume, filterFreq, delay = 0) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + delay;
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const source = ctx.createBufferSource(); source.buffer = buffer;
    const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = filterFreq;
    const gain = ctx.createGain(); gain.gain.value = volume;
    source.connect(filter); filter.connect(gain); gain.connect(this.master);
    source.start(t0);
  }

  footstep() { this.noiseBurst(0.07, 0.05, 700 + Math.random() * 300); }
  splash() { this.noiseBurst(0.16, 0.07, 1400); }
  keyPickup() { this.tone(1318, 0.18, 'triangle', 0.14); this.tone(1760, 0.28, 'triangle', 0.12, null, 0.07); }
  gateUnlock() {
    this.noiseBurst(0.12, 0.14, 300);
    this.tone(196, 0.4, 'square', 0.05, 98, 0.05);
    this.tone(587, 0.3, 'triangle', 0.1, null, 0.16);
  }
  starChime() { [1046, 1318, 1568].forEach((f, i) => this.tone(f, 0.35, 'sine', 0.11, null, i * 0.06)); }
  oilGlug() { this.tone(320, 0.22, 'sine', 0.13, 520); this.noiseBurst(0.1, 0.05, 900, 0.05); }
  compassPulse() { this.tone(880, 0.5, 'sine', 0.1, 1320); }
  shadeHit() { this.tone(466, 0.45, 'sawtooth', 0.1, 155); this.noiseBurst(0.25, 0.1, 500); }
  lockedRattle() { this.noiseBurst(0.09, 0.1, 2400); this.noiseBurst(0.09, 0.08, 1900, 0.1); }
  exitFanfare() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.55, 'triangle', 0.14, null, i * 0.11));
    this.tone(1318, 0.9, 'sine', 0.1, null, 0.48);
  }
  lampDies() { this.tone(392, 1.1, 'sine', 0.12, 65); }
  uiClick() { this.tone(740, 0.08, 'triangle', 0.07); }
}
