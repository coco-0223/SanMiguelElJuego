import * as THREE from 'three';
import { buildRosettiHome, buildNiceHouse } from './houses.js';
import { buildRocioCarniceria } from './rocioCarniceria.js';
import { buildKangarooGym } from './kangarooGym.js';
import {
  buildCathedralLandmark,
  buildBankLandmark,
  buildStylizedCornerShops,
  buildShopsAndFlowerKiosk,
  buildDetailedApartmentTower
} from './sanMiguelLandmarks.js';
import {
  addMunicipalStreetSign,
  addTrafficLight,
  addBusStop
} from './architectureKit.js';
import {
  createWeatheredAsphaltTexture,
  createSidewalkTexture,
  buildDetailedRosettiSidewalk
} from './rosettiStreet.js';

export const SIDEWALK_Y = 0.22;

export function getCurveOffset(z) {
  if (z <= 184) return 0;
  const t = (z - 184) / 368;
  return -Math.pow(t, 1.35) * 48;
}

export function getCurveSlope(z) {
  if (z <= 184) return 0;
  const t = (z - 184) / 368;
  return -(1.35 * 48 / 368) * Math.pow(t, 0.35);
}

export function getCurveAngle(z) {
  return Math.atan2(getCurveSlope(z), 1);
}

export function isPointOnAsphalt(x, z, margin = 0) {
  const curve = getCurveOffset(z);
  const rocaX = SAN_MIGUEL_STREETS.rocaBaseX + curve;
  const espanaX = SAN_MIGUEL_STREETS.espanaBaseX + curve;
  const tribX = SAN_MIGUEL_STREETS.tribulatoX;

  if (z >= -100 && z <= 570) {
    if (Math.abs(x - rocaX) < 5.5 + margin) return true;
    if (Math.abs(x - espanaX) < 5.5 + margin) return true;
    if (Math.abs(x - tribX) < 10.0 + margin) return true;
  }
  for (const st of GREEN_STREETS) {
    if (Math.abs(z - st.z) < st.width / 2 + margin && x >= rocaX - 6 && x <= tribX + 10) {
      return true;
    }
  }
  return false;
}

export const GREEN_STREETS = [
  { name: 'DORREGO', z: -88, width: 10 },
  { name: 'ROSETTI', z: 0, width: 10 },
  { name: 'VICENTE LÓPEZ', z: 92, width: 10 },
  { name: 'CÉSAR H. MALNATTI', z: 184, width: 10 },
  { name: 'MENDOZA', z: 276, width: 10 },
  { name: 'SAN LORENZO', z: 368, width: 10 },
  { name: 'URQUIZA', z: 460, width: 10 },
  { name: 'SERRANO', z: 552, width: 10 }
];

export const SAN_MIGUEL_STREETS = {
  green: GREEN_STREETS,
  rocaBaseX: -56,
  espanaBaseX: 56,
  tribulatoX: 168
};

