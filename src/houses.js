import * as THREE from 'three';
import { overlapsIconicBuilding } from './iconicBuildings.js';
import {
  flatMat,
  makeWindowMat,
  createPanelTexture,
  addDetailedWindow,
  addRibbedAwning,
  addBalcony,
  addACUnit,
  addRoofDetails
} from './architectureKit.js';
import { buildPlayerHomeInterior, buildRandomNeighborInterior } from './simsInteriors.js';

// Reusable architectural materials
const MATS = {
  roofTile: new THREE.MeshStandardMaterial({ color: 0x6e3b2b, roughness: 0.88 }),
  roofFlat: new THREE.MeshStandardMaterial({ color: 0x525866, roughness: 0.9 }),
  woodDark: new THREE.MeshStandardMaterial({ color: 0x5c3822, roughness: 0.85 }),
  windowGlass: new THREE.MeshStandardMaterial({ color: 0x334e68, roughness: 0.25, metalness: 0.35 }),
  windowFrame: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 }),
  fenceDark: new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.7, metalness: 0.4 }),
  concrete: new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.92 }),
  waterTank: new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.5 })
};

function addWindow(group, x, y, z, w = 1.2, h = 1.1, rotY = 0) {
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, h + 0.14, 0.1), MATS.windowFrame);
  frame.position.set(x, y, z);
  frame.rotation.y = rotY;
  const glass = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), MATS.windowGlass);
  frame.add(glass);
  group.add(frame);
}

function addWaterTank(group, x, y, z) {
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.95, 10), MATS.waterTank);
  tank.position.set(x, y + 0.48, z);
  tank.castShadow = true;
  group.add(tank);
}

function addParkedCar(group, x, z, color, rotY = 0) {
  const car = new THREE.Group();
  car.position.set(x, 0, z);
  car.rotation.y = rotY;
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.72, 3.6),
    new THREE.MeshStandardMaterial({ color, roughness: 0.5 })
  );
  body.position.y = 0.52;
  body.castShadow = true;
  car.add(body);
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.58, 1.9),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3 })
  );
  cabin.position.set(0, 1.12, -0.15);
  cabin.castShadow = true;
  car.add(cabin);
  group.add(car);
}

/**
 * 1819 Rosetti — Tu complejo de departamentos (derecha de la foto 1):
 * - 2 pisos color crema/beige, techo de tejas con gable central de madera
 * - Escalera exterior central que sube al 2do piso (departamento de arriba del medio)
 * - Patio delantero con rejas y 2 autos estacionados (blanco y rojo)
 * Spawnea al jugador en (cx, 3.15, cz - 1.2)
 */
