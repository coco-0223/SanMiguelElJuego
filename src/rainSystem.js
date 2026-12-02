import * as THREE from 'three';
import { getGroundHeightAt } from './sanMiguelBlock.js';

/**
 * Lluvia GPU dinámica con colisiones (compatible WebGL / PC / iOS / Android):
 * - Coordenadas en espacio de mundo (al caminar o manejar atravesás la lluvia naturalmente)
 * - Viento, ráfagas, intensidad y tamaño de gotas variables en el tiempo
 * - Heightmap dinámico 64x64 alrededor del jugador: las gotas chocan contra edificios,
 *   autos, colectivos, veredas elevadas y andenes, y salpican sobre cada superficie.
 */
export function createGPURainSystem(scene) {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);

  const AREA = 56;
  const HALF_AREA = AREA * 0.5;
  const HEIGHT = 26;
  const MAX_COL_H = 25.5;
  const GRID_SIZE = 64;

  // Heightmap 64x64 (RGBA UnsignedByte para máxima compatibilidad WebGL1/WebGL2/iOS)
  const heightData = new Uint8Array(GRID_SIZE * GRID_SIZE * 4);
  const heightTex = new THREE.DataTexture(heightData, GRID_SIZE, GRID_SIZE, THREE.RGBAFormat, THREE.UnsignedByteType);
  heightTex.minFilter = THREE.NearestFilter;
  heightTex.magFilter = THREE.NearestFilter;
  heightTex.wrapS = THREE.ClampToEdgeWrapping;
  heightTex.wrapT = THREE.ClampToEdgeWrapping;
  heightTex.needsUpdate = true;

  const uTime = { value: 0 };
  const uPlayerPos = { value: new THREE.Vector2(0, 0) };
  const uMapCenter = { value: new THREE.Vector2(0, 0) };
  const uWind = { value: new THREE.Vector2(2.0, 0.8) };
  const uWindOffset = { value: new THREE.Vector2(0, 0) };
  const uIntensity = { value: 0.75 };
  const uHeightMap = { value: heightTex };

  let lastMapX = 1e9;
  let lastMapZ = 1e9;
  let mapTimer = 0;

  function updateHeightMap(px, pz, world, vehicleMgr) {
    lastMapX = px;
    lastMapZ = pz;
    uMapCenter.value.set(px, pz);

    const cellSize = AREA / GRID_SIZE;
    const minX = px - HALF_AREA;
    const minZ = pz - HALF_AREA;

    // 1. Altura base del suelo (asfalto 0.0 / veredas elevadas 0.22)
    for (let gz = 0; gz < GRID_SIZE; gz++) {
      const wz = minZ + (gz + 0.5) * cellSize;
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const wx = minX + (gx + 0.5) * cellSize;
        const gy = getGroundHeightAt(wx, wz);
        const idx = (gz * GRID_SIZE + gx) * 4;
        const val = Math.min(255, Math.max(0, Math.round((gy / MAX_COL_H) * 255)));
        heightData[idx] = val;
        heightData[idx + 1] = val;
        heightData[idx + 2] = val;
        heightData[idx + 3] = 255;
      }
    }

    // Helper para rasterizar una caja AABB en el heightmap
    const stampBox = (bMinX, bMaxX, bMinZ, bMaxZ, topY) => {
      if (bMaxX < minX || bMinX > minX + AREA || bMaxZ < minZ || bMinZ > minZ + AREA) return;
      const gx0 = Math.max(0, Math.floor((bMinX - minX) / cellSize));
      const gx1 = Math.min(GRID_SIZE - 1, Math.floor((bMaxX - minX) / cellSize));
      const gz0 = Math.max(0, Math.floor((bMinZ - minZ) / cellSize));
      const gz1 = Math.min(GRID_SIZE - 1, Math.floor((bMaxZ - minZ) / cellSize));
      const val = Math.min(255, Math.max(0, Math.round((topY / MAX_COL_H) * 255)));
      for (let gz = gz0; gz <= gz1; gz++) {
        const row = gz * GRID_SIZE;
        for (let gx = gx0; gx <= gx1; gx++) {
          const idx = (row + gx) * 4;
          if (val > heightData[idx]) {
            heightData[idx] = val;
            heightData[idx + 1] = val;
            heightData[idx + 2] = val;
          }
        }
      }
    };

    // 2. Edificios, casas, estación de tren, andenes y obstáculos
    if (world && world.colliders) {
      for (let i = 0; i < world.colliders.length; i++) {
        const c = world.colliders[i];
        if (!c || c.maxY <= 0.1) continue;
        stampBox(c.minX, c.maxX, c.minZ, c.maxZ, c.maxY);
      }
    }
    if (world && world.roofs) {
      for (let i = 0; i < world.roofs.length; i++) {
        const r = world.roofs[i];
        if (!r) continue;
        stampBox(r.minX, r.maxX, r.minZ, r.maxZ, r.y);
      }
    }

    // 3. Autos y colectivos (rotados)
    if (vehicleMgr && vehicleMgr.vehicles) {
      for (let i = 0; i < vehicleMgr.vehicles.length; i++) {
        const v = vehicleMgr.vehicles[i];
        const halfW = v.isBus ? 1.35 : 1.05;
        const halfL = v.isBus ? 4.2 : 2.25;
        const cos = Math.abs(Math.cos(v.rotY || 0));
        const sin = Math.abs(Math.sin(v.rotY || 0));
        const extX = halfW * cos + halfL * sin;
        const extZ = halfW * sin + halfL * cos;
        const baseY = getGroundHeightAt(v.x, v.z);
        const topY = baseY + (v.isBus ? 2.85 : 1.65);
        stampBox(v.x - extX, v.x + extX, v.z - extZ, v.z + extZ, topY);
      }
    }

    heightTex.needsUpdate = true;
  }

  // 1. 3.200 trazos de lluvia inclinados (LineSegments en GPU, espacio de mundo)
  const DROP_COUNT = 3200;
  const positions = new Float32Array(DROP_COUNT * 2 * 3);
  const seeds = new Float32Array(DROP_COUNT * 2);
  const sizes = new Float32Array(DROP_COUNT * 2);
  const ends = new Float32Array(DROP_COUNT * 2);

  let s = 13579;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

  for (let i = 0; i < DROP_COUNT; i++) {
    const x = (rnd() - 0.5) * AREA;
    const y = rnd() * HEIGHT;
    const z = (rnd() - 0.5) * AREA;
    const seed = rnd();
    const size = 0.55 + rnd() * 1.15; // Tamaño variable de cada gota

    const idx = i * 6;
    positions[idx] = x; positions[idx + 1] = y; positions[idx + 2] = z;
    positions[idx + 3] = x; positions[idx + 4] = y; positions[idx + 5] = z;

    seeds[i * 2] = seed;
    seeds[i * 2 + 1] = seed;
    sizes[i * 2] = size;
    sizes[i * 2 + 1] = size;
    ends[i * 2] = 0.0;
    ends[i * 2 + 1] = 1.0;
  }

  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  rainGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  rainGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  rainGeo.setAttribute('aEnd', new THREE.BufferAttribute(ends, 1));

  const rainMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime,
      uPlayerPos,
      uMapCenter,
      uWind,
      uWindOffset,
      uIntensity,
      uHeightMap,
      uHeight: { value: HEIGHT },
      uArea: { value: AREA },
      uMaxColH: { value: MAX_COL_H },
      uColor: { value: new THREE.Color(0xbae6fd) }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute float aSeed;
      attribute float aSize;
      attribute float aEnd;
      uniform float uTime;
      uniform vec2 uPlayerPos;
      uniform vec2 uMapCenter;
      uniform vec2 uWind;
      uniform vec2 uWindOffset;
      uniform float uIntensity;
      uniform sampler2D uHeightMap;
      uniform float uHeight;
      uniform float uArea;
      uniform float uMaxColH;
      varying float vAlpha;

      void main() {
        // Intensidad dinámica: oculta gotas excedentes cuando llovizna suave
        if (aSeed > uIntensity) {
          vAlpha = 0.0;
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          return;
        }

        float fallSpeed = (18.0 + aSize * 9.0) * (0.8 + uIntensity * 0.45);
        float y = mod(position.y - uTime * fallSpeed, uHeight);
        if (y < 0.0) y += uHeight;

        // Envoltura en espacio de mundo alrededor del jugador (al avanzar atravesás las gotas)
        float halfA = uArea * 0.5;
        float wx = mod(position.x + uWindOffset.x - uPlayerPos.x + halfA, uArea) - halfA + uPlayerPos.x;
        float wz = mod(position.z + uWindOffset.y - uPlayerPos.y + halfA, uArea) - halfA + uPlayerPos.y;

        // Consultar altura de colisión (edificios, autos, veredas, suelo)
        vec2 mapUv = (vec2(wx, wz) - uMapCenter) / uArea + 0.5;
        float surfaceY = 0.0;
        if (mapUv.x >= 0.0 && mapUv.x <= 1.0 && mapUv.y >= 0.0 && mapUv.y <= 1.0) {
          surfaceY = texture2D(uHeightMap, mapUv).r * uMaxColH;
        }

        // Si la gota ya chocó contra un techo, auto o suelo, desaparece
        if (y < surfaceY) {
          vAlpha = 0.0;
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          return;
        }

        // Largo y ángulo del trazo según tamaño de gota, intensidad y viento actual
        float streakLen = (0.55 + aSize * 0.65) * (0.75 + uIntensity * 0.55);
        vec3 p = vec3(wx, y, wz);
        if (aEnd > 0.5) {
          p.y += streakLen;
          p.x -= uWind.x * 0.055 * streakLen;
          p.z -= uWind.y * 0.055 * streakLen;
        }

        float impactFade = smoothstep(surfaceY, surfaceY + 0.9, y);
        float topFade = smoothstep(uHeight, uHeight - 3.0, y);
        vAlpha = mix(0.58, 0.08, aEnd) * impactFade * topFade * (0.65 + uIntensity * 0.35);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying float vAlpha;
      void main() {
        if (vAlpha < 0.01) discard;
        gl_FragColor = vec4(uColor, vAlpha);
      }
    `
  });

  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.frustumCulled = false;
  group.add(rainLines);

  // 2. 220 Salpicaduras / Ondulaciones (ripples) que chocan sobre techos, autos, veredas y asfalto
  const RIPPLE_COUNT = 220;
  const basePlane = new THREE.PlaneGeometry(1, 1);
  basePlane.rotateX(-Math.PI / 2);

  const rippleGeo = new THREE.InstancedBufferGeometry();
  rippleGeo.index = basePlane.index;
  rippleGeo.attributes.position = basePlane.attributes.position;
  rippleGeo.attributes.uv = basePlane.attributes.uv;

  const rOffsets = new Float32Array(RIPPLE_COUNT * 2);
  const rSeeds = new Float32Array(RIPPLE_COUNT);
  for (let i = 0; i < RIPPLE_COUNT; i++) {
    rOffsets[i * 2] = (rnd() - 0.5) * 44;
    rOffsets[i * 2 + 1] = (rnd() - 0.5) * 44;
    rSeeds[i] = rnd();
  }
  rippleGeo.setAttribute('aOffset', new THREE.InstancedBufferAttribute(rOffsets, 2));
  rippleGeo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(rSeeds, 1));

  const rippleMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime,
      uPlayerPos,
      uMapCenter,
      uIntensity,
      uHeightMap,
      uArea: { value: AREA },
      uMaxColH: { value: MAX_COL_H },
      uColor: { value: new THREE.Color(0x93c5fd) }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec2 aOffset;
      attribute float aSeed;
      uniform float uTime;
      uniform vec2 uPlayerPos;
      uniform vec2 uMapCenter;
      uniform float uIntensity;
      uniform sampler2D uHeightMap;
      uniform float uArea;
      uniform float uMaxColH;
      varying vec2 vUv;
      varying float vLife;
      varying float vVis;

      void main() {
        vUv = uv;
        if (aSeed > uIntensity) {
          vVis = 0.0;
          vLife = 1.0;
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          return;
        }
        vVis = 1.0;

        float speed = (1.2 + aSeed * 0.8) * (0.8 + uIntensity * 0.4);
        float cycle = fract(uTime * speed + aSeed * 17.0);
        vLife = cycle;

        // Envoltura en espacio de mundo (las salpicaduras quedan fijas donde cayó la gota)
        float rArea = 44.0;
        float halfR = rArea * 0.5;
        float wx = mod(aOffset.x - uPlayerPos.x + halfR, rArea) - halfR + uPlayerPos.x;
        float wz = mod(aOffset.y - uPlayerPos.y + halfR, rArea) - halfR + uPlayerPos.y;

        vec2 mapUv = (vec2(wx, wz) - uMapCenter) / uArea + 0.5;
        float surfaceY = 0.0;
        if (mapUv.x >= 0.0 && mapUv.x <= 1.0 && mapUv.y >= 0.0 && mapUv.y <= 1.0) {
          surfaceY = texture2D(uHeightMap, mapUv).r * uMaxColH;
        }

        float radius = (0.10 + cycle * (0.45 + aSeed * 0.35)) * (0.8 + uIntensity * 0.35);
        vec3 p = position * radius + vec3(wx, surfaceY + 0.04, wz);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying vec2 vUv;
      varying float vLife;
      varying float vVis;
      void main() {
        if (vVis < 0.5) discard;
        float d = length(vUv - 0.5) * 2.0;
        float ring = smoothstep(0.60, 0.78, d) * smoothstep(1.0, 0.82, d);
        float alpha = ring * (1.0 - vLife) * 0.52;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `
  });

  const ripples = new THREE.Mesh(rippleGeo, rippleMat);
  ripples.frustumCulled = false;
  group.add(ripples);

  return {
    group,
    get visible() { return group.visible; },
    set visible(v) { group.visible = v; },
    update(dt, playerX, playerZ, world, vehicleMgr, blend = 1.0) {
      const b = THREE.MathUtils.clamp(blend, 0, 1);
      group.visible = b > 0.01;
      if (!group.visible) return;
      uTime.value += dt;
      const t = uTime.value;

      // Intensidad dinámica modulada por el blend de transición suave del clima
      const baseIntensity = 0.65 + 0.25 * Math.sin(t * 0.14) + 0.12 * Math.sin(t * 0.37 + 1.4);
      uIntensity.value = THREE.MathUtils.clamp(baseIntensity, 0.28, 1.0) * b;

      // Viento y ráfagas dinámicas en X y Z
      const gust = 1.0 + 0.55 * Math.sin(t * 0.27) * Math.cos(t * 0.19);
      const windAngle = Math.sin(t * 0.09) * 1.1;
      const windSpeed = (1.6 + uIntensity.value * 3.2) * gust;
      const wx = Math.cos(windAngle) * windSpeed;
      const wz = Math.sin(windAngle) * windSpeed;
      uWind.value.set(wx, wz);

      // Integrar desplazamiento del viento para que las gotas no salten al cambiar el viento
      uWindOffset.value.x += wx * dt * 1.4;
      uWindOffset.value.y += wz * dt * 1.4;

      uPlayerPos.value.set(playerX, playerZ);

      // Actualizar heightmap de colisiones cada 0.15s o si el jugador se movió > 1.5m
      mapTimer += dt;
      if (mapTimer >= 0.15 || Math.hypot(playerX - lastMapX, playerZ - lastMapZ) > 1.5) {
        mapTimer = 0;
        updateHeightMap(playerX, playerZ, world, vehicleMgr);
      }
    }
  };
}
