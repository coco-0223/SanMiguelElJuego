import * as THREE from 'three';

// ============================================================================
// PROCEDURAL WEATHERED TEXTURES (Cracked Asphalt + Sidewalk Tiles + Stone)
// ============================================================================

export function createWeatheredAsphaltTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Base worn asphalt
  ctx.fillStyle = '#2d3138';
  ctx.fillRect(0, 0, 512, 512);

  // Grainy aggregate noise
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 35 + Math.floor(Math.random() * 32);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Darker tire wear patches
  ctx.fillStyle = 'rgba(15, 18, 22, 0.22)';
  ctx.fillRect(110, 0, 75, 512);
  ctx.fillRect(325, 0, 75, 512);

  // Asphalt cracks (tar-sealed dark squiggly lines)
  ctx.strokeStyle = 'rgba(12, 14, 18, 0.78)';
  ctx.lineWidth = 2.2;
  for (let c = 0; c < 9; c++) {
    let cx = Math.random() * 512;
    let cy = Math.random() * 512;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 8; s++) {
      cx += (Math.random() - 0.5) * 45;
      cy += (Math.random() - 0.5) * 45;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  // Curb dirt & dry leaves along the edges
  for (let i = 0; i < 420; i++) {
    const side = Math.random() < 0.5 ? Math.random() * 34 : 512 - Math.random() * 34;
    const y = Math.random() * 512;
    ctx.fillStyle = Math.random() < 0.5 ? 'rgba(110, 96, 68, 0.55)' : 'rgba(78, 66, 46, 0.55)';
    ctx.fillRect(side, y, 3, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSidewalkTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#969ba3';
  ctx.fillRect(0, 0, 256, 256);

  // Tile grid (baldosas)
  ctx.strokeStyle = 'rgba(55, 60, 68, 0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 32) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
  }

  // Stains & dirt patches
  for (let i = 0; i < 45; i++) {
    ctx.fillStyle = `rgba(60, 56, 48, ${0.05 + Math.random() * 0.12})`;
    ctx.beginPath();
    ctx.arc(Math.random() * 256, Math.random() * 256, 8 + Math.random() * 22, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// UTILITY POLES + HANGING CATENARY POWER LINES ALONG ROSETTI
// ============================================================================

export function buildPowerLinesAlongRosetti(scene) {
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x4b443c, roughness: 0.92 });
  const crossArmMat = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.7 });
  const cableMat = new THREE.LineBasicMaterial({ color: 0x111318 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  const poleXs = [-50, -32, -14, 4, 22, 40, 52];
  const poleZ = 6.2; // right on the Rosetti sidewalk curb!

  for (let i = 0; i < poleXs.length; i++) {
    const px = poleXs[i];
    const g = new THREE.Group();
    g.position.set(px, 0, poleZ);

    // Slightly tilted wooden/concrete utility pole (authentic!)
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 7.6, 7), poleMat);
    pole.position.y = 3.8;
    pole.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.03;
    pole.castShadow = true;
    g.add(pole);

    // Crossbar for cables
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.3), crossArmMat);
    bar.position.set(0, 7.0, 0);
    g.add(bar);

    // Streetlight arm on every second pole
    if (i % 2 === 0) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.8), crossArmMat);
      arm.position.set(0, 6.4, -0.9);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.5), bulbMat);
      lamp.position.set(0, 6.32, -1.75);
      g.add(arm, lamp);
    }

    scene.add(g);

    // Hanging catenary cables to next pole
    if (i < poleXs.length - 1) {
      const nextX = poleXs[i + 1];
      for (const cableOffset of [-0.45, 0, 0.45]) {
        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(px, 6.95, poleZ + cableOffset),
          new THREE.Vector3((px + nextX) / 2, 6.35, poleZ + cableOffset),
          new THREE.Vector3(nextX, 6.95, poleZ + cableOffset)
        );
        const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(12));
        scene.add(new THREE.Line(geo, cableMat));
      }
    }
  }
}

// ============================================================================
// SPECIFIC STREET-VIEW HOUSES & SIDEWALK PROPS ON ROSETTI (ROCA -> ESPAÑA)
// ============================================================================

function addSidewalkTrashBasket(scene, x, z) {
  const mat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.7, metalness: 0.3 });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.15, 6), mat);
  post.position.set(x, 0.58, z);
  const basket = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.34), mat);
  basket.position.set(x, 1.05, z);
  scene.add(post, basket);
}

function addSandBag(scene, x, z) {
  // Iconic white construction sand/rubble bag on the sidewalk (Foto 6!)
  const bagMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.95 });
  const sandMat = new THREE.MeshStandardMaterial({ color: 0xb09872, roughness: 1.0 });
  const bag = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.62, 1.05), bagMat);
  bag.position.set(x, 0.31, z);
  bag.rotation.y = 0.22;
  bag.castShadow = true;
  const sand = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.14, 0.85), sandMat);
  sand.position.set(0, 0.32, 0);
  bag.add(sand);
  scene.add(bag);
}

