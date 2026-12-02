/**
 * Simulador de sonido de motor con MP3 real (/audio/motor.mp3)
 * Basado en el banco de pruebas con caja de 4 marchas, embrague, RPM y filtro dinámico.
 * Parámetros calibrados:
 *   - Ventana de loop: 0.9s - 2.7s
 *   - Pitch Ralentí: 0.75x | Pitch Corte: 3.15x
 */

const GEAR_RATIOS = [
  { gear: 1, downshiftAt: -1,  upshiftAt: 32,  minSpeed: 0,   maxSpeed: 32,  accel: 0.72, dropRpm: 850  },
  { gear: 2, downshiftAt: 22,  upshiftAt: 68,  minSpeed: 22,  maxSpeed: 68,  accel: 0.50, dropRpm: 2800 },
  { gear: 3, downshiftAt: 54,  upshiftAt: 112, minSpeed: 54,  maxSpeed: 112, accel: 0.34, dropRpm: 3400 },
  { gear: 4, downshiftAt: 92,  upshiftAt: 999, minSpeed: 92,  maxSpeed: 160, accel: 0.22, dropRpm: 3900 }
];

const LOOP_START = 0.9;
const LOOP_END = 2.7;
const MIN_PITCH = 0.75;
const MAX_PITCH = 3.15;

export class EngineSound {
  constructor() {
    this.audioCtx = null;
    this.buffer = null;
    this.loading = false;

    this.sampleSource = null;
    this.filterNode = null;
    this.masterGain = null;

    this.engineOn = false;
    this.speedKmh = 0;
    this.rpm = 850;
    this.gear = 1;
    this.shiftTimer = 0;
  }

  _ensureContext() {
    if (!this.audioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.audioCtx = new AudioCtx();
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
  }

  async _ensureBuffer() {
    if (this.buffer || this.loading) return;
    this.loading = true;
    try {
      this._ensureContext();
      const res = await fetch('/audio/motor.mp3');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const arr = await res.arrayBuffer();
      this.buffer = await this.audioCtx.decodeAudioData(arr);
      if (this.engineOn && !this.sampleSource) {
        this._startNodes();
      }
    } catch (err) {
      console.warn('[EngineSound] No se pudo cargar /audio/motor.mp3:', err);
    } finally {
      this.loading = false;
    }
  }

  _startNodes() {
    if (!this.audioCtx || !this.buffer) return;
    this._stopNodes();

    const now = this.audioCtx.currentTime;
    this.filterNode = this.audioCtx.createBiquadFilter();
    this.filterNode.type = 'lowpass';
    this.filterNode.frequency.setValueAtTime(2200, now);

    this.masterGain = this.audioCtx.createGain();
    this.masterGain.gain.setValueAtTime(0.001, now);
    this.masterGain.gain.exponentialRampToValueAtTime(0.55, now + 0.25);

    this.filterNode.connect(this.masterGain);
    this.masterGain.connect(this.audioCtx.destination);

    this.sampleSource = this.audioCtx.createBufferSource();
    this.sampleSource.buffer = this.buffer;
    this.sampleSource.loop = true;
    this.sampleSource.loopStart = Math.min(LOOP_START, Math.max(0, this.buffer.duration - 0.2));
    this.sampleSource.loopEnd = Math.min(LOOP_END, this.buffer.duration);
    this.sampleSource.playbackRate.setValueAtTime(MIN_PITCH, now);

    this.sampleSource.connect(this.filterNode);
    this.sampleSource.start(0, this.sampleSource.loopStart);
  }

  _stopNodes() {
    if (this.sampleSource) {
      try { this.sampleSource.stop(); this.sampleSource.disconnect(); } catch {}
      this.sampleSource = null;
    }
    if (this.filterNode) {
      try { this.filterNode.disconnect(); } catch {}
      this.filterNode = null;
    }
    if (this.masterGain) {
      try { this.masterGain.disconnect(); } catch {}
      this.masterGain = null;
    }
  }

  start() {
    if (this.engineOn) return;
    this.engineOn = true;
    this.speedKmh = 0;
    this.rpm = 850;
    this.gear = 1;
    this.shiftTimer = 0;

    this._ensureContext();
    if (this.buffer) {
      this._startNodes();
    } else {
      this._ensureBuffer();
    }
  }

  stop() {
    if (!this.engineOn) return;
    this.engineOn = false;
    if (this.masterGain && this.audioCtx) {
      const now = this.audioCtx.currentTime;
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.08);
      setTimeout(() => {
        if (!this.engineOn) this._stopNodes();
      }, 260);
    } else {
      this._stopNodes();
    }
  }

