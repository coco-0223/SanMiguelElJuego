import * as THREE from 'three';

// Cache de materiales y texturas para no duplicar memoria si instanciás más de uno
const matCache = new Map();

function getMat(color, roughness = 0.85, metalness = 0.05, extra = {}) {
  const key = `${color}_${roughness}_${metalness}_${JSON.stringify(extra)}`;
  if (!matCache.has(key)) {
    matCache.set(
      key,
      new THREE.MeshStandardMaterial({
        color,
        roughness,
        metalness,
        ...extra,
      })
    );
  }
  return matCache.get(key);
}

// ============================================================================
// GENERADORES DE TEXTURAS PROCEDURALES (CARTELERÍA ROCÍO Y DETALLES)
// ============================================================================

function createExteriorSignTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');

  // Fondo violeta oscuro característico (mismo largo, sin listas laterales)
  ctx.fillStyle = '#2b1644';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Óvalo central amarillo con borde azul
  ctx.save();
  ctx.translate(512, 160);
  ctx.fillStyle = '#f5d442';
  ctx.strokeStyle = '#1b365d';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.ellipse(0, 0, 165, 105, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cinta horizontal amarilla
  ctx.fillStyle = '#f5d442';
  ctx.fillRect(-195, -38, 390, 80);
  ctx.strokeRect(-195, -38, 390, 80);

  // Subtítulo superior
  ctx.fillStyle = '#1b365d';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('• CARNICERIA • GRANJA •', 0, -56);

  // Texto principal ROCIO
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1b365d';
  ctx.lineWidth = 8;
  ctx.font = '900 72px sans-serif';
  ctx.strokeText('ROCIO', 0, 24);
  ctx.fillText('ROCIO', 0, 24);

  // Detalle N&A
  ctx.fillStyle = '#d93829';
  ctx.font = 'italic bold 24px sans-serif';
  ctx.fillText('N&A', 0, 56);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMainSignTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');

  // Fondo violeta oscuro característico
  ctx.fillStyle = '#2b1644';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Óvalo central amarillo con borde azul
  ctx.save();
  ctx.translate(512, 155);
  ctx.fillStyle = '#f5d442';
  ctx.strokeStyle = '#1b365d';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.ellipse(0, 0, 145, 95, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cinta horizontal amarilla
  ctx.fillStyle = '#f5d442';
  ctx.fillRect(-175, -35, 350, 75);
  ctx.strokeRect(-175, -35, 350, 75);

  // Subtítulo superior
  ctx.fillStyle = '#1b365d';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('• CARNICERIA • GRANJA •', 0, -52);

  // Texto principal ROCIO
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1b365d';
  ctx.lineWidth = 7;
  ctx.font = '900 66px sans-serif';
  ctx.strokeText('ROCIO', 0, 22);
  ctx.fillText('ROCIO', 0, 22);

  // Detalle N&A
  ctx.fillStyle = '#d93829';
  ctx.font = 'italic bold 22px sans-serif';
  ctx.fillText('N&A', 0, 50);
  ctx.restore();

  // Listas de precios laterales (Vacuno / Cerdo / Embutidos)
  const drawPriceColumn = (x, title, items) => {
    // Cabecera roja
    ctx.fillStyle = '#d92b2b';
    ctx.beginPath();
    ctx.roundRect(x, 22, 260, 34, 10);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, x + 130, 46);

    ctx.font = 'bold 14px sans-serif';
    items.forEach((item, i) => {
      const y = 78 + i * 24;
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'right';
      ctx.fillText(item, x + 155, y);

      // Píldora roja de precio
      ctx.fillStyle = '#d92b2b';
      ctx.beginPath();
      ctx.roundRect(x + 165, y - 13, 85, 16, 6);
      ctx.fill();

      ctx.fillStyle = '#f5d442';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('$ ----', x + 207, y - 1);
      ctx.font = 'bold 14px sans-serif';
    });
  };

  drawPriceColumn(35, 'Vacuno', [
    'Bola de lomo',
    'Cuadrada',
    'Nalga',
    'Peceto',
    'Asado',
    'Vacío',
    'Matambre',
    'Entraña',
    'Osobuco',
  ]);

  drawPriceColumn(725, 'Cerdo & Embutidos', [
    'Pechito',
    'Bondiola',
    'Solomillo',
    'Milanesas 2kg',
    'Chorizo Mezcla',
    'Puro Cerdo',
    'Morcilla',
    'Salchicha Parr.',
    'Pollo / Supremas',
  ]);

  // Cartelito Vacuno Ofertas
  ctx.fillStyle = '#d92b2b';
  ctx.beginPath();
  ctx.roundRect(412, 265, 200, 32, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Vacuno Ofertas', 512, 287);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSideBoardTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#2b1644';
  ctx.fillRect(0, 0, 512, 256);

  const cols = [
    {
      x: 20,
      title: 'Congelados',
      items: ['Nuggets', 'Medallón Pollo', 'Patitas JyQ', 'Bastón Muzza', 'Noisette', 'Formitas'],
    },
    {
      x: 265,
      title: 'Granja / Pollo',
      items: ['Alitas 2 kg', 'Supremas 2 kg', 'Cajón Pollo', 'Menudos 3 kg', 'Milanesas', 'Pollo Entero'],
    },
  ];

  cols.forEach((col) => {
    ctx.fillStyle = '#d92b2b';
    ctx.beginPath();
    ctx.roundRect(col.x, 16, 225, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(col.title, col.x + 112, 37);

    col.items.forEach((it, idx) => {
      const y = 70 + idx * 28;
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(it, col.x + 135, y);

      ctx.fillStyle = '#d92b2b';
      ctx.beginPath();
      ctx.roundRect(col.x + 145, y - 13, 75, 17, 6);
      ctx.fill();
    });
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createExitSignTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1b7a3d';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 244, 84);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 46px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SALIDA', 128, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// CONSTRUCTOR PRINCIPAL DEL EDIFICIO
// ============================================================================

/**
 * Construye "Rocío - Carnicería & Granja" con interior espacioso y detallado.
 * @param {object} world - Instancia del mundo del juego
 * @param {number} cx - Centro X en coordenadas de mundo
 * @param {number} cz - Centro Z en coordenadas de mundo
 * @param {number} rotY - Rotación Y en radianes
 * @returns {object} Metadata, dimensiones y puntos de interacción/loot
 */
export function buildRocioCarniceria(world, cx = 0, cz = 0, rotY = 0) {
  // Dimensiones amplias: 13m de ancho (X) x 11m de profundidad (Z) x 3.3m de alto (Y)
  const W = 13.0;
  const D = 11.0;
  const H = 3.3;
  const halfW = W / 2; // 6.5
  const halfD = D / 2; // 5.5
  const wallT = 0.25;

  const root = new THREE.Group();
  root.position.set(cx, 0, cz);
  root.rotation.y = rotY;

  const cosR = Math.cos(rotY);
  const sinR = Math.sin(rotY);

  // Transforma coordenadas locales del edificio a coordenadas globales del mundo
  const toWorld = (lx, lz) => ({
    x: cx + lx * cosR + lz * sinR,
    z: cz - lx * sinR + lz * cosR,
  });

  // Helper para crear un mesh local rápido
  const addBox = (parent, w, h, d, x, y, z, mat, castShadow = true, receiveShadow = true) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    parent.add(mesh);
    return mesh;
  };

  // Helper para registrar collider sólido respetando rotación del edificio
  const addLocalCollider = (lx, ly, lz, w, h, d) => {
    const wp = toWorld(lx, lz);
    const swapXZ = Math.abs(Math.sin(rotY)) > 0.707;
    world._addBoxCollider(wp.x, ly, wp.z, swapXZ ? d : w, h, swapXZ ? w : d);
  };

  // Helper para registrar pared con colisión respetando rotación
  const addLocalWall = (lx, ly, lz, w, h, d, color) => {
    const wp = toWorld(lx, lz);
    const swapXZ = Math.abs(Math.sin(rotY)) > 0.707;
    world._addWall(wp.x, ly, wp.z, swapXZ ? d : w, h, swapXZ ? w : d, color);
  };

  // --------------------------------------------------------------------------
  // 1. PISO GRANITO COMERCIAL & TECHO TRANSITABLE
  // --------------------------------------------------------------------------
  const floorMat = getMat(0xb8b5ae, 0.85, 0.05);
  addBox(root, W, 0.12, D, 0, 0.06, 0, floorMat, false, true);

  // Techo losa + parapeto bajo perimetral
  const roofMat = getMat(0x8e8c87, 0.9, 0.05);
  addBox(root, W + 0.3, 0.25, D + 0.3, 0, H + 0.125, 0, roofMat, true, true);

  // Parapeto superior pintado de azul institucional
  const parapetMat = getMat(0x16325c, 0.85, 0.02);
  addBox(root, W + 0.3, 0.35, 0.2, 0, H + 0.42, halfD + 0.05, parapetMat);
  addBox(root, W + 0.3, 0.35, 0.2, 0, H + 0.42, -halfD - 0.05, parapetMat);
  addBox(root, 0.2, 0.35, D, -halfW - 0.05, H + 0.42, 0, parapetMat);
  addBox(root, 0.2, 0.35, D, halfW + 0.05, H + 0.42, 0, parapetMat);

  // Registrar techo caminable y escalera trasera
  const ladderLocalX = 0;
  const ladderLocalZ = -halfD - 0.35;
  const ladderWorld = toWorld(ladderLocalX, ladderLocalZ);

  world.roofs.push({
    id: `rocio_carniceria_${Math.round(cx)}_${Math.round(cz)}`,
    x: cx,
    z: cz,
    halfW,
    halfD,
    y: H + 0.25,
    hasLadder: true,
    ladderX: ladderWorld.x,
    ladderZ: ladderWorld.z,
    isHome: false,
  });

  // Escalera metálica exterior trasera visual
  const ladderMat = getMat(0x4a4f55, 0.6, 0.6);
  addBox(root, 0.06, H + 0.4, 0.06, -0.25, (H + 0.4) / 2, -halfD - 0.22, ladderMat);
  addBox(root, 0.06, H + 0.4, 0.06, 0.25, (H + 0.4) / 2, -halfD - 0.22, ladderMat);
  for (let ry = 0.35; ry <= H + 0.2; ry += 0.35) {
    addBox(root, 0.5, 0.04, 0.04, 0, ry, -halfD - 0.22, ladderMat);
  }

  // --------------------------------------------------------------------------
  // 2. PAREDES PERIMETRALES (AZUL EXTERIOR), FACHADA NARANJA/ROJA Y PUERTAS
  // --------------------------------------------------------------------------
  const wallWhite = 0x1b3b6f; // Azul exterior institucional (mantiene lo naranja/rojo del frente!)
  const tileWhiteMat = getMat(0xf7f9fa, 0.4, 0.05);
  const pineWoodMat = getMat(0xb88655, 0.8, 0.02);
  const frameRedMat = getMat(0xd93829, 0.55, 0.15);
  const glassMat = getMat(0xa8d8ea, 0.15, 0.1, { transparent: true, opacity: 0.38 });

  // Pared trasera (Z = -halfD) - Completa
  addLocalWall(0, H / 2, -halfD, W, H, wallT, wallWhite);
  // Zócalo de azulejo blanco en pared trasera
  addBox(root, W - 0.3, 1.5, 0.04, 0, 0.75, -halfD + 0.14, tileWhiteMat);

  // Pared izquierda (X = -halfW) - Con puerta trasera de depósito/salida
  // Tramo frontal izquierda
  addLocalWall(-halfW, H / 2, 1.2, wallT, H, 7.2, wallWhite);
  // Tramo trasero izquierda
  addLocalWall(-halfW, H / 2, -4.45, wallT, H, 2.1, wallWhite);
  // Dintel puerta trasera (Z = -2.9, ancho 1.0m)
  addLocalWall(-halfW, H - 0.55, -2.9, wallT, 1.1, 1.0, wallWhite);
  const backDoorPos = toWorld(-halfW, -2.9);
  const backDoor = world._addDoor(backDoorPos.x, backDoorPos.z, rotY + Math.PI / 2);

  // Pared derecha (X = +halfW) - Revestida en madera machimbrada en la zona de freezers
  addLocalWall(halfW, H / 2, 0, wallT, H, D, wallWhite);
  addBox(root, 0.06, 2.2, 6.2, halfW - 0.14, 1.1, -1.2, pineWoodMat);
  // Franja decorativa tipo piedra/mármol sobre la madera (como en la foto)
  addBox(root, 0.07, 0.55, 6.2, halfW - 0.14, 2.48, -1.2, getMat(0x9e8c7a, 0.75));

  // Pared frontal (Z = +halfD) - Estilo vidriera comercial con marcos rojo/naranja
  // Puerta principal en X = -4.2 (ancho 1.2m, alto 2.2m)
  addLocalWall(-5.65, H / 2, halfD, 1.7, H, wallT, wallWhite); // Pilar izquierdo
  addLocalWall(-4.2, H - 0.55, halfD, 1.2, 1.1, wallT, wallWhite); // Dintel puerta
  const frontDoorPos = toWorld(-4.2, halfD);
  const frontDoor = world._addDoor(frontDoorPos.x, frontDoorPos.z, rotY);

  // Cartel luminoso "SALIDA" sobre la puerta principal (lado interior)
  const exitMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.34),
    new THREE.MeshStandardMaterial({ map: createExitSignTexture(), roughness: 0.4 })
  );
  exitMesh.position.set(-4.2, 2.55, halfD - 0.14);
  exitMesh.rotation.y = Math.PI;
  root.add(exitMesh);

  // Gran ventanal frontal (X = -3.6 hasta +6.5): murete bajo + vidrio con marco rojo
  addLocalWall(1.45, 0.4, halfD, 10.1, 0.8, wallT, 0xd93829);
  addLocalWall(1.45, H - 0.25, halfD, 10.1, 0.5, wallT, wallWhite);
  // Vidrio del frente (sin collider extra porque el murete y dintel ya cubren o se pone collider)
  addLocalCollider(1.45, 1.8, halfD, 10.1, 2.0, 0.15);
  addBox(root, 10.0, 2.0, 0.05, 1.45, 1.8, halfD, glassMat, false, false);
  // Montantes verticales rojos de la vidriera
  for (let mx = -3.5; mx <= 6.3; mx += 2.45) {
    addBox(root, 0.1, 2.05, 0.16, mx, 1.8, halfD, frameRedMat);
  }

  // Cartel exterior de fachada sobre el frente (solo logo central, mismo largo!)
  const exteriorSignMat = new THREE.MeshStandardMaterial({
    map: createExteriorSignTexture(),
    roughness: 0.45,
  });
  const facadeBanner = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.1), exteriorSignMat);
  facadeBanner.position.set(0.5, H - 0.15, halfD + 0.16);
  root.add(facadeBanner);

  // --------------------------------------------------------------------------
  // 3. CARTELERÍA INTERIOR GIGANTE (PARED TRASERA Y DERECHA — con listas!)
  // --------------------------------------------------------------------------
  const interiorSignMat = new THREE.MeshStandardMaterial({
    map: createMainSignTexture(),
    roughness: 0.45,
  });
  const mainBoard = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 1.55), interiorSignMat);
  mainBoard.position.set(-1.1, 2.45, -halfD + 0.15);
  root.add(mainBoard);

  const sideBoardMat = new THREE.MeshStandardMaterial({
    map: createSideBoardTexture(),
    roughness: 0.45,
  });
  const sideBoard = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.35), sideBoardMat);
  sideBoard.position.set(halfW - 0.15, 2.55, -2.5);
  sideBoard.rotation.y = -Math.PI / 2;
  root.add(sideBoard);

  // --------------------------------------------------------------------------
  // 4. MOSTRADORES BATEA REFRIGERADOS EN "L" (ZONA DE ATENCIÓN)
  // --------------------------------------------------------------------------
  const steelMat = getMat(0xbec4ca, 0.35, 0.75);
  const darkBaseMat = getMat(0x3a3f44, 0.7, 0.3);
  const meatBeefMat = getMat(0xb83232, 0.6, 0.05);
  const meatChickenMat = getMat(0xe8a898, 0.65, 0.05);
  const trayWhiteMat = getMat(0xf5f5f5, 0.4, 0.05);

  const buildDisplayCounter = (lx, lz, length, rotCounterY, isChicken = false) => {
    const g = new THREE.Group();
    g.position.set(lx, 0, lz);
    g.rotation.y = rotCounterY;

    const depth = 1.05;
    // Base metálica
    addBox(g, length, 0.72, depth, 0, 0.36, 0, steelMat);
    addBox(g, length - 0.1, 0.14, depth - 0.1, 0, 0.07, 0, darkBaseMat);

    // Mesada trasera de corte (lado carnicero)
    addBox(g, length, 0.06, 0.35, 0, 0.75, -depth / 2 + 0.175, trayWhiteMat);

    // Cúpula de vidrio exhibidora
    addBox(g, length - 0.06, 0.48, depth - 0.32, 0, 0.96, 0.12, glassMat, false, false);
    // Perfil superior acero
    addBox(g, length, 0.05, 0.28, 0, 1.22, -0.02, steelMat);

    // Bandejas con cortes de carne / pollo adentro
    const meatMat = isChicken ? meatChickenMat : meatBeefMat;
    const numTrays = Math.floor(length / 0.7);
    const startX = -((numTrays - 1) * 0.65) / 2;
    for (let i = 0; i < numTrays; i++) {
      const tx = startX + i * 0.65;
      addBox(g, 0.55, 0.04, 0.52, tx, 0.75, 0.14, trayWhiteMat);
      // Cortes apilados low-poly
      addBox(g, 0.44, 0.09, 0.38, tx, 0.81, 0.14, meatMat);
      addBox(g, 0.32, 0.06, 0.26, tx + 0.03, 0.88, 0.12, meatMat);
    }

    root.add(g);
  };

  // Batea principal trasera (Vacuno y Cerdo) - De X = -4.5 a X = +1.7 (largo 6.2m)
  buildDisplayCounter(-1.4, -3.1, 6.2, 0, false);
  addLocalCollider(-1.4, 0.6, -3.1, 6.2, 1.2, 1.05);

  // Batea lateral izquierda (Pollo y Granja) - En X = -4.8, Z = -0.6 (largo 3.2m)
  buildDisplayCounter(-4.8, -0.6, 3.2, Math.PI / 2, true);
  addLocalCollider(-4.8, 0.6, -0.6, 1.05, 1.2, 3.2);

  // Ganchera aérea y estante verde colgante sobre el mostrador principal
  addBox(root, 5.8, 0.05, 0.05, -1.4, 2.05, -3.3, steelMat);
  addBox(root, 0.05, 0.6, 0.05, -4.1, 2.35, -3.3, steelMat);
  addBox(root, 0.05, 0.6, 0.05, 1.3, 2.35, -3.3, steelMat);

  // Estante verde metálico de condimentos colgante (como en la foto 3 y 7)
  const greenRackMat = getMat(0x1f6e43, 0.6, 0.3);
  addBox(root, 1.1, 0.9, 0.25, 0.6, 1.75, -3.25, greenRackMat);
  // Paquetitos de colores adentro del estante verde
  const packColors = [0xd93829, 0xf5bf38, 0x2e8b57, 0xe67e22];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      addBox(
        root,
        0.2,
        0.22,
        0.12,
        0.25 + col * 0.23,
        1.45 + row * 0.28,
        -3.22,
        getMat(packColors[(row + col) % packColors.length], 0.7)
      );
    }
  }

  // Balanza digital comercial sobre la mesada
  addBox(root, 0.36, 0.12, 0.38, 1.3, 1.28, -3.1, getMat(0xeaeaea, 0.4));
  addBox(root, 0.32, 0.25, 0.06, 1.3, 1.46, -3.25, getMat(0x222222, 0.5));

  // --------------------------------------------------------------------------
  // 5. ZONA DERECHA: PILA DE CARBÓN, HELADERA VERTICAL Y FREEZER HORIZONTAL
  // --------------------------------------------------------------------------
  // Rincón fondo-derecha (X = 2.6 a 3.9, Z = -4.2): Bolsas de carbón apiladas
  const charcoalMat = getMat(0x232528, 0.92, 0.02);
  const charcoalLabelMat = getMat(0x52a868, 0.8, 0.02);

  const coalBasePositions = [
    [2.4, 0.22, -4.4],
    [2.95, 0.22, -4.4],
    [3.5, 0.22, -4.4],
    [2.4, 0.22, -3.8],
    [2.95, 0.22, -3.8],
    [2.65, 0.58, -4.3],
    [3.25, 0.58, -4.3],
    [2.7, 0.58, -3.8],
    [2.95, 0.94, -4.2],
  ];
  coalBasePositions.forEach(([bx, by, bz], i) => {
    const bag = addBox(root, 0.48, 0.32, 0.54, bx, by, bz, charcoalMat);
    bag.rotation.y = (i % 3 - 1) * 0.12;
    addBox(root, 0.28, 0.16, 0.55, bx, by, bz, charcoalLabelMat);
  });
  addLocalCollider(2.95, 0.55, -4.1, 1.6, 1.1, 1.2);

  // Heladera exhibidora vertical blanca (pegada a pared derecha, Z = -2.6)
  const fridgeWhiteMat = getMat(0xf4f6f8, 0.35, 0.1);
  const fridgeX = halfW - 0.65;
  const fridgeZ = -2.5;
  addBox(root, 0.85, 2.05, 0.9, fridgeX, 1.025, fridgeZ, fridgeWhiteMat);
  // Rejilla inferior negra
  addBox(root, 0.87, 0.32, 0.92, fridgeX, 0.16, fridgeZ, darkBaseMat);
  // Puerta de vidrio frontal (mirando hacia -X)
  addBox(root, 0.04, 1.55, 0.78, fridgeX - 0.42, 1.15, fridgeZ, glassMat, false, false);
  // Estantes internos
  for (let sy = 0.55; sy <= 1.65; sy += 0.36) {
    addBox(root, 0.65, 0.02, 0.76, fridgeX - 0.05, sy, fridgeZ, trayWhiteMat);
  }
  addLocalCollider(fridgeX, 1.025, fridgeZ, 0.85, 2.05, 0.9);

  // Freezer horizontal blanco con tapas corredizas (pegado a pared derecha, Z = -0.6)
  const freezerX = halfW - 0.65;
  const freezerZ = -0.55;
  addBox(root, 0.88, 0.92, 2.1, freezerX, 0.46, freezerZ, fridgeWhiteMat);
  addBox(root, 0.82, 0.04, 2.0, freezerX, 0.93, freezerZ, glassMat, false, false);
  addLocalCollider(freezerX, 0.46, freezerZ, 0.88, 0.92, 2.1);

  // Cuadros decorativos en la pared de madera sobre el freezer
  const artColors = [0x8b4513, 0x2f4f4f, 0x3b8ea5];
  [-1.6, -0.7, 0.2].forEach((az, idx) => {
    addBox(root, 0.05, 0.55, 0.48, halfW - 0.16, 1.75, az, getMat(0x2a1d15, 0.7));
    addBox(root, 0.06, 0.45, 0.38, halfW - 0.16, 1.75, az, getMat(artColors[idx], 0.6));
  });

  // --------------------------------------------------------------------------
  // 6. GÓNDOLA CENTRAL NEGRA (CONDIMENTOS, SALSA Y MAPLES DE HUEVOS)
  // --------------------------------------------------------------------------
  // Ubicada en el salón dejando pasillos de > 2.2m alrededor
  const gondolaX = 0.4;
  const gondolaZ = 1.2;
  const gW = 2.2;
  const gD = 1.05;
  const gH = 1.55;
  const blackIronMat = getMat(0x1f2226, 0.5, 0.65);
  const darkWoodShelfMat = getMat(0x4a3525, 0.75, 0.05);

  // 4 postes esquineros
  const postOffsets = [
    [-gW / 2 + 0.04, -gD / 2 + 0.04],
    [gW / 2 - 0.04, -gD / 2 + 0.04],
    [-gW / 2 + 0.04, gD / 2 - 0.04],
    [gW / 2 - 0.04, gD / 2 - 0.04],
  ];
  postOffsets.forEach(([px, pz]) => {
    addBox(root, 0.06, gH, 0.06, gondolaX + px, gH / 2, gondolaZ + pz, blackIronMat);
  });

  // 4 estantes (Y = 0.22, 0.68, 1.12, 1.52)
  [0.22, 0.68, 1.12, 1.52].forEach((sy) => {
    addBox(root, gW, 0.04, gD, gondolaX, sy, gondolaZ, darkWoodShelfMat);
  });

  // Estante inferior (Y = 0.22): Maples de huevos violetas con huevos blancos
  const eggTrayMat = getMat(0x5b3a8c, 0.85, 0.02);
  const eggWhiteMat = getMat(0xf8f6f0, 0.5, 0.02);
  for (let row = -1; row <= 1; row += 2) {
    for (let col = -1; col <= 1; col++) {
      const ex = gondolaX + col * 0.62;
      const ez = gondolaZ + row * 0.25;
      addBox(root, 0.48, 0.08, 0.42, ex, 0.28, ez, eggTrayMat);
      addBox(root, 0.42, 0.06, 0.36, ex, 0.34, ez, eggWhiteMat);
    }
  }

  // Estantes medios (Y = 0.68 y 1.12): Frascos de chimichurri, salsas y aderezos
  const bottleColors = [0x8b2500, 0x2e5a27, 0xd4a017, 0x3b2f2f];
  [0.68, 1.12].forEach((sy) => {
    for (let i = 0; i < 8; i++) {
      const bx = gondolaX - 0.85 + i * 0.24;
      const col = bottleColors[i % bottleColors.length];
      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 0.22, 8),
        getMat(col, 0.4, 0.1)
      );
      cyl.position.set(bx, sy + 0.13, gondolaZ + 0.22);
      root.add(cyl);

      const cyl2 = cyl.clone();
      cyl2.position.set(bx, sy + 0.13, gondolaZ - 0.22);
      root.add(cyl2);
    }
  });

  // Estante superior (Y = 1.52): Especieros de colores vibrantes (amarillo, violeta, verde, rojo)
  const spiceColors = [0xf5d442, 0x8e44ad, 0x27ae60, 0xe74c3c, 0xe67e22, 0x2980b9];
  for (let i = 0; i < 12; i++) {
    const sx = gondolaX - 0.94 + i * 0.17;
    const spice = new THREE.Mesh(
      new THREE.CylinderGeometry(0.038, 0.038, 0.2, 8),
      getMat(spiceColors[i % spiceColors.length], 0.45)
    );
    spice.position.set(sx, 1.64, gondolaZ + 0.28);
    root.add(spice);

    const spiceBack = spice.clone();
    spiceBack.position.set(sx, 1.64, gondolaZ - 0.28);
    root.add(spiceBack);
  }

  addLocalCollider(gondolaX, gH / 2, gondolaZ, gW, gH, gD);

  // --------------------------------------------------------------------------
  // 7. BANCO DE MADERA, AIRE ACONDICIONADO, MATAFUEGO Y LUCES COLGANTES
  // --------------------------------------------------------------------------
  // Banco de madera de espera junto al ventanal frontal (X = -1.2, Z = 4.3)
  const benchX = -1.2;
  const benchZ = halfD - 0.85;
  const benchWoodMat = getMat(0x8c5830, 0.8, 0.02);
  addBox(root, 1.85, 0.07, 0.52, benchX, 0.45, benchZ, benchWoodMat); // Asiento
  addBox(root, 1.85, 0.42, 0.07, benchX, 0.78, benchZ + 0.24, benchWoodMat); // Respaldo
  addBox(root, 0.09, 0.45, 0.5, benchX - 0.8, 0.225, benchZ, benchWoodMat); // Pata izq
  addBox(root, 0.09, 0.45, 0.5, benchX + 0.8, 0.225, benchZ, benchWoodMat); // Pata der
  addLocalCollider(benchX, 0.45, benchZ, 1.85, 0.9, 0.55);

  // Aire acondicionado Split en pared izquierda alta
  addBox(root, 0.26, 0.34, 1.15, -halfW + 0.26, 2.65, -0.5, fridgeWhiteMat);

  // Matafuego rojo cerca de la entrada (pared derecha frontal, Z = 4.4)
  const fireExt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.52, 10),
    getMat(0xd92b2b, 0.35, 0.4)
  );
  fireExt.position.set(halfW - 0.25, 1.25, halfD - 0.9);
  root.add(fireExt);

  // 2 lámparas colgantes industriales con luz puntual cálida
  [-2.2, 2.2].forEach((lx) => {
    addBox(root, 0.02, 0.75, 0.02, lx, H - 0.375, -0.5, blackIronMat);
    const shade = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.22, 12),
      getMat(0xdadce0, 0.4, 0.5)
    );
    shade.position.set(lx, H - 0.78, -0.5);
    root.add(shade);
  });

  const interiorLight = new THREE.PointLight(0xfff4e0, 1.35, 16);
  interiorLight.position.set(0, H - 0.85, -0.5);
  root.add(interiorLight);

  world.scene.add(root);

  // --------------------------------------------------------------------------
  // 8. REGISTRO DE SPAWNS DE LOOT TEMÁTICO E INTERACCIONES
  // --------------------------------------------------------------------------
  const lootSpawns = [
    // Arma blanca: Cuchillo de carnicero / chaira en la mesada detrás del mostrador
    {
      id: 'rocio_melee_butcher_knife',
      category: 'weapon_melee',
      itemHint: 'cuchillo_carnicero',
      position: toWorld(-1.8, -3.55),
      y: 0.85,
    },
    // Comida fresca: Cortes de carne vacuna en la batea principal
    {
      id: 'rocio_food_beef_1',
      category: 'food_fresh',
      itemHint: 'corte_asado',
      position: toWorld(-0.5, -3.0),
      y: 0.92,
    },
    // Comida fresca: Supremas / pollo en la batea lateral
    {
      id: 'rocio_food_chicken_1',
      category: 'food_fresh',
      itemHint: 'suprema_pollo',
      position: toWorld(-4.7, -0.6),
      y: 0.92,
    },
    // Bebida / Agua: Heladera exhibidora vertical
    {
      id: 'rocio_drink_fridge_1',
      category: 'drink',
      itemHint: 'botella_agua',
      position: toWorld(fridgeX - 0.65, fridgeZ),
      y: 0.9,
    },
    // Recurso / Combustible: Bolsa de carbón en el rincón derecho
    {
      id: 'rocio_resource_charcoal_1',
      category: 'resource_fuel',
      itemHint: 'bolsa_carbon',
      position: toWorld(2.3, -3.6),
      y: 0.4,
    },
    // Comida no perecedera: Maples de huevos / condimentos en góndola central
    {
      id: 'rocio_food_gondola_1',
      category: 'food_pantry',
      itemHint: 'maple_huevos',
      position: toWorld(gondolaX, gondolaZ + 0.65),
      y: 0.45,
    },
  ];

  // Si tu instancia de world tiene un array o método para registrar loot, lo poblamos automáticamente
  if (Array.isArray(world.lootSpawns)) {
    world.lootSpawns.push(...lootSpawns);
  } else if (typeof world._addLootSpawn === 'function') {
    lootSpawns.forEach((s) => world._addLootSpawn(s));
  }

  return {
    id: 'rocio_carniceria',
    group: root,
    bounds: { x: cx, z: cz, width: W, depth: D, height: H, rotY },
    doors: {
      front: frontDoor,
      back: backDoor,
    },
    lootSpawns,
  };
}