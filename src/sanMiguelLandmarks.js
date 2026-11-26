import * as THREE from 'three';
import {
  flatMat,
  makeWindowMat,
  createPanelTexture,
  addDetailedWindow,
  addRibbedAwning,
  addBalcony,
  addACUnit,
  addRoofDetails,
  addNeonSign
} from './architectureKit.js';

function enableGroupShadows(g) {
  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
}

// 1. CATEDRAL DE SAN MIGUEL ARCÁNGEL + PLAZOLETA
export function buildCathedralLandmark(world, cx, cz, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(cx, 0.12, cz);
  g.rotation.y = rotY;

  const stoneTex = createPanelTexture('#efe4d8', '#d6c7b8', 6, 10);
  const matStone = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.82 });
  const matTrim = flatMat(0xdcd0c0);
  const matSpire = flatMat(0x2563eb, { roughness: 0.38, metalness: 0.3 });
  const matDoor = flatMat(0x4a2c16);
  const matGold = flatMat(0xf59e0b, { metalness: 0.7, roughness: 0.3 });
  const matGlass = makeWindowMat(0x4f46e5, 0xf59e0b);

  const steps = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.45, 2.2), matTrim);
  steps.position.set(-1.6, 0.22, 4.2);
  g.add(steps);

  const nave = new THREE.Mesh(new THREE.BoxGeometry(11.4, 8.2, 11.2), matStone);
  nave.position.set(-1.6, 4.3, -2.2);
  g.add(nave);

  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(12.0, 8.8, 1.1), matStone);
  frontWall.position.set(-1.6, 4.6, 3.4);
  g.add(frontWall);

  for (const px of [-7.4, -4.1, 0.9, 4.2]) {
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.65, 9.5, 1.45), matTrim);
    pilaster.position.set(px, 4.9, 3.5);
    g.add(pilaster);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.55, 1.65), matTrim);
    cap.position.set(px, 9.8, 3.5);
    g.add(cap);
  }

  [-3.85, 0, 3.85].forEach((offsetX, idx) => {
    const isCenter = idx === 1;
    const w = isCenter ? 2.6 : 1.75;
    const h = isCenter ? 3.8 : 2.9;
    const xPos = -1.6 + offsetX;

    const door = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.35), matDoor);
    door.position.set(xPos, h / 2 + 0.4, 3.95);
    g.add(door);

    const arch = new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2, 0.45, 12), matTrim);
    arch.rotation.x = Math.PI / 2;
    arch.position.set(xPos, h + 0.35, 3.98);
    g.add(arch);

    for (const colX of [-w / 2 - 0.18, w / 2 + 0.18]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, h, 8), matTrim);
      col.position.set(xPos + colX, h / 2 + 0.4, 4.18);
      g.add(col);
    }

    const ped = new THREE.Mesh(new THREE.ConeGeometry(w * 0.92, isCenter ? 1.7 : 1.25, 3), matTrim);
    ped.rotation.y = Math.PI / 6;
    ped.scale.set(1.22, 1, 0.32);
    ped.position.set(xPos, h + (isCenter ? 1.25 : 0.95), 4.08);
    g.add(ped);
  });

  const stainedGlass = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.9, 0.25), matGlass);
  stainedGlass.position.set(-1.6, 6.5, 4.02);
  g.add(stainedGlass);

  // Bell Tower + Illuminated Clock + Golden Bell + Blue Pyramid Spire
  const towerBase = new THREE.Mesh(new THREE.BoxGeometry(3.6, 4.2, 3.6), matStone);
  towerBase.position.set(-1.6, 10.6, 2.3);
  g.add(towerBase);

  for (const tx of [-2.3, 2.3]) {
    const miniT = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.4, 1.1), matTrim);
    miniT.position.set(-1.6 + tx, 10.1, 2.8);
    g.add(miniT);
    const miniSpire = new THREE.Mesh(new THREE.ConeGeometry(0.62, 2.0, 4), matSpire);
    miniSpire.rotation.y = Math.PI / 4;
    miniSpire.position.set(-1.6 + tx, 12.2, 2.8);
    g.add(miniSpire);
  }

  const clock = new THREE.Mesh(
    new THREE.CylinderGeometry(0.82, 0.82, 0.22, 18),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfbbf24, emissiveIntensity: 0.9 })
  );
  clock.rotation.x = Math.PI / 2;
  clock.position.set(-1.6, 10.8, 4.12);
  g.add(clock);

  const belfryY = 14.0;
  for (const [bx, bz] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) {
    const bp = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.8, 0.55), matStone);
    bp.position.set(-1.6 + bx, belfryY, 2.3 + bz);
    g.add(bp);
  }
  const bell = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.9, 10), matGold);
  bell.position.set(-1.6, belfryY - 0.1, 2.3);
  g.add(bell);

  const spire = new THREE.Mesh(new THREE.ConeGeometry(2.15, 6.6, 4), matSpire);
  spire.rotation.y = Math.PI / 4;
  spire.position.set(-1.6, 18.7, 2.3);
  g.add(spire);

  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.35, 0.16), matSpire);
  crossV.position.set(-1.6, 22.3, 2.3);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.16, 0.16), matSpire);
  crossH.position.set(-1.6, 22.5, 2.3);
  g.add(crossV, crossH);

  // Side Plazoleta with benches
  const grass = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.14, 14.0), flatMat(0x65a30d));
  grass.position.set(7.1, 0.07, 0);
  g.add(grass);
  for (const bz of [-2.8, 3.2]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.45, 2.1), flatMat(0x92400e));
    bench.position.set(5.4, 0.3, bz);
    g.add(bench);
  }

  enableGroupShadows(g);
  world.scene.add(g);
  world._addBoxCollider(cx, 5.0, cz, 14, 10, 14);
  world.buildings.push({ x: cx, z: cz, w: 18, d: 15, isHome: false });
}