export function getSanMiguelStreetName(x, z) {
  if (x > 180 && x < 208 && z > -26 && z < -2) {
    return { name: 'KANGAROO — FIGHT & FITNESS', danger: 'Gimnasio', dangerClass: 'danger-low' };
  }
  if (x > 64 && x < 79 && z > 6 && z < 21) {
    return { name: 'ROCÍO CARNICERÍA & GRANJA', danger: 'Comercio', dangerClass: 'danger-med' };
  }
  if (Math.abs(x) < 12 && z > 4 && z < 26) {
    return { name: 'ROSETTI 1819 (TU CASA)', danger: 'Tu Barrio', dangerClass: 'danger-med' };
  }
  if (x > 74 && x < 140 && z > 10 && z < 48) {
    return { name: 'PURO CLUB DEPORTIVO', danger: 'Riesgo Medio', dangerClass: 'danger-med' };
  }
  if (x > 68 && x < 116 && z > 52 && z < 84) {
    return { name: 'ESCUELA JORGE LUIS BORGES', danger: 'Riesgo Alto', dangerClass: 'danger-high' };
  }
  if (Math.abs(x - SAN_MIGUEL_STREETS.tribulatoX) < 12) {
    return { name: 'CONCEJAL TRIBULATO (MANO ÚNICA)', danger: 'Avenida', dangerClass: 'danger-high' };
  }
  const curve = getCurveOffset(z);
  if (Math.abs(x - (SAN_MIGUEL_STREETS.rocaBaseX + curve)) < 9) {
    return { name: 'JULIO A. ROCA', danger: 'San Miguel', dangerClass: 'danger-high' };
  }
  if (Math.abs(x - (SAN_MIGUEL_STREETS.espanaBaseX + curve)) < 9) {
    return { name: 'CALLE ESPAÑA', danger: 'San Miguel', dangerClass: 'danger-high' };
  }
  for (const st of GREEN_STREETS) {
    if (Math.abs(z - st.z) < 9) {
      return { name: st.name, danger: 'San Miguel', dangerClass: 'danger-med' };
    }
  }
  if (z < -115) return { name: 'BOSQUE (NORTE)', danger: 'Riesgo Bajo', dangerClass: 'danger-low' };
  return { name: 'SAN MIGUEL (BARRIO)', danger: 'Riesgo Medio', dangerClass: 'danger-med' };
}

export function getGroundHeightAt(x, z) {
  if (z < -104) return 0; // Bosque norte
  return isPointOnAsphalt(x, z, 0) ? 0.05 : SIDEWALK_Y;
}

function createRoundedRectShape(w, d, r) {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hd = d / 2;
  const rad = Math.min(r, hw * 0.4, hd * 0.4);
  s.moveTo(-hw + rad, -hd);
  s.lineTo(hw - rad, -hd);
  s.quadraticCurveTo(hw, -hd, hw, -hd + rad);
  s.lineTo(hw, hd - rad);
  s.quadraticCurveTo(hw, hd, hw - rad, hd);
  s.lineTo(-hw + rad, hd);
  s.quadraticCurveTo(-hw, hd, -hw, hd - rad);
  s.lineTo(-hw, -hd + rad);
  s.quadraticCurveTo(-hw, -hd, -hw + rad, -hd);
  return s;
}

function addRoundedBlockSidewalk(scene, xMin, xMax, zMin, zMax, sidewalkMat, curbMat, curveOffsetMid = 0) {
  const w = xMax - xMin;
  const d = zMax - zMin;
  if (w < 6 || d < 6) return;
  const cx = (xMin + xMax) / 2;
  const cz = (zMin + zMax) / 2;

  // Cordón perimetral redondeado (gris distinto o amarillo)
  const outerGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(w, d, 2.2), { depth: SIDEWALK_Y, bevelEnabled: false });
  outerGeo.rotateX(-Math.PI / 2);
  const outer = new THREE.Mesh(outerGeo, curbMat);
  outer.position.set(cx, 0, cz);
  outer.receiveShadow = true;
  scene.add(outer);

  // Vereda interior (apenas 0.28m hacia adentro para que se vea el cordón pintado limpio en todo el borde curvo!)
  const innerGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(w - 0.56, d - 0.56, 1.95), { depth: SIDEWALK_Y + 0.008, bevelEnabled: false });
  innerGeo.rotateX(-Math.PI / 2);
  const inner = new THREE.Mesh(innerGeo, sidewalkMat);
  inner.position.set(cx, 0, cz);
  inner.receiveShadow = true;
  scene.add(inner);
}

