import * as THREE from 'three';
import { sound } from './audio.js';

export const RED_BUILD_TOOLS = [
  { id: 'red_pillar', name: '🪵 1. Palo / Columna Vertical', hint: 'Clavá columnas en las esquinas (grilla 4m) sobre suelo ROJO.' },
  { id: 'red_wall', name: '🧱 2. Pared (entre 2 columnas)', hint: 'Solo se puede unir entre 2 columnas verticales existentes.' },
  { id: 'red_door', name: '🚪 3. Pared con Puerta', hint: 'Se coloca entre 2 columnas verticales.' },
  { id: 'red_window', name: '🪟 4. Pared con Ventana', hint: 'Se coloca entre 2 columnas verticales.' },
  { id: 'red_slab', name: '⬛ 5. Piso / Techo (Losa)', hint: 'Requiere 4 columnas en la celda. ¡Habilita construir un 2do piso arriba!' }
];

const CELL = 4.0;
const FLOOR_H = 3.2;

export class RedZoneBuilder {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    this.lots = [
      // Completely clear lots (zero overlap with houses or streets!)
      { id: 'lot_norte', x: -84, z: -36, halfW: 8, halfD: 8 },
      { id: 'lot_espana', x: 112, z: 48, halfW: 6, halfD: 6 }
    ];
    this.pillars = new Set(); // key: `${gx},${gz},${floor}`
    this.edges = new Set();   // key: `${x1},${z1}_${x2},${z2}_${floor}`
    this.slabs = new Set();   // key: `${gx},${gz},${floor}` (cell origin)

