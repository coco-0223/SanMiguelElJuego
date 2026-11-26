const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

let width = (canvas.width = window.innerWidth);
let height = (canvas.height = window.innerHeight);

let camX = 0;
let camZ = 0;
let scale = 2.6;

let currentTool = 'oneway';
const ROAD_TOOLS = {
  oneway: { width: 7.5, lanes: 1 },
  twoway: { width: 10.0, lanes: 2 },
  avenue: { width: 15.0, lanes: 4 },
  alley: { width: 5.0, lanes: 1 }
};
const DEFAULT_HEIGHTS = {
  wall: 2.8,
  house1: 3.5,
  house2: 6.5,
  house3: 9.5,
  building: 16.0
};

let roads = []; // { x1, z1, x2, z2, width, lanes, name }
let parks = []; // { x1, z1, x2, z2 }
let walls = []; // { x1, z1, x2, z2, height }
let structures = []; // { x, z, w, d, height, type }
let lamps = []; // { x, z }
let history = [];

try {
  const saved = JSON.parse(localStorage.getItem('zurvival_custom_map') || 'null');
  if (saved) {
    roads = saved.roads || [];
    parks = saved.parks || [];
    walls = saved.walls || [];
    structures = saved.structures || [];
    lamps = saved.lamps || [];
  }
} catch {}

let bgImg = null;
let isDrawing = false;
let isPanning = false;
let dragStartWorld = null;
let dragCurWorld = null;
let panLast = null;
let shiftDown = false;

const heightInput = document.getElementById('asset-height');
const nameInput = document.getElementById('street-name');

function screenToWorld(sx, sy) {
  return { x: camX + (sx - width / 2) / scale, z: camZ + (sy - height / 2) / scale };
}

function worldToScreen(wx, wz) {
  return { x: width / 2 + (wx - camX) * scale, y: height / 2 + (wz - camZ) * scale };
}

function snapPoint(pt) {
  let best = { ...pt };
  let bestD = 5.5;
  for (const r of roads) {
    for (const [ex, ez] of [[r.x1, r.z1], [r.x2, r.z2]]) {
      const d = Math.hypot(pt.x - ex, pt.z - ez);
      if (d < bestD) { bestD = d; best = { x: ex, z: ez }; }
    }
  }
  return best;
}

function applyAngleSnap(start, cur) {
  if (!shiftDown) return cur;
  const dx = cur.x - start.x, dz = cur.z - start.z;
  const len = Math.hypot(dx, dz);
  const ang = Math.round(Math.atan2(dz, dx) / (Math.PI / 4)) * (Math.PI / 4);
  return { x: start.x + Math.cos(ang) * len, z: start.z + Math.sin(ang) * len };
}

function distToSeg(px, pz, x1, z1, x2, z2) {
  const dx = x2 - x1, dz = z2 - z1;
  const l2 = dx * dx + dz * dz;
  const t = l2 > 0.01 ? Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / l2)) : 0;
  return Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz));
}

function eraseAt(pt) {
  // 1. Lamps
  for (let i = lamps.length - 1; i >= 0; i--) {
    if (Math.hypot(pt.x - lamps[i].x, pt.z - lamps[i].z) < 4) { lamps.splice(i, 1); return; }
  }
  // 2. Structures
  for (let i = structures.length - 1; i >= 0; i--) {
    const s = structures[i];
    if (Math.abs(pt.x - s.x) <= s.w / 2 + 1 && Math.abs(pt.z - s.z) <= s.d / 2 + 1) {
      structures.splice(i, 1);
      return;
    }
  }
  // 3. Walls
  for (let i = walls.length - 1; i >= 0; i--) {
    const w = walls[i];
    if (distToSeg(pt.x, pt.z, w.x1, w.z1, w.x2, w.z2) < 3.5) { walls.splice(i, 1); return; }
  }
  // 4. Roads
  for (let i = roads.length - 1; i >= 0; i--) {
    const r = roads[i];
    if (distToSeg(pt.x, pt.z, r.x1, r.z1, r.x2, r.z2) < r.width / 2 + 2) { roads.splice(i, 1); return; }
  }
  // 5. Parks
  for (let i = parks.length - 1; i >= 0; i--) {
    const pk = parks[i];
    if (pt.x >= pk.x1 && pt.x <= pk.x2 && pt.z >= pk.z1 && pt.z <= pk.z2) { parks.splice(i, 1); return; }
  }
}

