import * as THREE from 'three';
import { sound } from './audio.js';
import { RED_BUILD_TOOLS } from './redZoneBuilder.js';

export const MAX_BRIDGE_DIST = 9.5;

export const BUILD_MODES = [
  { id: 'none', name: 'Explorar', short: 'Explorar', cost: '', hint: 'Click: Empuje de emergencia.' },
  ...RED_BUILD_TOOLS.map((t) => ({ ...t, short: t.name, cost: 'Suelo Rojo' })),
  { id: 'ladder', name: '🪜 Escalera en Árbol', short: 'Escalera', cost: '1 Escalera', hint: 'Apoyá la escalera en un árbol (2s) para subir/bajar rápido. Quitala con [R].' },
  { id: 'platform', name: '🟫 Armazón / Plataforma', short: 'Plataforma', cost: '2 Maderas', hint: 'Construí un cuadrado firme arriba de un árbol (4s) para pararte y guardar cosas.' },
  { id: 'rope_bridge', name: '🪢 Puente con Soga (A→B)', short: 'Puente Soga', cost: '2 Mad + 1 Soga', hint: 'Atá Punto A en un árbol o techo (2.5s), luego Punto B cercano (≤ 9.5m) para cruzar estable.' },
  { id: 'plank_bridge', name: '🪵 Puente de Madera (A→B)', short: 'Puente Madera', cost: '2 Maderas', hint: 'Igual que el de soga pero sin soga: INESTABLE, cruje y se rompe con peso.' },
  { id: 'zipline', name: '⚡ Soga de Descenso / Tirolesa', short: 'Tirolesa', cost: '1 Soga', hint: 'Desde un techo o árbol alto, atá una soga al piso (2.5s) para bajar rápido con [E].' },
  { id: 'palisade', name: '🚧 Empalizada de Madera', short: 'Empalizada', cost: '2 Maderas', hint: 'Bloqueá callejones en la ciudad o cerrá tu campamento (3s).' },
  { id: 'stash', name: '📦 Baúl / Alijo', short: 'Alijo', cost: '2 Maderas', hint: 'Guardá comida, agua y madera en tu techo o árbol (2.5s) para viajar liviano.' },
  { id: 'alarm', name: '🔔 Alarma de Latas + Soga', short: 'Alarma', cost: '1 Soga + 1 Lata', hint: 'Avisa con ruido si un zombie pasa cerca de noche (2s).' },
  { id: 'campfire', name: '🔥 Fogata / Antorcha', short: 'Fogata', cost: '1 Madera', hint: 'Luz fija de noche (1.5s). En el piso puede atraer zombies.' },
  { id: 'rain_collector', name: '🌧️ Recolector de Lluvia', short: 'Recolector', cost: '1 Mad + 1 Lata', hint: 'Junta agua potable automáticamente cuando llueve (2.5s).' },
  { id: 'trap', name: '🪤 Trampa de Bosque', short: 'Trampa', cost: '1 Mad + 1 Soga', hint: 'En el bosque atrapa comida cada ~40s (2.5s).' }
];

export class BuildingManager {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    this.platforms = [];
    this.bridges = [];
    this.torches = [];
    this.ladders = new Map();
    this.stashes = []; // { x, y, z, wood, food, water, mesh }
    this.ziplines = []; // { top: Vec3, bottom: Vec3, mesh }
    this.alarms = []; // { x, y, z, cooldown, mesh }
    this.collectors = []; // { x, y, z, waterReady, mesh, waterMesh }
    this.traps = []; // { x, y, z, timer, foodReady, mesh }
    this.mapPins = []; // { x, z, label }