// 2. BANCO DE LA NACIÓN ARGENTINA (Granite panels + corner colonnade)
export function buildBankLandmark(world, cx, cz, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(cx, 0.12, cz);
  g.rotation.y = rotY;

  const graniteTex = createPanelTexture('#78716c', '#57534e', 6, 4);
  const bankStone = new THREE.MeshStandardMaterial({ map: graniteTex, roughness: 0.72 });
  const bankDark = flatMat(0x3f3a36);
  const bankGlass = makeWindowMat(0x1d4ed8, 0x93c5fd);

  const bankUpper = new THREE.Mesh(new THREE.BoxGeometry(11.2, 4.1, 10.2), bankStone);
  bankUpper.position.set(0, 5.55, 0);
  g.add(bankUpper);

  const bankLower = new THREE.Mesh(new THREE.BoxGeometry(9.8, 3.5, 8.8), bankStone);
  bankLower.position.set(0.6, 1.75, -0.6);
  g.add(bankLower);

  const cornerCol = new THREE.Mesh(new THREE.BoxGeometry(0.75, 3.6, 0.75), bankDark);
  cornerCol.position.set(-4.9, 1.8, 4.4);
  g.add(cornerCol);

  addDetailedWindow(g, -2.2, 5.5, 5.12, 0, 3.6, 2.2, 0xcbd5e1, bankGlass);
  addDetailedWindow(g, 2.3, 5.5, 5.12, 0, 3.6, 2.2, 0xcbd5e1, bankGlass);
  addDetailedWindow(g, -5.62, 5.5, 0, -Math.PI / 2, 6.2, 2.2, 0xcbd5e1, bankGlass);

  const cornice = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.65, 10.6), bankDark);
  cornice.position.set(0, 7.8, 0);
  g.add(cornice);
  addRoofDetails(g, 0, 8.1, 0, 10.8, 9.8);

  const logoRing = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.09, 8, 18), flatMat(0xe2e8f0, { metalness: 0.6 }));
  logoRing.position.set(0, 7.0, 5.25);
  g.add(logoRing);

  addNeonSign(g, 'BANCO NACIÓN', 'SAN MIGUEL', '#44403c', '#f8fafc', '#60a5fa', 0, 4.15, 5.25, 0, 4.8, 1.15);

  enableGroupShadows(g);
  world.scene.add(g);
  world._addBoxCollider(cx, 4.0, cz, 11.4, 8.0, 10.4);
  world.buildings.push({ x: cx, z: cz, w: 11.5, d: 10.5, isHome: false });
}