function drawRoadSegment(r, isPreview = false) {
  const p1 = worldToScreen(r.x1, r.z1);
  const p2 = worldToScreen(r.x2, r.z2);

  ctx.lineCap = 'round';
  ctx.strokeStyle = isPreview ? 'rgba(94, 234, 212, 0.35)' : '#64748b';
  ctx.lineWidth = (r.width + 3.0) * scale;
  ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();

  ctx.strokeStyle = isPreview ? 'rgba(20, 184, 166, 0.55)' : '#1e2229';
  ctx.lineWidth = r.width * scale;
  ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();

  // Centerline: yellow double for avenues/two-way, white dashed for one-way
  ctx.save();
  ctx.strokeStyle = r.lanes >= 2 ? 'rgba(250, 204, 21, 0.75)' : 'rgba(226, 232, 240, 0.5)';
  ctx.lineWidth = Math.max(1, 0.25 * scale);
  if (r.lanes === 1) ctx.setLineDash([4 * scale, 4 * scale]);
  ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
  ctx.restore();

  // Street name label
  if (!isPreview && r.name) {
    const mx = (p1.x + p2.x) / 2;
    const my = (p1.y + p2.y) / 2;
    ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText(r.name, mx - 20, my - 4);
  }
}

function render() {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#141b24';
  ctx.fillRect(0, 0, width, height);

  if (bgImg) {
    const center = worldToScreen(0, 0);
    const iw = bgImg.width * 0.45 * scale;
    const ih = bgImg.height * 0.45 * scale;
    ctx.save();
    ctx.globalAlpha = 0.36;
    ctx.drawImage(bgImg, center.x - iw / 2, center.y - ih / 2, iw, ih);
    ctx.restore();
  }

  // 10m grid
  const step = 10;
  const leftW = Math.floor(screenToWorld(0, 0).x / step) * step;
  const rightW = Math.ceil(screenToWorld(width, 0).x / step) * step;
  const topW = Math.floor(screenToWorld(0, 0).z / step) * step;
  const botW = Math.ceil(screenToWorld(0, height).z / step) * step;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = leftW; x <= rightW; x += step) {
    const sx = worldToScreen(x, 0).x; ctx.moveTo(sx, 0); ctx.lineTo(sx, height);
  }
  for (let z = topW; z <= botW; z += step) {
    const sy = worldToScreen(0, z).y; ctx.moveTo(0, sy); ctx.lineTo(width, sy);
  }
  ctx.stroke();

  // Parks
  for (const pk of parks) {
    const p1 = worldToScreen(pk.x1, pk.z1), p2 = worldToScreen(pk.x2, pk.z2);
    ctx.fillStyle = 'rgba(34, 197, 94, 0.35)';
    ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 2;
    ctx.fillRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
    ctx.strokeRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
  }

  // Roads
  for (const r of roads) drawRoadSegment(r, false);

  // Walls
  for (const w of walls) {
    const p1 = worldToScreen(w.x1, w.z1), p2 = worldToScreen(w.x2, w.z2);
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = Math.max(3, 0.9 * scale);
    ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
  }

  // Structures (houses & buildings)
  for (const s of structures) {
    const p = worldToScreen(s.x, s.z);
    const colors = { house1: '#cbd5e1', house2: '#94a3b8', house3: '#64748b', building: '#475569' };
    ctx.fillStyle = colors[s.type] || '#cbd5e1';
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.5;
    ctx.fillRect(p.x - (s.w / 2) * scale, p.y - (s.d / 2) * scale, s.w * scale, s.d * scale);
    ctx.strokeRect(p.x - (s.w / 2) * scale, p.y - (s.d / 2) * scale, s.w * scale, s.d * scale);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 10px sans-serif';
    ctx.fillText(`${s.height}m`, p.x - 10, p.y + 4);
  }

  // Street lamps
  for (const l of lamps) {
    const p = worldToScreen(l.x, l.z);
    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(3.5, 1.2 * scale), 0, Math.PI * 2); ctx.fill();
  }

  // Fixed landmarks
  const homeP = worldToScreen(0, 0);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(homeP.x - 6 * scale, homeP.y - 4 * scale, 12 * scale, 8 * scale);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 11px sans-serif';
  ctx.fillText('🏠 1819 Rosetti', homeP.x - 38, homeP.y - 6 * scale);

  const rocioP = worldToScreen(40, -3);
  ctx.fillStyle = '#3b82f6';
  ctx.fillRect(rocioP.x - 6.5 * scale, rocioP.y - 5.5 * scale, 13 * scale, 11 * scale);
  ctx.fillStyle = '#fef08a';
  ctx.fillText('🥩 Rocío Carnicería', rocioP.x - 45, rocioP.y - 7 * scale);

  // Live preview
  if (isDrawing && dragStartWorld && dragCurWorld) {
    if (currentTool === 'park') {
      const p1 = worldToScreen(dragStartWorld.x, dragStartWorld.z);
      const p2 = worldToScreen(dragCurWorld.x, dragCurWorld.z);
      ctx.fillStyle = 'rgba(34, 197, 94, 0.25)'; ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2;
      ctx.fillRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
      ctx.strokeRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
    } else if (currentTool === 'wall') {
      const p1 = worldToScreen(dragStartWorld.x, dragStartWorld.z);
      const p2 = worldToScreen(dragCurWorld.x, dragCurWorld.z);
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = Math.max(3, 0.9 * scale);
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
    } else if (ROAD_TOOLS[currentTool]) {
      drawRoadSegment({
        x1: dragStartWorld.x, z1: dragStartWorld.z,
        x2: dragCurWorld.x, z2: dragCurWorld.z,
        width: ROAD_TOOLS[currentTool].width, lanes: ROAD_TOOLS[currentTool].lanes
      }, true);
      const len = Math.hypot(dragCurWorld.x - dragStartWorld.x, dragCurWorld.z - dragStartWorld.z);
      const mid = worldToScreen((dragStartWorld.x + dragCurWorld.x) / 2, (dragStartWorld.z + dragCurWorld.z) / 2);
      ctx.fillStyle = '#5eead4'; ctx.font = 'bold 13px sans-serif';
      ctx.fillText(`${len.toFixed(1)} m`, mid.x + 8, mid.y - 8);
    }
  }
}

