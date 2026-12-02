import * as THREE from 'three';

export function createSkySystem(scene, sunLight) {
  const skyGroup = new THREE.Group();
  scene.add(skyGroup);

  // 1. Estrellas suaves para la noche (radio 150, bien adentro del frustum de cámara)
  const starCount = 220;
  const starPos = new Float32Array(starCount * 3);
  let sSeed = 77123;
  const sRnd = () => { sSeed = (sSeed * 16807) % 2147483647; return (sSeed - 1) / 2147483646; };
  for (let i = 0; i < starCount; i++) {
    const theta = sRnd() * Math.PI * 2;
    const phi = Math.acos(0.18 + sRnd() * 0.82);
    const r = 150;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xf8fafc, size: 1.4, transparent: true, opacity: 0, fog: false, depthWrite: false });
  const stars = new THREE.Points(starGeo, starMat);
  skyGroup.add(stars);

  // 3. Sol visible + doble halo suave
  const sunGroup = new THREE.Group();
  const sunCoreMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb, fog: false });
  const sunCore = new THREE.Mesh(new THREE.SphereGeometry(8.5, 18, 18), sunCoreMat);
  sunGroup.add(sunCore);

  const sunHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffd27d,
    transparent: true,
    opacity: 0.25,
    fog: false,
    depthWrite: false
  });
  const sunHalo = new THREE.Mesh(new THREE.SphereGeometry(15.5, 18, 18), sunHaloMat);
  sunGroup.add(sunHalo);
  skyGroup.add(sunGroup);

  // 4. Luna visible de noche con halo plateado
  const moonGroup = new THREE.Group();
  const moonMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9, fog: false });
  moonGroup.add(new THREE.Mesh(new THREE.SphereGeometry(6.2, 16, 16), moonMat));
  moonGroup.add(new THREE.Mesh(
    new THREE.SphereGeometry(9.5, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.14, fog: false, depthWrite: false })
  ));
  skyGroup.add(moonGroup);

  // 5. Nubes procedurales con Shader fBm (1 solo plano = 1 draw call, 0 RAM, bordes suaves hacia el horizonte!)
  const cloudUniforms = {
    uTime: { value: 0 },
    uCloudColor: { value: new THREE.Color(0xffffff) },
    uShadowColor: { value: new THREE.Color(0x94a3b8) },
    uCoverage: { value: 0.48 },
    uOpacity: { value: 0.85 }
  };
  const cloudPlaneGeo = new THREE.PlaneGeometry(360, 360, 1, 1);
  cloudPlaneGeo.rotateX(Math.PI / 2);
  const cloudPlaneMat = new THREE.ShaderMaterial({
    uniforms: cloudUniforms,
    transparent: true,
    depthWrite: false,
    fog: false,
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uCloudColor;
      uniform vec3 uShadowColor;
      uniform float uCoverage;
      uniform float uOpacity;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = p * 2.04 + vec2(1.7, 9.2);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 centered = vUv - 0.5;
        float dist = length(centered) * 2.0;
        float horizonFade = smoothstep(1.0, 0.32, dist);
        if (horizonFade <= 0.001) discard;

        vec2 p = centered * 8.2 + vec2(uTime * 0.022, uTime * 0.008);
        float n = fbm(p);
        float detail = fbm(p * 2.1 - vec2(uTime * 0.015, 0.0));
        float density = smoothstep(1.0 - uCoverage, 1.0 - uCoverage + 0.30, n * 0.78 + detail * 0.28);

        float alpha = density * horizonFade * uOpacity;
        if (alpha < 0.01) discard;

        vec3 col = mix(uShadowColor, uCloudColor, smoothstep(0.15, 0.85, n));
        gl_FragColor = vec4(col, alpha);
      }
    `
  });
  const cloudCanopy = new THREE.Mesh(cloudPlaneGeo, cloudPlaneMat);
  cloudCanopy.position.set(0, 72, 0);
  skyGroup.add(cloudCanopy);
  let cloudElapsed = 0;

  // Sombras nítidas del sol que siguen al jugador
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 210;
  const frustum = 65;
  sunLight.shadow.camera.left = -frustum;
  sunLight.shadow.camera.right = frustum;
  sunLight.shadow.camera.top = frustum;
  sunLight.shadow.camera.bottom = -frustum;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight.target);

  const dayTop = new THREE.Color(0x1d4ed8);
  const dayBot = new THREE.Color(0xbae6fd);
  const rainTop = new THREE.Color(0x334155);
  const rainBot = new THREE.Color(0x64748b);
  const sunsetTop = new THREE.Color(0x312e81);
  const sunsetBot = new THREE.Color(0xf97316);
  const nightTop = new THREE.Color(0x020617);
  const nightBot = new THREE.Color(0x0f172a);

  const dayCloudCol = new THREE.Color(0xffffff);
  const sunsetCloudCol = new THREE.Color(0xffb480);
  const nightCloudCol = new THREE.Color(0x1e293b);
  const rainCloudCol = new THREE.Color(0x64748b);
  const tmpTop = new THREE.Color();
  const tmpBot = new THREE.Color();
  const tmpCol = new THREE.Color();

  return {
    update(dt, playerX, playerZ, sunAngle, dayFactor, sunsetFactor, isRaining) {
      stars.position.set(playerX, 0, playerZ);

      // Estrellas visibles solo de noche despejada
      starMat.opacity = isRaining ? 0 : THREE.MathUtils.clamp((0.35 - dayFactor) / 0.3, 0, 0.9);

      const sx = Math.cos(sunAngle) * 140;
      const sy = Math.sin(sunAngle) * 140;
      const sz = 40;

      sunGroup.position.set(playerX + sx, sy, playerZ + sz);
      sunGroup.visible = sy > -18 && !isRaining;
      sunCoreMat.color.setHex(sunsetFactor > 0.3 ? 0xffae66 : 0xfffbeb);

      moonGroup.position.set(playerX - sx, -sy, playerZ - sz);
      moonGroup.visible = -sy > -10 && !isRaining;

      // Sombras siguiendo al jugador
      const sunDirX = Math.cos(sunAngle) * 85;
      const sunDirY = Math.max(24, Math.sin(sunAngle) * 95);
      sunLight.position.set(playerX + sunDirX, sunDirY, playerZ + 32);
      sunLight.target.position.set(playerX, 0, playerZ);
      sunLight.target.updateMatrixWorld();

      // Nubes procedurales fBm siguiendo al jugador
      cloudElapsed += dt;
      cloudCanopy.position.set(playerX, 72, playerZ);
      cloudUniforms.uTime.value = cloudElapsed;

      tmpCol.copy(nightCloudCol).lerp(dayCloudCol, dayFactor);
      if (sunsetFactor > 0.05) tmpCol.lerp(sunsetCloudCol, sunsetFactor * 0.7);
      if (isRaining) tmpCol.lerp(rainCloudCol, 0.72);
      cloudUniforms.uCloudColor.value.copy(tmpCol);
      cloudUniforms.uShadowColor.value.copy(tmpCol).multiplyScalar(isRaining ? 0.55 : 0.84);
      cloudUniforms.uCoverage.value = isRaining ? 0.78 : 0.62;
      cloudUniforms.uOpacity.value = isRaining ? 0.94 : (0.45 + dayFactor * 0.52);
    }
  };
}
