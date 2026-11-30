import * as THREE from 'three';
import { createClubZone } from './buildings/clubZone.js';
import { createViejoLobo } from './buildings/viejoLobo.js';

function createSignTex(title, subtitle = '', bg = '#0f172a', fg = '#ffffff', border = null, w = 512, h = 140) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);
  }
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (subtitle) {
    ctx.font = `800 ${Math.floor(h * 0.36)}px "Segoe UI", Arial, sans-serif`;
    ctx.fillText(title, w / 2, h * 0.4);
    ctx.font = `600 ${Math.floor(h * 0.18)}px "Segoe UI", Arial, sans-serif`;
    ctx.fillText(subtitle, w / 2, h * 0.76);
  } else {
    ctx.font = `800 ${Math.floor(h * 0.44)}px "Segoe UI", Arial, sans-serif`;
    ctx.fillText(title, w / 2, h / 2);
  }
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

export const TRIBULATO_VENUES_DEFAULT = [
  { id: 'clubzone', label: '🕺 Club Zone & The Club', x: 295, z: 45, rotY: -Math.PI / 2, w: 38, d: 12, color: '#d946ef' },
  { id: 'viejolobo', label: '🐺 Viejo Lobo', x: 295, z: 92, rotY: -Math.PI / 2, w: 19, d: 10, color: '#f59e0b' },
  { id: 'katacos', label: "🎳 Kataco's", x: 295, z: 132, rotY: -Math.PI / 2, w: 22, d: 10, color: '#eab308' },
  { id: 'pierina', label: '🌴 Pierina', x: 295, z: 172, rotY: -Math.PI / 2, w: 19, d: 10, color: '#38bdf8' },
  { id: 'friend', label: '⭐ Friend & Oh Bahía', x: 295, z: 210, rotY: -Math.PI / 2, w: 17, d: 9, color: '#ec4899' },
  { id: 'central', label: '🥐 Central de Sabores', x: 295, z: 245, rotY: -Math.PI / 2, w: 13, d: 9, color: '#fb923c' }
];