window.addEventListener('resize', () => { width = canvas.width = window.innerWidth; height = canvas.height = window.innerHeight; render(); });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

canvas.addEventListener('mousedown', (e) => {
  if (e.button === 2) { isPanning = true; panLast = { x: e.clientX, y: e.clientY }; return; }
  if (e.button !== 0) return;

  const raw = screenToWorld(e.clientX, e.clientY);

  if (currentTool === 'erase') {
    eraseAt(raw);
    render();
    return;
  }
  if (currentTool === 'lamp') {
    lamps.push({ x: Math.round(raw.x * 10) / 10, z: Math.round(raw.z * 10) / 10 });
    history.push('lamp');
    render();
    return;
  }
  if (['house1', 'house2', 'house3', 'building'].includes(currentTool)) {
    const h = parseFloat(heightInput.value) || DEFAULT_HEIGHTS[currentTool];
    const size = currentTool === 'building' ? { w: 14, d: 12 } : { w: 9.5, d: 8.5 };
    structures.push({ x: Math.round(raw.x * 10) / 10, z: Math.round(raw.z * 10) / 10, w: size.w, d: size.d, height: h, type: currentTool });
    history.push('structure');
    render();
    return;
  }

  isDrawing = true;
  dragStartWorld = ROAD_TOOLS[currentTool] ? snapPoint(raw) : raw;
  dragCurWorld = { ...dragStartWorld };
  render();
});

window.addEventListener('mousemove', (e) => {
  if (isPanning && panLast) {
    camX -= (e.clientX - panLast.x) / scale;
    camZ -= (e.clientY - panLast.y) / scale;
    panLast = { x: e.clientX, y: e.clientY };
    render();
    return;
  }
  if (isDrawing && dragStartWorld) {
    const raw = screenToWorld(e.clientX, e.clientY);
    dragCurWorld = ROAD_TOOLS[currentTool]
      ? snapPoint(applyAngleSnap(dragStartWorld, raw))
      : applyAngleSnap(dragStartWorld, raw);
    render();
  }
});

