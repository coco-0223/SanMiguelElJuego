/**
 * Módulo 3D independiente: Club Zone, The Club y Anexo Rojo (Concejal Tribulato 105-169, San Miguel)
 * Compatible con Three.js (r155+ recomendado con ACESFilmicToneMapping y SRGBColorSpace).
 *
 * Uso rápido:
 *   import * as THREE from 'three';
 *   import { createClubZone } from './club_zone.js';
 *
 *   const clubZone = createClubZone(THREE, { initialMode: 'night' });
 *   clubZone.group.position.set(0, 0, 0);
 *   scene.add(clubZone.group);
 *
 *   // Para cambiar entre día, atardecer y noche:
 *   clubZone.setTimeOfDay('day'); // 'day' | 'sunset' | 'night'
 */

// =============================================================================
// GENERADORES DE TEXTURAS PROCEDURALES (AUTOCONTENIDOS)
// =============================================================================

/**
 * Crea el cartel principal "clubzone" en recuadro blanco sobre fondo negro.
 */
function createClubZoneSignTexture(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 1400;
  canvas.height = 280;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#111214';
  ctx.fillRect(0, 0, 1400, 280);
  ctx.strokeStyle = '#d1d5db';
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, 1364, 244);

  ctx.fillStyle = '#e5e7eb';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 175px "Arial Black", Impact, sans-serif';
  ctx.fillText('clubzone', 700, 148);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Crea el cartel del portal blanco "THE CLUB".
 */
