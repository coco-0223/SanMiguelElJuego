import * as THREE from 'three';
import { World } from './world.js';
import { LootManager, ITEM_DEFS } from './loot.js';
import { BuildingManager, BUILD_MODES, MAX_BRIDGE_DIST } from './building.js';
import { ZombieManager } from './zombies.js';
import { Player } from './player.js';
import { UI } from './ui.js';
import { sound } from './audio.js';
import { TimeSystem } from './timeSystem.js';
import { LivingWorld } from './livingWorld.js';
import { RedZoneBuilder } from './redZoneBuilder.js';
import { VehicleManager } from './vehicles.js';
import { createSkySystem } from './skySystem.js';
import { createGPURainSystem } from './rainSystem.js';
import { RadioSystem } from './radioSystem.js';
import { EngineSound } from './engineSound.js';
import { createSanRomantico } from './npcs/sanRomantico.js';
import { applyPS1LookToScene, ps1SnapUniform } from './ps1Style.js';
import savedLayoutJson from './data/iconicLayout.json';

const IS_PS1_GYM = new URLSearchParams(window.location.search).get('gym') === 'ps1';
if (IS_PS1_GYM) {
  import('./ps1Sandbox.js').then((m) => m.startPS1Sandbox());
}

const container = document.getElementById('game-container');
const ui = new UI();

let renderer, scene, camera;
let sunLight, hemiLight, rainSystem, skySystem;
let world, loot, building, zombies, player;
let timeSys, livingWorld, redBuilder, vehicleMgr, radioSys, sanRomantico;
const engineSound = new EngineSound();
let activeVehicle = null;

let isPlaying = false;
let buildModeIdx = 0;
let gameTimeHours = 8.5;
let dayCount = 1;
let totalTime = 0;
let lastTime = performance.now();

// Dynamic weather & PS1 graphics toggles
let isRaining = false;
let rainBlend = 0;
let weatherTimer = 55;
let ps1Pixelated = true;
let fogScale = 1.0;

let tutorialSteps = [];

function resetTutorial() {
  tutorialSteps = [
    { id: 'loot', text: 'Agarrá recursos con [E] (hay vendas, latas y escalera en tu casa/patio).', done: false },
    { id: 'roof', text: 'Subí a un techo por su escalera lateral [E] o trepá un árbol en el Bosque [E].', done: false },
    { id: 'build', text: 'Abrí el menú de construcción con [B] y construí algo con [Click] ([V] para salir).', done: false },
    { id: 'distract', text: 'Tirá una lata con [G] para distraer zombies o marcá un punto en el mapa con [M].', done: false },
    { id: 'rest', text: 'Descansá con [Z] en un lugar seguro (casa, techo o árbol).', done: false },
    { id: 'light', text: 'Probá la linterna con [F] para cuando anochezca.', done: false }
  ];
  ui.renderTutorial(tutorialSteps);
}

function completeTutorial(id) {
  const step = tutorialSteps.find((s) => s.id === id);
  if (step && !step.done) {
    step.done = true;
    ui.renderTutorial(tutorialSteps);
  }
}

function initGame() {
  if (IS_PS1_GYM) return;
  if (renderer) {
    container.innerHTML = '';
    renderer.dispose();
  }

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x4fb6ff);
  scene.fog = new THREE.Fog(0x4fb6ff, 30, 140);

  camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 220);
  scene.add(camera);

  renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(Math.max(360, Math.floor(window.innerWidth / 2.5)), Math.max(200, Math.floor(window.innerHeight / 2.5)), false);
  renderer.domElement.style.imageRendering = 'pixelated';
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x2d3a27, 0.75);
  scene.add(hemiLight);

  sunLight = new THREE.DirectionalLight(0xfff7e6, 1.3);
  sunLight.position.set(45, 70, 30);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 5;
  sunLight.shadow.camera.far = 220;
  const d = 95;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  scene.add(sunLight);
  skySystem = createSkySystem(scene, sunLight);

  rainSystem = createGPURainSystem(scene);

  world = new World(scene);
  loot = new LootManager(scene);
  // Desactivar ítems recolectables en el piso por ahora
  for (const it of loot.items) { if (it.mesh) scene.remove(it.mesh); }
  loot.items.length = 0;
  building = new BuildingManager(scene, world);
  zombies = new ZombieManager(scene, world);
  if (!ui.zombiesEnabled && zombies.setEnabled) zombies.setEnabled(false);
  else if (!ui.zombiesEnabled) zombies.zombies.forEach((z) => { z.mesh.visible = false; });
  player = new Player(camera, scene);
  if (world.plazaSpawn) {
    player.x = world.plazaSpawn.x;
    player.y = world.plazaSpawn.y;
    player.z = world.plazaSpawn.z;
    player.peakFallY = world.plazaSpawn.y;
  }

  // NPC San Romántico cerca del spawn en Plaza de San Miguel
  sanRomantico = createSanRomantico(THREE);
  const srX = player.x + 2.0;
  const srZ = player.z - 4.2;
  const srY = player.y;
  sanRomantico.group.position.set(srX, srY, srZ);
  sanRomantico.group.rotation.y = -0.35;
  scene.add(sanRomantico.group);
  world.colliders.push({
    minX: srX - 0.5, maxX: srX + 0.5,
    minZ: srZ - 0.5, maxZ: srZ + 0.5,
    minY: srY, maxY: srY + 2.0
  });

  timeSys = new TimeSystem(8.5);
  livingWorld = new LivingWorld(scene);
  redBuilder = new RedZoneBuilder(scene, world);
  vehicleMgr = new VehicleManager(scene);
  radioSys = new RadioSystem();
  radioSys.unlock();
  activeVehicle = null;
  applyPS1LookToScene(scene);

  timeSys.onPeriodChange((period, d) => {
    livingWorld.onPeriodChanged(period.id);
    ui.notify(`🕒 Comienza la ${period.label} (Día ${d}).`);
  });
  livingWorld.onPeriodChanged(timeSys.currentPeriod.id);

  buildModeIdx = 0;
  gameTimeHours = timeSys.hours;
  dayCount = timeSys.day;
  totalTime = 0;
  isRaining = false;
  rainBlend = 0;
  weatherTimer = 50;
  resetTutorial();
}

function updateDayNightAndWeather(dt) {
  timeSys.update(dt);
  gameTimeHours = timeSys.hours;
  dayCount = timeSys.day;

  weatherTimer -= dt;
  if (weatherTimer <= 0) {
    isRaining = !isRaining;
    weatherTimer = isRaining ? 48 : 75;
  }

  // Transición suave del clima (sin cortes bruscos)
  const targetRain = isRaining ? 1 : 0;
  const rainRate = dt / 12; // ~12 segundos de transición completa
  if (rainBlend < targetRain) rainBlend = Math.min(targetRain, rainBlend + rainRate);
  else if (rainBlend > targetRain) rainBlend = Math.max(targetRain, rainBlend - rainRate);

  if (rainSystem) {
    rainSystem.update(dt, player.x, player.z, world, vehicleMgr, rainBlend);
  }

  const sunAngle = ((gameTimeHours - 6) / 24) * Math.PI * 2;
  const sunHeight = Math.sin(sunAngle);
  sunLight.position.set(Math.cos(sunAngle) * 90, Math.max(-20, sunHeight * 90), 35);

  const dayFactor = THREE.MathUtils.clamp((sunHeight + 0.15) / 0.65, 0, 1);
  const sunsetFactor = Math.max(0, 1 - Math.abs(sunHeight - 0.08) * 4.5);

  const nightColor = new THREE.Color(0x060912);
  const dayColor = new THREE.Color(0x4fb6ff).lerp(new THREE.Color(0x5d6f7e), rainBlend);
  const sunsetColor = new THREE.Color(0xd97742);

  const skyColor = nightColor.clone().lerp(dayColor, dayFactor);
  skyColor.lerp(sunsetColor, sunsetFactor * 0.5 * (1 - rainBlend * 0.6));

  scene.background.copy(skyColor);
  scene.fog.color.copy(skyColor);

  const rainFogMult = THREE.MathUtils.lerp(1.0, 0.65, rainBlend) / Math.max(0.4, fogScale);
  scene.fog.near = THREE.MathUtils.lerp(10, 30, dayFactor) * rainFogMult;
  scene.fog.far = THREE.MathUtils.lerp(62, 145, dayFactor) * rainFogMult;

  sunLight.intensity = THREE.MathUtils.lerp(0.08, THREE.MathUtils.lerp(1.35, 0.75, rainBlend), dayFactor);
  hemiLight.intensity = THREE.MathUtils.lerp(0.18, THREE.MathUtils.lerp(0.8, 0.55, rainBlend), dayFactor);

  if (skySystem && player) {
    skySystem.update(dt, player.x, player.z, sunAngle, dayFactor, sunsetFactor, rainBlend > 0.35);
  }
  if (world && world.streetLighting && player) {
    world.streetLighting.update(player.x, player.z, dayFactor);
  }

  return dayFactor < 0.3;
}

