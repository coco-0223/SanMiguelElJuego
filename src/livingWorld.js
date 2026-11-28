import * as THREE from 'three';
import { SHOPS_DATA, NPCS_DATA } from './data/livingWorldData.js';
import { createStyledNpcMesh } from './npcCharacter.js';
import { sound } from './audio.js';

function createShopStatusCanvas(name, isOpen, needsSupply) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 140;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(12, 16, 24, 0.9)';
  ctx.fillRect(0, 0, 512, 140);
  ctx.strokeStyle = isOpen ? '#22c55e' : '#ef4444';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 132);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(name, 256, 48);

  ctx.fillStyle = isOpen ? '#4ade80' : '#f87171';
  ctx.font = '900 32px sans-serif';
  ctx.fillText(isOpen ? (needsSupply ? 'ABIERTO · ¡NECESITA STOCK!' : 'ABIERTO') : 'CERRADO', 256, 102);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class LivingWorld {
  constructor(scene) {
    this.scene = scene;
    this.shops = SHOPS_DATA.map((s) => ({
      ...s,
      stock: { ...s.stock },
      isOpen: true,
      signSprite: null
    }));
    this.npcs = [];
    this.playerMoney = 500;
    this.carryingCrateForShopId = null; // Active delivery job

    this._buildShopMarkers();
    this._buildNpcs();
  }

  _buildShopMarkers() {
    for (const shop of this.shops) {
      const mat = new THREE.SpriteMaterial({
        map: createShopStatusCanvas(shop.name, true, false),
        transparent: true
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(shop.x, 4.4, shop.z);
      sprite.scale.set(4.6, 1.25, 1);
      this.scene.add(sprite);
      shop.signSprite = sprite;
    }
  }

  _refreshShopSign(shop) {
    if (!shop.signSprite) return;
    const totalStock = Object.values(shop.stock).reduce((a, b) => a + b, 0);
    const needsSupply = !shop.isSupplier && totalStock <= 4;
    shop.signSprite.material.map.dispose();
    shop.signSprite.material.map = createShopStatusCanvas(shop.name, shop.isOpen, needsSupply);
    shop.signSprite.material.needsUpdate = true;
  }

  onPeriodChanged(periodId) {
    for (const shop of this.shops) {
      shop.isOpen = shop.openPeriods.includes(periodId);
      this._refreshShopSign(shop);
    }
  }

  _createNpcMesh(shirtColor) {
    const g = new THREE.Group();
    const skin = new THREE.MeshStandardMaterial({ color: 0xdfb195, roughness: 0.85 });
    const shirt = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.9 });
    const pants = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 });

    const legGeo = new THREE.BoxGeometry(0.18, 0.74, 0.18);
    const lLeg = new THREE.Mesh(legGeo, pants); lLeg.position.set(-0.12, 0.37, 0);
    const rLeg = new THREE.Mesh(legGeo, pants); rLeg.position.set(0.12, 0.37, 0);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.66, 0.24), shirt); torso.position.y = 1.08;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), skin); head.position.y = 1.58;
    g.add(lLeg, rLeg, torso, head);
    g.userData = { lLeg, rLeg };
    return g;
  }

  _buildNpcs() {
    this.elapsed = 0;
    // 1. Named neighborhood NPCs (8)
    NPCS_DATA.forEach((cfg, idx) => {
      const char = createStyledNpcMesh(idx, cfg.shirtColor);
      char.root.position.set(cfg.home.x, 0.12, cfg.home.z);
      this.scene.add(char.root);
      this.npcs.push({
        ...cfg,
        x: cfg.home.x,
        z: cfg.home.z,
        rotY: 0,
        speed: cfg.trait === 'apurado' ? 2.8 : 1.85,
        walkPhase: Math.random() * 6,
        waitTimer: 2 + Math.random() * 5,
        lastShopResult: 'ok',
        char,
        mesh: char.root
      });
    });

    // 2. Extra dynamic neighborhood pedestrians (16 more -> 24 total!)
    const extraColors = [0x3b82f6, 0x10b981, 0xf59e0b, 0xef4444, 0x8b5cf6, 0xec4899, 0x14b8a6, 0x64748b];
    const waypoints = [
      { x: -46, z: 6 }, { x: 46, z: 6 }, { x: 148, z: 6 },
      { x: -46, z: 86 }, { x: 46, z: 86 }, { x: 148, z: 86 },
      { x: 64, z: 10 }, { x: 174, z: -14 }, { x: 48, z: 46 }
    ];
    for (let i = 0; i < 16; i++) {
      const wp = waypoints[i % waypoints.length];
      const sx = wp.x + (Math.random() - 0.5) * 16;
      const sz = wp.z + (Math.random() - 0.5) * 10;
      const char = createStyledNpcMesh(8 + i, extraColors[i % extraColors.length]);
      char.root.position.set(sx, 0.12, sz);
      this.scene.add(char.root);
      this.npcs.push({
        id: `npc_extra_${i}`,
        name: `Vecino ${i + 1}`,
        role: 'Peatón de San Miguel',
        trait: i % 2 === 0 ? 'buena_onda' : 'apurado',
        home: { x: sx, z: sz },
        schedule: { manana: 'roam', tarde: 'roam', noche: 'roam', madrugada: 'home' },
        roamTarget: waypoints[(i + 3) % waypoints.length],
        x: sx,
        z: sz,
        rotY: 0,
        speed: 1.7 + (i % 3) * 0.45,
        walkPhase: Math.random() * 6,
        waitTimer: 3 + Math.random() * 6,
        lastShopResult: 'ok',
        char,
        mesh: char.root
      });
    }
  }

  _getActiveNpcCountForHour(h) {
    if (h >= 7 && h < 15) return 24;   // 07:00 - 15:00: bastantes NPCs
    if (h >= 15 && h < 21) return 14;  // 15:00 - 21:00: un poco menos
    if (h >= 21 && h < 23) return 6;   // 21:00 - 23:00: menos
    return 2;                          // 23:00 - 06:59: casi nadie
  }

  getNearestShop(px, pz, maxDist = 4.2) {
    let best = null, bestD = maxDist;
    for (const s of this.shops) {
      const d = Math.hypot(px - s.x, pz - s.z);
      if (d < bestD) { bestD = d; best = s; }
    }
    return best;
  }

  getNearestNpc(px, pz, maxDist = 3.2) {
    let best = null, bestD = maxDist;
    for (const n of this.npcs) {
      const d = Math.hypot(px - n.x, pz - n.z);
      if (d < bestD) { bestD = d; best = n; }
    }
    return best;
  }

  interactWithShop(shop, notify) {
    if (!shop.isOpen) {
      notify(`🔒 ${shop.name} está CERRADO en esta franja horaria.`, 'warn');
      return;
    }
    if (shop.isSupplier) {
      // Pick up delivery crate for the shop that needs stock most!
      const needy = this.shops
        .filter((s) => !s.isSupplier)
        .sort((a, b) => Object.values(a.stock).reduce((x, y) => x + y, 0) - Object.values(b.stock).reduce((x, y) => x + y, 0))[0];
      if (!needy) return;
      this.carryingCrateForShopId = needy.id;
      sound.pickup();
      notify(`📦 Retiraste un pedido de stock para llevar a ${needy.name} (Paga $${needy.supplyReward}).`);
      return;
    }

    // Delivering a supply crate?
    if (this.carryingCrateForShopId === shop.id) {
      this.carryingCrateForShopId = null;
      const totalBefore = Object.values(shop.stock).reduce((a, b) => a + b, 0);
      const bonus = totalBefore <= 2 ? 150 : 0;
      const pay = shop.supplyReward + bonus;
      this.playerMoney += pay;
      for (const k of Object.keys(shop.stock)) {
        shop.stock[k] = Math.min(shop.maxStock, shop.stock[k] + 4);
      }
      this._refreshShopSign(shop);
      sound.build();
      notify(`💵 ¡Entregaste el stock en ${shop.name}! Ganaste $${pay}${bonus ? ' (¡bonus por demanda alta!)' : ''}.`);
      return;
    }

    const totalStock = Object.values(shop.stock).reduce((a, b) => a + b, 0);
    if (totalStock <= 4) {
      notify(`📣 ${shop.name}: "¡Nos estamos quedando sin stock! Traé un pedido del Proveedor España y te pagamos $${shop.supplyReward}."`, 'warn');
    } else {
      notify(`🏪 ${shop.name} está ABIERTO y bien abastecido (Stock: ${totalStock}).`);
    }
  }

  talkToNpc(npc, periodLabel, notify) {
    const prefix = `${npc.name} (${npc.role}):`;
    if (npc.lastShopResult === 'closed') {
      const lines = {
        quejoso: `"${prefix} ¡Qué bronca! Fui al local y estaba cerrado a esta hora (${periodLabel})."`,
        apurado: `"${prefix} ¡Estaba cerrado! No tengo tiempo, me voy a otro lado."`,
        charlatan: `"${prefix} Qué lástima, che, me encontré la persiana baja en plena ${periodLabel}."`,
        buena_onda: `"${prefix} Uhh estaba cerrado, volveré más tarde, ¡todo bien!"`
      };
      notify(lines[npc.trait] || lines.buena_onda);
      return;
    }
    if (npc.lastShopResult === 'out_of_stock') {
      notify(`"${prefix} Fui a comprar pero no tenían stock... ¡ojalá alguien los abastezca!"`, 'warn');
      return;
    }
    const greetings = {
      buena_onda: `"${prefix} ¡Buena ${periodLabel}! Qué lindo se ve el barrio hoy."`,
      apurado: `"${prefix} Disculpá, ando a las corridas esta ${periodLabel}."`,
      charlatan: `"${prefix} ¿Todo bien? Justo pasaba por Rosetti, en Rocío siempre atienden de diez."`,
      quejoso: `"${prefix} Esta ${periodLabel} está pesada... ¡y mirá cómo están las veredas!"`
    };
    notify(greetings[npc.trait] || greetings.buena_onda);
  }

  update(dt, periodId, currentHours = 10, player = null, activeVehicle = null) {
    this.elapsed += dt;
    const activeLimit = this._getActiveNpcCountForHour(currentHours);
    const roamWaypoints = [
      { x: -46, z: 6 }, { x: 46, z: 6 }, { x: 148, z: 6 },
      { x: -46, z: 86 }, { x: 46, z: 86 }, { x: 148, z: 86 },
      { x: 64, z: 10 }, { x: 174, z: -14 }, { x: 48, z: 46 }
    ];

    for (let i = 0; i < this.npcs.length; i++) {
      const npc = this.npcs[i];
      const isActive = i < activeLimit;
      npc.mesh.visible = isActive;
      if (!isActive) continue;

      const targetKey = npc.schedule[periodId] || 'home';
      let tx = npc.home.x;
      let tz = npc.home.z;
      let targetShop = null;

      if (targetKey === 'roam' && npc.roamTarget) {
        tx = npc.roamTarget.x;
        tz = npc.roamTarget.z;
      } else if (targetKey !== 'home') {
        targetShop = this.shops.find((s) => s.id === targetKey);
        if (targetShop) {
          tx = targetShop.x + Math.sin(npc.walkPhase) * 1.5;
          tz = targetShop.z;
        }
      }

      const dx = tx - npc.x;
      const dz = tz - npc.z;
      const dist = Math.hypot(dx, dz);
      const isWalking = dist > 1.8;

      if (isWalking) {
        const vx = (dx / dist) * npc.speed;
        const vz = (dz / dist) * npc.speed;
        npc.x += vx * dt;
        npc.z += vz * dt;
        npc.rotY = Math.atan2(dx, dz);
        npc.walkPhase += dt * 4;
      } else {
        npc.waitTimer -= dt;
        if (targetKey === 'roam' && npc.waitTimer <= 0) {
          npc.waitTimer = 4 + Math.random() * 6;
          npc.roamTarget = roamWaypoints[Math.floor(Math.random() * roamWaypoints.length)];
        } else if (targetShop && npc.waitTimer <= 0) {
          npc.waitTimer = 14 + Math.random() * 10;
          if (!targetShop.isOpen) {
            npc.lastShopResult = 'closed';
          } else {
            const keys = Object.keys(targetShop.stock);
            const k = keys[Math.floor(Math.random() * keys.length)];
            if (targetShop.stock[k] > 0) {
              targetShop.stock[k]--;
              targetShop.cash += 120;
              npc.lastShopResult = 'ok';
              this._refreshShopSign(targetShop);
            } else {
              npc.lastShopResult = 'out_of_stock';
            }
          }
        }
      }

      // Esquivar autos: NUNCA se pueden atropellar NPCs — se corren rápido si se acerca un auto
      let dodgingCar = false;
      if (activeVehicle) {
        const cdx = npc.x - activeVehicle.x;
        const cdz = npc.z - activeVehicle.z;
        const cdist = Math.hypot(cdx, cdz);
        if (cdist < 8.5 && cdist > 0.001) {
          dodgingCar = true;
          const pushSpeed = cdist < 4.0 ? 11.0 : 6.5;
          npc.x += (cdx / cdist) * pushSpeed * dt;
          npc.z += (cdz / cdist) * pushSpeed * dt;
          if (cdist < 3.1) {
            npc.x = activeVehicle.x + (cdx / cdist) * 3.15;
            npc.z = activeVehicle.z + (cdz / cdist) * 3.15;
          }
          npc.rotY = Math.atan2(cdx, cdz);
        }
      }

      // Colisión sólida con el jugador a pie (no se pueden atravesar)
      if (player && !player.inCar) {
        const pdx = player.x - npc.x;
        const pdz = player.z - npc.z;
        const pdist = Math.hypot(pdx, pdz);
        if (pdist < 0.85 && pdist > 0.001) {
          const push = (0.85 - pdist);
          player.x += (pdx / pdist) * push * 0.65;
          player.z += (pdz / pdist) * push * 0.65;
          npc.x -= (pdx / pdist) * push * 0.35;
          npc.z -= (pdz / pdist) * push * 0.35;
        }
      }

      npc.char.updateAnimation(this.elapsed, dt, (isWalking || dodgingCar) ? 'walk' : 'idle');
      npc.mesh.position.set(npc.x, 0.12, npc.z);
      npc.mesh.rotation.y = npc.rotY;
    }
  }
}
