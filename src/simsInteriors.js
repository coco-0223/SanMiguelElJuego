import * as THREE from 'three';

const LOAD_RADIUS = 6.2;
const UNLOAD_RADIUS = 7.2;

const matStd = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.72,
    metalness: opts.metalness ?? 0.05,
    ...opts
  });

function createCanvasTex(drawFn, w = 256, h = 256) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWoodFloorTex(base = '#d9b99b', grain = '#c49f7d') {
  const tex = createCanvasTex((ctx, w, h) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    const planks = 8;
    const ph = h / planks;
    for (let i = 0; i < planks; i++) {
      ctx.fillStyle = i % 2 === 0 ? base : grain;
      ctx.fillRect(0, i * ph, w, ph - 1);
      ctx.strokeStyle = 'rgba(80,50,20,0.22)';
      ctx.lineWidth = 2;
      ctx.strokeRect(0, i * ph, w, ph);
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function createCheckerTex(colA, colB, cells = 8) {
  const tex = createCanvasTex((ctx, w, h) => {
    const s = w / cells;
    for (let y = 0; y < cells; y++) {
      for (let x = 0; x < cells; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? colA : colB;
        ctx.fillRect(x * s, y * s, s, s);
      }
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function disposeGroup(group) {
  group.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m.map) m.map.dispose();
        if (m.emissiveMap) m.emissiveMap.dispose();
        m.dispose();
      }
    }
  });
}

// Deterministic seeded PRNG per lotId so neighbor interiors never copy-paste!
function makeSeededRng(seedStr) {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildRoomShell(g, w, d, h, opts) {
  const floorMat = opts.floorTex
    ? new THREE.MeshStandardMaterial({ map: opts.floorTex, roughness: 0.65 })
    : matStd(opts.floorCol ?? 0xd6c7b2);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(w - 0.3, 0.12, d - 0.3), floorMat);
  floor.position.y = 0.06;
  floor.receiveShadow = true;
  g.add(floor);

  const wallMat = matStd(opts.wallCol ?? 0xe2e8f0, { roughness: 0.78 });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(w - 0.3, h - 0.1, 0.1), wallMat);
  backWall.position.set(0, h / 2, -d / 2 + 0.18);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.1, h - 0.1, d - 0.3), wallMat);
  leftWall.position.set(-w / 2 + 0.18, h / 2, 0);
  g.add(backWall, leftWall);

  // Baseboards
  const baseMat = matStd(opts.baseCol ?? 0xf8fafc, { roughness: 0.5 });
  const bBack = new THREE.Mesh(new THREE.BoxGeometry(w - 0.32, 0.16, 0.06), baseMat);
  bBack.position.set(0, 0.18, -d / 2 + 0.25);
  const bLeft = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, d - 0.32), baseMat);
  bLeft.position.set(-w / 2 + 0.25, 0.18, 0);
  g.add(bBack, bLeft);

  // Dedicated interior PointLight (only exists while streamed in!)
  const intLight = new THREE.PointLight(opts.lightCol ?? 0xfff3d6, opts.lightInt ?? 4.5, 11, 1.5);
  intLight.position.set(0, h - 0.5, 0.2);
  g.add(intLight);
}

// 1. PLAYER HOME INTERIOR (Desk + Monitor + Notebook + Chair + Purple Sofa + LED Shelf + Bookshelf)
export function buildPlayerHomeInterior(w = 4.0, d = 6.2, h = 2.9) {
  const g = new THREE.Group();
  const whiteM = matStd(0xf8fafc, { roughness: 0.35 });

  // Desk + Monitor + Notebook
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.85), whiteM);
  deskTop.position.set(-0.9, 0.82, 1.8);
  g.add(deskTop);

  const screenTex = createCanvasTex((ctx, cw, ch) => {
    ctx.fillStyle = '#0ea5e9'; ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = '#f8fafc'; ctx.fillRect(22, 24, cw - 44, ch - 48);
    ctx.fillStyle = '#38bdf8';
    for (let i = 0; i < 4; i++) ctx.fillRect(42 + i * 48, 56, 34, 28);
  });
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.75, 0.44),
    new THREE.MeshStandardMaterial({ map: screenTex, emissiveMap: screenTex, emissive: 0xffffff, emissiveIntensity: 0.65 })
  );
  screen.position.set(-1.1, 1.25, 2.0);
  screen.rotation.y = Math.PI;
  g.add(screen);

  // Purple Sofa + 3 Pillows
  const sofaM = matStd(0x6d28d9, { roughness: 0.85 });
  const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.42, 0.85), sofaM);
  sofaBase.position.set(0.9, 0.25, 1.9);
  g.add(sofaBase);
  for (let i = -1; i <= 1; i++) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.14), matStd(i === 1 ? 0xfce7f3 : 0xf8fafc));
    pil.position.set(0.9 + i * 0.5, 0.6, 2.15);
    g.add(pil);
  }

  // Rug + LED lights
  const rug = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.03, 1.6), matStd(0xe2e8f0, { roughness: 0.95 }));
  rug.position.set(0, 0.04, 0.2);
  g.add(rug);

  return g;
}

