import * as THREE from 'three';
import { getGroundHeightAt } from './sanMiguelBlock.js';

function createBusSignTex(lineNum, company, bg, fg) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = fg;
  ctx.font = '900 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(lineNum, 128, 48);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(company, 128, 80);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSculptedProfile(points, width, color, roughness = 0.35, metalness = 0.25) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) shape.lineTo(points[i][0], points[i][1]);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2
  });
  // Rotate -PI/2 around Y so 2D +X (hood/front) maps directly to 3D +Z (forward)!
  geo.rotateY(-Math.PI / 2);
  geo.translate(width / 2, 0, 0);

  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({ color, roughness, metalness })
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function buildWheelMesh(radius = 0.36, width = 0.26) {
  const pivot = new THREE.Group();
  const spin = new THREE.Group();
  pivot.add(spin);

  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, width, 14),
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.92 })
  );
  tire.rotation.z = Math.PI / 2;
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width + 0.02, 10),
    new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.7, roughness: 0.25 })
  );
  rim.rotation.z = Math.PI / 2;
  const spoke = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.04, radius * 0.9, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x374151, metalness: 0.6 })
  );
  spin.add(tire, rim, spoke);
  return { pivot, spin };
}

export class VehicleManager {
  constructor(scene) {
    this.scene = scene;
    this.vehicles = [];
    this.elapsed = 0;
    this._spawnSanMiguelFleet();
  }

