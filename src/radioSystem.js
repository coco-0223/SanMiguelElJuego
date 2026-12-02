const R2_BASE_URL = 'https://pub-b8afd0bc425d4e61b947683608034a7b.r2.dev';

// Agregá más estaciones o más canciones en `tracks` a medida que subas .mp3 a Cloudflare R2
export const RADIO_STATIONS = [
  { id: 'off', name: 'Radio Apagada', band: 'OFF', clockOffset: 0, tracks: [] },
  {
    id: 'fm_tribulato',
    name: 'FM 98.5 — Tribulato Hits',
    band: 'FM',
    clockOffset: 0,
    tracks: [
      { title: 'Miami en Tribulato', file: 'Miami en Tribulato.mp3', duration: null },
      { title: 'Siempre en el Andén', file: 'Siempre en el Andén.mp3', duration: null },
      { title: 'Sábado Manija', file: 'Sábado Manija (Estilo Referencia).mp3', duration: null },
      { title: 'Vértigo en el Oeste', file: 'Vértigo en el Oeste.mp3', duration: null },
      { title: 'El Trueno Verde', file: 'El Trueno Verde.mp3', duration: null },
      { title: 'Siempre en el Andén', file: 'Siempre en el Andén.mp3', duration: null }
    ]
  },
  {
    id: 'fm_trueno',
    name: 'FM 101.7 — Trueno Verde FM',
    band: 'FM',
    clockOffset: 215,
    tracks: [
      { title: 'El Trueno Verde', file: 'El Trueno Verde.mp3', duration: null },
      { title: 'Vértigo en el Oeste', file: 'Vértigo en el Oeste.mp3', duration: null },
      { title: 'Miami en Tribulato', file: 'Miami en Tribulato.mp3', duration: null },
      { title: 'Siempre en el Andén', file: 'Siempre en el Andén.mp3', duration: null },
      { title: 'Sábado Manija', file: 'Sábado Manija (Estilo Referencia).mp3', duration: null }
    ]
  }
];

// Cada negocio sintoniza su propia estación (a veces coincide con tu auto, a veces escuchan otra!)
const SHOP_RADIOS = [
  { name: 'Rocío Carnicería', x: 72, z: 13, stationId: 'fm_tribulato', maxDist: 16 },
  { name: 'Kangaroo Gym', x: 194, z: -14, stationId: 'fm_trueno', maxDist: 18 }
];

export class RadioSystem {
  constructor() {
    this.carStationIdx = 1; // Por defecto FM 98.5 al subir al auto
    this.activeStationId = null;
    this.currentTrackIdx = -1;
    this.isPlaying = false;
    this.userInteracted = false;

    this.audio = new Audio();
    this.audio.preload = 'auto';
    this.audio.muted = true;
    this.audio.volume = 0;
    this.currentVol = 0;

    // Precargar en silencio apenas arranca el juego para que esté lista al subir al auto
    const initialStation = this.getCarStation();
    if (initialStation && initialStation.tracks.length) {
      this.activeStationId = initialStation.id;
      this.currentTrackIdx = 0;
      this._seekedThisTune = false;
      this.audio.src = this._getTrackUrl(initialStation.tracks[0].file);
      try { this.audio.load(); } catch {}
    }

    // Al cargar metadatos de un tema, saltar al segundo exacto del reloj global 24/7 (sin trabar el arranque)
    this.audio.addEventListener('canplay', () => {
      const st = this._getStationById(this.activeStationId);
      if (!st || !st.tracks.length) return;
      const tr = st.tracks[this.currentTrackIdx];
      if (tr && !tr.duration && isFinite(this.audio.duration) && this.audio.duration > 1) {
        tr.duration = this.audio.duration;
      }
      if (!this._seekedThisTune && isFinite(this.audio.duration) && this.audio.duration > 5) {
        this._seekedThisTune = true;
        const livePos = ((Date.now() / 1000) + (st.clockOffset || 0)) % this.audio.duration;
        try { this.audio.currentTime = livePos; } catch {}
      }
    });

    // Cuando termina un tema naturalmente, pasar al siguiente y arrancarlo DESDE EL COMIENZO (0:00)
    this.audio.addEventListener('ended', () => {
      const st = this._getStationById(this.activeStationId);
      if (!st || !st.tracks.length) return;
      this.currentTrackIdx = (this.currentTrackIdx + 1) % st.tracks.length;
      this._seekedThisTune = true; // No saltar a la mitad: arrancar desde 0:00!
      this.audio.src = this._getTrackUrl(st.tracks[this.currentTrackIdx].file);
      this.audio.currentTime = 0;
      if (this.userInteracted) this.audio.play().catch(() => {});
    });
  }

  unlock() {
    if (this.userInteracted) return;
    this.userInteracted = true;
    // Arrancar la radio silenciosa (volume=0) en el primer toque para que ya esté cargada e INSTANTÁNEA al subir al auto
    const st = this.getCarStation();
    if (st && st.tracks.length && !this.audio.src) {
      this.activeStationId = st.id;
      this.currentTrackIdx = 0;
      this._seekedThisTune = false;
      this.audio.src = this._getTrackUrl(st.tracks[0].file);
      this.audio.muted = true;
      this.audio.volume = 0;
      this.isPlaying = true;
      this.audio.play().catch(() => {});
    }
  }