function getTreePlayerIsOn() {
  return null; // Trepado de árboles desactivado temporalmente
  for (const t of world.trees) {
    const d = Math.hypot(player.x - t.x, player.z - t.z);
    if (d <= t.perchRadius + 2.8 && Math.abs(player.y - t.climbHeight) < 0.9) return t;
  }
  return null;
}

function getRoofPlayerIsOn() {
  for (const r of world.roofs) {
    if (Math.abs(player.x - r.x) <= r.halfW + 0.5 && Math.abs(player.z - r.z) <= r.halfD + 0.5 && Math.abs(player.y - r.y) < 0.8) {
      return r;
    }
  }
  return null;
}

function getNearestRoofLadder() {
  for (const r of world.roofs) {
    const d = Math.hypot(player.x - r.ladderX, player.z - r.ladderZ);
    if (d < 2.2) return r;
  }
  return null;
}

function getNearestTree(maxDist = 2.8) {
  let best = null, bestD = maxDist;
  for (const t of world.trees) {
    const d = Math.hypot(player.x - t.x, player.z - t.z);
    if (d < bestD) { bestD = d; best = t; }
  }
  return best;
}

function getNearestDoor() {
  if (player.y > 2.0) return null;
  let best = null, bestD = 2.4;
  for (const door of world.doors) {
    const d = Math.hypot(player.x - door.x, player.z - door.z);
    if (d < bestD) { bestD = d; best = door; }
  }
  return best;
}

function getNearestZiplineTop() {
  for (const z of building.ziplines) {
    if (Math.hypot(player.x - z.top.x, player.z - z.top.z) < 2.2 && Math.abs(player.y - z.top.y) < 1.5) return z;
  }
  return null;
}

function getNearestStash() {
  for (const s of building.stashes) {
    if (Math.hypot(player.x - s.x, player.z - s.z) < 2.2 && Math.abs(player.y - s.y) < 1.5) return s;
  }
  return null;
}

function getNearestCollector() {
  for (const c of building.collectors) {
    if (c.waterReady && Math.hypot(player.x - c.x, player.z - c.z) < 2.2) return c;
  }
  return null;
}

function getNearestTrap() {
  for (const tr of building.traps) {
    if (tr.foodReady && Math.hypot(player.x - tr.x, player.z - tr.z) < 2.2) return tr;
  }
  return null;
}

function updateInteractionPrompt() {
  if (player.activeAction) { ui.setPrompt(''); return; }

  if (player.inCar && activeVehicle) {
    ui.setPrompt(`[E] Bajar de ${activeVehicle.label} · [WASD] Manejar · [Espacio] Freno · [L] Luces · [X] Balizas`);
    return;
  }

  if (vehicleMgr && player.y < 1.5) {
    const nearVeh = vehicleMgr.getNearestVehicle(player.x, player.z, 3.8);
    if (nearVeh) {
      ui.setPrompt(`[E] Subirse a ${nearVeh.label}`);
      return;
    }
  }

  if (world.interiorStreamer && player.y < 1.5) {
    const nearHouseDoor = world.interiorStreamer.getNearestDoorSlot(player.x, player.z, 3.2);
    if (nearHouseDoor) {
      ui.setPrompt(nearHouseDoor.isOpen ? '[E] Cerrar puerta / Salir de la casa' : '[E] Abrir puerta y entrar a la casa');
      return;
    }
  }

  if (livingWorld && player.y < 1.5) {
    const nearShop = livingWorld.getNearestShop(player.x, player.z, 4.2);
    if (nearShop) {
      const status = nearShop.isOpen ? 'ABIERTO' : 'CERRADO';
      const action = nearShop.isSupplier ? 'Retirar pedido de stock' : (livingWorld.carryingCrateForShopId === nearShop.id ? 'Entregar pedido (+$)' : 'Ver comercio / stock');
      ui.setPrompt(`[E] ${nearShop.name} (${status}) — ${action}`);
      return;
    }
    const nearNpc = livingWorld.getNearestNpc(player.x, player.z, 3.2);
    if (nearNpc) {
      ui.setPrompt(`[E] Hablar con ${nearNpc.name} (${nearNpc.role})`);
      return;
    }
  }

  if (world.gymStations) {
    for (const st of world.gymStations) {
      if (Math.hypot(player.x - st.x, player.z - st.z) < 2.8 && Math.abs(player.y - st.y) < 1.5) {
        ui.setPrompt(`[E] Entrenar: ${st.label} (-${st.staminaCost} Energía, +${st.xp} XP Musculatura)`);
        return;
      }
    }
  }

  const nearLoot = loot.findNearest(player.x, player.y + 0.5, player.z, 2.5);
  if (nearLoot) {
    const def = ITEM_DEFS[nearLoot.type];
    ui.setPrompt(`[E] Agarrar ${def.emoji} ${def.name} (${def.weight} kg)`);
    return;
  }

  const nearZip = getNearestZiplineTop();
  if (nearZip) { ui.setPrompt('[E] Deslizarse por soga de descenso rápido'); return; }

  const nearStash = getNearestStash();
  if (nearStash) {
    ui.setPrompt(`[E] Alijo (🪵${nearStash.wood} 🥫${nearStash.food} 💧${nearStash.water}) — Guardar/Sacar madera`);
    return;
  }

  const nearCol = getNearestCollector();
  if (nearCol) { ui.setPrompt('[E] Recoger 💧 Agua de lluvia'); return; }

  const nearTrap = getNearestTrap();
  if (nearTrap) { ui.setPrompt('[E] Recoger 🥫 Comida de la trampa'); return; }

  const nearRoofLadder = getNearestRoofLadder();
  if (nearRoofLadder) {
    ui.setPrompt(player.y > 2.2 ? '[E] Bajar del techo por la escalera' : '[E] Subir al techo por la escalera');
    return;
  }

  const nearDoor = getNearestDoor();
  if (nearDoor) {
    if (nearDoor.isOpen) ui.setPrompt('[E] Cerrar puerta');
    else if (nearDoor.barricadeHp > 0) ui.setPrompt(`[E] Abrir puerta · Barricada ${Math.round(nearDoor.barricadeHp)}% ([R] Reparar)`);
    else ui.setPrompt('[E] Abrir puerta · [R] Trabar puerta (1 Madera, 2s)');
    return;
  }

  const onTree = getTreePlayerIsOn();
  if (onTree) {
    const label = { short: 'Bajo', medium: 'Medio', tall: 'Alto', giant: 'Gigante' }[onTree.tier];
    const ladderTxt = onTree.hasLadder ? ' · [R] Quitar escalera' : '';
    ui.setPrompt(onTree.hasLadder || onTree.tier === 'short' || onTree.tier === 'medium'
      ? `Árbol ${label} (${onTree.climbHeight}m) · [E] Bajar${ladderTxt} · [B] Construir`
      : `Árbol ${label} (${onTree.climbHeight}m) — Usá soga/tirolesa o escalera para bajar · [B] Construir`);
    return;
  }

  if (player.y <= 1.2) {
    const nearTree = getNearestTree(2.8);
    if (nearTree) {
      const label = { short: 'Bajo', medium: 'Medio', tall: 'Alto', giant: 'Gigante' }[nearTree.tier];
      const catTag = nearTree.hasLadder
        ? '🪜 Con Escalera'
        : nearTree.climbCategory === 'unclimbable'
          ? '🚫 Intrepable (solo Escalera)'
          : nearTree.climbCategory === 'skill'
            ? (player.climbingLevel >= 2 ? '🧗 Trepable (Nv.2 ✅)' : '🔒 Requiere Trepado Nv.2 o Escalera')
            : '✅ Siempre trepable';
      ui.setPrompt(`[E] Árbol ${label} (${nearTree.climbHeight}m) — ${catTag}${nearTree.hasLadder ? ' · [R] Quitar escalera' : ''}`);
      return;
    }
  }

  ui.setPrompt('');
}

