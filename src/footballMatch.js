import * as THREE from 'three';
import { createStyledNpcMesh } from './npcCharacter.js';

const FORMATIONS = [
  // [lx, lz, role] para equipo local (San Miguel, ataca hacia +X)
  [-30.5, 0, 'gk'],
  [-18, -9, 'def'],
  [-18, 9, 'def'],
  [-6, -11, 'mid'],
  [-6, 11, 'mid'],
  [8, -6, 'fwd'],
  [8, 6, 'fwd']
];

export class FootballMatch {
  constructor(stadiumGroup, stadiumMeta, onGoalCallback) {
    this.group = stadiumGroup;
    this.meta = stadiumMeta; // { wx, wz, rotY, ball, updateScoreboard }
    this.onGoal = onGoalCallback;

    this.scoreHome = 0; // San Miguel (Verde)
    this.scoreAway = 0; // Visitante (Azul)
    this.playerInMatch = false;
    this.promptDismissed = false;
    this.stamina = 100;
    this.tackleCooldown = 0;

    this.ball = { lx: 0, lz: 0, vx: 0, vz: 0, owner: null, pickupLock: 0 };
    this.players = [];

    this._spawnTeams();
  }

  _spawnTeams() {
    // 7 San Miguel (Verde) + 7 Visitante (Azul)
    for (let team = 0; team < 2; team++) {
      const isHome = team === 0;
      FORMATIONS.forEach(([fx, fz, role], idx) => {
        const lx = isHome ? fx : -fx;
        const lz = isHome ? fz : -fz;
        const shirtColor = role === 'gk'
          ? (isHome ? 0xfacc15 : 0xf97316)
          : (isHome ? 0x16a34a : 0x2563eb);
        const rig = createStyledNpcMesh(team * 7 + idx, shirtColor);
        rig.root.position.set(lx, 0.22, lz);
        this.group.add(rig.root);

        this.players.push({
          id: `${isHome ? 'home' : 'away'}_${idx}`,
          team, // 0 = San Miguel, 1 = Visitante
          role,
          isReplacedByUser: isHome && idx === 6,
          homeX: lx,
          homeZ: lz,
          lx,
          lz,
          vx: 0,
          vz: 0,
          rig,
          animTime: Math.random() * 10,
          passCooldown: 0
        });
      });
    }
  }

  worldToLocal(wx, wz) {
    const dx = wx - this.meta.wx;
    const dz = wz - this.meta.wz;
    const c = Math.cos(this.meta.rotY);
    const s = Math.sin(this.meta.rotY);
    return { lx: dx * c - dz * s, lz: dx * s + dz * c };
  }

  localToWorld(lx, lz) {
    const c = Math.cos(this.meta.rotY);
    const s = Math.sin(this.meta.rotY);
    return {
      wx: this.meta.wx + lx * c + lz * s,
      wz: this.meta.wz - lx * s + lz * c
    };
  }

  isPlayerOnPitch(playerX, playerZ) {
    const { lx, lz } = this.worldToLocal(playerX, playerZ);
    return Math.abs(lx) < 35 && Math.abs(lz) < 22.5;
  }

  joinMatch(player) {
    this.playerInMatch = true;
    this.stamina = 100;
    // Ocultar el 7mo jugador de San Miguel para que sea exactamente 7 vs 7
    for (const p of this.players) {
      if (p.isReplacedByUser) p.rig.root.visible = false;
    }
    const pos = this.localToWorld(-4, 0);
    player.x = pos.wx;
    player.z = pos.wz;
    player.y = 0.22;
  }

  leaveMatch() {
    this.playerInMatch = false;
    this.promptDismissed = true;
    for (const p of this.players) {
      if (p.isReplacedByUser) p.rig.root.visible = true;
    }
    if (this.ball.owner === 'USER') this.ball.owner = null;
  }