  _getStationById(id) {
    return RADIO_STATIONS.find((s) => s.id === id) || null;
  }

  getCarStation() {
    return RADIO_STATIONS[this.carStationIdx] || RADIO_STATIONS[0];
  }

  cycleCarStation() {
    this.unlock();
    this.carStationIdx = (this.carStationIdx + 1) % RADIO_STATIONS.length;
    const st = this.getCarStation();
    if (st.id === 'off') {
      this._stop();
    } else {
      this._tuneStation(st);
    }
    return st;
  }

  _getTrackUrl(file) {
    if (file.startsWith('/') || file.startsWith('http')) return file;
    return `${R2_BASE_URL}/${encodeURIComponent(file)}`;
  }

  _syncToLiveClock(station, forceSwitch = false) {
    if (!station || !station.tracks.length) return;

    // Si hay múltiples temas con duración conocida, calcular qué tema y qué segundo suena ahora
    const knownDurations = station.tracks.map((t) => t.duration || 180);
    const totalDur = knownDurations.reduce((a, b) => a + b, 0);
    const nowSec = ((Date.now() / 1000) + (station.clockOffset || 0)) % totalDur;

    let acc = 0;
    let targetIdx = 0;
    let offsetInTrack = 0;
    for (let i = 0; i < knownDurations.length; i++) {
      if (nowSec < acc + knownDurations[i]) {
        targetIdx = i;
        offsetInTrack = nowSec - acc;
        break;
      }
      acc += knownDurations[i];
    }

    const track = station.tracks[targetIdx];
    const targetUrl = this._getTrackUrl(track.file);

    if (forceSwitch || this.currentTrackIdx !== targetIdx || this.audio.src !== targetUrl) {
      this.currentTrackIdx = targetIdx;
      this._seekedThisTune = false;
      this.audio.src = targetUrl;
    }

    if (this.audio.paused && this.userInteracted) {
      this.audio.play().catch(() => {});
    }
  }

  _tuneStation(station) {
    if (!station || station.id === 'off' || !station.tracks.length) {
      this._stop();
      return;
    }
    if (this.activeStationId === station.id && this.isPlaying) {
      // Ya sintonizada: no reiniciar ni llamar play() 60 veces por segundo
      return;
    }
    this.activeStationId = station.id;
    this.currentTrackIdx = -1;
    this.isPlaying = true;
    this._syncToLiveClock(station, true);
  }

  _stop() {
    this.activeStationId = null;
    this.isPlaying = false;
    this.currentVol = 0;
    this.audio.volume = 0;
    if (!this.audio.paused) this.audio.pause();
  }

  update(playerX, playerZ, inCar, dt = 0.016) {
    if (!this.userInteracted) return { label: '', volume: 0 };

    let targetStation = null;
    let targetVol = 0;
    let label = '';

    // 1. Si está en el auto: suena la estación elegida en el dial del auto
    if (inCar) {
      const st = this.getCarStation();
      if (st.id === 'off') {
        label = '📻 Radio Apagada [Q]';
      } else {
        targetStation = st;
        targetVol = 0.55;
        const trackName = st.tracks[this.currentTrackIdx]?.title || '';
        label = `📻 ${st.name}${trackName ? ' · ' + trackName : ''} [Q]`;
      }
    } else {
      // 2. A pie: chequear si está cerca/adentro de un negocio con radio prendida
      let bestShop = null;
      let bestVol = 0;
      for (const shop of SHOP_RADIOS) {
        const d = Math.hypot(playerX - shop.x, playerZ - shop.z);
        if (d < shop.maxDist) {
          // Curva suave hasta 0 en el borde para evitar cortes abruptos
          const vol = Math.pow(1 - d / shop.maxDist, 2.2) * 0.36;
          if (vol > bestVol) { bestVol = vol; bestShop = shop; }
        }
      }
      if (bestShop && bestVol > 0.001) {
        targetStation = this._getStationById(bestShop.stationId);
        targetVol = bestVol;
        if (targetStation) label = `📻 ${bestShop.name}: ${targetStation.name}`;
      }
    }

    if (targetStation) {
      this._tuneStation(targetStation);
    }

    // Fade-in / Fade-out suave + muted=true en silencio (iOS Safari ignora audio.volume=0 pero SÍ respeta audio.muted!)
    const fadeSpeed = targetVol < this.currentVol ? 2.4 : 4.5;
    this.currentVol += (targetVol - this.currentVol) * Math.min(1, dt * fadeSpeed);
    const clampedVol = Math.max(0, Math.min(1, this.currentVol));
    this.audio.volume = clampedVol;

    if (!targetStation && clampedVol < 0.008) {
      this.currentVol = 0;
      this.audio.volume = 0;
      this.audio.muted = true;
    } else if (clampedVol >= 0.008) {
      this.audio.muted = false;
    }

    return { label, volume: this.currentVol };
  }
}