// 3. TEAL CORNER SHOP (KIOSCO / ALMACÉN 24HS) + CONFITERÍA WITH OUTDOOR TABLES
export function buildStylizedCornerShops(world, cx, cz, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(cx, 0.12, cz);
  g.rotation.y = rotY;

  const tealWall = flatMat(0x0d9488);
  const shopWin = makeWindowMat(0x1e293b, 0xfde047);

  const cornerBldg = new THREE.Mesh(new THREE.BoxGeometry(9.0, 10.6, 9.0), tealWall);
  cornerBldg.position.set(4.6, 5.3, 0);
  g.add(cornerBldg);

  for (const my of [3.9, 7.2, 10.6]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.32, 9.4), flatMat(0x0f766e));
    band.position.set(4.6, my, 0);
    g.add(band);
  }

  addDetailedWindow(g, 4.6, 1.55, -4.52, Math.PI, 6.4, 2.5, 0x9a3412, shopWin);
  addDetailedWindow(g, 9.12, 1.55, 0, Math.PI / 2, 6.0, 2.5, 0x9a3412, shopWin);
  addRibbedAwning(g, 4.6, 3.35, -4.55, Math.PI, 7.4, 1.85, 0xf97316, 0xffffff);
  addRibbedAwning(g, 9.15, 3.35, 0, Math.PI / 2, 7.4, 1.85, 0xf97316, 0xffffff);

  for (let fy = 0; fy < 2; fy++) {
    const yPos = 5.55 + fy * 3.2;
    for (const wx of [-1.9, 1.9]) {
      addDetailedWindow(g, 4.6 + wx, yPos, -4.52, Math.PI, 1.65, 2.0, 0xc2410c, shopWin, fy === 0);
    }
  }
  addBalcony(g, 9.1, 7.25, 0, Math.PI / 2, 4.8, 1.0, 0xfed7aa, 0x1e293b);
  addACUnit(g, 9.12, 5.2, -2.8, Math.PI / 2);
  addNeonSign(g, 'KIOSCO 24HS', 'TRIBULATO', '#0f172a', '#fde047', '#f59e0b', 9.7, 5.6, -4.6, Math.PI / 4, 2.8, 1.35);
  addRoofDetails(g, 4.6, 10.6, 0, 8.8, 8.8);

  // Confitería next door with outdoor umbrella tables
  const cafeBody = new THREE.Mesh(new THREE.BoxGeometry(8.8, 5.4, 8.2), flatMat(0xfef3c7));
  cafeBody.position.set(-4.8, 2.7, 0);
  g.add(cafeBody);
  addDetailedWindow(g, -4.8, 1.6, -4.12, Math.PI, 6.2, 2.4, 0x78350f, shopWin);
  addRibbedAwning(g, -4.8, 3.25, -4.15, Math.PI, 7.0, 1.75, 0x78350f, 0xfef3c7);
  addNeonSign(g, 'CONFITERÍA', 'SAN MIGUEL', '#78350f', '#fef3c7', '#fbbf24', -4.8, 4.65, -4.22, Math.PI, 4.8, 1.15);

  for (const tx of [-6.8, -2.8]) {
    const tg = new THREE.Group();
    tg.position.set(tx, 0, -5.6);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.78, 6), flatMat(0x1e293b));
    leg.position.y = 0.39;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 10), flatMat(0xf8fafc));
    top.position.y = 0.78;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 6), flatMat(0x78350f));
    pole.position.y = 1.1;
    const umb = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.42, 8), flatMat(0xd97706));
    umb.position.y = 2.25;
    tg.add(leg, top, pole, umb);
    g.add(tg);
  }

  enableGroupShadows(g);
  world.scene.add(g);
  world._addBoxCollider(cx, 5.0, cz, 18.5, 10.0, 9.2);
  world.buildings.push({ x: cx, z: cz, w: 18.5, d: 9.2, isHome: false });
}