  _createVehicle({ id, label, type, color, x, z, rotY, isAI = false, lineNum = '', company = '' }) {
    const root = new THREE.Group();
    root.position.set(x, 0, z);
    root.rotation.y = rotY;

    const chassis = new THREE.Group();
    root.add(chassis);

    const isBus = type === 'bus';
    const w = isBus ? 2.45 : 1.88;
    const wheelR = isBus ? 0.48 : 0.35;
    const wheelZ = isBus ? 2.8 : 1.32;
    const wheelX = w / 2 + 0.04;

    // Sculpted side profile (Z = length forward, Y = height)
    let profile;
    if (isBus) {
      profile = [[-4.2, 0.45], [4.2, 0.45], [4.2, 2.7], [3.95, 3.0], [-4.0, 3.0], [-4.2, 2.75]];
    } else if (type === 'suv') {
      profile = [[-2.1, 0.42], [2.1, 0.42], [2.1, 1.05], [1.15, 1.18], [0.72, 1.72], [-1.7, 1.72], [-2.05, 1.15]];
    } else if (type === 'sedan') {
      profile = [[-2.25, 0.34], [2.25, 0.34], [2.25, 0.88], [1.2, 1.02], [0.55, 1.48], [-0.95, 1.48], [-1.6, 1.0], [-2.25, 0.95]];
    } else {
      // Hatchback (Fiesta / Palio)
      profile = [[-1.95, 0.34], [1.95, 0.34], [1.95, 0.88], [1.05, 1.02], [0.52, 1.52], [-1.45, 1.52], [-1.92, 0.96]];
    }

    const bodyMesh = createSculptedProfile(profile, w, color);
    chassis.add(bodyMesh);

    // Tinted glass band
    const glassW = w + 0.14;
    const glassH = isBus ? 1.05 : 0.44;
    const glassL = isBus ? 7.6 : 1.95;
    const glassY = isBus ? 2.15 : 1.28;
    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(glassW, glassH, glassL),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.6 })
    );
    glass.position.set(0, glassY, isBus ? 0.1 : -0.15);
    chassis.add(glass);

    // Bus front LED destination board (440 LPGB / 163 Metropol)
    if (isBus) {
      const signTex = createBusSignTex(lineNum, company, '#111827', lineNum === '440' ? '#facc15' : '#38bdf8');
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(1.75, 0.58),
        new THREE.MeshBasicMaterial({ map: signTex })
      );
      sign.position.set(0, 2.55, 4.28);
      chassis.add(sign);
    }

    // Headlights & Brake lights
    const frontZ = isBus ? 4.26 : 2.12;
    const rearZ = isBus ? -4.26 : -2.12;
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const brakeMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, emissive: 0xef4444, emissiveIntensity: 0.25 });
    const blinkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, emissive: 0xf59e0b, emissiveIntensity: 0 });

    for (const sx of [-w * 0.36, w * 0.36]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.08), hlMat);
      hl.position.set(sx, 0.78, frontZ);
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.08), brakeMat);
      bl.position.set(sx, 0.78, rearZ);
      const bk = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.08), blinkMat);
      bk.position.set(sx * 1.18, 0.78, frontZ);
      chassis.add(hl, bl, bk);
    }

    // SpotLight Headlights (toggleable with [L])
    const spot = new THREE.SpotLight(0xfff4cc, isBus ? 2.5 : 3.0, 44, Math.PI / 4.8, 0.5, 1.2);
    spot.position.set(0, 0.9, frontZ);
    const spotTarget = new THREE.Object3D();
    spotTarget.position.set(0, 0.2, frontZ + 18);
    chassis.add(spot, spotTarget);
    spot.target = spotTarget;

    // 4 articulated wheels (front steer + all spin!)
    const wheels = [];
    for (const [wx, wz, isFront] of [
      [-wheelX, wheelZ, true], [wheelX, wheelZ, true],
      [-wheelX, -wheelZ, false], [wheelX, -wheelZ, false]
    ]) {
      const wh = buildWheelMesh(wheelR, isBus ? 0.32 : 0.25);
      wh.pivot.position.set(wx, wheelR, wz);
      root.add(wh.pivot);
      wheels.push({ ...wh, isFront, radius: wheelR });
    }

    this.scene.add(root);

    const v = {
      id,
      label,
      type,
      isBus,
      x,
      z,
      rotY,
      speed: isAI ? 9.5 : 0,
      steerAngle: 0,
      isAI,
      lightsOn: true,
      hazardsOn: false,
      root,
      chassis,
      wheels,
      spot,
      brakeMat,
      blinkMat,
      maxSpeed: isBus ? 21 : 29,
      accel: isBus ? 20 : 34
    };
    this.vehicles.push(v);
    return v;
  }

  _spawnSanMiguelFleet() {
    // 1. SUV Compacta Azul (EcoSport) right outside 1819 Rosetti!
    this._createVehicle({
      id: 'ecosport', label: 'SUV Compacta Azul', type: 'suv', color: 0x0284c7,
      x: 12, z: 0, rotY: Math.PI / 2
    });
    // 2. Hatchback Clásico Gris (Fiesta) on Rosetti near España
    this._createVehicle({
      id: 'fiesta', label: 'Hatchback Clásico Gris', type: 'hatch', color: 0x64748b,
      x: 44, z: -2.2, rotY: Math.PI / 2
    });
    // 3. Sedán Moderno Gris on España
    this._createVehicle({
      id: 'sedan', label: 'Sedán Moderno Gris', type: 'sedan', color: 0x94a3b8,
      x: 58.2, z: 42, rotY: 0
    });
    // 4. Hatchback Deportivo Blanco (Palio) near Kangaroo Gym
    this._createVehicle({
      id: 'palio', label: 'Hatchback Deportivo Blanco', type: 'hatch', color: 0xf1f5f9,
      x: 162, z: -18, rotY: Math.PI
    });
    // 5. Colectivo 440 LPGB Amarillo (AI cruising Av. Concejal Tribulato — also drivable!)
    this._createVehicle({
      id: 'bus440', label: 'Colectivo 440 LPGB Amarillo', type: 'bus', color: 0xfacc15,
      x: 165, z: 260, rotY: Math.PI, isAI: true, lineNum: '440', company: 'LPGB'
    });
    // 6. Colectivo 163 Metropol Blanco (AI cruising Av. Concejal Tribulato!)
    this._createVehicle({
      id: 'bus163', label: 'Colectivo 163 Metropol Blanco', type: 'bus', color: 0xf8fafc,
      x: 171, z: 460, rotY: Math.PI, isAI: true, lineNum: '163', company: 'METROPOL'
    });
  }

  getNearestVehicle(px, pz, maxDist = 4.0) {
    let best = null, bestD = maxDist;
    for (const v of this.vehicles) {
      const d = Math.hypot(px - v.x, pz - v.z);
      if (d < bestD) { bestD = d; best = v; }
    }
    return best;
  }

  update(dt, activeVehicle, player, world) {
    this.elapsed += dt;
    const blinkOn = Math.floor(this.elapsed * 2.5) % 2 === 0;

    for (const v of this.vehicles) {
      let braking = false;
      let steerInput = 0;

      if (v === activeVehicle) {
        // Player driving! WASD + Space (brake)
        v.isAI = false;
        braking = !!player.keys['Space'];
        const accelInput = player.keys['KeyW'] ? 1 : player.keys['KeyS'] ? -0.75 : 0;
        if (braking) {
          v.speed *= Math.pow(0.03, dt);
        } else {
          v.speed += accelInput * v.accel * dt;
          v.speed *= Math.pow(0.32, dt);
        }
        v.speed = Math.max(-13, Math.min(v.maxSpeed, v.speed));

        steerInput = (typeof player.analogSteer === 'number' && player.analogSteer !== 0)
          ? player.analogSteer
          : ((player.keys['KeyA'] ? 1 : 0) - (player.keys['KeyD'] ? 1 : 0));
        if (Math.abs(v.speed) > 0.25) {
          v.rotY += steerInput * (v.isBus ? 1.55 : 2.15) * dt * Math.sign(v.speed);
          player.noiseLevel = Math.max(player.noiseLevel, 1.3);
        }

        const nx = v.x + Math.sin(v.rotY) * v.speed * dt;
        const nz = v.z + Math.cos(v.rotY) * v.speed * dt;
        if (!player._hitsCollider(nx, 0.6, v.z, world)) v.x = nx;
        else v.speed *= -0.25;
        if (!player._hitsCollider(v.x, 0.6, nz, world)) v.z = nz;
        else v.speed *= -0.25;

        player.x = v.x;
        player.z = v.z;
        player.y = v.isBus ? 1.4 : 0.65;

        // Smoothly align camera behind the car looking forward!
        const desiredYaw = v.rotY + Math.PI;
        const diff = Math.atan2(Math.sin(desiredYaw - player.targetYaw), Math.cos(desiredYaw - player.targetYaw));
        player.targetYaw += diff * Math.min(1, dt * 6.5);
        player.targetPitch += (-0.22 - player.targetPitch) * Math.min(1, dt * 5);
      } else if (v.isAI) {
        // AI Bus cruising North (-Z) along one-way Av. Concejal Tribulato!
        v.speed = 9.5;
        v.z -= v.speed * dt;
        if (v.z < -95) v.z = 555; // loop cleanly back to Serrano
      } else {
        v.speed *= Math.pow(0.1, dt);
      }

      // Smooth front wheel steering + real wheel spin
      v.steerAngle = THREE.MathUtils.lerp(v.steerAngle, steerInput * 0.45, Math.min(1, dt * 10));
      for (const wh of v.wheels) {
        if (wh.isFront) wh.pivot.rotation.y = v.steerAngle;
        wh.spin.rotation.x += (v.speed * dt) / wh.radius;
      }

      // Suspension physics: braking pitch + cornering body roll + subtle idle vibration
      const targetPitch = braking && Math.abs(v.speed) > 1.5 ? 0.055 : 0;
      const targetRoll = -steerInput * Math.min(1, Math.abs(v.speed) / 14) * 0.055;
      v.chassis.rotation.x = THREE.MathUtils.lerp(v.chassis.rotation.x, targetPitch, Math.min(1, dt * 9));
      v.chassis.rotation.z = THREE.MathUtils.lerp(v.chassis.rotation.z, targetRoll, Math.min(1, dt * 9));
      v.chassis.position.y = (v === activeVehicle || v.isAI) ? Math.sin(this.elapsed * 32) * 0.008 : 0;

      // Brake lights, headlights & hazards
      v.brakeMat.emissiveIntensity = braking ? 2.2 : 0.25;
      v.blinkMat.emissiveIntensity = v.hazardsOn && blinkOn ? 2.0 : 0;
      v.spot.intensity = v.lightsOn ? (v.isBus ? 2.5 : 3.0) : 0;

      const targetY = getGroundHeightAt(v.x, v.z);
      v.y = THREE.MathUtils.lerp(typeof v.y === 'number' ? v.y : targetY, targetY, Math.min(1, dt * 14));
      v.root.position.set(v.x, v.y, v.z);
      v.root.rotation.y = v.rotY;
    }
  }
}
