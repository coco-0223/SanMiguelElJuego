import * as THREE from 'three';

/**
 * Articulated 3D AnimatedCharacter adapted from personajes_3d_animados_en_three_js.html
 * Hierarchy: root -> hips -> spine -> neck -> head
 *                 -> spine -> shoulderL/R -> elbowL/R
 *                 -> hips  -> hipL/R -> kneeL/R -> ankleL/R
 */
export class AnimatedNpcCharacter {
  constructor(styleOffset = 0) {
    this.styleOffset = styleOffset;
    this.root = new THREE.Group();
    this.baseHipY = 0.88;
    this.joints = {};

    const j = this.joints;
    j.hips = new THREE.Group();
    j.hips.position.y = this.baseHipY;
    this.root.add(j.hips);

    j.spine = new THREE.Group();
    j.spine.position.y = 0.08;
    j.hips.add(j.spine);

    j.neck = new THREE.Group();
    j.neck.position.y = 0.44;
    j.spine.add(j.neck);

    j.head = new THREE.Group();
    j.head.position.y = 0.07;
    j.neck.add(j.head);

    // Arms
    j.shoulderL = new THREE.Group(); j.shoulderL.position.set(0.22, 0.39, 0); j.spine.add(j.shoulderL);
    j.elbowL = new THREE.Group(); j.elbowL.position.set(0, -0.26, 0); j.shoulderL.add(j.elbowL);
    j.shoulderR = new THREE.Group(); j.shoulderR.position.set(-0.22, 0.39, 0); j.spine.add(j.shoulderR);
    j.elbowR = new THREE.Group(); j.elbowR.position.set(0, -0.26, 0); j.shoulderR.add(j.elbowR);

    // Legs
    j.hipL = new THREE.Group(); j.hipL.position.set(0.11, -0.02, 0); j.hips.add(j.hipL);
    j.kneeL = new THREE.Group(); j.kneeL.position.set(0, -0.40, 0); j.hipL.add(j.kneeL);
    j.ankleL = new THREE.Group(); j.ankleL.position.set(0, -0.38, 0); j.kneeL.add(j.ankleL);

    j.hipR = new THREE.Group(); j.hipR.position.set(-0.11, -0.02, 0); j.hips.add(j.hipR);
    j.kneeR = new THREE.Group(); j.kneeR.position.set(0, -0.40, 0); j.hipR.add(j.kneeR);
    j.ankleR = new THREE.Group(); j.ankleR.position.set(0, -0.38, 0); j.kneeR.add(j.ankleR);
  }

  enableShadows() {
    this.root.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
  }

  updateAnimation(time, dt, mode = 'idle') {
    const t = time + this.styleOffset;
    const j = this.joints;
    const lerp = Math.min(1, dt * 10);

    let hipY = this.baseHipY;
    let spineX = 0, spineY = 0, headY = 0;
    let shLX = 0, shLZ = 0.08, elLX = -0.1;
    let shRX = 0, shRZ = -0.08, elRX = -0.1;
    let hipLX = 0, kneeLX = 0, hipRX = 0, kneeRX = 0;

    if (mode === 'run') {
      const r = t * 11.5;
      hipY = this.baseHipY + Math.abs(Math.sin(r)) * 0.09 - 0.03;
      spineY = Math.sin(r) * 0.16;
      spineX = 0.24; // athletic forward lean!
      hipLX = Math.sin(r) * 0.92;
      kneeLX = Math.max(0, -Math.cos(r)) * 1.15;
      hipRX = -Math.sin(r) * 0.92;
      kneeRX = Math.max(0, Math.cos(r)) * 1.15;
      shLX = -Math.sin(r) * 0.85;
      elLX = -1.1 - Math.max(0, Math.sin(r)) * 0.3;
      shRX = Math.sin(r) * 0.85;
      elRX = -1.1 - Math.max(0, -Math.sin(r)) * 0.3;
    } else if (mode === 'walk') {
      const w = t * 6.5;
      hipY = this.baseHipY + Math.abs(Math.sin(w)) * 0.05;
      spineY = Math.sin(w) * 0.1;
      spineX = 0.06;
      hipLX = Math.sin(w) * 0.55;
      kneeLX = Math.max(0, -Math.cos(w)) * 0.72;
      hipRX = -Math.sin(w) * 0.55;
      kneeRX = Math.max(0, Math.cos(w)) * 0.72;
      shLX = -Math.sin(w) * 0.48;
      elLX = -0.25 - Math.max(0, Math.sin(w)) * 0.35;
      shRX = Math.sin(w) * 0.48;
      elRX = -0.25 - Math.max(0, -Math.sin(w)) * 0.35;
    } else {
      // Natural breathing idle
      hipY = this.baseHipY + Math.sin(t * 2.2) * 0.015;
      headY = Math.sin(t * 0.9) * 0.18;
      shLZ = 0.1 + Math.sin(t * 2.2) * 0.02;
      shRZ = -0.1 - Math.sin(t * 2.2) * 0.02;
    }

    j.hips.position.y = THREE.MathUtils.lerp(j.hips.position.y, hipY, lerp);
    j.spine.rotation.x = THREE.MathUtils.lerp(j.spine.rotation.x, spineX, lerp);
    j.spine.rotation.y = THREE.MathUtils.lerp(j.spine.rotation.y, spineY, lerp);
    j.head.rotation.y = THREE.MathUtils.lerp(j.head.rotation.y, headY, lerp);

    j.shoulderL.rotation.x = THREE.MathUtils.lerp(j.shoulderL.rotation.x, shLX, lerp);
    j.shoulderL.rotation.z = THREE.MathUtils.lerp(j.shoulderL.rotation.z, shLZ, lerp);
    j.elbowL.rotation.x = THREE.MathUtils.lerp(j.elbowL.rotation.x, elLX, lerp);
    j.shoulderR.rotation.x = THREE.MathUtils.lerp(j.shoulderR.rotation.x, shRX, lerp);
    j.shoulderR.rotation.z = THREE.MathUtils.lerp(j.shoulderR.rotation.z, shRZ, lerp);
    j.elbowR.rotation.x = THREE.MathUtils.lerp(j.elbowR.rotation.x, elRX, lerp);

    j.hipL.rotation.x = THREE.MathUtils.lerp(j.hipL.rotation.x, hipLX, lerp);
    j.kneeL.rotation.x = THREE.MathUtils.lerp(j.kneeL.rotation.x, kneeLX, lerp);
    j.hipR.rotation.x = THREE.MathUtils.lerp(j.hipR.rotation.x, hipRX, lerp);
    j.kneeR.rotation.x = THREE.MathUtils.lerp(j.kneeR.rotation.x, kneeRX, lerp);
  }
}

