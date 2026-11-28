import * as THREE from 'three';
import { FootballMatch } from './footballMatch.js';

function createPitchTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 680;
  const ctx = canvas.getContext('2d');

  // Franjas de césped cortado
  const stripes = 14;
  const sw = canvas.width / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#1e7a34' : '#248f3d';
    ctx.fillRect(i * sw, 0, sw + 1, canvas.height);
  }

  // Líneas blancas reglamentarias
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 6;
  const padX = 56, padY = 44;
  const fw = canvas.width - padX * 2;
  const fh = canvas.height - padY * 2;

  ctx.strokeRect(padX, padY, fw, fh);
  // Línea media y círculo central
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2, padY);
  ctx.lineTo(canvas.width / 2, padY + fh);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(canvas.width / 2, canvas.height / 2, 78, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(canvas.width / 2, canvas.height / 2, 6, 0, Math.PI * 2);
  ctx.fill();

  // Áreas grandes y chicas
  ctx.strokeRect(padX, canvas.height / 2 - 155, 138, 310);
  ctx.strokeRect(padX, canvas.height / 2 - 72, 52, 144);
  ctx.strokeRect(padX + fw - 138, canvas.height / 2 - 155, 138, 310);
  ctx.strokeRect(padX + fw - 52, canvas.height / 2 - 72, 52, 144);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createBannerTex(title, subtitle = '', bg = '#15803d', fg = '#ffffff', border = '#ffffff') {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 180;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 180);
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 1008, 164);
  }
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (subtitle) {
    ctx.font = '900 58px "Segoe UI", Arial, sans-serif';
    ctx.fillText(title, 512, 68);
    ctx.font = '700 30px "Segoe UI", Arial, sans-serif';
    ctx.fillText(subtitle, 512, 132);
  } else {
    ctx.font = '900 66px "Segoe UI", Arial, sans-serif';
    ctx.fillText(title, 512, 90);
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

export const ESTADIO_CASM_DEFAULT = {
  id: 'estadio_casm',
  label: '🏟️ Estadio Malvinas Argentinas (C.A.S.M.)',
  x: 365,
  z: 145,
  rotY: 0,
  w: 92,
  d: 68,
  color: '#16a34a'
};

export function buildEstadioCASM(world, savedCfg = null) {
  const { scene, buildings } = world;
  const wx = savedCfg ? (Number(savedCfg.x) || ESTADIO_CASM_DEFAULT.x) : ESTADIO_CASM_DEFAULT.x;
  const wz = savedCfg ? (Number(savedCfg.z) || ESTADIO_CASM_DEFAULT.z) : ESTADIO_CASM_DEFAULT.z;
  const rotY = savedCfg ? (Number(savedCfg.rotY) || 0) : ESTADIO_CASM_DEFAULT.rotY;

  const group = new THREE.Group();
  group.position.set(wx, 0, wz);
  group.rotation.y = rotY;

  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xb6bcc4, roughness: 0.88 });
  const casmGreen = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.65 });
  const casmDarkGreen = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.7 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 });
  const floodBulbMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe0f2fe,
    emissiveIntensity: 0.25
  });

  // 1. Campo de juego (74m x 48m) elevado a y=0.22 con polygonOffset para evitar z-fighting (titileo)
  group.add(makeBox(78, 0.2, 52, casmDarkGreen, 0, 0.1, 0, false, true));
  const pitchMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(74, 48),
    new THREE.MeshStandardMaterial({
      map: createPitchTexture(),
      roughness: 0.88,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    })
  );
  pitchMesh.rotation.x = -Math.PI / 2;
  pitchMesh.position.y = 0.22;
  pitchMesh.receiveShadow = true;
  group.add(pitchMesh);

  // Pelota de fútbol interactiva en el punto central
  const ballCanvas = document.createElement('canvas');
  ballCanvas.width = 128; ballCanvas.height = 64;
  const bctx = ballCanvas.getContext('2d');
  bctx.fillStyle = '#ffffff'; bctx.fillRect(0, 0, 128, 64);
  bctx.fillStyle = '#111827';
  for (let bx = 12; bx < 128; bx += 28) {
    for (let by = 14; by < 64; by += 26) {
      bctx.beginPath(); bctx.arc(bx + (by > 20 ? 12 : 0), by, 7, 0, Math.PI * 2); bctx.fill();
    }
  }
  const ballTex = new THREE.CanvasTexture(ballCanvas);
  ballTex.colorSpace = THREE.SRGBColorSpace;
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 14, 14),
    new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.45 })
  );
  ball.castShadow = true;
  ball.position.set(0, 0.54, 0);
  group.add(ball);
  const ballState = { lx: 0, lz: 0, vx: 0, vz: 0 };

  // 2. Arcos de fútbol (Oeste y Este)
  const netMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.32, side: THREE.DoubleSide });
  [-33.2, 33.2].forEach((gx) => {
    const dir = gx < 0 ? -1 : 1;
    group.add(makeBox(0.14, 2.5, 0.14, whiteMat, gx, 1.25, -3.7));
    group.add(makeBox(0.14, 2.5, 0.14, whiteMat, gx, 1.25, 3.7));
    group.add(makeBox(0.14, 0.14, 7.5, whiteMat, gx, 2.5, 0));
    // Red trasera y techo
    group.add(makeBox(0.06, 2.4, 7.4, netMat, gx + dir * 1.8, 1.2, 0, false, false));
    group.add(makeBox(1.8, 0.06, 7.4, netMat, gx + dir * 0.9, 2.45, 0, false, false));
  });

  // 3. Helper para tribunas escalonadas
  function addStand(width, rows, x, z, standRotY, hasRoof = false, bannerTitle = null) {
    const sg = new THREE.Group();
    sg.position.set(x, 0, z);
    sg.rotation.y = standRotY;

    // Pared frontal del campo
    sg.add(makeBox(width, 1.5, 0.4, casmGreen, 0, 0.75, 0));
    sg.add(makeBox(width, 0.25, 0.45, whiteMat, 0, 1.55, 0));

    for (let r = 0; r < rows; r++) {
      const y = 1.6 + r * 0.55;
      const dOff = 0.6 + r * 0.85;
      const stepMat = r % 2 === 0 ? concreteMat : (hasRoof ? casmGreen : concreteMat);
      sg.add(makeBox(width, 0.55, 0.88, stepMat, 0, y, dOff));
    }

    // Muro trasero
    const backH = 1.6 + rows * 0.55 + 1.4;
    const backZ = 0.6 + rows * 0.85;
    sg.add(makeBox(width, backH, 0.5, casmDarkGreen, 0, backH / 2, backZ));

    if (hasRoof) {
      // Techo de Platea + Cabinas de transmisión
      sg.add(makeBox(width * 0.72, 0.35, rows * 0.85 + 2.2, whiteMat, 0, backH + 1.8, backZ * 0.55));
      sg.add(makeBox(14, 2.4, 2.6, whiteMat, 0, backH + 0.5, backZ - 0.8));
      sg.add(makeBox(13, 1.1, 0.2, new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.2 }), 0, backH + 0.7, backZ - 2.1));
    }

    if (bannerTitle) {
      const bTex = createBannerTex(bannerTitle, 'ESTADIO MALVINAS ARGENTINAS', '#15803d', '#ffffff', '#ffffff');
      sg.add(makeBox(Math.min(width - 2, 26), 1.35, 0.14, new THREE.MeshStandardMaterial({ map: bTex }), 0, 0.8, -0.25, false, false));
    }

    group.add(sg);
  }

  // Platea Norte (con techo y cabinas), Popular Sur, Cabecera Oeste, Cabecera Este
  addStand(66, 9, 0, -26, Math.PI, true, 'CLUB ATLÉTICO SAN MIGUEL');
  addStand(66, 8, 0, 26, 0, false, 'EL TRUENO VERDE');
  addStand(42, 7, -40, 0, -Math.PI / 2, false, 'SAN MIGUEL');
  addStand(42, 7, 40, 0, Math.PI / 2, false, null);

  // 4. Tablero electrónico en la Cabecera Este (actualizable en vivo)
  const scoreMat = new THREE.MeshStandardMaterial({
    map: createBannerTex('SAN MIGUEL  0 - 0  VISITANTE', 'ESTADIO MALVINAS ARGENTINAS', '#0b1120', '#4ade80', '#22c55e'),
    emissive: 0xffffff,
    emissiveIntensity: 0.35
  });
  scoreMat.emissiveMap = scoreMat.map;
  const scoreBoardMesh = makeBox(12, 3.2, 0.4, scoreMat, 45.5, 9.5, 0, false, false);
  scoreBoardMesh.rotation.y = -Math.PI / 2;
  group.add(scoreBoardMesh);

  function updateScoreboard(home, away) {
    const tex = createBannerTex(`SAN MIGUEL  ${home} - ${away}  VISITANTE`, 'ESTADIO MALVINAS ARGENTINAS', '#0b1120', '#4ade80', '#22c55e');
    scoreMat.map.dispose();
    scoreMat.map = tex;
    scoreMat.emissiveMap = tex;
    scoreMat.needsUpdate = true;
  }

  // 5. 4 Torres de iluminación en las esquinas
  [[-38, -26], [38, -26], [-38, 26], [38, 26]].forEach(([tx, tz]) => {
    group.add(makeBox(0.65, 22, 0.65, metalMat, tx, 11, tz));
    const head = makeBox(3.8, 2.2, 0.5, metalMat, tx, 22.4, tz);
    head.lookAt(wx, 0, wz);
    group.add(head);
    const bulbs = makeBox(3.4, 1.8, 0.58, floodBulbMat, tx, 22.4, tz, false, false);
    bulbs.lookAt(wx, 0, wz);
    group.add(bulbs);
  });

  // 1 sola luz central de estadio para la noche (liviano en GPU)
  const stadiumLight = new THREE.PointLight(0xe0f2fe, 0, 85, 1.2);
  stadiumLight.position.set(0, 20, 0);
  group.add(stadiumLight);

  scene.add(group);

  const c = Math.abs(Math.cos(rotY));
  const s = Math.abs(Math.sin(rotY));
  const hw = (ESTADIO_CASM_DEFAULT.w * c + ESTADIO_CASM_DEFAULT.d * s) / 2;
  const hd = (ESTADIO_CASM_DEFAULT.w * s + ESTADIO_CASM_DEFAULT.d * c) / 2;
  buildings.push({ x: wx, z: wz, w: hw * 2, d: hd * 2, isHome: false, label: 'Estadio C.A.S.M.' });

  const match = new FootballMatch(
    group,
    { wx, wz, rotY, ball, updateScoreboard },
    (teamName, h, a) => {
      if (world.onFootballGoal) world.onFootballGoal(teamName, h, a);
    }
  );
  world.footballMatch = match;

  return {
    match,
    update(isNight, dt = 0.016, player = null) {
      floodBulbMat.emissiveIntensity = isNight ? 2.4 : 0.2;
      stadiumLight.intensity = isNight ? 45 : 0;
      match.update(dt, player);
    }
  };
}
