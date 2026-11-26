// Procedural Web Audio API sound effects
class SoundEngine {
  constructor() {
    this.ctx = null;
  }

  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playTone(freq, duration, type = 'sine', volume = 0.12, endFreq = null) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playNoise(duration, volume = 0.08, filterFreq = 800) {
    if (!this.ctx) return;
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;

    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);
  }

  footstep(onWood = false) {
    if (onWood) {
      this.playTone(130 + Math.random() * 35, 0.07, 'triangle', 0.09, 70);
    } else {
      this.playNoise(0.06, 0.05, 450 + Math.random() * 150);
    }
  }

  woodCreak() {
    this.playTone(190 + Math.random() * 40, 0.35, 'sawtooth', 0.06, 95);
  }

  woodSnap() {
    this.playNoise(0.22, 0.22, 1200);
    this.playTone(160, 0.18, 'square', 0.14, 45);
  }

  build() {
    this.playTone(220, 0.09, 'triangle', 0.15, 110);
    setTimeout(() => this.playTone(280, 0.08, 'triangle', 0.12, 140), 90);
  }

  pickup() {
    this.playTone(520, 0.08, 'sine', 0.1, 780);
  }

  eat() {
    this.playNoise(0.12, 0.09, 1400);
    setTimeout(() => this.playNoise(0.1, 0.08, 1200), 140);
  }

  drink() {
    this.playTone(340, 0.12, 'sine', 0.1, 520);
    setTimeout(() => this.playTone(400, 0.12, 'sine', 0.09, 600), 130);
  }

  swing() {
    this.playNoise(0.14, 0.1, 900);
  }

  hit() {
    this.playTone(110, 0.12, 'sawtooth', 0.16, 45);
    this.playNoise(0.1, 0.12, 600);
  }

  zombieGroan(distance = 10) {
    const vol = Math.max(0.015, Math.min(0.12, 0.9 / Math.max(4, distance)));
    const base = 75 + Math.random() * 30;
    this.playTone(base, 0.55, 'sawtooth', vol, base * 0.72);
  }

  hurt() {
    this.playTone(140, 0.22, 'sawtooth', 0.2, 55);
  }
}

export const sound = new SoundEngine();