// 4. RIGEL + LA FÁBRICA + FLOWER KIOSK
export function buildShopsAndFlowerKiosk(world, cx, cz, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(cx, 0.12, cz);
  g.rotation.y = rotY;

  const rigelWin = makeWindowMat(0x0f172a, 0x93c5fd);
  const blueShop = new THREE.Mesh(new THREE.BoxGeometry(8.2, 6.4, 8.6), flatMat(0xe2e8f0));
  blueShop.position.set(-4.6, 3.2, 0);
  g.add(blueShop);
  addDetailedWindow(g, -4.6, 1.5, 4.32, 0, 5.8, 2.4, 0x1e3a8a, rigelWin);
  addRibbedAwning(g, -4.6, 3.2, 4.35, 0, 6.8, 1.7, 0x1d4ed8, 0x2563eb);
  addNeonSign(g, 'RIGEL', 'DEPORTES & MODA', '#1e3a8a', '#ffffff', '#38bdf8', -4.6, 4.6, 4.42, 0, 5.6, 1.3);

  const pinkShop = new THREE.Mesh(new THREE.BoxGeometry(8.8, 5.6, 8.4), flatMat(0xf1f5f9));
  pinkShop.position.set(4.6, 2.8, 0);
  g.add(pinkShop);
  addDetailedWindow(g, 4.6, 1.5, 4.22, 0, 6.2, 2.4, 0xbe123c, rigelWin);
  addRibbedAwning(g, 4.6, 2.95, 4.25, 0, 7.2, 1.5, 0xe11d48, 0xffffff);
  addNeonSign(g, 'LA FÁBRICA', 'COMPARTÍ ALGO RICO', '#be123c', '#ffffff', '#fb7185', 4.6, 4.3, 4.32, 0, 6.4, 1.3);

  // Flower Kiosk on sidewalk
  const kioskG = new THREE.Group();
  kioskG.position.set(0, 0, 6.0);
  const kBase = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.0, 1.5), flatMat(0x44403c));
  kBase.position.y = 0.5;
  kioskG.add(kBase);
  addRibbedAwning(kioskG, 0, 2.35, -0.7, 0, 3.2, 1.8, 0x991b1b, 0xfef2f2);
  [0xef4444, 0xfacc15, 0xec4899, 0xa855f7, 0xf97316, 0x22c55e].forEach((fc, idx) => {
    const bouquet = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), flatMat(fc));
    bouquet.position.set(-1.1 + idx * 0.44, 1.25, 0.38);
    kioskG.add(bouquet);
  });
  g.add(kioskG);

  enableGroupShadows(g);
  world.scene.add(g);
  world._addBoxCollider(cx, 3.2, cz, 17.8, 6.4, 8.8);
  world.buildings.push({ x: cx, z: cz, w: 18, d: 9, isHome: false });
}

// 5. DETAILED 5-STORY APARTMENT TOWER (Balconies + Windows + Roof Terrace)
export function buildDetailedApartmentTower(world, cx, cz, rotY = 0, baseHex = '#d97706', lineHex = '#b45309') {
  const g = new THREE.Group();
  g.position.set(cx, 0.12, cz);
  g.rotation.y = rotY;

  const aptTex = createPanelTexture(baseHex, lineHex, 8, 12);
  const apt = new THREE.Mesh(new THREE.BoxGeometry(10.6, 14.8, 9.2), new THREE.MeshStandardMaterial({ map: aptTex, roughness: 0.8 }));
  apt.position.set(0, 7.4, 0);
  g.add(apt);

  const aptWin = makeWindowMat(0x1e293b, 0xfef08a);
  for (let floor = 0; floor < 4; floor++) {
    const fy = 3.2 + floor * 2.9;
    addBalcony(g, 0, fy - 1.0, 4.6, 0, 8.2, 1.05, 0xfef3c7, 0x1e293b);
    for (const wx of [-2.6, 0, 2.6]) {
      addDetailedWindow(g, wx, fy, 4.62, 0, 1.55, 1.75, 0x57534e, aptWin);
    }
  }
  addRoofDetails(g, 0, 14.8, 0, 10.4, 9.0);

  enableGroupShadows(g);
  world.scene.add(g);
  const swapXZ = Math.abs(Math.sin(rotY)) > 0.707;
  world._addBoxCollider(cx, 7.4, cz, swapXZ ? 9.4 : 10.8, 14.8, swapXZ ? 10.8 : 9.4);
  world.buildings.push({ x: cx, z: cz, w: swapXZ ? 9.4 : 10.8, d: swapXZ ? 10.8 : 9.4, isHome: false });
}
