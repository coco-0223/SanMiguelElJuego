import * as THREE from 'three';
import { WORLD_HALF } from './world.js';
import { sound } from './audio.js';

export class ZombieManager {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    this.zombies = [];
    this._spawnWorldZombies();
  }

  _createZombieMesh() {
    const group = new THREE.Group();

    const skinMat = new THREE.MeshStandardMaterial({ color: 0x6b7f5e, roughness: 0.9 });
    const shirtColors = [0x3b4252, 0x4c3535, 0x3b4d3b, 0x4a4438];
    const shirtMat = new THREE.MeshStandardMaterial({
      color: shirtColors[Math.floor(Math.random() * shirtColors.length)],
      roughness: 0.95
    });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x242933, roughness: 0.95 });

    // Legs
    const legGeo = new THREE.BoxGeometry(0.22, 0.78, 0.22);
    const leftLeg = new THREE.Mesh(legGeo, pantsMat);
    leftLeg.position.set(-0.15, 0.39, 0);
    leftLeg.castShadow = true;
    const rightLeg = new THREE.Mesh(legGeo, pantsMat);
    rightLeg.position.set(0.15, 0.39, 0);
    rightLeg.castShadow = true;
    group.add(leftLeg, rightLeg);

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.72, 0.28), shirtMat);
    torso.position.y = 1.12;
    torso.castShadow = true;
    group.add(torso);

    // Head + face details (pale eyes & dark mouth)
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.36), skinMat);
    head.position.y = 1.68;
    head.castShadow = true;
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xd9f99d });
    const lEye = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.04), eyeMat);
    lEye.position.set(-0.08, 0.04, 0.18);
    const rEye = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.04), eyeMat);
    rEye.position.set(0.08, 0.04, 0.18);
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.04), new THREE.MeshBasicMaterial({ color: 0x2a1414 }));
    mouth.position.set(0, -0.07, 0.18);
    head.add(lEye, rEye, mouth);
    group.add(head);

    // Belt & dark shoes
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.09, 0.3), new THREE.MeshStandardMaterial({ color: 0x1c1917 }));
    belt.position.y = 0.78;
    group.add(belt);
    const zShoeMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.95 });
    const zlShoe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.28), zShoeMat);
    zlShoe.position.set(0, -0.34, 0.04);
    leftLeg.add(zlShoe);
    const zrShoe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.28), zShoeMat);
    zrShoe.position.set(0, -0.34, 0.04);
    rightLeg.add(zrShoe);

    // Neck & tattered shirt stain
    const zNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.12, 6), skinMat);
    zNeck.position.y = 1.48;
    const stain = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.03), new THREE.MeshStandardMaterial({ color: 0x3b1818, roughness: 1 }));
    stain.position.set(0.1, 1.15, 0.15);
    group.add(zNeck, stain);

    // Outstretched zombie arms
    const armGeo = new THREE.BoxGeometry(0.16, 0.16, 0.62);
    const leftArm = new THREE.Mesh(armGeo, skinMat);
    leftArm.position.set(-0.34, 1.32, 0.28);
    const rightArm = new THREE.Mesh(armGeo, skinMat);
    rightArm.position.set(0.34, 1.32, 0.28);
    group.add(leftArm, rightArm);

    group.userData = { leftLeg, rightLeg, leftArm, rightArm };
    return group;
  }

  _spawnZombie(x, z) {
    const mesh = this._createZombieMesh();
    mesh.position.set(x, 0, z);
    this.scene.add(mesh);

    this.zombies.push({
      x,
      z,
      vx: 0,
      vz: 0,
      rotY: Math.random() * Math.PI * 2,
      speed: 1.35 + Math.random() * 0.45, // classic slow relentless walker
      hp: 100,
      dead: false,
      alerted: false,
      wanderAngle: Math.random() * Math.PI * 2,
      wanderTimer: 2 + Math.random() * 5,
      attackCooldown: 0,
      stunTimer: 0,
      groanTimer: 4 + Math.random() * 12,
      walkPhase: Math.random() * Math.PI * 2,
      mesh
    });
  }

  _isValidSpawn(x, z) {
    // Never spawn inside player's house or right outside its door
    if (Math.abs(x) < 12 && Math.abs(z) < 12) return false;
    for (const c of this.world.colliders) {
      if (x > c.minX - 0.6 && x < c.maxX + 0.6 && z > c.minZ - 0.6 && z < c.maxZ + 0.6) {
        return false;
      }
    }
    return true;
  }

  _spawnInRect(count, minX, maxX, minZ, maxZ) {
    let spawned = 0;
    let tries = 0;
    while (spawned < count && tries < count * 12) {
      tries++;
      const x = minX + Math.random() * (maxX - minX);
      const z = minZ + Math.random() * (maxZ - minZ);
      if (this._isValidSpawn(x, z)) {
        this._spawnZombie(x, z);
        spawned++;
      }
    }
  }

  _spawnWorldZombies() {
    // Dense in city
    this._spawnInRect(22, -75, 75, -80, -30);
    this._spawnInRect(28, -80, 80, -148, -80);
    // Moderate in suburbs
    this._spawnInRect(13, -65, 65, -26, 24);
    // Sparse in forest (360-degree threat, but low density)
    this._spawnInRect(16, -120, 120, 30, 140);
  }

  alertNear(x, z, radius) {
    const r2 = radius * radius;
    for (const zb of this.zombies) {
      if (zb.dead) continue;
      const dx = zb.x - x;
      const dz = zb.z - z;
      if (dx * dx + dz * dz <= r2) {
        zb.alerted = true;
      }
    }
  }

  // Emergency shove/melee in front of player
  meleeHit(px, py, pz, lookDir, damage, knockback) {
    let hitAny = false;
    for (const zb of this.zombies) {
      if (zb.dead) continue;
      const dx = zb.x - px;
      const dz = zb.z - pz;
      const dist = Math.hypot(dx, dz);
      if (dist > 2.5 || Math.abs(py - 0.8) > 2.2) continue;

      const dot = (dx / Math.max(0.01, dist)) * lookDir.x + (dz / Math.max(0.01, dist)) * lookDir.z;
      if (dot < 0.35) continue;

      zb.hp -= damage;
      zb.stunTimer = 0.85;
      zb.vx = (dx / Math.max(0.01, dist)) * knockback;
      zb.vz = (dz / Math.max(0.01, dist)) * knockback;
      zb.alerted = true;
      hitAny = true;

      if (zb.hp <= 0) {
        zb.dead = true;
        zb.mesh.rotation.x = -Math.PI / 2;
        zb.mesh.position.y = 0.2;
      }
    }
    return hitAny;
  }

  update(dt, player, noiseLevel, isNight, notify) {
    let nearbyCount = 0;

    for (const zb of this.zombies) {
      if (zb.dead) continue;

      const dx = player.x - zb.x;
      const dz = player.z - zb.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 28) nearbyCount++;

      if (zb.attackCooldown > 0) zb.attackCooldown -= dt;

      // Stunned / knocked back
      if (zb.stunTimer > 0) {
        zb.stunTimer -= dt;
        const nx = zb.x + zb.vx * dt;
        const nz = zb.z + zb.vz * dt;
        if (!this._hitsCollider(nx, nz)) {
          zb.x = nx;
          zb.z = nz;
        }
        zb.vx *= 0.85;
        zb.vz *= 0.85;
        zb.mesh.position.set(zb.x, 0, zb.z);
        continue;
      }

      // Detection: high trees hide you from zombies below!
      let detectRange = isNight ? 13 : 18;
      if (player.y > 7.2) {
        detectRange = 5.5; // very hard to spot high up in tall/giant trees
      } else if (player.y > 2.5) {
        detectRange = 10;
      }
      detectRange += noiseLevel * 12;

      if (dist < detectRange) {
        zb.alerted = true;
      } else if (dist > 34) {
        zb.alerted = false;
      }

      // Ambient groans
      zb.groanTimer -= dt;
      if (zb.groanTimer <= 0 && dist < 24) {
        sound.zombieGroan(dist);
        zb.groanTimer = 5 + Math.random() * 10;
      }

      let moveX = 0;
      let moveZ = 0;

      if (zb.alerted) {
        // Relentlessly walk toward player's XZ
        if (dist > 0.95) {
          moveX = (dx / dist) * zb.speed;
          moveZ = (dz / dist) * zb.speed;
          zb.rotY = Math.atan2(dx, dz);
        }
      } else {
        // Never sleeps — always wandering slowly
        zb.wanderTimer -= dt;
        if (zb.wanderTimer <= 0) {
          zb.wanderAngle += (Math.random() - 0.5) * 1.8;
          zb.wanderTimer = 3 + Math.random() * 5;
        }
        moveX = Math.sin(zb.wanderAngle) * (zb.speed * 0.45);
        moveZ = Math.cos(zb.wanderAngle) * (zb.speed * 0.45);
        zb.rotY = zb.wanderAngle;
      }

      // Check closed / barricaded doors
      let blockedByDoor = false;
      for (const door of this.world.doors) {
        if (door.isOpen) continue;
        const ddx = door.x - zb.x;
        const ddz = door.z - zb.z;
        const dDist = Math.hypot(ddx, ddz);
        if (dDist < 1.35) {
          blockedByDoor = true;
          if (zb.alerted && zb.attackCooldown <= 0) {
            zb.attackCooldown = 1.4;
            if (door.barricadeHp > 0) {
              door.barricadeHp -= 14;
              sound.hit();
              if (door.barricadeHp <= 0) {
                door.barricadeHp = 0;
                door.barricadeMesh.visible = false;
                door.isOpen = true;
                door.pivot.rotation.y = door.rotY + Math.PI * 0.48;
                sound.woodSnap();
                notify('¡Los zombies rompieron una barricada!', 'danger');
              }
            } else {
              // Unbarricaded closed door gets pushed open quickly
              door.isOpen = true;
              door.pivot.rotation.y = door.rotY + Math.PI * 0.48;
              sound.woodCreak();
            }
          }
          break;
        }
      }

      if (!blockedByDoor) {
        const nx = zb.x + moveX * dt;
        const nz = zb.z + moveZ * dt;
        if (!this._hitsCollider(nx, zb.z)) zb.x = nx;
        else zb.wanderAngle += 1.2;

        if (!this._hitsCollider(zb.x, nz)) zb.z = nz;
        else zb.wanderAngle -= 1.2;

        zb.x = Math.max(-WORLD_HALF + 2, Math.min(WORLD_HALF - 2, zb.x));
        zb.z = Math.max(-WORLD_HALF + 2, Math.min(WORLD_HALF - 2, zb.z));
      }

      // If player is inside the car, zombies CANNOT hurt the player!
      if (player.inCar) {
        if (dist < 2.2) {
          // Car pushes zombies aside cleanly
          const push = 8.5;
          zb.vx = (-dx / Math.max(0.1, dist)) * push;
          zb.vz = (-dz / Math.max(0.1, dist)) * push;
          zb.stunTimer = 0.6;
        }
      } else if (dist < 0.88 && player.y < 1.1 && zb.attackCooldown <= 0) {
        // Attack player ONLY on literal physical contact, and NEVER if in a tree (y >= 1.1)
        zb.attackCooldown = 1.15;
        player.takeDamage(20, 'Te comieron los zombies.');
      }

      // Shamble animation
      zb.walkPhase += dt * (zb.alerted ? 5.2 : 2.6);
      const { leftLeg, rightLeg, leftArm, rightArm } = zb.mesh.userData;
      leftLeg.rotation.x = Math.sin(zb.walkPhase) * 0.45;
      rightLeg.rotation.x = -Math.sin(zb.walkPhase) * 0.45;
      leftArm.rotation.x = Math.sin(zb.walkPhase * 0.5) * 0.12;
      rightArm.rotation.x = -Math.sin(zb.walkPhase * 0.5) * 0.12;

      zb.mesh.position.set(zb.x, 0, zb.z);
      zb.mesh.rotation.y = zb.rotY;
    }

    return nearbyCount;
  }

  _hitsCollider(x, z) {
    const r = 0.42;
    for (const c of this.world.colliders) {
      if (c.minY > 2.0) continue;
      if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) {
        return true;
      }
    }
    return false;
  }
}