    this._buildRedLots();
  }

  _buildRedLots() {
    const lotMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.9 });
    const lineMat = new THREE.LineBasicMaterial({ color: 0xfca5a5 });
    for (const lot of this.lots) {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(lot.halfW * 2, lot.halfD * 2), lotMat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(lot.x, 0.08, lot.z);
      mesh.receiveShadow = true;
      this.scene.add(mesh);

      // 4m structural grid lines on red ground
      for (let ox = -lot.halfW; ox <= lot.halfW; ox += CELL) {
        const g = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(lot.x + ox, 0.1, lot.z - lot.halfD),
          new THREE.Vector3(lot.x + ox, 0.1, lot.z + lot.halfD)
        ]);
        this.scene.add(new THREE.Line(g, lineMat));
      }
      for (let oz = -lot.halfD; oz <= lot.halfD; oz += CELL) {
        const g = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(lot.x - lot.halfW, 0.1, lot.z + oz),
          new THREE.Vector3(lot.x + lot.halfW, 0.1, lot.z + oz)
        ]);
        this.scene.add(new THREE.Line(g, lineMat));
      }
    }
  }

  isInsideRedZone(x, z) {
    return this.lots.some(
      (l) => Math.abs(x - l.x) <= l.halfW + 0.5 && Math.abs(z - l.z) <= l.halfD + 0.5
    );
  }

  _snapGrid(v) {
    return Math.round(v / CELL) * CELL;
  }

  tryPlace(toolId, targetX, targetY, targetZ, notify) {
    if (!this.isInsideRedZone(targetX, targetZ)) {
      notify('Solo podés construir estructuras sobre el SUELO ROJO (terrenos habilitados).', 'warn');
      return false;
    }

    const floor = Math.max(0, Math.round(targetY / FLOOR_H));
    const baseY = floor * FLOOR_H;

    // 1. PILLAR / COLUMN
    if (toolId === 'red_pillar') {
      const gx = this._snapGrid(targetX);
      const gz = this._snapGrid(targetZ);
      const key = `${gx},${gz},${floor}`;
      if (this.pillars.has(key)) {
        notify('Ya hay una columna en ese punto.', 'warn');
        return false;
      }
      if (floor > 0) {
        // Must have a floor slab beneath this corner to build 2nd floor!
        const hasSupport =
          this.slabs.has(`${gx},${gz},${floor - 1}`) ||
          this.slabs.has(`${gx - CELL},${gz},${floor - 1}`) ||
          this.slabs.has(`${gx},${gz - CELL},${floor - 1}`) ||
          this.slabs.has(`${gx - CELL},${gz - CELL},${floor - 1}`);
        if (!hasSupport) {
          notify('Para construir un 2do piso primero tenés que poner el Piso/Techo (Losa) abajo.', 'warn');
          return false;
        }
      }
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, FLOOR_H, 0.32),
        new THREE.MeshStandardMaterial({ color: 0x7c4a24, roughness: 0.9 })
      );
      mesh.position.set(gx, baseY + FLOOR_H / 2, gz);
      mesh.castShadow = true;
      this.scene.add(mesh);
      this.pillars.add(key);
      sound.build();
      notify(`🪵 Columna colocada (Piso ${floor + 1}).`);
      return true;
    }

    // 2, 3, 4. WALL / DOOR / WINDOW (must connect 2 existing vertical pillars!)
    if (toolId === 'red_wall' || toolId === 'red_door' || toolId === 'red_window') {
      // Find closest 4m edge between two grid points
      const gx = Math.floor(targetX / CELL) * CELL;
      const gz = Math.floor(targetZ / CELL) * CELL;
      const candidates = [
        [gx, gz, gx + CELL, gz],
        [gx, gz + CELL, gx + CELL, gz + CELL],
        [gx, gz, gx, gz + CELL],
        [gx + CELL, gz, gx + CELL, gz + CELL]
      ];
      let best = candidates[0], bestD = Infinity;
      for (const e of candidates) {
        const mx = (e[0] + e[2]) / 2, mz = (e[1] + e[3]) / 2;
        const d = Math.hypot(targetX - mx, targetZ - mz);
        if (d < bestD) { bestD = d; best = e; }
      }
      const [x1, z1, x2, z2] = best;
      if (!this.pillars.has(`${x1},${z1},${floor}`) || !this.pillars.has(`${x2},${z2},${floor}`)) {
        notify('Primero tenés que clavar 2 palos/columnas verticales en los extremos para unir la pared.', 'warn');
        return false;
      }
      const edgeKey = `${x1},${z1}_${x2},${z2}_${floor}`;
      if (this.edges.has(edgeKey)) {
        notify('Ya hay una pared en ese tramo.', 'warn');
        return false;
      }

      const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
      const alongX = Math.abs(x2 - x1) > 0.1;
      const w = alongX ? CELL : 0.24;
      const d = alongX ? 0.24 : CELL;

      if (toolId === 'red_wall') {
        this.world._addWall(mx, baseY + FLOOR_H / 2, mz, w, FLOOR_H, d, 0xd6cbb5);
      } else if (toolId === 'red_door') {
        // Leave center doorway open!
        const header = new THREE.Mesh(
          new THREE.BoxGeometry(w, 0.9, d),
          new THREE.MeshStandardMaterial({ color: 0xd6cbb5, roughness: 0.85 })
        );
        header.position.set(mx, baseY + FLOOR_H - 0.45, mz);
        this.scene.add(header);
      } else {
        // Window wall
        this.world._addWall(mx, baseY + 0.55, mz, w, 1.1, d, 0xd6cbb5);
        const glass = new THREE.Mesh(
          new THREE.BoxGeometry(alongX ? CELL - 0.4 : 0.08, 1.3, alongX ? 0.08 : CELL - 0.4),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 })
        );
        glass.position.set(mx, baseY + 1.75, mz);
        this.scene.add(glass);
        this.world._addWall(mx, baseY + FLOOR_H - 0.4, mz, w, 0.8, d, 0xd6cbb5);
      }

      this.edges.add(edgeKey);
      sound.build();
      notify(`🧱 ${toolId === 'red_wall' ? 'Pared' : toolId === 'red_door' ? 'Puerta' : 'Ventana'} construida (Piso ${floor + 1}).`);
      return true;
    }

    // 5. FLOOR / ROOF SLAB (requires 4 corner pillars -> unlocks 2nd floor!)
    if (toolId === 'red_slab') {
      const gx = Math.floor(targetX / CELL) * CELL;
      const gz = Math.floor(targetZ / CELL) * CELL;
      const corners = [
        `${gx},${gz},${floor}`,
        `${gx + CELL},${gz},${floor}`,
        `${gx},${gz + CELL},${floor}`,
        `${gx + CELL},${gz + CELL},${floor}`
      ];
      if (!corners.every((c) => this.pillars.has(c))) {
        notify('Necesitás las 4 columnas verticales en las esquinas de esta celda para poner el Piso/Techo.', 'warn');
        return false;
      }
      const slabKey = `${gx},${gz},${floor}`;
      if (this.slabs.has(slabKey)) {
        notify('Esta celda ya tiene techo/piso.', 'warn');
        return false;
      }
      const mx = gx + CELL / 2, mz = gz + CELL / 2;
      const slabY = baseY + FLOOR_H;
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(CELL + 0.1, 0.24, CELL + 0.1),
        new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 })
      );
      mesh.position.set(mx, slabY - 0.12, mz);
      mesh.receiveShadow = true;
      this.scene.add(mesh);

      // Register as walkable elevated floor so player can build a 2nd floor!
      this.world.roofs.push({
        id: `red_slab_${slabKey}`,
        x: mx, z: mz, halfW: CELL / 2 + 0.1, halfD: CELL / 2 + 0.1,
        y: slabY, hasLadder: false, ladderX: -999, ladderZ: -999, isHome: false
      });

      this.slabs.add(slabKey);
      sound.build();
      notify(`⬛ ¡Piso/Techo colocado! Ahora podés construir un Piso ${floor + 2} arriba.`);
      return true;
    }

    return false;
  }
}