function handleInteract() {
  if (world?.footballMatch?.playerInMatch) {
    world.footballMatch.userShoot(player.x, player.z);
    return;
  }
  if (player.activeAction) return;

  // 0. Enter / Exit any sculpted San Miguel vehicle!
  if (player.inCar && activeVehicle) {
    player.inCar = false;
    activeVehicle.speed = 0;
    player.x = activeVehicle.x + Math.cos(activeVehicle.rotY) * (activeVehicle.isBus ? 2.8 : 2.2);
    player.z = activeVehicle.z - Math.sin(activeVehicle.rotY) * (activeVehicle.isBus ? 2.8 : 2.2);
    player.y = 0.15;
    activeVehicle = null;
    engineSound.stop();
    sound.woodCreak();
    ui.notify('Te bajaste del vehículo.');
    return;
  }

  if (vehicleMgr && player.y < 1.5) {
    const nearVeh = vehicleMgr.getNearestVehicle(player.x, player.z, 3.8);
    if (nearVeh) {
      activeVehicle = nearVeh;
      player.inCar = true;
      engineSound.start();
      sound.build();
      ui.notify(`🚗 Subiste a ${nearVeh.label}. [WASD] Manejar · [Espacio] Freno · [L] Luces · [X] Balizas.`);
      return;
    }
  }

  // 0.2 Sims-style Cutaway Door (ONLY opens when player presses [E] at the door!)
  if (world.interiorStreamer && player.y < 1.5) {
    const nearHouseDoor = world.interiorStreamer.getNearestDoorSlot(player.x, player.z, 3.2);
    if (nearHouseDoor) {
      const opened = world.interiorStreamer.toggleSlot(nearHouseDoor);
      sound.woodCreak();
      ui.notify(opened ? '🚪 Abriste la puerta y entraste (modo Cutaway activo).' : '🚪 Cerraste la puerta de la casa.');
      return;
    }
  }

  // 0.4 Living World: Shops & NPCs
  if (livingWorld && player.y < 1.5) {
    const nearShop = livingWorld.getNearestShop(player.x, player.z, 4.2);
    if (nearShop) {
      livingWorld.interactWithShop(nearShop, (m, t) => ui.notify(m, t));
      return;
    }
    const nearNpc = livingWorld.getNearestNpc(player.x, player.z, 3.2);
    if (nearNpc) {
      livingWorld.talkToNpc(nearNpc, timeSys.currentPeriod.label, (m, t) => ui.notify(m, t));
      return;
    }
  }

  // 0.5 Gym workout stations (Kangaroo Fight & Fitness!)

  if (world.gymStations) {
    for (const st of world.gymStations) {
      if (Math.hypot(player.x - st.x, player.z - st.z) < 2.8 && Math.abs(player.y - st.y) < 1.5) {
        if (player.stamina < st.staminaCost) {
          ui.notify('Muy cansado para entrenar. Descansá o tomá agua.', 'warn');
          return;
        }
        player.startTimedAction(`Entrenando en ${st.label}...`, 3.0, () => {
          player.stamina = Math.max(0, player.stamina - st.staminaCost);
          player.thirst = Math.max(0, player.thirst - 5);
          player.hunger = Math.max(0, player.hunger - 4);
          player.gainStrengthXp(st.xp, (m, t) => ui.notify(m, t));
          sound.build();
          ui.notify(`💪 Entrenaste en ${st.label} (+${st.xp} XP Musculatura).`);
        });
        return;
      }
    }
  }

  // 1. Loot

  const nearLoot = loot.findNearest(player.x, player.y + 0.5, player.z, 2.5);
  if (nearLoot) {
    loot.collect(nearLoot);
    sound.pickup();
    completeTutorial('loot');
    if (nearLoot.type === 'battery') {
      player.battery = Math.min(100, player.battery + 45);
      ui.notify('🔋 Pila recogida (+45% batería).');
    } else if (nearLoot.type === 'crowbar') {
      player.inventory.crowbar = true;
      ui.notify('🔧 Barreta recogida.');
    } else {
      player.inventory[nearLoot.type]++;
      const def = ITEM_DEFS[nearLoot.type];
      ui.notify(`Recogiste ${def.emoji} ${def.name}.`);
    }
    return;
  }

  // 2. Zipline descent
  const nearZip = getNearestZiplineTop();
  if (nearZip) {
    player.startTimedAction('Deslizándose por la soga...', 1.2, () => {
      sound.footstep(false);
      ui.notify('⚡ Bajaste rápido y sin ruido.');
    }, {
      startX: nearZip.top.x, startY: nearZip.top.y, startZ: nearZip.top.z,
      endX: nearZip.bottom.x, endY: 0.2, endZ: nearZip.bottom.z
    });
    return;
  }

  // 3. Stash
  const nearStash = getNearestStash();
  if (nearStash) {
    if (player.inventory.wood > 0) {
      player.inventory.wood--;
      nearStash.wood++;
      sound.pickup();
      ui.notify(`📦 Guardaste 1 Madera en el alijo (Total: ${nearStash.wood}).`);
    } else if (nearStash.wood > 0) {
      nearStash.wood--;
      player.inventory.wood++;
      sound.pickup();
      ui.notify('📦 Sacaste 1 Madera del alijo.');
    } else {
      ui.notify('El alijo está vacío. Traé madera para guardarla aquí.');
    }
    return;
  }

  // 4. Rain collector & trap
  const nearCol = getNearestCollector();
  if (nearCol) {
    nearCol.waterReady = false;
    nearCol.fill = 0;
    nearCol.waterMesh.visible = false;
    player.inventory.water++;
    sound.drink();
    ui.notify('💧 Recogiste 1 Agua de lluvia.');
    return;
  }
  const nearTrap = getNearestTrap();
  if (nearTrap) {
    nearTrap.foodReady = false;
    nearTrap.timer = 40;
    player.inventory.food++;
    sound.pickup();
    ui.notify('🥫 Recogiste 1 Comida de la trampa.');
    return;
  }

  // 5. Roof ladder
  const nearRoof = getNearestRoofLadder();
  if (nearRoof) {
    const goingDown = player.y > 2.2;
    player.startTimedAction(goingDown ? 'Bajando del techo...' : 'Subiendo al techo...', 1.8, () => {
      sound.footstep(false);
      if (!goingDown) {
        completeTutorial('roof');
        ui.notify('Subiste al techo. Acá estás a salvo y podés tender sogas a otros techos.');
      }
    }, {
      startX: player.x, startY: player.y, startZ: player.z,
      endX: goingDown ? nearRoof.ladderX + 0.8 : nearRoof.x + nearRoof.halfW - 1.0,
      endY: goingDown ? 0.15 : nearRoof.y + 0.05,
      endZ: nearRoof.ladderZ
    });
    return;
  }

  // 6. Door
  const nearDoor = getNearestDoor();
  if (nearDoor) {
    if (nearDoor.barricadeHp > 0 && !nearDoor.isOpen) {
      ui.notify('La puerta está trabada con madera.', 'warn');
      return;
    }
    nearDoor.isOpen = !nearDoor.isOpen;
    nearDoor.pivot.rotation.y = nearDoor.isOpen ? nearDoor.rotY + Math.PI * 0.48 : nearDoor.rotY;
    sound.woodCreak();
    return;
  }

  // 7. Climb down / up tree
  const onTree = getTreePlayerIsOn();
  if (onTree) {
    if (onTree.hasLadder || onTree.tier === 'short' || onTree.tier === 'medium') {
      const duration = Math.max(1.2, onTree.climbHeight / (onTree.hasLadder ? 3.2 : 1.5));
      player.startTimedAction('Bajando del árbol...', duration, () => {
        sound.footstep(false);
      }, {
        startX: player.x, startY: player.y, startZ: player.z,
        endX: onTree.x, endY: 0.15, endZ: onTree.z + onTree.trunkRadius + 0.85
      });
    } else {
      ui.notify('Demasiado alto para bajar solo. Colocá una soga de descenso [B] o escalera.', 'warn');
    }
    return;
  }

  if (player.y <= 1.2) {
    const nearTree = getNearestTree(2.8);
    if (nearTree) {
      if (!nearTree.hasLadder) {
        if (nearTree.climbCategory === 'unclimbable') {
          ui.notify('🚫 Este árbol es intrepable a mano. Apoyá una Escalera o llegá por puente.', 'warn');
          return;
        }
        if (nearTree.climbCategory === 'skill' && player.climbingLevel < 2) {
          ui.notify('🔒 Requiere Trepado Nivel 2 (o Escalera). Trepá árboles más bajos para subir tu habilidad.', 'warn');
          return;
        }
      }
      if (player.stamina < 14) { ui.notify('Muy cansado para trepar.', 'warn'); return; }
      player.stamina -= 14;
      const skillSpeed = 1.35 + (player.climbingLevel - 1) * 0.35;
      const duration = Math.max(1.2, nearTree.climbHeight / (nearTree.hasLadder ? 3.2 : skillSpeed));
      player.startTimedAction('Trepando el árbol...', duration, () => {
        sound.footstep(true);
        completeTutorial('roof');
        player.gainClimbingXp(50, (m, t) => ui.notify(m, t));
        ui.notify(`Subiste al árbol (${nearTree.climbHeight}m).`);
      }, {
        startX: nearTree.x, startY: player.y, startZ: nearTree.z + nearTree.trunkRadius + 0.45,
        endX: nearTree.x, endY: nearTree.climbHeight + 0.05, endZ: nearTree.z + nearTree.trunkRadius + 0.45
      });
    }
  }
}

