import { GREEN_STREETS, SAN_MIGUEL_STREETS, getCurveOffset, getCurveAngle } from './sanMiguelBlock.js';
import { ICONIC_BUILDINGS_DEFAULT, ICONIC_LAYOUT_STORAGE_KEY } from './iconicBuildings.js';
import savedLayoutJson from './data/iconicLayout.json';

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const selectedInfo = document.getElementById('selected-info');

// Edificios importantes fijos del barrio (no casas genéricas)
const FIXED_LANDMARKS = [
  { id: 'home', label: '🏠 Rosetti 1819 (Tu Casa)', x: 0, z: 15, w: 18, d: 14, color: '#10b981' },
  { id: 'rocio', label: '🥩 Rocío Carnicería', x: 72, z: 13, w: 14, d: 12, color: '#f97316' },
  { id: 'kangaroo', label: '🥊 Kangaroo Gym', x: 194, z: -14, w: 24, d: 18, color: '#f43f5e' },
  { id: 'puro', label: '⚽ Puro Club Deportivo', x: 107, z: 29, w: 58, d: 34, color: '#14b8a6' }
];

// Cargar edificios icónicos arrastrables desde src/data/iconicLayout.json
function loadIconicBuildings() {
  const base = ICONIC_BUILDINGS_DEFAULT.map((b) => ({ ...b }));
  if (Array.isArray(savedLayoutJson)) {
    savedLayoutJson.forEach((s) => {
      const match = base.find((b) => b.id === s.id);
      if (match) {
        match.x = Number(s.x) || match.x;
        match.z = Number(s.z) || match.z;
        match.rotY = Number(s.rotY) || 0;
      }
    });
  }
  return base;
}

let draggables = loadIconicBuildings();
let selectedId = draggables[0]?.id || null;

// Cámara 2D (mundo -> pantalla)
let camX = 110;
let camZ = 110;
let scale = 1.6; // px por metro

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  draw();
}
window.addEventListener('resize', resize);

function worldToScreen(wx, wz) {
  return {
    sx: canvas.width / 2 + (wx - camX) * scale,
    sy: canvas.height / 2 + (wz - camZ) * scale
  };
}

function screenToWorld(sx, sy) {
  return {
    wx: camX + (sx - canvas.width / 2) / scale,
    wz: camZ + (sy - canvas.height / 2) / scale
  };
}

function getSelected() {
  return draggables.find((b) => b.id === selectedId) || null;
}

function updateSelectedInfo() {
  const sel = getSelected();
  if (!sel) {
    selectedInfo.textContent = 'Seleccioná un edificio icónico para moverlo';
    return;
  }
  const deg = Math.round(((sel.rotY * 180) / Math.PI) % 360);
  selectedInfo.textContent = `${sel.label}  |  x: ${Math.round(sel.x)}, z: ${Math.round(sel.z)}, rot: ${deg}°`;
}

function buildPayload() {
  return draggables.map(({ id, x, z, rotY }) => ({
    id,
    x: Math.round(x * 10) / 10,
    z: Math.round(z * 10) / 10,
    rotY
  }));
}

