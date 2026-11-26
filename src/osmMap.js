import * as THREE from 'three';
import sanMiguelData from './data/sanMiguel.json';

export const OSM_RADIUS = sanMiguelData.radius || 1600;

const ROAD_WIDTHS = {
  motorway: 14,
  trunk: 13.5,
  primary: 13,
  secondary: 10.5,
  tertiary: 9.5,
  residential: 8.2,
  unclassified: 7.5,
  living_street: 6.0,
  service: 4.8
};

// Build a ribbon quad along a 2D polyline (x, z)
function pushPolylineQuads(positions, normals, pts, width, y) {
  const halfW = width / 2;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, z1] = pts[i];
    const [x2, z2] = pts[i + 1];
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) continue;

    // Perpendicular vector
    const nx = (-dz / len) * halfW;
    const nz = (dx / len) * halfW;

    // Extend slightly at ends to close miter gaps at corners
    const ex = (dx / len) * (halfW * 0.35);
    const ez = (dz / len) * (halfW * 0.35);

    const ax = x1 - ex + nx, az = z1 - ez + nz;
    const bx = x1 - ex - nx, bz = z1 - ez - nz;
    const cx = x2 + ex + nx, cz = z2 + ez + nz;
    const dxp = x2 + ex - nx, dzp = z2 + ez - nz;

    // Triangle 1: A, B, C
    positions.push(ax, y, az, bx, y, bz, cx, y, cz);
    // Triangle 2: B, D, C
    positions.push(bx, y, bz, dxp, y, dzp, cx, y, cz);
    for (let k = 0; k < 6; k++) normals.push(0, 1, 0);
  }
}

export class OsmSanMiguelMap {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;

    // Check if user drew custom streets in the City Builder Editor!
    let custom = null;
    try {
      custom = JSON.parse(localStorage.getItem('zurvival_custom_map') || 'null');
    } catch {}