export function createStyledNpcMesh(variantIndex, shirtColor) {
  const char = new AnimatedNpcCharacter(variantIndex * 1.15);
  const j = char.joints;
  const isUrban = variantIndex % 2 === 0;

  const skinPalette = [0xf1c29b, 0xdfb195, 0x8d5524, 0xc68642];
  const matSkin = new THREE.MeshStandardMaterial({
    color: skinPalette[variantIndex % skinPalette.length],
    roughness: 0.65,
    flatShading: !isUrban
  });
  const matHair = new THREE.MeshStandardMaterial({ color: 0x1e1410, roughness: 0.65, flatShading: !isUrban });
  const matTop = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.55, flatShading: !isUrban });
  const matPants = new THREE.MeshStandardMaterial({
    color: isUrban ? 0x262b38 : 0x454f5e,
    roughness: 0.75,
    flatShading: !isUrban
  });
  const matShoe = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.6 });
  const matSole = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
  const matEye = new THREE.MeshBasicMaterial({ color: 0x111827 });

  // Pelvis & Torso
  const pelvis = new THREE.Mesh(
    isUrban ? new THREE.SphereGeometry(0.15, 14, 12) : new THREE.CylinderGeometry(0.15, 0.16, 0.14, 7),
    matPants
  );
  j.hips.add(pelvis);

  const torso = new THREE.Mesh(
    isUrban ? new THREE.CapsuleGeometry(0.14, 0.24, 8, 12) : new THREE.CylinderGeometry(0.18, 0.14, 0.44, 7),
    matTop
  );
  torso.position.y = 0.23;
  j.spine.add(torso);

  // Neck & Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 8), matSkin);
  neck.position.y = 0.04;
  j.neck.add(neck);

  const head = new THREE.Mesh(
    isUrban ? new THREE.SphereGeometry(0.155, 16, 14) : new THREE.IcosahedronGeometry(0.165, 1),
    matSkin
  );
  head.position.y = 0.14;
  j.head.add(head);

  // Eyes
  for (const ex of [-0.055, 0.055]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.028, 0.02), matEye);
    eye.position.set(ex, 0.15, 0.145);
    j.head.add(eye);
  }

  // Hair / Accessories (headphones or cap!)
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.162, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), matHair);
  hairCap.position.set(0, 0.15, -0.01);
  j.head.add(hairCap);

  if (isUrban) {
    const matHeadphone = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3, metalness: 0.3 });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.016, 8, 18, Math.PI), matHeadphone);
    band.position.y = 0.15;
    j.head.add(band);
  } else {
    const capVisor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.12), new THREE.MeshStandardMaterial({ color: 0xe9c46a, flatShading: true }));
    capVisor.position.set(0, 0.21, 0.14);
    j.head.add(capVisor);
  }

  // Articulated Arms
  const buildArm = (sh, el) => {
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.18, 6, 8), matTop);
    upper.position.y = -0.13;
    sh.add(upper);
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.17, 6, 8), matSkin);
    fore.position.y = -0.12;
    el.add(fore);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), matSkin);
    hand.position.y = -0.24;
    el.add(hand);
  };
  buildArm(j.shoulderL, j.elbowL);
  buildArm(j.shoulderR, j.elbowR);

  // Articulated Legs + Chunky Sneakers
  const buildLeg = (hip, knee, ankle) => {
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.24, 6, 10), matPants);
    thigh.position.y = -0.20;
    hip.add(thigh);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.062, 0.35, 10), matPants);
    shin.position.y = -0.18;
    knee.add(shin);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.075, 0.23), matShoe);
    shoe.position.set(0, -0.03, 0.045);
    ankle.add(shoe);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.25), matSole);
    sole.position.set(0, -0.072, 0.045);
    ankle.add(sole);
  };
  buildLeg(j.hipL, j.kneeL, j.ankleL);
  buildLeg(j.hipR, j.kneeR, j.ankleR);

  char.enableShadows();
  return char;
}