function saveLayout(writeToFile = false) {
  const payload = buildPayload();
  localStorage.setItem(ICONIC_LAYOUT_STORAGE_KEY, JSON.stringify(payload));
  // Escribir en disco (iconicLayout.json) SOLO al tocar "GUARDAR EN EL JUEGO" para no recargar mientras arrastrás!
  if (writeToFile) {
    fetch('/api/save-layout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).catch(() => {});
  }
  return payload;
}

// Hit test con rotación
function hitTestDraggable(wx, wz) {
  for (let i = draggables.length - 1; i >= 0; i--) {
    const b = draggables[i];
    const dx = wx - b.x;
    const dz = wz - b.z;
    // Transformar al espacio local del edificio (Three.js rotation.y)
    const c = Math.cos(b.rotY);
    const s = Math.sin(b.rotY);
    const lx = dx * c - dz * s;
    const lz = dx * s + dz * c;
    if (Math.abs(lx) <= b.w / 2 + 2 && Math.abs(lz) <= b.d / 2 + 2) {
      return b;
    }
  }
  return null;
}

// Dibujo del mapa actual de San Miguel
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Fondo terreno
  ctx.fillStyle = '#151c26';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Bosque norte (z < -104)
  const forestBottom = worldToScreen(0, -104).sy;
  if (forestBottom > 0) {
    ctx.fillStyle = 'rgba(22, 101, 52, 0.28)';
    ctx.fillRect(0, 0, canvas.width, Math.min(canvas.height, forestBottom));
    ctx.fillStyle = 'rgba(134, 239, 172, 0.6)';
    ctx.font = 'bold 13px Segoe UI';
    ctx.fillText('🌲 BOSQUE NORTE (z < -104)', 20, Math.min(forestBottom - 12, 85));
  }

  // Grilla cada 20m
  const step = 20;
  const tl = screenToWorld(0, 0);
  const br = screenToWorld(canvas.width, canvas.height);
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = Math.floor(tl.wx / step) * step; x <= br.wx; x += step) {
    const sx = worldToScreen(x, 0).sx;
    ctx.moveTo(sx, 0); ctx.lineTo(sx, canvas.height);
  }
  for (let z = Math.floor(tl.wz / step) * step; z <= br.wz; z += step) {
    const sy = worldToScreen(0, z).sy;
    ctx.moveTo(0, sy); ctx.lineTo(canvas.width, sy);
  }
  ctx.stroke();

  // Calles transversales (GREEN_STREETS) con veredas exactas (+4.4m)
  GREEN_STREETS.forEach((st) => {
    const curve = getCurveOffset(st.z);
    const xStart = SAN_MIGUEL_STREETS.rocaBaseX + curve;
    const xEnd = SAN_MIGUEL_STREETS.balbinX;
    const p1 = worldToScreen(xStart, st.z);
    const p2 = worldToScreen(xEnd, st.z);

    // Vereda
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = Math.max(6, (st.width + 4.4) * scale);
    ctx.beginPath();
    ctx.moveTo(p1.sx, p1.sy);
    ctx.lineTo(p2.sx, p2.sy);
    ctx.stroke();

    // Asfalto
    ctx.strokeStyle = '#263142';
    ctx.lineWidth = Math.max(4, st.width * scale);
    ctx.beginPath();
    ctx.moveTo(p1.sx, p1.sy);
    ctx.lineTo(p2.sx, p2.sy);
    ctx.stroke();

    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 11px Segoe UI';
    ctx.fillText(st.name, p1.sx + 10, p1.sy - Math.max(5, ((st.width + 4.4) * scale) / 2) - 3);
  });

  // Calles longitudinales curvas: Julio A. Roca y España (con vereda + asfalto)
  const drawCurvedRoad = (baseX, label, width) => {
    const trace = () => {
      ctx.beginPath();
      for (let z = -100; z <= 570; z += 16) {
        const wx = baseX + getCurveOffset(z);
        const p = worldToScreen(wx, z);
        if (z === -100) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
      }
      ctx.stroke();
    };
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = Math.max(7, (width + 4.4) * scale);
    trace();

    ctx.strokeStyle = '#263142';
    ctx.lineWidth = Math.max(4, width * scale);
    trace();

    const lblPos = worldToScreen(baseX + getCurveOffset(40), 40);
    ctx.save();
    ctx.translate(lblPos.sx, lblPos.sy);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 11px Segoe UI';
    ctx.fillText(label, 0, -10);
    ctx.restore();
  };

  drawCurvedRoad(SAN_MIGUEL_STREETS.rocaBaseX, 'JULIO A. ROCA', 11);
  drawCurvedRoad(SAN_MIGUEL_STREETS.espanaBaseX, 'CALLE ESPAÑA', 11);

  // Av. Concejal Tribulato (vereda + doble ancho asfalto)
  const t1 = worldToScreen(SAN_MIGUEL_STREETS.tribulatoX, -100);
  const t2 = worldToScreen(SAN_MIGUEL_STREETS.tribulatoX, 570);
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = Math.max(10, 24.4 * scale);
  ctx.beginPath(); ctx.moveTo(t1.sx, t1.sy); ctx.lineTo(t2.sx, t2.sy); ctx.stroke();

  ctx.strokeStyle = '#263142';
  ctx.lineWidth = Math.max(7, 20 * scale);
  ctx.beginPath(); ctx.moveTo(t1.sx, t1.sy); ctx.lineTo(t2.sx, t2.sy); ctx.stroke();

  // Av. Ricardo Balbín (doble ancho 20m, doble mano 4 carriles)
  const b1 = worldToScreen(SAN_MIGUEL_STREETS.balbinX, -100);
  const b2 = worldToScreen(SAN_MIGUEL_STREETS.balbinX, 570);
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = Math.max(10, 24.4 * scale);
  ctx.beginPath(); ctx.moveTo(b1.sx, b1.sy); ctx.lineTo(b2.sx, b2.sy); ctx.stroke();

  ctx.strokeStyle = '#263142';
  ctx.lineWidth = Math.max(7, 20 * scale);
  ctx.beginPath(); ctx.moveTo(b1.sx, b1.sy); ctx.lineTo(b2.sx, b2.sy); ctx.stroke();

  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(b1.sx, b1.sy); ctx.lineTo(b2.sx, b2.sy); ctx.stroke();

  ctx.save();
  const bLbl = worldToScreen(SAN_MIGUEL_STREETS.balbinX, 40);
  ctx.translate(bLbl.sx, bLbl.sy);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 12px Segoe UI';
  ctx.fillText('AV. RICARDO BALBÍN (DOBLE MANO)', 0, 4);
  ctx.restore();

  ctx.save();
  const tLbl = worldToScreen(SAN_MIGUEL_STREETS.tribulatoX, 40);
  ctx.translate(tLbl.sx, tLbl.sy);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 12px Segoe UI';
  ctx.fillText('AV. CONCEJAL TRIBULATO (MANO ÚNICA)', 0, 4);
  ctx.restore();

  // Edificios importantes fijos (referencia)
  FIXED_LANDMARKS.forEach((b) => {
    const p = worldToScreen(b.x, b.z);
    const pw = b.w * scale;
    const pd = b.d * scale;
    ctx.fillStyle = b.color + '44';
    ctx.strokeStyle = b.color;
    ctx.lineWidth = 2;
    ctx.fillRect(p.sx - pw / 2, p.sy - pd / 2, pw, pd);
    ctx.strokeRect(p.sx - pw / 2, p.sy - pd / 2, pw, pd);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 11px Segoe UI';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, p.sx, p.sy + 4);
  });

  // Edificios icónicos arrastrables (con rotación y flecha de frente)
  draggables.forEach((b) => {
    const isSel = b.id === selectedId;
    const p = worldToScreen(b.x, b.z);
    const pw = b.w * scale;
    const pd = b.d * scale;

    ctx.save();
    ctx.translate(p.sx, p.sy);
    // En canvas 2D (+X derecha, +Y abajo = +Z), rotación Three.js Y es -rotY
    ctx.rotate(-b.rotY);

    ctx.fillStyle = isSel ? b.color + '99' : b.color + '66';
    ctx.strokeStyle = isSel ? '#ffffff' : b.color;
    ctx.lineWidth = isSel ? 3 : 2;
    ctx.fillRect(-pw / 2, -pd / 2, pw, pd);
    ctx.strokeRect(-pw / 2, -pd / 2, pw, pd);

    // Flecha indicando el frente (+Z local en Three.js = +Y en canvas)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, pd / 2 + 10);
    ctx.lineTo(-6, pd / 2 + 1);
    ctx.lineTo(6, pd / 2 + 1);
    ctx.closePath();
    ctx.fill();

    ctx.restore();

    // Etiqueta legible siempre horizontal
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px Segoe UI';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, p.sx, p.sy + 4);
  });
  // Guías visuales de imán (Shift)
  if (snapGuides.length) {
    ctx.save();
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    snapGuides.forEach((g) => {
      ctx.beginPath();
      if (g.axis === 'x') {
        const sx = worldToScreen(g.val, 0).sx;
        ctx.moveTo(sx, 0); ctx.lineTo(sx, canvas.height);
      } else {
        const sy = worldToScreen(0, g.val).sy;
        ctx.moveTo(0, sy); ctx.lineTo(canvas.width, sy);
      }
      ctx.stroke();
    });
    ctx.restore();
  }
  ctx.textAlign = 'left';
}

