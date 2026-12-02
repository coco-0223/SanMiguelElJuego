import * as THREE from 'three';
import { getGroundHeightAt } from './sanMiguelBlock.js';
import { WORLD_HALF } from './world.js';
import { ITEM_DEFS } from './loot.js';
import { createStyledNpcMesh } from './npcCharacter.js';
import { sound } from './audio.js';

const MAX_WEIGHT = 25;

export class Player {
  constructor(camera, scene) {
    this.camera = camera;
    this.scene = scene;

    // Position & orientation (spawns in 2nd-floor middle apartment of 1819 Rosetti, facing -Z toward Calle Rosetti!)
    this.x = 0;
    this.y = 3.2;
    this.z = 15.2;
    this.vy = 0;
    this.yaw = 0;
    this.pitch = -0.18;
    this.targetYaw = 0;
    this.targetPitch = -0.18;
    this.charFacing = 0;
    this.onGround = true;
    this.onWood = false;
    this.activeBridge = null;
    this.activeBranch = null;
    this.branchDistRatio = 0;
    this.peakFallY = 3.2;

    // Survival stats
    this.health = 100;
    this.hunger = 100;
    this.thirst = 100;
    this.rest = 100;
    this.stamina = 100;
    this.battery = 100;
    this.dead = false;
    this.deathReason = '';

    // Skills
    this.climbingLevel = 1;
    this.climbingXp = 0;
    this.strengthLevel = 1;
    this.strengthXp = 0;

    // Inventory (INFINITE RESOURCES MODE for testing)
    this.infiniteResources = true;
    this.inventory = {
      food: 99,
      water: 99,
      bandage: 99,
      wood: 99,
      rope: 99,
      can: 99,
      ladder: 99,
      crowbar: true
    };

    // Timed action (climbing, building, barricading)
    this.activeAction = null;

    // Build articulated 3rd-person character (same fluid skeleton as NPCs!)
    this.char = createStyledNpcMesh(0, 0x2563eb);
    const pack = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.42, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 })
    );
    pack.position.set(0, 0.24, -0.18);
    this.char.joints.spine.add(pack);
    this.mesh = this.char.root;
    this.animTime = 0;
    this.scene.add(this.mesh);

    // Flashlight attached to character chest/hand
    this.flashlightOn = false;
    this.flashlight = new THREE.SpotLight(0xfff4d6, 0, 34, Math.PI / 5, 0.45, 1.3);
    this.flashlight.position.set(0, 1.4, 0);
    this.flashlightTarget = new THREE.Object3D();
    this.scene.add(this.flashlight);
    this.scene.add(this.flashlightTarget);
    this.flashlight.target = this.flashlightTarget;

    // Input state
    this.keys = {};
    this.stepTimer = 0;
    this.walkPhase = 0;
    this.meleeCooldown = 0;
    this.hurtSoundCooldown = 0;
    this.noiseLevel = 0;
    this.inCar = false;
    this.flyMode = false;
  }

  _createCharacterMesh() {
    const group = new THREE.Group();

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xe2b49a, roughness: 0.8 });
    const jacketMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.85 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 });
    const packMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });

    const legGeo = new THREE.BoxGeometry(0.2, 0.76, 0.2);
    const leftLeg = new THREE.Mesh(legGeo, pantsMat);
    leftLeg.position.set(-0.14, 0.38, 0);
    leftLeg.castShadow = true;
    const rightLeg = new THREE.Mesh(legGeo, pantsMat);
    rightLeg.position.set(0.14, 0.38, 0);
    rightLeg.castShadow = true;
    group.add(leftLeg, rightLeg);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.68, 0.26), jacketMat);
    torso.position.y = 1.1;
    torso.castShadow = true;
    group.add(torso);

    // Mochila oculta temporalmente (sin recolección/inventario por ahora)
    if (false) {
    // Backpack + straps + front pocket
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.48, 0.18), packMat);
    pack.position.set(0, 1.12, 0.2);
    pack.castShadow = true;
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.06), new THREE.MeshStandardMaterial({ color: 0x5c280b }));
    pocket.position.set(0, -0.08, 0.11);
    pack.add(pocket);
    group.add(pack);
    }

    // Neck & jacket collar
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.12, 8), skinMat);
    neck.position.y = 1.44;
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.09, 0.28), new THREE.MeshStandardMaterial({ color: 0x1d4ed8 }));
    collar.position.y = 1.42;
    group.add(neck, collar);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), skinMat);
    head.position.y = 1.62;
    head.castShadow = true;
    // Hair & eyes
    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.34), new THREE.MeshStandardMaterial({ color: 0x291d14, roughness: 0.9 }));
    hair.position.set(0, 0.14, 0.01);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const lEye = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.03), eyeMat);
    lEye.position.set(-0.07, 0.02, -0.16);
    const rEye = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.03), eyeMat);
    rEye.position.set(0.07, 0.02, -0.16);
    head.add(hair, lEye, rEye);
    group.add(head);

    // Sneakers
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.8 });
    const lShoe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.28), shoeMat);
    lShoe.position.set(0, -0.34, -0.04);
    leftLeg.add(lShoe);
    const rShoe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.28), shoeMat);
    rShoe.position.set(0, -0.34, -0.04);
    rightLeg.add(rShoe);

    const armGeo = new THREE.BoxGeometry(0.15, 0.52, 0.15);
    const handGeo = new THREE.BoxGeometry(0.13, 0.13, 0.13);
    const leftArm = new THREE.Mesh(armGeo, jacketMat);
    leftArm.position.set(-0.34, 1.12, 0);
    leftArm.castShadow = true;
    const lHand = new THREE.Mesh(handGeo, skinMat);
    lHand.position.set(0, -0.3, 0);
    leftArm.add(lHand);
    const rightArm = new THREE.Mesh(armGeo, jacketMat);
    rightArm.position.set(0.34, 1.12, 0);
    rightArm.castShadow = true;
    const rHand = new THREE.Mesh(handGeo, skinMat);
    rHand.position.set(0, -0.3, 0);
    rightArm.add(rHand);
    group.add(leftArm, rightArm);

    group.userData = { leftLeg, rightLeg, leftArm, rightArm };
    return group;
  }

  startTimedAction(label, duration, onComplete, climbData = null) {
    if (this.activeAction) return false;
    this.activeAction = {
      label,
      duration,
      elapsed: 0,
      onComplete,
      climbData
    };
    return true;
  }

  gainClimbingXp(amount, notify) {
    this.climbingXp += amount;
    const needed = this.climbingLevel * 100;
    if (this.climbingXp >= needed) {
      this.climbingXp -= needed;
      this.climbingLevel++;
      sound.pickup();
      notify(`🧗 ¡Subiste a Trepado Nivel ${this.climbingLevel}! Ahora trepás más rápido y desbloqueás árboles con habilidad.`);
    }
  }

  gainStrengthXp(amount, notify) {
    this.strengthXp += amount;
    const needed = this.strengthLevel * 100;
    if (this.strengthXp >= needed) {
      this.strengthXp -= needed;
      this.strengthLevel++;
      sound.pickup();
      notify(`💪 ¡Subiste a Musculatura Nivel ${this.strengthLevel}! Más fuerza y resistencia.`);
    }
  }

  getWeight() {
    if (this.infiniteResources) return 5.0;
    let w = 0;
    w += this.inventory.food * ITEM_DEFS.food.weight;
    w += this.inventory.water * ITEM_DEFS.water.weight;
    w += this.inventory.bandage * ITEM_DEFS.bandage.weight;
    w += this.inventory.wood * ITEM_DEFS.wood.weight;
    w += this.inventory.rope * ITEM_DEFS.rope.weight;
    w += this.inventory.can * ITEM_DEFS.can.weight;
    w += this.inventory.ladder * ITEM_DEFS.ladder.weight;
    if (this.inventory.crowbar) w += ITEM_DEFS.crowbar.weight;
    return Math.round(w * 10) / 10;
  }

  getLookDir() {
    const dir = new THREE.Vector3(0, 0, -1);
    dir.applyEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'));
    return dir;
  }

  toggleFlashlight(notify) {
    if (!this.flashlightOn && this.battery <= 0) {
      notify('Sin batería en la linterna. Buscá pilas o colocá fogatas.', 'warn');
      return;
    }
    this.flashlightOn = !this.flashlightOn;
    this.flashlight.intensity = this.flashlightOn ? 3.6 : 0;
    sound.pickup();
  }

  eat(notify) {
    if (this.inventory.food <= 0) {
      notify('No tenés comida.', 'warn');
      return;
    }
    this.inventory.food--;
    this.hunger = Math.min(100, this.hunger + 40);
    // Eating ONLY restores hunger, NOT health!
    sound.eat();
    notify('Comiste algo. Hambre restaurada (para salud usá vendas [3]).');
  }

  heal(notify) {
    if (this.activeAction) return;
    if (this.inventory.bandage <= 0) {
      notify('No tenés vendas. Buscá en casas o en la ciudad.', 'warn');
      return;
    }
    if (this.health >= 100) {
      notify('Tu salud ya está completa.');
      return;
    }
    this.startTimedAction('Aplicando venda...', 2.5, () => {
      this.inventory.bandage--;
      this.health = Math.min(100, this.health + 38);
      sound.pickup();
      notify('🩹 Venda aplicada (+38 salud).');
    });
  }

  drink(notify) {
    if (this.inventory.water <= 0) {
      notify('No tenés agua.', 'warn');
      return;
    }
    this.inventory.water--;
    this.thirst = Math.min(100, this.thirst + 45);
    this.stamina = Math.min(100, this.stamina + 15);
    sound.drink();
    notify('Tomaste agua. Sed restaurada.');
  }

  takeDamage(amount, reason = 'Perdiste toda tu salud.', playSound = true) {
    if (this.dead) return;
    this.health = Math.max(0, this.health - amount);
    if (playSound && this.hurtSoundCooldown <= 0) {
      sound.hurt();
      this.hurtSoundCooldown = 1.1;
    }
    if (this.health <= 0) {
      this.dead = true;
      this.deathReason = reason;
    }
  }

  update(dt, world, building, notify) {
    if (this.dead) return;

    // Modo Vuelo Admin (tecla V): WASD mover, Q subir, R bajar, invisible
    if (this.flyMode && !this.inCar) {
      if (this.mesh) this.mesh.visible = false;
      this.yaw += (this.targetYaw - this.yaw) * Math.min(1, dt * 16);
      this.pitch += (this.targetPitch - this.pitch) * Math.min(1, dt * 16);

      const flySpeed = (this.keys['ShiftLeft'] || this.keys['ShiftRight']) ? 34 : 16;
      const fwdX = -Math.sin(this.yaw);
      const fwdZ = -Math.cos(this.yaw);
      const rightX = Math.cos(this.yaw);
      const rightZ = -Math.sin(this.yaw);

      let dx = 0, dz = 0, dy = 0;
      if (this.keys['KeyW']) { dx += fwdX; dz += fwdZ; }
      if (this.keys['KeyS']) { dx -= fwdX; dz -= fwdZ; }
      if (this.keys['KeyD']) { dx += rightX; dz += rightZ; }
      if (this.keys['KeyA']) { dx -= rightX; dz -= rightZ; }
      if (this.keys['KeyQ']) dy += 1;
      if (this.keys['KeyR']) dy -= 1;

      const hLen = Math.hypot(dx, dz);
      if (hLen > 0) {
        this.x += (dx / hLen) * flySpeed * dt;
        this.z += (dz / hLen) * flySpeed * dt;
      }
      this.y = Math.max(0.2, this.y + dy * flySpeed * 0.75 * dt);
      this.vy = 0;
      if (this.mesh) this.mesh.position.set(this.x, this.y, this.z);
      this._updateVisualsAndCamera(world);
      return;
    }

    if (this.hurtSoundCooldown > 0) this.hurtSoundCooldown -= dt;

    // Smooth camera rotation (prevents chaotic mouse jitter)
    const smooth = Math.min(1, dt * 16);
    this.yaw += (this.targetYaw - this.yaw) * smooth;
    this.pitch += (this.targetPitch - this.pitch) * smooth;

    this.noiseLevel = Math.max(0, this.noiseLevel - dt * 1.8);
    if (this.meleeCooldown > 0) this.meleeCooldown -= dt;

    // Survival ticks (no loud sound spam on gradual dehydration/starvation!)
    this.hunger = Math.max(0, this.hunger - dt * 0.35);
    this.thirst = Math.max(0, this.thirst - dt * 0.48);
    this.rest = Math.max(0, this.rest - dt * 0.22);
    if (this.hunger <= 0) this.takeDamage(dt * 2.5, 'Moriste de hambre.', false);
    if (this.thirst <= 0) this.takeDamage(dt * 3.2, 'Moriste de deshidratación.', false);

    // If driving the car, skip walking physics (handled by car controller)
    if (this.inCar) {
      this.mesh.visible = false;
      this._updateVisualsAndCamera(world);
      return;
    }
    this.mesh.visible = true;

    // Flashlight battery drain
    if (this.flashlightOn) {
      this.battery = Math.max(0, this.battery - dt * 1.4);
      if (this.battery <= 0) {
        this.flashlightOn = false;
        this.flashlight.intensity = 0;
        notify('Se acabó la batería de la linterna.', 'warn');
      }
    }

    // Handle active timed action (climbing or building)
    if (this.activeAction) {
      const act = this.activeAction;
      act.elapsed += dt;
      const progress = Math.min(1, act.elapsed / act.duration);

      if (act.climbData) {
        this.x = THREE.MathUtils.lerp(act.climbData.startX, act.climbData.endX, progress);
        this.z = THREE.MathUtils.lerp(act.climbData.startZ, act.climbData.endZ, progress);
        this.y = THREE.MathUtils.lerp(act.climbData.startY, act.climbData.endY, progress);
        this.vy = 0;
        this.peakFallY = this.y;
        this.animTime += dt * 1.6;
        this.char.updateAnimation(this.animTime, dt, 'walk');
      }

      if (progress >= 1) {
        this.activeAction = null;
        act.onComplete();
      }
      this._updateVisualsAndCamera(world);
      return;
    }

    // Weight penalty
    const weight = this.getWeight();
    const weightRatio = Math.min(1.2, weight / MAX_WEIGHT);
    const speedMult = Math.max(0.45, 1.0 - weightRatio * 0.48);

    // Movement vector
    let forward = 0;
    let right = 0;
    if (this.keys['KeyW']) forward += 1;
    if (this.keys['KeyS']) forward -= 1;
    if (this.keys['KeyD']) right += 1;
    if (this.keys['KeyA']) right -= 1;

    const moving = forward !== 0 || right !== 0;
    const wantsSprint = this.keys['ShiftLeft'] || this.keys['ShiftRight'];
    const sprinting = moving && wantsSprint && this.stamina > 5 && weightRatio < 1.0;

    if (sprinting) {
      this.stamina = Math.max(0, this.stamina - dt * (18 + weightRatio * 14));
      this.noiseLevel = Math.max(this.noiseLevel, 0.85);
    } else {
      this.stamina = Math.min(100, this.stamina + dt * (moving ? 6 : 16));
      if (moving) this.noiseLevel = Math.max(this.noiseLevel, 0.2);
    }

    const baseSpeed = sprinting ? 6.8 : 3.9;
    const speed = baseSpeed * speedMult;

    if (moving) {
      const len = Math.hypot(forward, right);
      forward /= len;
      right /= len;

      const sinY = Math.sin(this.yaw);
      const cosY = Math.cos(this.yaw);
      const moveX = -sinY * forward + cosY * right;
      const moveZ = -cosY * forward - sinY * right;

      this.charFacing = Math.atan2(-moveX, -moveZ);

      const nx = this.x + moveX * speed * dt;
      const nz = this.z + moveZ * speed * dt;

      if (!this._hitsCollider(nx, this.y, this.z, world)) this.x = nx;
      if (!this._hitsCollider(this.x, this.y, nz, world)) this.z = nz;

      this.x = Math.max(-WORLD_HALF + 2, Math.min(WORLD_HALF - 2, this.x));
      this.z = Math.max(-WORLD_HALF + 2, Math.min(WORLD_HALF - 2, this.z));

      // Walk animation & footsteps
      this.walkPhase += dt * (sprinting ? 11 : 7);
      if (this.onGround) {
        this.stepTimer -= dt * (sprinting ? 1.6 : 1.0);
        if (this.stepTimer <= 0) {
          sound.footstep(this.onWood);
          this.stepTimer = 0.45;
        }
      }
    }

    this.animTime += dt;
    const animMode = moving ? (sprinting ? 'run' : 'walk') : 'idle';
    this.char.updateAnimation(this.animTime, dt, animMode);

    // Jump
    if (this.keys['Space'] && this.onGround && this.stamina > 8) {
      this.vy = 6.8;
      this.onGround = false;
      this.stamina = Math.max(0, this.stamina - 8);
      this.peakFallY = this.y;
    }

    // Gravity & elevated support
    this.vy -= 17.5 * dt;
    this.y += this.vy * dt;

    if (this.y > this.peakFallY) {
      this.peakFallY = this.y;
    }

    const support = building.getElevatedSupport(this.x, this.y, this.z);
    let floorY = getGroundHeightAt(this.x, this.z);
    if (world && world.getPlazaHeightAt) {
      const plazaY = world.getPlazaHeightAt(this.x, this.z);
      if (plazaY !== null && plazaY > floorY) floorY = plazaY;
    }
    let landedOnWood = false;
    let bridge = null;
    let branch = null;
    let branchDistRatio = 0;

    if (support.y > floorY && this.vy <= 0 && this.y <= support.y + 0.35) {
      floorY = support.y;
      landedOnWood = support.onWood;
      bridge = support.bridge;
      branch = support.branch;
      branchDistRatio = support.branchDistRatio;
    }

    if (this.y <= floorY) {
      if (!this.onGround) {
        const fallDist = this.peakFallY - floorY;
        if (fallDist > 4.2) {
          const dmg = Math.round((fallDist - 3.8) * 11);
          this.takeDamage(dmg, 'Hasta donde sé, los humanos no vuelan. Intentá caer de menos alto.');
          notify(`¡Caída fuerte desde ${fallDist.toFixed(1)}m! (-${dmg} salud)`, 'danger');
        }
      }
      this.y = floorY;
      this.vy = 0;
      this.onGround = true;
      this.onWood = landedOnWood;
      this.activeBridge = bridge;
      this.activeBranch = branch;
      this.branchDistRatio = branchDistRatio;
      this.peakFallY = this.y;
    } else {
      this.onGround = false;
      this.activeBridge = null;
      this.activeBranch = null;
      this.branchDistRatio = 0;
    }

    this._updateVisualsAndCamera(world);
  }

  _updateVisualsAndCamera(world) {
    // Update 3D character transform (AnimatedNpcCharacter faces +Z, so +PI faces forward)
    this.mesh.position.set(this.x, this.y, this.z);
    this.mesh.rotation.y = this.charFacing + Math.PI;

    // Update flashlight
    const lookDir = this.getLookDir();
    this.flashlight.position.set(this.x, this.y + 1.45, this.z);
    this.flashlightTarget.position.set(
      this.x + lookDir.x * 10,
      this.y + 1.45 + lookDir.y * 10,
      this.z + lookDir.z * 10
    );

    // Check if player is indoors (under a roof/ceiling)
    let ceilingY = Infinity;
    for (const r of world.roofs) {
      if (
        Math.abs(this.x - r.x) <= r.halfW &&
        Math.abs(this.z - r.z) <= r.halfD &&
        r.y > this.y + 0.5 &&
        r.y < ceilingY
      ) {
        ceilingY = r.y;
      }
    }
    const isIndoors = ceilingY < Infinity;

    // Third-person orbital camera: wide outdoors (7.2m), snug & ceiling-safe indoors (3.2m)
    const camDist = isIndoors ? 3.2 : 7.2;
    const pivotY = this.y + 1.65;
    const offsetX = Math.sin(this.yaw) * Math.cos(this.pitch) * camDist;
    const offsetY = -Math.sin(this.pitch) * camDist + (isIndoors ? 0.55 : 1.35);
    const offsetZ = Math.cos(this.yaw) * Math.cos(this.pitch) * camDist;

    const targetCamX = this.x + offsetX;
    let targetCamY = Math.max(0.45, pivotY + offsetY);
    if (isIndoors) {
      targetCamY = Math.min(targetCamY, ceilingY - 0.38);
    }
    const targetCamZ = this.z + offsetZ;

    // Ray-march from player to desired camera position so walls NEVER block your view
    let finalX = this.x;
    let finalY = pivotY;
    let finalZ = this.z;
    const steps = 14;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const sx = this.x + (targetCamX - this.x) * t;
      const sy = pivotY + (targetCamY - pivotY) * t;
      const sz = this.z + (targetCamZ - this.z) * t;
      if (this._hitsCollider(sx, sy - 0.4, sz, world)) {
        break;
      }
      finalX = sx;
      finalY = sy;
      finalZ = sz;
    }

    this.camera.position.set(finalX, finalY, finalZ);
    this.camera.lookAt(this.x, pivotY, this.z);
  }

  _hitsCollider(x, y, z, world) {
    const r = 0.38;
    for (const c of world.colliders) {
      if (y + 0.2 >= c.maxY || y + 1.6 <= c.minY) continue;
      if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) {
        return true;
      }
    }
    for (const door of world.doors) {
      if (door.isOpen) continue;
      if (y > 2.4) continue;
      const dx = x - door.x;
      const dz = z - door.z;
      if (Math.abs(dx) < 0.95 && Math.abs(dz) < 0.38) {
        return true;
      }
    }
    return false;
  }
}