function createTheClubSignTexture(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#d8dce0';
  ctx.fillRect(0, 0, 512, 128);

  ctx.fillStyle = '#52525b';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 48px "Segoe UI", Arial, sans-serif';
  ctx.fillText('THE CLUB', 256, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Crea la textura de persiana metálica enrollable para el bloque intermedio.
 */
function createShutterTexture(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 10) {
    ctx.fillStyle = '#64748b';
    ctx.fillRect(0, y, 256, 3);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, y + 3, 256, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// =============================================================================
// CONSTRUCTOR PRINCIPAL DEL EDIFICIO
// =============================================================================

/**
 * Construye el complejo completo Club Zone + The Club + Anexo Rojo.
 * Frente orientado hacia +Z (ancho total aprox. 39m, profundidad 11.5m).
 *
 * @param {object} THREE - Instancia de Three.js
 * @param {object} [options] - Opciones de configuración
 * @param {'day'|'sunset'|'night'} [options.initialMode='night'] - Estado inicial de iluminación
 * @param {boolean} [options.includeLights=true] - Si incluye las PointLights propias del edificio
 * @returns {{ group: THREE.Group, setTimeOfDay: (mode: 'day'|'sunset'|'night') => void }}
 */
export function createClubZone(THREE, options = {}) {
  const { initialMode = 'night', includeLights = true } = options;

  const group = new THREE.Group();
  group.name = 'ClubZone_SanMiguel';

  const depth = 11.5;
  const frontZ = depth / 2;

  const buildingLights = [];
  const emissiveMaterials = [];

  // Helper para crear cajas con sombras
  function makeBox(w, h, d, mat, x = 0, y = 0, z = 0, cast = true, receive = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    return mesh;
  }

  // Helper para registrar luces propias del edificio
  function addBuildingLight(color, x, y, z, distance, nightIntensity, sunsetIntensity = 0) {
    if (!includeLights) return null;
    const pt = new THREE.PointLight(color, 0, distance, 1.45);
    pt.position.set(x, y, z);
    group.add(pt);
    buildingLights.push({ light: pt, day: 0, sunset: sunsetIntensity, night: nightIntensity });
    return pt;
  }

  // ---------------------------------------------------------------------------
  // MATERIALES
  // ---------------------------------------------------------------------------
  const matteBlackMat = new THREE.MeshStandardMaterial({ color: 0x16171a, roughness: 0.92 });
  const whitePlasterMat = new THREE.MeshStandardMaterial({ color: 0xd8dce0, roughness: 0.85 });
  const vibrantRedMat = new THREE.MeshStandardMaterial({ color: 0xc82323, roughness: 0.72 });
  const darkRedMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.75 });
  const railSilverMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6, roughness: 0.35 });
  const doorBlackMat = new THREE.MeshStandardMaterial({ color: 0x0b0c0e, roughness: 0.6 });
  const roofTileMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.82 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
  const shutterMat = new THREE.MeshStandardMaterial({
    map: createShutterTexture(THREE),
    roughness: 0.6,
    metalness: 0.4
  });

  // Materiales emisivos (luces interiores saliendo por puertas/ventanas y cartelería)
  const globeWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xfef3c7,
    emissiveIntensity: 0.65
  });
  emissiveMaterials.push({ mat: globeWhiteMat, day: 0.1, sunset: 0.75, night: 1.5 });

  const clubInteriorVioletMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b4b,
    emissive: 0xc026d3,
    emissiveIntensity: 0.0,
    roughness: 0.25
  });
  emissiveMaterials.push({ mat: clubInteriorVioletMat, day: 0.0, sunset: 0.6, night: 1.75 });

  const clubInteriorCyanMat = new THREE.MeshStandardMaterial({
    color: 0x082f49,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.0,
    roughness: 0.25
  });
  emissiveMaterials.push({ mat: clubInteriorCyanMat, day: 0.0, sunset: 0.6, night: 1.75 });

  const annexWinGlowMat = new THREE.MeshStandardMaterial({
    color: 0x1c1917,
    emissive: 0xffb347,
    emissiveIntensity: 0.0,
    roughness: 0.25
  });
  emissiveMaterials.push({ mat: annexWinGlowMat, day: 0.0, sunset: 0.5, night: 1.45 });

  // ---------------------------------------------------------------------------
  // 1. ANEXO ROJO VIBRANTE (X LOCAL: -19 A -10, ALTURA 105)
  // ---------------------------------------------------------------------------
  group.add(makeBox(9.2, 4.1, depth - 1.2, vibrantRedMat, -14.4, 2.05, -0.4));
  // Estructura gris/blanca superior detrás del bloque rojo con ventanales iluminados
  group.add(makeBox(8.6, 2.4, depth - 2.2, whitePlasterMat, -14.4, 5.1, -0.8));
  for (let wx = -17.5; wx <= -11.5; wx += 1.9) {
    group.add(makeBox(1.4, 1.3, 0.2, annexWinGlowMat, wx, 5.0, frontZ - 1.75, false, false));
  }
  // Portones rojos y puerta con luz interior asomando
  group.add(makeBox(2.8, 2.8, 0.16, darkRedMat, -15.4, 1.4, frontZ - 0.92));
  group.add(makeBox(1.1, 2.5, 0.16, annexWinGlowMat, -11.4, 1.25, frontZ - 0.92, false, false));

  // ---------------------------------------------------------------------------
  // 2. BLOQUE NEGRO INTERMEDIO CON CORTINA METÁLICA GRIS + FAROL TRIPLE
  // ---------------------------------------------------------------------------
  group.add(makeBox(5.4, 4.9, depth - 0.4, matteBlackMat, -7.2, 2.45, -0.1));
  group.add(makeBox(2.8, 2.8, 0.18, shutterMat, -7.2, 1.4, frontZ - 0.22));

  // Farol característico de 3 globos blancos
  const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 3.6, 8), railSilverMat);
  lampPost.position.set(-4.9, 1.8, frontZ + 0.4);
  lampPost.castShadow = true;
  group.add(lampPost);

  [
    [0, 3.4, 0],
    [-0.28, 3.05, 0.1],
    [0.25, 2.8, -0.1]
  ].forEach(([gx, gy, gz]) => {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), globeWhiteMat);
    orb.position.set(-4.9 + gx, gy, frontZ + 0.4 + gz);
    group.add(orb);
  });

  // ---------------------------------------------------------------------------
  // 3. PAREDÓN GIGANTE CENTRAL "clubzone" (X LOCAL: -4.5 A +9.5, ALTURA 6.1m)
  // ---------------------------------------------------------------------------
  group.add(makeBox(14.2, 6.1, depth, matteBlackMat, 2.5, 3.05, 0));

  const czSignTex = createClubZoneSignTexture(THREE);
  const czSignMat = new THREE.MeshStandardMaterial({
    map: czSignTex,
    emissiveMap: czSignTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.45,
    roughness: 0.35
  });
  emissiveMaterials.push({ mat: czSignMat, day: 0.08, sunset: 0.65, night: 1.45 });
  group.add(makeBox(7.2, 1.35, 0.22, czSignMat, 2.6, 4.7, frontZ + 0.1, false, false));

  // 4 Puertas de acceso con luz intensa saliendo desde el interior (violeta/cyan alternado)
  [-2.2, 1.4, 5.2, 8.0].forEach((dx, idx) => {
    const innerMat = idx % 2 === 0 ? clubInteriorVioletMat : clubInteriorCyanMat;
    group.add(makeBox(1.85, 2.45, 0.22, innerMat, dx, 1.25, frontZ - 0.02, false, false));
    group.add(makeBox(2.05, 0.16, 0.3, doorBlackMat, dx, 2.52, frontZ + 0.04));
    group.add(makeBox(1.9, 0.14, 0.35, whitePlasterMat, dx, 0.07, frontZ + 0.05));
  });

  // ---------------------------------------------------------------------------
  // 4. SECTOR "THE CLUB" (X LOCAL: +9.6 A +19.5): PORTAL BLANCO + BARANDAS
  // ---------------------------------------------------------------------------
  group.add(makeBox(9.8, 5.4, depth - 1.2, matteBlackMat, 14.5, 2.7, -0.6));
  group.add(makeBox(5.2, 1.4, 3.6, roofTileMat, 14.2, 5.9, -1.6));

  // Portal blanco saliente "THE CLUB" con arco superior
  group.add(makeBox(3.6, 4.6, 1.4, whitePlasterMat, 13.8, 2.3, frontZ - 0.1));
  group.add(makeBox(4.0, 0.28, 1.7, whitePlasterMat, 13.8, 3.45, frontZ + 0.05));

  const archDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 1.4, 0.3, 18, 1, false, 0, Math.PI),
    whitePlasterMat
  );
  archDisc.rotation.x = Math.PI / 2;
  archDisc.rotation.z = Math.PI;
  archDisc.position.set(13.8, 3.6, frontZ + 0.55);
  group.add(archDisc);

  const theClubTex = createTheClubSignTexture(THREE);
  const theClubMat = new THREE.MeshStandardMaterial({
    map: theClubTex,
    emissiveMap: theClubTex,
    emissive: 0xe0f2fe,
    emissiveIntensity: 0.0
  });
  emissiveMaterials.push({ mat: theClubMat, day: 0.0, sunset: 0.3, night: 0.85 });
  group.add(makeBox(2.9, 0.55, 0.12, theClubMat, 13.8, 3.15, frontZ + 0.68, false, false));

  // Puerta interior muy iluminada dentro del portal THE CLUB
  group.add(makeBox(2.1, 2.5, 0.2, clubInteriorCyanMat, 13.8, 1.25, frontZ + 0.55, false, false));

  // Canteros con barandas metálicas plateadas a ambos lados de THE CLUB
  [10.8, 17.2].forEach((bx) => {
    group.add(makeBox(3.6, 0.35, 1.2, concreteMat, bx, 0.18, frontZ + 0.2));
    group.add(makeBox(3.6, 0.08, 0.08, railSilverMat, bx, 1.1, frontZ + 0.75));
    [-1.6, 0, 1.6].forEach((px) => {
      group.add(makeBox(0.06, 0.9, 0.06, railSilverMat, bx + px, 0.65, frontZ + 0.75));
    });
  });

  // ---------------------------------------------------------------------------
  // 5. ILUMINACIÓN PROPIA (INTERIOR QUE SE ESCAPA + BAÑO EXTERIOR DE FACHADA)
  // ---------------------------------------------------------------------------
  addBuildingLight(0xd946ef, 0.2, 2.4, frontZ + 1.4, 20, 30, 10);
  addBuildingLight(0x38bdf8, 6.2, 2.6, frontZ + 1.4, 20, 28, 10);
  addBuildingLight(0x7dd3fc, 13.8, 2.5, frontZ + 1.8, 18, 26, 9);
  addBuildingLight(0xffb366, -13.5, 3.2, frontZ + 1.2, 16, 18, 6);

  // Controlador día / atardecer / noche
  function setTimeOfDay(mode) {
    const m = ['day', 'sunset', 'night'].includes(mode) ? mode : 'night';
    buildingLights.forEach((item) => {
      item.light.intensity = item[m];
    });
    emissiveMaterials.forEach((item) => {
      item.mat.emissiveIntensity = item[m];
    });
  }

  // Arranca configurado en el modo inicial (por defecto: 'night')
  setTimeOfDay(initialMode);

  return { group, setTimeOfDay };
}