// Interacción mouse (drag edificios + pan mapa + zoom)
let draggingBuilding = null;
let dragOffsetX = 0;
let dragOffsetZ = 0;
let isPanning = false;
let panStartX = 0;
let panStartY = 0;
let snapGuides = []; // { axis: 'x'|'z', val }

function getHalfExtents(b) {
  const c = Math.abs(Math.cos(b.rotY || 0));
  const s = Math.abs(Math.sin(b.rotY || 0));
  return {
    hw: (b.w * c + b.d * s) / 2,
    hd: (b.w * s + b.d * c) / 2
  };
}

function applyMagneticSnap(b, rawX, rawZ) {
  const { hw, hd } = getHalfExtents(b);
  const SNAP_DIST = 18;
  const GAP = 0.8; // pequeña separación para no superponer nunca
  const SIDEWALK = 2.6;

  let x = rawX;
  let z = rawZ;
  snapGuides = [];

  // 1. Juntar bordes candidatos en X y Z (calles+veredas y otros edificios)
  const xCandidates = [];
  const zCandidates = [];

  const curve = getCurveOffset(z);
  const curveAngle = getCurveAngle(z);
  const roadXs = [
    { cx: SAN_MIGUEL_STREETS.rocaBaseX + curve, half: 11 / 2 + SIDEWALK, angle: curveAngle },
    { cx: SAN_MIGUEL_STREETS.espanaBaseX + curve, half: 11 / 2 + SIDEWALK, angle: curveAngle },
    { cx: SAN_MIGUEL_STREETS.tribulatoX, half: 20 / 2 + SIDEWALK, angle: 0 }
  ];
  roadXs.forEach((r) => {
    // Si se pega a una calle curva, alinear el edificio paralelo a esa vereda
    const cosA = Math.cos(r.angle);
    const halfDepthAlongX = (b.d / 2) / Math.max(0.5, cosA);
    xCandidates.push({
      target: r.cx - r.half - halfDepthAlongX - GAP,
      guide: r.cx - r.half,
      alignRotY: Math.PI / 2 + r.angle
    });
    xCandidates.push({
      target: r.cx + r.half + halfDepthAlongX + GAP,
      guide: r.cx + r.half,
      alignRotY: -Math.PI / 2 + r.angle
    });
  });

  GREEN_STREETS.forEach((st) => {
    const half = st.width / 2 + SIDEWALK;
    zCandidates.push({ target: st.z - half - hd - GAP, guide: st.z - half });
    zCandidates.push({ target: st.z + half + hd + GAP, guide: st.z + half });
  });

  const others = [
    ...FIXED_LANDMARKS.map((o) => ({ x: o.x, z: o.z, hw: o.w / 2, hd: o.d / 2 })),
    ...draggables.filter((o) => o.id !== b.id).map((o) => {
      const ext = getHalfExtents(o);
      return { x: o.x, z: o.z, hw: ext.hw, hd: ext.hd };
    })
  ];

  others.forEach((o) => {
    // Si está cerca en Z, ofrecer pegado en X (izquierda/derecha del edificio)
    if (Math.abs(z - o.z) < hd + o.hd + 20) {
      xCandidates.push({ target: o.x - o.hw - hw - GAP, guide: o.x - o.hw });
      xCandidates.push({ target: o.x + o.hw + hw + GAP, guide: o.x + o.hw });
    }
    // Si está cerca en X, ofrecer pegado en Z (arriba/abajo del edificio)
    if (Math.abs(x - o.x) < hw + o.hw + 20) {
      zCandidates.push({ target: o.z - o.hd - hd - GAP, guide: o.z - o.hd });
      zCandidates.push({ target: o.z + o.hd + hd + GAP, guide: o.z + o.hd });
    }
  });

  // Elegir el snap más cercano en X
  let bestX = null;
  let bestXDist = SNAP_DIST;
  for (const c of xCandidates) {
    const d = Math.abs(x - c.target);
    if (d < bestXDist) { bestXDist = d; bestX = c; }
  }
  if (bestX) {
    x = bestX.target;
    if (typeof bestX.alignRotY === 'number') {
      b.rotY = bestX.alignRotY;
    }
    snapGuides.push({ axis: 'x', val: bestX.guide });
  }

  // Elegir el snap más cercano en Z
  let bestZ = null;
  let bestZDist = SNAP_DIST;
  for (const c of zCandidates) {
    const d = Math.abs(z - c.target);
    if (d < bestZDist) { bestZDist = d; bestZ = c; }
  }
  if (bestZ) {
    z = bestZ.target;
    snapGuides.push({ axis: 'z', val: bestZ.guide });
  }

  // 2. Empujar afuera si aún pisa alguna calle/vereda u otro edificio
  const curveAfter = getCurveOffset(z);
  const roadsXAfter = [
    { cx: SAN_MIGUEL_STREETS.rocaBaseX + curveAfter, half: 11 / 2 + SIDEWALK },
    { cx: SAN_MIGUEL_STREETS.espanaBaseX + curveAfter, half: 11 / 2 + SIDEWALK },
    { cx: SAN_MIGUEL_STREETS.tribulatoX, half: 20 / 2 + SIDEWALK }
  ];
  for (const r of roadsXAfter) {
    const minDist = r.half + hw + GAP;
    const dx = x - r.cx;
    if (Math.abs(dx) < minDist) {
      x = r.cx + (dx >= 0 ? minDist : -minDist);
    }
  }
  for (const st of GREEN_STREETS) {
    const half = st.width / 2 + SIDEWALK;
    const minDist = half + hd + GAP;
    const dz = z - st.z;
    if (Math.abs(dz) < minDist && x >= SAN_MIGUEL_STREETS.rocaBaseX + curveAfter - 10 && x <= SAN_MIGUEL_STREETS.tribulatoX + 10) {
      z = st.z + (dz >= 0 ? minDist : -minDist);
    }
  }
  for (const o of others) {
    const ox = (hw + o.hw + GAP) - Math.abs(x - o.x);
    const oz = (hd + o.hd + GAP) - Math.abs(z - o.z);
    if (ox > 0 && oz > 0) {
      if (ox < oz) x += (x >= o.x ? ox : -ox);
      else z += (z >= o.z ? oz : -oz);
    }
  }

  return { x, z };
}

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

