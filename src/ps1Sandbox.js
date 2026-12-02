import * as THREE from 'three';

function makePixelTex(w, h, drawFn, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

function makeSignTex(title, sub, bg, fg, border = null) {
  return makePixelTex(256, 64, (ctx, w, h) => {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    if (border) { ctx.strokeStyle = border; ctx.lineWidth = 4; ctx.strokeRect(3, 3, w - 6, h - 6); }
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (sub) {
      ctx.font = 'bold 20px monospace'; ctx.fillText(title, w / 2, 22);
      ctx.font = 'bold 12px monospace'; ctx.fillText(sub, w / 2, 46);
    } else {
      ctx.font = 'bold 22px monospace'; ctx.fillText(title, w / 2, h / 2);
    }
  });
}

function createRoundedRectShape(w, d, r) {
  const s = new THREE.Shape();
  const hw = w / 2, hd = d / 2;
  const rad = Math.min(r, hw * 0.4, hd * 0.4);
  s.moveTo(-hw + rad, -hd);
  s.lineTo(hw - rad, -hd);
  s.quadraticCurveTo(hw, -hd, hw, -hd + rad);
  s.lineTo(hw, hd - rad);
  s.quadraticCurveTo(hw, hd, hw - rad, hd);
  s.lineTo(-hw + rad, hd);
  s.quadraticCurveTo(-hw, hd, -hw, hd - rad);
  s.lineTo(-hw, -hd + rad);
  s.quadraticCurveTo(-hw, -hd, -hw + rad, -hd);
  return s;
}

export function startPS1Sandbox() {
  document.body.innerHTML = '';
  document.body.style.cssText = 'margin:0; padding:0; overflow:hidden; background:#0a0d14; font-family:monospace;';

  const container = document.createElement('div');
  container.style.cssText = 'position:fixed; inset:0; width:100vw; height:100vh;';
  document.body.appendChild(container);

  const state = {
    pixelated: true,
    vertexSnap: true,
    timeMode: 'sunny', // 'sunny' | 'cloudy' | 'sunset' | 'night'
    rain: false,
    showColliders: false,
    fogDensity: 0.005
  };

  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.domElement.style.cssText = 'width:100%; height:100%; display:block; image-rendering:pixelated;';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const fog = new THREE.FogExp2(0x9fb2c0, state.fogDensity);
  scene.fog = fog;
  scene.background = new THREE.Color(0x9fb2c0);

  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.15, 200);

  function applyResolution() {
    const scale = state.pixelated ? 3 : 1;
    const rw = Math.max(320, Math.floor(window.innerWidth / scale));
    const rh = Math.max(180, Math.floor(window.innerHeight / scale));
    renderer.setPixelRatio(1);
    renderer.setSize(rw, rh, false);
    renderer.domElement.style.imageRendering = state.pixelated ? 'pixelated' : 'auto';
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }
  applyResolution();
  window.addEventListener('resize', applyResolution);

  const snapUniform = { value: 1.0 };
  function makePS1Mat(params) {
    const mat = new THREE.MeshLambertMaterial(params);
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uSnap = snapUniform;
      shader.vertexShader = 'uniform float uSnap;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        if (uSnap > 0.5) {
          vec4 snapped = gl_Position;
          snapped.xyz = gl_Position.xyz / gl_Position.w;
          vec2 grid = vec2(160.0, 120.0);
          snapped.xy = floor(grid * snapped.xy + 0.5) / grid;
          snapped.xyz *= gl_Position.w;
          gl_Position = snapped;
        }`
      );
    };
    return mat;
  }

  // Luces principales
  const hemiLight = new THREE.HemisphereLight(0xcbd5e1, 0x334155, 0.85);
  scene.add(hemiLight);
  const sunLight = new THREE.DirectionalLight(0xfff5e0, 1.15);
  sunLight.position.set(35, 55, 25);
  scene.add(sunLight);

  // =========================================================================
  // TEXTURAS PIXELADAS 128x128 (NearestFilter)
  // =========================================================================
  const asphaltTex = makePixelTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#25282e'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#1c1f24' : '#31353d';
      ctx.fillRect((i * 37) % w, (i * 53) % h, 2, 2);
    }
  }, 10, 10);

  const sidewalkTex = makePixelTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#858a90'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#5a5f66'; ctx.lineWidth = 2;
    for (let x = 0; x <= w; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y <= h; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = 'rgba(20,20,22,0.14)';
      ctx.fillRect((i * 29) % w, (i * 41) % h, 3, 3);
    }
  }, 10, 8);

  const texCream = makePixelTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#dcd3c0'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 320; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(90,80,65,0.10)' : 'rgba(255,255,255,0.10)';
      ctx.fillRect((i * 23) % w, (i * 41) % h, 4, 4);
    }
    ctx.fillStyle = '#8c8375'; ctx.fillRect(0, h - 16, w, 16);
  }, 2, 2);

  const texBrick = makePixelTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#9b533f'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) {
      ctx.fillStyle = '#6c392b'; ctx.fillRect(0, y, w, 1);
      for (let x = (y % 16 === 0 ? 0 : 8); x < w; x += 16) ctx.fillRect(x, y, 1, 8);
    }
    ctx.fillStyle = 'rgba(20,16,14,0.28)'; ctx.fillRect(0, h - 18, w, 18);
  }, 2, 2);

  const texGreenHouse = makePixelTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#3f5e4d'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 280; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(15,28,22,0.14)' : 'rgba(255,255,255,0.06)';
      ctx.fillRect((i * 19) % w, (i * 43) % h, 4, 4);
    }
    ctx.fillStyle = '#2b3e33'; ctx.fillRect(0, h - 18, w, 18);
  }, 2, 2);

  const texTerracotta = makePixelTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#b96e4b'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(80,35,20,0.12)' : 'rgba(255,220,190,0.08)';
      ctx.fillRect((i * 29) % w, (i * 37) % h, 4, 4);
    }
    ctx.fillStyle = '#5e4338'; ctx.fillRect(0, h - 16, w, 16);
  }, 2, 2);

  const texSlate = makePixelTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#64748b'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) { ctx.fillStyle = 'rgba(15,23,42,0.16)'; ctx.fillRect(0, y, w, 2); }
    ctx.fillStyle = '#334155'; ctx.fillRect(0, h - 16, w, 16);
  }, 2, 2);

  const texRocioBlue = makePixelTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#1d4ed8'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 220; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(10,20,60,0.14)' : 'rgba(255,255,255,0.07)';
      ctx.fillRect((i * 31) % w, (i * 47) % h, 4, 4);
    }
    ctx.fillStyle = '#dc2626'; ctx.fillRect(0, h - 14, w, 14);
  }, 2, 2);

  const texFoliage = makePixelTex(64, 64, (ctx, w, h) => {
    ctx.fillStyle = '#2d5a27'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#3e7a36' : (i % 3 === 1 ? '#1e3f1b' : '#4a8b3f');
      ctx.fillRect((i * 17) % w, (i * 29) % h, 4, 4);
    }
  });

  // =========================================================================
  // CUADRA REAL: ROSETTI (z=0), VICENTE LÓPEZ (z=76), ROCA (x=-46), ESPAÑA (x=46)
  // =========================================================================
  const X_ROCA = -46, X_ESPANA = 46, Z_ROSETTI = 0, Z_VLOPEZ = 76;
  const ROAD_W = 10;

  const asphaltMat = makePS1Mat({ map: asphaltTex });
  const asphaltFloor = new THREE.Mesh(new THREE.PlaneGeometry(170, 160), asphaltMat);
  asphaltFloor.rotation.x = -Math.PI / 2;
  asphaltFloor.position.set(0, 0, 38);
  scene.add(asphaltFloor);

  // Líneas viales y sendas peatonales en las 4 esquinas
  const dashMat = makePS1Mat({ color: 0xc8c2a8 });
  for (let x = X_ROCA + 9; x <= X_ESPANA - 9; x += 8) {
    for (const rz of [Z_ROSETTI, Z_VLOPEZ]) {
      const d = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.22), dashMat);
      d.rotation.x = -Math.PI / 2; d.position.set(x, 0.02, rz); scene.add(d);
    }
  }
  for (let z = Z_ROSETTI + 9; z <= Z_VLOPEZ - 9; z += 8) {
    for (const rx of [X_ROCA, X_ESPANA]) {
      const d = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 3.4), dashMat);
      d.rotation.x = -Math.PI / 2; d.position.set(rx, 0.02, z); scene.add(d);
    }
  }
  // Sendas peatonales en las 4 esquinas
  [
    [X_ROCA + 6.5, Z_ROSETTI, true], [X_ESPANA - 6.5, Z_ROSETTI, true],
    [X_ROCA + 6.5, Z_VLOPEZ, true], [X_ESPANA - 6.5, Z_VLOPEZ, true],
    [X_ROCA, Z_ROSETTI + 6.5, false], [X_ESPANA, Z_ROSETTI + 6.5, false],
    [X_ROCA, Z_VLOPEZ - 6.5, false], [X_ESPANA, Z_VLOPEZ - 6.5, false]
  ].forEach(([cx, cz, vertical]) => {
    for (let s = -3.2; s <= 3.2; s += 1.25) {
      const st = new THREE.Mesh(new THREE.PlaneGeometry(vertical ? 2.4 : 0.65, vertical ? 0.65 : 2.4), dashMat);
      st.rotation.x = -Math.PI / 2;
      st.position.set(vertical ? cx : cx + s, 0.025, vertical ? cz + s : cz);
      scene.add(st);
    }
  });

  // Manzana central elevada (0.18m) con cordón gris pintado y esquinas redondeadas!
  const blockW = (X_ESPANA - ROAD_W / 2) - (X_ROCA + ROAD_W / 2); // 82m
  const blockD = (Z_VLOPEZ - ROAD_W / 2) - (Z_ROSETTI + ROAD_W / 2); // 66m
  const blockCX = 0, blockCZ = (Z_ROSETTI + Z_VLOPEZ) / 2;

  const curbMat = makePS1Mat({ color: 0x565d68 });
  const swMat = makePS1Mat({ map: sidewalkTex });
  const outerGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(blockW, blockD, 2.2), { depth: 0.18, bevelEnabled: false });
  outerGeo.rotateX(-Math.PI / 2);
  const outerSlab = new THREE.Mesh(outerGeo, curbMat);
  outerSlab.position.set(blockCX, 0, blockCZ);
  scene.add(outerSlab);

  const innerGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(blockW - 0.56, blockD - 0.56, 1.95), { depth: 0.188, bevelEnabled: false });
  innerGeo.rotateX(-Math.PI / 2);
  const innerSlab = new THREE.Mesh(innerGeo, swMat);
  innerSlab.position.set(blockCX, 0, blockCZ);
  scene.add(innerSlab);

  // 22 Postes de luz (manzana + veredas de enfrente) con pool dinámico de 8 PointLights (60 FPS!)
  const lampNodes = [];
  const bulbMats = [];
  const poleMat = makePS1Mat({ color: 0x2d3748 });
  [
    // Manzana central
    [-39, 7, 1, 0], [-20, 7, 0, 1], [0, 7, 0, 1], [20, 7, 0, 1], [39, 7, -1, 0],
    [-39, 24, 1, 0], [-39, 40, 1, 0], [-39, 56, 1, 0],
    [39, 24, -1, 0], [39, 40, -1, 0], [39, 56, -1, 0],
    [-39, 69, 1, 0], [-20, 69, 0, -1], [0, 69, 0, -1], [20, 69, 0, -1], [39, 69, -1, 0],
    // Veredas de enfrente (Catedral, Club Zone, Viejo Lobo, Torre, Estadio)
    [-16, -7, 0, -1], [16, -7, 0, -1],
    [53, 22, 1, 0], [53, 56, 1, 0],
    [-53, 38, -1, 0], [0, 83, 0, 1]
  ].forEach(([lx, lz, dx, dz]) => {
    const pg = new THREE.Group();
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 6.2, 6), poleMat);
    p.position.y = 3.1; pg.add(p);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(dx !== 0 ? 1.6 : 0.12, 0.12, dz !== 0 ? 1.6 : 0.12), poleMat);
    arm.position.set(-dx * 0.75, 6.1, -dz * 0.75); pg.add(arm);
    const bMat = new THREE.MeshBasicMaterial({ color: 0xffb347 });
    bulbMats.push(bMat);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.25), bMat);
    b.position.set(-dx * 1.45, 6.0, -dz * 1.45); pg.add(b);
    pg.position.set(lx, 0.18, lz);
    scene.add(pg);
    lampNodes.push({ x: lx - dx * 1.45, y: 5.7, z: lz - dz * 1.45 });
  });

  const lampLights = [];
  for (let i = 0; i < 8; i++) {
    const pt = new THREE.PointLight(0xff9f38, 0, 26, 1.55);
    scene.add(pt);
    lampLights.push(pt);
  }
  let targetLampIntensity = 0;

  // Sol visible en modo Día Soleado
  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(7, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xfff7cc, fog: false })
  );
  sunDisc.position.set(65, 88, -75);
  scene.add(sunDisc);

  // Carteles negros municipales en las 4 esquinas
  function addCornerSign(x, z, text) {
    const tex = makeSignTex(text, null, '#111827', '#ffffff', '#e2e8f0');
    const sg = new THREE.Group();
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 5), poleMat);
    p.position.y = 1.6; sg.add(p);
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.45, 0.08), makePS1Mat({ map: tex }));
    board.position.y = 3.0; sg.add(board);
    sg.position.set(x, 0.18, z);
    scene.add(sg);
  }
  addCornerSign(-39, 9.5, 'ROSETTI / ROCA');
  addCornerSign(39, 9.5, 'ROSETTI / ESPAÑA');
  addCornerSign(-39, 66.5, 'V. LÓPEZ / ROCA');
  addCornerSign(39, 66.5, 'V. LÓPEZ / ESPAÑA');

  // Árboles urbanos PS1 en las veredas
  const trunkMat = makePS1Mat({ color: 0x5c3d28 });
  const leafMat = makePS1Mat({ map: texFoliage });
  function addPS1Tree(x, z, isPalm = false) {
    const tg = new THREE.Group();
    if (isPalm) {
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 5.2, 6), trunkMat);
      tr.position.y = 2.6; tg.add(tr);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const frond = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 2.2), leafMat);
        frond.position.set(Math.sin(a) * 1.0, 5.1, Math.cos(a) * 1.0);
        frond.rotation.y = a; frond.rotation.x = 0.35;
        tg.add(frond);
      }
    } else {
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 2.5, 6), trunkMat);
      tr.position.y = 1.25; tg.add(tr);
      const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.55, 0), leafMat);
      c1.position.set(0, 3.4, 0); tg.add(c1);
      const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 0), leafMat);
      c2.position.set(0.7, 3.0, 0.4); tg.add(c2);
    }
    tg.position.set(x, 0.18, z);
    scene.add(tg);
  }
  [[-26, 7.2, true], [-12, 7.2, false], [16, 7.2, false], [-22, 68.8, false], [14, 68.8, false], [-39, 24, false], [-39, 52, false], [39, 25, false], [39, 54, false]].forEach(([x, z, p]) => addPS1Tree(x, z, p));

  // =========================================================================
  // EDIFICIOS Y CASAS VARIADAS ADAPTADAS DEL JUEGO PRINCIPAL AL ESTILO PS1
  // =========================================================================
  const bldgBoxes = [];
  const bldgHelpers = [];
  const nightGlowMats = [];
  const winMatDark = makePS1Mat({ color: 0x16202e });
  const winMatLit = new THREE.MeshLambertMaterial({ color: 0x263242, emissive: 0xffc864, emissiveIntensity: 0.0 });
  nightGlowMats.push(winMatLit);
  const doorMat = makePS1Mat({ color: 0x3b2416 });
  const roofTerracotta = makePS1Mat({ color: 0x7c3828 });
  const roofGrey = makePS1Mat({ color: 0x475569 });
  const whiteTrim = makePS1Mat({ color: 0xd8dce0 });
  const darkMetal = makePS1Mat({ color: 0x1e293b });

  function registerBuilding(g) {
    scene.add(g);
    const box = new THREE.Box3().setFromObject(g);
    bldgBoxes.push(box);
    const helper = new THREE.Box3Helper(box, 0xef4444);
    helper.visible = state.showColliders;
    scene.add(helper);
    bldgHelpers.push(helper);
  }

  // Casa detallada del juego principal adaptada a PS1 (con variedades: 2 pisos/balcón, chalet, toldo, tanque de agua, A/C)
  function addAdaptedHouse(cx, cz, w, d, rotY, variant) {
    const g = new THREE.Group();
    const isTwoStory = variant === 'rosetti1819' || variant === 'slate2' || variant === 'cream2';
    const h = isTwoStory ? 6.4 : 3.8;
    const texMap = {
      rosetti1819: texCream,
      cream2: texCream,
      brick: texBrick,
      green: texGreenHouse,
      terracotta: texTerracotta,
      slate2: texSlate
    };
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), makePS1Mat({ map: texMap[variant] || texCream }));
    body.position.y = h / 2;
    g.add(body);

    // Techo a dos aguas para chalet/brick o losa + tanque de agua
    if (variant === 'terracotta' || variant === 'green') {
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.68, 2.0, 4), roofTerracotta);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = h + 1.0;
      g.add(roof);
    } else {
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.35, d + 0.3), roofGrey);
      parapet.position.y = h + 0.15;
      g.add(parapet);
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 1.1, 7), makePS1Mat({ color: 0x94a3b8 }));
      tank.position.set(-w * 0.22, h + 0.8, -d * 0.18);
      g.add(tank);
    }

    // Puerta real 2.2m
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.2, 0.16), doorMat);
    door.position.set(0, 1.1, d / 2 + 0.05);
    g.add(door);

    // Ventanas con marco blanco + balcón en 2 pisos o toldo rojo/blanco
    for (const wx of [-w * 0.28, w * 0.28]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.4, 0.12), whiteTrim);
      frame.position.set(wx, 1.85, d / 2 + 0.04);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(1.28, 1.18, 0.16), variant === 'brick' ? winMatDark : winMatLit);
      glass.position.set(wx, 1.85, d / 2 + 0.05);
      g.add(frame, glass);

      if (isTwoStory) {
        const f2 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.45, 0.12), whiteTrim);
        f2.position.set(wx, 4.5, d / 2 + 0.04);
        const g2 = new THREE.Mesh(new THREE.BoxGeometry(1.28, 1.22, 0.16), winMatLit);
        g2.position.set(wx, 4.5, d / 2 + 0.05);
        g.add(f2, g2);
      }
    }

    if (isTwoStory) {
      // Balcón con baranda
      const slab = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.18, 1.0), whiteTrim);
      slab.position.set(0, 3.25, d / 2 + 0.5);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.8, 0.08), darkMetal);
      rail.position.set(0, 3.7, d / 2 + 0.96);
      g.add(slab, rail);
    } else if (variant === 'terracotta' || variant === 'brick') {
      // Toldo rayado rojo/blanco
      const awn = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.18, 1.0), makePS1Mat({ color: 0xb91c1c }));
      awn.position.set(w * 0.28, 2.75, d / 2 + 0.45);
      awn.rotation.x = 0.28;
      g.add(awn);
    }

    // Maceteros con flores pixeladas bajo las ventanas de planta baja + zócalo de piedra
    for (const wx of [-w * 0.28, w * 0.28]) {
      const planter = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.24, 0.26), makePS1Mat({ color: 0x7c3828 }));
      planter.position.set(wx, 1.05, d / 2 + 0.16);
      const bush = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.2, 0.2), leafMat);
      bush.position.set(wx, 1.24, d / 2 + 0.16);
      g.add(planter, bush);
    }
    // Alero chiquito sobre la puerta + escalón de entrada
    const porch = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.14, 0.65), roofGrey);
    porch.position.set(0, 2.32, d / 2 + 0.32);
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.45), whiteTrim);
    step.position.set(0, 0.06, d / 2 + 0.22);
    g.add(porch, step);

    // Aire acondicionado split
    const ac = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.5, 0.35), whiteTrim);
    ac.position.set(w * 0.34, isTwoStory ? 5.0 : 2.7, d / 2 + 0.18);
    g.add(ac);

    g.position.set(cx, 0.18, cz);
    g.rotation.y = rotY;
    registerBuilding(g);
  }

  // Negocio 1: ROCÍO CARNICERÍA & GRANJA (EXTERIOR + INTERIOR CAMINABLE PS1!)
  function addRocioPS1(cx, cz, rotY) {
    const g = new THREE.Group();
    const w = 11.5, d = 10.2, h = 4.6;
    const blueMat = makePS1Mat({ map: texRocioBlue });
    const whiteInt = makePS1Mat({ color: 0xe5e7eb });
    const tileTex = makePixelTex(64, 64, (ctx) => {
      ctx.fillStyle = '#d1d5db'; ctx.fillRect(0, 0, 64, 64);
      ctx.strokeStyle = '#9ca3af'; ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, 30, 30); ctx.strokeRect(33, 33, 30, 30);
    }, 5, 5);
    // Piso interior + techo + 3 paredes + fachada frontal con abertura caminable
    const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), makePS1Mat({ map: tileTex })); floor.position.y = 0.06; g.add(floor);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.3, d + 0.3), roofGrey); roof.position.y = h; g.add(roof);
    const backW = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.35), blueMat); backW.position.set(0, h / 2, -d / 2); g.add(backW);
    const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.35, h, d), blueMat); leftW.position.set(-w / 2, h / 2, 0); g.add(leftW);
    const rightW = new THREE.Mesh(new THREE.BoxGeometry(0.35, h, d), blueMat); rightW.position.set(w / 2, h / 2, 0); g.add(rightW);
    // Fachada frontal con puerta abierta (x: +1.4 a +3.4 libre para entrar!)
    const frontL = new THREE.Mesh(new THREE.BoxGeometry(7.2, h, 0.35), blueMat); frontL.position.set(-2.15, h / 2, d / 2); g.add(frontL);
    const frontR = new THREE.Mesh(new THREE.BoxGeometry(2.3, h, 0.35), blueMat); frontR.position.set(4.6, h / 2, d / 2); g.add(frontR);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 0.35), blueMat); lintel.position.set(2.4, 3.5, d / 2); g.add(lintel);
    // Vidriera naranja/roja
    const trim = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.4, 0.18), makePS1Mat({ color: 0xea580c })); trim.position.set(-2.2, 1.5, d / 2 + 0.16); g.add(trim);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.0, 0.22), winMatLit); glass.position.set(-2.2, 1.5, d / 2 + 0.18); g.add(glass);
    // Cartel exterior ROCÍO CARNICERÍA & GRANJA
    const signMat = new THREE.MeshLambertMaterial({
      map: makeSignTex('ROCÍO', 'CARNICERÍA & GRANJA', '#dc2626', '#ffffff', '#facc15'),
      emissive: 0xffd27d, emissiveIntensity: 0.15
    });
    nightGlowMats.push(signMat);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.3, 0.22), signMat); sign.position.set(0, 3.7, d / 2 + 0.24); g.add(sign);

    // INTERIOR DE ROCÍO: Mostrador refrigerado + cortes + pizarra de precios + bolsas de carbón + luz interior
    const counter = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.05, 1.3), whiteInt); counter.position.set(-1.5, 0.55, -1.2); g.add(counter);
    const glassTop = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.45, 0.9), makePS1Mat({ color: 0xbae6fd })); glassTop.position.set(-1.5, 1.28, -1.0); g.add(glassTop);
    // Cortes de carne rojos/rosados en bandeja
    [-3.6, -2.2, -0.8, 0.6].forEach((mx) => {
      const meat = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.16, 0.55), makePS1Mat({ color: 0xb91c1c }));
      meat.position.set(mx, 1.15, -1.1); g.add(meat);
    });
    // Pizarra de ofertas adentro
    const priceBoard = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 1.4, 0.12),
      makePS1Mat({ map: makeSignTex('ASADO $8900 · POLLO $3200', 'VACÍO · MILANESAS · HUEVOS', '#111827', '#fde047', '#dc2626') })
    );
    priceBoard.position.set(-1.2, 2.8, -d / 2 + 0.25); g.add(priceBoard);
    // Bolsas de carbón
    for (let c = 0; c < 3; c++) {
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.7, 0.4), makePS1Mat({ color: 0x78350f }));
      bag.position.set(-4.5 + c * 0.65, 0.4, 2.8); g.add(bag);
    }
    const intLight = new THREE.PointLight(0xfff7ed, 10, 12, 1.5); intLight.position.set(0, 3.8, 0); g.add(intLight);

    g.position.set(cx, 0.18, cz);
    g.rotation.y = rotY;
    scene.add(g); // Sin collider bloqueante en la puerta para poder entrar caminando!
  }

  // Negocio 2: CENTRAL DE SABORES (adaptada a PS1!)
  function addCentralSaboresPS1(cx, cz, rotY) {
    const g = new THREE.Group();
    const w = 12.2, d = 10.0;
    const pb = new THREE.Mesh(new THREE.BoxGeometry(w, 3.6, d), makePS1Mat({ color: 0x6b6058 }));
    pb.position.y = 1.8; g.add(pb);
    const pa = new THREE.Mesh(new THREE.BoxGeometry(w - 0.3, 3.0, d - 0.5), makePS1Mat({ map: texBrick }));
    pa.position.set(0, 5.1, -0.2); g.add(pa);
    const win = new THREE.Mesh(new THREE.BoxGeometry(7.4, 2.5, 0.18), winMatLit);
    win.position.set(-1.4, 1.35, d / 2 + 0.05); g.add(win);
    // Marquesina negra con cartel CENTRAL de sabores
    const marq = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 1.25, 1.3), makePS1Mat({ color: 0x16181d }));
    marq.position.set(0, 3.45, d / 2 + 0.55); g.add(marq);
    const csMat = new THREE.MeshLambertMaterial({
      map: makeSignTex('CENTRAL de sabores', 'PANADERÍA · CAFETERÍA', '#16181d', '#ffffff', '#dc2626'),
      emissive: 0xffffff, emissiveIntensity: 0.15
    });
    nightGlowMats.push(csMat);
    const csSign = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 1.15, 0.12), csMat);
    csSign.position.set(0, 3.45, d / 2 + 1.22); g.add(csSign);
    // Balcón planta alta
    const balc = new THREE.Mesh(new THREE.BoxGeometry(w, 0.25, 0.9), whiteTrim);
    balc.position.set(0, 4.15, d / 2 + 0.1); g.add(balc);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, 0.75, 0.08), darkMetal);
    rail.position.set(0, 4.65, d / 2 + 0.52); g.add(rail);

    g.position.set(cx, 0.18, cz);
    g.rotation.y = rotY;
    registerBuilding(g);
  }

  // Poblar la cuadra entera (Rosetti, España, Roca, Vicente López) con TODAS las variantes!
  // Frente Rosetti (Norte, mirando -Z)
  addAdaptedHouse(-28, 14.8, 10.5, 9.8, Math.PI, 'green');
  addAdaptedHouse(-15, 14.8, 10.5, 9.8, Math.PI, 'brick');
  addAdaptedHouse(0, 14.8, 12.2, 10.2, Math.PI, 'rosetti1819'); // Tu Casa!
  addAdaptedHouse(15, 14.8, 10.5, 9.8, Math.PI, 'terracotta');
  addRocioPS1(29.5, 14.8, Math.PI); // Rocío Carnicería esquina Rosetti & España!

  // Frente España (Este, mirando +X)
  addCentralSaboresPS1(31.2, 31, Math.PI / 2); // Central de Sabores sobre España!
  addAdaptedHouse(31.2, 46, 10.8, 9.8, Math.PI / 2, 'slate2');

  // Frente Vicente López (Sur, mirando +Z)
  addAdaptedHouse(-28, 61.2, 10.5, 9.8, 0, 'cream2');
  addAdaptedHouse(-14, 61.2, 10.5, 9.8, 0, 'terracotta');
  addAdaptedHouse(0, 61.2, 10.8, 9.8, 0, 'brick');
  addAdaptedHouse(14, 61.2, 10.5, 9.8, 0, 'green');
  addAdaptedHouse(28, 61.2, 10.5, 9.8, 0, 'slate2');

  // Frente Julio A. Roca (Oeste, mirando -X)
  addAdaptedHouse(-31.2, 31, 10.8, 9.8, -Math.PI / 2, 'cream2');
  addAdaptedHouse(-31.2, 46, 10.8, 9.8, -Math.PI / 2, 'terracotta');

  // =========================================================================
  // NUEVOS ASSETS PS1 ALREDEDOR DE LA CUADRA:
  // 1) CLUB ZONE & THE CLUB  2) VIEJO LOBO  3) TORRE 5 PISOS  4) ESTADIO C.A.S.M.
  // =========================================================================

  // 1) CLUB ZONE & THE CLUB (cruzando Calle España al este, mirando al Oeste -X)
  function addClubZonePS1(cx, cz, rotY) {
    const g = new THREE.Group();
    const blackMat = makePS1Mat({ color: 0x16171a });
    const redMat = makePS1Mat({ color: 0xc82323 });
    const violetGlow = new THREE.MeshLambertMaterial({ color: 0x1e1b4b, emissive: 0xc026d3, emissiveIntensity: 0.15 });
    const cyanGlow = new THREE.MeshLambertMaterial({ color: 0x082f49, emissive: 0x38bdf8, emissiveIntensity: 0.15 });
    nightGlowMats.push(violetGlow, cyanGlow);

    // Anexo rojo + cuerpo negro gigante + The Club
    const annex = new THREE.Mesh(new THREE.BoxGeometry(8, 4.0, 9.5), redMat); annex.position.set(-11, 2.0, 0); g.add(annex);
    const main = new THREE.Mesh(new THREE.BoxGeometry(13, 6.0, 10.5), blackMat); main.position.set(0, 3.0, 0); g.add(main);
    const tc = new THREE.Mesh(new THREE.BoxGeometry(8, 5.2, 9.5), blackMat); tc.position.set(10.5, 2.6, 0); g.add(tc);
    // Portal blanco THE CLUB
    const portal = new THREE.Mesh(new THREE.BoxGeometry(3.4, 4.4, 1.2), whiteTrim); portal.position.set(10.5, 2.2, 5.1); g.add(portal);
    const tcDoor = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.4, 0.2), cyanGlow); tcDoor.position.set(10.5, 1.2, 5.72); g.add(tcDoor);
    // Cartel gigante clubzone
    const czSignMat = new THREE.MeshLambertMaterial({
      map: makeSignTex('clubzone', 'THE CLUB · SAN MIGUEL', '#111214', '#f8fafc', '#d1d5db'),
      emissive: 0xffffff, emissiveIntensity: 0.2
    });
    nightGlowMats.push(czSignMat);
    const czSign = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.35, 0.2), czSignMat); czSign.position.set(0, 4.6, 5.32); g.add(czSign);
    // 4 puertas iluminadas violeta/cyan
    [-4.2, -1.4, 1.4, 4.2].forEach((dx, i) => {
      const dr = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.35, 0.2), i % 2 === 0 ? violetGlow : cyanGlow);
      dr.position.set(dx, 1.18, 5.3); g.add(dr);
    });
    g.position.set(cx, 0.18, cz); g.rotation.y = rotY;
    registerBuilding(g);
  }
  addClubZonePS1(61, 22, -Math.PI / 2);

  // 2) VIEJO LOBO DISCO BAR (cruzando Calle España al este, mirando al Oeste -X)
  function addViejoLoboPS1(cx, cz, rotY) {
    const g = new THREE.Group();
    const stoneTex = makePixelTex(128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#5a473a'; ctx.fillRect(0, 0, w, h);
      const tones = ['#7c6452', '#685343', '#8c7461', '#9c8570'];
      for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 24) {
        ctx.fillStyle = tones[((x + y) / 8) % tones.length];
        ctx.fillRect(x + 1, y + 1, 22, 14);
      }
    }, 2, 2);
    const stoneMat = makePS1Mat({ map: stoneTex });
    const greyMat = makePS1Mat({ color: 0x525860 });
    const orangeGlow = new THREE.MeshLambertMaterial({ color: 0x1f1418, emissive: 0xff7b29, emissiveIntensity: 0.15 });
    nightGlowMats.push(orangeGlow);

    const b1 = new THREE.Mesh(new THREE.BoxGeometry(4.4, 4.4, 9.2), stoneMat); b1.position.set(-6.5, 2.2, 0); g.add(b1);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(13.0, 4.1, 9.0), greyMat); b2.position.set(2.2, 2.05, 0); g.add(b2);
    // Toldo negro curvo + puerta iluminada
    const canopy = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 2.0, 10, 1, true, -Math.PI / 2, Math.PI), darkMetal);
    canopy.rotation.x = Math.PI / 2; canopy.position.set(-6.5, 2.75, 5.4); g.add(canopy);
    const door = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.5, 0.2), orangeGlow); door.position.set(-6.5, 1.25, 4.65); g.add(door);
    // Cartel dorado Viejo Lobo
    const vlMat = new THREE.MeshLambertMaterial({
      map: makeSignTex('Viejo Lobo', 'DISCO BAR', '#2c3138', '#fde68a', '#d4af37'),
      emissive: 0xfde68a, emissiveIntensity: 0.2
    });
    nightGlowMats.push(vlMat);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.95, 0.18), vlMat); sign.position.set(-6.5, 4.85, 4.7); g.add(sign);
    // Ventanas cálidas
    [-1.2, 2.2, 5.6].forEach((wx) => {
      const wn = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.25, 0.18), orangeGlow); wn.position.set(wx, 1.8, 4.55); g.add(wn);
    });
    g.position.set(cx, 0.18, cz); g.rotation.y = rotY;
    registerBuilding(g);
  }
  addViejoLoboPS1(61, 56, -Math.PI / 2);

  // 3) EDIFICIO ALTO DE DEPARTAMENTOS (5 pisos, cruzando Julio A. Roca al oeste, mirando al Este +X)
  function addTallTowerPS1(cx, cz, rotY) {
    const g = new THREE.Group();
    const w = 14, d = 12, h = 16.5;
    const towerBody = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), makePS1Mat({ map: texCream }));
    towerBody.position.y = h / 2; g.add(towerBody);
    // Hall vidriado planta baja
    const hall = new THREE.Mesh(new THREE.BoxGeometry(6.5, 2.8, 0.2), winMatLit);
    hall.position.set(0, 1.4, d / 2 + 0.06); g.add(hall);
    // 4 pisos superiores con balcones y ventanales
    for (let fl = 1; fl <= 4; fl++) {
      const y = fl * 3.2;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(w - 1.2, 0.22, 1.15), roofGrey);
      slab.position.set(0, y, d / 2 + 0.55); g.add(slab);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(w - 1.4, 0.85, 0.08), darkMetal);
      rail.position.set(0, y + 0.52, d / 2 + 1.08); g.add(rail);
      for (const wx of [-4.2, 0, 4.2]) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.8, 0.16), (fl + wx) % 2 === 0 ? winMatLit : winMatDark);
        win.position.set(wx, y + 1.15, d / 2 + 0.06); g.add(win);
      }
    }
    // Azotea con sala de máquinas + tanque + antena
    const penthouse = new THREE.Mesh(new THREE.BoxGeometry(5, 2.4, 4.5), roofGrey);
    penthouse.position.set(-2, h + 1.2, -1); g.add(penthouse);
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 4.5, 5), darkMetal);
    antenna.position.set(-2, h + 4.4, -1); g.add(antenna);

    g.position.set(cx, 0.18, cz); g.rotation.y = rotY;
    registerBuilding(g);
  }
  addTallTowerPS1(-61, 38, Math.PI / 2);

  // 4) ESTADIO MALVINAS ARGENTINAS (C.A. SAN MIGUEL) adaptado a PS1 (cruzando Vicente López al sur!)
  function addEstadioPS1(cx, cz) {
    const g = new THREE.Group();
    const pitchTex = makePixelTex(256, 160, (ctx, w, h) => {
      for (let i = 0; i < 12; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#1e7a34' : '#248f3d';
        ctx.fillRect(i * (w / 12), 0, w / 12 + 1, h);
      }
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
      ctx.strokeRect(12, 10, w - 24, h - 20);
      ctx.beginPath(); ctx.moveTo(w / 2, 10); ctx.lineTo(w / 2, h - 10); ctx.stroke();
      ctx.beginPath(); ctx.arc(w / 2, h / 2, 22, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeRect(12, h / 2 - 34, 34, 68);
      ctx.strokeRect(w - 46, h / 2 - 34, 34, 68);
    });
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(60, 38), makePS1Mat({ map: pitchTex }));
    pitch.rotation.x = -Math.PI / 2; pitch.position.y = 0.22; g.add(pitch);

    const casmGreen = makePS1Mat({ color: 0x15803d });
    const concreteMat = makePS1Mat({ color: 0x9ca3af });
    // Tribunas Norte y Sur escalonadas
    [-21, 21].forEach((tz) => {
      const dir = tz < 0 ? -1 : 1;
      for (let r = 0; r < 6; r++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(56, 0.55, 0.9), r % 2 === 0 ? concreteMat : casmGreen);
        step.position.set(0, 1.2 + r * 0.55, tz + dir * (r * 0.85));
        g.add(step);
      }
      const wall = new THREE.Mesh(new THREE.BoxGeometry(56, 5.2, 0.5), makePS1Mat({ color: 0x14532d }));
      wall.position.set(0, 2.6, tz + dir * 5.2); g.add(wall);
    });
    // Cartel C.A. SAN MIGUEL + Tablero electrónico 0 - 0
    const scoreMat = new THREE.MeshLambertMaterial({
      map: makeSignTex('SAN MIGUEL 0 - 0', 'ESTADIO MALVINAS ARGENTINAS', '#0b1120', '#4ade80', '#22c55e'),
      emissive: 0x4ade80, emissiveIntensity: 0.25
    });
    nightGlowMats.push(scoreMat);
    const board = new THREE.Mesh(new THREE.BoxGeometry(10, 2.8, 0.4), scoreMat);
    board.position.set(32, 7.5, 0); board.rotation.y = -Math.PI / 2; g.add(board);

    // 4 Torres de iluminación
    [[-30, -21], [30, -21], [-30, 21], [30, 21]].forEach(([tx, tz]) => {
      const tPole = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 18, 6), darkMetal);
      tPole.position.set(tx, 9, tz); g.add(tPole);
      const tHead = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.6, 0.6), new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
      tHead.position.set(tx, 18.2, tz); tHead.lookAt(cx, 0, cz); g.add(tHead);
    });

    g.position.set(cx, 0, cz);
    scene.add(g);
  }
  addEstadioPS1(0, 114);

  // 5) CATEDRAL SANTUARIO SAN MIGUEL ARCÁNGEL (EXTERIOR + INTERIOR CAMINABLE PS1 — cruzando Rosetti al norte!)
  function addCatedralPS1(cx, cz) {
    const g = new THREE.Group();
    const wallExt = makePS1Mat({ map: texCream });
    const trimMat = makePS1Mat({ color: 0xcbc0aa });
    const goldMat = makePS1Mat({ color: 0xd4af37 });
    const woodMat = makePS1Mat({ color: 0x5c361e });
    const roofMat = makePS1Mat({ color: 0x7a4236 });
    const checkerTex = makePixelTex(64, 64, (ctx) => {
      ctx.fillStyle = '#e5dfd2'; ctx.fillRect(0, 0, 64, 64);
      ctx.fillStyle = '#33363b'; ctx.fillRect(0, 0, 32, 32); ctx.fillRect(32, 32, 32, 32);
    }, 6, 10);
    const vitralTex = makePixelTex(64, 128, (ctx) => {
      const cols = ['#1d4ed8', '#f59e0b', '#dc2626', '#38bdf8'];
      for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) {
        ctx.fillStyle = cols[(r + c) % cols.length];
        ctx.fillRect(c * 16 + 1, r * 16 + 1, 14, 14);
      }
    });

    // Piso damero + alfombra roja + paredes laterales y trasera
    const fl = new THREE.Mesh(new THREE.BoxGeometry(18, 0.25, 30), makePS1Mat({ map: checkerTex })); fl.position.y = 0.125; g.add(fl);
    const carpet = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.04, 22), makePS1Mat({ color: 0x8b1e24 })); carpet.position.set(0, 0.27, 2); g.add(carpet);
    const wL = new THREE.Mesh(new THREE.BoxGeometry(0.7, 10.5, 30), wallExt); wL.position.set(-9, 5.25, 0); g.add(wL);
    const wR = new THREE.Mesh(new THREE.BoxGeometry(0.7, 10.5, 30), wallExt); wR.position.set(9, 5.25, 0); g.add(wR);
    const wB = new THREE.Mesh(new THREE.BoxGeometry(18.7, 11, 0.8), wallExt); wB.position.set(0, 5.5, -15); g.add(wB);
    // Fachada frontal (+Z) con gran portón abierto para entrar caminando!
    const fL = new THREE.Mesh(new THREE.BoxGeometry(6.5, 11.5, 0.9), wallExt); fL.position.set(-6, 5.75, 15); g.add(fL);
    const fR = new THREE.Mesh(new THREE.BoxGeometry(6.5, 11.5, 0.9), wallExt); fR.position.set(6, 5.75, 15); g.add(fR);
    const fTop = new THREE.Mesh(new THREE.BoxGeometry(6.2, 6.2, 0.9), wallExt); fTop.position.set(0, 8.6, 15); g.add(fTop);
    // Rosetón luminoso + frontón + techo
    const ros = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 1.0, 14), new THREE.MeshBasicMaterial({ map: vitralTex }));
    ros.rotation.x = Math.PI / 2; ros.position.set(0, 8.8, 15); g.add(ros);
    const ped = new THREE.Mesh(new THREE.ConeGeometry(6.8, 3.4, 3), trimMat);
    ped.rotation.y = Math.PI; ped.scale.set(1.25, 1, 0.22); ped.position.set(0, 13.5, 15); g.add(ped);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(19, 0.5, 30.5), roofMat); roof.position.set(0, 10.8, 0); g.add(roof);
    // Dos torres campanario con cruces doradas
    [-7.4, 7.4].forEach((tx) => {
      const tBody = new THREE.Mesh(new THREE.BoxGeometry(3.8, 15, 3.8), wallExt); tBody.position.set(tx, 7.5, 15.2); g.add(tBody);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(2.2, 4.8, 6), roofMat); spire.position.set(tx, 17.4, 15.2); g.add(spire);
      const crV = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.0, 0.18), goldMat); crV.position.set(tx, 20.6, 15.2); g.add(crV);
      const crH = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.18, 0.18), goldMat); crH.position.set(tx, 21.0, 15.2); g.add(crH);
    });
    // Interior: Vitrales, columnas, 6 filas de bancos y Altar Mayor dorado
    [-8.55, 8.55].forEach((wx) => {
      [-8, -2, 4, 10].forEach((wz) => {
        const vit = new THREE.Mesh(new THREE.BoxGeometry(0.2, 4.2, 1.8), new THREE.MeshBasicMaterial({ map: vitralTex }));
        vit.position.set(wx, 5.5, wz); g.add(vit);
      });
    });
    for (let row = 0; row < 6; row++) {
      [-3.1, 3.1].forEach((px) => {
        const pew = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.65, 0.55), woodMat);
        pew.position.set(px, 0.55, 9.5 - row * 2.4); g.add(pew);
      });
    }
    const altar = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.1, 1.3), makePS1Mat({ color: 0xf8fafc })); altar.position.set(0, 0.85, -11.5); g.add(altar);
    const retablo = new THREE.Mesh(new THREE.BoxGeometry(6.2, 7.2, 0.5), goldMat); retablo.position.set(0, 4.4, -14.2); g.add(retablo);
    const altarLight = new THREE.PointLight(0xffcf7d, 18, 22, 1.4); altarLight.position.set(0, 6.0, -10.5); g.add(altarLight);

    g.position.set(cx, 0, cz);
    scene.add(g); // Interior 100% caminable entrando por el portón!
  }
  addCatedralPS1(0, -24);

  // =========================================================================
  // CONSTRUCTOR DE PERSONAJES PS1 (1.75m realista) — PARA JUGADOR Y VECINOS
  // =========================================================================
  function createPS1Human(shirtHex, pantsHex, skinHex = '#d49b72', hairHex = '#2c1e16') {
    const faceTex = makePixelTex(64, 64, (ctx) => {
      ctx.fillStyle = skinHex; ctx.fillRect(0, 0, 64, 64);
      ctx.fillStyle = hairHex; ctx.fillRect(0, 0, 64, 16);
      ctx.fillStyle = hairHex; ctx.fillRect(14, 24, 10, 4); ctx.fillRect(40, 24, 10, 4);
      ctx.fillStyle = '#111827'; ctx.fillRect(16, 30, 6, 5); ctx.fillRect(42, 30, 6, 5);
      ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(29, 34, 6, 10);
      ctx.fillStyle = '#8c4f41'; ctx.fillRect(24, 48, 16, 4);
    });
    const shirtTex = makePixelTex(64, 64, (ctx) => {
      ctx.fillStyle = shirtHex; ctx.fillRect(0, 0, 64, 64);
      for (let i = 0; i < 200; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.09)' : 'rgba(255,255,255,0.08)';
        ctx.fillRect((i * 19) % 64, (i * 31) % 64, 3, 2);
      }
    });
    const pantsTex = makePixelTex(64, 64, (ctx) => {
      ctx.fillStyle = pantsHex; ctx.fillRect(0, 0, 64, 64);
      for (let i = 0; i < 200; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.06)';
        ctx.fillRect((i * 17) % 64, (i * 29) % 64, 2, 4);
      }
    });

    const g = new THREE.Group();
    const bodyPivot = new THREE.Group();
    const skinMat = makePS1Mat({ color: skinHex });
    const hairMat = makePS1Mat({ color: hairHex });
    const headMats = [skinMat, skinMat, hairMat, skinMat, makePS1Mat({ map: faceTex }), hairMat];
    const sMat = makePS1Mat({ map: shirtTex });
    const pMat = makePS1Mat({ map: pantsTex });
    const shoeMat = makePS1Mat({ color: 0xe2e8f0 });

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.24, 0.22), headMats);
    head.position.y = 1.63;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.09, 6), skinMat);
    neck.position.y = 1.48;
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.16, 0.56, 6), sMat);
    torso.scale.set(1.15, 1, 0.65); torso.position.y = 1.18;

    const makeArm = (side) => {
      const piv = new THREE.Group(); piv.position.set(side * 0.25, 1.42, 0);
      const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.048, 0.52, 6), sMat); sl.position.y = -0.26;
      const hd = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.11, 0.08), skinMat); hd.position.y = -0.56;
      piv.add(sl, hd); return piv;
    };
    const makeLeg = (side) => {
      const piv = new THREE.Group(); piv.position.set(side * 0.105, 0.90, 0);
      const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.062, 0.78, 6), pMat); lg.position.y = -0.39;
      const sh = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.24), shoeMat); sh.position.set(0, -0.84, 0.04);
      piv.add(lg, sh); return piv;
    };
    const armL = makeArm(-1), armR = makeArm(1), legL = makeLeg(-1), legR = makeLeg(1);
    bodyPivot.add(head, neck, torso, armL, armR, legL, legR);
    g.add(bodyPivot);
    return { group: g, bodyPivot, torso, armL, armR, legL, legR };
  }

  // Jugador
  const playerRig = createPS1Human('#e2e5e9', '#334e6e');
  const playerGroup = playerRig.group;
  playerGroup.position.set(0, 0.18, 7.2);
  scene.add(playerGroup);

  const playerBox = new THREE.Box3();
  const playerHelper = new THREE.Box3Helper(playerBox, 0x22c55e);
  playerHelper.visible = state.showColliders;
  scene.add(playerHelper);

  // 8 Vecinos caminando por las veredas de toda la cuadra!
  const npcLoop = [
    [-38, 7.5], [38, 7.5], [38, 68.5], [-38, 68.5]
  ];
  const npcPalette = [
    ['#3b5998', '#1e293b'], ['#991b1b', '#334155'], ['#15803d', '#1f2937'], ['#d97706', '#273d57'],
    ['#475569', '#111827'], ['#7c3aed', '#334155'], ['#e5e7eb', '#3b4d6b'], ['#0f766e', '#1e293b']
  ];
  const npcs = npcPalette.map(([sh, pa], i) => {
    const rig = createPS1Human(sh, pa, i % 2 === 0 ? '#d49b72' : '#b87d56');
    const wpIdx = i % 4;
    const nextIdx = (wpIdx + 1) % 4;
    const t = (i * 0.37) % 1;
    const sx = THREE.MathUtils.lerp(npcLoop[wpIdx][0], npcLoop[nextIdx][0], t);
    const sz = THREE.MathUtils.lerp(npcLoop[wpIdx][1], npcLoop[nextIdx][1], t);
    rig.group.position.set(sx, 0.18, sz);
    scene.add(rig.group);
    return { rig, targetIdx: nextIdx, speed: 1.7 + (i % 3) * 0.45, phase: i * 1.3 };
  });

  // =========================================================================
  // AUTO PS1 MÁS RÁPIDO CON LUCES NOCTURNAS
  // =========================================================================
  const carGroup = new THREE.Group();
  const carBodyMat = makePS1Mat({ color: 0x2f4b6e });
  const carGlassMat = makePS1Mat({ color: 0x10151c });
  const tireMat = makePS1Mat({ color: 0x16181c });
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.62, 4.3), carBodyMat);
  chassis.position.y = 0.66;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.54, 2.0), carBodyMat);
  cabin.position.set(0, 1.22, -0.2);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.38, 1.75), carGlassMat);
  glass.position.set(0, 1.24, -0.2);
  const hlMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const tlMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  [-0.65, 0.65].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.16, 0.08), hlMat); hl.position.set(lx, 0.68, 2.16);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.16, 0.08), tlMat); tl.position.set(lx, 0.68, -2.16);
    carGroup.add(hl, tl);
  });
  const carHeadlight = new THREE.SpotLight(0xfff4cc, 0, 34, Math.PI / 4.5, 0.5, 1.3);
  carHeadlight.position.set(0, 0.85, 2.1);
  carHeadlight.target.position.set(0, 0, 16);
  carGroup.add(carHeadlight, carHeadlight.target);
  carGroup.add(chassis, cabin, glass);

  const frontWheelPivots = [];
  const wheelMeshes = [];
  [[-0.96, 1.35], [0.96, 1.35], [-0.96, -1.35], [0.96, -1.35]].forEach(([wx, wz], idx) => {
    const piv = new THREE.Group(); piv.position.set(wx, 0.36, wz);
    const wMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 10), tireMat);
    wMesh.rotation.z = Math.PI / 2; piv.add(wMesh);
    carGroup.add(piv);
    if (idx < 2) frontWheelPivots.push(piv);
    wheelMeshes.push(wMesh);
  });
  carGroup.position.set(5.5, 0, 0);
  carGroup.rotation.y = Math.PI / 2;
  scene.add(carGroup);

  const carBox = new THREE.Box3();
  const carHelper = new THREE.Box3Helper(carBox, 0xeab308);
  carHelper.visible = state.showColliders;
  scene.add(carHelper);

  // Sistema de lluvia PS1
  const rainCount = 700;
  const rainPos = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPos[i * 3] = (Math.random() - 0.5) * 70;
    rainPos[i * 3 + 1] = Math.random() * 26;
    rainPos[i * 3 + 2] = (Math.random() - 0.5) * 70;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainPoints = new THREE.Points(rainGeo, new THREE.PointsMaterial({ color: 0xa5c4d4, size: 0.22, transparent: true, opacity: 0.7 }));
  rainPoints.visible = false;
  scene.add(rainPoints);

  // Controles (WASD, Shift correr, Espacio saltar, E auto, Arrastrar mouse cámara)
  const keys = {};
  let inCar = false;
  let playerVy = 0;
  let onGround = true;
  let playerYaw = Math.PI;
  let camYaw = 0;
  let carSpeed = 0;
  let carYaw = Math.PI / 2;
  let walkCycle = 0;

  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'Space' && !inCar && onGround) {
      playerVy = 6.8;
      onGround = false;
    }
    if (e.code === 'KeyE') {
      if (inCar) {
        inCar = false;
        playerGroup.visible = true;
        playerGroup.position.set(carGroup.position.x, carGroup.position.y + 0.1, carGroup.position.z + 2.1);
      } else if (playerGroup.position.distanceTo(carGroup.position) < 4.5) {
        inCar = true;
        playerGroup.visible = false;
      }
    }
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });
  window.addEventListener('mousemove', (e) => {
    if (e.buttons & 1 || e.buttons & 2) camYaw -= e.movementX * 0.005;
  });

  function getGroundY(x, z) {
    const onBlock = x >= X_ROCA + ROAD_W / 2 && x <= X_ESPANA - ROAD_W / 2 && z >= Z_ROSETTI + ROAD_W / 2 && z <= Z_VLOPEZ - ROAD_W / 2;
    return onBlock ? 0.18 : 0.0;
  }

  function hitsAnyBuilding(box) {
    for (let i = 0; i < bldgBoxes.length; i++) if (box.intersectsBox(bldgBoxes[i])) return true;
    return false;
  }

  function applyAtmosphere() {
    rainPoints.visible = state.rain;
    const r = state.rain;
    sunDisc.visible = state.timeMode === 'sunny' && !r;

    if (state.timeMode === 'sunny') {
      const col = r ? 0x5c6d7a : 0x6fb6e8;
      scene.background.setHex(col); fog.color.setHex(col);
      hemiLight.color.setHex(0xe0f2fe); hemiLight.intensity = r ? 0.65 : 1.05;
      sunLight.color.setHex(0xfffbeb); sunLight.intensity = r ? 0.55 : 1.48;
      targetLampIntensity = 0;
      bulbMats.forEach((m) => { m.color.setHex(0x64748b); });
      nightGlowMats.forEach((m) => { m.emissiveIntensity = 0.05; });
      carHeadlight.intensity = 0;
      fog.density = r ? Math.max(state.fogDensity, 0.022) : Math.min(state.fogDensity, 0.006);
    } else if (state.timeMode === 'cloudy') {
      const col = r ? 0x52616e : 0x9fb2c0;
      scene.background.setHex(col); fog.color.setHex(col);
      hemiLight.color.setHex(0xcbd5e1); hemiLight.intensity = 0.78;
      sunLight.color.setHex(0xe2e8f0); sunLight.intensity = 0.75;
      targetLampIntensity = 0;
      bulbMats.forEach((m) => { m.color.setHex(0x64748b); });
      nightGlowMats.forEach((m) => { m.emissiveIntensity = 0.08; });
      carHeadlight.intensity = 0;
      fog.density = Math.max(state.fogDensity, 0.016);
    } else if (state.timeMode === 'sunset') {
      const col = r ? 0x4b424c : 0xc8744c;
      scene.background.setHex(col); fog.color.setHex(col);
      hemiLight.color.setHex(0xffb480); hemiLight.intensity = 0.58;
      sunLight.color.setHex(0xff8c42); sunLight.intensity = 0.95;
      targetLampIntensity = 15;
      bulbMats.forEach((m) => { m.color.setHex(0xffc060); });
      nightGlowMats.forEach((m) => { m.emissiveIntensity = 0.65; });
      carHeadlight.intensity = 12;
      fog.density = r ? Math.max(state.fogDensity, 0.022) : state.fogDensity;
    } else {
      const col = 0x0a0d14;
      scene.background.setHex(col); fog.color.setHex(col);
      hemiLight.color.setHex(0x334155); hemiLight.intensity = 0.28;
      sunLight.color.setHex(0x64748b); sunLight.intensity = 0.16;
      targetLampIntensity = 28;
      bulbMats.forEach((m) => { m.color.setHex(0xffb347); });
      nightGlowMats.forEach((m) => { m.emissiveIntensity = 1.25; });
      carHeadlight.intensity = 24;
      fog.density = r ? Math.max(state.fogDensity, 0.024) : Math.max(state.fogDensity, 0.018);
    }
  }
  applyAtmosphere();

  // Panel de debug flotante arriba a la derecha (ÚNICAMENTE en ?gym=ps1)
  const panel = document.createElement('div');
  panel.style.cssText = `
    position:fixed; top:12px; right:12px; width:280px; z-index:99;
    background:rgba(10,13,20,0.9); color:#e2e8f0; border:1px solid #334155;
    border-radius:8px; padding:12px; font-size:12px; line-height:1.55;
  `;
  panel.innerHTML = `
    <div style="font-weight:bold; color:#38bdf8; margin-bottom:4px;">🕹️ SANDBOX PS1 — SAN MIGUEL</div>
    <div style="font-size:10.5px; color:#94a3b8; margin-bottom:8px;">Catedral · Rocío · Club Zone · Viejo Lobo · Estadio</div>
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:4px; margin-bottom:8px;">
      <button id="ps1-sunny" style="padding:4px; cursor:pointer; background:#38bdf8; color:#082f49; border:none; border-radius:4px; font-weight:bold;">☀️ Soleado</button>
      <button id="ps1-cloudy" style="padding:4px; cursor:pointer; background:#1e293b; color:#e2e8f0; border:none; border-radius:4px; font-weight:bold;">🌫️ Nublado</button>
      <button id="ps1-sunset" style="padding:4px; cursor:pointer; background:#1e293b; color:#e2e8f0; border:none; border-radius:4px; font-weight:bold;">🌇 Tarde</button>
      <button id="ps1-night" style="padding:4px; cursor:pointer; background:#1e293b; color:#e2e8f0; border:none; border-radius:4px; font-weight:bold;">🌙 Noche</button>
    </div>
    <label style="display:block; cursor:pointer;"><input type="checkbox" id="ps1-rain"> 🌧️ Lluvia</label>
    <label style="display:block; cursor:pointer;"><input type="checkbox" id="ps1-pix" checked> Modo Pixelado PS1 (1/3)</label>
    <label style="display:block; cursor:pointer;"><input type="checkbox" id="ps1-snap" checked> Vertex Snapping</label>
    <label style="display:block; cursor:pointer;"><input type="checkbox" id="ps1-col"> Ver Colisiones (Box3)</label>
    <div style="margin-top:8px;">
      <div>Niebla: <span id="ps1-fog-val">${state.fogDensity.toFixed(3)}</span></div>
      <input type="range" id="ps1-fog" min="0.003" max="0.05" step="0.001" value="${state.fogDensity}" style="width:100%;">
    </div>
    <div style="margin-top:8px; font-size:10.5px; color:#94a3b8; border-top:1px solid #1e293b; padding-top:6px;">
      WASD: Mover · Shift: Correr · Espacio: Saltar · E: Auto · Arrastrar mouse: Cámara
    </div>
  `;
  document.body.appendChild(panel);

  const setTimeBtn = (mode) => {
    state.timeMode = mode;
    ['sunny', 'cloudy', 'sunset', 'night'].forEach((m) => {
      const btn = document.getElementById(`ps1-${m}`);
      btn.style.background = m === mode ? '#38bdf8' : '#1e293b';
      btn.style.color = m === mode ? '#082f49' : '#e2e8f0';
    });
    applyAtmosphere();
  };
  document.getElementById('ps1-sunny').onclick = () => setTimeBtn('sunny');
  document.getElementById('ps1-cloudy').onclick = () => setTimeBtn('cloudy');
  document.getElementById('ps1-sunset').onclick = () => setTimeBtn('sunset');
  document.getElementById('ps1-night').onclick = () => setTimeBtn('night');
  document.getElementById('ps1-rain').onchange = (e) => { state.rain = e.target.checked; applyAtmosphere(); };
  document.getElementById('ps1-pix').onchange = (e) => { state.pixelated = e.target.checked; applyResolution(); };
  document.getElementById('ps1-snap').onchange = (e) => { state.vertexSnap = e.target.checked; snapUniform.value = state.vertexSnap ? 1.0 : 0.0; };
  document.getElementById('ps1-col').onchange = (e) => {
    state.showColliders = e.target.checked;
    playerHelper.visible = carHelper.visible = state.showColliders;
    bldgHelpers.forEach((h) => { h.visible = state.showColliders; });
  };
  document.getElementById('ps1-fog').oninput = (e) => {
    state.fogDensity = parseFloat(e.target.value);
    document.getElementById('ps1-fog-val').textContent = state.fogDensity.toFixed(3);
    applyAtmosphere();
  };

  let last = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    // 1. Jugador (caminar, correr Shift, saltar Espacio, wall sliding)
    if (!inCar) {
      let mx = 0, mz = 0;
      if (keys.KeyW) { mx -= Math.sin(camYaw); mz -= Math.cos(camYaw); }
      if (keys.KeyS) { mx += Math.sin(camYaw); mz += Math.cos(camYaw); }
      if (keys.KeyA) { mx -= Math.cos(camYaw); mz += Math.sin(camYaw); }
      if (keys.KeyD) { mx += Math.cos(camYaw); mz -= Math.sin(camYaw); }
      const len = Math.hypot(mx, mz);
      const isMoving = len > 0.01;
      const runMult = (keys.ShiftLeft || keys.ShiftRight) ? 1.75 : 1.0;

      if (isMoving) {
        mx = (mx / len) * 4.5 * runMult * dt;
        mz = (mz / len) * 4.5 * runMult * dt;
        playerYaw = Math.atan2(mx, mz);
        playerGroup.rotation.y = playerYaw;

        const oldX = playerGroup.position.x;
        playerGroup.position.x += mx;
        playerBox.setFromObject(playerGroup);
        if (hitsAnyBuilding(playerBox) || playerBox.intersectsBox(carBox)) playerGroup.position.x = oldX;

        const oldZ = playerGroup.position.z;
        playerGroup.position.z += mz;
        playerBox.setFromObject(playerGroup);
        if (hitsAnyBuilding(playerBox) || playerBox.intersectsBox(carBox)) playerGroup.position.z = oldZ;

        const isRunning = runMult > 1;
        walkCycle += dt * (isRunning ? 13.5 : 7.5);
        const swing = Math.sin(walkCycle) * (isRunning ? 1.05 : 0.48);
        playerRig.legL.rotation.x = swing;
        playerRig.legR.rotation.x = -swing;
        playerRig.armL.rotation.x = -swing * (isRunning ? 1.05 : 0.7);
        playerRig.armR.rotation.x = swing * (isRunning ? 1.05 : 0.7);
        // Postura real de carrera: torso inclinado hacia adelante + rebote vertical + balanceo
        const targetLean = isRunning ? 0.26 : 0.04;
        playerRig.bodyPivot.rotation.x = THREE.MathUtils.lerp(playerRig.bodyPivot.rotation.x, targetLean, Math.min(1, dt * 10));
        playerRig.bodyPivot.position.y = isRunning ? Math.abs(Math.sin(walkCycle)) * 0.11 : Math.abs(Math.sin(walkCycle)) * 0.03;
      } else {
        playerRig.legL.rotation.x *= 0.8; playerRig.legR.rotation.x *= 0.8;
        playerRig.armL.rotation.x *= 0.8; playerRig.armR.rotation.x *= 0.8;
        playerRig.bodyPivot.rotation.x = THREE.MathUtils.lerp(playerRig.bodyPivot.rotation.x, 0, Math.min(1, dt * 10));
        playerRig.bodyPivot.position.y = THREE.MathUtils.lerp(playerRig.bodyPivot.position.y, 0, Math.min(1, dt * 10));
      }

      // Gravedad + salto
      const groundY = getGroundY(playerGroup.position.x, playerGroup.position.z);
      playerVy -= 18 * dt;
      playerGroup.position.y += playerVy * dt;
      if (playerGroup.position.y <= groundY) {
        playerGroup.position.y = groundY;
        playerVy = 0;
        onGround = true;
      }
    } else {
      // 2. Auto PS1 más rápido + rebote suave
      const accel = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0);
      carSpeed += accel * 24 * dt;
      carSpeed *= Math.pow(0.28, dt);
      carSpeed = Math.max(-14, Math.min(26, carSpeed));
      const steer = (keys.KeyA ? 1 : 0) - (keys.KeyD ? 1 : 0);
      frontWheelPivots.forEach((p) => { p.rotation.y = steer * 0.42; });
      if (Math.abs(carSpeed) > 0.2) carYaw += steer * 2.2 * dt * Math.sign(carSpeed);

      const oldPos = carGroup.position.clone();
      carGroup.rotation.y = carYaw;
      carGroup.position.x += Math.sin(carYaw) * carSpeed * dt;
      carGroup.position.z += Math.cos(carYaw) * carSpeed * dt;
      carGroup.position.y = THREE.MathUtils.lerp(carGroup.position.y, getGroundY(carGroup.position.x, carGroup.position.z), Math.min(1, dt * 12));
      wheelMeshes.forEach((w) => { w.rotation.x += carSpeed * dt * 2.5; });

      carBox.setFromObject(carGroup);
      if (hitsAnyBuilding(carBox)) {
        carGroup.position.copy(oldPos);
        carSpeed = -carSpeed * 0.35;
      }
      const targetCamYaw = carYaw + Math.PI;
      let diff = ((targetCamYaw - camYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      camYaw += diff * Math.min(1, dt * 4.8);
    }

    // 3. Vecinos caminando alrededor de la manzana
    for (const n of npcs) {
      const [tx, tz] = npcLoop[n.targetIdx];
      const dx = tx - n.rig.group.position.x;
      const dz = tz - n.rig.group.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 1.2) {
        n.targetIdx = (n.targetIdx + 1) % 4;
      } else {
        n.rig.group.position.x += (dx / dist) * n.speed * dt;
        n.rig.group.position.z += (dz / dist) * n.speed * dt;
        n.rig.group.rotation.y = Math.atan2(dx, dz);
        n.phase += dt * 6.5;
        const sw = Math.sin(n.phase) * 0.45;
        n.rig.legL.rotation.x = sw; n.rig.legR.rotation.x = -sw;
        n.rig.armL.rotation.x = -sw * 0.65; n.rig.armR.rotation.x = sw * 0.65;
      }
      // Esquivar auto
      const cdx = n.rig.group.position.x - carGroup.position.x;
      const cdz = n.rig.group.position.z - carGroup.position.z;
      const cd = Math.hypot(cdx, cdz);
      if (cd < 4.5 && cd > 0.01) {
        n.rig.group.position.x += (cdx / cd) * 5 * dt;
        n.rig.group.position.z += (cdz / cd) * 5 * dt;
      }
    }

    // 4. Lluvia animada + pool dinámico de 8 luces en los faroles más cercanos
    const target = inCar ? carGroup.position : playerGroup.position;
    if (targetLampIntensity > 0) {
      const sorted = lampNodes.map((n) => ({ n, d2: (n.x - target.x) ** 2 + (n.z - target.z) ** 2 })).sort((a, b) => a.d2 - b.d2);
      for (let i = 0; i < lampLights.length; i++) {
        if (i < sorted.length) {
          lampLights[i].position.set(sorted[i].n.x, sorted[i].n.y, sorted[i].n.z);
          lampLights[i].intensity = targetLampIntensity;
        }
      }
    } else {
      for (let i = 0; i < lampLights.length; i++) lampLights[i].intensity = 0;
    }
    if (state.rain) {
      rainPoints.position.set(target.x, 0, target.z);
      const rp = rainPoints.geometry.attributes.position;
      for (let i = 0; i < rp.count; i++) {
        let y = rp.getY(i) - dt * 18;
        if (y < 0) y = 26;
        rp.setY(i, y);
      }
      rp.needsUpdate = true;
    }

    playerBox.setFromObject(playerGroup);
    carBox.setFromObject(carGroup);

    const dist = inCar ? 7.8 : 4.8;
    camera.position.set(
      target.x + Math.sin(camYaw) * dist,
      target.y + (inCar ? 2.9 : 2.1),
      target.z + Math.cos(camYaw) * dist
    );
    camera.lookAt(target.x, target.y + 1.25, target.z);

    renderer.render(scene, camera);
  }
  requestAnimationFrame(animate);
}
