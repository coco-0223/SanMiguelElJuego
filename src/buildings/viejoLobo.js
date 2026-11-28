function createStoneWallTexture(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#4a3d33';
  ctx.fillRect(0, 0, 256, 256);

  const tones = ['#7c6452', '#685343', '#8c7461', '#5a473a', '#9c8570'];
  for (let y = 0; y < 256; y += 16) {
    let x = 0;
    let idx = (y / 16) * 3;
    while (x < 256) {
      const w = 24 + ((idx * 17) % 34);
      ctx.fillStyle = tones[idx % tones.length];
      ctx.fillRect(x + 1, y + 1, w - 2, 14);
      x += w;
      idx++;
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function createMandalaTexture(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(0, 0, 256, 384);

  const cx = 128, cy = 192;
  const rings = [
    { r: 108, petals: 12, color: '#1d4ed8' },
    { r: 88, petals: 12, color: '#ea580c' },
    { r: 66, petals: 8, color: '#eab308' },
    { r: 44, petals: 8, color: '#9333ea' }
  ];
  rings.forEach((ring) => {
    for (let i = 0; i < ring.petals; i++) {
      const a = (i / ring.petals) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(
        cx + Math.cos(a) * (ring.r * 0.62),
        cy + Math.sin(a) * (ring.r * 0.62),
        ring.r * 0.38,
        0,
        Math.PI * 2
      );
      ctx.fillStyle = ring.color;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  });

  ctx.beginPath();
  ctx.arc(cx, cy, 34, 0, Math.PI * 2);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();

  ctx.fillStyle = '#1e293b';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'italic bold 16px Georgia, serif';
  ctx.fillText('Viejo Lobo', cx, cy - 6);
  ctx.font = '600 10px Arial, sans-serif';
  ctx.fillText('DISCO BAR', cx, cy + 10);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createViejoLoboSignTexture(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 220;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#2c3138';
  ctx.fillRect(0, 0, 768, 220);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e5c17b';
  ctx.font = 'italic bold 96px Georgia, "Times New Roman", serif';
  ctx.fillText('Viejo Lobo', 384, 96);
  ctx.font = '700 34px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#d4af37';
  ctx.fillText('DISCO BAR', 384, 168);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createViejoLobo(THREE, options = {}) {
  const { initialMode = 'night', includeLights = true } = options;

  const group = new THREE.Group();
  group.name = 'ViejoLobo_SanMiguel';

  const depth = 9.2;
  const frontZ = depth / 2;
  const buildingLights = [];
  const emissiveMaterials = [];

  function makeBox(w, h, d, mat, x = 0, y = 0, z = 0, cast = true, receive = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    return mesh;
  }

  function addBuildingLight(color, x, y, z, distance, nightIntensity, sunsetIntensity = 0) {
    if (!includeLights) return null;
    const pt = new THREE.PointLight(color, 0, distance, 1.45);
    pt.position.set(x, y, z);
    group.add(pt);
    buildingLights.push({ light: pt, day: 0, sunset: sunsetIntensity, night: nightIntensity });
    return pt;
  }

  const greyWallMat = new THREE.MeshStandardMaterial({ color: 0x565c63, roughness: 0.85 });
  const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x1a1d21, roughness: 0.65 });
  const stoneMat = new THREE.MeshStandardMaterial({ map: createStoneWallTexture(THREE), roughness: 0.92 });
  const woodPostMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });

  const darkGlassMat = new THREE.MeshStandardMaterial({
    color: 0x1a1418,
    emissive: 0xff7b29,
    emissiveIntensity: 0.0,
    roughness: 0.22,
    metalness: 0.35
  });
  emissiveMaterials.push({ mat: darkGlassMat, day: 0.0, sunset: 0.55, night: 1.55 });

  const doorInteriorMat = new THREE.MeshStandardMaterial({
    color: 0x1f1424,
    emissive: 0xff5e7e,
    emissiveIntensity: 0.0,
    roughness: 0.25
  });
  emissiveMaterials.push({ mat: doorInteriorMat, day: 0.0, sunset: 0.6, night: 1.65 });

  const spotBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff7ed,
    emissive: 0xfde68a,
    emissiveIntensity: 0.0
  });
  emissiveMaterials.push({ mat: spotBulbMat, day: 0.0, sunset: 0.6, night: 1.4 });

  group.add(makeBox(4.4, 4.3, depth + 0.2, stoneMat, -7.6, 2.15, 0.1));
  group.add(makeBox(14.0, 4.1, depth, greyWallMat, 1.5, 2.05, 0));
  group.add(makeBox(14.1, 0.65, 0.24, stoneMat, 1.5, 0.32, frontZ + 0.05));
  group.add(makeBox(1.5, 4.1, 0.28, stoneMat, 3.5, 2.05, frontZ + 0.06));
  group.add(makeBox(18.8, 0.26, depth + 0.5, darkTrimMat, -0.6, 4.22, 0.08));

  group.add(makeBox(4.5, 1.0, 0.35, greyWallMat, -7.6, 4.75, frontZ + 0.05));
  const vlSignTex = createViejoLoboSignTexture(THREE);
  const vlSignMat = new THREE.MeshStandardMaterial({
    map: vlSignTex,
    emissiveMap: vlSignTex,
    emissive: 0xfde68a,
    emissiveIntensity: 0.5,
    roughness: 0.35
  });
  emissiveMaterials.push({ mat: vlSignMat, day: 0.12, sunset: 0.6, night: 1.25 });
  group.add(makeBox(3.6, 0.9, 0.16, vlSignMat, -7.6, 4.75, frontZ + 0.26, false, false));

  const canopy = new THREE.Mesh(
    new THREE.CylinderGeometry(1.75, 1.75, 2.2, 16, 1, true, -Math.PI / 2, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.7, side: THREE.DoubleSide })
  );
  canopy.rotation.x = Math.PI / 2;
  canopy.position.set(-7.6, 2.75, frontZ + 1.05);
  canopy.castShadow = true;
  group.add(canopy);
  group.add(makeBox(2.9, 2.75, 0.22, doorInteriorMat, -7.6, 1.38, frontZ + 0.14, false, false));

  const mandalaTex = createMandalaTexture(THREE);
  const mandalaMat = new THREE.MeshStandardMaterial({
    map: mandalaTex,
    emissiveMap: mandalaTex,
    emissive: 0xffe4b5,
    emissiveIntensity: 0.0,
    roughness: 0.45
  });
  emissiveMaterials.push({ mat: mandalaMat, day: 0.0, sunset: 0.25, night: 0.75 });
  group.add(makeBox(1.85, 2.6, 0.18, mandalaMat, -4.1, 1.8, frontZ + 0.06, false, false));
  group.add(makeBox(2.6, 1.05, 0.08, darkTrimMat, -3.6, 0.55, frontZ + 1.45));

  [-1.1, 1.6, 5.6].forEach((wx) => {
    group.add(makeBox(1.9, 1.25, 0.18, darkGlassMat, wx, 1.75, frontZ + 0.05, false, false));
    group.add(makeBox(2.15, 0.18, 0.26, darkTrimMat, wx, 2.55, frontZ + 0.08));
    group.add(makeBox(0.28, 0.12, 0.22, spotBulbMat, wx, 3.65, frontZ + 0.18, false, false));
  });
  group.add(makeBox(1.0, 2.2, 0.16, darkTrimMat, 7.4, 1.1, frontZ + 0.05));

  group.add(makeBox(3.4, 1.35, 0.22, vlSignMat, 3.2, 5.1, frontZ - 1.4, false, false));
  [0.8, 6.4].forEach((px) => {
    group.add(makeBox(0.22, 2.8, 0.22, woodPostMat, px, 1.4, frontZ + 2.0));
  });

  addBuildingLight(0xff7a45, -7.6, 2.4, frontZ + 1.35, 16, 24, 9);
  addBuildingLight(0xff9b42, 1.5, 2.3, frontZ + 1.55, 18, 22, 8);
  addBuildingLight(0xffe4b5, -4.1, 3.4, frontZ + 1.1, 10, 12, 4);

  function setTimeOfDay(mode) {
    const m = ['day', 'sunset', 'night'].includes(mode) ? mode : 'night';
    buildingLights.forEach((item) => { item.light.intensity = item[m]; });
    emissiveMaterials.forEach((item) => { item.mat.emissiveIntensity = item[m]; });
  }

  setTimeOfDay(initialMode);
  return { group, setTimeOfDay };
}