function addSidewalkTree(scene, x, z, isPalm = false) {
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x523c2a, roughness: 0.95 });
  if (isPalm) {
    // Tall palm tree (Foto 3 — 1849 Rosetti!)
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 6.2, 7), trunkMat);
    trunk.position.set(x, 3.1, z);
    trunk.rotation.z = 0.08;
    scene.add(trunk);
    const frondMat = new THREE.MeshStandardMaterial({ color: 0x3a6b28, roughness: 0.9, side: THREE.DoubleSide });
    for (let i = 0; i < 6; i++) {
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.6, 4), frondMat);
      const ang = (i / 6) * Math.PI * 2;
      frond.position.set(x + Math.cos(ang) * 0.9, 6.2, z + Math.sin(ang) * 0.9);
      frond.rotation.z = Math.cos(ang) * 0.85;
      frond.rotation.x = Math.sin(ang) * 0.85;
      scene.add(frond);
    }
    return;
  }

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f5e24, roughness: 0.9 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 2.6, 6), trunkMat);
  trunk.position.set(x, 1.3, z);
  trunk.castShadow = true;
  const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.55, 1), leafMat);
  crown.position.set(x, 3.4, z);
  crown.castShadow = true;
  scene.add(trunk, crown);
}

function addGrassPatch(scene, x, z, w, d) {
  // Uneven sidewalk grass strip between curb & tiles
  const mat = new THREE.MeshStandardMaterial({ color: 0x3b632d, roughness: 0.98 });
  const patch = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  patch.rotation.x = -Math.PI / 2;
  patch.position.set(x, 0.16, z);
  scene.add(patch);
}

/**
 * Builds the exact Rosetti sidewalk (Roca x=-56 -> España x=+56) matching the 7 Street View photos!
 */
export function buildDetailedRosettiSidewalk(world) {
  const scene = world.scene;

  // 1. Utility poles & hanging power lines
  buildPowerLinesAlongRosetti(scene);

  // 2. Patchy grass strips, trash baskets, sand bags & sidewalk trees (Fotos 1-7)
  addGrassPatch(scene, -42, 6.6, 12, 2.2);
  addGrassPatch(scene, -24, 6.6, 8, 2.0);
  addGrassPatch(scene, -8, 6.6, 9, 2.2);
  addGrassPatch(scene, 5, 6.6, 5.5, 2.0);
  addGrassPatch(scene, 24, 6.6, 7.5, 2.1);

  addSidewalkTrashBasket(scene, -29, 6.4);
  addSidewalkTrashBasket(scene, -16, 6.4);
  addSidewalkTrashBasket(scene, 3.2, 6.4);
  addSidewalkTrashBasket(scene, 20, 6.4);

  // White rubble/sand bags on sidewalk in front of the green house (Foto 6!)
  addSandBag(scene, 14.5, 6.8);
  addSandBag(scene, 16.2, 7.1);

  // Sidewalk trees (dense corner trees near Roca, palm at 1849, lush trees along block)
  addSidewalkTree(scene, -45, 7.2, false);
  addSidewalkTree(scene, -39, 7.0, false);
  addSidewalkTree(scene, -23, 9.2, true); // Palm tree (Foto 3!)
  addSidewalkTree(scene, -17, 6.8, false);
  addSidewalkTree(scene, -12, 6.8, false);
  addSidewalkTree(scene, 13.5, 6.9, false); // Tree in front of green house (Foto 6!)
  addSidewalkTree(scene, 31, 6.8, false);   // Tree near España corner (Foto 7!)

  // 3. Foto 2 & 3 — 1877/1878 Rosetti: Modern dark-brown & taupe 2-story house with stone pillars & black gate!
  const brownMat = new THREE.MeshStandardMaterial({ color: 0x45322e, roughness: 0.85 });
  const taupeMat = new THREE.MeshStandardMaterial({ color: 0x857c72, roughness: 0.85 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x736c62, roughness: 0.95 });
  const blackGateMat = new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.6, metalness: 0.3 });

  const h1878X = -32, h1878Z = 15;
  world._addWall(h1878X, 3.1, h1878Z, 10.2, 6.2, 9.0, 0x45322e);
  // Taupe recessed upper facade
  const upperRecess = new THREE.Mesh(new THREE.BoxGeometry(9.2, 2.4, 0.2), taupeMat);
  upperRecess.position.set(h1878X, 4.6, h1878Z - 4.52);
  scene.add(upperRecess);
  // Stone-clad front columns & black solid gate
  for (const ox of [-4.6, -1.0, 4.6]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.85, 3.2, 0.85), stoneMat);
    col.position.set(h1878X + ox, 1.6, h1878Z - 5.2);
    scene.add(col);
  }
  const gate = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.6, 0.16), blackGateMat);
  gate.position.set(h1878X - 2.8, 1.3, h1878Z - 5.2);
  scene.add(gate);

  // 4. Foto 5 — Unplastered orange-brick house (ladrillo hueco a la vista!) next to 1819 Rosetti
  const brickHouseX = -11.5, brickHouseZ = 14.5;
  world._addWall(brickHouseX, 1.65, brickHouseZ, 8.8, 3.3, 8.2, 0xb85838);
  // Low brick front wall + black iron fence
  const lowWall = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.9, 0.25), new THREE.MeshStandardMaterial({ color: 0x9c482e, roughness: 0.95 }));
  lowWall.position.set(brickHouseX, 0.45, brickHouseZ - 5.2);
  scene.add(lowWall);

  // 5. Foto 6 — Dark Green neighbor house with grey garage right next to 1819 Rosetti!
  const greenX = 12.2, greenZ = 14.5;
  world._addWall(greenX + 2.0, 1.75, greenZ, 6.2, 3.5, 8.5, 0x19422b);
  world._addWall(greenX - 2.8, 1.85, greenZ, 3.8, 3.7, 8.5, 0x52575e); // Grey garage section!
  const greenFence = new THREE.Mesh(new THREE.BoxGeometry(9.8, 1.2, 0.14), blackGateMat);
  greenFence.position.set(greenX, 0.6, greenZ - 5.0);
  scene.add(greenFence);
}