function handleSecondaryAction() {
  if (player.activeAction) return;
  const nearDoor = getNearestDoor();
  if (nearDoor && !nearDoor.isOpen) {
    if (player.inventory.wood < 1) { ui.notify('Necesitás 1 Madera.', 'warn'); return; }
    player.startTimedAction('Trabando puerta...', 2.0, () => {
      player.inventory.wood--;
      nearDoor.barricadeHp = nearDoor.maxBarricadeHp;
      nearDoor.barricadeMesh.visible = true;
      sound.build();
      zombies.alertNear(player.x, player.z, 16);
      ui.notify('¡Puerta trabada!');
    });
    return;
  }
  // Trepado de árboles desactivado temporalmente
  const tree = null;
  if (tree && tree.hasLadder) {
    player.startTimedAction('Quitando escalera...', 1.5, () => {
      if (building.removeLadderFromTree(tree, (m, t) => ui.notify(m, t))) player.inventory.ladder++;
    });
  }
}

function getBridgeAnchorCandidate() {
  const onTree = getTreePlayerIsOn();
  if (onTree) return { id: onTree.id, x: onTree.x, y: onTree.climbHeight, z: onTree.z };
  const onRoof = getRoofPlayerIsOn();
  if (onRoof) return { id: onRoof.id, x: player.x, y: onRoof.y, z: player.z };
  const nearTree = getNearestTree(3.2);
  if (nearTree) return { id: nearTree.id, x: nearTree.x, y: nearTree.climbHeight, z: nearTree.z };
  return null;
}

function handlePrimaryAction() {
  if (world?.footballMatch?.playerInMatch) {
    world.footballMatch.userTackle(player);
    return;
  }
  if (player.activeAction) return;
  const mode = BUILD_MODES[buildModeIdx];

  if (mode.id === 'none') {
    if (player.meleeCooldown > 0 || player.stamina < 16) return;
    player.meleeCooldown = 0.65;
    player.stamina -= 16;
    player.noiseLevel = Math.max(player.noiseLevel, 0.95);
    sound.swing();
    const hit = zombies.meleeHit(player.x, player.y, player.z, player.getLookDir(), player.inventory.crowbar ? 36 : 14, 5.5);
    if (hit) { sound.hit(); zombies.alertNear(player.x, player.z, 18); }
    return;
  }

  if (mode.id.startsWith('red_') && redBuilder) {
    if (!player.onGround) {
      ui.notify('Pisá algo sólido para construir.', 'warn');
      return;
    }
    const d = player.getLookDir();
    const tx = player.x + d.x * 2.4;
    const tz = player.z + d.z * 2.4;
    redBuilder.tryPlace(mode.id, tx, player.y, tz, (m, t) => ui.notify(m, t));
    return;
  }

  if (mode.id === 'ladder') {
    if (player.inventory.ladder < 1) { ui.notify('No tenés escalera.', 'warn'); return; }
    const tree = player.y <= 1.2 ? getNearestTree(3.0) : null;
    if (!tree || tree.hasLadder) { ui.notify('Acercate a la base de un árbol libre.', 'warn'); return; }
    player.startTimedAction('Apoyando escalera...', 2.0, () => {
      if (building.placeLadderOnTree(tree, (m, t) => ui.notify(m, t))) {
        player.inventory.ladder--;
        completeTutorial('build');
      }
    });
    return;
  }

  if (mode.id === 'platform') {
    const onTree = getTreePlayerIsOn();
    if (!onTree) { ui.notify('Subite a un árbol para armar la plataforma.', 'warn'); return; }
    if (player.inventory.wood < 2) { ui.notify('Necesitás 2 Maderas.', 'warn'); return; }
    player.startTimedAction('Construyendo armazón/plataforma...', 4.0, () => {
      if (building.buildPlatformOnTree(onTree, (m, t) => ui.notify(m, t))) {
        player.inventory.wood -= 2;
        zombies.alertNear(player.x, player.z, 15);
        completeTutorial('build');
      }
    });
    return;
  }

  if (mode.id === 'plank_bridge' || mode.id === 'rope_bridge') {
    if (!player.onGround) {
      ui.notify('No podés atar un punto en el aire. Pisá algo sólido primero.', 'warn');
      return;
    }
    const isRope = mode.id === 'rope_bridge';
    const pt = getBridgeAnchorCandidate();
    if (!pt) { ui.notify('Acercate a un árbol o subite a un techo para fijar el punto.', 'warn'); return; }
    // Use player's actual solid height if on a tree/roof, or ground + 1m if tying at base
    const anchorY = player.y >= 1.5 ? pt.y : Math.min(pt.y, player.y + 1.2);
    const solidPt = { ...pt, y: anchorY };

    if (!building.bridgeAnchor) {
      player.startTimedAction('Atando Punto A...', 2.5, () => {
        building.setBridgeAnchor(solidPt, isRope, (m, t) => ui.notify(m, t));
      });
    } else {
      const pA = building.bridgeAnchor;
      if (pA.id === solidPt.id) {
        building.clearBridgeAnchor();
        sound.pickup();
        ui.notify('Punto A desatado. Ahora podés elegir otro árbol o techo.');
        return;
      }
      const dist = Math.hypot(solidPt.x - pA.x, solidPt.z - pA.z);
      if (dist > MAX_BRIDGE_DIST) {
        ui.notify(`Muy lejos (${dist.toFixed(1)}m, máx ${MAX_BRIDGE_DIST}m). Click derecho o [V] para desatar el Punto A.`, 'warn');
        return;
      }
      const dy = Math.abs(solidPt.y - pA.y);
      if (dy > 3.8) {
        ui.notify(`Diferencia de altura muy grande (${dy.toFixed(1)}m, máx 3.8m). Necesitás subir con una escalera o elegir otro árbol.`, 'warn');
        return;
      }
      if (player.inventory.wood < 2 || (isRope && player.inventory.rope < 1)) {
        ui.notify(isRope ? 'Necesitás 2 Maderas y 1 Soga.' : 'Necesitás 2 Maderas.', 'warn');
        return;
      }
      player.startTimedAction('Tendiendo puente...', 3.8, () => {
        if (building.buildBridge(pA, solidPt, isRope, (m, t) => ui.notify(m, t))) {
          player.inventory.wood -= 2;
          if (isRope) player.inventory.rope -= 1;
          zombies.alertNear(player.x, player.z, 16);
          completeTutorial('build');
        }
      });
    }
    return;
  }

  if (mode.id === 'zipline') {
    if (player.y < 2.4) { ui.notify('Subite a un techo o árbol alto para atar la soga de descenso.', 'warn'); return; }
    if (player.inventory.rope < 1) { ui.notify('Necesitás 1 Soga.', 'warn'); return; }
    player.startTimedAction('Atando soga de descenso...', 2.5, () => {
      const d = player.getLookDir();
      const len = Math.hypot(d.x, d.z) || 1;
      building.placeZipline(new THREE.Vector3(player.x, player.y, player.z), { x: d.x / len, z: d.z / len }, (m, t) => ui.notify(m, t));
      player.inventory.rope--;
      completeTutorial('build');
    });
    return;
  }

  if (mode.id === 'palisade') {
    if (player.y > 0.6) { ui.notify('La empalizada se construye en el suelo.', 'warn'); return; }
    if (player.inventory.wood < 2) { ui.notify('Necesitás 2 Maderas.', 'warn'); return; }
    player.startTimedAction('Clavando empalizada...', 3.0, () => {
      const d = player.getLookDir();
      building.placePalisade(player.x + d.x * 2.0, player.z + d.z * 2.0, player.yaw, (m, t) => ui.notify(m, t));
      player.inventory.wood -= 2;
      zombies.alertNear(player.x, player.z, 18);
      completeTutorial('build');
    });
    return;
  }

  if (mode.id === 'stash') {
    if (player.inventory.wood < 2) { ui.notify('Necesitás 2 Maderas.', 'warn'); return; }
    player.startTimedAction('Armando baúl/alijo...', 2.5, () => {
      const d = player.getLookDir();
      building.placeStash(player.x + d.x * 1.2, player.y, player.z + d.z * 1.2, (m, t) => ui.notify(m, t));
      player.inventory.wood -= 2;
      completeTutorial('build');
    });
    return;
  }

  if (mode.id === 'alarm') {
    if (player.inventory.rope < 1 || player.inventory.can < 1) { ui.notify('Necesitás 1 Soga y 1 Lata.', 'warn'); return; }
    player.startTimedAction('Instalando alarma de latas...', 2.0, () => {
      building.placeAlarm(player.x, player.y, player.z, (m, t) => ui.notify(m, t));
      player.inventory.rope--;
      player.inventory.can--;
      completeTutorial('build');
    });
    return;
  }

  if (mode.id === 'campfire') {
    if (player.inventory.wood < 1) { ui.notify('Necesitás 1 Madera.', 'warn'); return; }
    player.startTimedAction('Encendiendo fogata...', 1.5, () => {
      const d = player.getLookDir();
      building.placeTorch(player.x + d.x * 1.2, player.y, player.z + d.z * 1.2, (m, t) => ui.notify(m, t));
      player.inventory.wood--;
      if (player.y < 1.0) zombies.alertNear(player.x, player.z, 22);
      completeTutorial('build');
    });
    return;
  }

  if (mode.id === 'rain_collector') {
    if (player.inventory.wood < 1 || player.inventory.can < 1) { ui.notify('Necesitás 1 Madera y 1 Lata.', 'warn'); return; }
    player.startTimedAction('Armando recolector de lluvia...', 2.5, () => {
      const d = player.getLookDir();
      building.placeRainCollector(player.x + d.x * 1.2, player.y, player.z + d.z * 1.2, (m, t) => ui.notify(m, t));
      player.inventory.wood--;
      player.inventory.can--;
      completeTutorial('build');
    });
    return;
  }

  if (mode.id === 'trap') {
    if (player.z < 24 || player.y > 0.6) { ui.notify('Las trampas se colocan en el suelo del Bosque.', 'warn'); return; }
    if (player.inventory.wood < 1 || player.inventory.rope < 1) { ui.notify('Necesitás 1 Madera y 1 Soga.', 'warn'); return; }
    player.startTimedAction('Colocando trampa...', 2.5, () => {
      building.placeTrap(player.x, 0, player.z, (m, t) => ui.notify(m, t));
      player.inventory.wood--;
      player.inventory.rope--;
      completeTutorial('build');
    });
  }
}

