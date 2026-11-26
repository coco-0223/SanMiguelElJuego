import * as THREE from 'three';

function createKangarooSignTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Off-white concrete entrance tower
  ctx.fillStyle = '#ecebe6';
  ctx.fillRect(0, 0, 512, 512);

  // KANGAROO title
  ctx.fillStyle = '#18181b';
  ctx.font = '900 66px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KANGAROO', 256, 120);

  // Stylized Kangaroo silhouette
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.ellipse(260, 250, 42, 62, 0.35, 0, Math.PI * 2); // torso
  ctx.fill();
  ctx.beginPath();
  ctx.arc(285, 175, 22, 0, Math.PI * 2); // head
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(225, 290);
  ctx.quadraticCurveTo(160, 325, 125, 285); // tail
  ctx.lineWidth = 18;
  ctx.strokeStyle = '#18181b';
  ctx.stroke();
  ctx.fillRect(245, 295, 45, 22); // feet

  // FIGHT & FITNESS banner
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(24, 375, 464, 72);
  ctx.fillStyle = '#18181b';
  ctx.font = '800 32px sans-serif';
  ctx.fillText('= FIGHT & FITNESS =', 256, 422);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * KANGAROO — FIGHT & FITNESS (Esquina Av. Concejal Tribulato y Rosetti)
 * Placed at (cx, cz) facing -X (toward Av. Concejal Tribulato!)
 */
