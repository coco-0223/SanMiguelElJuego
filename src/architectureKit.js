import * as THREE from 'three';

const texCache = new Map();
const matCache = new Map();

export function flatMat(color, opts = {}) {
  const key = `${color}_${opts.roughness ?? 0.82}_${opts.metalness ?? 0.06}_${opts.flatShading ?? true}`;
  if (!matCache.has(key)) {
    matCache.set(
      key,
      new THREE.MeshStandardMaterial({
        color,
        roughness: opts.roughness ?? 0.82,
        metalness: opts.metalness ?? 0.06,
        flatShading: opts.flatShading ?? true,
        ...opts
      })
    );
  }
  return matCache.get(key);
}

export function makeWindowMat(baseColor = 0x1e3a5f, emissiveColor = 0xfde68a) {
  const key = `win_${baseColor}_${emissiveColor}`;
  if (!matCache.has(key)) {
    matCache.set(
      key,
      new THREE.MeshStandardMaterial({
        color: baseColor,
        roughness: 0.2,
        metalness: 0.58,
        emissive: emissiveColor,
        emissiveIntensity: 0.12
      })
    );
  }
  return matCache.get(key);
}

export function createPanelTexture(baseHex, lineHex, cols = 6, rows = 8) {
  const key = `panel_${baseHex}_${lineHex}_${cols}_${rows}`;
  if (texCache.has(key)) return texCache.get(key);

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = lineHex;
  ctx.lineWidth = 2;
  const cw = 256 / cols;
  const ch = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      ctx.fillStyle = 'rgba(0,0,0,' + (Math.random() * 0.06).toFixed(3) + ')';
      ctx.fillRect(col * cw + offset, r * ch, cw, ch);
      ctx.strokeRect(col * cw + offset, r * ch, cw, ch);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  texCache.set(key, tex);
  return tex;
}

export function createSignTexture(text, bg, fg, subtext = '', borderCol = null) {
  const key = `sign_${text}_${bg}_${fg}_${subtext}`;
  if (texCache.has(key)) return texCache.get(key);

  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 180;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = borderCol || fg;
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, c.width - 20, c.height - 20);
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = subtext ? '800 50px sans-serif' : '800 62px sans-serif';
  ctx.fillText(text, c.width / 2, subtext ? 68 : 92);
  if (subtext) {
    ctx.font = '700 28px sans-serif';
    ctx.fillText(subtext, c.width / 2, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

// Extruded 3D Window with sill, cross mullions & optional flower planter
export function addDetailedWindow(parent, x, y, z, rotY, w, h, frameColor, winMat, withPlanter = false) {
  const wg = new THREE.Group();
  wg.position.set(x, y, z);
  wg.rotation.y = rotY;

  const fMat = flatMat(frameColor, { roughness: 0.65 });
  const border = 0.11;

  const glass = new THREE.Mesh(new THREE.BoxGeometry(w - border, h - border, 0.08), winMat);
  glass.position.z = 0.02;
  wg.add(glass);

  const top = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, border * 1.4, 0.24), fMat);
  top.position.set(0, h / 2, 0.08);
  wg.add(top);

  const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, border * 1.5, 0.34), fMat);
  sill.position.set(0, -h / 2, 0.13);
  wg.add(sill);

  for (const sx of [-w / 2, w / 2]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(border, h, 0.22), fMat);
    side.position.set(sx, 0, 0.07);
    wg.add(side);
  }

  const mullV = new THREE.Mesh(new THREE.BoxGeometry(0.055, h - border, 0.12), fMat);
  mullV.position.z = 0.06;
  wg.add(mullV);
  const mullH = new THREE.Mesh(new THREE.BoxGeometry(w - border, 0.055, 0.12), fMat);
  mullH.position.set(0, h * 0.08, 0.06);
  wg.add(mullH);

  if (withPlanter) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 0.22, 0.24), flatMat(0x9a3412));
    box.position.set(0, -h / 2 - 0.16, 0.22);
    wg.add(box);
    for (let i = -1; i <= 1; i++) {
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), flatMat(i === 0 ? 0xf43f5e : 0x4d7c0f));
      bush.position.set(i * 0.26, -h / 2 - 0.02, 0.24);
      wg.add(bush);
    }
  }

  parent.add(wg);
}