function throwDistractionCan() {
  if (player.activeAction) return;
  if (player.inventory.can < 1) { ui.notify('No tenés latas para tirar.', 'warn'); return; }
  player.inventory.can--;
  const d = player.getLookDir();
  const tx = player.x + d.x * 11;
  const tz = player.z + d.z * 11;
  sound.pickup();
  // Divert nearby zombies toward landing spot
  for (const zb of zombies.zombies) {
    if (zb.dead) continue;
    if (Math.hypot(zb.x - tx, zb.z - tz) < 22) {
      zb.alerted = false;
      zb.wanderAngle = Math.atan2(tx - zb.x, tz - zb.z);
      zb.wanderTimer = 6;
    }
  }
  completeTutorial('distract');
  ui.notify('🥫 Tiraste una lata. Los zombies cercanos fueron distraídos hacia el ruido.');
}

function handleRest() {
  if (player.activeAction) return;
  const safe = player.y >= 2.2 || (Math.abs(player.x) < 5 && Math.abs(player.z) < 5);
  if (!safe) {
    ui.notify('Solo podés descansar en un lugar seguro (tu casa, un techo o un árbol).', 'warn');
    return;
  }
  player.startTimedAction('Descansando hasta la próxima franja...', 2.2, () => {
    player.rest = Math.min(100, player.rest + 55);
    player.stamina = 100;
    const nextP = timeSys.advanceToNextPeriod();
    gameTimeHours = timeSys.hours;
    dayCount = timeSys.day;
    completeTutorial('rest');
    ui.notify(`💤 Descansaste. Ahora es ${nextP.label} (${timeSys.getFormattedTime()}).`);
  });
}

ui.onToggleZombies = (enabled) => {
  if (!zombies) return;
  for (const zb of zombies.zombies) {
    zb.mesh.visible = enabled;
  }
  ui.notify(enabled ? '🧟 Zombies ACTIVADOS.' : '🕊️ Zombies DESACTIVADOS (modo exploración libre).');
};

// Event listeners
window.addEventListener('resize', () => {
  if (!camera || !renderer) return;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement === renderer?.domElement) {
    isPlaying = true;
    ui.showPlaying();
  } else {
    isPlaying = false;
    if (player && !player.dead) ui.showPause();
  }
});

document.addEventListener('mousemove', (e) => {
  if (!isPlaying || !player) return;
  const isLocked = document.pointerLockElement === renderer?.domElement;
  const rightDrag = (e.buttons & 2) !== 0;
  if (!isLocked && !rightDrag) return;
  const mx = Math.max(-80, Math.min(80, e.movementX));
  const my = Math.max(-80, Math.min(80, e.movementY));
  player.targetYaw -= mx * 0.0016;
  player.targetPitch = Math.max(-0.95, Math.min(0.55, player.targetPitch - my * 0.0016));
});

document.addEventListener('contextmenu', (e) => e.preventDefault());

document.addEventListener('mousedown', (e) => {
  if (!isPlaying) return;
  if (e.target === renderer?.domElement && !timeModalOpen && !fbModalOpen && !isTouchDevice && document.pointerLockElement !== renderer.domElement) {
    renderer.domElement.requestPointerLock?.();
  }
  if (e.button === 2 && building.bridgeAnchor) {
    building.clearBridgeAnchor();
    sound.pickup();
    ui.notify('Punto A desatado.');
    return;
  }
  if (e.button !== 0) return;
  handlePrimaryAction();
});

let lastBuildIdx = 1;

document.addEventListener('wheel', (e) => {
  if (!isPlaying || buildModeIdx === 0) return;
  const dir = e.deltaY > 0 ? 1 : -1;
  const total = BUILD_MODES.length - 1;
  buildModeIdx = ((buildModeIdx - 1 + dir + total) % total) + 1;
  lastBuildIdx = buildModeIdx;
}, { passive: true });

// ── Reloj & Clima Modal (Tecla T) ────────────────────────────────────────────
let timeModalOpen = false;
const timeModalEl = document.getElementById('time-modal');
const timeSliderEl = document.getElementById('time-slider');
const timeClockEl = document.getElementById('time-modal-clock');
const timePeriodEl = document.getElementById('time-modal-period');
const weatherClearBtn = document.getElementById('weather-clear-btn');
const weatherRainBtn = document.getElementById('weather-rain-btn');

