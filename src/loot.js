import * as THREE from 'three';

export const ITEM_DEFS = {
  food: { name: 'Comida', weight: 1.2, color: 0xf59e0b, emoji: '🥫' },
  water: { name: 'Agua', weight: 1.5, color: 0x38bdf8, emoji: '💧' },
  bandage: { name: 'Venda', weight: 0.5, color: 0xf87171, emoji: '🩹' },
  wood: { name: 'Madera', weight: 2.5, color: 0xb4824b, emoji: '🪵' },
  rope: { name: 'Soga', weight: 0.8, color: 0xd6d3d1, emoji: '🪢' },
  can: { name: 'Lata', weight: 0.3, color: 0x94a3b8, emoji: '🥫' },
  battery: { name: 'Pila', weight: 0.4, color: 0xfacc15, emoji: '🔋' },
  ladder: { name: 'Escalera', weight: 4.0, color: 0xd97706, emoji: '🪜' },
  crowbar: { name: 'Barreta', weight: 2.2, color: 0xef4444, emoji: '🔧' }
};

export class LootManager {
  constructor(scene) {
    this.scene = scene;
    this.items = []; // { id, type, x, y, z, mesh, collected }
    this._spawnInitialLoot();
  }

  _createMesh(type) {
    const def = ITEM_DEFS[type];
    let geo;
    if (type === 'wood') {
      geo = new THREE.BoxGeometry(0.9, 0.16, 0.24);
    } else if (type === 'ladder') {
      geo = new THREE.BoxGeometry(0.55, 0.12, 1.35);
    } else if (type === 'rope') {
      geo = new THREE.TorusGeometry(0.22, 0.07, 6, 12);
    } else if (type === 'crowbar') {
      geo = new THREE.BoxGeometry(0.12, 0.12, 0.95);
    } else if (type === 'battery') {
      geo = new THREE.CylinderGeometry(0.1, 0.1, 0.28, 8);
    } else {
      geo = new THREE.BoxGeometry(0.32, 0.36, 0.32);
    }
    const mat = new THREE.MeshStandardMaterial({
      color: def.color,
      roughness: 0.5,
      emissive: def.color,
      emissiveIntensity: 0.18
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    return mesh;
  }

  spawnItem(type, x, z, y = 0.25) {
    const mesh = this._createMesh(type);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    const item = {
      id: `loot_${this.items.length}_${Math.random().toString(36).slice(2, 6)}`,
      type,
      x,
      y,
      z,
      mesh,
      collected: false
    };
    this.items.push(item);
    return item;
  }

  _spawnInitialLoot() {
    // Starter supplies inside 2nd-floor middle apartment of 1819 Rosetti (y = 3.4)
    this.spawnItem('wood', -1.2, -2.6, 3.4);
    this.spawnItem('wood', -1.2, -1.6, 3.4);
    this.spawnItem('rope', 1.2, -2.5, 3.4);
    this.spawnItem('food', 1.2, -0.4, 3.4);
    this.spawnItem('water', 1.2, 0.5, 3.4);
    this.spawnItem('battery', -1.2, 0.4, 3.4);
    this.spawnItem('bandage', 0.0, -3.4, 3.4);
    this.spawnItem('can', -1.1, 1.4, 3.4);
    this.spawnItem('ladder', -1.8, 7.2, 0.25); // Escalera en el patio delantero de Rosetti 1819

    // Suburbs (moderate loot)
    const suburbSpots = [
      ['food', -22, -4],
      ['wood', -20, -2],
      ['water', 34, -2],
      ['rope', 32, -3],
      ['battery', -36, 10],
      ['wood', -35, 12],
      ['ladder', 33, 2]
    ];
    for (const [type, x, z] of suburbSpots) {
      this.spawnItem(type, x, z);
    }

    // City (high loot! Inside enterable buildings & alleys)
    const cityLoot = [
      ['food', -16, -34], ['water', -14, -33], ['wood', -17, -36],
      ['crowbar', 4, -64], ['food', 6, -63], ['rope', 2, -65], ['battery', 5, -66],
      ['water', 36, -64], ['wood', 38, -63], ['rope', 34, -65],
      ['food', -34, -66], ['battery', -32, -65], ['wood', -36, -67],
      ['food', -10, -104], ['water', -8, -103], ['rope', -12, -105], ['wood', -10, -106], ['battery', -9, -102],
      ['crowbar', 34, -106], ['food', 36, -105], ['water', 32, -107], ['rope', 35, -104],
      ['wood', -42, -106], ['food', -40, -105], ['battery', -43, -107],
      ['food', 4, -140], ['water', 6, -139], ['rope', 2, -141], ['wood', 5, -142], ['battery', 3, -138],
      // Street/alley pickups
      ['wood', 15, -48], ['battery', 20, -76], ['rope', -12, -85], ['food', 16, -116], ['water', -22, -124]
    ];
    for (const [type, x, z] of cityLoot) {
      this.spawnItem(type, x, z);
    }

    // Forest (very scarce — occasional fallen wood or wild berries)
    const forestLoot = [
      ['wood', -12, 46],
      ['wood', 18, 52],
      ['food', -28, 72],
      ['wood', 32, 84],
      ['wood', -45, 96],
      ['food', 12, 112],
      ['wood', -18, 128]
    ];
    for (const [type, x, z] of forestLoot) {
      this.spawnItem(type, x, z);
    }
  }

  update(dt, time) {
    for (const item of this.items) {
      if (item.collected) continue;
      item.mesh.rotation.y += dt * 1.1;
      item.mesh.position.y = item.y + Math.sin(time * 2.5 + item.x) * 0.06;
    }
  }

  findNearest(x, y, z, maxDist = 2.6) {
    let best = null;
    let bestD2 = maxDist * maxDist;
    for (const item of this.items) {
      if (item.collected) continue;
      const dx = item.x - x;
      const dy = item.y - y;
      const dz = item.z - z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = item;
      }
    }
    return best;
  }

  collect(item) {
    item.collected = true;
    this.scene.remove(item.mesh);
  }
}