// 3D Ribbed Awning with alternating stripes + metal struts
export function addRibbedAwning(parent, x, y, z, rotY, width, depth, col1, col2) {
  const ag = new THREE.Group();
  ag.position.set(x, y, z);
  ag.rotation.y = rotY;

  const ribs = Math.max(6, Math.round(width * 2.0));
  const ribW = width / ribs;
  const m1 = flatMat(col1, { roughness: 0.65 });
  const m2 = flatMat(col2, { roughness: 0.65 });

  const slopeGroup = new THREE.Group();
  slopeGroup.rotation.x = 0.36;
  ag.add(slopeGroup);

  for (let i = 0; i < ribs; i++) {
    const rx = -width / 2 + ribW * (i + 0.5);
    const mat = i % 2 === 0 ? m1 : m2;
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(ribW * 0.52, ribW * 0.52, depth, 6), mat);
    rib.rotation.x = Math.PI / 2;
    rib.position.set(rx, 0, depth / 2);
    slopeGroup.add(rib);

    const flap = new THREE.Mesh(new THREE.BoxGeometry(ribW, 0.26, 0.05), mat);
    flap.position.set(rx, -0.17, depth);
    flap.rotation.x = -0.36;
    slopeGroup.add(flap);
  }

  const metal = flatMat(0x1e293b, { metalness: 0.5 });
  for (const bx of [-width / 2 + 0.15, width / 2 - 0.15]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, depth * 0.9), metal);
    strut.position.set(bx, -0.42, depth * 0.42);
    strut.rotation.x = -0.25;
    ag.add(strut);
  }

  parent.add(ag);
}

// Wrought-iron Balcony
export function addBalcony(parent, x, y, z, rotY, w, d, slabCol, railCol = 0x1e293b) {
  const bg = new THREE.Group();
  bg.position.set(x, y, z);
  bg.rotation.y = rotY;

  const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.22, d), flatMat(slabCol));
  slab.position.set(0, 0, d / 2);
  bg.add(slab);

  const railMat = flatMat(railCol, { metalness: 0.55, roughness: 0.4 });
  const railH = 0.92;

  const topFront = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, 0.06), railMat);
  topFront.position.set(0, railH, d - 0.06);
  bg.add(topFront);

  for (const sx of [-w / 2 + 0.05, w / 2 - 0.05]) {
    const topSide = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, d), railMat);
    topSide.position.set(sx, railH, d / 2);
    bg.add(topSide);
  }

  const count = Math.max(4, Math.floor(w * 3.0));
  for (let i = 0; i <= count; i++) {
    const bx = -w / 2 + 0.06 + ((w - 0.12) * i) / count;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.04, railH, 0.04), railMat);
    bar.position.set(bx, railH / 2, d - 0.06);
    bg.add(bar);
  }

  parent.add(bg);
}

// Detailed Split AC Outdoor Unit (with fan drum & vent grill)
export function addACUnit(parent, x, y, z, rotY = 0) {
  const ac = new THREE.Group();
  ac.position.set(x, y, z);
  ac.rotation.y = rotY;

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.52, 0.32), flatMat(0xe2e8f0, { roughness: 0.6 }));
  body.position.z = 0.16;
  ac.add(body);

  const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 10), flatMat(0x1e293b));
  fan.rotation.x = Math.PI / 2;
  fan.position.set(-0.14, 0, 0.33);
  ac.add(fan);

  const grill = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, 0.04), flatMat(0x94a3b8));
  grill.position.set(0.2, 0, 0.33);
  ac.add(grill);

  parent.add(ac);
}

// Argentine Roof Details (parapet, elevated water tank with conical lid, stair access box & TV antenna)
export function addRoofDetails(parent, x, y, z, w, d) {
  const rg = new THREE.Group();
  rg.position.set(x, y, z);

  const wallM = flatMat(0x94a3b8);
  const p1 = new THREE.Mesh(new THREE.BoxGeometry(w, 0.42, 0.24), wallM);
  p1.position.set(0, 0.21, d / 2 - 0.12);
  rg.add(p1);
  const p2 = p1.clone(); p2.position.z = -d / 2 + 0.12; rg.add(p2);
  const p3 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, d), wallM);
  p3.position.set(w / 2 - 0.12, 0.21, 0);
  rg.add(p3);
  const p4 = p3.clone(); p4.position.x = -w / 2 + 0.12; rg.add(p4);

  const tankBase = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.7, 1.0), flatMat(0x64748b));
  tankBase.position.set(-w * 0.22, 0.35, -d * 0.18);
  rg.add(tankBase);

  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.55, 1.2, 10), flatMat(0x334155, { roughness: 0.5 }));
  tank.position.set(-w * 0.22, 1.3, -d * 0.18);
  rg.add(tank);

  const lid = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.32, 10), flatMat(0x475569));
  lid.position.set(-w * 0.22, 2.05, -d * 0.18);
  rg.add(lid);

  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 2.2, 6), flatMat(0x475569, { metalness: 0.6 }));
  antenna.position.set(w * 0.22, 1.1, d * 0.18);
  rg.add(antenna);

  parent.add(rg);
}