window.addEventListener('mouseup', () => {
  if (isPanning) { isPanning = false; panLast = null; }
  if (isDrawing && dragStartWorld && dragCurWorld) {
    const dist = Math.hypot(dragCurWorld.x - dragStartWorld.x, dragCurWorld.z - dragStartWorld.z);
    if (dist > 2.5) {
      if (currentTool === 'park') {
        parks.push({
          x1: Math.min(dragStartWorld.x, dragCurWorld.x), z1: Math.min(dragStartWorld.z, dragCurWorld.z),
          x2: Math.max(dragStartWorld.x, dragCurWorld.x), z2: Math.max(dragStartWorld.z, dragCurWorld.z)
        });
        history.push('park');
      } else if (currentTool === 'wall') {
        walls.push({
          x1: Math.round(dragStartWorld.x * 10) / 10, z1: Math.round(dragStartWorld.z * 10) / 10,
          x2: Math.round(dragCurWorld.x * 10) / 10, z2: Math.round(dragCurWorld.z * 10) / 10,
          height: parseFloat(heightInput.value) || 2.8
        });
        history.push('wall');
      } else if (ROAD_TOOLS[currentTool]) {
        roads.push({
          x1: Math.round(dragStartWorld.x * 10) / 10, z1: Math.round(dragStartWorld.z * 10) / 10,
          x2: Math.round(dragCurWorld.x * 10) / 10, z2: Math.round(dragCurWorld.z * 10) / 10,
          width: ROAD_TOOLS[currentTool].width,
          lanes: ROAD_TOOLS[currentTool].lanes,
          name: nameInput.value.trim() || 'Calle'
        });
        history.push('road');
      }
    }
    isDrawing = false; dragStartWorld = null; dragCurWorld = null;
    render();
  }
});

canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  scale = Math.max(0.4, Math.min(12, scale * (e.deltaY > 0 ? 0.88 : 1.14)));
  render();
}, { passive: false });

function undoLast() {
  const last = history.pop();
  if (last === 'road') roads.pop();
  else if (last === 'park') parks.pop();
  else if (last === 'wall') walls.pop();
  else if (last === 'structure') structures.pop();
  else if (last === 'lamp') lamps.pop();
  else if (roads.length) roads.pop();
  render();
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'Shift') shiftDown = true;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') undoLast();
});
window.addEventListener('keyup', (e) => { if (e.key === 'Shift') shiftDown = false; });

const allTools = ['oneway', 'twoway', 'avenue', 'alley', 'erase', 'wall', 'house1', 'house2', 'house3', 'building', 'lamp', 'park'];
allTools.forEach((t) => {
  const btn = document.getElementById(`tool-${t}`);
  if (!btn) return;
  btn.addEventListener('click', () => {
    currentTool = t;
    allTools.forEach((b) => document.getElementById(`tool-${b}`)?.classList.toggle('active', b === t));
    if (DEFAULT_HEIGHTS[t]) heightInput.value = DEFAULT_HEIGHTS[t];
  });
});

document.getElementById('btn-bg').addEventListener('click', () => document.getElementById('bg-file').click());
document.getElementById('bg-file').addEventListener('change', (e) => {
  const file = e.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = () => { const img = new Image(); img.onload = () => { bgImg = img; render(); }; img.src = reader.result; };
  reader.readAsDataURL(file);
});

document.getElementById('btn-undo').addEventListener('click', undoLast);
document.getElementById('btn-clear').addEventListener('click', () => {
  roads = []; parks = []; walls = []; structures = []; lamps = []; history = [];
  localStorage.removeItem('zurvival_custom_map');
  render();
});

// Export JSON for global codebase (src/data/customWorld.json) or community PR!
document.getElementById('btn-export').addEventListener('click', () => {
  const payload = JSON.stringify({ roads, parks, walls, structures, lamps }, null, 2);
  const blob = new Blob([payload], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'customWorld.json';
  a.click();
});

document.getElementById('btn-import').addEventListener('click', () => document.getElementById('import-file').click());
document.getElementById('import-file').addEventListener('change', (e) => {
  const file = e.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      roads = data.roads || []; parks = data.parks || [];
      walls = data.walls || []; structures = data.structures || []; lamps = data.lamps || [];
      render();
    } catch { alert('JSON inválido'); }
  };
  reader.readAsText(file);
});

document.getElementById('btn-save-play').addEventListener('click', () => {
  localStorage.setItem('zurvival_custom_map', JSON.stringify({ roads, parks, walls, structures, lamps }));
  window.location.href = '/';
});

render();
