import * as THREE from 'three';

export function createSkySystem(scene, sunLight) {
  const skyGroup = new THREE.Group();
  scene.add(skyGroup);

  // 1. Sol visible + halo suave
  const sunGroup = new THREE.Group();
  const sunCoreMat = new THREE.MeshBasicMaterial({ color: 0xfff7cc, fog: false });
  const sunCore = new THREE.Mesh(new THREE.SphereGeometry(9, 14, 14), sunCoreMat);
  sunGroup.add(sunCore);

  const sunHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffd27d,
    transparent: true,
    opacity: 0.28,
    fog: false,
    depthWrite: false
  });
  const sunHalo = new THREE.Mesh(new THREE.SphereGeometry(14.5, 14, 14), sunHaloMat);
  sunGroup.add(sunHalo);
  skyGroup.add(sunGroup);

  // 2. Luna visible de noche
  const moonMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, fog: false });
  const moon = new THREE.Mesh(new THREE.SphereGeometry(6.5, 12, 12), moonMat);
  skyGroup.add(moon);

  // 3. Nubes low-poly livianas (geometrías y material compartidos = casi 0 RAM)
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.95,
    metalness: 0,
    transparent: true,
    opacity: 0.88,
    fog: false
  });
  const puffGeo = new THREE.DodecahedronGeometry(1, 0);
  const clouds = [];

  let seed = 4219;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  for (let i = 0; i < 16; i++) {
    const cg = new THREE.Group();
    const puffs = 3 + Math.floor(rnd() * 3);
    for (let p = 0; p < puffs; p++) {
      const m = new THREE.Mesh(puffGeo, cloudMat);
      const sx = 6 + rnd() * 7;
      const sy = 2.6 + rnd() * 2.2;
      const sz = 4.5 + rnd() * 5;
      m.scale.set(sx, sy, sz);
      m.position.set((p - puffs / 2) * 5.2, (rnd() - 0.5) * 1.4, (rnd() - 0.5) * 3.5);
      cg.add(m);
    }
    const cx = (rnd() - 0.5) * 420;
    const cy = 62 + rnd() * 24;
    const cz = (rnd() - 0.5) * 420;
    cg.position.set(cx, cy, cz);
    skyGroup.add(cg);
    clouds.push({ group: cg, speed: 1.2 + rnd() * 1.8 });
  }

  // Configurar sombras nítidas del sol que siguen al jugador (1024x1024 = liviano en VRAM/RAM)
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 210;
  const frustum = 65;
  sunLight.shadow.camera.left = -frustum;
  sunLight.shadow.camera.right = frustum;
  sunLight.shadow.camera.top = frustum;
  sunLight.shadow.camera.bottom = -frustum;
  sunLight.shadow.bias = -0.0006;
  scene.add(sunLight.target);

  const dayCloudCol = new THREE.Color(0xffffff);
  const sunsetCloudCol = new THREE.Color(0xffb480);
  const nightCloudCol = new THREE.Color(0x1e293b);
  const rainCloudCol = new THREE.Color(0x64748b);
  const tmpCol = new THREE.Color();

  return {
    update(dt, playerX, playerZ, sunAngle, dayFactor, sunsetFactor, isRaining) {
      // Centrar cielo en el jugador para que el sol y las nubes nunca queden lejos
      const sx = Math.cos(sunAngle) * 155;
      const sy = Math.sin(sunAngle) * 155;
      const sz = 45;

      sunGroup.position.set(playerX + sx, sy, playerZ + sz);
      sunGroup.visible = sy > -18;
      sunCoreMat.color.setHex(sunsetFactor > 0.3 ? 0xffae66 : 0xfff7cc);

      moon.position.set(playerX - sx, -sy, playerZ - sz);
      moon.visible = -sy > -10;

      // Mover sombras del sol siguiendo al jugador
      const sunDirX = Math.cos(sunAngle) * 85;
      const sunDirY = Math.max(24, Math.sin(sunAngle) * 95);
      sunLight.position.set(playerX + sunDirX, sunDirY, playerZ + 32);
      sunLight.target.position.set(playerX, 0, playerZ);
      sunLight.target.updateMatrixWorld();

      // Color y movimiento suave de nubes
      tmpCol.copy(nightCloudCol).lerp(dayCloudCol, dayFactor);
      if (sunsetFactor > 0.05) tmpCol.lerp(sunsetCloudCol, sunsetFactor * 0.65);
      if (isRaining) tmpCol.lerp(rainCloudCol, 0.7);
      cloudMat.color.copy(tmpCol);
      cloudMat.opacity = isRaining ? 0.94 : 0.78;

      for (const c of clouds) {
        c.group.position.x += c.speed * dt;
        if (c.group.position.x > playerX + 240) c.group.position.x = playerX - 240;
        if (c.group.position.x < playerX - 240) c.group.position.x = playerX + 240;
        if (c.group.position.z > playerZ + 240) c.group.position.z = playerZ - 240;
        if (c.group.position.z < playerZ - 240) c.group.position.z = playerZ + 240;
      }
    }
  };
}