canvas.addEventListener('mousedown', (e) => {
  const { wx, wz } = screenToWorld(e.clientX, e.clientY);
  if (e.button === 0) {
    const hit = hitTestDraggable(wx, wz);
    if (hit) {
      selectedId = hit.id;
      draggingBuilding = hit;
      dragOffsetX = hit.x - wx;
      dragOffsetZ = hit.z - wz;
      canvas.classList.add('dragging');
      updateSelectedInfo();
      draw();
      return;
    }
  }
  isPanning = true;
  panStartX = e.clientX;
  panStartY = e.clientY;
  canvas.classList.add('dragging');
});

window.addEventListener('mousemove', (e) => {
  if (draggingBuilding) {
    const { wx, wz } = screenToWorld(e.clientX, e.clientY);
    const rawX = wx + dragOffsetX;
    const rawZ = wz + dragOffsetZ;
    if (e.shiftKey) {
      const snapped = applyMagneticSnap(draggingBuilding, rawX, rawZ);
      draggingBuilding.x = snapped.x;
      draggingBuilding.z = snapped.z;
    } else {
      snapGuides = [];
      draggingBuilding.x = rawX;
      draggingBuilding.z = rawZ;
    }
    updateSelectedInfo();
    draw();
  } else if (isPanning) {
    camX -= (e.clientX - panStartX) / scale;
    camZ -= (e.clientY - panStartY) / scale;
    panStartX = e.clientX;
    panStartY = e.clientY;
    draw();
  }
});