function addRoadStrip(scene, pts, width, asphaltMat, sidewalkMat, lineMat, isOneWayAvenue = false) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, z1] = pts[i];
    const [x2, z2] = pts[i + 1];
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) continue;

    const mx = (x1 + x2) / 2;
    const mz = (z1 + z2) / 2;
    const rotY = Math.atan2(dx, dz);

    // Asfalto continuo (las bocacalles quedan 100% libres, sin veredas cruzando la calle!)
    const road = new THREE.Mesh(new THREE.PlaneGeometry(width, len + 2.0), asphaltMat);
    road.rotation.order = 'YXZ';
    road.rotation.y = rotY;
    road.rotation.x = -Math.PI / 2;
    road.position.set(mx, 0.05, mz);
    road.receiveShadow = true;
    scene.add(road);

    const dashCount = Math.floor(len / 11);
    for (let d = 1; d < dashCount; d++) {
      const t = d / dashCount;
      const lx = x1 + dx * t;
      const lz = z1 + dz * t;
      if (isOneWayAvenue) {
        for (const offset of [-3.3, 3.3]) {
          const nx = (dz / len) * offset;
          const nz = (-dx / len) * offset;
          const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 4.2), lineMat);
          dash.rotation.order = 'YXZ';
          dash.rotation.y = rotY;
          dash.rotation.x = -Math.PI / 2;
          dash.position.set(lx + nx, 0.065, lz + nz);
          scene.add(dash);
        }
        if (d % 3 === 0) {
          const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.2, 3), lineMat);
          arrow.rotation.x = -Math.PI / 2;
          arrow.position.set(lx, 0.07, lz);
          scene.add(arrow);
        }
      } else {
        const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 4.0), lineMat);
        dash.rotation.order = 'YXZ';
        dash.rotation.y = rotY;
        dash.rotation.x = -Math.PI / 2;
        dash.position.set(lx, 0.065, lz);
        scene.add(dash);
      }
    }
  }
}