    this.bridgeAnchor = null; // { x, y, z, id, isRope, markerMesh }
  }

  placeLadderOnTree(tree, notify) {
    if (tree.hasLadder) {
      notify('Este árbol ya tiene una escalera.', 'warn');
      return false;
    }
    const group = new THREE.Group();
    const h = Math.min(tree.climbHeight, 9.5);
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xb47b3a, roughness: 0.9 });
    for (const sx of [-0.24, 0.24]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, h, 0.07), woodMat);
      rail.position.set(sx, h / 2, 0);
      group.add(rail);
    }
    const rungs = Math.floor(h / 0.45);
    for (let i = 1; i <= rungs; i++) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.05), woodMat);
      rung.position.set(0, i * 0.45, 0);
      group.add(rung);
    }
    group.position.set(tree.x, 0, tree.z + tree.trunkRadius + 0.16);
    this.scene.add(group);
    tree.hasLadder = true;
    this.ladders.set(tree.id, group);
    sound.build();
    notify('🪜 Escalera apoyada. Podés subir/bajar rápido y quitarla con [R].');
    return true;
  }

  removeLadderFromTree(tree, notify) {
    if (!tree.hasLadder) return false;
    const mesh = this.ladders.get(tree.id);
    if (mesh) this.scene.remove(mesh);
    this.ladders.delete(tree.id);
    tree.hasLadder = false;
    sound.pickup();
    notify('🪜 Escalera guardada.');
    return true;
  }

  setBridgeAnchor(point, isRope, notify) {
    this.clearBridgeAnchor();
    const anchorGroup = new THREE.Group();
    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(0.35, 10, 10),
      new THREE.MeshBasicMaterial({ color: isRope ? 0x5eead4 : 0xf59e0b })
    );
    marker.position.set(point.x, Math.max(1.2, point.y), point.z);
    anchorGroup.add(marker);

    // Visual 3D range ring showing exact max bridge reach (9.5m)!
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(MAX_BRIDGE_DIST - 0.18, MAX_BRIDGE_DIST, 48),
      new THREE.MeshBasicMaterial({ color: isRope ? 0x5eead4 : 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.7 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(point.x, 0.14, point.z);
    anchorGroup.add(ring);

    this.scene.add(anchorGroup);
    this.bridgeAnchor = { ...point, isRope, markerMesh: anchorGroup };
    sound.build();
    notify(`Punto A fijado. El aro marca el alcance máximo (${MAX_BRIDGE_DIST}m).`);
  }

  clearBridgeAnchor() {
    if (this.bridgeAnchor) {
      this.scene.remove(this.bridgeAnchor.markerMesh);
      this.bridgeAnchor = null;
    }
  }

  buildPlatformOnTree(tree, notify) {
    if (tree.hasPlatform) {
      notify('Este árbol ya tiene una plataforma.', 'warn');
      return false;
    }
    const size = 3.8;
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(size, 0.24, size),
      new THREE.MeshStandardMaterial({ color: 0x9c6b3b, roughness: 0.9 })
    );
    mesh.position.set(tree.x, tree.climbHeight - 0.12, tree.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    const postMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.95 });
    for (const [ox, oz] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.9, 0.16), postMat);
      post.position.set(ox, 0.45, oz);
      mesh.add(post);
    }

    this.scene.add(mesh);
    tree.hasPlatform = true;
    this.platforms.push({
      x: tree.x, y: tree.climbHeight, z: tree.z, halfW: size / 2, halfD: size / 2, treeId: tree.id, mesh
    });
    sound.build();
    notify('🟫 Armazón/Plataforma construida en el árbol.');
    return true;
  }

  buildBridge(pA, pB, isRope, notify) {
    const start = new THREE.Vector3(pA.x, pA.y, pA.z);
    const end = new THREE.Vector3(pB.x, pB.y, pB.z);
    const len = start.distanceTo(end);

    const group = new THREE.Group();
    const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
    group.position.copy(mid);
    group.lookAt(end);

    const plankCount = Math.max(4, Math.floor(len * 2.2));
    const plankMat = new THREE.MeshStandardMaterial({ color: isRope ? 0xa67442 : 0x8f6236, roughness: 0.9 });
    for (let i = 0; i < plankCount; i++) {
      const t = (i / (plankCount - 1)) - 0.5;
      const plank = new THREE.Mesh(new THREE.BoxGeometry(isRope ? 1.35 : 1.05, 0.14, 0.34), plankMat);
      plank.position.set(0, -0.07, t * (len - 0.35));
      plank.castShadow = true;
      plank.receiveShadow = true;
      group.add(plank);
    }

    if (isRope) {
      const ropeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.95 });
      for (const side of [-0.68, 0.68]) {
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, len, 6), ropeMat);
        rope.rotation.x = Math.PI / 2;
        rope.position.set(side, 0.65, 0);
        group.add(rope);
      }
    }

    this.scene.add(group);
    this.bridges.push({
      start, end, length: len, width: isRope ? 1.45 : 1.15,
      isStable: isRope, stability: isRope ? 100 : Math.max(40, 88 - len * 4),
      broken: false, mesh: group, creakTimer: 0
    });

    this.clearBridgeAnchor();
    sound.build();
    notify(isRope ? '🪢 Puente con soga tendido (ESTABLE).' : '🪵 Puente de madera tendido (INESTABLE).', isRope ? 'info' : 'warn');
    return true;
  }

  placeZipline(topPos, dirXZ, notify) {
    const bottom = new THREE.Vector3(topPos.x + dirXZ.x * 7.5, 0.4, topPos.z + dirXZ.z * 7.5);
    const top = new THREE.Vector3(topPos.x, topPos.y + 0.8, topPos.z);
    const len = top.distanceTo(bottom);

    const group = new THREE.Group();
    const mid = new THREE.Vector3().addVectors(top, bottom).multiplyScalar(0.5);
    group.position.copy(mid);
    group.lookAt(bottom);

    const rope = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, len, 6),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.8 })
    );
    rope.rotation.x = Math.PI / 2;
    group.add(rope);
    this.scene.add(group);

    this.ziplines.push({ top: topPos.clone(), bottom, mesh: group });
    sound.build();
    notify('⚡ Soga de descenso rápido atada. Apretá [E] acá arriba para deslizarte.');
    return true;
  }

  placePalisade(x, z, yaw, notify) {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0x7c522b, roughness: 0.95 });
    for (let i = -3; i <= 3; i++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 2.3, 6), mat);
      log.position.set(i * 0.34, 1.15, 0);
      log.castShadow = true;
      group.add(log);
    }
    group.position.set(x, 0, z);
    group.rotation.y = yaw;
    this.scene.add(group);
    this.world._addBoxCollider(x, 1.15, z, 2.4, 2.3, 0.7);
    sound.build();
    notify('🚧 Empalizada de madera construida.');
    return true;
  }

  placeStash(x, y, z, notify) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.55, 0.55),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 })
    );
    mesh.position.set(x, y + 0.28, z);
    mesh.castShadow = true;
    this.scene.add(mesh);
    this.stashes.push({ x, y, z, wood: 0, food: 0, water: 0, mesh });
    sound.build();
    notify('📦 Alijo colocado. Usá [E] para guardar madera/comida y viajar liviano.');
    return true;
  }

  placeAlarm(x, y, z, notify) {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.3, 8),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6, roughness: 0.4 })
    );
    mesh.position.set(x, y + 0.35, z);
    this.scene.add(mesh);
    this.alarms.push({ x, y, z, cooldown: 0, mesh });
    sound.build();
    notify('🔔 Alarma de latas con soga instalada.');
    return true;
  }

  placeTorch(x, y, z, notify) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.08, 1.1, 6),
      new THREE.MeshStandardMaterial({ color: 0x5c3d24, roughness: 0.95 })
    );
    pole.position.y = 0.55;
    group.add(pole);

    const flame = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.2, 0),
      new THREE.MeshBasicMaterial({ color: 0xffa030 })
    );
    flame.position.y = 1.2;
    group.add(flame);

    const light = new THREE.PointLight(0xff9233, 2.5, 21, 1.4);
    light.position.set(0, 1.35, 0);
    group.add(light);

    this.scene.add(group);
    this.torches.push({ x, y, z, light, flameMesh: flame, baseIntensity: 2.5 });
    sound.build();
    notify('🔥 Fogata/Antorcha encendida.');
    return true;
  }

  placeRainCollector(x, y, z, notify) {
    const group = new THREE.Group();
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.34, 0.7, 10),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8 })
    );
    barrel.position.y = 0.35;
    group.add(barrel);
    const waterMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.33, 0.33, 0.06, 10),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2 })
    );
    waterMesh.position.y = 0.62;
    waterMesh.visible = false;
    group.add(waterMesh);
    group.position.set(x, y, z);
    this.scene.add(group);
    this.collectors.push({ x, y, z, waterReady: false, fill: 0, mesh: group, waterMesh });
    sound.build();
    notify('🌧️ Recolector de lluvia colocado. Se llenará cuando llueva.');
    return true;
  }

  placeTrap(x, y, z, notify) {
    const mesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.06, 6, 12),
      new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.9 })
    );
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(x, y + 0.08, z);
    this.scene.add(mesh);
    this.traps.push({ x, y, z, timer: 35, foodReady: false, mesh });
    sound.build();
    notify('🪤 Trampa colocada. Atrapará comida en el bosque en ~35s.');
    return true;
  }

  addMapPin(x, z, notify) {
    this.mapPins.push({ x, z });
    sound.pickup();
    notify('📍 Punto marcado en tu mapa.');
  }

  getElevatedSupport(px, py, pz) {
    let bestY = -Infinity;
    let onWood = false;
    let activeBridge = null;
    let activeBranch = null;
    let branchDistRatio = 0;

    // 0. Walkable building roofs
    for (const r of this.world.roofs) {
      if (Math.abs(px - r.x) <= r.halfW && Math.abs(pz - r.z) <= r.halfD) {
        if (py >= r.y - 0.85 && r.y > bestY) {
          bestY = r.y;
          onWood = false;
        }
      }
    }

    // 1. Platforms
    for (const p of this.platforms) {
      if (Math.abs(px - p.x) <= p.halfW + 0.25 && Math.abs(pz - p.z) <= p.halfD + 0.25) {
        if (py >= p.y - 0.85 && p.y > bestY) {
          bestY = p.y;
          onWood = true;
        }
      }
    }

    // 2. Tree perches & branches
    for (const t of this.world.trees) {
      const d = Math.hypot(px - t.x, pz - t.z);
      if (d <= t.perchRadius + 0.2 && py >= t.climbHeight - 0.85 && t.climbHeight > bestY) {
        bestY = t.climbHeight;
        onWood = true;
        activeBranch = null;
      }

      for (const br of t.branches) {
        if (br.broken) continue;
        const dx = br.endX - br.startX;
        const dz = br.endZ - br.startZ;
        const len2 = dx * dx + dz * dz;
        if (len2 < 0.01) continue;
        const proj = Math.max(0, Math.min(1, ((px - br.startX) * dx + (pz - br.startZ) * dz) / len2));
        const cx = br.startX + proj * dx;
        const cz = br.startZ + proj * dz;
        if (Math.hypot(px - cx, pz - cz) <= br.thickness * 1.4 + 0.32 && py >= br.y - 0.85 && br.y > bestY) {
          bestY = br.y;
          onWood = true;
          activeBranch = br;
          branchDistRatio = proj;
        }
      }
    }

    // 3. Bridges
    for (const b of this.bridges) {
      if (b.broken) continue;
      const dx = b.end.x - b.start.x, dz = b.end.z - b.start.z;
      const len2 = dx * dx + dz * dz;
      if (len2 < 0.01) continue;
      const t = Math.max(0, Math.min(1, ((px - b.start.x) * dx + (pz - b.start.z) * dz) / len2));
      const cx = b.start.x + t * dx, cz = b.start.z + t * dz;
      if (Math.hypot(px - cx, pz - cz) <= b.width * 0.65) {
        const bridgeY = b.start.y + t * (b.end.y - b.start.y);
        if (py >= bridgeY - 0.9 && bridgeY > bestY) {
          bestY = bridgeY;
          onWood = true;
          activeBridge = b;
          activeBranch = null;
        }
      }
    }

    return { y: bestY, onWood, bridge: activeBridge, branch: activeBranch, branchDistRatio };
  }

  update(dt, time, activeBridge, activeBranch, branchDistRatio, playerWeight, isRaining, zombiesList, notify) {
    for (const torch of this.torches) {
      const flicker = Math.sin(time * 11 + torch.x) * 0.22 + Math.cos(time * 17 + torch.z) * 0.14;
      torch.light.intensity = torch.baseIntensity + flicker;
      torch.flameMesh.scale.setScalar(0.9 + flicker * 0.25);
    }

    // Rain collectors
    if (isRaining) {
      for (const c of this.collectors) {
        if (!c.waterReady) {
          c.fill += dt * 8;
          if (c.fill >= 100) {
            c.waterReady = true;
            c.waterMesh.visible = true;
            notify('🌧️ ¡Un recolector de lluvia se llenó de agua!');
          }
        }
      }
    }

    // Forest traps
    for (const tr of this.traps) {
      if (!tr.foodReady) {
        tr.timer -= dt;
        if (tr.timer <= 0) {
          tr.foodReady = true;
          notify('🪤 ¡Una trampa del bosque atrapó comida!');
        }
      }
    }

    // Rope-can alarms
    for (const al of this.alarms) {
      if (al.cooldown > 0) {
        al.cooldown -= dt;
        continue;
      }
      for (const zb of zombiesList) {
        if (zb.dead) continue;
        if (Math.hypot(zb.x - al.x, zb.z - al.z) < 3.6) {
          al.cooldown = 8;
          sound.pickup();
          notify('🔔 ¡ALARMA DE LATAS! Un zombie pasó cerca de tu trampa de alerta.', 'warn');
          break;
        }
      }
    }

    // Unstable bridge
    if (activeBridge && !activeBridge.isStable && !activeBridge.broken) {
      activeBridge.mesh.rotation.z = Math.sin(time * 9) * 0.045;
      activeBridge.stability -= (6 + Math.max(0, playerWeight - 8) * 1.6) * dt;
      activeBridge.creakTimer -= dt;
      if (activeBridge.creakTimer <= 0) {
        sound.woodCreak();
        activeBridge.creakTimer = 0.75;
      }
      if (activeBridge.stability <= 0) {
        activeBridge.broken = true;
        this.scene.remove(activeBridge.mesh);
        sound.woodSnap();
        notify('¡CRACK! El puente inestable se rompió.', 'danger');
      }
    }

    // Branch stability
    if (activeBranch && !activeBranch.broken) {
      const thinness = Math.max(0, 0.36 - activeBranch.thickness) * 4.5;
      const tipRisk = Math.max(0, branchDistRatio - 0.45);
      const stress = thinness * tipRisk * (12 + playerWeight * 1.2);
      if (stress > 1.5) {
        activeBranch.stability -= stress * dt;
        activeBranch.creakTimer -= dt;
        if (activeBranch.creakTimer <= 0) {
          sound.woodCreak();
          activeBranch.creakTimer = 0.85;
          if (activeBranch.stability < 45) notify('¡Esta rama cruje! Acercate al tronco.', 'warn');
        }
        if (activeBranch.stability <= 0) {
          activeBranch.broken = true;
          this.scene.remove(activeBranch.mesh);
          sound.woodSnap();
          notify('¡CRACK! Se rompió la rama.', 'danger');
        }
      }
    }
  }
}