export function buildRosettiHome(world, cx, cz) {
  const group = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe6dcc3, roughness: 0.88 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x7a6552, roughness: 0.9 });

  const w = 11.5;
  const d = 7.6;
  const floor1H = 3.0;
  const floor2H = 3.0;

  // Ground floor solid wings (left & right apartments), facing -Z toward Calle Rosetti (z = 0)
  const wingW = 4.0;
  world._addWall(cx - 3.7, floor1H / 2, cz + 1.2, wingW, floor1H, d, 0xe6dcc3);
  world._addWall(cx + 3.7, floor1H / 2, cz + 1.2, wingW, floor1H, d, 0xe6dcc3);
  // Back wall of ground floor center
  world._addWall(cx, floor1H / 2, cz + 4.8, 3.6, floor1H, 0.4, 0xd9ceb4);

  // 2nd Floor slab (walkable!)
  const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.25, d), floorMat);
  slab.position.set(cx, floor1H, cz + 1.2);
  slab.receiveShadow = true;
  slab.castShadow = true;
  group.add(slab);

  // Register 2nd floor as walkable elevated surface
  world.roofs.push({
    id: 'rosetti_floor2',
    x: cx,
    z: cz + 1.2,
    halfW: w / 2,
    halfD: d / 2,
    y: floor1H + 0.14,
    hasLadder: false,
    ladderX: -999,
    ladderZ: -999,
    isHome: true
  });

  // 2nd Floor: Left & Right rooms + Middle apartment (where player spawns!)
  const y2 = floor1H + floor2H / 2;
  // Back wall (+Z, toward backyard)
  world._addWall(cx, y2, cz + 4.8, w, floor2H, 0.35, 0xe6dcc3);
  // Side walls
  world._addWall(cx - w / 2, y2, cz + 1.2, 0.35, floor2H, d, 0xe6dcc3);
  world._addWall(cx + w / 2, y2, cz + 1.2, 0.35, floor2H, d, 0xe6dcc3);
  // Interior partitions separating middle apt from side apts
  world._addWall(cx - 2.1, y2, cz + 1.5, 0.28, floor2H, 6.4, 0xd6cbb2);
  world._addWall(cx + 2.1, y2, cz + 1.5, 0.28, floor2H, 6.4, 0xd6cbb2);
  // Front wall of 2nd floor (-Z, facing Calle Rosetti!) with doorway in the middle
  world._addWall(cx - 3.9, y2, cz - 2.5, 3.7, floor2H, 0.35, 0xe6dcc3);
  world._addWall(cx + 3.9, y2, cz - 2.5, 3.7, floor2H, 0.35, 0xe6dcc3);
  // Doorway header
  world._addWall(cx, floor1H + 2.65, cz - 2.5, 4.2, 0.7, 0.35, 0x5c3822);

  // Front balcony landing at top of stairs (facing Rosetti)
  const landing = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.2, 1.6), MATS.concrete);
  landing.position.set(cx, floor1H, cz - 3.3);
  landing.receiveShadow = true;
  group.add(landing);
  world.roofs.push({
    id: 'rosetti_landing',
    x: cx,
    z: cz - 3.3,
    halfW: 1.8,
    halfD: 0.9,
    y: floor1H + 0.12,
    hasLadder: false,
    ladderX: -999,
    ladderZ: -999,
    isHome: true
  });

  // Exterior central staircase leading down to the front yard & Calle Rosetti!
  const steps = 10;
  for (let i = 0; i < steps; i++) {
    const sy = ((steps - i) / steps) * floor1H;
    const sz = cz - 4.1 - i * 0.42;
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.24, 0.46), MATS.concrete);
    step.position.set(cx, sy - 0.12, sz);
    step.castShadow = true;
    step.receiveShadow = true;
    group.add(step);
    world.roofs.push({
      id: `rosetti_step_${i}`,
      x: cx,
      z: sz,
      halfW: 0.85,
      halfD: 0.32,
      y: sy,
      hasLadder: false,
      ladderX: -999,
      ladderZ: -999,
      isHome: true
    });
  }

  // Pitched tile roof + dark wood central gable (facing Rosetti!)
  const roofMain = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.45, d + 1.0), MATS.roofTile);
  roofMain.position.set(cx, floor1H + floor2H + 0.22, cz + 1.2);
  roofMain.castShadow = true;
  group.add(roofMain);

  const gable = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.5, 4), MATS.woodDark);
  gable.rotation.y = Math.PI / 4;
  gable.position.set(cx, floor1H + floor2H + 0.9, cz - 1.8);
  group.add(gable);

  // Detailed 3D Windows & Split AC units on 1819 Rosetti front facade!
  const rosettiWin = makeWindowMat(0x2a4365, 0xfef08a);
  addDetailedWindow(group, cx - 3.9, floor1H + 1.6, cz - 2.72, Math.PI, 1.5, 1.25, 0xe2e8f0, rosettiWin, true);
  addDetailedWindow(group, cx + 3.9, floor1H + 1.6, cz - 2.72, Math.PI, 1.5, 1.25, 0xe2e8f0, rosettiWin, true);
  addDetailedWindow(group, cx - 3.7, 1.6, cz - 2.68, Math.PI, 1.35, 1.15, 0xe2e8f0, rosettiWin, false);
  addDetailedWindow(group, cx + 3.7, 1.6, cz - 2.68, Math.PI, 1.35, 1.15, 0xe2e8f0, rosettiWin, false);
  addACUnit(group, cx, floor1H + 2.2, cz - 2.72, Math.PI);
  addACUnit(group, cx - 4.9, 2.2, cz - 2.72, Math.PI);

  // Front yard paved floor & iron gate/pillars + parked white & red cars facing Rosetti
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(w + 1, 7.0), MATS.concrete);
  yard.rotation.x = -Math.PI / 2;
  yard.position.set(cx, 0.16, cz - 6.0);
  yard.receiveShadow = true;
  group.add(yard);

  // Pillars & fence along Rosetti street (center gate open for walking out to Rosetti!)
  world._addWall(cx - 5.5, 1.1, cz - 9.0, 0.6, 2.2, 0.6, 0x78716c);
  world._addWall(cx + 5.5, 1.1, cz - 9.0, 0.6, 2.2, 0.6, 0x78716c);
  world._addWall(cx - 3.2, 0.9, cz - 9.0, 3.8, 1.8, 0.14, 0x262b33);
  world._addWall(cx + 3.5, 0.9, cz - 9.0, 3.4, 1.8, 0.14, 0x262b33);

  addParkedCar(group, cx - 3.2, cz - 6.3, 0xe5e7eb, Math.PI + 0.04); // White Gol
  addParkedCar(group, cx + 3.4, cz - 6.5, 0xb91c1c, Math.PI - 0.05); // Red car

  // Warm interior light in player's 2nd floor middle apartment
  const lamp = new THREE.PointLight(0xffd28a, 1.6, 14);
  lamp.position.set(cx, floor1H + 2.4, cz + 1.2);
  group.add(lamp);

  // Side ladder to roof
  const roofY = floor1H + floor2H + 0.45;
  world.roofs.push({
    id: 'rosetti_roof',
    x: cx,
    z: cz + 1.2,
    halfW: w / 2 + 0.4,
    halfD: d / 2 + 0.4,
    y: roofY,
    hasLadder: true,
    ladderX: cx + w / 2 + 0.35,
    ladderZ: cz + 1.2,
    isHome: true
  });

  // Register Player Home Sims-style lazy interior inside 2nd-floor middle apartment!
  if (world.interiorStreamer) {
    const homeInteriorSlot = new THREE.Group();
    homeInteriorSlot.position.set(cx, floor1H + 0.14, cz + 1.2);
    group.add(homeInteriorSlot);
    world.interiorStreamer.register({
      id: 'player_home_rosetti',
      doorX: cx,
      doorZ: cz + 1.2,
      interiorSlot: homeInteriorSlot,
      cutawayGroup: null,
      autoOpen: true,
      builder: () => buildPlayerHomeInterior(4.0, 6.2, 2.9)
    });
  }

  world.scene.add(group);
  world.buildings.push({ x: cx, z: cz, w, d: d + 4, isHome: true });
}

