/**
 * Plaza de San Miguel (100m x 100m) — Asset completo con físicas, colisiones,
 * desniveles caminables, calesita animada, banderas y hook nocturno setNightMode().
 */
export function createPlazaSanMiguel(THREE) {
  const group = new THREE.Group();
  group.name = 'PlazaSanMiguel';

  const PLAZA_SIZE = 100; // 100m x 100m (cuadra entera)
  const HALF = PLAZA_SIZE / 2;

  // Arrays para control de iluminación nocturna y animaciones
  const lampBulbs = [];
  const lampHalos = [];
  const lightPools = [];
  const realLights = [];
  const flags = [];
  let carouselRotor = null;

  // --------------------------------------------------------------------------
  // 0. REGISTRO DE FÍSICAS, COLISIONES Y DESNIVELES
  // --------------------------------------------------------------------------
  const colliders = [];
  const heightZones = [];
  const debugGroup = new THREE.Group();
  debugGroup.name = 'PlazaDebugColliders';
  debugGroup.visible = false;
  group.add(debugGroup);

  const matDebugSolid = new THREE.MeshBasicMaterial({ color: 0xff4d4d, wireframe: true, transparent: true, opacity: 0.75 });
  const matDebugStep = new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.75 });

  function registerCylinderCollider(id, category, x, yBottom, z, radius, height, refObj = null) {
    const data = { id, category, type: 'cylinder', solid: true, x, y: yBottom, z, radius, height, mesh: refObj };
    colliders.push(data);
    if (refObj) refObj.userData.physics = data;

    const dbg = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 10), matDebugSolid);
    dbg.position.set(x, yBottom + height / 2, z);
    debugGroup.add(dbg);
    return data;
  }

  function registerBoxCollider(id, category, x, yBottom, z, width, height, depth, rotY = 0, refObj = null) {
    const data = { id, category, type: 'box', solid: true, x, y: yBottom, z, width, height, depth, rotY, mesh: refObj };
    colliders.push(data);
    if (refObj) refObj.userData.physics = data;

    const dbg = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), matDebugSolid);
    dbg.position.set(x, yBottom + height / 2, z);
    dbg.rotation.y = rotY;
    debugGroup.add(dbg);
    return data;
  }

  function registerHeightZone(zoneData, refObj = null, debugMesh = null) {
    heightZones.push(zoneData);
    if (refObj) {
      refObj.userData.walkable = true;
      refObj.userData.walkableHeight = zoneData.yTop;
      refObj.userData.physics = zoneData;
    }
    if (debugMesh) debugGroup.add(debugMesh);
    return zoneData;
  }

  // --------------------------------------------------------------------------
  // 1. TEXTURAS PROCEDURALES (Canvas2D sin dependencias externas)
  // --------------------------------------------------------------------------
  function makeGrassTexture() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#4c7a38';
    ctx.fillRect(0, 0, 512, 512);
    // Manchas naturales de césped y tierra sutil
    for (let i = 0; i < 160; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const r = 14 + Math.random() * 38;
      const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
      const col = Math.random() > 0.35 ? 'rgba(65, 112, 46, 0.26)' : 'rgba(116, 102, 72, 0.16)';
      grad.addColorStop(0, col);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Briznas sutiles
    for (let i = 0; i < 4500; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(110, 165, 68, 0.28)' : 'rgba(38, 72, 26, 0.25)';
      ctx.fillRect(x, y, 2, 4);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(10, 10);
    return tex;
  }

  function makeTileTexture(baseHex, lineHex, tileCount, noiseAmt) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    const step = 256 / tileCount;
    // Ligera variación por baldosa
    for (let gx = 0; gx < tileCount; gx++) {
      for (let gy = 0; gy < tileCount; gy++) {
        const delta = (Math.random() - 0.5) * noiseAmt;
        ctx.fillStyle = delta > 0 ? `rgba(255,255,255,${delta})` : `rgba(0,0,0,${-delta})`;
        ctx.fillRect(gx * step, gy * step, step, step);
      }
    }
    ctx.strokeStyle = lineHex;
    ctx.lineWidth = 1.5;
    for (let i = 0; i <= tileCount; i++) {
      const p = i * step;
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, 256); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(256, p); ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function makeAsphaltTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#33373e';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3500; i++) {
      const v = 40 + Math.floor(Math.random() * 35);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 16);
    return tex;
  }

  function makeRadialGlowTexture(innerColor, midColor) {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
    grad.addColorStop(0.0, innerColor);
    grad.addColorStop(0.35, midColor);
    grad.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  function makeCarouselRoofTexture() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');
    // Fondo techo gris-celeste metálico con picos rojos y blancos alrededor (como en la foto cenital)
    ctx.fillStyle = '#d9dfe6';
    ctx.fillRect(0, 0, 512, 512);

    // Centro celeste metálico
    const grad = ctx.createRadialGradient(256, 256, 10, 256, 256, 165);
    grad.addColorStop(0, '#9db4c4');
    grad.addColorStop(1, '#7c96a8');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(256, 256, 165, 0, Math.PI * 2);
    ctx.fill();

    // Triángulos rojos alrededor del borde
    const spikes = 20;
    ctx.fillStyle = '#cc322b';
    for (let i = 0; i < spikes; i++) {
      const a1 = (i / spikes) * Math.PI * 2;
      const a2 = ((i + 0.5) / spikes) * Math.PI * 2;
      const a3 = ((i + 1) / spikes) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(256 + Math.cos(a1) * 165, 256 + Math.sin(a1) * 165);
      ctx.lineTo(256 + Math.cos(a2) * 238, 256 + Math.sin(a2) * 238);
      ctx.lineTo(256 + Math.cos(a3) * 165, 256 + Math.sin(a3) * 165);
      ctx.closePath();
      ctx.fill();
    }
    // Borde exterior blanco
    ctx.strokeStyle = '#f2f4f7';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(256, 256, 248, 0, Math.PI * 2);
    ctx.stroke();

    return new THREE.CanvasTexture(c);
  }

  function makeFlagTexture(type) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 160;
    const ctx = c.getContext('2d');
    if (type === 'arg') {
      ctx.fillStyle = '#74acdf';
      ctx.fillRect(0, 0, 256, 53);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 53, 256, 54);
      ctx.fillStyle = '#74acdf';
      ctx.fillRect(0, 107, 256, 53);
      ctx.fillStyle = '#f6b40e';
      ctx.beginPath();
      ctx.arc(128, 80, 14, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Bandera Provincia de Buenos Aires
      ctx.fillStyle = '#4ea3e0';
      ctx.fillRect(0, 0, 256, 80);
      ctx.fillStyle = '#3c8d40';
      ctx.fillRect(0, 80, 256, 80);
      ctx.fillStyle = '#d93829';
      ctx.fillRect(0, 76, 256, 8);
      ctx.fillStyle = '#f6b40e';
      ctx.beginPath();
      ctx.arc(128, 80, 22, 0, Math.PI * 2);
      ctx.fill();
    }
    return new THREE.CanvasTexture(c);
  }

  // Materiales compartidos
  const grassTex = makeGrassTexture();
  const matGrass = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92, metalness: 0.02 });

  const tileLightTex = makeTileTexture('#cfc7bc', 'rgba(90,82,74,0.22)', 8, 0.06);
  tileLightTex.repeat.set(16, 16);
  const matTileLight = new THREE.MeshStandardMaterial({ map: tileLightTex, roughness: 0.85, metalness: 0.04 });

  const tilePathTex = makeTileTexture('#c8bfb3', 'rgba(85,78,70,0.25)', 6, 0.05);
  tilePathTex.repeat.set(2, 18);
  const matTilePath = new THREE.MeshStandardMaterial({ map: tilePathTex, roughness: 0.86, metalness: 0.04 });

  const tilePinkTex = makeTileTexture('#c99d95', 'rgba(110,65,60,0.25)', 8, 0.07);
  tilePinkTex.repeat.set(6, 6);
  const matTilePink = new THREE.MeshStandardMaterial({ map: tilePinkTex, roughness: 0.84, metalness: 0.04 });

  const matConcrete = new THREE.MeshStandardMaterial({ color: 0xd6d1c9, roughness: 0.85, metalness: 0.05 });
  const matCurb = new THREE.MeshStandardMaterial({ color: 0xbbb4aa, roughness: 0.88, metalness: 0.04 });
  const matBrick = new THREE.MeshStandardMaterial({ color: 0x9b4d3e, roughness: 0.88, metalness: 0.05 });
  const matGranite = new THREE.MeshStandardMaterial({ color: 0x9a968e, roughness: 0.78, metalness: 0.08 });
  const matBronze = new THREE.MeshStandardMaterial({ color: 0x2f3736, roughness: 0.55, metalness: 0.42 });
  const matMetalDark = new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.65, metalness: 0.35 });
  const matWoodBench = new THREE.MeshStandardMaterial({ color: 0x5c4b3c, roughness: 0.85, metalness: 0.05 });
  const matAsphalt = new THREE.MeshStandardMaterial({ map: makeAsphaltTexture(), roughness: 0.92, metalness: 0.02 });

  const glowSpriteTex = makeRadialGlowTexture('rgba(255,255,255,1)', 'rgba(220,238,255,0.45)');
  const lightPoolTex = makeRadialGlowTexture('rgba(245,250,255,0.68)', 'rgba(225,240,255,0.26)');

  // --------------------------------------------------------------------------
  // 2. CALLES PERIMETRALES (Contextualizan la manzana completa)
  // --------------------------------------------------------------------------
  const streetBase = new THREE.Mesh(new THREE.PlaneGeometry(132, 132), matAsphalt);
  streetBase.rotation.x = -Math.PI / 2;
  streetBase.position.y = -0.18;
  streetBase.receiveShadow = true;
  group.add(streetBase);
  registerHeightZone({
    id: 'street_perimeter', category: 'ground', type: 'box',
    x: 0, z: 0, width: 132, depth: 132, yTop: -0.18, stepHeight: 0
  }, streetBase);

  // Sendas peatonales en las 4 esquinas
  const matStripe = new THREE.MeshStandardMaterial({ color: 0xe2e2dc, roughness: 0.9 });
  function addCrosswalk(x, z, rotY) {
    const cw = new THREE.Group();
    for (let i = -3; i <= 3; i++) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 3.6), matStripe);
      s.rotation.x = -Math.PI / 2;
      s.position.set(i * 1.15, -0.165, 0);
      cw.add(s);
    }
    cw.position.set(x, 0, z);
    cw.rotation.y = rotY;
    group.add(cw);
  }
  const cwOffset = 56;
  addCrosswalk(-44, -cwOffset, 0); addCrosswalk(44, -cwOffset, 0);
  addCrosswalk(-44, cwOffset, 0);  addCrosswalk(44, cwOffset, 0);
  addCrosswalk(-cwOffset, -44, Math.PI / 2); addCrosswalk(-cwOffset, 44, Math.PI / 2);
  addCrosswalk(cwOffset, -44, Math.PI / 2);  addCrosswalk(cwOffset, 44, Math.PI / 2);

  // --------------------------------------------------------------------------
  // 3. BASE DE LA PLAZA: VEREDA PERIMETRAL + CÉSPED
  // --------------------------------------------------------------------------
  // Bloque elevado de toda la cuadra (cordón perimetral de 20cm sobre la calle)
  const plazaBlock = new THREE.Mesh(new THREE.BoxGeometry(PLAZA_SIZE, 0.22, PLAZA_SIZE), matTileLight);
  plazaBlock.position.y = -0.09;
  plazaBlock.receiveShadow = true;
  group.add(plazaBlock);
  const dbgPlaza = new THREE.Mesh(new THREE.BoxGeometry(PLAZA_SIZE, 0.22, PLAZA_SIZE), matDebugStep);
  dbgPlaza.position.y = -0.09;
  registerHeightZone({
    id: 'plaza_main_block', category: 'curb_platform', type: 'box',
    x: 0, z: 0, width: PLAZA_SIZE, depth: PLAZA_SIZE, yTop: 0.02, stepHeight: 0.20
  }, plazaBlock, dbgPlaza);

  // Gran superficie de pasto interior (90m x 90m, dejando 5m de vereda perimetral en los 4 lados)
  const grassPlane = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), matGrass);
  grassPlane.rotation.x = -Math.PI / 2;
  grassPlane.position.y = 0.03;
  grassPlane.receiveShadow = true;
  group.add(grassPlane);

  // Cordón interno rodeando el área verde
  function addCurbLine(x1, z1, x2, z2, height = 0.16, width = 0.24) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(len, height, width), matCurb);
    mesh.position.set((x1 + x2) / 2, height / 2 + 0.01, (z1 + z2) / 2);
    mesh.rotation.y = -Math.atan2(dz, dx);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // --------------------------------------------------------------------------
  // 4. LOS 8 CAMINOS RADIALES (4 CARDINALES + 4 DIAGONALES)
  // --------------------------------------------------------------------------
  const pathWidth = 4.6;
  const pathMatDiag = matTilePath.clone();
  pathMatDiag.map = tilePathTex.clone();
  pathMatDiag.map.needsUpdate = true;
  pathMatDiag.map.repeat.set(2, 24);

  // 4 caminos cardinales (N, S, E, O)
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    const pathLen = 46;
    const path = new THREE.Mesh(new THREE.PlaneGeometry(pathWidth, pathLen), matTilePath);
    path.rotation.x = -Math.PI / 2;
    path.rotation.z = angle;
    path.position.set(Math.sin(angle) * (pathLen / 2 + 2), 0.045, Math.cos(angle) * (pathLen / 2 + 2));
    path.receiveShadow = true;
    group.add(path);

    // Cordones laterales del camino (desde la estrella hasta la vereda perimetral)
    const dirX = Math.sin(angle);
    const dirZ = Math.cos(angle);
    const perpX = Math.cos(angle) * (pathWidth / 2 + 0.12);
    const perpZ = -Math.sin(angle) * (pathWidth / 2 + 0.12);
    addCurbLine(dirX * 18 + perpX, dirZ * 18 + perpZ, dirX * 45 + perpX, dirZ * 45 + perpZ);
    addCurbLine(dirX * 18 - perpX, dirZ * 18 - perpZ, dirX * 45 - perpX, dirZ * 45 - perpZ);
  }

  // 4 caminos diagonales (NE, NO, SE, SO) hasta las esquinas
  for (let i = 0; i < 4; i++) {
    const angle = Math.PI / 4 + (i * Math.PI) / 2;
    const pathLen = 63;
    const path = new THREE.Mesh(new THREE.PlaneGeometry(pathWidth, pathLen), pathMatDiag);
    path.rotation.x = -Math.PI / 2;
    path.rotation.z = -angle;
    path.position.set(Math.sin(angle) * (pathLen / 2 + 2), 0.046, Math.cos(angle) * (pathLen / 2 + 2));
    path.receiveShadow = true;
    group.add(path);

    const dirX = Math.sin(angle);
    const dirZ = Math.cos(angle);
    const perpX = Math.cos(angle) * (pathWidth / 2 + 0.12);
    const perpZ = -Math.sin(angle) * (pathWidth / 2 + 0.12);
    addCurbLine(dirX * 21 + perpX, dirZ * 21 + perpZ, dirX * 61 + perpX, dirZ * 61 + perpZ);
    addCurbLine(dirX * 21 - perpX, dirZ * 21 - perpZ, dirX * 61 - perpX, dirZ * 61 - perpZ);
  }

  // --------------------------------------------------------------------------
  // 5. LA ESTRELLA DE 8 PUNTAS CENTRAL (Capas fieles a las fotos)
  // --------------------------------------------------------------------------
  function createStarShape(outerR, innerR, points = 8, startAngle = 0) {
    const shape = new THREE.Shape();
    const total = points * 2;
    for (let i = 0; i <= total; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = startAngle + (i / total) * Math.PI * 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    return shape;
  }

  // 5a. Gran explanada estrella exterior (baldosas beige/gris claro)
  const outerStarShape = createStarShape(25.5, 17.5, 8, 0);
  const outerStarGeo = new THREE.ShapeGeometry(outerStarShape);
  const outerStarMesh = new THREE.Mesh(outerStarGeo, matTileLight);
  outerStarMesh.rotation.x = -Math.PI / 2;
  outerStarMesh.position.y = 0.06;
  outerStarMesh.receiveShadow = true;
  group.add(outerStarMesh);

  // 5b. Estrella intermedia de baldosas rosadas/terracota
  const midStarShape = createStarShape(15.2, 10.6, 8, 0);
  const midStarGeo = new THREE.ShapeGeometry(midStarShape);
  const midStarMesh = new THREE.Mesh(midStarGeo, matTilePink);
  midStarMesh.rotation.x = -Math.PI / 2;
  midStarMesh.position.y = 0.08;
  midStarMesh.receiveShadow = true;
  group.add(midStarMesh);

  // 5c. Cantero central elevado en forma de estrella de 8 puntas (borde de ladrillo + pasto)
  const innerBrickShape = createStarShape(8.4, 5.7, 8, 0);
  const innerBrickGeo = new THREE.ExtrudeGeometry(innerBrickShape, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 });
  const innerBrickMesh = new THREE.Mesh(innerBrickGeo, matBrick);
  innerBrickMesh.rotation.x = -Math.PI / 2;
  innerBrickMesh.position.y = 0.08;
  innerBrickMesh.castShadow = true;
  innerBrickMesh.receiveShadow = true;
  group.add(innerBrickMesh);
  const dbgInnerStar = new THREE.Mesh(innerBrickGeo, matDebugStep);
  dbgInnerStar.rotation.x = -Math.PI / 2;
  dbgInnerStar.position.y = 0.09;
  registerHeightZone({
    id: 'central_star_bed', category: 'raised_bed', type: 'star',
    x: 0, z: 0, outerR: 8.4, innerR: 5.7, points: 8, yTop: 0.56, stepHeight: 0.48
  }, innerBrickMesh, dbgInnerStar);

  // Pasto dentro del cantero estrella
  const innerGrassShape = createStarShape(7.6, 5.1, 8, 0);
  const innerGrassGeo = new THREE.ShapeGeometry(innerGrassShape);
  const innerGrassMesh = new THREE.Mesh(innerGrassGeo, matGrass);
  innerGrassMesh.rotation.x = -Math.PI / 2;
  innerGrassMesh.position.y = 0.56;
  innerGrassMesh.receiveShadow = true;
  group.add(innerGrassMesh);

  // --------------------------------------------------------------------------
  // 6. GRADAS ESCALONADAS Y MÁSTILES (Sector Oeste/Suroeste de la estrella)
  // --------------------------------------------------------------------------
  const steppedWedgesMeta = [];
  function buildSteppedWedge(centerAngle, spanAngle, rStart, rEnd, steps) {
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const rIn = rStart + t * (rEnd - rStart) * 0.42;
      const rOut = rEnd;
      const yBottom = 0.06 + s * 0.24;
      const yTop = yBottom + 0.24;
      const shape = new THREE.Shape();
      const a1 = centerAngle - spanAngle / 2;
      const a2 = centerAngle + spanAngle / 2;
      shape.moveTo(Math.cos(a1) * rIn, Math.sin(a1) * rIn);
      shape.lineTo(Math.cos(a1) * rOut, Math.sin(a1) * rOut);
      shape.lineTo(Math.cos(centerAngle) * (rOut + 2.4), Math.sin(centerAngle) * (rOut + 2.4));
      shape.lineTo(Math.cos(a2) * rOut, Math.sin(a2) * rOut);
      shape.lineTo(Math.cos(a2) * rIn, Math.sin(a2) * rIn);
      shape.closePath();

      const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.24, bevelEnabled: false });
      const mesh = new THREE.Mesh(geo, s === steps - 1 ? matConcrete : matCurb);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = yBottom;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);

      const dbgStep = new THREE.Mesh(geo, matDebugStep);
      dbgStep.rotation.x = -Math.PI / 2;
      dbgStep.position.y = yBottom + 0.01;
      const meta = {
        id: `bleacher_step_${steppedWedgesMeta.length}`,
        category: 'step',
        type: 'wedge_step',
        centerAngle,
        spanAngle,
        rIn,
        rOut: rOut + 1.4,
        yTop,
        stepHeight: 0.24
      };
      steppedWedgesMeta.push(meta);
      registerHeightZone(meta, mesh, dbgStep);
    }
  }
  // Tres módulos escalonados acompañando los sectores de las gradas (como en las fotos)
  buildSteppedWedge(Math.PI * 0.875, 0.56, 17.6, 25.2, 3);
  buildSteppedWedge(Math.PI * 1.125, 0.56, 17.6, 25.2, 3);
  buildSteppedWedge(Math.PI * 1.375, 0.56, 17.6, 25.2, 3);

  // Dos mástiles altos en la plataforma escalonada (Bandera Argentina y Provincia de Buenos Aires)
  let poleIdx = 0;
  function addFlagpole(x, z, flagType) {
    const poleGroup = new THREE.Group();
    poleGroup.position.set(x, 0.78, z);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.45, 8), matConcrete);
    base.position.y = 0.22;
    poleGroup.add(base);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 13.5, 10), new THREE.MeshStandardMaterial({ color: 0xd0d5dc, roughness: 0.4, metalness: 0.6 }));
    pole.position.y = 6.95;
    pole.castShadow = true;
    poleGroup.add(pole);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), new THREE.MeshStandardMaterial({ color: 0xe6b83c, roughness: 0.35, metalness: 0.7 }));
    finial.position.y = 13.75;
    poleGroup.add(finial);

    const flagGeo = new THREE.PlaneGeometry(2.6, 1.65, 10, 4);
    const flagMat = new THREE.MeshStandardMaterial({ map: makeFlagTexture(flagType), side: THREE.DoubleSide, roughness: 0.75 });
    const flagMesh = new THREE.Mesh(flagGeo, flagMat);
    flagMesh.position.set(1.35, 12.6, 0);
    flagMesh.castShadow = true;
    poleGroup.add(flagMesh);

    flags.push({ mesh: flagMesh, phase: Math.random() * Math.PI * 2 });
    group.add(poleGroup);
    registerCylinderCollider(`flagpole_${poleIdx++}`, 'flagpole', x, 0.78, z, 0.38, 13.8, poleGroup);
  }
  addFlagpole(-16.5, -16.2, 'arg');
  addFlagpole(-12.2, -19.2, 'pba');

  // --------------------------------------------------------------------------
  // 7. MONUMENTO CENTRAL (ESTATUA DE BARTOLOMÉ MITRE + PEDESTAL)
  // --------------------------------------------------------------------------
  const statueGroup = new THREE.Group();
  statueGroup.position.set(0, 0.56, 0);

  // Base escalonada de piedra
  const pedStep1 = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.35, 4.2), matGranite);
  pedStep1.position.y = 0.175;
  pedStep1.castShadow = true; pedStep1.receiveShadow = true;
  statueGroup.add(pedStep1);

  const pedStep2 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.45, 3.2), matGranite);
  pedStep2.position.y = 0.575;
  pedStep2.castShadow = true; pedStep2.receiveShadow = true;
  statueGroup.add(pedStep2);

  // Cuerpo piramidal truncado del pedestal
  const pedBody = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.55, 3.1, 4), matGranite);
  pedBody.rotation.y = Math.PI / 4;
  pedBody.position.y = 2.35;
  pedBody.castShadow = true; pedBody.receiveShadow = true;
  statueGroup.add(pedBody);

  // Cornisa superior del pedestal
  const pedCap = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.28, 1.9), matConcrete);
  pedCap.position.y = 4.02;
  pedCap.castShadow = true;
  statueGroup.add(pedCap);

  // Placa de bronce frontal
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.15, 0.08), matBronze);
  plaque.position.set(0, 2.35, 1.02);
  plaque.rotation.x = -0.14;
  statueGroup.add(plaque);

  // Escultura de Bartolomé Mitre en bronce oscuro (basada en foto de referencia)
  const fig = new THREE.Group();
  fig.position.y = 4.16;

  // Plinto pequeño
  const figBase = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.18, 1.15), matBronze);
  figBase.position.y = 0.09;
  fig.add(figBase);

  // Piernas con paso firme
  const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 1.15, 8), matBronze);
  legL.position.set(-0.22, 0.72, 0.15);
  legL.rotation.x = 0.14;
  fig.add(legL);

  const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 1.15, 8), matBronze);
  legR.position.set(0.22, 0.72, -0.12);
  legR.rotation.x = -0.1;
  fig.add(legR);

  // Abrigo largo / levita (cuerpo principal)
  const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.56, 1.95, 10), matBronze);
  coat.position.y = 1.68;
  coat.castShadow = true;
  fig.add(coat);

  // Hombros y torso superior
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.75, 0.52), matBronze);
  chest.position.y = 2.45;
  chest.castShadow = true;
  fig.add(chest);

  // Brazo derecho flexionado sosteniendo el mentón (postura pensativa característica)
  const armR1 = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.65, 8), matBronze);
  armR1.position.set(0.46, 2.42, 0.18);
  armR1.rotation.z = -0.5;
  armR1.rotation.x = -0.6;
  fig.add(armR1);

  const armR2 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.58, 8), matBronze);
  armR2.position.set(0.22, 2.66, 0.34);
  armR2.rotation.z = 0.95;
  armR2.rotation.x = -0.35;
  fig.add(armR2);

  // Brazo izquierdo
  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.85, 8), matBronze);
  armL.position.set(-0.48, 2.25, 0.05);
  armL.rotation.z = 0.18;
  fig.add(armL);

  // Cabeza + barba/rasgos
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 12), matBronze);
  head.position.set(0, 3.05, 0.04);
  head.scale.set(0.92, 1.08, 0.98);
  head.castShadow = true;
  fig.add(head);

  // Guiño simpático a la foto: pequeña paloma posada en la cabeza
  const pigeon = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), new THREE.MeshStandardMaterial({ color: 0x8e959c, roughness: 0.9 }));
  pigeon.scale.set(0.8, 0.85, 1.45);
  pigeon.position.set(0, 3.38, 0.06);
  fig.add(pigeon);

  statueGroup.add(fig);
  group.add(statueGroup);
  registerBoxCollider('monument_mitre', 'statue', 0, 0.56, 0, 4.3, 7.6, 4.3, 0, statueGroup);

  // --------------------------------------------------------------------------
  // 8. CALESITA ICÓNICA (Sector Oeste, junto a las gradas)
  // --------------------------------------------------------------------------
  const carouselGroup = new THREE.Group();
  carouselGroup.position.set(-28.5, 0.06, 13.5);

  // Base circular pavimentada
  const cBase = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.4, 0.25, 28), matConcrete);
  cBase.position.y = 0.12;
  cBase.receiveShadow = true;
  carouselGroup.add(cBase);

  // Cerco bajo perimetral
  const fencePosts = 20;
  for (let i = 0; i < fencePosts; i++) {
    const a = (i / fencePosts) * Math.PI * 2;
    const fp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.0, 6), matMetalDark);
    fp.position.set(Math.cos(a) * 6.8, 0.65, Math.sin(a) * 6.8);
    carouselGroup.add(fp);
  }
  const fenceRing = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.06, 8, 32), new THREE.MeshStandardMaterial({ color: 0xb8322a, roughness: 0.6 }));
  fenceRing.rotation.x = Math.PI / 2;
  fenceRing.position.y = 1.05;
  carouselGroup.add(fenceRing);

  // Parte giratoria (plataforma + caballitos/autitos)
  carouselRotor = new THREE.Group();
  const cFloor = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 0.22, 24), new THREE.MeshStandardMaterial({ color: 0x8c5a3c, roughness: 0.8 }));
  cFloor.position.y = 0.35;
  carouselRotor.add(cFloor);

  const cCore = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.5, 3.6, 16), new THREE.MeshStandardMaterial({ color: 0xd93829, roughness: 0.6 }));
  cCore.position.y = 2.2;
  cCore.castShadow = true;
  carouselRotor.add(cCore);

  const rideColors = [0xef4444, 0x3b82f6, 0xf59e0b, 0x10b981, 0xec4899, 0x8b5cf6, 0xf97316, 0x06b6d4];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = 3.8;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.4, 6), new THREE.MeshStandardMaterial({ color: 0xf4d03f, metalness: 0.7, roughness: 0.3 }));
    pole.position.set(Math.cos(a) * r, 2.1, Math.sin(a) * r);
    carouselRotor.add(pole);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 1.25), new THREE.MeshStandardMaterial({ color: rideColors[i], roughness: 0.5 }));
    seat.position.set(Math.cos(a) * r, 1.15 + (i % 2) * 0.25, Math.sin(a) * r);
    seat.rotation.y = -a;
    carouselRotor.add(seat);
  }
  carouselGroup.add(carouselRotor);

  // Techo de la calesita con textura radial blanca y picos rojos
  const cRoof = new THREE.Mesh(
    new THREE.ConeGeometry(6.3, 1.6, 28),
    new THREE.MeshStandardMaterial({ map: makeCarouselRoofTexture(), roughness: 0.65, metalness: 0.15 })
  );
  cRoof.position.y = 4.65;
  cRoof.castShadow = true;
  carouselGroup.add(cRoof);

  // Cenefa / tambor rojo bajo el techo
  const cRim = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.2, 0.55, 28), new THREE.MeshStandardMaterial({ color: 0xcc322b, roughness: 0.65 }));
  cRim.position.y = 3.65;
  carouselGroup.add(cRim);

  // Dos puestos / toldos rojos al costado de la calesita (visibles en las fotos aéreas)
  let canopyIdx = 0;
  function addRedCanopy(x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0.1, z);
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.9, 1.8), new THREE.MeshStandardMaterial({ color: 0xe2ddd5, roughness: 0.85 }));
    body.position.y = 0.95;
    g.add(body);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.25, 2.4), new THREE.MeshStandardMaterial({ color: 0xd62828, roughness: 0.65 }));
    roof.position.y = 2.05;
    roof.castShadow = true;
    g.add(roof);
    carouselGroup.add(g);
    registerBoxCollider(`carousel_stall_${canopyIdx++}`, 'stall', -28.5 + x, 0.06, 13.5 + z, 2.5, 2.3, 2.1, 0, g);
  }
  addRedCanopy(5.2, -5.2);
  addRedCanopy(-3.2, -6.5);

  group.add(carouselGroup);
  registerCylinderCollider('carousel_main', 'carousel', -28.5, 0.06, 13.5, 7.0, 5.4, carouselGroup);

  // --------------------------------------------------------------------------
  // 9. BANCOS DE PLAZA Y MOBILIARIO
  // --------------------------------------------------------------------------
  let benchIdx = 0;
  function addBench(x, z, rotY) {
    const b = new THREE.Group();
    b.position.set(x, 0.08, z);
    b.rotation.y = rotY;

    const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.55), matMetalDark);
    leg1.position.set(-0.8, 0.25, 0);
    const leg2 = leg1.clone();
    leg2.position.set(0.8, 0.25, 0);
    b.add(leg1, leg2);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.5), matWoodBench);
    seat.position.set(0, 0.48, 0.03);
    seat.castShadow = true;
    b.add(seat);

    const back = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.42, 0.07), matWoodBench);
    back.position.set(0, 0.78, -0.22);
    back.rotation.x = -0.18;
    back.castShadow = true;
    b.add(back);

    group.add(b);
    registerBoxCollider(`bench_${benchIdx++}`, 'bench', x, 0.08, z, 2.0, 1.0, 0.65, rotY, b);
  }

  // Bancos bordeando la estrella central (excepto donde están las gradas)
  const benchAngles = [0.22, 0.55, 1.0, 1.35, 1.78, 2.12, 4.95, 5.3, 5.72, 6.06];
  benchAngles.forEach(a => {
    const r = 18.8;
    addBench(Math.cos(a) * r, Math.sin(a) * r, -a - Math.PI / 2);
  });

  // Bancos a lo largo de los caminos radiales
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const dist = i % 2 === 0 ? 31 : 36;
    const side = 3.1;
    const bx = Math.cos(a) * dist - Math.sin(a) * side;
    const bz = Math.sin(a) * dist + Math.cos(a) * side;
    addBench(bx, bz, -a);
  }

  // --------------------------------------------------------------------------
  // 10. ÁRBOLES Y VEGETACIÓN (Cedro gigante, Palmeras, Jacarandás y Arboleda)
  // --------------------------------------------------------------------------
  const matTrunk = new THREE.MeshStandardMaterial({ color: 0x574333, roughness: 0.95 });
  const matTrunkPalm = new THREE.MeshStandardMaterial({ color: 0x6b5848, roughness: 0.92 });

  // 10a. Cedro / Pino gigante (el árbol enorme del sector sur/este en las fotos)
  function addGiantCedar(x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0.03, z);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.95, 8.5, 10), matTrunk);
    trunk.position.y = 4.25;
    trunk.castShadow = true;
    g.add(trunk);

    const foliageMat = new THREE.MeshStandardMaterial({ color: 0x224a24, roughness: 0.92, flatShading: true });
    const layers = [
      { y: 7.2, rx: 8.5, ry: 2.2, rz: 7.8 },
      { y: 9.8, rx: 7.4, ry: 2.1, rz: 6.8 },
      { y: 12.2, rx: 5.8, ry: 1.9, rz: 5.4 },
      { y: 14.3, rx: 4.0, ry: 1.6, rz: 3.8 },
      { y: 16.0, rx: 2.2, ry: 1.4, rz: 2.2 }
    ];
    layers.forEach((l, idx) => {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 1), foliageMat);
      m.scale.set(l.rx, l.ry, l.rz);
      m.position.set((idx % 2 === 0 ? 0.5 : -0.4), l.y, (idx % 2 === 0 ? -0.3 : 0.4));
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    });
    group.add(g);
    registerCylinderCollider('tree_giant_cedar', 'tree', x, 0.03, z, 1.05, 8.5, g);
  }
  addGiantCedar(-27, -28); // Gran cedro icónico

  // 10b. Palmeras altas (Phoenix / Pindó)
  let palmIdx = 0;
  function addPalmTree(x, z, height = 11.5) {
    const g = new THREE.Group();
    g.position.set(x, 0.03, z);

    const segments = 6;
    const segH = height / segments;
    let curX = 0;
    for (let i = 0; i < segments; i++) {
      const rBot = 0.42 - i * 0.03;
      const rTop = 0.39 - i * 0.03;
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, segH + 0.1, 8), matTrunkPalm);
      seg.position.set(curX, i * segH + segH / 2, 0);
      seg.rotation.z = -0.03 * i;
      curX += 0.06 * i;
      seg.castShadow = true;
      g.add(seg);
    }

    const crown = new THREE.Group();
    crown.position.set(curX, height, 0);
    const frondMat = new THREE.MeshStandardMaterial({ color: 0x3b6e2c, roughness: 0.85, side: THREE.DoubleSide });
    const fronds = 11;
    for (let i = 0; i < fronds; i++) {
      const a = (i / fronds) * Math.PI * 2;
      const frondGroup = new THREE.Group();
      frondGroup.rotation.y = a;

      const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.65, 3.6, 4), frondMat);
      f1.scale.set(1, 1, 0.18);
      f1.rotation.z = -Math.PI / 2.6;
      f1.position.set(1.6, 0.35, 0);
      f1.castShadow = true;
      frondGroup.add(f1);

      const f2 = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.4, 4), frondMat);
      f2.scale.set(1, 1, 0.15);
      f2.rotation.z = -Math.PI / 1.55;
      f2.position.set(3.5, -0.35, 0);
      frondGroup.add(f2);

      crown.add(frondGroup);
    }
    g.add(crown);
    group.add(g);
    registerCylinderCollider(`tree_palm_${palmIdx++}`, 'tree', x, 0.03, z, 0.48, height, g);
  }
  // Palmeras ubicadas según las fotos aéreas
  addPalmTree(28, -22, 12.5);
  addPalmTree(15, -35, 10.0);
  addPalmTree(-8, -36, 11.2);
  addPalmTree(23, 21, 12.0);
  addPalmTree(34, 8, 9.8);
  addPalmTree(-19, -39, 9.5);

  // 10c. Árboles de copa ancha (verdes y jacarandás lilas)
  let broadTreeIdx = 0;
  function addBroadTree(x, z, scale = 1, isJacaranda = false) {
    const g = new THREE.Group();
    g.position.set(x, 0.03, z);

    const trunkH = 3.2 * scale;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * scale, 0.38 * scale, trunkH, 7), matTrunk);
    trunk.position.y = trunkH / 2;
    trunk.castShadow = true;
    g.add(trunk);

    const greenShades = [0x2e6428, 0x3b7831, 0x468536, 0x2a5724];
    const color = isJacaranda ? 0x7b5ec9 : greenShades[Math.floor((Math.abs(x * 7 + z * 13)) % greenShades.length)];
    const foliageMat = new THREE.MeshStandardMaterial({ color, roughness: 0.88, flatShading: true });

    const blobs = [
      { ox: 0, oy: trunkH + 1.8 * scale, oz: 0, r: 2.5 * scale },
      { ox: 1.4 * scale, oy: trunkH + 1.3 * scale, oz: 0.8 * scale, r: 1.9 * scale },
      { ox: -1.3 * scale, oy: trunkH + 1.4 * scale, oz: -0.7 * scale, r: 2.0 * scale },
      { ox: 0.4 * scale, oy: trunkH + 1.5 * scale, oz: -1.3 * scale, r: 1.8 * scale },
      { ox: -0.7 * scale, oy: trunkH + 2.4 * scale, oz: 0.6 * scale, r: 1.7 * scale }
    ];
    blobs.forEach(b => {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(b.r, 1), foliageMat);
      m.position.set(b.ox, b.oy, b.oz);
      m.scale.y = 0.78;
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    });
    group.add(g);
    registerCylinderCollider(`tree_broad_${broadTreeIdx++}`, 'tree', x, 0.03, z, 0.42 * scale, trunkH, g);
  }

  // Arboleda perimetral (los 4 bordes de la manzana, respetando los accesos de los caminos)
  const edgeCoords = [-36, -24, -12, 12, 24, 36];
  edgeCoords.forEach((c, idx) => {
    addBroadTree(c, 42.5, 1.05 + (idx % 3) * 0.15, false);  // Norte (lado Catedral)
    addBroadTree(c, -42.5, 1.0 + ((idx + 1) % 3) * 0.15, false); // Sur
    addBroadTree(42.5, c, 1.05 + ((idx + 2) % 3) * 0.12, false); // Este
    addBroadTree(-42.5, c, 1.0 + (idx % 2) * 0.2, false);   // Oeste
  });

  // Árboles internos en los triángulos de pasto (incluyendo Jacarandás lilas como en la foto cenital)
  const internalTrees = [
    [12, 27, 1.15, false], [26, 12, 1.0, true], [33, 25, 1.1, false],
    [-12, 28, 1.1, false], [-22, 34, 1.25, false], [-34, 24, 1.05, false],
    [13, -24, 0.95, true], [32, -12, 1.15, false], [36, -30, 1.2, false],
    [-34, -12, 1.0, false], [-15, -26, 0.95, false], [24, 33, 0.9, true],
    [7, 36, 1.0, false], [-7, 37, 0.95, false]
  ];
  internalTrees.forEach(([x, z, sc, jac]) => addBroadTree(x, z, sc, jac));

  // Arbustos bajos en canteros
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x35692c, roughness: 0.9, flatShading: true });
  const bushPositions = [
    [-18, -22], [-20, -20], [-22, -18], [16, 16], [19, 13], [-16, 18],
    [22, -14], [14, -20], [-26, 5], [-24, 22], [10, 22], [-10, 22]
  ];
  bushPositions.forEach(([x, z], idx) => {
    const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), bushMat);
    b.scale.set(1.2, 0.65, 1.2);
    b.position.set(x, 0.45, z);
    b.castShadow = true;
    group.add(b);
    registerCylinderCollider(`bush_${idx}`, 'bush', x, 0.03, z, 0.85, 0.9, b);
  });

  // --------------------------------------------------------------------------
  // 11. SISTEMA DE POSTES DE LUZ (Fiel a la foto nocturna image_40a40d.jpg)
  // --------------------------------------------------------------------------
  let lampIdx = 0;
  function addLampPost(x, z, height = 5.4, poolRadius = 11.5, isTallStreet = false) {
    const post = new THREE.Group();
    post.position.set(x, 0.06, z);

    // Base + fuste negro
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.6, 8), matMetalDark);
    base.position.y = 0.3;
    post.add(base);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, height, 8), matMetalDark);
    pole.position.y = height / 2;
    pole.castShadow = true;
    post.add(pole);

    // Cabezal LED
    let headX = 0;
    if (isTallStreet) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.08), matMetalDark);
      arm.position.set(0.5, height - 0.1, 0);
      post.add(arm);
      headX = 0.95;
    }

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.18, 0.16, 8), matMetalDark);
    cap.position.set(headX, height + 0.14, 0);
    post.add(cap);

    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xeef6ff,
      emissiveIntensity: 0,
      roughness: 0.2
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), bulbMat);
    bulb.position.set(headX, height, 0);
    post.add(bulb);
    lampBulbs.push(bulbMat);

    // Halo brillante (Sprite aditivo)
    const haloMat = new THREE.SpriteMaterial({
      map: glowSpriteTex,
      color: 0xf2f8ff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(headX, height, 0);
    halo.scale.set(3.2, 3.2, 1);
    post.add(halo);
    lampHalos.push(haloMat);

    // Charco de luz en el suelo (para lograr el brillo intenso de la foto nocturna sin matar FPS)
    const poolMat = new THREE.MeshBasicMaterial({
      map: lightPoolTex,
      color: 0xf4f9ff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(poolRadius * 2, poolRadius * 2), poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(headX, 0.06, 0);
    post.add(pool);
    lightPools.push(poolMat);

    group.add(post);
    registerCylinderCollider(`lamp_post_${lampIdx++}`, 'lamp_post', x, 0.06, z, 0.24, height, post);
  }

  // A) 4 faroles en las esquinas internas del cantero central (exacto a la foto cenital)
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    addLampPost(Math.cos(a) * 5.6, Math.sin(a) * 5.6, 5.2, 12.5, false);
  }

  // B) 8 faroles en los vértices internos de la gran estrella central
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    addLampPost(Math.cos(a) * 17.4, Math.sin(a) * 17.4, 5.6, 13.5, false);
  }

  // C) Postes a lo largo de los 8 caminos radiales (dibujan los rayos blancos de la foto nocturna)
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const isDiag = i % 2 === 1;
    const distances = isDiag ? [31, 44, 56] : [29, 41];
    distances.forEach((d, idx) => {
      const side = idx % 2 === 0 ? 2.8 : -2.8;
      const lx = Math.cos(a) * d - Math.sin(a) * side;
      const lz = Math.sin(a) * d + Math.cos(a) * side;
      addLampPost(lx, lz, 5.2, 11.5, false);
    });
  }

  // D) Alumbrado perimetral en las 4 veredas exteriores
  const perimPts = [-36, -18, 18, 36];
  perimPts.forEach(p => {
    addLampPost(p, 47.8, 6.8, 13, true);
    addLampPost(p, -47.8, 6.8, 13, true);
    addLampPost(47.8, p, 6.8, 13, true);
    addLampPost(-47.8, p, 6.8, 13, true);
  });

  // Luces 3D reales (PointLights) distribuidas estratégicamente para iluminar volúmenes, árboles y estatua
  function addRealLight(x, y, z, color, maxIntensity, distance) {
    const l = new THREE.PointLight(color, 0, distance, 1.5);
    l.position.set(x, y, z);
    group.add(l);
    realLights.push({ light: l, maxIntensity });
  }
  addRealLight(0, 7.5, 0, 0xf4f8ff, 2.6, 36);        // Centro / Estatua
  addRealLight(18, 6.5, 18, 0xeef5ff, 1.8, 34);     // Cuadrante NE
  addRealLight(-18, 6.5, 18, 0xeef5ff, 1.8, 34);    // Cuadrante NO (Gradas/Calesita)
  addRealLight(18, 6.5, -18, 0xeef5ff, 1.8, 34);    // Cuadrante SE
  addRealLight(-18, 6.5, -18, 0xeef5ff, 1.8, 34);   // Cuadrante SO
  addRealLight(-28.5, 3.2, 13.5, 0xffd28a, 1.6, 16); // Luz cálida interior de la Calesita

  // --------------------------------------------------------------------------
  // 12. CONSULTA DE ALTURA DEL SUELO (DESNIVELES) Y HOOK NOCTURNO
  // --------------------------------------------------------------------------
  function isInsideStar2D(x, z, outerR, innerR, points = 8) {
    const r = Math.hypot(x, z);
    if (r > outerR) return false;
    if (r <= innerR) return true;
    const angle = (Math.atan2(-z, x) + Math.PI * 2) % (Math.PI * 2);
    const sector = (Math.PI * 2) / points;
    const localA = Math.abs((angle % sector) - sector / 2) / (sector / 2); // 0 en valle, 1 en punta
    const edgeR = innerR + (outerR - innerR) * localA;
    return r <= edgeR;
  }

  function getGroundHeightAt(localX, localZ) {
    // Fuera de la manzana -> nivel de calle/asfalto
    if (Math.abs(localX) > HALF || Math.abs(localZ) > HALF) {
      return -0.18;
    }

    // Cantero central elevado en estrella
    if (isInsideStar2D(localX, localZ, 8.4, 5.7, 8)) {
      return 0.56;
    }

    // Gradas escalonadas (chequeo de arriba hacia abajo para devolver el escalón más alto)
    let height = 0.02; // Base vereda/caminos/pasto de la plaza
    const r = Math.hypot(localX, localZ);
    if (r >= 17.5 && r <= 27.6) {
      const a = (Math.atan2(-localZ, localX) + Math.PI * 2) % (Math.PI * 2);
      for (let i = 0; i < steppedWedgesMeta.length; i++) {
        const w = steppedWedgesMeta[i];
        let diff = Math.abs(a - w.centerAngle);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        if (diff <= w.spanAngle / 2 && r >= w.rIn && r <= w.rOut) {
          if (w.yTop > height) height = w.yTop;
        }
      }
    }
    return height;
  }

  // Hook simple para conectar al sistema de clima/horarios del juego (sin duplicar sol ni cielo)
  function setNightMode(isNight, intensity = 1.0) {
    const lampFactor = isNight ? Math.max(0, Math.min(1.5, intensity)) : 0.0;
    lampBulbs.forEach(m => { m.emissiveIntensity = lampFactor * 2.2; });
    lampHalos.forEach(m => { m.opacity = lampFactor * 0.85; });
    lightPools.forEach(m => { m.opacity = lampFactor * 0.58; });
    realLights.forEach(item => { item.light.intensity = item.maxIntensity * lampFactor; });
  }

  function setDebugColliders(visible) {
    debugGroup.visible = !!visible;
  }

  function update(elapsed) {
    // Giro suave de la calesita
    if (carouselRotor) {
      carouselRotor.rotation.y = elapsed * 0.45;
    }
    // Flameo suave de las banderas en los mástiles
    flags.forEach(f => {
      const pos = f.mesh.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i); // de -1.3 a +1.3
        const wave = Math.sin(elapsed * 3.8 + x * 2.2 + f.phase) * 0.14 * ((x + 1.3) / 2.6);
        pos.setZ(i, wave);
      }
      pos.needsUpdate = true;
    });
  }

  return {
    group,
    colliders,
    heightZones,
    getGroundHeightAt,
    setNightMode,
    setDebugColliders,
    update
  };
}