  // Acción 1: PASE (Saltar / Tap)
  userPass(playerX, playerZ) {
    if (!this.playerInMatch) return false;
    const { lx, lz } = this.worldToLocal(playerX, playerZ);
    const dBall = Math.hypot(this.ball.lx - lx, this.ball.lz - lz);
    if (this.ball.owner !== 'USER' && dBall > 2.4) return false;

    // Buscar compañero de San Miguel mejor ubicado adelante o más cercano
    let best = null;
    let bestScore = -1e9;
    for (const p of this.players) {
      if (p.team !== 0 || p.isReplacedByUser) continue;
      const d = Math.hypot(p.lx - lx, p.lz - lz);
      if (d < 2.0) continue;
      const score = (p.lx - lx) * 1.4 - d * 0.6;
      if (score > bestScore) { bestScore = score; best = p; }
    }
    if (best) {
      const dx = best.lx - this.ball.lx;
      const dz = best.lz - this.ball.lz;
      const len = Math.hypot(dx, dz) || 1;
      const speed = Math.min(20, Math.max(12, len * 0.95));
      this.ball.vx = (dx / len) * speed;
      this.ball.vz = (dz / len) * speed;
    } else {
      this.ball.vx = 15;
      this.ball.vz = 0;
    }
    this.ball.owner = null;
    this.ball.pickupLock = 0.28;
    return true;
  }

  // Acción 2: PATEAR AL ARCO (Usar E / Swipe Arriba)
  userShoot(playerX, playerZ) {
    if (!this.playerInMatch) return false;
    const { lx, lz } = this.worldToLocal(playerX, playerZ);
    const dBall = Math.hypot(this.ball.lx - lx, this.ball.lz - lz);
    if (this.ball.owner !== 'USER' && dBall > 2.5) return false;

    // Apuntar al arco rival (+33.2, ±2.2)
    const targetZ = (Math.random() - 0.5) * 4.4;
    const dx = 34.5 - this.ball.lx;
    const dz = targetZ - this.ball.lz;
    const len = Math.hypot(dx, dz) || 1;
    this.ball.vx = (dx / len) * 26;
    this.ball.vz = (dz / len) * 26;
    this.ball.owner = null;
    this.ball.pickupLock = 0.35;
    return true;
  }

  // Acción 3: ENTRADA / QUITE (Click / Swipe Abajo)
  userTackle(player) {
    if (!this.playerInMatch || this.tackleCooldown > 0) return false;
    this.tackleCooldown = 0.9;

    // Impulso corto hacia adelante
    const dirX = Math.sin(player.yaw);
    const dirZ = Math.cos(player.yaw);
    player.x += dirX * 1.4;
    player.z += dirZ * 1.4;

    const { lx, lz } = this.worldToLocal(player.x, player.z);
    const dBall = Math.hypot(this.ball.lx - lx, this.ball.lz - lz);
    if (dBall < 2.6) {
      this.ball.owner = 'USER';
      this.ball.pickupLock = 0.25;
      this.ball.vx = 0;
      this.ball.vz = 0;
      return true;
    }
    return true;
  }

  _resetCenter() {
    this.ball.lx = 0;
    this.ball.lz = 0;
    this.ball.vx = 0;
    this.ball.vz = 0;
    this.ball.owner = null;
    this.ball.pickupLock = 0.6;
    for (const p of this.players) {
      p.lx = p.homeX;
      p.lz = p.homeZ;
      p.rig.root.position.set(p.lx, 0.22, p.lz);
    }
  }

