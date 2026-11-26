// Accelerated internal clock: 1 real second = 1 in-game minute (24 real minutes = 1 full day)

export const PERIODS = [
  { id: 'madrugada', label: 'Madrugada', start: 0, end: 7 },
  { id: 'manana', label: 'Mañana', start: 7, end: 12 },
  { id: 'tarde', label: 'Tarde', start: 12, end: 19 },
  { id: 'noche', label: 'Noche', start: 19, end: 24 }
];

export class TimeSystem {
  constructor(startHours = 8.5) {
    this.hours = startHours; // 0.0 to 24.0
    this.day = 1;
    this.currentPeriod = this._computePeriod(startHours);
    this.listeners = [];
  }

  _computePeriod(h) {
    for (const p of PERIODS) {
      if (h >= p.start && h < p.end) return p;
    }
    return PERIODS[0];
  }

  onPeriodChange(fn) {
    this.listeners.push(fn);
  }

  update(dt) {
    // 1 real second = 1 game minute => 1/60 game hours per real second
    this.hours += dt / 60;
    if (this.hours >= 24) {
      this.hours -= 24;
      this.day++;
    }
    const nextP = this._computePeriod(this.hours);
    if (nextP.id !== this.currentPeriod.id) {
      this.currentPeriod = nextP;
      for (const fn of this.listeners) fn(nextP, this.day);
    }
  }

  advanceToNextPeriod() {
    const idx = PERIODS.findIndex((p) => p.id === this.currentPeriod.id);
    const nextIdx = (idx + 1) % PERIODS.length;
    if (nextIdx === 0) this.day++;
    this.hours = PERIODS[nextIdx].start + 0.05;
    this.currentPeriod = PERIODS[nextIdx];
    for (const fn of this.listeners) fn(this.currentPeriod, this.day);
    return this.currentPeriod;
  }

  getFormattedTime() {
    const hh = String(Math.floor(this.hours)).padStart(2, '0');
    const mm = String(Math.floor((this.hours % 1) * 60)).padStart(2, '0');
    return `${hh}:${mm}`;
  }
}
