import * as THREE from 'three';
import { TRIBULATO_VENUES_DEFAULT, buildTribulatoVenues } from './tribulatoVenues.js';
import { ESTADIO_CASM_DEFAULT, buildEstadioCASM } from './estadioCASM.js';
import { createEscuelaBorges } from './buildings/escuelaBorges.js';
import { createPlazaSanMiguel } from './buildings/plazaSanMiguel.js';
import savedLayoutJson from './data/iconicLayout.json';

function createSignTexture(text, subtext, bgColor, textColor, borderColor = null, width = 1024, height = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);

  if (borderColor) {
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, width - 20, height - 20);
  }

  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (subtext) {
    ctx.font = 'bold 64px "Segoe UI", Arial, sans-serif';
    ctx.fillText(text, width / 2, height * 0.4);
    ctx.font = '600 34px "Segoe UI", Arial, sans-serif';
    ctx.globalAlpha = 0.9;
    ctx.fillText(subtext, width / 2, height * 0.74);
  } else {
    ctx.font = 'bold 74px "Segoe UI", Arial, sans-serif';
    ctx.fillText(text, width / 2, height / 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createCheckeredMarbleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const tiles = 4;
  const size = 512 / tiles;

  for (let y = 0; y < tiles; y++) {
    for (let x = 0; x < tiles; x++) {
      const isLight = (x + y) % 2 === 0;
      ctx.fillStyle = isLight ? '#e8e2d5' : '#3a3d42';
      ctx.fillRect(x * size, y * size, size, size);

      ctx.strokeStyle = isLight ? 'rgba(180,170,155,0.35)' : 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x * size + 10, y * size + 20);
      ctx.bezierCurveTo(
        x * size + 60, y * size + 50,
        x * size + 80, y * size + 90,
        x * size + size - 10, y * size + size - 15
      );
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 10);
  return tex;
}

function createStainedGlassTexture(variant = 0) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const palettes = [
    ['#1d4ed8', '#f59e0b', '#dc2626', '#38bdf8', '#fde047'],
    ['#0f766e', '#eab308', '#7c3aed', '#60a5fa', '#fb923c']
  ];
  const colors = palettes[variant % palettes.length];

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 512);

  const rows = 10;
  const cols = 4;
  const cw = 256 / cols;
  const ch = 512 / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = colors[(r * 3 + c + variant) % colors.length];
      ctx.fillRect(c * cw + 4, r * ch + 4, cw - 8, ch - 8);
    }
  }

  ctx.beginPath();
  ctx.arc(128, 210, 62, 0, Math.PI * 2);
  ctx.fillStyle = '#fef08a';
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#1e293b';
  ctx.stroke();

  ctx.fillStyle = '#dc2626';
  ctx.fillRect(118, 165, 20, 90);
  ctx.fillRect(93, 195, 70, 20);

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 14;
  ctx.strokeRect(0, 0, 256, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRosetteTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 512);

  const cx = 256, cy = 256;
  const petals = 12;
  const colors = ['#2563eb', '#f59e0b', '#dc2626', '#06b6d4'];

  for (let i = 0; i < petals; i++) {
    const a0 = (i / petals) * Math.PI * 2;
    const a1 = ((i + 1) / petals) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, 230, a0, a1);
    ctx.closePath();
    ctx.fillStyle = colors[i % colors.length];
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#1e293b';
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(cx, cy, 85, 0, Math.PI * 2);
  ctx.fillStyle = '#fde047';
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#1e293b';
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFlagTexture(type) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  if (type === 'arg') {
    ctx.fillStyle = '#75aadb'; ctx.fillRect(0, 0, 256, 53);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 53, 256, 54);
    ctx.fillStyle = '#75aadb'; ctx.fillRect(0, 107, 256, 53);
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath(); ctx.arc(128, 80, 16, 0, Math.PI * 2); ctx.fill();
  } else if (type === 'pba') {
    ctx.fillStyle = '#3b82f6'; ctx.fillRect(0, 0, 256, 80);
    ctx.fillStyle = '#16a34a'; ctx.fillRect(0, 80, 256, 80);
    ctx.fillStyle = '#dc2626'; ctx.fillRect(0, 74, 256, 12);
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(128, 80, 22, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#1e3a8a'; ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 52, 256, 56);
    ctx.fillStyle = '#eab308';
    ctx.beginPath(); ctx.arc(128, 80, 18, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCourtTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#14532d';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.strokeRect(28, 28, 456, 456);

  ctx.beginPath();
  ctx.moveTo(28, 256); ctx.lineTo(484, 256);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(256, 256, 60, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeRect(146, 28, 220, 95);
  ctx.strokeRect(146, 389, 220, 95);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBox(w, h, d, mat, x = 0, y = 0, z = 0, cast = true, receive = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

export const ICONIC_LAYOUT_STORAGE_KEY = 'sanmiguel_iconic_layout';

export const ICONIC_BUILDINGS_DEFAULT = [
  { id: 'catedral', label: '⛪ Catedral San Miguel', x: 238, z: 45, rotY: -Math.PI / 2, w: 19, d: 33, color: '#eab308' },
  { id: 'municipalidad', label: '🏛️ Casa Municipal', x: 235, z: 100, rotY: -Math.PI / 2, w: 26, d: 16, color: '#3b82f6' },
  { id: 'larcade', label: '🏥 Hospital Larcade', x: 235, z: 158, rotY: -Math.PI / 2, w: 34, d: 18, color: '#ef4444' },
  { id: 'estacion', label: '🚆 Estación San Miguel', x: 238, z: 232, rotY: -Math.PI / 2, w: 62, d: 22, color: '#0ea5e9' },
  { id: 'colegio', label: '🏫 Colegio C.A. San Miguel', x: 235, z: 302, rotY: -Math.PI / 2, w: 30, d: 20, color: '#22c55e' },
  ...TRIBULATO_VENUES_DEFAULT,
  ESTADIO_CASM_DEFAULT,
  { id: 'escuela_borges', label: '📚 Escuela Jorge Luis Borges', x: 92, z: 68, rotY: 0, w: 38, d: 24, color: '#8b5cf6' },
  { id: 'plaza_san_miguel', label: '🌳 Plaza de San Miguel', x: 135, z: 145, rotY: 0, w: 100, d: 100, color: '#10b981' }
];

function getSavedIconicLayout() {
  if (Array.isArray(savedLayoutJson) && savedLayoutJson.length) {
    return savedLayoutJson;
  }
  try {
    const raw = localStorage.getItem(ICONIC_LAYOUT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length) return parsed;
  } catch {}
  return null;
}

export function overlapsIconicBuilding(hx, hz, hw, hd) {
  const saved = getSavedIconicLayout();
  const byId = {};
  ICONIC_BUILDINGS_DEFAULT.forEach((b) => { byId[b.id] = { ...b }; });
  if (saved) {
    saved.forEach((b) => {
      if (byId[b.id]) {
        byId[b.id].x = Number(b.x) || byId[b.id].x;
        byId[b.id].z = Number(b.z) || byId[b.id].z;
        byId[b.id].rotY = Number(b.rotY) || 0;
      }
    });
  }
  const hHalfW = hw / 2 + 1.2;
  const hHalfD = hd / 2 + 1.2;
  for (const b of Object.values(byId)) {
    const c = Math.abs(Math.cos(b.rotY || 0));
    const s = Math.abs(Math.sin(b.rotY || 0));
    const bHalfW = (b.w * c + b.d * s) / 2;
    const bHalfD = (b.w * s + b.d * c) / 2;
    if (Math.abs(hx - b.x) < bHalfW + hHalfW && Math.abs(hz - b.z) < bHalfD + hHalfD) {
      return true;
    }
  }
  return false;
}

export function buildIconicSanMiguelBuildings(world) {
  const { scene, colliders, buildings } = world;
  const animatedFlags = [];
  const candleFlames = [];
  const nightLights = [];
  const ambulanceBeacons = [];
  let trainGroup = null;
  let trainCollider = null;
  let trainMeta = null;

  // =========================================================================
  // 1. CATEDRAL SANTUARIO SAN MIGUEL ARCÁNGEL (EXTERIOR + INTERIOR CAMINABLE)
  // =========================================================================
  function buildCatedral(wx, wz, rotY) {
    const group = new THREE.Group();
    group.position.set(wx, 0.22, wz);
    group.rotation.y = rotY;

    const wallExtMat = new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.8 });
    const wallIntMat = new THREE.MeshStandardMaterial({ color: 0xf3ece0, roughness: 0.78 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xd1c3a9, roughness: 0.7 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.82, roughness: 0.24 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c361e, roughness: 0.65 });
    const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x3b2110, roughness: 0.7 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x7a4236, roughness: 0.85 });
    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf8f6f0, roughness: 0.25, metalness: 0.05 });
    const carpetMat = new THREE.MeshStandardMaterial({ color: 0x8b1e24, roughness: 0.92 });
    const floorMat = new THREE.MeshStandardMaterial({ map: createCheckeredMarbleTexture(), roughness: 0.35 });

    group.add(makeBox(18.6, 0.25, 33, floorMat, 0, 0.125, 0, false, true));
    group.add(makeBox(14, 0.15, 2.2, trimMat, 0, 0.075, 17.5, false, true));
    group.add(makeBox(12, 0.12, 1.2, trimMat, 0, 0.18, 16.8, false, true));
    group.add(makeBox(2.4, 0.04, 24.5, carpetMat, 0, 0.27, 2.5, false, true));

    // Paredes laterales y trasera
    group.add(makeBox(0.8, 11.5, 32, wallIntMat, -9.2, 6.0, 0));
    group.add(makeBox(0.8, 11.5, 32, wallIntMat, 9.2, 6.0, 0));
    group.add(makeBox(19.2, 12.5, 0.9, wallIntMat, 0, 6.5, -16.2));

    // Fachada frontal con abertura central
    group.add(makeBox(6.8, 13, 1.0, wallExtMat, -6.2, 6.75, 16));
    group.add(makeBox(6.8, 13, 1.0, wallExtMat, 6.2, 6.75, 16));
    group.add(makeBox(6.4, 7.6, 1.0, wallExtMat, 0, 9.45, 16));

    const leftDoor = makeBox(2.4, 5.4, 0.22, darkWoodMat, -3.1, 2.95, 14.7);
    leftDoor.rotation.y = Math.PI * 0.42;
    group.add(leftDoor);
    const rightDoor = makeBox(2.4, 5.4, 0.22, darkWoodMat, 3.1, 2.95, 14.7);
    rightDoor.rotation.y = -Math.PI * 0.42;
    group.add(rightDoor);

    const pediment = new THREE.Mesh(new THREE.ConeGeometry(7.2, 3.8, 3), trimMat);
    pediment.rotation.y = Math.PI;
    pediment.scale.set(1.3, 1, 0.25);
    pediment.position.set(0, 15.05, 16);
    pediment.castShadow = true;
    group.add(pediment);

    const rosetteTex = createRosetteTexture();
    const rosetteMat = new THREE.MeshStandardMaterial({
      map: rosetteTex, emissiveMap: rosetteTex, emissive: 0xffffff, emissiveIntensity: 0.75, roughness: 0.2
    });
    const rosette = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 1.15, 24), rosetteMat);
    rosette.rotation.x = Math.PI / 2;
    rosette.position.set(0, 9.65, 16);
    group.add(rosette);

    [-7.6, 7.6].forEach((tx) => {
      group.add(makeBox(4.2, 16.5, 4.2, wallExtMat, tx, 8.5, 16.2));
      group.add(makeBox(4.7, 0.6, 4.7, trimMat, tx, 16.85, 16.2));
      [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]].forEach(([px, pz]) => {
        group.add(makeBox(0.7, 4.6, 0.7, trimMat, tx + px, 19.45, 16.2 + pz));
      });
      const bell = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.1, 12), goldMat);
      bell.position.set(tx, 19.25, 16.2);
      group.add(bell);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(2.4, 5.2, 8), roofMat);
      spire.position.set(tx, 24.35, 16.2);
      spire.castShadow = true;
      group.add(spire);
      group.add(makeBox(0.18, 2.2, 0.18, goldMat, tx, 27.85, 16.2));
      group.add(makeBox(1.1, 0.18, 0.18, goldMat, tx, 28.25, 16.2));
    });

    const vault = new THREE.Mesh(
      new THREE.CylinderGeometry(5.6, 5.6, 32, 20, 1, true, 0, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0xefe7d8, side: THREE.DoubleSide, roughness: 0.85 })
    );
    vault.rotation.z = Math.PI / 2;
    vault.rotation.y = Math.PI / 2;
    vault.position.set(0, 10.45, 0);
    group.add(vault);

    group.add(makeBox(4.6, 0.5, 32.4, roofMat, -7.2, 11.25, 0));
    group.add(makeBox(4.6, 0.5, 32.4, roofMat, 7.2, 11.25, 0));
    const outerRoof = new THREE.Mesh(new THREE.CylinderGeometry(6.1, 6.1, 32.4, 3, 1, false, 0, Math.PI), roofMat);
    outerRoof.rotation.z = Math.PI / 2;
    outerRoof.rotation.y = Math.PI / 2;
    outerRoof.position.set(0, 11.05, 0);
    outerRoof.castShadow = true;
    group.add(outerRoof);

    const domeDrum = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.0, 3.2, 16), wallExtMat);
    domeDrum.position.set(0, 17.35, -6);
    group.add(domeDrum);
    const domeTop = new THREE.Mesh(new THREE.SphereGeometry(3.8, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), roofMat);
    domeTop.position.set(0, 18.85, -6);
    domeTop.castShadow = true;
    group.add(domeTop);
    group.add(makeBox(0.2, 2.4, 0.2, goldMat, 0, 23.45, -6));
    group.add(makeBox(1.2, 0.2, 0.2, goldMat, 0, 23.95, -6));

    const colPositionsZ = [11, 5.5, 0, -5.5, -11];
    [-5.2, 5.2].forEach((cx) => {
      colPositionsZ.forEach((cz, idx) => {
        group.add(makeBox(1.1, 1.1, 1.1, trimMat, cx, 0.8, cz));
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 7.2, 14), marbleMat);
        shaft.position.set(cx, 4.95, cz);
        shaft.castShadow = true;
        group.add(shaft);
        group.add(makeBox(1.15, 0.55, 1.15, trimMat, cx, 8.75, cz));
        group.add(makeBox(1.25, 0.16, 1.25, goldMat, cx, 9.1, cz));
        if (idx < colPositionsZ.length - 1) {
          const midZ = (cz + colPositionsZ[idx + 1]) / 2;
          const arch = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.26, 8, 18, Math.PI), trimMat);
          arch.rotation.y = Math.PI / 2;
          arch.position.set(cx, 9.05, midZ);
          group.add(arch);
        }
      });
      group.add(makeBox(0.9, 1.0, 26, trimMat, cx, 11.25, 0));
    });

    colPositionsZ.forEach((cz) => {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(5.45, 0.22, 8, 22, Math.PI), trimMat);
      rib.position.set(0, 10.45, cz);
      group.add(rib);
    });

    const vitralTex0 = createStainedGlassTexture(0);
    const vitralTex1 = createStainedGlassTexture(1);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xfef3c7, transparent: true, opacity: 0.065, depthWrite: false, side: THREE.DoubleSide
    });
    [-8.75, 8.75].forEach((sideX, sideIdx) => {
      [9, 3, -3, -9].forEach((wzOff, i) => {
        const vTex = (i + sideIdx) % 2 === 0 ? vitralTex0 : vitralTex1;
        const vMat = new THREE.MeshStandardMaterial({
          map: vTex, emissiveMap: vTex, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.2
        });
        group.add(makeBox(0.25, 5.2, 2.3, darkWoodMat, sideX, 6.05, wzOff, false, false));
        group.add(makeBox(0.32, 4.7, 1.9, vMat, sideX, 6.05, wzOff, false, false));
        const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 9.5), beamMat);
        beam.position.set(sideX > 0 ? sideX - 2.6 : sideX + 2.6, 3.45, wzOff);
        beam.rotation.z = sideX > 0 ? -0.52 : 0.52;
        beam.rotation.y = Math.PI / 2;
        group.add(beam);
      });
    });

    for (let row = 0; row < 9; row++) {
      const pz = 11.2 - row * 1.95;
      [-3.1, 3.1].forEach((px) => {
        const pew = new THREE.Group();
        pew.add(makeBox(3.4, 0.12, 0.55, woodMat, 0, 0.52, 0));
        const back = makeBox(3.4, 0.58, 0.1, woodMat, 0, 0.85, 0.25);
        back.rotation.x = 0.16;
        pew.add(back);
        pew.add(makeBox(3.2, 0.08, 0.22, darkWoodMat, 0, 0.22, 0.42));
        pew.add(makeBox(0.14, 0.95, 0.65, darkWoodMat, -1.65, 0.48, 0.05));
        pew.add(makeBox(0.14, 0.95, 0.65, darkWoodMat, 1.65, 0.48, 0.05));
        pew.position.set(px, 0.25, pz);
        group.add(pew);
      });
    }

    [7, 0, -6.5].forEach((cz) => {
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 6.2, 6), goldMat);
      chain.position.set(0, 12.05, cz);
      group.add(chain);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.08, 8, 20), goldMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 8.95, cz);
      group.add(ring);
      for (let a = 0; a < 8; a++) {
        const ang = (a / 8) * Math.PI * 2;
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));
        bulb.position.set(Math.cos(ang) * 1.3, 9.15, cz + Math.sin(ang) * 1.3);
        group.add(bulb);
      }
      const naveLight = new THREE.PointLight(0xffdfb0, 12, 22, 1.5);
      naveLight.position.set(0, 8.55, cz);
      group.add(naveLight);
    });

    // Presbiterio y Altar Mayor
    group.add(makeBox(11.5, 0.35, 6.2, marbleMat, 0, 0.43, -12.6, false, true));
    group.add(makeBox(9.8, 0.35, 5.2, marbleMat, 0, 0.78, -13.0, false, true));
    group.add(makeBox(8.2, 0.3, 4.2, marbleMat, 0, 1.1, -13.4, false, true));
    group.add(makeBox(3.4, 1.15, 1.3, marbleMat, 0, 1.83, -12.4));
    group.add(makeBox(3.55, 0.14, 1.42, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), 0, 2.43, -12.4));
    group.add(makeBox(3.45, 0.12, 1.34, goldMat, 0, 2.31, -12.4));
    group.add(makeBox(0.85, 1.35, 0.75, woodMat, -3.4, 1.8, -11.4));
    group.add(makeBox(0.95, 0.1, 0.85, goldMat, -3.4, 2.5, -11.4));

    group.add(makeBox(7.2, 8.4, 0.7, darkWoodMat, 0, 5.25, -15.4));
    group.add(makeBox(6.6, 7.8, 0.45, goldMat, 0, 5.25, -15.1));
    group.add(makeBox(2.4, 4.4, 0.52, new THREE.MeshStandardMaterial({ color: 0x172554, roughness: 0.6 }), 0, 5.45, -15.0));
    [-2.8, -1.4, 1.4, 2.8].forEach((rx) => {
      const rCol = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 7.4, 10), goldMat);
      rCol.position.set(rx, 5.25, -14.8);
      group.add(rCol);
    });
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.07, 8, 20), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    halo.position.set(0, 6.55, -14.72);
    group.add(halo);
    const statueBody = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.48, 2.2, 10), goldMat);
    statueBody.position.set(0, 4.95, -14.7);
    group.add(statueBody);
    const statueHead = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 12), goldMat);
    statueHead.position.set(0, 6.35, -14.7);
    group.add(statueHead);
    const wingL = makeBox(0.9, 1.4, 0.08, goldMat, -0.58, 5.65, -14.8);
    wingL.rotation.z = 0.35;
    group.add(wingL);
    const wingR = makeBox(0.9, 1.4, 0.08, goldMat, 0.58, 5.65, -14.8);
    wingR.rotation.z = -0.35;
    group.add(wingR);
    group.add(makeBox(0.26, 2.8, 0.2, goldMat, 0, 10.45, -15.1));
    group.add(makeBox(1.5, 0.26, 0.2, goldMat, 0, 11.05, -15.1));

    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
    [-2.2, -1.5, 1.5, 2.2].forEach((vx) => {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.16, 1.0, 8), goldMat);
      stand.position.set(vx, 1.75, -13.6);
      group.add(stand);
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.45, 8), marbleMat);
      candle.position.set(vx, 2.45, -13.6);
      group.add(candle);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.22, 8), flameMat);
      flame.position.set(vx, 2.79, -13.6);
      group.add(flame);
      candleFlames.push({ mesh: flame, phase: Math.random() * Math.PI * 2 });
    });

    const altarLight = new THREE.PointLight(0xffcf7d, 22, 22, 1.4);
    altarLight.position.set(0, 6.05, -11.8);
    group.add(altarLight);

    scene.add(group);
    buildings.push({ x: wx, z: wz, w: 34, d: 20, isHome: false, label: 'Catedral' });
  }

  // =========================================================================
  // 2. CASA MUNICIPAL DE SAN MIGUEL
  // =========================================================================
  function buildCasaMunicipal(wx, wz, rotY) {
    const group = new THREE.Group();
    group.position.set(wx, 0.22, wz);
    group.rotation.y = rotY;

    const facadeMat = new THREE.MeshStandardMaterial({ color: 0xeadfcd, roughness: 0.78 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xcbc0ae, roughness: 0.85 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, metalness: 0.7, roughness: 0.2 });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.4 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.75, roughness: 0.3 });

    group.add(makeBox(26, 1.4, 15, stoneMat, 0, 0.7, 0));
    group.add(makeBox(10, 0.45, 3.2, stoneMat, 0, 0.22, 8.8));
    group.add(makeBox(8.6, 0.45, 2.0, stoneMat, 0, 0.68, 8.3));
    group.add(makeBox(7.2, 0.45, 1.1, stoneMat, 0, 1.12, 7.9));
    group.add(makeBox(25, 9.2, 14, facadeMat, 0, 6.0, 0));
    group.add(makeBox(25.8, 0.7, 14.8, stoneMat, 0, 10.8, 0));
    group.add(makeBox(25.2, 0.9, 14.2, facadeMat, 0, 11.5, 0));
    group.add(makeBox(24.6, 0.4, 13.6, roofMat, 0, 11.8, 0));

    group.add(makeBox(9.6, 0.5, 2.8, stoneMat, 0, 5.9, 8.2));
    group.add(makeBox(9.6, 0.9, 0.18, stoneMat, 0, 6.6, 9.5));
    group.add(makeBox(0.18, 0.9, 2.6, stoneMat, -4.7, 6.6, 8.2));
    group.add(makeBox(0.18, 0.9, 2.6, stoneMat, 4.7, 6.6, 8.2));

    [-4.0, -1.6, 1.6, 4.0].forEach((cx) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 4.5, 12), stoneMat);
      col.position.set(cx, 3.65, 8.8);
      col.castShadow = true;
      group.add(col);
      const upperCol = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 4.4, 12), stoneMat);
      upperCol.position.set(cx, 8.3, 7.2);
      group.add(upperCol);
    });

    group.add(makeBox(10.2, 2.8, 1.2, facadeMat, 0, 12.6, 6.9));
    group.add(makeBox(10.8, 0.4, 1.5, stoneMat, 0, 14.1, 6.9));
    const clockFace = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 0.2, 20),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff8dc, emissiveIntensity: 0.35 })
    );
    clockFace.rotation.x = Math.PI / 2;
    clockFace.position.set(0, 12.6, 7.55);
    group.add(clockFace);
    const clockRim = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.08, 8, 20), goldMat);
    clockRim.position.set(0, 12.6, 7.62);
    group.add(clockRim);

    const muniSignTex = createSignTexture('MUNICIPALIDAD DE SAN MIGUEL', 'CASA MUNICIPAL', '#1e3a8a', '#ffffff', '#d4af37');
    group.add(makeBox(8.4, 1.4, 0.18, new THREE.MeshStandardMaterial({ map: muniSignTex }), 0, 10.6, 7.5, false, false));

    group.add(makeBox(3.0, 3.9, 0.4, darkMetal, 0, 3.35, 7.05));
    group.add(makeBox(2.5, 3.5, 0.45, glassMat, 0, 3.35, 7.08));

    [-9.8, -6.8, 6.8, 9.8].forEach((xOff) => {
      [3.6, 8.2].forEach((wy) => {
        group.add(makeBox(1.9, 2.8, 0.3, stoneMat, xOff, wy, 7.05));
        group.add(makeBox(1.5, 2.4, 0.36, glassMat, xOff, wy, 7.08));
        group.add(makeBox(2.2, 0.22, 0.45, stoneMat, xOff, wy + 1.5, 7.12));
      });
    });
    [-2.8, 0, 2.8].forEach((xOff) => {
      group.add(makeBox(1.6, 2.8, 0.3, glassMat, xOff, 8.2, 7.08));
    });

    [{ x: -3.2, type: 'pba' }, { x: 0, type: 'arg' }, { x: 3.2, type: 'sm' }].forEach((f, idx) => {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 4.2, 8), darkMetal);
      mast.position.set(f.x, 8.6, 9.4);
      group.add(mast);
      const flagGeo = new THREE.PlaneGeometry(1.7, 1.05, 10, 4);
      const flagMat = new THREE.MeshStandardMaterial({ map: createFlagTexture(f.type), side: THREE.DoubleSide, roughness: 0.6 });
      const flagMesh = new THREE.Mesh(flagGeo, flagMat);
      flagMesh.position.set(f.x + 0.85, 10.1, 9.4);
      group.add(flagMesh);
      animatedFlags.push({ mesh: flagMesh, phase: idx * 1.4 });
    });

    const facadeLight = new THREE.PointLight(0xffdfaa, 0, 28, 1.5);
    facadeLight.position.set(0, 7, 12);
    group.add(facadeLight);
    nightLights.push(facadeLight);

    scene.add(group);
    colliders.push({ minX: wx - 8, maxX: wx + 8, minZ: wz - 13.5, maxZ: wz + 13.5, minY: 0, maxY: 14 });
    buildings.push({ x: wx, z: wz, w: 16, d: 26, isHome: false, label: 'Casa Municipal' });
  }

  // =========================================================================
  // 3. HOSPITAL MUNICIPAL DR. RAÚL F. LARCADE
  // =========================================================================
  function buildHospitalLarcade(wx, wz, rotY) {
    const group = new THREE.Group();
    group.position.set(wx, 0.22, wz);
    group.rotation.y = rotY;

    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72 });
    const accentBlue = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.5 });
    const emergencyRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.55, roughness: 0.2, opacity: 0.85, transparent: true });
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });

    group.add(makeBox(26, 12.6, 15, wallMat, -2, 6.3, -1));
    group.add(makeBox(26.3, 0.45, 15.3, accentBlue, -2, 4.3, -1));
    group.add(makeBox(26.3, 0.45, 15.3, accentBlue, -2, 8.4, -1));
    group.add(makeBox(26.4, 0.6, 15.4, concreteMat, -2, 12.7, -1));
    group.add(makeBox(10, 8.2, 13, wallMat, 14, 4.1, 0));
    group.add(makeBox(10.2, 0.45, 13.2, emergencyRed, 14, 8.2, 0));

    for (let floor = 0; floor < 3; floor++) {
      const wy = 2.4 + floor * 4.1;
      for (let col = -12; col <= 8; col += 3.3) {
        if (floor === 0 && Math.abs(col + 2) < 3.5) continue;
        group.add(makeBox(2.1, 1.8, 0.25, concreteMat, col, wy, 6.55));
        group.add(makeBox(1.85, 1.55, 0.3, glassMat, col, wy, 6.58));
      }
    }
    for (let col = 11.2; col <= 16.8; col += 2.8) {
      group.add(makeBox(1.8, 1.6, 0.3, glassMat, col, 6.0, 6.58));
    }

    const hospSignTex = createSignTexture('HOSPITAL DR. RAÚL F. LARCADE', 'MUNICIPALIDAD DE SAN MIGUEL', '#0c4a6e', '#ffffff', '#38bdf8', 1200, 260);
    group.add(makeBox(15, 2.4, 0.35, new THREE.MeshStandardMaterial({ map: hospSignTex, emissiveMap: hospSignTex, emissive: 0xffffff, emissiveIntensity: 0.35 }), -2, 14.1, 6.4, false, false));

    const crossMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.8 });
    group.add(makeBox(0.75, 2.4, 0.35, crossMat, -12.5, 14.1, 6.5));
    group.add(makeBox(2.4, 0.75, 0.35, crossMat, -12.5, 14.1, 6.5));

    group.add(makeBox(8.5, 0.45, 4.2, accentBlue, -2, 4.1, 8.6));
    group.add(makeBox(0.35, 4.1, 0.35, concreteMat, -5.8, 2.05, 10.3));
    group.add(makeBox(0.35, 4.1, 0.35, concreteMat, 1.8, 2.05, 10.3));
    group.add(makeBox(4.8, 3.2, 0.3, glassMat, -2, 1.6, 6.6));

    group.add(makeBox(9.2, 0.55, 6.5, emergencyRed, 14, 4.2, 9.6));
    group.add(makeBox(0.4, 4.2, 0.4, concreteMat, 9.8, 2.1, 12.5));
    group.add(makeBox(0.4, 4.2, 0.4, concreteMat, 18.2, 2.1, 12.5));

    const guardiaTex = createSignTexture('GUARDIA 24 HS', 'EMERGENCIAS', '#b91c1c', '#ffffff', '#ffffff', 768, 220);
    group.add(makeBox(6.2, 1.25, 0.2, new THREE.MeshStandardMaterial({ map: guardiaTex, emissiveMap: guardiaTex, emissive: 0xffffff, emissiveIntensity: 0.45 }), 14, 4.7, 12.9, false, false));

    // Ambulancia
    const amb = new THREE.Group();
    const ambWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
    const ambGreen = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.4 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
    amb.add(makeBox(2.2, 1.6, 3.4, ambWhite, 0, 1.25, -0.4));
    amb.add(makeBox(2.24, 0.25, 3.44, ambGreen, 0, 1.0, -0.4));
    amb.add(makeBox(2.05, 1.15, 1.6, ambWhite, 0, 1.02, 2.0));
    amb.add(makeBox(1.85, 0.55, 0.1, glassMat, 0, 1.25, 2.81));
    amb.add(makeBox(2.26, 0.65, 0.2, emergencyRed, 0, 1.5, -0.4));
    amb.add(makeBox(2.26, 0.2, 0.65, emergencyRed, 0, 1.5, -0.4));
    [[-1.05, 1.8], [1.05, 1.8], [-1.05, -1.4], [1.05, -1.4]].forEach(([rx, rz]) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 12), tireMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(rx, 0.42, rz);
      amb.add(wheel);
    });
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0x3b82f6 });
    const beacon = makeBox(1.2, 0.22, 0.28, beaconMat, 0, 2.15, 1.6, false, false);
    amb.add(beacon);
    const beaconLight = new THREE.PointLight(0x3b82f6, 6, 12);
    beaconLight.position.set(0, 2.4, 1.6);
    amb.add(beaconLight);
    ambulanceBeacons.push({ mesh: beacon, light: beaconLight });

    amb.position.set(14, 0, 10.6);
    amb.rotation.y = 0.2;
    group.add(amb);

    const hospLight = new THREE.PointLight(0xe0f2fe, 0, 30, 1.5);
    hospLight.position.set(2, 8, 12);
    group.add(hospLight);
    nightLights.push(hospLight);

    scene.add(group);
    colliders.push({ minX: wx - 8.5, maxX: wx + 8.5, minZ: wz - 19, maxZ: wz + 16, minY: 0, maxY: 14 });
    buildings.push({ x: wx, z: wz, w: 17, d: 35, isHome: false, label: 'Hospital Larcade' });
  }

  // =========================================================================
  // 4. ESTACIÓN DE TREN SAN MIGUEL (LÍNEA SAN MARTÍN)
  // =========================================================================
  function buildEstacionSanMiguel(wx, wz, rotY) {
    const group = new THREE.Group();
    group.position.set(wx, 0.22, wz);
    group.rotation.y = rotY;

    const concreteMat = new THREE.MeshStandardMaterial({ color: 0xb0b8c1, roughness: 0.88 });
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.7 });
    const railwayBlue = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45, metalness: 0.25 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.35 });
    const gravelMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.96 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 });

    // Vías extendidas a ambos lados de la estación (±340m a lo largo de San Miguel!)
    group.add(makeBox(680, 0.22, 10.5, gravelMat, 0, 0.11, 0, false, true));

    // Durmientes y rieles de las 2 vías (Z = -2.4 y Z = +2.4) extendidos
    [-2.4, 2.4].forEach((tz) => {
      group.add(makeBox(680, 0.14, 0.12, railMat, 0, 0.30, tz - 0.82, false, false));
      group.add(makeBox(680, 0.14, 0.12, railMat, 0, 0.30, tz + 0.82, false, false));
      for (let sx = -320; sx <= 320; sx += 2.4) {
        group.add(makeBox(0.28, 0.1, 2.3, woodMat, sx, 0.22, tz, false, true));
      }
    });

    const stationSignTex = createSignTexture('SAN MIGUEL', '← José C. Paz   |   Línea San Martín   |   Muñiz →', '#0284c7', '#ffffff', '#e0f2fe', 1024, 240);
    const signMat = new THREE.MeshStandardMaterial({ map: stationSignTex, emissiveMap: stationSignTex, emissive: 0xffffff, emissiveIntensity: 0.25 });

    [-7.5, 7.5].forEach((pz) => {
      const isSouth = pz > 0;
      group.add(makeBox(52, 1.35, 5.2, concreteMat, 0, 0.675, pz));
      const edgeZ = isSouth ? pz - 2.3 : pz + 2.3;
      group.add(makeBox(52, 0.05, 0.35, yellowMat, 0, 1.37, edgeZ, false, false));

      group.add(makeBox(36, 0.22, 4.4, railwayBlue, 0, 5.2, pz));
      group.add(makeBox(36.2, 0.32, 0.28, new THREE.MeshStandardMaterial({ color: 0xe0f2fe }), 0, 5.2, pz + (isSouth ? -2.2 : 2.2)));

      for (let cx = -15; cx <= 15; cx += 6) {
        group.add(makeBox(0.28, 3.85, 0.28, steelMat, cx, 3.25, pz));
        group.add(makeBox(3.6, 0.08, 0.16, new THREE.MeshBasicMaterial({ color: 0xf8fafc }), cx, 5.05, pz, false, false));
      }

      [-10, 10].forEach((sx) => {
        group.add(makeBox(4.8, 1.15, 0.16, signMat, sx, 4.45, pz, false, false));
      });
      [-6, 6].forEach((bx) => {
        group.add(makeBox(2.4, 0.45, 0.6, steelMat, bx, 1.58, pz + (isSouth ? 1.4 : -1.4)));
      });
      group.add(makeBox(52, 1.1, 0.12, steelMat, 0, 1.9, pz + (isSouth ? 2.5 : -2.5)));
    });

    group.add(makeBox(11, 3.8, 4.2, new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 }), -10, 2.0, 12.2));
    group.add(makeBox(11.4, 0.45, 4.6, railwayBlue, -10, 4.0, 12.2));
    const boleteriaTex = createSignTexture('ESTACIÓN SAN MIGUEL', 'BOLETERÍA • CARGA SUBE', '#0369a1', '#ffffff', '#ffffff', 900, 220);
    group.add(makeBox(6.8, 1.2, 0.18, new THREE.MeshStandardMaterial({ map: boleteriaTex }), -10, 3.3, 14.35, false, false));

    // Molinetes de acceso ubicados ADENTRO del andén Sur, de frente a las escaleras del extremo Este (x = 24.4)
    [5.8, 6.9, 8.0, 9.1].forEach((mz) => {
      group.add(makeBox(1.2, 1.05, 0.28, steelMat, 24.4, 1.85, mz));
      group.add(makeBox(0.25, 0.1, 0.2, railwayBlue, 24.9, 2.4, mz));
    });

    // Tren Línea San Martín
    trainGroup = new THREE.Group();
    const trainWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
    const trainCyan = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.35 });
    const trainWindow = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfde047, emissiveIntensity: 0.45 });
    const trainDark = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });

    const loco = new THREE.Group();
    loco.add(makeBox(10.5, 3.2, 2.8, trainCyan, 0, 2.2, 0));
    loco.add(makeBox(10.55, 0.75, 2.84, trainWhite, 0, 1.35, 0));
    loco.add(makeBox(10.2, 0.55, 2.5, trainDark, 0, 0.6, 0));
    loco.add(makeBox(0.15, 0.9, 2.2, new THREE.MeshStandardMaterial({ color: 0x0f172a }), 5.26, 2.6, 0));
    const headLightMat = new THREE.MeshBasicMaterial({ color: 0xffffe0 });
    loco.add(makeBox(0.15, 0.32, 0.32, headLightMat, 5.28, 1.6, -0.8, false, false));
    loco.add(makeBox(0.15, 0.32, 0.32, headLightMat, 5.28, 1.6, 0.8, false, false));
    loco.position.set(12, 0.35, 2.4);
    trainGroup.add(loco);

    [-1.0, -13.5].forEach((cx) => {
      const car = new THREE.Group();
      car.add(makeBox(11.6, 3.1, 2.8, trainWhite, 0, 2.15, 0));
      car.add(makeBox(11.65, 0.85, 2.84, trainCyan, 0, 1.15, 0));
      car.add(makeBox(11.2, 0.5, 2.4, trainDark, 0, 0.55, 0));
      for (let xw = -4.2; xw <= 4.2; xw += 2.1) {
        car.add(makeBox(1.45, 0.95, 2.88, trainWindow, xw, 2.45, 0, false, false));
      }
      car.position.set(cx, 0.35, 2.4);
      trainGroup.add(car);
    });
    group.add(trainGroup);

    const stationLight = new THREE.PointLight(0xe0f2fe, 0, 36, 1.4);
    stationLight.position.set(0, 6.5, 6);
    group.add(stationLight);
    nightLights.push(stationLight);

    // Helper para agregar colisionadores y superficies caminables rotadas en espacio local de la estación
    const cosS = Math.cos(rotY);
    const sinS = Math.sin(rotY);
    function addStationCollider(lx, lz, lw, ld, minY = 0, maxY = 4.2) {
      const worldX = wx + lx * cosS + lz * sinS;
      const worldZ = wz - lx * sinS + lz * cosS;
      const hw = (Math.abs(cosS) * lw + Math.abs(sinS) * ld) / 2;
      const hd = (Math.abs(sinS) * lw + Math.abs(cosS) * ld) / 2;
      colliders.push({ minX: worldX - hw, maxX: worldX + hw, minZ: worldZ - hd, maxZ: worldZ + hd, minY, maxY });
    }
    function addStationWalkable(id, lx, lz, lw, ld, yTop) {
      if (!world.roofs) return;
      const worldX = wx + lx * cosS + lz * sinS;
      const worldZ = wz - lx * sinS + lz * cosS;
      const hw = (Math.abs(cosS) * lw + Math.abs(sinS) * ld) / 2;
      const hd = (Math.abs(sinS) * lw + Math.abs(cosS) * ld) / 2;
      world.roofs.push({ id, x: worldX, z: worldZ, halfW: hw, halfD: hd, y: yTop, hasLadder: false });
    }

    // Escaleras al FINAL del andén Sur (extremo Este x = 26.35 .. 29.85, z = 7.5), con cada escalón caminable!
    for (let s = 0; s < 5; s++) {
      const stepH = 0.27 * (s + 1);
      const stepX = 29.55 - s * 0.72;
      group.add(makeBox(0.75, stepH, 4.6, concreteMat, stepX, stepH / 2, 7.5));
      addStationWalkable(`station_step_${s}`, stepX, 7.5, 0.85, 4.6, stepH);
    }
    // Pórtico celeste "ACCESO ESTACIÓN SAN MIGUEL" al pie de las escaleras (extremo Este)
    group.add(makeBox(0.35, 4.4, 0.35, railwayBlue, 30.1, 2.2, 5.1));
    group.add(makeBox(0.35, 4.4, 0.35, railwayBlue, 30.1, 2.2, 9.9));
    const accesoTex = createSignTexture('ACCESO ESTACIÓN SAN MIGUEL', 'ANDENES · LÍNEA SAN MARTÍN', '#0284c7', '#ffffff', '#e0f2fe', 900, 200);
    const accesoBoard = makeBox(0.24, 1.15, 5.4, new THREE.MeshStandardMaterial({ map: accesoTex }), 30.1, 4.35, 7.5, false, false);
    group.add(accesoBoard);

    // Paso peatonal de madera entre andenes en el extremo Oeste (x = -27)
    group.add(makeBox(3.4, 0.28, 12.0, woodMat, -27, 0.18, 0, false, true));

    // Colisionadores sólidos de Boletería, molinetes individuales (con paso entre ellos!), barandas y pilares del pórtico
    addStationCollider(-10, 12.2, 11.2, 4.4, 0, 4.2);   // Boletería
    [5.8, 6.9, 8.0, 9.1].forEach((mz) => {
      addStationCollider(24.4, mz, 1.2, 0.32, 1.2, 2.5); // Módulos de molinete (dejan pasillo caminable entre sí)
    });
    addStationCollider(0, -10.0, 52, 0.4, 0, 2.6);      // Baranda trasera andén Norte
    addStationCollider(0, 10.0, 52, 0.4, 0, 2.6);       // Baranda trasera andén Sur completa
    addStationCollider(30.1, 5.1, 0.5, 0.5, 0, 4.4);    // Pilar norte del pórtico
    addStationCollider(30.1, 9.9, 0.5, 0.5, 0, 4.4);    // Pilar sur del pórtico

    // Andenes caminables (y = 1.35m)
    addStationWalkable('station_plat_0', 0, -7.5, 52, 5.2, 1.35);
    addStationWalkable('station_plat_1', 0, 7.5, 52, 5.2, 1.35);

    // Colisionador dinámico sólido del Tren San Martín (no atravesable!)
    trainCollider = { minX: wx - 20, maxX: wx + 20, minZ: wz + 0.9, maxZ: wz + 3.9, minY: 0, maxY: 3.8 };
    colliders.push(trainCollider);
    trainMeta = { wx, wz, rotY };

    scene.add(group);
    buildings.push({ x: wx, z: wz, w: 22, d: 62, isHome: false, label: 'Estación San Miguel' });
  }

  // =========================================================================
  // 5. COLEGIO CLUB ATLÉTICO SAN MIGUEL
  // =========================================================================
  function buildColegioCASM(wx, wz, rotY) {
    const group = new THREE.Group();
    group.position.set(wx, 0.22, wz);
    group.rotation.y = rotY;

    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.78 });
    const brickMat = new THREE.MeshStandardMaterial({ color: 0x9a4b38, roughness: 0.88 });
    const casmGreen = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.55 });
    const casmDarkGreen = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.6 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.25 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.5, roughness: 0.5 });

    group.add(makeBox(18, 7.8, 12, wallMat, -5, 3.9, -4));
    group.add(makeBox(18.2, 1.5, 12.2, brickMat, -5, 0.75, -4));
    group.add(makeBox(18.3, 0.55, 12.3, casmGreen, -5, 4.1, -4));
    group.add(makeBox(18.4, 0.65, 12.4, casmDarkGreen, -5, 7.9, -4));
    group.add(makeBox(1.1, 7.8, 0.5, casmGreen, -10.5, 3.9, 2.2));
    group.add(makeBox(1.1, 7.8, 0.5, casmGreen, 0.5, 3.9, 2.2));

    for (let floor = 0; floor < 2; floor++) {
      const wy = 2.6 + floor * 3.6;
      [-11.8, -8.4, -1.6, 1.8].forEach((xOff) => {
        group.add(makeBox(2.2, 1.7, 0.25, casmDarkGreen, xOff, wy, 2.08));
        group.add(makeBox(1.9, 1.45, 0.3, glassMat, xOff, wy, 2.11));
      });
    }

    group.add(makeBox(5.2, 0.4, 2.6, casmGreen, -5, 3.8, 3.2));
    group.add(makeBox(2.8, 3.2, 0.3, glassMat, -5, 1.6, 2.1));

    const colSignTex = createSignTexture('COLEGIO CLUB ATLÉTICO SAN MIGUEL', 'NIVEL INICIAL • PRIMARIO • SECUNDARIO', '#15803d', '#ffffff', '#ffffff', 1200, 250);
    group.add(makeBox(12.2, 2.0, 0.25, new THREE.MeshStandardMaterial({ map: colSignTex }), -5, 9.2, 2.1, false, false));

    for (let rx = -14; rx <= 14; rx += 4.6) {
      group.add(makeBox(0.55, 2.4, 0.55, brickMat, rx, 1.2, 9.5));
    }
    [-11.7, 0.5, 5.1, 9.7, 13.0].forEach((rx) => {
      group.add(makeBox(4.2, 2.0, 0.1, casmDarkGreen, rx, 1.15, 9.5));
    });

    const courtMat = new THREE.MeshStandardMaterial({ map: createCourtTexture(), roughness: 0.85 });
    group.add(makeBox(11.5, 0.16, 16.5, courtMat, 9.8, 0.08, 0, false, true));

    [-7.6, 7.6].forEach((cz) => {
      const dir = cz > 0 ? -1 : 1;
      group.add(makeBox(0.22, 3.6, 0.22, metalMat, 9.8, 1.8, cz));
      group.add(makeBox(1.8, 1.1, 0.12, wallMat, 9.8, 3.4, cz + dir * 0.4));
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.035, 8, 16), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
      hoop.rotation.x = Math.PI / 2;
      hoop.position.set(9.8, 3.05, cz + dir * 0.72);
      group.add(hoop);
    });

    [[-8, 15.8], [8, 15.8]].forEach(([rz, rx]) => {
      group.add(makeBox(0.22, 7.5, 0.22, metalMat, rx, 3.75, rz));
      group.add(makeBox(0.4, 0.6, 1.2, new THREE.MeshBasicMaterial({ color: 0xfef9c3 }), rx - 0.2, 7.4, rz, false, false));
    });

    const courtLight = new THREE.PointLight(0xfef9c3, 0, 28, 1.5);
    courtLight.position.set(9.8, 7.5, 0);
    group.add(courtLight);
    nightLights.push(courtLight);

    scene.add(group);
    colliders.push({ minX: wx - 2, maxX: wx + 10.5, minZ: wz - 4.5, maxZ: wz + 14.5, minY: 0, maxY: 9 });
    buildings.push({ x: wx, z: wz, w: 20, d: 31, isHome: false, label: 'Colegio C.A. San Miguel' });
  }

  // Ubicación desde localStorage (Editor 2D) o default al este de Av. Concejal Tribulato
  const saved = getSavedIconicLayout();
  const byId = {};
  ICONIC_BUILDINGS_DEFAULT.forEach((b) => { byId[b.id] = { ...b }; });
  if (saved) {
    saved.forEach((b) => {
      if (byId[b.id]) {
        byId[b.id].x = Number(b.x) || byId[b.id].x;
        byId[b.id].z = Number(b.z) || byId[b.id].z;
        byId[b.id].rotY = Number(b.rotY) || 0;
      }
    });
  }

  buildCatedral(byId.catedral.x, byId.catedral.z, byId.catedral.rotY);
  buildCasaMunicipal(byId.municipalidad.x, byId.municipalidad.z, byId.municipalidad.rotY);
  buildHospitalLarcade(byId.larcade.x, byId.larcade.z, byId.larcade.rotY);
  buildEstacionSanMiguel(byId.estacion.x, byId.estacion.z, byId.estacion.rotY);
  buildColegioCASM(byId.colegio.x, byId.colegio.z, byId.colegio.rotY);
  const tribulato = buildTribulatoVenues(world, byId);
  const estadio = buildEstadioCASM(world, byId.estadio_casm);

  // Escuela Integral Jorge Luis Borges (ubicada en Vicente López entre España y Tribulato)
  const borgesCfg = byId.escuela_borges;
  const borgesMod = createEscuelaBorges(THREE);
  borgesMod.group.position.set(borgesCfg.x, 0.22, borgesCfg.z);
  borgesMod.group.rotation.y = borgesCfg.rotY || 0;
  scene.add(borgesMod.group);
  colliders.push({
    minX: borgesCfg.x - 19, maxX: borgesCfg.x + 19,
    minZ: borgesCfg.z - 12, maxZ: borgesCfg.z + 12,
    minY: 0.22, maxY: 11
  });
  buildings.push({ x: borgesCfg.x, z: borgesCfg.z, w: 38, d: 24, isHome: false, label: 'Esc. J. L. Borges' });

  // Plaza de San Miguel (100m x 100m — estatua Mitre, estrella, gradas, calesita, mástiles y faroles)
  const plazaCfg = byId.plaza_san_miguel;
  const plazaMod = createPlazaSanMiguel(THREE);
  const plazaBaseY = 0.20;
  const plazaRotY = plazaCfg.rotY || 0;
  plazaMod.group.position.set(plazaCfg.x, plazaBaseY, plazaCfg.z);
  plazaMod.group.rotation.y = plazaRotY;
  scene.add(plazaMod.group);

  // Registrar colisiones de la plaza en espacio de mundo
  const pCos = Math.cos(plazaRotY);
  const pSin = Math.sin(plazaRotY);
  for (const c of plazaMod.colliders) {
    const wx = plazaCfg.x + c.x * pCos + c.z * pSin;
    const wz = plazaCfg.z - c.x * pSin + c.z * pCos;
    const minY = plazaBaseY + c.y;
    const maxY = minY + c.height;
    if (c.type === 'cylinder') {
      colliders.push({
        minX: wx - c.radius, maxX: wx + c.radius,
        minZ: wz - c.radius, maxZ: wz + c.radius,
        minY, maxY
      });
    } else if (c.type === 'box') {
      const totalRot = plazaRotY + (c.rotY || 0);
      const rc = Math.abs(Math.cos(totalRot));
      const rs = Math.abs(Math.sin(totalRot));
      const halfX = (c.width * 0.5) * rc + (c.depth * 0.5) * rs;
      const halfZ = (c.width * 0.5) * rs + (c.depth * 0.5) * rc;
      colliders.push({
        minX: wx - halfX, maxX: wx + halfX,
        minZ: wz - halfZ, maxZ: wz + halfZ,
        minY, maxY
      });
    }
  }
  buildings.push({ x: plazaCfg.x, z: plazaCfg.z, w: 100, d: 100, isHome: false, label: 'Plaza de San Miguel' });

  // Exponer consulta de desniveles de la plaza en espacio de mundo (gradas, cantero estrella, vereda)
  world.plazaSanMiguel = plazaMod;
  world.plazaSpawn = { x: plazaCfg.x, y: plazaBaseY + 0.02, z: plazaCfg.z + 28 };
  world.getPlazaHeightAt = (wx, wz) => {
    const dx = wx - plazaCfg.x;
    const dz = wz - plazaCfg.z;
    const localX = dx * pCos - dz * pSin;
    const localZ = dx * pSin + dz * pCos;
    if (Math.abs(localX) > 51 || Math.abs(localZ) > 51) return null;
    return plazaMod.getGroundHeightAt(localX, localZ) + plazaBaseY;
  };

  return {
    update(t, isNight, dt = 0.016, player = null) {
      tribulato.update(isNight);
      estadio.update(isNight, dt, player);
      if (borgesMod.setTimeOfDay) borgesMod.setTimeOfDay(isNight ? 'night' : 'day');
      if (borgesMod.update) borgesMod.update(t);
      plazaMod.setNightMode(isNight, 1.0);
      plazaMod.update(t);
      animatedFlags.forEach(({ mesh, phase }) => {
        const pos = mesh.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const wave = Math.sin(x * 3.5 - t * 5.2 + phase) * 0.11 * ((x + 0.85) / 1.7);
          pos.setZ(i, wave);
        }
        pos.needsUpdate = true;
      });

      candleFlames.forEach((f) => {
        const s = 0.88 + Math.sin(t * 11 + f.phase) * 0.14;
        f.mesh.scale.set(1, s, 1);
      });

      const beaconOn = Math.floor(t * 4) % 2 === 0;
      ambulanceBeacons.forEach(({ mesh, light }) => {
        mesh.material.color.setHex(beaconOn ? 0x3b82f6 : 0xef4444);
        light.color.setHex(beaconOn ? 0x3b82f6 : 0xef4444);
      });

      if (trainGroup) {
        const tx = Math.sin(t * 0.18) * 10;
        trainGroup.position.x = tx;
        // Actualizar colisionador sólido del tren en tiempo real (no atravesable!)
        if (trainCollider && trainMeta) {
          const { wx, wz, rotY } = trainMeta;
          const c = Math.cos(rotY);
          const s = Math.sin(rotY);
          const localCenterX = tx - 1.0;
          const localCenterZ = 2.4;
          const worldCX = wx + localCenterX * c + localCenterZ * s;
          const worldCZ = wz - localCenterX * s + localCenterZ * c;
          const hw = (Math.abs(c) * 19.5) + (Math.abs(s) * 1.55);
          const hd = (Math.abs(s) * 19.5) + (Math.abs(c) * 1.55);
          trainCollider.minX = worldCX - hw;
          trainCollider.maxX = worldCX + hw;
          trainCollider.minZ = worldCZ - hd;
          trainCollider.maxZ = worldCZ + hd;
        }
      }

      const targetIntensity = isNight ? 20 : 0;
      nightLights.forEach((l) => {
        l.intensity = targetIntensity;
      });
    }
  };
}