    if (custom && (custom.roads?.length > 0 || custom.parks?.length > 0 || custom.structures?.length > 0 || custom.walls?.length > 0)) {
      this.roads = (custom.roads || []).map((r) => ({
        name: r.name || 'Calle',
        type: r.width >= 13 ? 'primary' : r.width <= 6 ? 'service' : 'residential',
        customWidth: r.width,
        pts: [[r.x1, r.z1], [r.x2, r.z2]]
      }));
      this.rails = [];
      this.parks = (custom.parks || []).map((p) => ({
        name: 'Plaza',
        pts: [[p.x1, p.z1], [p.x2, p.z1], [p.x2, p.z2], [p.x1, p.z2]]
      }));
      this.osmBuildings = [];
      this._buildRoads();
      this._buildParks();
      this._buildCustomAssets(custom);
    } else {
      this.roads = sanMiguelData.roads || [];
      this.rails = sanMiguelData.rails || [];
      this.parks = sanMiguelData.parks || [];
      this.osmBuildings = sanMiguelData.buildings || [];
      this._buildRoads();
      this._buildRails();
      this._buildParks();
      this._buildOsmBuildings();
      this._buildStreetWalls();
    }
  }

  _buildRoads() {
    const asphaltPos = [];
    const asphaltNorm = [];
    const curbPos = [];
    const curbNorm = [];

    for (const road of this.roads) {
      const w = road.customWidth || ROAD_WIDTHS[road.type] || 8.0;
      pushPolylineQuads(asphaltPos, asphaltNorm, road.pts, w, 0.045);
      // Sidewalk border slightly wider and lower
      pushPolylineQuads(curbPos, curbNorm, road.pts, w + 3.2, 0.025);
    }

    if (curbPos.length > 0) {
      const curbGeo = new THREE.BufferGeometry();
      curbGeo.setAttribute('position', new THREE.Float32BufferAttribute(curbPos, 3));
      curbGeo.setAttribute('normal', new THREE.Float32BufferAttribute(curbNorm, 3));
      const curbMesh = new THREE.Mesh(
        curbGeo,
        new THREE.MeshStandardMaterial({ color: 0x7a828e, roughness: 0.92, side: THREE.DoubleSide })
      );
      curbMesh.receiveShadow = true;
      this.scene.add(curbMesh);
    }

    if (asphaltPos.length > 0) {
      const roadGeo = new THREE.BufferGeometry();
      roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(asphaltPos, 3));
      roadGeo.setAttribute('normal', new THREE.Float32BufferAttribute(asphaltNorm, 3));
      const roadMesh = new THREE.Mesh(
        roadGeo,
        new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.88, side: THREE.DoubleSide })
      );
      roadMesh.receiveShadow = true;
      this.scene.add(roadMesh);
    }
  }

  _buildRails() {
    const railPos = [];
    const railNorm = [];
    for (const r of this.rails) {
      pushPolylineQuads(railPos, railNorm, r.pts, 3.6, 0.06);
    }
    if (railPos.length > 0) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(railPos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(railNorm, 3));
      const mesh = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({ color: 0x4b4239, roughness: 0.95, side: THREE.DoubleSide })
      );
      this.scene.add(mesh);
    }
  }

  _buildParks() {
    const parkMat = new THREE.MeshStandardMaterial({ color: 0x2f5e2c, roughness: 0.95 });
    for (const pk of this.parks) {
      if (pk.pts.length < 3) continue;
      const shape = new THREE.Shape();
      shape.moveTo(pk.pts[0][0], -pk.pts[0][1]);
      for (let i = 1; i < pk.pts.length; i++) {
        shape.lineTo(pk.pts[i][0], -pk.pts[i][1]);
      }
      shape.closePath();
      const geo = new THREE.ShapeGeometry(shape);
      const mesh = new THREE.Mesh(geo, parkMat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = 0.032;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
    }
  }

  _buildOsmBuildings() {
    // Use InstancedMesh for all real OSM building footprints (60 FPS even with 2000+ buildings!)
    const palette = [0xd6cbb5, 0x9a4b37, 0xb87654, 0x9ca3af, 0x64748b, 0xcbd5e1];
    const valid = [];

    for (const b of this.osmBuildings) {
      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (const [x, z] of b.pts) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (z < minZ) minZ = z;
        if (z > maxZ) maxZ = z;
      }
      const cx = (minX + maxX) / 2;
      const cz = (minZ + maxZ) / 2;
      const w = Math.max(4, Math.min(45, maxX - minX));
      const d = Math.max(4, Math.min(45, maxZ - minZ));

      // Keep clear of 1819 Rosetti home (0,0) and Rocío Carnicería (40, -3)
      if (Math.hypot(cx, cz) < 22) continue;
      if (Math.hypot(cx - 40, cz + 3) < 16) continue;

      const levels = b.levels > 0 ? b.levels : ((Math.abs(Math.floor(cx + cz)) % 4 === 0) ? 2 : 1);
      const h = Math.min(22, levels * 3.2 + 0.5);
      valid.push({ cx, cz, w, d, h });
    }

    if (valid.length === 0) return;

    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.88 });
    const inst = new THREE.InstancedMesh(boxGeo, mat, valid.length);
    inst.castShadow = false;
    inst.receiveShadow = true;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    for (let i = 0; i < valid.length; i++) {
      const b = valid[i];
      dummy.position.set(b.cx, b.h / 2, b.cz);
      dummy.scale.set(b.w, b.h, b.d);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);

      color.setHex(palette[i % palette.length]);
      inst.setColorAt(i, color);

      // Register collider for buildings within 450m of origin (keeps physics super fast)
      if (Math.hypot(b.cx, b.cz) < 450) {
        this.world._addBoxCollider(b.cx, b.h / 2, b.cz, b.w, b.h, b.d);
      }
    }

    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    this.scene.add(inst);
  }

  _buildCustomAssets(custom) {
    // 1. Custom drawn walls
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xb8a99a, roughness: 0.9 });
    for (const w of custom.walls || []) {
      const dx = w.x2 - w.x1, dz = w.z2 - w.z1;
      const len = Math.hypot(dx, dz);
      if (len < 0.5) continue;
      const h = w.height || 2.8;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.45, h, len), wallMat);
      mesh.position.set((w.x1 + w.x2) / 2, h / 2, (w.z1 + w.z2) / 2);
      mesh.rotation.y = Math.atan2(dx, dz);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      this.world._addBoxCollider((w.x1 + w.x2) / 2, h / 2, (w.z1 + w.z2) / 2, Math.max(0.6, Math.abs(dx)), h, Math.max(0.6, Math.abs(dz)));
    }

    // 2. Custom houses (1/2/3 floors) & buildings with configurable height + walkable roof
    const colors = { house1: 0xd6cbb5, house2: 0xb88468, house3: 0x9ca3af, building: 0x64748b };
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x525866, roughness: 0.9 });
    for (const s of custom.structures || []) {
      const h = s.height || 3.5;
      const w = s.w || 9.5;
      const d = s.d || 8.5;
      this.world._addWall(s.x, h / 2, s.z, w, h, d, colors[s.type] || 0xd6cbb5);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.3, d + 0.4), roofMat);
      roof.position.set(s.x, h + 0.15, s.z);
      this.scene.add(roof);
      this.world.roofs.push({
        id: `custom_roof_${this.world.roofs.length}`,
        x: s.x, z: s.z, halfW: w / 2 + 0.2, halfD: d / 2 + 0.2,
        y: h + 0.3, hasLadder: true, ladderX: s.x + w / 2 + 0.3, ladderZ: s.z, isHome: false
      });
    }

    // 3. Custom street lamps (with real glowing light at night!)
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x374151, metalness: 0.5, roughness: 0.5 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (const l of custom.lamps || []) {
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 6.0, 6), poleMat);
      pole.position.y = 3.0;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), bulbMat);
      bulb.position.y = 6.1;
      const ptLight = new THREE.PointLight(0xffdd99, 1.8, 22, 1.6);
      ptLight.position.y = 5.8;
      g.add(pole, bulb, ptLight);
      g.position.set(l.x, 0, l.z);
      this.scene.add(g);
    }
  }

  _isInsidePark(x, z) {
    for (const pk of this.parks) {
      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (const [px, pz] of pk.pts) {
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (pz < minZ) minZ = pz;
        if (pz > maxZ) maxZ = pz;
      }
      if (x >= minX - 4 && x <= maxX + 4 && z >= minZ - 4 && z <= maxZ + 4) return true;
    }
    return false;
  }

  _buildStreetWalls() {
    // Place clean façade walls along both sides of real San Miguel streets (leaving intersections & parks open!)
    const palette = [0xd6cbb5, 0xc2b8a3, 0xb88468, 0x9ca3af, 0xa89f91, 0x8d99ae];
    const walls = [];

    for (const road of this.roads) {
      if (road.type === 'service') continue;
      const roadW = ROAD_WIDTHS[road.type] || 8.0;
      const sideOffset = roadW / 2 + 2.6;

      for (let i = 0; i < road.pts.length - 1; i++) {
        const [x1, z1] = road.pts[i];
        const [x2, z2] = road.pts[i + 1];
        const dx = x2 - x1;
        const dz = z2 - z1;
        const segLen = Math.hypot(dx, dz);
        // Only place along mid-block stretches (leave ~12m clear at each corner/intersection!)
        if (segLen < 26) continue;

        const dirX = dx / segLen;
        const dirZ = dz / segLen;
        const normX = -dirZ;
        const normZ = dirX;
        const rotY = Math.atan2(dirX, dirZ);

        const wallLen = Math.min(28, segLen - 20);
        const mx = (x1 + x2) / 2;
        const mz = (z1 + z2) / 2;

        // Only populate within 750m of origin for crisp performance
        if (Math.hypot(mx, mz) > 750) continue;

        for (const side of [-1, 1]) {
          const wx = mx + normX * sideOffset * side;
          const wz = mz + normZ * sideOffset * side;

          // Keep clear of 1819 Rosetti (0,0), Rocío Carnicería (40,-3), and parks!
          if (Math.hypot(wx, wz) < 28) continue;
          if (Math.hypot(wx - 40, wz + 3) < 20) continue;
          if (this._isInsidePark(wx, wz)) continue;

          const h = 3.2 + (Math.abs(Math.floor(wx + wz)) % 3) * 1.1;
          walls.push({ x: wx, z: wz, len: wallLen, h, rotY });
        }
      }
    }

    if (walls.length === 0) return;

    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.9 });
    const inst = new THREE.InstancedMesh(geo, mat, walls.length);
    inst.receiveShadow = true;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    for (let i = 0; i < walls.length; i++) {
      const w = walls[i];
      dummy.position.set(w.x, w.h / 2, w.z);
      dummy.rotation.set(0, w.rotY, 0);
      dummy.scale.set(0.7, w.h, w.len);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);

      color.setHex(palette[i % palette.length]);
      inst.setColorAt(i, color);
    }

    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    this.scene.add(inst);
  }

  _buildCustomAssets(custom) {
    // 1. Custom drawn walls
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xb8a99a, roughness: 0.9 });
    for (const w of custom.walls || []) {
      const dx = w.x2 - w.x1, dz = w.z2 - w.z1;
      const len = Math.hypot(dx, dz);
      if (len < 0.5) continue;
      const h = w.height || 2.8;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.45, h, len), wallMat);
      mesh.position.set((w.x1 + w.x2) / 2, h / 2, (w.z1 + w.z2) / 2);
      mesh.rotation.y = Math.atan2(dx, dz);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      this.world._addBoxCollider((w.x1 + w.x2) / 2, h / 2, (w.z1 + w.z2) / 2, Math.max(0.6, Math.abs(dx)), h, Math.max(0.6, Math.abs(dz)));
    }

    // 2. Custom houses (1/2/3 floors) & buildings with configurable height + walkable roof
    const colors = { house1: 0xd6cbb5, house2: 0xb88468, house3: 0x9ca3af, building: 0x64748b };
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x525866, roughness: 0.9 });
    for (const s of custom.structures || []) {
      const h = s.height || 3.5;
      const w = s.w || 9.5;
      const d = s.d || 8.5;
      this.world._addWall(s.x, h / 2, s.z, w, h, d, colors[s.type] || 0xd6cbb5);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.3, d + 0.4), roofMat);
      roof.position.set(s.x, h + 0.15, s.z);
      this.scene.add(roof);
      this.world.roofs.push({
        id: `custom_roof_${this.world.roofs.length}`,
        x: s.x, z: s.z, halfW: w / 2 + 0.2, halfD: d / 2 + 0.2,
        y: h + 0.3, hasLadder: true, ladderX: s.x + w / 2 + 0.3, ladderZ: s.z, isHome: false
      });
    }

    // 3. Custom street lamps (with real glowing light at night!)
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x374151, metalness: 0.5, roughness: 0.5 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (const l of custom.lamps || []) {
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 6.0, 6), poleMat);
      pole.position.y = 3.0;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), bulbMat);
      bulb.position.y = 6.1;
      const ptLight = new THREE.PointLight(0xffdd99, 1.8, 22, 1.6);
      ptLight.position.y = 5.8;
      g.add(pole, bulb, ptLight);
      g.position.set(l.x, 0, l.z);
      this.scene.add(g);
    }
  }

  getNearestStreetName(px, pz) {
    let bestName = '';
    let bestD2 = 38 * 38;
    for (const road of this.roads) {
      if (!road.name) continue;
      for (let i = 0; i < road.pts.length - 1; i++) {
        const [x1, z1] = road.pts[i];
        const [x2, z2] = road.pts[i + 1];
        const dx = x2 - x1;
        const dz = z2 - z1;
        const len2 = dx * dx + dz * dz;
        const t = len2 > 0.01 ? Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / len2)) : 0;
        const cx = x1 + t * dx;
        const cz = z1 + t * dz;
        const d2 = (px - cx) * (px - cx) + (pz - cz) * (pz - cz);
        if (d2 < bestD2) {
          bestD2 = d2;
          bestName = road.name;
        }
      }
    }
    return bestName;
  }
}
