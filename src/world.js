import * as THREE from 'three';
import { buildSanMiguelNeighborhood, getSanMiguelStreetName, SAN_MIGUEL_STREETS } from './sanMiguelBlock.js';
import { SimsInteriorStreamer } from './simsInteriors.js';
import { buildIconicSanMiguelBuildings } from './iconicBuildings.js';
import { buildStreetLightingSystem } from './streetLights.js';

export const WORLD_HALF = 640;

export function getZoneInfo(x, z) {
  return getSanMiguelStreetName(x, z);
}

export class World {
  constructor(scene) {
    this.scene = scene;
    this.colliders = []; // { minX, maxX, minZ, maxZ, minY, maxY }
    this.doors = []; // { id, x, z, rotY, isOpen, barricadeHp, maxBarricadeHp, mesh, barricadeMesh, pivot }
    this.trees = []; // { id, x, z, trunkRadius, climbHeight, canopyRadius, tier, hasPlatform, foliageMat }
    this.buildings = []; // For minimap: { x, z, w, d, isHome }
    this.roofs = []; // Walkable roofs: { id, x, z, halfW, halfD, y, hasLadder, ladderX, ladderZ, isHome }
    this.lootSpawns = [];
    this.streetLights = [];
    this.interiorStreamer = new SimsInteriorStreamer();

    this._buildGround();
    this._buildPlayerHouse();
    this._buildSuburbs();
    this._buildCity();
    this._buildForest();
    this._buildEnvironmentDetails();
    this.iconicBuildings = buildIconicSanMiguelBuildings(this);
    this.streetLighting = buildStreetLightingSystem(this.scene);
  }