export function buildKangarooGym(world, cx = 194, cz = -14) {
  const scene = world.scene;
  const group = new THREE.Group();
  group.position.set(cx, 0, cz);

  const W = 24; // depth along X (west to east)
  const D = 22; // width along Z (north to south, facing Tribulato)
  const H = 6.0;

  const greyWallMat = new THREE.MeshStandardMaterial({ color: 0x7a8088, roughness: 0.88 });
  const darkFloorMat = new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.92 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xd93829, roughness: 0.55 });
  const limeMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.5 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, metalness: 0.6, roughness: 0.4 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, transparent: true, opacity: 0.35, roughness: 0.2 });

  // 1. Floor (black gym rubber tiles) & Ceiling
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.16, D), darkFloorMat);
  floor.position.set(0, 0.08, 0);
  floor.receiveShadow = true;
  group.add(floor);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, 0.35, D + 0.6), greyWallMat);
  roof.position.set(0, H + 0.17, 0);
  roof.castShadow = true;
  group.add(roof);

  world.roofs.push({
    id: 'kangaroo_roof',
    x: cx, z: cz, halfW: W / 2 + 0.3, halfD: D / 2 + 0.3,
    y: H + 0.35, hasLadder: true, ladderX: cx + W / 2 + 0.4, ladderZ: cz, isHome: false
  });

  // 2. Perimeter Walls (West face X = -W/2 faces Tribulato with wide entrance + red door!)
  // Back (East), North, South walls
  world._addWall(cx + W / 2, H / 2, cz, 0.4, H, D, 0x7a8088);
  world._addWall(cx, H / 2, cz - D / 2, W, H, 0.4, 0x7a8088);
  world._addWall(cx, H / 2, cz + D / 2, W, H, 0.4, 0x7a8088);

  // Front (West, facing Tribulato) left & right wings with big windows + open doorway in center (z = 0, width 3.6m)
  world._addWall(cx - W / 2, 0.6, cz - 6.4, 0.4, 1.2, 9.2, 0x7a8088);
  world._addWall(cx - W / 2, 0.6, cz + 6.4, 0.4, 1.2, 9.2, 0x7a8088);
  world._addWall(cx - W / 2, H - 0.6, cz, 0.4, 1.2, D, 0x7a8088);
  // Front glass windows
  const winL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.6, 8.8), glassMat);
  winL.position.set(-W / 2, 3.0, -6.4);
  const winR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.6, 8.8), glassMat);
  winR.position.set(-W / 2, 3.0, 6.4);
  group.add(winL, winR);

  // Iconic White Entrance Tower + KANGAROO Sign + Red Door Frame (Foto 4!)
  const signTower = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 3.2, 4.4),
    new THREE.MeshStandardMaterial({ map: createKangarooSignTexture(), roughness: 0.5 })
  );
  signTower.position.set(-W / 2 - 0.25, 4.8, 0);
  group.add(signTower);

  // Red door frame (open so player walks right in!)
  const doorPostL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.1, 0.22), redMat);
  doorPostL.position.set(-W / 2 - 0.1, 1.55, -1.7);
  const doorPostR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.1, 0.22), redMat);
  doorPostR.position.set(-W / 2 - 0.1, 1.55, 1.7);
  const doorTop = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 3.6), redMat);
  doorTop.position.set(-W / 2 - 0.1, 3.1, 0);
  group.add(doorPostL, doorPostR, doorTop);

  // 3 Tall Palm Trees on the Tribulato sidewalk (Foto 1!)
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x523c2a, roughness: 0.95 });
  const frondMat = new THREE.MeshStandardMaterial({ color: 0x3a6b28, roughness: 0.9, side: THREE.DoubleSide });
  for (const pz of [-8.5, 4.5, 11.5]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 7.2, 7), trunkMat);
    t.position.set(-W / 2 - 3.6, 3.6, pz);
    group.add(t);
    for (let i = 0; i < 6; i++) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.8, 4), frondMat);
      const ang = (i / 6) * Math.PI * 2;
      f.position.set(-W / 2 - 3.6 + Math.cos(ang) * 0.9, 7.3, pz + Math.sin(ang) * 0.9);
      f.rotation.z = Math.cos(ang) * 0.85;
      f.rotation.x = Math.sin(ang) * 0.85;
      group.add(f);
    }
  }

  // 3. INTERIOR: Red & Lime Columns + Warm Hanging Lights (Fotos 5 & 6!)
  for (const [colX, colZ] of [[-4, -4], [-4, 4], [4, -4], [4, 4]]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.35, H, 0.35), colX < 0 ? redMat : limeMat);
    col.position.set(colX, H / 2, colZ);
    group.add(col);
  }
  const gymLight1 = new THREE.PointLight(0xffdfaa, 2.0, 22);
  gymLight1.position.set(-4, 5.2, 0);
  const gymLight2 = new THREE.PointLight(0xffdfaa, 2.0, 22);
  gymLight2.position.set(5, 5.2, 0);
  group.add(gymLight1, gymLight2);

  // 4. ELEVATED BOXING RING (upper deck at y = 2.6m) + FUNCTIONAL TRAINING BOX UNDERNEATH! (Foto 5 & 6!)
  const ringX = 5.5, ringZ = -4.2, ringY = 2.6;
  const ringDeck = new THREE.Mesh(
    new THREE.BoxGeometry(8.0, 0.3, 8.0),
    new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.75 })
  );
  ringDeck.position.set(ringX, ringY - 0.15, ringZ);
  ringDeck.receiveShadow = true;
  group.add(ringDeck);

  // Register elevated boxing ring deck as walkable!
  world.roofs.push({
    id: 'kangaroo_ring_deck',
    x: cx + ringX, z: cz + ringZ, halfW: 4.1, halfD: 4.1,
    y: ringY, hasLadder: false, ladderX: -999, ladderZ: -999, isHome: false
  });

  // Ring corner posts & 3 ropes
  for (const [rx, rz] of [[-3.7, -3.7], [3.7, -3.7], [-3.7, 3.7], [3.7, 3.7]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.45, 8), rx < 0 ? redMat : steelMat);
    post.position.set(ringX + rx, ringY + 0.72, ringZ + rz);
    group.add(post);
  }
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
  for (const ry of [0.45, 0.85, 1.25]) {
    for (const side of [-3.7, 3.7]) {
      const r1 = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.05, 0.05), ropeMat);
      r1.position.set(ringX, ringY + ry, ringZ + side);
      const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 7.4), ropeMat);
      r2.position.set(ringX + side, ringY + ry, ringZ);
      group.add(r1, r2);
    }
  }

  // Walkable stairs going up to the elevated Boxing Ring!
  for (let i = 0; i < 8; i++) {
    const sy = ((i + 1) / 8) * ringY;
    const sx = ringX - 4.3 - (7 - i) * 0.38;
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 1.6), redMat);
    step.position.set(sx, sy - 0.11, ringZ + 2.2);
    group.add(step);
    world.roofs.push({
      id: `kangaroo_ring_step_${i}`,
      x: cx + sx, z: cz + ringZ + 2.2, halfW: 0.3, halfD: 0.9,
      y: sy, hasLadder: false, ladderX: -999, ladderZ: -999, isHome: false
    });
  }

  // Lime-green functional training rig UNDERNEATH the boxing ring (Foto 6!)
  for (const ox of [-3.4, 0, 3.4]) {
    const rigPost = new THREE.Mesh(new THREE.BoxGeometry(0.16, ringY, 0.16), limeMat);
    rigPost.position.set(ringX + ox, ringY / 2, ringZ + 3.6);
    group.add(rigPost);
  }

  // 5. INTERACTIVE EQUIPMENT: Treadmills, Dumbbell Rack / Bench Press, Heavy Punching Bag
  if (!world.gymStations) world.gymStations = [];

  // 3 Treadmills along the front window
  for (let i = 0; i < 3; i++) {
    const tx = -7.5, tz = -7.5 + i * 2.2;
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 0.9), steelMat);
    base.position.set(tx, 0.18, tz);
    const consoleM = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.25, 0.85), steelMat);
    consoleM.position.set(tx - 0.85, 0.72, tz);
    group.add(base, consoleM);
  }
  world.gymStations.push({
    type: 'treadmill',
    label: 'Cinta de Correr',
    x: cx - 7.5, y: 0.2, z: cz - 5.3,
    xp: 20, staminaCost: 22
  });

  // Dumbbell rack & Weight Bench (South-East zone)
  const benchX = 4.5, benchZ = 6.2;
  const bench = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.45, 0.55), redMat);
  bench.position.set(benchX, 0.35, benchZ);
  const barbell = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 6), steelMat);
  barbell.rotation.x = Math.PI / 2;
  barbell.position.set(benchX - 0.3, 1.05, benchZ);
  const plateL = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.1, 10), darkFloorMat);
  plateL.rotation.x = Math.PI / 2;
  plateL.position.set(benchX - 0.3, 1.05, benchZ - 0.9);
  const plateR = plateL.clone();
  plateR.position.z = benchZ + 0.9;
  group.add(bench, barbell, plateL, plateR);

  world.gymStations.push({
    type: 'weights',
    label: 'Mancuernas y Pesas',
    x: cx + benchX, y: 0.2, z: cz + benchZ,
    xp: 30, staminaCost: 28
  });

  // Heavy Boxing Bag (on the elevated ring!)
  const bag = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 1.35, 10), redMat);
  bag.position.set(ringX + 1.5, ringY + 1.2, ringZ - 1.5);
  group.add(bag);
  world.gymStations.push({
    type: 'boxing',
    label: 'Ring de Boxeo / Bolsa',
    x: cx + ringX, y: ringY, z: cz + ringZ,
    xp: 25, staminaCost: 24
  });

  scene.add(group);
  world.buildings.push({ x: cx, z: cz, w: W, d: D, isHome: true });
}