  update(dt, player) {
    if (this.tackleCooldown > 0) this.tackleCooldown = Math.max(0, this.tackleCooldown - dt);
    if (this.ball.pickupLock > 0) this.ball.pickupLock = Math.max(0, this.ball.pickupLock - dt);

    // Barra de correr (stamina) cuando está jugando
    if (this.playerInMatch && player) {
      const moving = player.keys.KeyW || player.keys.KeyS || player.keys.KeyA || player.keys.KeyD;
      const wantsSprint = (player.keys.ShiftLeft || player.keys.ShiftRight) && moving;
      if (wantsSprint && this.stamina > 0) {
        this.stamina = Math.max(0, this.stamina - dt * 28);
      } else {
        this.stamina = Math.min(100, this.stamina + dt * 11); // tarda un poco en cargarse
      }
      if (this.stamina <= 1) {
        player.keys.ShiftLeft = false;
        player.keys.ShiftRight = false;
      }
    }

    const userLocal = player ? this.worldToLocal(player.x, player.z) : null;
    if (player && !this.isPlayerOnPitch(player.x, player.z)) {
      this.promptDismissed = false;
    }

    // 1. Posesión del usuario si está en el partido
    if (this.playerInMatch && userLocal && this.ball.pickupLock <= 0) {
      const dUser = Math.hypot(this.ball.lx - userLocal.lx, this.ball.lz - userLocal.lz);
      if (dUser < 1.15 && (this.ball.owner === null || this.ball.owner === 'USER')) {
        this.ball.owner = 'USER';
      }
    }

    // 2. Actualizar IA de los 14 jugadores (7 vs 7)
    for (const p of this.players) {
      if (this.playerInMatch && p.isReplacedByUser) continue;
      if (p.passCooldown > 0) p.passCooldown -= dt;

      const attackDir = p.team === 0 ? 1 : -1;
      const goalX = p.team === 0 ? 33.2 : -33.2;

      let targetX = p.homeX;
      let targetZ = p.homeZ;
      let speed = 5.4;

      if (p.role === 'gk') {
        targetX = p.homeX;
        targetZ = THREE.MathUtils.clamp(this.ball.lz * 0.55, -3.4, 3.4);
        speed = 6.2;
      } else if (this.ball.owner === p) {
        // Tiene la pelota: avanza hacia el arco rival
        targetX = goalX;
        targetZ = THREE.MathUtils.clamp(p.lz * 0.7, -8, 8);
        speed = 5.8;

        // ¿Cerca del arco? ¡Patea!
        if (Math.abs(p.lx - goalX) < 16) {
          const dx = goalX - p.lx;
          const dz = (Math.random() - 0.5) * 4.2 - p.lz;
          const len = Math.hypot(dx, dz) || 1;
          this.ball.vx = (dx / len) * 23;
          this.ball.vz = (dz / len) * 23;
          this.ball.owner = null;
          this.ball.pickupLock = 0.35;
          p.passCooldown = 1.2;
        } else if (p.passCooldown <= 0 && Math.random() < dt * 0.9) {
          // Pasar SOLO a un compañero de su mismo equipo (nunca al rival)
          const mates = this.players.filter(
            (m) => m.team === p.team && m !== p && !(this.playerInMatch && m.isReplacedByUser) && (m.lx - p.lx) * attackDir > 2
          );
          if (mates.length > 0) {
            const mate = mates[Math.floor(Math.random() * mates.length)];
            const dx = mate.lx - p.lx;
            const dz = mate.lz - p.lz;
            const len = Math.hypot(dx, dz) || 1;
            this.ball.vx = (dx / len) * Math.min(18, Math.max(11, len * 0.9));
            this.ball.vz = (dz / len) * Math.min(18, Math.max(11, len * 0.9));
            this.ball.owner = null;
            this.ball.pickupLock = 0.25;
            p.passCooldown = 1.4;
          }
        }
      } else {
        // Sin pelota: si es el más cercano de su equipo a la pelota, presiona
        const dToBall = Math.hypot(this.ball.lx - p.lx, this.ball.lz - p.lz);
        if (dToBall < 14) {
          targetX = this.ball.lx;
          targetZ = this.ball.lz;
          speed = 6.0;
        } else {
          targetX = p.homeX + THREE.MathUtils.clamp(this.ball.lx * 0.32, -10, 10);
          targetZ = p.homeZ + THREE.MathUtils.clamp(this.ball.lz * 0.25, -5, 5);
        }
      }

      const dx = targetX - p.lx;
      const dz = targetZ - p.lz;
      const dist = Math.hypot(dx, dz);
      let isMoving = false;
      if (dist > 0.35) {
        isMoving = true;
        p.lx += (dx / dist) * speed * dt;
        p.lz += (dz / dist) * speed * dt;
        p.rig.root.rotation.y = Math.atan2(dx, dz);
      }

      // Mantener dentro del campo
      p.lx = THREE.MathUtils.clamp(p.lx, -34, 34);
      p.lz = THREE.MathUtils.clamp(p.lz, -22, 22);
      p.rig.root.position.set(p.lx, 0.22, p.lz);

      p.animTime += dt * (isMoving ? 1.3 : 1.0);
      p.rig.updateAnimation(p.animTime, dt, isMoving ? (speed > 5.7 ? 'run' : 'walk') : 'idle');

      // Agarrar o quitar pelota
      if (this.ball.pickupLock <= 0) {
        const db = Math.hypot(this.ball.lx - p.lx, this.ball.lz - p.lz);
        if (db < 1.05 && this.ball.owner !== p) {
          if (this.ball.owner === null || (this.ball.owner !== 'USER' && this.ball.owner.team !== p.team && Math.random() < 0.35)) {
            this.ball.owner = p;
            this.ball.pickupLock = 0.3;
          }
        }
      }
    }

    // 3. Separación sólida entre todos los jugadores (nunca se atraviesan)
    for (let i = 0; i < this.players.length; i++) {
      const a = this.players[i];
      if (this.playerInMatch && a.isReplacedByUser) continue;
      for (let j = i + 1; j < this.players.length; j++) {
        const b = this.players[j];
        if (this.playerInMatch && b.isReplacedByUser) continue;
        const dx = b.lx - a.lx;
        const dz = b.lz - a.lz;
        const d = Math.hypot(dx, dz);
        if (d < 0.85 && d > 0.001) {
          const push = (0.85 - d) * 0.5;
          a.lx -= (dx / d) * push;
          a.lz -= (dz / d) * push;
          b.lx += (dx / d) * push;
          b.lz += (dz / d) * push;
        }
      }
      // Separación sólida con el jugador humano
      if (player && userLocal && !player.inCar) {
        const dx = userLocal.lx - a.lx;
        const dz = userLocal.lz - a.lz;
        const d = Math.hypot(dx, dz);
        if (d < 0.85 && d > 0.001) {
          const push = 0.85 - d;
          const wPos = this.localToWorld(userLocal.lx + (dx / d) * push, userLocal.lz + (dz / d) * push);
          player.x = wPos.wx;
          player.z = wPos.wz;
        }
      }
    }

    // 4. Física de la pelota y detección de GOLES
    if (this.ball.owner === 'USER' && userLocal && player) {
      // Llevar la pelota en los pies del jugador
      const fwdX = Math.sin(player.yaw);
      const fwdZ = Math.cos(player.yaw);
      const fLocal = this.worldToLocal(player.x + fwdX * 0.9, player.z + fwdZ * 0.9);
      this.ball.lx = fLocal.lx;
      this.ball.lz = fLocal.lz;
      this.ball.vx = 0;
      this.ball.vz = 0;
    } else if (this.ball.owner && this.ball.owner !== 'USER') {
      const o = this.ball.owner;
      const ang = o.rig.root.rotation.y;
      this.ball.lx = o.lx + Math.sin(ang) * 0.75;
      this.ball.lz = o.lz + Math.cos(ang) * 0.75;
      this.ball.vx = 0;
      this.ball.vz = 0;
    } else {
      this.ball.lx += this.ball.vx * dt;
      this.ball.lz += this.ball.vz * dt;
      const drag = Math.pow(0.32, dt);
      this.ball.vx *= drag;
      this.ball.vz *= drag;

      // ¿GOL? (arcos en x = ±33.2, z entre -3.7 y +3.7)
      if (Math.abs(this.ball.lz) < 3.6) {
        if (this.ball.lx > 33.4) {
          this.scoreHome++;
          this.meta.updateScoreboard(this.scoreHome, this.scoreAway);
          if (this.onGoal) this.onGoal('San Miguel', this.scoreHome, this.scoreAway);
          this._resetCenter();
        } else if (this.ball.lx < -33.4) {
          this.scoreAway++;
          this.meta.updateScoreboard(this.scoreHome, this.scoreAway);
          if (this.onGoal) this.onGoal('Visitante', this.scoreHome, this.scoreAway);
          this._resetCenter();
        }
      }

      if (this.ball.lx > 35.2) { this.ball.lx = 35.2; this.ball.vx *= -0.6; }
      if (this.ball.lx < -35.2) { this.ball.lx = -35.2; this.ball.vx *= -0.6; }
      if (this.ball.lz > 22.8) { this.ball.lz = 22.8; this.ball.vz *= -0.6; }
      if (this.ball.lz < -22.8) { this.ball.lz = -22.8; this.ball.vz *= -0.6; }
    }

    this.meta.ball.position.set(this.ball.lx, 0.54, this.ball.lz);
    this.meta.ball.rotation.z -= this.ball.vx * dt * 2.4;
    this.meta.ball.rotation.x += this.ball.vz * dt * 2.4;
  }
}