export function buildSanMiguelNeighborhood(world) {
  const scene = world.scene;
  const asphaltTex = createWeatheredAsphaltTexture();
  const sidewalkTex = createSidewalkTexture();
  const asphaltMat = new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.9, side: THREE.DoubleSide });
  const sidewalkMat = new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.92, side: THREE.DoubleSide });
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, side: THREE.DoubleSide });

  const rocaPts = [];
  const espanaPts = [];
  for (let z = -105; z <= 570; z += 22) {
    const c = getCurveOffset(z);
    rocaPts.push([SAN_MIGUEL_STREETS.rocaBaseX + c, z]);
    espanaPts.push([SAN_MIGUEL_STREETS.espanaBaseX + c, z]);
  }
  addRoadStrip(scene, rocaPts, 10, asphaltMat, sidewalkMat, lineMat, false);
  addRoadStrip(scene, espanaPts, 10, asphaltMat, sidewalkMat, lineMat, false);
  addRoadStrip(scene, [[SAN_MIGUEL_STREETS.tribulatoX, -105], [SAN_MIGUEL_STREETS.tribulatoX, 570]], 20, asphaltMat, sidewalkMat, lineMat, true);

  for (const st of GREEN_STREETS) {
    const c = getCurveOffset(st.z);
    addRoadStrip(scene, [[SAN_MIGUEL_STREETS.rocaBaseX + c, st.z], [SAN_MIGUEL_STREETS.tribulatoX, st.z]], st.width, asphaltMat, sidewalkMat, lineMat, false);
  }

  // Block 1: Tu manzana (Rosetti <-> Vicente López)
  buildRosettiHome(world, 0, 14);
  buildDetailedRosettiSidewalk(world);
  buildNiceHouse(world, -22, 14, 9.2, 8.2, 'terracotta', Math.PI);
  buildNiceHouse(world, 24, 14, 9.0, 8.2, 'cream', Math.PI);
  buildNiceHouse(world, 37, 14, 9.2, 8.5, 'corner2story', Math.PI);

  const vlStyles = ['cream', 'brick', 'corner2story', 'green', 'terracotta', 'cream', 'slate'];
  vlStyles.forEach((st, idx) => {
    buildNiceHouse(world, -39 + idx * 13, 78, 9.2, 8.5, st, 0);
  });

  const poolMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2 });
  const poolBorderMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.8 });
  for (const [px, pz] of [[-16, 42], [-6, 56]]) {
    const border = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.22, 4.2), poolBorderMat);
    border.position.set(px, 0.22, pz);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.4), poolMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(px, 0.34, pz);
    scene.add(border, water);
  }

  // Block 2: Rocío Carnicería + Puro Club + Escuela Borges + Esquina Turquesa Kiosco 24hs & Confitería!
  buildRocioCarniceria(world, 72, 13, Math.PI);
  world.buildings.push({ x: 72, z: 13, w: 13, d: 11, isHome: true });

  // Stylized Teal Kiosco 24hs + Confitería with umbrella tables right on Rosetti & Tribulato!
  buildStylizedCornerShops(world, 144, 15, 0);

  const court = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 24),
    new THREE.MeshStandardMaterial({ color: 0x1e4d3a, roughness: 0.85 })
  );
  court.rotation.x = -Math.PI / 2;
  court.position.set(110, 0.12, 30);
  scene.add(court);

  // Upgraded Escuela Borges with detailed apartment/institutional wing
  buildDetailedApartmentTower(world, 90, 72, 0, '#cbd5e1', '#94a3b8');
  buildDetailedApartmentTower(world, 146, 72, Math.PI / 2, '#d97706', '#b45309');

  // Featured Landmarks placed cleanly along Tribulato & España!
  buildBankLandmark(world, 146, 110, Math.PI); // Banco Nación on Vicente López & Tribulato!
  buildShopsAndFlowerKiosk(world, 144, 200, Math.PI); // Rigel + La Fábrica + Puesto de Flores on Malnatti & Tribulato!
  buildCathedralLandmark(world, 96, 256, 0); // Catedral de San Miguel + Plazoleta facing Mendoza!

  // Municipal Black Street Signs + Traffic Lights + Glazed Bus Stops!
  addMunicipalStreetSign(scene, -49, 6.5, 'ROSETTI', 'J. A. ROCA');
  addMunicipalStreetSign(scene, 49, 6.5, 'ROSETTI', 'ESPAÑA');
  addMunicipalStreetSign(scene, 154, 6.5, 'ROSETTI', 'TRIBULATO');
  addMunicipalStreetSign(scene, 49, 85.5, 'VICENTE LÓPEZ', 'ESPAÑA');
  addMunicipalStreetSign(scene, 154, 85.5, 'VICENTE LÓPEZ', 'TRIBULATO');

  for (const sz of [0, 92, 184, 276]) {
    addTrafficLight(scene, 155, sz + 7, 0);
  }
  addBusStop(scene, 155.5, 42, Math.PI);
  addBusStop(scene, 155.5, 142, Math.PI);
  addBusStop(scene, 155.5, 242, Math.PI);

  // Remaining blocks (Dorrego -> Serrano) with detailed houses & apartment towers!
  const styles = ['cream', 'brick', 'terracotta', 'green', 'corner2story', 'slate'];
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x355c2e, roughness: 0.95 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x374151, metalness: 0.5, roughness: 0.5 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  let idx = 0;
  for (const bz of [-44, 138, 230, 322, 414, 506]) {
    const c = getCurveOffset(bz);
    const rocaX = SAN_MIGUEL_STREETS.rocaBaseX + c;
    const espanaX = SAN_MIGUEL_STREETS.espanaBaseX + c;
    const tribX = SAN_MIGUEL_STREETS.tribulatoX;

    const innerRE = new THREE.Mesh(new THREE.PlaneGeometry(76, 52), grassMat);
    innerRE.rotation.x = -Math.PI / 2;
    innerRE.position.set(c, 0.08, bz);
    scene.add(innerRE);

    for (let ox = -40; ox <= 40; ox += 13.3) {
      idx++;
      buildNiceHouse(world, ox + c, bz - 31, 9.5, 8.5, styles[idx % styles.length], Math.PI);
      buildNiceHouse(world, ox + c, bz + 31, 9.5, 8.5, styles[(idx + 3) % styles.length], 0);
    }
    for (const hz of [bz - 10, bz + 10]) {
      const cH = getCurveOffset(hz);
      const ang = getCurveAngle(hz);
      const rX = SAN_MIGUEL_STREETS.rocaBaseX + cH;
      const eX = SAN_MIGUEL_STREETS.espanaBaseX + cH;
      buildNiceHouse(world, rX + 15.0, hz, 9.5, 8.5, styles[(idx + 1) % styles.length], -Math.PI / 2 + ang);
      buildNiceHouse(world, eX - 15.0, hz, 9.5, 8.5, styles[(idx + 2) % styles.length], Math.PI / 2 + ang);
      idx += 2;
    }

    const midET = (espanaX + tribX) / 2;
    const innerET = new THREE.Mesh(new THREE.PlaneGeometry(68, 52), grassMat);
    innerET.rotation.x = -Math.PI / 2;
    innerET.position.set(midET, 0.08, bz);
    scene.add(innerET);

    // Detailed apartment towers & houses along Av. Concejal Tribulato (skipping spots occupied by Bank/Shops!)
    for (const tz of [bz - 22, bz + 22]) {
      if (Math.abs(tz - 110) < 18 || Math.abs(tz - 200) < 18) continue;
      if (idx++ % 2 === 0) {
        buildDetailedApartmentTower(
          world,
          tribX - 20,
          tz,
          Math.PI / 2,
          idx % 3 === 0 ? '#d97706' : '#e7e5e4',
          idx % 3 === 0 ? '#b45309' : '#a8a29e'
        );
      } else {
        buildNiceHouse(world, tribX - 18, tz, 11, 9.5, 'corner2story', Math.PI / 2);
      }
    }
    for (const ez of [bz - 24, bz, bz + 24]) {
      if (bz === 230 && ez >= 0) continue; // keep Cathedral plaza clear!
      const eX = SAN_MIGUEL_STREETS.espanaBaseX + getCurveOffset(ez);
      const ang = getCurveAngle(ez);
      buildNiceHouse(world, eX + 15.4, ez, 9.5, 9.0, styles[idx++ % styles.length], -Math.PI / 2 + ang);
    }

    for (const lx of [espanaX + 7, tribX - 12]) {
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 6.2, 6), poleMat);
      pole.position.y = 3.1;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), bulbMat);
      bulb.position.y = 6.2;
      g.add(pole, bulb);
      g.position.set(lx, 0, bz - 40);
      scene.add(g);
    }
  }

  // Set Padel House
  const padelX = SAN_MIGUEL_STREETS.espanaBaseX + getCurveOffset(350) + 36;
  const padelCourt = new THREE.Mesh(
    new THREE.PlaneGeometry(22, 14),
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.7 })
  );
  padelCourt.rotation.x = -Math.PI / 2;
  padelCourt.position.set(padelX, 0.14, 348);
  scene.add(padelCourt);

  // Manzanas con veredas elevadas y esquinas curvas reales (sin cruzar nunca las bocacalles!)
  const curbGreyMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.78 });
  const curbYellowMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.78 });

  for (let i = 0; i < GREEN_STREETS.length - 1; i++) {
    const zMin = GREEN_STREETS[i].z + GREEN_STREETS[i].width / 2;
    const zMax = GREEN_STREETS[i + 1].z - GREEN_STREETS[i + 1].width / 2;
    const zMid = (zMin + zMax) / 2;
    const cMid = getCurveOffset(zMid);
    const rocaEast = SAN_MIGUEL_STREETS.rocaBaseX + cMid + 5.5;
    const espanaWest = SAN_MIGUEL_STREETS.espanaBaseX + cMid - 5.5;
    const espanaEast = SAN_MIGUEL_STREETS.espanaBaseX + cMid + 5.5;
    const tribWest = SAN_MIGUEL_STREETS.tribulatoX - 10.0;

    // Manzana entre Roca y España (cordón gris)
    addRoundedBlockSidewalk(scene, rocaEast, espanaWest, zMin, zMax, sidewalkMat, curbGreyMat);
    // Manzana entre España y Tribulato (cordón amarillo en la franja céntrica de Tribulato)
    addRoundedBlockSidewalk(scene, espanaEast, tribWest, zMin, zMax, sidewalkMat, curbYellowMat);
  }

  // KANGAROO — FIGHT & FITNESS (Esquina Concejal Tribulato y Rosetti, cruzando Tribulato!)
  buildKangarooGym(world, 194, -14);
}