window.addEventListener('mouseup', () => {
  if (draggingBuilding) {
    snapGuides = [];
    saveLayout();
    draw();
  }
  draggingBuilding = null;
  isPanning = false;
  canvas.classList.remove('dragging');
});

canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  const factor = e.deltaY < 0 ? 1.12 : 0.89;
  scale = Math.max(0.4, Math.min(6, scale * factor));
  draw();
}, { passive: false });

function rotateSelected() {
  const sel = getSelected();
  if (!sel) return;
  sel.rotY = (sel.rotY + Math.PI / 2) % (Math.PI * 2);
  saveLayout();
  updateSelectedInfo();
  draw();
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyR') rotateSelected();
});

document.getElementById('btn-rotate').addEventListener('click', rotateSelected);

document.getElementById('btn-center').addEventListener('click', () => {
  camX = 110;
  camZ = 110;
  scale = 1.6;
  draw();
});

document.getElementById('btn-copy').addEventListener('click', async () => {
  const payload = saveLayout();
  try {
    await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
    selectedInfo.textContent = '✅ Coordenadas copiadas al portapapeles';
  } catch {
    console.log(JSON.stringify(payload, null, 2));
    selectedInfo.textContent = '✅ Coordenadas impresas en consola (F12)';
  }
});

document.getElementById('btn-reset').addEventListener('click', () => {
  localStorage.removeItem(ICONIC_LAYOUT_STORAGE_KEY);
  draggables = ICONIC_BUILDINGS_DEFAULT.map((b) => ({ ...b }));
  selectedId = draggables[0]?.id || null;
  updateSelectedInfo();
  draw();
});

document.getElementById('btn-save').addEventListener('click', () => {
  saveLayout(true);
  selectedInfo.textContent = '✅ Guardado en el proyecto (iconicLayout.json)';
});

document.getElementById('btn-play').addEventListener('click', () => {
  saveLayout();
  window.open('/', '_blank');
});

updateSelectedInfo();
resize();