function syncTimeModalUI() {
  if (!timeSys) return;
  timeSliderEl.value = (Math.round(timeSys.hours * 4) / 4).toFixed(2);
  timeClockEl.textContent = timeSys.getFormattedTime();
  timePeriodEl.textContent = `${timeSys.currentPeriod.label} · Día ${timeSys.day}`;
  if (isRaining) {
    weatherRainBtn.style.background = 'rgba(56,189,248,0.28)';
    weatherRainBtn.style.borderColor = '#38bdf8';
    weatherRainBtn.style.color = '#38bdf8';
    weatherClearBtn.style.background = 'rgba(255,255,255,0.08)';
    weatherClearBtn.style.borderColor = 'rgba(255,255,255,0.15)';
    weatherClearBtn.style.color = '#f8fafc';
  } else {
    weatherClearBtn.style.background = 'rgba(20,184,166,0.28)';
    weatherClearBtn.style.borderColor = '#5eead4';
    weatherClearBtn.style.color = '#5eead4';
    weatherRainBtn.style.background = 'rgba(255,255,255,0.08)';
    weatherRainBtn.style.borderColor = 'rgba(255,255,255,0.15)';
    weatherRainBtn.style.color = '#f8fafc';
  }
}

function setGameHour(h) {
  if (!timeSys) return;
  const prevPeriod = timeSys.currentPeriod.id;
  timeSys.hours = ((h % 24) + 24) % 24;
  gameTimeHours = timeSys.hours;
  const newPeriod = timeSys.getPeriod(timeSys.hours);
  if (newPeriod.id !== prevPeriod) {
    timeSys.currentPeriod = newPeriod;
    if (livingWorld) livingWorld.onPeriodChanged(newPeriod.id);
  }
  syncTimeModalUI();
}

function setWeather(rain) {
  isRaining = !!rain;
  weatherTimer = 180;
  syncTimeModalUI();
}

function toggleTimeModal(forceState) {
  if (!isPlaying && !timeModalOpen) return;
  timeModalOpen = typeof forceState === 'boolean' ? forceState : !timeModalOpen;
  if (timeModalOpen) {
    if (document.pointerLockElement) document.exitPointerLock();
    syncTimeModalUI();
    timeModalEl.classList.remove('hidden');
  } else {
    timeModalEl.classList.add('hidden');
  }
}

document.getElementById('time-modal-close')?.addEventListener('click', () => toggleTimeModal(false));
timeSliderEl?.addEventListener('input', (e) => setGameHour(parseFloat(e.target.value)));
document.querySelectorAll('.time-preset-btn').forEach((btn) => {
  btn.addEventListener('click', () => setGameHour(parseFloat(btn.dataset.hour)));
});
weatherClearBtn?.addEventListener('click', () => setWeather(false));
weatherRainBtn?.addEventListener('click', () => setWeather(true));

document.getElementById('main-ps1-pixel')?.addEventListener('change', (e) => {
  ps1Pixelated = e.target.checked;
  if (renderer) renderer.domElement.style.imageRendering = ps1Pixelated ? 'pixelated' : 'auto';
  syncViewportSize();
});
document.getElementById('main-ps1-snap')?.addEventListener('change', (e) => {
  ps1SnapUniform.value = e.target.checked ? 1.0 : 0.0;
});
document.getElementById('main-fog-slider')?.addEventListener('input', (e) => {
  fogScale = parseFloat(e.target.value);
  const lbl = document.getElementById('main-fog-val');
  if (lbl) lbl.textContent = fogScale <= 0.6 ? 'Mínima' : fogScale >= 1.6 ? 'Densa' : `${fogScale.toFixed(1)}x`;
});

// ── Modo Partido de Fútbol 7 vs 7 (Estadio Malvinas Argentinas) ──────────────
const fbModalEl = document.getElementById('football-modal');
const fbHudEl = document.getElementById('football-hud');
const fbScoreEl = document.getElementById('fb-score-text');
const fbStaminaPctEl = document.getElementById('fb-stamina-pct');
const fbStaminaFillEl = document.getElementById('fb-stamina-fill');
let fbModalOpen = false;

function setSurvivalHudVisible(visible) {
  const hud = document.getElementById('hud');
  if (hud) hud.style.display = visible ? '' : 'none';
}

document.getElementById('fb-join-btn')?.addEventListener('click', () => {
  fbModalOpen = false;
  fbModalEl?.classList.add('hidden');
  if (world?.footballMatch && player) {
    world.footballMatch.joinMatch(player);
    setSurvivalHudVisible(false);
    fbHudEl?.classList.remove('hidden');
    ui.notify('⚽ ¡Entraste a jugar para San Miguel! Espacio/Tap: Pase · E/↑: Patear · Click/↓: Entrada');
  }
});

document.getElementById('fb-decline-btn')?.addEventListener('click', () => {
  fbModalOpen = false;
  fbModalEl?.classList.add('hidden');
  if (world?.footballMatch) world.footballMatch.promptDismissed = true;
});

document.getElementById('fb-leave-btn')?.addEventListener('click', () => {
  if (world?.footballMatch) world.footballMatch.leaveMatch();
  fbHudEl?.classList.add('hidden');
  setSurvivalHudVisible(true);
});

function updateFootballMode() {
  const match = world?.footballMatch;
  if (!match || !player) return;

  if (!world.onFootballGoal) {
    world.onFootballGoal = (team, h, a) => {
      // Solo notificar si el jugador está jugando el partido
      if (match.playerInMatch) ui.notify(`⚽ ¡GOL DE ${team.toUpperCase()}! (${h} - ${a})`);
    };
  }

  // Preguntar "¿Querés jugar?" al pisar el césped
  if (!match.playerInMatch && !match.promptDismissed && !fbModalOpen && !activeVehicle && match.isPlayerOnPitch(player.x, player.z)) {
    fbModalOpen = true;
    if (document.pointerLockElement) document.exitPointerLock();
    fbModalEl?.classList.remove('hidden');
  }

  if (match.playerInMatch) {
    // Sin sed, hambre, energía ni daño durante el partido
    player.hunger = 100;
    player.thirst = 100;
    player.rest = 100;
    player.energy = 100;
    player.health = 100;

    if (fbScoreEl) fbScoreEl.textContent = `SAN MIGUEL ${match.scoreHome} - ${match.scoreAway} VISITANTE`;
    const pct = Math.round(match.stamina);
    if (fbStaminaPctEl) fbStaminaPctEl.textContent = `${pct}%`;
    if (fbStaminaFillEl) fbStaminaFillEl.style.width = `${pct}%`;
  }
}

// ── Menú de Teletransporte Rápido (📍 TP / Tecla M) ──────────────────────────
let tpModalOpen = false;
const tpModalEl = document.getElementById('tp-modal');
const tpListEl = document.getElementById('tp-list');

function getTeleportDestinations() {
  const byId = {};
  if (Array.isArray(savedLayoutJson)) savedLayoutJson.forEach((b) => { byId[b.id] = b; });
  return [
    { label: '🏠 Calle Rosetti', x: 0, z: 0 },
    { label: '🥩 Rocío Carnicería', x: 72, z: 22 },
    { label: '🥊 Kangaroo Gym', x: 194, z: -2 },
    { label: '📚 Esc. Jorge L. Borges', x: (byId.escuela_borges?.x ?? 92), z: (byId.escuela_borges?.z ?? 68) + 18 },
    { label: '⛪ Catedral San Miguel', x: (byId.catedral?.x ?? 199) - 22, z: (byId.catedral?.z ?? 71) },
    { label: '🌳 Plaza de San Miguel', x: (byId.plaza_san_miguel?.x ?? 135), z: (byId.plaza_san_miguel?.z ?? 145) + 32 },
    { label: '🚆 Estación San Miguel', x: (byId.estacion?.x ?? -15) + 6, z: (byId.estacion?.z ?? -128) + 18 },
    { label: '🏟️ Estadio C.A.S.M.', x: (byId.estadio_casm?.x ?? 332), z: (byId.estadio_casm?.z ?? -50) },
    { label: '🕺 Club Zone', x: (byId.clubzone?.x ?? 261) - 16, z: (byId.clubzone?.z ?? -60) },
    { label: '🐺 Viejo Lobo', x: (byId.viejolobo?.x ?? 186) - 12, z: (byId.viejolobo?.z ?? 18) },
    { label: '🛣️ Av. Ricardo Balbín', x: 280, z: 20 }
  ];
}

function teleportTo(dest) {
  if (!player) return;
  if (activeVehicle) {
    activeVehicle.x = dest.x;
    activeVehicle.z = dest.z;
    activeVehicle.speed = 0;
  }
  player.x = dest.x;
  player.z = dest.z;
  player.y = 0.5;
  toggleTpModal(false);
  ui.notify(`📍 Teletransportado a ${dest.label}`);
}