// Illuminated / Neon Sign Box
export function addNeonSign(parent, text, subtext, bg, fg, glowHex, x, y, z, rotY, w, h) {
  const sg = new THREE.Group();
  sg.position.set(x, y, z);
  sg.rotation.y = rotY;

  const casing = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, h + 0.16, 0.2), flatMat(0x1e293b, { metalness: 0.5 }));
  sg.add(casing);

  const tex = createSignTexture(text, bg, fg, subtext);
  const faceMat = new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new THREE.Color(glowHex),
    emissiveIntensity: 0.35,
    roughness: 0.3
  });

  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), faceMat);
  face.position.z = 0.11;
  sg.add(face);

  const faceBack = face.clone();
  faceBack.rotation.y = Math.PI;
  faceBack.position.z = -0.11;
  sg.add(faceBack);

  parent.add(sg);
}

// Official Black Municipal San Miguel Corner Street Sign
export function addMunicipalStreetSign(scene, x, z, streetEW, streetNS) {
  const g = new THREE.Group();
  g.position.set(x, 0.12, z);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 3.6, 8), flatMat(0x1e293b, { metalness: 0.5 }));
  pole.position.y = 1.8;
  g.add(pole);

  const tex1 = createSignTexture(`${streetEW} →`, '#0f172a', '#f8fafc', 'SAN MIGUEL', '#334155');
  const s1 = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.5, 0.08), new THREE.MeshStandardMaterial({ map: tex1, roughness: 0.4 }));
  s1.position.set(0.7, 3.25, 0);
  g.add(s1);

  const tex2 = createSignTexture(`${streetNS} ↑`, '#0f172a', '#f8fafc', '1800 - 1900', '#334155');
  const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 1.55), new THREE.MeshStandardMaterial({ map: tex2, roughness: 0.4 }));
  s2.position.set(0, 2.7, 0.68);
  g.add(s2);

  scene.add(g);
}

// Yellow Traffic Light for Av. Concejal Tribulato
export function addTrafficLight(scene, x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0.12, z);
  g.rotation.y = rotY;

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 5.0, 8), flatMat(0x1e293b, { metalness: 0.5 }));
  pole.position.y = 2.5;
  g.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.12, 0.12), flatMat(0x1e293b, { metalness: 0.5 }));
  arm.position.set(1.3, 4.85, 0);
  g.add(arm);

  const box = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.1, 0.35), flatMat(0xf59e0b));
  box.position.set(2.25, 4.5, 0);
  g.add(box);

  [0xef4444, 0xfacc15, 0x22c55e].forEach((c, i) => {
    const light = new THREE.Mesh(new THREE.CircleGeometry(0.11, 10), new THREE.MeshBasicMaterial({ color: c }));
    light.position.set(2.25, 4.82 - i * 0.32, 0.185);
    g.add(light);
  });

  scene.add(g);
}

// Glazed Bus Stop Shelter with Bench (for Av. Concejal Tribulato)
export function addBusStop(scene, x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0.12, z);
  g.rotation.y = rotY;

  const frameMat = flatMat(0x1e293b, { metalness: 0.5 });
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.14, 3.8), frameMat);
  roof.position.y = 2.65;
  g.add(roof);

  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 2.2, 3.4),
    new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.45, roughness: 0.1 })
  );
  glass.position.set(-0.65, 1.4, 0);
  g.add(glass);

  const bench = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 2.4), flatMat(0xf59e0b));
  bench.position.set(-0.35, 0.55, 0);
  g.add(bench);

  for (const pz of [-1.7, 1.7]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.65, 6), frameMat);
    p.position.set(-0.65, 1.32, pz);
    g.add(p);
  }

  scene.add(g);
}