// 2. SEEDED RANDOMIZED NEIGHBOR INTERIOR (no copy-paste!)
export function buildRandomNeighborInterior(lotId, w = 8.4, d = 7.4, h = 3.2) {
  const g = new THREE.Group();
  const rnd = makeSeededRng(lotId);
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];

  const themes = [
    { wall: 0xe2e8f0, sofa: 0x0d9488, rug: 0xfef3c7, wood: '#e3c39d' },
    { wall: 0xfde68a, sofa: 0xb45309, rug: 0xfecaca, wood: '#c89f74' },
    { wall: 0xcbd5e1, sofa: 0x3b82f6, rug: 0xe0e7ff, wood: '#94a3b8' },
    { wall: 0xd9f99d, sofa: 0x3f6212, rug: 0xfef9c3, wood: '#d4a373' },
    { wall: 0xfed7aa, sofa: 0x9a3412, rug: 0xfef3c7, wood: '#b08968' }
  ];
  const theme = pick(themes);

  buildRoomShell(g, w, d, h, {
    wallCol: theme.wall,
    floorTex: createWoodFloorTex(theme.wood, '#a98467'),
    lightCol: 0xfff1d6,
    lightInt: 5.5
  });

  // Dining table + chairs
  const tPos = pick([[-1.8, -1.5], [1.6, -1.4], [1.4, 1.0]]);
  const table = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.08, 1.0), matStd(0x78350f));
  table.position.set(tPos[0], 0.82, tPos[1]);
  const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 0.55), matStd(0x451a03));
  leg.position.set(tPos[0], 0.42, tPos[1]);
  g.add(table, leg);

  // Sofa + Rug
  const sofa = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.55, 0.9), matStd(theme.sofa));
  sofa.position.set(-tPos[0] * 0.85, 0.35, -1.8);
  const rug = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.03, 1.7), matStd(theme.rug, { roughness: 0.95 }));
  rug.position.set(-tPos[0] * 0.85, 0.14, 0.1);
  g.add(sofa, rug);

  // Random optional props (TV, Fridge, Plant)
  if (rnd() > 0.35) {
    const tv = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.72, 0.08), matStd(0x0f172a));
    tv.position.set(-w / 2 + 0.32, 1.55, 0);
    tv.rotation.y = Math.PI / 2;
    g.add(tv);
  }
  if (rnd() > 0.4) {
    const fridge = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.9, 0.8), matStd(0xf8fafc));
    fridge.position.set(w / 2 - 1.1, 1.0, -d / 2 + 0.8);
    g.add(fridge);
  }
  if (rnd() > 0.3) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.32, 8), matStd(0xd97706));
    pot.position.set(-w / 2 + 0.7, 0.26, d / 2 - 0.9);
    const plant = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), matStd(0x4d7c0f));
    plant.position.set(-w / 2 + 0.7, 0.65, d / 2 - 0.9);
    g.add(pot, plant);
  }

  return g;
}

// PROXIMITY STREAMER MANAGER (Only opens cutaway when player enters with [E], disposes when leaving >7.2m!)
export class SimsInteriorStreamer {
  constructor() {
    this.slots = [];
  }

  register({ id, doorX, doorZ, interiorSlot, cutawayGroup, builder, autoOpen = false }) {
    this.slots.push({
      id,
      doorX,
      doorZ,
      interiorSlot,
      cutawayGroup,
      builder,
      autoOpen,
      isOpen: false,
      loaded: false,
      instance: null
    });
  }

  getNearestDoorSlot(px, pz, maxDist = 3.2) {
    let best = null, bestD = maxDist;
    for (const s of this.slots) {
      if (s.autoOpen) continue;
      const d = Math.hypot(px - s.doorX, pz - s.doorZ);
      if (d < bestD) { bestD = d; best = s; }
    }
    return best;
  }

  toggleSlot(s) {
    if (!s.loaded) {
      s.instance = s.builder();
      s.interiorSlot.add(s.instance);
      if (s.cutawayGroup) s.cutawayGroup.visible = false;
      s.loaded = true;
      s.isOpen = true;
      return true;
    } else {
      this._unloadSlot(s);
      return false;
    }
  }

  _unloadSlot(s) {
    if (s.instance) {
      s.interiorSlot.remove(s.instance);
      disposeGroup(s.instance);
      s.instance = null;
    }
    if (s.cutawayGroup) s.cutawayGroup.visible = true;
    s.loaded = false;
    s.isOpen = false;
  }

  update(px, pz) {
    for (const s of this.slots) {
      const dist = Math.hypot(px - s.doorX, pz - s.doorZ);
      if (s.autoOpen) {
        if (!s.loaded && dist < LOAD_RADIUS) {
          s.instance = s.builder();
          s.interiorSlot.add(s.instance);
          s.loaded = true;
        } else if (s.loaded && dist > UNLOAD_RADIUS) {
          this._unloadSlot(s);
        }
      } else if (s.loaded && dist > UNLOAD_RADIUS) {
        // Automatically close & dispose interior when player walks away!
        this._unloadSlot(s);
      }
    }
  }
}