function toggleTpModal(forceState) {
  if (!isPlaying && !tpModalOpen) return;
  tpModalOpen = typeof forceState === 'boolean' ? forceState : !tpModalOpen;
  if (tpModalOpen) {
    if (document.pointerLockElement) document.exitPointerLock();
    if (tpListEl) {
      tpListEl.innerHTML = '';
      getTeleportDestinations().forEach((d) => {
        const btn = document.createElement('button');
        btn.textContent = d.label;
        btn.style.cssText = 'background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.16); color:#f8fafc; border-radius:9px; padding:9px 8px; font-size:12px; font-weight:700; cursor:pointer; text-align:left;';
        btn.onclick = () => teleportTo(d);
        tpListEl.appendChild(btn);
      });
    }
    tpModalEl?.classList.remove('hidden');
  } else {
    tpModalEl?.classList.add('hidden');
  }
}

document.getElementById('tp-btn')?.addEventListener('click', () => toggleTpModal());
document.getElementById('tp-modal-close')?.addEventListener('click', () => toggleTpModal(false));

document.getElementById('fullscreen-btn')?.addEventListener('click', () => {
  const el = document.documentElement;
  if (!el.requestFullscreen) {
    ui.notify('📱 En iPhone/iPad: tocá Compartir (↑) → "Agregar a inicio" para abrirlo 100% pantalla completa.');
    return;
  }
  if (!document.fullscreenElement) {
    el.requestFullscreen().catch(() => {});
  } else if (document.exitFullscreen) {
    document.exitFullscreen().catch(() => {});
  }
});

document.getElementById('radio-pill')?.addEventListener('click', () => {
  if (activeVehicle && radioSys) {
    const st = radioSys.cycleCarStation();
    ui.notify(`📻 ${st.name}`);
  }
});

document.addEventListener('keydown', (e) => {
  if (!player) return;
  player.keys[e.code] = true;

  if (e.code === 'KeyT') { toggleTimeModal(); return; }
  if (e.code === 'KeyM') { toggleTpModal(); return; }
  if (e.code === 'Escape' && (timeModalOpen || tpModalOpen)) { toggleTimeModal(false); toggleTpModal(false); return; }
  if (e.code === 'KeyP') { ui.toggleZombies(); return; }
  if (!isPlaying || timeModalOpen || tpModalOpen) return;

  if (e.code === 'Space' && world?.footballMatch?.playerInMatch) {
    player.keys['Space'] = false;
    world.footballMatch.userPass(player.x, player.z);
    return;
  }
  if (e.code === 'KeyQ' && activeVehicle && radioSys) {
    const st = radioSys.cycleCarStation();
    ui.notify(`📻 ${st.name}`);
    return;
  }
  if (e.code === 'KeyV' && !activeVehicle) {
    player.flyMode = !player.flyMode;
    if (player.mesh) player.mesh.visible = !player.flyMode;
    if (player.flyMode) player.y = Math.max(player.y, 2.5);
    ui.notify(player.flyMode ? '🕊️ Modo Vuelo Admin ACTIVADO (WASD · Q subir · R bajar · Invisible)' : '🚶 Modo Vuelo desactivado');
    return;
  }
  if (e.code === 'KeyE') handleInteract();
  else if (e.code === 'KeyR' && !player.flyMode) handleSecondaryAction();
  else if (e.code === 'KeyB') {
    if (buildModeIdx === 0) {
      buildModeIdx = lastBuildIdx;
    } else {
      buildModeIdx = 0;
    }
  } else if (e.code === 'KeyF') {
    player.toggleFlashlight((m, t) => ui.notify(m, t));
    completeTutorial('light');
  } else if (e.code === 'KeyZ') handleRest();
  else if (e.code === 'KeyM') {
    building.addMapPin(player.x, player.z, (m, t) => ui.notify(m, t));
    completeTutorial('distract');
  } else if (e.code === 'KeyL' && activeVehicle) {
    activeVehicle.lightsOn = !activeVehicle.lightsOn;
    ui.notify(activeVehicle.lightsOn ? '💡 Luces del vehículo ENCENDIDAS.' : '💡 Luces del vehículo APAGADAS.');
  } else if (e.code === 'KeyX' && activeVehicle) {
    activeVehicle.hazardsOn = !activeVehicle.hazardsOn;
    ui.notify(activeVehicle.hazardsOn ? '⚠️ Balizas ENCENDIDAS.' : '⚠️ Balizas APAGADAS.');
  }
});

document.addEventListener('keyup', (e) => {
  if (player) player.keys[e.code] = false;
});

const isTouchDevice = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;