  /**
   * Actualiza la simulación de marchas, RPM y pitch en tiempo real.
   * @param {number} dt - Delta time en segundos
   * @param {number} vehicleSpeedMs - Velocidad real del auto en m/s
   * @param {boolean} accelerating - Si el jugador mantiene apretado W / acelerar
   */
  update(dt, vehicleSpeedMs, accelerating) {
    if (!this.engineOn) return;

    const frameScale = Math.min(2.5, dt * 60);
    let currentGearObj = GEAR_RATIOS[this.gear - 1];

    // Sincronizar velocidad en km/h con la velocidad real del auto (escalada al rango 0..145 km/h)
    const targetKmh = Math.min(160, Math.abs(vehicleSpeedMs) * 5.0);
    this.speedKmh += (targetKmh - this.speedKmh) * Math.min(1, dt * 10);

    // Evaluar cambios con histéresis y micro-pausa de embrague (~160ms)
    if (this.shiftTimer > 0) {
      this.shiftTimer = Math.max(0, this.shiftTimer - frameScale);
    } else {
      if (this.speedKmh >= currentGearObj.upshiftAt && this.gear < GEAR_RATIOS.length) {
        this.gear++;
        this.shiftTimer = 10;
        currentGearObj = GEAR_RATIOS[this.gear - 1];
      } else if (this.speedKmh < currentGearObj.downshiftAt && this.gear > 1) {
        this.gear--;
        currentGearObj = GEAR_RATIOS[this.gear - 1];
      }
    }

    // Progreso dentro del cambio actual (0.0 a 1.0)
    const gearSpan = currentGearObj.maxSpeed - currentGearObj.minSpeed;
    const gearProgress = Math.max(0, Math.min(1, (this.speedKmh - currentGearObj.minSpeed) / gearSpan));

    // Calcular RPM objetivo (850 ralentí hasta 6850/7000 corte)
    let targetRpm;
    if (this.speedKmh < 1.5 && !accelerating) {
      targetRpm = 850;
    } else {
      const baseRpm = currentGearObj.dropRpm;
      const maxGearRpm = 6850;
      targetRpm = baseRpm + gearProgress * (maxGearRpm - baseRpm);
      if (this.shiftTimer > 0) {
        targetRpm -= 600;
      } else if (accelerating) {
        targetRpm += 220;
      }
    }
    targetRpm = Math.max(850, Math.min(7000, targetRpm));

    const rpmSmoothing = (this.shiftTimer > 0 ? 0.22 : 0.14) * frameScale;
    this.rpm += (targetRpm - this.rpm) * Math.min(1, rpmSmoothing);

    // Actualizar Web Audio API en tiempo real
    if (this.audioCtx && this.sampleSource && this.filterNode) {
      const now = this.audioCtx.currentTime;
      const rpmNorm = Math.max(0, Math.min(1, (this.rpm - 850) / (7000 - 850)));
      const isUnderLoad = accelerating && this.shiftTimer <= 0;

      const targetRate = MIN_PITCH + Math.pow(rpmNorm, 0.9) * (MAX_PITCH - MIN_PITCH);
      this.sampleSource.playbackRate.setValueAtTime(targetRate, now);

      const targetFreq = isUnderLoad ? (2200 + rpmNorm * 13000) : (1200 + rpmNorm * 5500);
      this.filterNode.frequency.setTargetAtTime(targetFreq, now, 0.06);
    }
  }
}
