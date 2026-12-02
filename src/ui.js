import { getZoneInfo } from './world.js';
import { getCurveOffset } from './sanMiguelBlock.js';
import { BUILD_MODES } from './building.js';

export class UI {
  constructor() {
    this.hud = document.getElementById('hud');
    this.crosshair = document.getElementById('crosshair');
    this.overlay = document.getElementById('overlay');
    this.deathScreen = document.getElementById('death-screen');
    this.interactPrompt = document.getElementById('interact-prompt');
    this.notifications = document.getElementById('notifications');
    this.statusVignette = document.getElementById('status-vignette');
    this.criticalBanner = document.getElementById('critical-banner');

    this.zoneName = document.getElementById('zone-name');
    this.zoneDanger = document.getElementById('zone-danger');
    this.weatherBadge = document.getElementById('weather-badge');
    this.compassDir = document.getElementById('compass-dir');
    this.timeDisplay = document.getElementById('time-display');
    this.elevationDisplay = document.getElementById('elevation-display');
    this.nearbyZombies = document.getElementById('nearby-zombies');

    this.barHealth = document.getElementById('bar-health');
    this.valHealth = document.getElementById('val-health');
    this.barHunger = document.getElementById('bar-hunger');
    this.valHunger = document.getElementById('val-hunger');
    this.barThirst = document.getElementById('bar-thirst');
    this.valThirst = document.getElementById('val-thirst');
    this.barRest = document.getElementById('bar-rest');
    this.valRest = document.getElementById('val-rest');
    this.barStamina = document.getElementById('bar-stamina');
    this.valStamina = document.getElementById('val-stamina');
    this.barWeight = document.getElementById('bar-weight');
    this.valWeight = document.getElementById('val-weight');

    this.invFood = document.getElementById('inv-food');
    this.invWater = document.getElementById('inv-water');
    this.invBandage = document.getElementById('inv-bandage');
    this.invWood = document.getElementById('inv-wood');
    this.invRope = document.getElementById('inv-rope');
    this.invLadder = document.getElementById('inv-ladder');
    this.invCan = document.getElementById('inv-can');
    this.buildModeName = document.getElementById('build-mode-name');
    this.buildStepInfo = document.getElementById('build-step-info');
    this.buildMenu = document.getElementById('build-menu');
    this.buildMenuList = document.getElementById('build-menu-list');

    this.actionProgress = document.getElementById('action-progress');
    this.actionLabel = document.getElementById('action-label');
    this.actionBarFill = document.getElementById('action-bar-fill');

    this.tutorialPanel = document.getElementById('tutorial-panel');
    this.tutorialStepsEl = document.getElementById('tutorial-steps');
    this.tutorialToggleBtn = document.getElementById('tutorial-toggle-btn');
    this.zombiesToggleBtn = document.getElementById('zombies-toggle-btn');
    this.tutorialVisible = true;
    this.zombiesEnabled = false;
    this.onToggleZombies = null;
    if (this.zombiesToggleBtn) {
      this.zombiesToggleBtn.textContent = '[P] Zombies: OFF';
      this.zombiesToggleBtn.classList.add('off');
    }

    this.tutorialToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleTutorial();
    });

    this.zombiesToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleZombies();
    });

    this.minimap = document.getElementById('minimap');
    this.mmCtx = this.minimap.getContext('2d');
  }

  toggleZombies() {
    this.zombiesEnabled = !this.zombiesEnabled;
    this.zombiesToggleBtn.textContent = `[P] Zombies: ${this.zombiesEnabled ? 'ON' : 'OFF'}`;
    this.zombiesToggleBtn.classList.toggle('off', !this.zombiesEnabled);
    if (this.onToggleZombies) this.onToggleZombies(this.zombiesEnabled);
  }

  toggleTutorial() {
    this.tutorialVisible = !this.tutorialVisible;
    this.tutorialPanel.classList.toggle('hidden', !this.tutorialVisible);
    this.tutorialToggleBtn.textContent = `Tutorial: ${this.tutorialVisible ? 'ON' : 'OFF'}`;
    this.tutorialToggleBtn.classList.toggle('off', !this.tutorialVisible);
  }

  renderTutorial(steps) {
    if (!this.tutorialVisible) return;
    let firstUndone = steps.findIndex((s) => !s.done);
    this.tutorialStepsEl.innerHTML = steps
      .map((s, i) => {
        const cls = s.done ? 'done' : i === firstUndone ? 'active' : '';
        const icon = s.done ? '✅' : i === firstUndone ? '👉' : '⬜';
        return `<div class="tut-step ${cls}"><span>${icon}</span><span>${s.text}</span></div>`;
      })
      .join('');
  }

  showPlaying() {
    this.overlay.classList.add('hidden');
    this.deathScreen.classList.add('hidden');
    this.hud.classList.remove('hidden');
    // No crosshair dot behind character's head in 3rd-person!
    this.crosshair.classList.add('hidden');
  }

  showPause() {
    this.overlay.classList.remove('hidden');
    this.crosshair.classList.add('hidden');
  }

  showDeath(reason, daysSurvived) {
    this.hud.classList.add('hidden');
    this.crosshair.classList.add('hidden');
    this.interactPrompt.classList.add('hidden');
    const titleEl = document.getElementById('death-title');
    if (titleEl) titleEl.textContent = '¡UPS!';
    document.getElementById('death-reason').textContent = reason || 'Hasta donde sé, los humanos no vuelan. Intentá caer de menos alto.';
    document.getElementById('death-stats').textContent = '';
    this.deathScreen.classList.remove('hidden');
  }

  notify(text, type = 'info') {
    const el = document.createElement('div');
    el.className = `notif ${type}`;
    el.textContent = text;
    this.notifications.appendChild(el);
    setTimeout(() => el.remove(), 3300);
  }

  setPrompt(text) {
    if (!text) {
      this.interactPrompt.classList.add('hidden');
    } else {
      this.interactPrompt.textContent = text;
      this.interactPrompt.classList.remove('hidden');
    }
  }

  update(player, world, building, gameTimeHours, dayCount, nearbyZombies, buildModeIdx, isRaining, periodLabel = 'Mañana', playerMoney = 500) {
    // Zone & weather
    const zone = getZoneInfo(player.x, player.z, world.osmMap);
    const hh = String(Math.floor(gameTimeHours)).padStart(2, '0');
    const mm = String(Math.floor((gameTimeHours % 1) * 60)).padStart(2, '0');
    if (window.innerWidth <= 960) {
      this.zoneName.textContent = `${zone.name} · ${hh}:${mm} · $${playerMoney}`;
    } else {
      this.zoneName.textContent = zone.name;
    }
    this.zoneDanger.textContent = zone.danger;
    this.zoneDanger.className = zone.dangerClass;
    this.weatherBadge.textContent = isRaining ? '🌧️ Lluvia' : '☀️ Despejado';

    // Compass
    const deg = (((-player.yaw * 180) / Math.PI) % 360 + 360) % 360;
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
    this.compassDir.textContent = dirs[Math.round(deg / 45) % 8];

    // Time, Period, Money & flashlight battery
    const batIcon = player.flashlightOn ? '🔦ON' : '🔦';
    this.timeDisplay.textContent = `Día ${dayCount} — ${hh}:${mm} (${periodLabel}) · 💵 $${playerMoney} · ${batIcon} ${Math.round(player.battery)}%`;

    this.elevationDisplay.textContent = `Altura: ${player.y.toFixed(1)}m · 🧗 Trepado Nv.${player.climbingLevel} · 💪 Fuerza Nv.${player.strengthLevel}`;
    this.nearbyZombies.textContent = nearbyZombies;

    // Bars
    this.barHealth.style.width = `${player.health}%`;
    this.valHealth.textContent = Math.ceil(player.health);
    this.barHunger.style.width = `${player.hunger}%`;
    this.valHunger.textContent = Math.ceil(player.hunger);
    this.barThirst.style.width = `${player.thirst}%`;
    this.valThirst.textContent = Math.ceil(player.thirst);
    this.barRest.style.width = `${player.rest}%`;
    this.valRest.textContent = Math.ceil(player.rest);
    this.barStamina.style.width = `${player.stamina}%`;
    this.valStamina.textContent = Math.ceil(player.stamina);

    const w = player.getWeight();
    this.barWeight.style.width = `${Math.min(100, (w / 25) * 100)}%`;
    this.valWeight.textContent = `${w} / 25 kg`;

    // Inventory
    this.invFood.textContent = player.inventory.food;
    this.invWater.textContent = player.inventory.water;
    this.invBandage.textContent = player.inventory.bandage;
    this.invWood.textContent = player.inventory.wood;
    this.invRope.textContent = player.inventory.rope;
    this.invLadder.textContent = player.inventory.ladder;
    this.invCan.textContent = player.inventory.can;

    // Build mode & visual build menu
    const mode = BUILD_MODES[buildModeIdx];
    this.buildModeName.textContent = mode.name;
    if (mode.id === 'plank_bridge' || mode.id === 'rope_bridge') {
      // Find nearest tree distance for crystal-clear feedback
      let minD = Infinity;
      for (const t of world.trees) {
        const d = Math.hypot(player.x - t.x, player.z - t.z);
        if (d < minD) minD = d;
      }
      const treeProx = minD <= 3.2
        ? `🌳 Tronco a ${minD.toFixed(1)}m ✅ Listo para atar`
        : `🌳 Árbol más cercano a ${minD.toFixed(1)}m (acercate a ≤ 3.2m)`;

      if (building.bridgeAnchor) {
        const pA = building.bridgeAnchor;
        const dist = Math.hypot(player.x - pA.x, player.z - pA.z);
        const dy = pA.y - player.y;
        const distOk = dist <= 9.5;
        const hOk = Math.abs(dy) <= 3.8;
        const hMsg = !hOk
          ? (dy > 0 ? ` · ⬆ Faltan +${(dy - 3.5).toFixed(1)}m` : ` · ⬇ Muy alto`)
          : ' · Altura OK ✅';
        this.buildStepInfo.textContent = `📍 Punto A — Dist: ${dist.toFixed(1)}m/9.5m ${distOk ? '✅' : '❌'}${hMsg} | ${treeProx}`;
      } else {
        this.buildStepInfo.textContent = `${treeProx} · [Rueda Mouse] cambiar plano`;
      }
    } else {
      this.buildStepInfo.textContent = mode.hint || '';
    }

    if (buildModeIdx > 0) {
      this.buildMenu.classList.remove('hidden');
      this.buildMenuList.innerHTML = BUILD_MODES.slice(1)
        .map((m, idx) => {
          const sel = idx + 1 === buildModeIdx ? 'selected' : '';
          return `<div class="bm-item ${sel}"><strong>${m.name}</strong><span>${m.cost}</span></div>`;
        })
        .join('');
    } else {
      this.buildMenu.classList.add('hidden');
    }

    // Action progress bar
    if (player.activeAction) {
      const pct = Math.min(100, (player.activeAction.elapsed / player.activeAction.duration) * 100);
      this.actionLabel.textContent = player.activeAction.label;
      this.actionBarFill.style.width = `${pct}%`;
      this.actionProgress.classList.remove('hidden');
    } else {
      this.actionProgress.classList.add('hidden');
    }

    // Critical Thirst / Hunger / Health visual warning (no horrible audio!)
    if (player.thirst < 22) {
      this.statusVignette.classList.remove('hidden');
      this.criticalBanner.classList.remove('hidden');
      this.criticalBanner.textContent = player.thirst <= 0
        ? '💧 ¡DESHIDRATACIÓN! Estás perdiendo salud — Bebé agua [2]'
        : '💧 SED CRÍTICA — Bebé agua pronto [2]';
    } else if (player.hunger < 20) {
      this.statusVignette.classList.remove('hidden');
      this.criticalBanner.classList.remove('hidden');
      this.criticalBanner.textContent = player.hunger <= 0
        ? '🥫 ¡INANICIÓN! Estás perdiendo salud — Comé algo [1]'
        : '🥫 HAMBRE CRÍTICA — Comé algo pronto [1]';
    } else {
      this.statusVignette.classList.add('hidden');
      this.criticalBanner.classList.add('hidden');
    }

    // Minimap
    this._drawMinimap(player, world, building);
  }

  _drawMinimap(player, world, building) {
    const ctx = this.mmCtx;
    const w = this.minimap.width;
    const h = this.minimap.height;
    const cx = w / 2;
    const cy = h / 2;
    const mmScale = 0.52;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#111820';
    ctx.fillRect(0, 0, w, h);

    // Rotate the entire map around the center so forward (camera direction) is ALWAYS UP!
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(player.yaw);

    // Draw curved Roca, curved España, double-width Tribulato, and the 8 green cross-streets
    if (world.streets && world.streets.green) {
      // Green cross streets (between Roca and Tribulato)
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.75)';
      ctx.lineWidth = 3.2;
      for (const st of world.streets.green) {
        const c = getCurveOffset(st.z);
        const sy = (st.z - player.z) * mmScale;
        ctx.beginPath();
        ctx.moveTo((world.streets.rocaBaseX + c - player.x) * mmScale, sy);
        ctx.lineTo((world.streets.tribulatoX - player.x) * mmScale, sy);
        ctx.stroke();
      }

      // Curved Roca & España
      for (const baseX of [world.streets.rocaBaseX, world.streets.espanaBaseX]) {
        ctx.beginPath();
        for (let z = -105; z <= 570; z += 25) {
          const sx = (baseX + getCurveOffset(z) - player.x) * mmScale;
          const sy = (z - player.z) * mmScale;
          if (z === -105) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }

      // Double-width Tribulato (gold highlight)
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
      ctx.lineWidth = 5.5;
      const tx = (world.streets.tribulatoX - player.x) * mmScale;
      ctx.beginPath();
      ctx.moveTo(tx, (-105 - player.z) * mmScale);
      ctx.lineTo(tx, (570 - player.z) * mmScale);
      ctx.stroke();
    }

    // Featured buildings (Home & Rocío Carnicería)
    for (const b of world.buildings) {
      const rx = (b.x - b.w / 2 - player.x) * mmScale;
      const ry = (b.z - b.d / 2 - player.z) * mmScale;
      ctx.fillStyle = b.isHome ? '#f59e0b' : '#64748b';
      ctx.fillRect(rx, ry, Math.max(4, b.w * mmScale), Math.max(4, b.d * mmScale));
    }

    // Trees
    for (const t of world.trees) {
      const tx = (t.x - player.x) * mmScale;
      const ty = (t.z - player.z) * mmScale;
      if (Math.abs(tx) > w || Math.abs(ty) > h) continue;
      ctx.fillStyle = t.hasPlatform ? '#fbbf24' : '#22c55e';
      ctx.beginPath();
      ctx.arc(tx, ty, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }

    // User Map Pins [M]
    for (const pin of building.mapPins) {
      const px = (pin.x - player.x) * mmScale;
      const py = (pin.z - player.z) * mmScale;
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(px, py, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Player arrow ALWAYS points straight UP (GPS style!)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#5eead4';
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(4.5, 5);
    ctx.lineTo(-4.5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