function setupTouchControls() {
  const touchRoot = document.getElementById('touch-controls');
  if (!isTouchDevice || !touchRoot) return;
  touchRoot.classList.remove('hidden');

  const joyBase = document.getElementById('joystick-base');
  const joyKnob = document.getElementById('joystick-knob');
  const gestureKnob = document.getElementById('gesture-knob');

  let joyId = null;
  let joyOrigin = { x: 0, y: 0 };

  let gestureId = null;
  let gestureOrigin = { x: 0, y: 0, time: 0 };
  let gestureFired = false;

  let lookId = null;
  let lastLook = { x: 0, y: 0 };

  // Block iOS Safari pinch-zoom gestures completely while playing
  document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
  document.addEventListener('gesturechange', (e) => e.preventDefault(), { passive: false });

  let carForwardLocked = false;
  container.addEventListener('touchstart', (e) => {
    if (!isPlaying) return;
    e.preventDefault();
    for (const t of e.changedTouches) {
      const isLeft = t.clientX < window.innerWidth * 0.5;
      if (isLeft && joyId === null) {
        joyId = t.identifier;
        joyOrigin = { x: t.clientX, y: t.clientY };
        joyBase.style.left = `${t.clientX - 58}px`;
        joyBase.style.top = `${t.clientY - 58}px`;
        joyBase.style.bottom = 'auto';
      } else if (!isLeft) {
        if (t.clientY < window.innerHeight * 0.35 && lookId === null) {
          // Upper-right 35% rotates camera cleanly; lower 65% is floating gesture pad
          lookId = t.identifier;
          lastLook = { x: t.clientX, y: t.clientY };
        } else if (t.clientY >= window.innerHeight * 0.52 && gestureId === null) {
          // Lower-right gesture pad
          gestureId = t.identifier;
          gestureOrigin = { x: t.clientX, y: t.clientY, time: performance.now() };
          gestureFired = false;
        }
      }
    }
  }, { passive: false });

  container.addEventListener('touchmove', (e) => {
    if (!isPlaying || !player) return;
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === joyId) {
        const dx = t.clientX - joyOrigin.x;
        const dy = t.clientY - joyOrigin.y;
        const maxR = 44;
        const dist = Math.min(maxR, Math.hypot(dx, dy));
        const ang = Math.atan2(dy, dx);
        joyKnob.style.transform = `translate(${Math.cos(ang) * dist}px, ${Math.sin(ang) * dist}px)`;

        if (player.inCar) {
          // Manejo 3 zonas (Verde: derecho, Naranja: dobla poquito, Rojo: dobla full) + acelerador locked
          if (dy < -14) carForwardLocked = true;
          if (dy > 24) carForwardLocked = false;

          const degFromUp = Math.abs(Math.atan2(dx, -dy) * 180 / Math.PI);
          if (carForwardLocked && dy <= 24) {
            player.keys['KeyW'] = true;
            player.keys['KeyS'] = false;
            if (degFromUp <= 16) {
              player.analogSteer = 0; // Zona Verde: solo adelante
            } else if (degFromUp <= 48) {
              player.analogSteer = dx < 0 ? 0.35 : -0.35; // Zona Naranja: dobla poquito
            } else {
              player.analogSteer = dx < 0 ? 1.0 : -1.0; // Zona Roja: dobla full
            }
          } else if (dy > 24) {
            player.keys['KeyW'] = false;
            player.keys['KeyS'] = true;
            player.analogSteer = Math.abs(dx) > 18 ? (dx < 0 ? 0.7 : -0.7) : 0;
          } else {
            player.keys['KeyW'] = false;
            player.keys['KeyS'] = false;
            player.analogSteer = 0;
          }
          player.keys['KeyA'] = false;
          player.keys['KeyD'] = false;
        } else {
          player.analogSteer = 0;
          player.keys['KeyW'] = dy < -12;
          player.keys['KeyS'] = dy > 12;
          player.keys['KeyA'] = dx < -12;
          player.keys['KeyD'] = dx > 12;
        }
        player.keys['ShiftLeft'] = dist > 38;
      } else if (t.identifier === gestureId) {
        const dx = t.clientX - gestureOrigin.x;
        const dy = t.clientY - gestureOrigin.y;
        const maxR = 40;
        const dist = Math.min(maxR, Math.hypot(dx, dy));
        const ang = Math.atan2(dy, dx);
        gestureKnob.style.transform = `translate(${Math.cos(ang) * dist}px, ${Math.sin(ang) * dist}px)`;

        if (!gestureFired && dist >= 22) {
          gestureFired = true;
          if (Math.abs(dy) >= Math.abs(dx)) {
            if (dy < 0) {
              // Swipe UP: if in a build mode, close menu; otherwise trigger [E]
              if (buildModeIdx > 0) {
                buildModeIdx = 0;
                building.clearBridgeAnchor();
                ui.notify('Menú de construcción cerrado.');
              } else {
                handleInteract();
              }
            } else {
              handlePrimaryAction();
            }
          } else {
            if (dx > 0) {
              if (buildModeIdx === 0) {
                buildModeIdx = lastBuildIdx || 1;
              } else {
                buildModeIdx = 0;
                building.clearBridgeAnchor();
              }
            } else {
              player.toggleFlashlight((m, ty) => ui.notify(m, ty));
            }
          }
        }
      } else if (t.identifier === lookId) {
        const dx = t.clientX - lastLook.x;
        const dy = t.clientY - lastLook.y;
        lastLook = { x: t.clientX, y: t.clientY };
        player.targetYaw -= dx * 0.0045;
        player.targetPitch = Math.max(-0.95, Math.min(0.55, player.targetPitch - dy * 0.004));
      }
    }
  }, { passive: false });

  const endTouch = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === joyId) {
        joyId = null;
        carForwardLocked = false;
        joyKnob.style.transform = 'translate(0, 0)';
        joyBase.style.left = '36px';
        joyBase.style.top = 'auto';
        joyBase.style.bottom = '110px';
        if (player) {
          player.analogSteer = 0;
          player.keys['KeyW'] = player.keys['KeyS'] = player.keys['KeyA'] = player.keys['KeyD'] = player.keys['ShiftLeft'] = false;
        }
      } else if (t.identifier === gestureId) {
        const elapsed = performance.now() - gestureOrigin.time;
        const dist = Math.hypot(t.clientX - gestureOrigin.x, t.clientY - gestureOrigin.y);
        if (!gestureFired && dist < 20 && elapsed < 280 && player) {
          // Single quick TAP -> JUMP (o PASE en partido de fútbol)
          if (world?.footballMatch?.playerInMatch) {
            world.footballMatch.userPass(player.x, player.z);
          } else {
            player.keys['Space'] = true;
            setTimeout(() => { if (player) player.keys['Space'] = false; }, 140);
          }
        }
        gestureId = null;
        gestureKnob.style.transform = 'translate(0, 0)';
      } else if (t.identifier === lookId) {
        lookId = null;
      }
    }
  };
  container.addEventListener('touchend', endTouch);
  container.addEventListener('touchcancel', endTouch);

  // Tappable hotbar slots 1, 2, 3 (Food, Water, Bandage)
  const slots = document.querySelectorAll('#hotbar .slot');
  if (slots[0]) slots[0].addEventListener('touchstart', (e) => { e.preventDefault(); player.eat((m, t) => ui.notify(m, t)); }, { passive: false });
  if (slots[1]) slots[1].addEventListener('touchstart', (e) => { e.preventDefault(); player.drink((m, t) => ui.notify(m, t)); }, { passive: false });
  if (slots[2]) slots[2].addEventListener('touchstart', (e) => { e.preventDefault(); player.heal((m, t) => ui.notify(m, t)); }, { passive: false });
}

function startSession() {
  sound.init();
  if (isTouchDevice || !renderer.domElement.requestPointerLock) {
    isPlaying = true;
    ui.showPlaying();
  } else {
    renderer.domElement.requestPointerLock();
  }
}

document.getElementById('start-btn').addEventListener('click', startSession);

document.getElementById('restart-btn').addEventListener('click', () => {
  initGame();
  startSession();
});

setupTouchControls();

// Resize robusto para iOS Safari / PWA "Agregar a inicio" / rotación (elimina franjas negras)
function syncViewportSize() {
  if (!renderer || !camera) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  if (ps1Pixelated) {
    renderer.setPixelRatio(1);
    renderer.setSize(Math.max(360, Math.floor(w / 2.5)), Math.max(200, Math.floor(h / 2.5)), false);
  } else {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(w, h, false);
  }
}
window.addEventListener('resize', syncViewportSize);
window.addEventListener('orientationchange', () => setTimeout(syncViewportSize, 180));
if (window.visualViewport) window.visualViewport.addEventListener('resize', syncViewportSize);
setTimeout(syncViewportSize, 300);

// Arrancar el juego de una sin pantalla de "Jugar / Editor de calles"
isPlaying = true;
ui.showPlaying();
const unlockAudioOnce = () => {
  sound.init();
  if (radioSys) radioSys.unlock();
};
window.addEventListener('pointerdown', unlockAudioOnce, { once: true });
window.addEventListener('keydown', unlockAudioOnce, { once: true });
window.addEventListener('touchstart', unlockAudioOnce, { once: true });

function animate(now) {
  if (IS_PS1_GYM) return;
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (isPlaying && player && !player.dead) {
    if (player.infiniteResources) {
      player.inventory.food = 99;
      player.inventory.water = 99;
      player.inventory.bandage = 99;
      player.inventory.wood = 99;
      player.inventory.rope = 99;
      player.inventory.can = 99;
      player.inventory.ladder = 99;
    }
    totalTime += dt;
    const isNight = updateDayNightAndWeather(dt);

    // Update all sculpted San Miguel vehicles (player-driven + AI buses!)
    if (vehicleMgr) vehicleMgr.update(dt, activeVehicle, player, world);
    if (activeVehicle && player.inCar) {
      const isGas = !!(player.keys?.KeyW || player.keys?.ArrowUp || (player.mobileCarGas && player.mobileCarGas > 0));
      engineSound.update(dt, activeVehicle.speed, isGas);
    }

    player.update(dt, world, building, (m, t) => ui.notify(m, t));
    world.updateFoliageTransparency(player.x, player.y, player.z);
    loot.update(dt, totalTime);
    building.update(
      dt, totalTime, player.activeBridge, player.activeBranch, player.branchDistRatio,
      player.getWeight(), isRaining, zombies.zombies, (m, t) => ui.notify(m, t)
    );
    const nearby = ui.zombiesEnabled
      ? zombies.update(dt, player, player.noiseLevel, isNight, (m, t) => ui.notify(m, t))
      : 0;

    // Desactivar mecánicas de hambre, sed, sueño y energía por ahora
    player.hunger = 100;
    player.thirst = 100;
    player.rest = 100;
    player.stamina = 100;
    player.health = 100;

    if (livingWorld) livingWorld.update(dt, timeSys.currentPeriod.id, timeSys.hours, player, activeVehicle);
    if (world.interiorStreamer) world.interiorStreamer.update(player.x, player.z);
    if (world.iconicBuildings) world.iconicBuildings.update(totalTime, isNight, dt, player);
    if (sanRomantico) {
      sanRomantico.setNightMode(isNight, 1.0);
      sanRomantico.update(dt);
    }
    if (radioSys) {
      const rState = radioSys.update(player.x, player.z, !!activeVehicle, dt);
      const pill = document.getElementById('radio-pill');
      if (pill) {
        if (rState.label) {
          pill.textContent = rState.label;
          pill.classList.remove('hidden');
        } else {
          pill.classList.add('hidden');
        }
      }
    }
    updateFootballMode();

    updateInteractionPrompt();
    ui.update(
      player, world, building, gameTimeHours, dayCount, nearby, buildModeIdx, isRaining,
      timeSys.currentPeriod.label, livingWorld ? livingWorld.playerMoney : 500
    );

    if (player.dead) {
      document.exitPointerLock();
      ui.showDeath(player.deathReason, dayCount);
    }
  }

  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

initGame();
requestAnimationFrame(animate);