/**
 * Reusable nice neighborhood houses (inspired by San Miguel photos):
 * style: 'green' | 'corner2story' | 'brick' | 'cream'
 */
export function buildNiceHouse(world, cx, cz, w, d, style = 'cream', rotY = 0) {
  if (overlapsIconicBuilding(cx, cz, w, d)) return;
  const group = new THREE.Group();
  group.position.set(cx, 0, cz);
  group.rotation.y = rotY;

  const isTwoStory = style === 'corner2story';
  const h = isTwoStory ? 5.8 : 3.5;

  const palette = {
    green: 0x1e4631,
    corner2story: 0xcbd5e1,
    brick: 0xb45309,
    cream: 0xe6dcc8,
    terracotta: 0xc26a4a,
    slate: 0x64748b
  };
  const wallColor = palette[style] || 0xe6dcc8;

  let bodyMat;
  if (style === 'brick') {
    bodyMat = new THREE.MeshStandardMaterial({ map: createPanelTexture('#b45309', '#7c2d12', 8, 12), roughness: 0.85 });
  } else if (style === 'slate') {
    bodyMat = new THREE.MeshStandardMaterial({ map: createPanelTexture('#64748b', '#475569', 6, 8), roughness: 0.82 });
  } else {
    bodyMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.84 });
  }

  // Cutaway exterior group (hidden Sims-style when player approaches front door!)
  const cutawayGroup = new THREE.Group();
  group.add(cutawayGroup);

  const interiorSlot = new THREE.Group();
  group.add(interiorSlot);

  // Main body + horizontal molding band to break the box silhouette!
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bodyMat);
  body.position.set(0, h / 2, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  cutawayGroup.add(body);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.48, d + 0.16), flatMat(0x475569));
  plinth.position.set(0, 0.24, 0);
  cutawayGroup.add(plinth);

  const swapXZ = Math.abs(Math.sin(rotY)) > 0.707;
  world._addBoxCollider(cx, h / 2, cz, swapXZ ? d : w, h, swapXZ ? w : d);

  // Roof: either flat terrace with full Argentine roof details OR sloped tile roof + chimney
  if (style === 'green' || style === 'slate' || isTwoStory) {
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 0.36, d + 0.35), flatMat(0x94a3b8));
    cornice.position.set(0, h + 0.18, 0);
    cutawayGroup.add(cornice);
    addRoofDetails(cutawayGroup, 0, h + 0.36, 0, w, d);
  } else {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.65, 0.38, d + 0.65), MATS.roofTile);
    roof.position.set(0, h + 0.22, 0);
    roof.rotation.x = 0.09;
    roof.castShadow = true;
    cutawayGroup.add(roof);

    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.35, 0.58), flatMat(0x9a3412));
    chimney.position.set(w * 0.28, h + 0.75, -d * 0.2);
    cutawayGroup.add(chimney);
    addWaterTank(cutawayGroup, -w * 0.25, h + 0.38, -d * 0.2);
  }

  // Detailed 3D Windows + Flower Planters + Balcony on 2-story!
  const winMat = makeWindowMat(0x1e293b, 0xfde68a);
  addDetailedWindow(cutawayGroup, -w * 0.27, 1.85, d / 2 + 0.04, 0, 1.35, 1.35, 0xe2e8f0, winMat, style !== 'brick');
  addDetailedWindow(cutawayGroup, w * 0.27, 1.85, d / 2 + 0.04, 0, 1.35, 1.35, 0xe2e8f0, winMat, style === 'cream');

  if (isTwoStory) {
    addBalcony(cutawayGroup, 0, 3.25, d / 2, 0, w * 0.72, 0.95, 0xf1f5f9, 0x1e293b);
    addDetailedWindow(cutawayGroup, -w * 0.24, 4.35, d / 2 + 0.04, 0, 1.35, 1.45, 0x475569, winMat, false);
    addDetailedWindow(cutawayGroup, w * 0.24, 4.35, d / 2 + 0.04, 0, 1.35, 1.45, 0x475569, winMat, false);
  } else if (style === 'brick' || style === 'terracotta') {
    addRibbedAwning(cutawayGroup, w * 0.27, 2.75, d / 2 + 0.05, 0, 2.1, 1.05, 0xb91c1c, 0xfef2f2);
  }

  // Front door with portico trim + detailed Split AC unit
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.22, 2.3, 0.16), MATS.woodDark);
  doorFrame.position.set(0, 1.15, d / 2 + 0.06);
  cutawayGroup.add(doorFrame);

  addACUnit(cutawayGroup, w * 0.34, isTwoStory ? 4.8 : 2.75, d / 2 + 0.04, 0);

  // Register with Sims-style Proximity Interior Streamer (lazy load <6.2m, dispose >7.2m!)
  if (world.interiorStreamer) {
    const doorWorldX = cx + Math.sin(rotY) * (d / 2 + 1.4);
    const doorWorldZ = cz + Math.cos(rotY) * (d / 2 + 1.4);
    const lotId = `lot_${Math.round(cx)}_${Math.round(cz)}_${style}`;
    world.interiorStreamer.register({
      id: lotId,
      doorX: doorWorldX,
      doorZ: doorWorldZ,
      interiorSlot,
      cutawayGroup,
      builder: () => buildRandomNeighborInterior(lotId, w, d, Math.min(3.5, h))
    });
  }

  // Front wrought-iron fence with stone/concrete pillars
  const fence = new THREE.Mesh(new THREE.BoxGeometry(w, 0.95, 0.12), MATS.fenceDark);
  fence.position.set(0, 0.48, d / 2 + 1.25);
  group.add(fence);
  for (const px of [-w / 2, 0, w / 2]) {
    if (px === 0) continue;
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.4, 0.38), MATS.concrete);
    pillar.position.set(px, 0.7, d / 2 + 1.25);
    group.add(pillar);
  }

  // Walkable roof
  const roofY = h + 0.4;
  world.roofs.push({
    id: `roof_${world.roofs.length}`,
    x: cx,
    z: cz,
    halfW: (swapXZ ? d : w) / 2 + 0.3,
    halfD: (swapXZ ? w : d) / 2 + 0.3,
    y: roofY,
    hasLadder: false,
    ladderX: -999,
    ladderZ: -999,
    isHome: false
  });

  world.scene.add(group);
  world.buildings.push({ x: cx, z: cz, w: swapXZ ? d : w, d: swapXZ ? w : d, isHome: false });
}