  _buildEnvironmentDetails() {
    // 1. Forest ground details: rocks, low bushes & fallen logs
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4028, roughness: 0.95 });
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.95 });
    const bushMat = new THREE.MeshStandardMaterial({ color: 0x264d24, roughness: 0.95 });
    let s = 918273;
    const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

    for (let i = 0; i < 65; i++) {
      const rx = (rnd() - 0.5) * 240;
      const rz = 28 + rnd() * 115;
      if (Math.abs(rx) < 4) continue;
      if (i % 3 === 0) {
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 + rnd() * 0.65, 0), rockMat);
        rock.scale.y = 0.6;
        rock.position.set(rx, 0.22, rz);
        rock.rotation.y = rnd() * Math.PI;
        this.scene.add(rock);
      } else if (i % 3 === 1) {
        const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6 + rnd() * 0.5, 0), bushMat);
        bush.scale.y = 0.7;
        bush.position.set(rx, 0.35, rz);
        this.scene.add(bush);
      } else {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 2.2 + rnd() * 1.4, 6), trunkMat);
        log.rotation.z = Math.PI / 2;
        log.rotation.y = rnd() * Math.PI;
        log.position.set(rx, 0.18, rz);
        this.scene.add(log);
      }
    }
  }

  _buildDrivableCar() {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.25 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.5 });
    const bumperMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.7 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.95 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.7, roughness: 0.3 });

    // Lower chassis & hood
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.72, 4.4), bodyMat);
    body.position.y = 0.62;
    body.castShadow = true;
    group.add(body);

    // Cabin + windshield/rear window
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.68, 2.25), bodyMat);
    cabin.position.set(0, 1.28, -0.2);
    cabin.castShadow = true;
    group.add(cabin);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.48, 1.95), glassMat);
    glass.position.set(0, 1.28, -0.2);
    group.add(glass);

    // Front & rear bumpers
    const fBump = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.24, 0.24), bumperMat);
    fBump.position.set(0, 0.38, 2.22);
    const rBump = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.24, 0.24), bumperMat);
    rBump.position.set(0, 0.38, -2.22);
    group.add(fBump, rBump);

    // 4 wheels with rims
    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 12);
    const rimGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.3, 10);
    for (const [wx, wz] of [[-1.02, 1.35], [1.02, 1.35], [-1.02, -1.35], [1.02, -1.35]]) {
      const wheel = new THREE.Mesh(wheelGeo, tireMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.36, wz);
      const rim = new THREE.Mesh(rimGeo, rimMat);
      wheel.add(rim);
      group.add(wheel);
    }

    // Headlight & taillight lenses
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const tlMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    for (const sx of [-0.72, 0.72]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.08), hlMat);
      hl.position.set(sx, 0.68, 2.21);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.08), tlMat);
      tl.position.set(sx, 0.68, -2.21);
      group.add(hl, tl);
    }

    // Headlights SpotLight
    const headLight = new THREE.SpotLight(0xfff4cc, 2.8, 42, Math.PI / 4.8, 0.5, 1.2);
    headLight.position.set(0, 0.85, 2.2);
    const target = new THREE.Object3D();
    target.position.set(0, 0.2, 18);
    group.add(headLight, target);
    headLight.target = target;

    group.position.set(12, 0, 0);
    group.rotation.y = Math.PI / 2;
    this.scene.add(group);

    this.drivableCar = {
      x: 12,
      z: 0,
      rotY: Math.PI / 2,
      speed: 0,
      mesh: group
    };
  }

  _buildGround() {
    // Full 1:1 San Miguel base ground (covers 20+ blocks in every direction)
    const groundGeo = new THREE.PlaneGeometry(WORLD_HALF * 2 + 200, WORLD_HALF * 2 + 200);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x2f3b2c, roughness: 0.96 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);
  }

  _addBoxCollider(x, y, z, w, h, d) {
    this.colliders.push({
      minX: x - w / 2,
      maxX: x + w / 2,
      minY: y - h / 2,
      maxY: y + h / 2,
      minZ: z - d / 2,
      maxZ: z + d / 2
    });
  }

  _addWall(x, y, z, w, h, d, color = 0x9ca3af) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color, roughness: 0.85 })
    );
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    this._addBoxCollider(x, y, z, w, h, d);
    return mesh;
  }

  _addDoor(x, z, rotY = 0) {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0, z);
    pivot.rotation.y = rotY;

    const doorMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 2.5, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.8 })
    );
    doorMesh.position.set(0.9, 1.25, 0);
    doorMesh.castShadow = true;
    pivot.add(doorMesh);

    // Barricade planks (hidden until barricaded)
    const barricadeGroup = new THREE.Group();
    const plankMat = new THREE.MeshStandardMaterial({ color: 0xb4824b, roughness: 0.9 });
    for (let i = 0; i < 3; i++) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 0.12), plankMat);
      plank.position.set(0.9, 0.65 + i * 0.65, 0.16);
      plank.rotation.z = (i - 1) * 0.08;
      barricadeGroup.add(plank);
    }
    barricadeGroup.visible = false;
    pivot.add(barricadeGroup);

    this.scene.add(pivot);

    const door = {
      id: `door_${this.doors.length}`,
      x: x + Math.cos(rotY) * 0.9,
      z: z - Math.sin(rotY) * 0.9,
      originX: x,
      originZ: z,
      rotY,
      isOpen: false,
      barricadeHp: 0,
      maxBarricadeHp: 100,
      pivot,
      mesh: doorMesh,
      barricadeMesh: barricadeGroup
    };
    this.doors.push(door);
    return door;
  }

  _buildEnterableHouse(cx, cz, w, d, wallColor, roofColor, isHome = false, doorSides = ['north', 'south']) {
    const h = 3.4;
    const t = 0.35;
    const doorW = 2.0;

    // Floor
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.12, d),
      new THREE.MeshStandardMaterial({ color: 0x5c4738, roughness: 0.9 })
    );
    floor.position.set(cx, 0.06, cz);
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Roof
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.6, 0.35, d + 0.6),
      new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.85 })
    );
    roof.position.set(cx, h + 0.15, cz);
    roof.castShadow = true;
    roof.receiveShadow = true;
    this.scene.add(roof);

    // North wall (z = cz - d/2)
    if (doorSides.includes('north')) {
      const segW = (w - doorW) / 2;
      this._addWall(cx - doorW / 2 - segW / 2, h / 2, cz - d / 2, segW, h, t, wallColor);
      this._addWall(cx + doorW / 2 + segW / 2, h / 2, cz - d / 2, segW, h, t, wallColor);
      this._addWall(cx, h - 0.4, cz - d / 2, doorW, 0.8, t, wallColor);
      this._addDoor(cx - 0.9, cz - d / 2, 0);
    } else {
      this._addWall(cx, h / 2, cz - d / 2, w, h, t, wallColor);
    }

    // South wall (z = cz + d/2)
    if (doorSides.includes('south')) {
      const segW = (w - doorW) / 2;
      this._addWall(cx - doorW / 2 - segW / 2, h / 2, cz + d / 2, segW, h, t, wallColor);
      this._addWall(cx + doorW / 2 + segW / 2, h / 2, cz + d / 2, segW, h, t, wallColor);
      this._addWall(cx, h - 0.4, cz + d / 2, doorW, 0.8, t, wallColor);
      this._addDoor(cx - 0.9, cz + d / 2, 0);
    } else {
      this._addWall(cx, h / 2, cz + d / 2, w, h, t, wallColor);
    }

    // West & East walls
    this._addWall(cx - w / 2, h / 2, cz, t, h, d, wallColor);
    this._addWall(cx + w / 2, h / 2, cz, t, h, d, wallColor);

    this.buildings.push({ x: cx, z: cz, w, d, isHome });

    // Register walkable roof + metal side ladder on east wall
    const roofY = h + 0.34;
    const ladderX = cx + w / 2 + 0.25;
    const ladderZ = cz;
    const ladderGroup = new THREE.Group();
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.5, roughness: 0.5 });
    for (const sz of [-0.24, 0.24]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, roofY, 0.06), metalMat);
      rail.position.set(0, roofY / 2, sz);
      ladderGroup.add(rail);
    }
    for (let y = 0.4; y < roofY; y += 0.45) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.48), metalMat);
      rung.position.set(0, y, 0);
      ladderGroup.add(rung);
    }
    ladderGroup.position.set(ladderX, 0, ladderZ);
    this.scene.add(ladderGroup);

    this.roofs.push({
      id: `roof_${this.roofs.length}`,
      x: cx,
      z: cz,
      halfW: w / 2 + 0.3,
      halfD: d / 2 + 0.3,
      y: roofY,
      hasLadder: true,
      ladderX,
      ladderZ,
      isHome
    });
  }

  _buildPlayerHouse() {
    // Handled cleanly inside buildSanMiguelNeighborhood (1819 Rosetti at x=0, z=14)
  }

  _buildSuburbs() {
    // Handled inside buildSanMiguelNeighborhood
  }

  _buildCity() {
    this.streets = SAN_MIGUEL_STREETS;
    buildSanMiguelNeighborhood(this);
  }

  _addTree(x, z, tier) {
    // Tiers: 'short' (3.2m), 'medium' (5.8m), 'tall' (8.6m), 'giant' (11.5m)
    const configs = {
      short: { climbH: 3.2, trunkR: 0.42, canopyR: 2.3, color: 0x2d5a27 },
      medium: { climbH: 5.8, trunkR: 0.52, canopyR: 2.8, color: 0x234f1e },
      tall: { climbH: 8.6, trunkR: 0.62, canopyR: 3.2, color: 0x1b4332 },
      giant: { climbH: 11.5, trunkR: 0.78, canopyR: 3.8, color: 0x143628 }
    };
    const cfg = configs[tier];

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(cfg.trunkR * 0.75, cfg.trunkR, cfg.climbH + 0.8, 7),
      new THREE.MeshStandardMaterial({ color: 0x4a3525, roughness: 0.95 })
    );
    trunk.position.set(x, (cfg.climbH + 0.8) / 2, z);
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    this.scene.add(trunk);

    // Foliage layers (3 distinct tree species: pine, oak, autumn — all transparent-capable!)
    const species = Math.abs(Math.floor(x * 7 + z * 13)) % 3;
    const foliageColors = [cfg.color, 0x3b6e28, 0x7c6f28];
    const foliageMat = new THREE.MeshStandardMaterial({
      color: foliageColors[species],
      roughness: 0.9,
      transparent: true,
      opacity: 1.0
    });

    if (species === 0) {
      // Pine / Conifer
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(cfg.canopyR, cfg.canopyR * 1.4, 7), foliageMat);
      c1.position.set(x, cfg.climbH + cfg.canopyR * 0.65, z);
      c1.castShadow = true;
      this.scene.add(c1);
      const c2 = new THREE.Mesh(new THREE.ConeGeometry(cfg.canopyR * 0.75, cfg.canopyR * 1.2, 7), foliageMat);
      c2.position.set(x, cfg.climbH + cfg.canopyR * 1.3, z);
      c2.castShadow = true;
      this.scene.add(c2);
    } else if (species === 1) {
      // Oak / Round leafy crown
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(cfg.canopyR * 0.92, 1), foliageMat);
      crown.position.set(x, cfg.climbH + cfg.canopyR * 0.7, z);
      crown.castShadow = true;
      this.scene.add(crown);
    } else {
      // Autumn / Wide multi-cluster canopy
      const mainC = new THREE.Mesh(new THREE.IcosahedronGeometry(cfg.canopyR * 0.85, 0), foliageMat);
      mainC.position.set(x, cfg.climbH + cfg.canopyR * 0.65, z);
      mainC.castShadow = true;
      this.scene.add(mainC);
      const sideC = new THREE.Mesh(new THREE.IcosahedronGeometry(cfg.canopyR * 0.55, 0), foliageMat);
      sideC.position.set(x + cfg.canopyR * 0.45, cfg.climbH + cfg.canopyR * 0.45, z - 0.3);
      this.scene.add(sideC);
    }

    // Climbable branch ring / perch visual at climbH
    const perch = new THREE.Mesh(
      new THREE.CylinderGeometry(cfg.trunkR + 0.55, cfg.trunkR + 0.45, 0.22, 8),
      new THREE.MeshStandardMaterial({ color: 0x5c4028, roughness: 0.95 })
    );
    perch.position.set(x, cfg.climbH - 0.11, z);
    perch.receiveShadow = true;
    this.scene.add(perch);

    // Trunk collider
    this._addBoxCollider(x, cfg.climbH / 2, z, cfg.trunkR * 1.6, cfg.climbH, cfg.trunkR * 1.6);

    // Physical walkable branches radiating from trunk at climbH
    const branches = [];
    const branchCount = tier === 'short' ? 2 : tier === 'medium' ? 3 : 4;
    const branchMat = new THREE.MeshStandardMaterial({ color: 0x523721, roughness: 0.95 });
    for (let i = 0; i < branchCount; i++) {
      const angle = (i / branchCount) * Math.PI * 2 + (x * 0.37 + z * 0.19);
      const len = 2.0 + ((i + Math.abs(Math.floor(x))) % 3) * 0.55;
      const thickness = 0.22 + ((i + Math.abs(Math.floor(z))) % 3) * 0.09; // 0.22 (thin) to 0.40 (thick)

      const bx = x + Math.cos(angle) * (len * 0.5 + cfg.trunkR * 0.5);
      const bz = z + Math.sin(angle) * (len * 0.5 + cfg.trunkR * 0.5);

      const bMesh = new THREE.Mesh(
        new THREE.BoxGeometry(len, thickness * 0.7, thickness * 1.6),
        branchMat
      );
      bMesh.position.set(bx, cfg.climbH - thickness * 0.35, bz);
      bMesh.rotation.y = -angle;
      bMesh.castShadow = true;
      bMesh.receiveShadow = true;
      this.scene.add(bMesh);

      branches.push({
        startX: x,
        startZ: z,
        endX: x + Math.cos(angle) * (len + cfg.trunkR * 0.5),
        endZ: z + Math.sin(angle) * (len + cfg.trunkR * 0.5),
        y: cfg.climbH,
        length: len + cfg.trunkR * 0.5,
        thickness, // higher = denser/more stable
        stability: 100,
        broken: false,
        creakTimer: 0,
        mesh: bMesh
      });
    }

    // 3 climb categories: 'always' (short/medium), 'skill' (tall — needs Climbing Lv.2 or Ladder), 'unclimbable' (giant — Ladder or bridge only!)
    const climbCategory = tier === 'giant' ? 'unclimbable' : tier === 'tall' ? 'skill' : 'always';

    const tree = {
      id: `tree_${this.trees.length}`,
      x,
      z,
      trunkRadius: cfg.trunkR,
      climbHeight: cfg.climbH,
      perchRadius: cfg.trunkR + 0.95,
      canopyRadius: cfg.canopyR,
      tier,
      climbCategory,
      hasPlatform: false,
      hasLadder: false,
      foliageMat,
      branches
    };
    this.trees.push(tree);
    return tree;
  }

  updateFoliageTransparency(px, py, pz) {
    for (const t of this.trees) {
      const distXZ = Math.hypot(px - t.x, pz - t.z);
      const nearCanopy = distXZ < t.canopyRadius + 3.2 && py > t.climbHeight - 2.5;
      const targetOpacity = nearCanopy ? 0.18 : 1.0;
      t.foliageMat.opacity += (targetOpacity - t.foliageMat.opacity) * 0.15;
    }
  }

  _buildForest() {
    // 1. Hand-crafted "staircase" clusters just across Rosetti (z < -26)
    this._addTree(-9, -34, 'short');
    this._addTree(-13.5, -38.5, 'medium');
    this._addTree(-18, -43, 'tall');
    this._addTree(-23, -47.5, 'giant');

    this._addTree(10, -35, 'short');
    this._addTree(14, -40, 'tall');
    this._addTree(19.6, -40.5, 'tall');
    this._addTree(24, -36.5, 'medium');

    // Lush trees inside the inner courtyards of your San Miguel block (like the satellite photo!)
    this._addTree(-26, 46, 'medium');
    this._addTree(16, 44, 'tall');
    this._addTree(26, 54, 'short');
    this._addTree(2, -16, 'tall'); // Big tree grove directly across Rosetti!
    this._addTree(9, -18, 'medium');

    // 2. Procedural forest north of Dorrego (z < -102), NEVER spawning on any street asphalt!
    let seed = 421337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const isOnStreet = (x, z) => {
      if (Math.abs(z - 0) < 8 || Math.abs(z + 88) < 8) return true; // Rosetti & Dorrego
      if (Math.abs(x + 56) < 8 || Math.abs(x - 56) < 8 || Math.abs(x - 168) < 13) return true; // Roca, España, Tribulato
      return false;
    };

    const tiers = ['short', 'short', 'medium', 'medium', 'tall', 'tall', 'giant'];
    for (let i = 0; i < 120; i++) {
      const x = (rand() - 0.5) * 240;
      const z = -104 - rand() * 115; // strictly north of Dorrego street!
      if (isOnStreet(x, z)) continue;

      let tooClose = false;
      for (const t of this.trees) {
        if ((t.x - x) ** 2 + (t.z - z) ** 2 < 20) { tooClose = true; break; }
      }
      if (tooClose) continue;
      this._addTree(x, z, tiers[Math.floor(rand() * tiers.length)]);
    }
  }
}
