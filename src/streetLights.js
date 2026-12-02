import * as THREE from 'three';
import { GREEN_STREETS, SAN_MIGUEL_STREETS, getCurveOffset, isPointOnAsphalt } from './sanMiguelBlock.js';

function createLightPoolTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255, 224, 150, 0.55)');
  grad.addColorStop(0.45, 'rgba(255, 200, 110, 0.22)');
  grad.addColorStop(1, 'rgba(255, 190, 90, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildStreetLightingSystem(scene) {
  const positions = []; // { x, z, armAngle }

  // Helper para evitar postes en el asfalto/esquinas o pegados entre sí (< 14m)
  function addLampPos(x, z, armAngle) {
    if (isPointOnAsphalt(x, z, 0.6)) return;
    for (const p of positions) {
      if (Math.hypot(p.x - x, p.z - z) < 14) return;
    }
    positions.push({ x, z, armAngle });
  }

  // 1. Todas las calles transversales (Dorrego -> Serrano) cada 26m
  GREEN_STREETS.forEach((st) => {
    const curve = getCurveOffset(st.z);
    const xStart = SAN_MIGUEL_STREETS.rocaBaseX + curve + 10;
    const xEnd = SAN_MIGUEL_STREETS.tribulatoX - 14;
    let side = 1;
    for (let x = xStart; x <= xEnd; x += 26) {
      const zOff = side > 0 ? (st.width / 2 + 1.4) : -(st.width / 2 + 1.4);
      const armAngle = side > 0 ? Math.PI : 0; // brazo apunta hacia la calle
      addLampPos(x, st.z + zOff, armAngle);
      side *= -1;
    }
  });

  // 2. Julio A. Roca y Calle España (siguiendo la curva) cada 28m
  for (let z = -88; z <= 552; z += 28) {
    const curve = getCurveOffset(z);
    addLampPos(SAN_MIGUEL_STREETS.rocaBaseX + curve + 6.6, z, -Math.PI / 2);
    addLampPos(SAN_MIGUEL_STREETS.espanaBaseX + curve - 6.6, z, Math.PI / 2);
  }

  // 3. Av. Concejal Tribulato y Av. Ricardo Balbín (doble fila, ambos lados) cada 26m
  for (let z = -88; z <= 552; z += 26) {
    addLampPos(SAN_MIGUEL_STREETS.tribulatoX - 11.2, z, Math.PI / 2);
    addLampPos(SAN_MIGUEL_STREETS.tribulatoX + 11.2, z, -Math.PI / 2);
    addLampPos(SAN_MIGUEL_STREETS.balbinX - 11.2, z, Math.PI / 2);
    addLampPos(SAN_MIGUEL_STREETS.balbinX + 11.2, z, -Math.PI / 2);
  }

  // 4. Paseo de los 5 Edificios Icónicos (al este de Tribulato)
  for (let z = 25; z <= 315; z += 28) {
    addLampPos(212, z, Math.PI / 2);
  }

  // Geometrías y materiales compartidos (muy liviano para GPU)
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.55, roughness: 0.45 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.4 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xffd27d,
    emissiveIntensity: 0.2,
    roughness: 0.2
  });
  const poolMat = new THREE.MeshBasicMaterial({
    map: createLightPoolTexture(),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  const poleGeo = new THREE.CylinderGeometry(0.08, 0.13, 6.8, 7);
  const armGeo = new THREE.BoxGeometry(0.1, 0.1, 1.5);
  const headGeo = new THREE.BoxGeometry(0.45, 0.14, 0.72);
  const bulbGeo = new THREE.BoxGeometry(0.36, 0.08, 0.58);
  const poolGeo = new THREE.PlaneGeometry(16, 16);

  const lampsGroup = new THREE.Group();
  const lampNodes = [];

  positions.forEach(({ x, z, armAngle }) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = armAngle;

    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.y = 3.4;
    g.add(pole);

    const arm = new THREE.Mesh(armGeo, poleMat);
    arm.position.set(0, 6.7, 0.68);
    g.add(arm);

    const head = new THREE.Mesh(headGeo, headMat);
    head.position.set(0, 6.68, 1.38);
    g.add(head);

    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(0, 6.6, 1.38);
    g.add(bulb);

    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, 0.08, 1.38);
    g.add(pool);

    lampsGroup.add(g);

    // Posición real del foco en mundo para el pool de PointLights
    const lx = x + Math.sin(armAngle) * 1.38;
    const lz = z + Math.cos(armAngle) * 1.38;
    lampNodes.push({ x: lx, y: 6.3, z: lz });
  });

  scene.add(lampsGroup);

  // Pool dinámico de 6 PointLights reales que siguen los 6 postes más cercanos al jugador (óptimo en FPS)
  const POOL_SIZE = 6;
  const lightPool = [];
  for (let i = 0; i < POOL_SIZE; i++) {
    const pt = new THREE.PointLight(0xffdd99, 0, 34, 1.35);
    pt.position.set(0, 6.3, 0);
    scene.add(pt);
    lightPool.push(pt);
  }

  return {
    count: lampNodes.length,
    update(playerX, playerZ, dayFactor) {
      // Encendido progresivo desde el atardecer hasta la noche
      const nightFactor = THREE.MathUtils.clamp((0.55 - dayFactor) / 0.45, 0, 1);

      bulbMat.emissiveIntensity = 0.15 + nightFactor * 2.2;
      poolMat.opacity = nightFactor * 0.85;

      if (nightFactor <= 0.01) {
        for (let i = 0; i < POOL_SIZE; i++) lightPool[i].intensity = 0;
        return;
      }

      // Buscar los 12 postes más cercanos al jugador
      const nearest = [];
      for (let i = 0; i < lampNodes.length; i++) {
        const n = lampNodes[i];
        const dx = n.x - playerX;
        const dz = n.z - playerZ;
        const d2 = dx * dx + dz * dz;
        if (d2 > 68 * 68) continue;
        nearest.push({ n, d2 });
      }
      nearest.sort((a, b) => a.d2 - b.d2);

      const targetIntensity = 28 * nightFactor;
      for (let i = 0; i < POOL_SIZE; i++) {
        const pt = lightPool[i];
        if (i < nearest.length) {
          const { n } = nearest[i];
          pt.position.set(n.x, n.y, n.z);
          pt.intensity = targetIntensity;
        } else {
          pt.intensity = 0;
        }
      }
    }
  };
}