export function buildTribulatoVenues(world, savedById = {}) {
  const { scene, colliders, buildings } = world;
  const nightGlowMats = [];
  const modularControllers = [];

  const getCfg = (def) => {
    const s = savedById[def.id];
    return {
      x: s ? (Number(s.x) || def.x) : def.x,
      z: s ? (Number(s.z) || def.z) : def.z,
      rotY: s ? (Number(s.rotY) || 0) : def.rotY
    };
  };

  function registerVenue(def, group, cfg) {
    group.position.set(cfg.x, 0.22, cfg.z);
    group.rotation.y = cfg.rotY;
    scene.add(group);

    const c = Math.abs(Math.cos(cfg.rotY));
    const s = Math.abs(Math.sin(cfg.rotY));
    const hw = (def.w * c + def.d * s) / 2;
    const hd = (def.w * s + def.d * c) / 2;
    colliders.push({ minX: cfg.x - hw, maxX: cfg.x + hw, minZ: cfg.z - hd, maxZ: cfg.z + hd, minY: 0, maxY: 7 });
    buildings.push({ x: cfg.x, z: cfg.z, w: hw * 2, d: hd * 2, isHome: false, label: def.label });
  }

  // 1. CLUB ZONE & THE CLUB (Módulo 3D detallado)
  {
    const def = TRIBULATO_VENUES_DEFAULT[0];
    const cfg = getCfg(def);
    const mod = createClubZone(THREE, { initialMode: 'day', includeLights: false });
    modularControllers.push(mod);
    registerVenue(def, mod.group, cfg);
  }

  // 2. VIEJO LOBO DISCO BAR (Módulo 3D detallado)
  {
    const def = TRIBULATO_VENUES_DEFAULT[1];
    const cfg = getCfg(def);
    const mod = createViejoLobo(THREE, { initialMode: 'day', includeLights: false });
    modularControllers.push(mod);
    registerVenue(def, mod.group, cfg);
  }

  // 3. KATACO'S BOWLING-RESTO
  {
    const def = TRIBULATO_VENUES_DEFAULT[2];
    const cfg = getCfg(def);
    const g = new THREE.Group();
    const depth = 9.5, frontZ = depth / 2;
    const greyMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.85 });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.75 });
    const winGlow = new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: 0xffb347, emissiveIntensity: 0.1 });
    nightGlowMats.push(winGlow);

    g.add(makeBox(22, 3.4, depth, greyMat, 0, 1.7, 0));
    g.add(makeBox(22.4, 1.15, depth + 0.35, blackMat, 0, 3.98, 0.05));
    g.add(makeBox(4.0, 0.85, 2.3, blackMat, -3.2, 3.15, frontZ + 1.15));
    g.add(makeBox(2.2, 2.35, 0.26, winGlow, -3.2, 1.18, frontZ + 0.06, false, false));
    [0.15, 1.95, 4.55, 6.35, 8.75].forEach((wx) => {
      g.add(makeBox(1.45, 1.25, 0.16, winGlow, wx, 1.65, frontZ + 0.06, false, false));
    });
    const katTex = createSignTex("KATACO'S", 'BOWLING • RESTO', '#111827', '#f59e0b', '#e6c896');
    const katMat = new THREE.MeshStandardMaterial({ map: katTex, emissiveMap: katTex, emissive: 0xf59e0b, emissiveIntensity: 0.3 });
    nightGlowMats.push(katMat);
    g.add(makeBox(3.8, 0.8, 0.12, katMat, -3.2, 3.15, frontZ + 2.32, false, false));

    registerVenue(def, g, cfg);
  }

  // 4. PIERINA
  {
    const def = TRIBULATO_VENUES_DEFAULT[3];
    const cfg = getCfg(def);
    const g = new THREE.Group();
    const depth = 9.0, frontZ = depth / 2;
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.82 });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x17191d, roughness: 0.65 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.5 });
    const warmGlow = new THREE.MeshStandardMaterial({ color: 0x161210, emissive: 0xff9f43, emissiveIntensity: 0.1 });
    nightGlowMats.push(warmGlow);

    g.add(makeBox(12.8, 4.1, depth, woodMat, -3.1, 2.05, 0));
    g.add(makeBox(6.0, 3.4, depth - 0.6, woodMat, 6.2, 1.7, -0.3));
    g.add(makeBox(4.2, 2.2, 1.35, blackMat, -4.2, 3.6, frontZ + 0.55));
    const ledTex = createSignTex('PIERINA', 'SAN MIGUEL', '#111827', '#38bdf8', '#38bdf8');
    const ledMat = new THREE.MeshStandardMaterial({ map: ledTex, emissiveMap: ledTex, emissive: 0x38bdf8, emissiveIntensity: 0.35 });
    nightGlowMats.push(ledMat);
    g.add(makeBox(3.55, 1.65, 0.14, ledMat, -4.2, 3.6, frontZ + 1.24, false, false));
    [-8.3, -6.9, -1.1, 0.6, 2.3].forEach((wx) => {
      g.add(makeBox(0.95, 2.25, 0.16, whiteMat, wx, 1.95, frontZ + 0.05));
      g.add(makeBox(0.75, 2.05, 0.2, warmGlow, wx, 1.95, frontZ + 0.06, false, false));
    });

    registerVenue(def, g, cfg);
  }

  // 5. FRIEND & OH BAHÍA
  {
    const def = TRIBULATO_VENUES_DEFAULT[4];
    const cfg = getCfg(def);
    const g = new THREE.Group();
    const depth = 8.8, frontZ = depth / 2;
    const greyMat = new THREE.MeshStandardMaterial({ color: 0x52575e, roughness: 0.86 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1c1d20, roughness: 0.85 });
    const pinkMat = new THREE.MeshStandardMaterial({ color: 0xc0267d, roughness: 0.55 });
    const warmGlow = new THREE.MeshStandardMaterial({ color: 0x14171a, emissive: 0xffb74d, emissiveIntensity: 0.1 });
    const pinkGlow = new THREE.MeshStandardMaterial({ color: 0x2a0f24, emissive: 0xf472b6, emissiveIntensity: 0.1 });
    nightGlowMats.push(warmGlow, pinkGlow);

    g.add(makeBox(13.4, 3.1, depth, greyMat, 1.2, 1.55, 0));
    g.add(makeBox(13.6, 2.4, 0.22, darkMat, 1.2, 4.3, frontZ + 0.05));
    [-3.4, -0.5, 2.2, 4.8].forEach((wx) => {
      g.add(makeBox(1.8, 1.8, 0.18, warmGlow, wx, 1.5, frontZ + 0.05, false, false));
    });
    const fTex = createSignTex('★ FRIEND ★', '', '#14532d', '#86efac', '#22c55e');
    const fMat = new THREE.MeshStandardMaterial({ map: fTex, emissiveMap: fTex, emissive: 0x86efac, emissiveIntensity: 0.35 });
    nightGlowMats.push(fMat);
    g.add(makeBox(3.1, 0.72, 0.16, fMat, -0.6, 4.25, frontZ + 0.18, false, false));

    g.add(makeBox(2.8, 3.8, depth - 0.6, pinkMat, -6.9, 1.9, 0.1));
    g.add(makeBox(1.8, 3.1, 0.2, pinkGlow, -6.9, 1.55, frontZ - 0.15, false, false));

    registerVenue(def, g, cfg);
  }

  // 6. CENTRAL DE SABORES
  {
    const def = TRIBULATO_VENUES_DEFAULT[5];
    const cfg = getCfg(def);
    const g = new THREE.Group();
    const depth = 9.0, frontZ = depth / 2;
    const taupeMat = new THREE.MeshStandardMaterial({ color: 0x6b6058, roughness: 0.84 });
    const brickMat = new THREE.MeshStandardMaterial({ color: 0x9a4b38, roughness: 0.88 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.7 });
    const bakeryGlow = new THREE.MeshStandardMaterial({ color: 0x3b2f26, emissive: 0xffe8b3, emissiveIntensity: 0.15 });
    nightGlowMats.push(bakeryGlow);

    g.add(makeBox(12.6, 3.8, depth, taupeMat, 0, 1.9, 0));
    g.add(makeBox(7.8, 2.95, 0.2, bakeryGlow, -1.6, 1.5, frontZ + 0.04, false, false));
    g.add(makeBox(13.1, 1.35, 1.5, darkMat, 0, 3.65, frontZ + 0.65));
    const csTex = createSignTex('CENTRAL de sabores', 'PANADERÍA • CAFETERÍA', '#181a1f', '#ffffff', '#dc2626');
    const csMat = new THREE.MeshStandardMaterial({ map: csTex, emissiveMap: csTex, emissive: 0xffffff, emissiveIntensity: 0.25 });
    nightGlowMats.push(csMat);
    g.add(makeBox(13.1, 1.32, 0.12, csMat, 0, 3.65, frontZ + 1.42, false, false));
    g.add(makeBox(12.3, 3.2, depth - 0.6, brickMat, 0, 6.2, -0.3));

    registerVenue(def, g, cfg);
  }

  return {
    update(isNight) {
      const intensity = isNight ? 1.35 : 0.12;
      for (const m of nightGlowMats) m.emissiveIntensity = intensity;
      const mode = isNight ? 'night' : 'day';
      for (const mod of modularControllers) mod.setTimeOfDay(mode);
    }
  };
}
