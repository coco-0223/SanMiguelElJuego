import fs from 'fs';
import path from 'path';

// 1. Geocode 1819 Rosetti, San Miguel, Buenos Aires via Nominatim
async function getOrigin() {
  const url =
    'https://nominatim.openstreetmap.org/search?format=json&q=Rosetti+1819,+San+Miguel,+Buenos+Aires,+Argentina&limit=1';
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'ZurvivalGame/1.0 (local dev)' }
    });
    const data = await res.json();
    if (data && data.length > 0) {
      return { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon), display: data[0].display_name };
    }
  } catch (e) {
    console.warn('Nominatim fallback:', e.message);
  }
  // Exact fallback: Rosetti between Julio A. Roca & España, San Miguel, BA
  return { lat: -34.54035, lon: -58.71165, display: 'Rosetti 1819, San Miguel (fallback)' };
}

function project(lat, lon, originLat, originLon) {
  const R = 6378137;
  const dLat = ((lat - originLat) * Math.PI) / 180;
  const dLon = ((lon - originLon) * Math.PI) / 180;
  const x = dLon * R * Math.cos((originLat * Math.PI) / 180); // +X = East
  const z = -dLat * R; // -Z = North
  return [Math.round(x * 10) / 10, Math.round(z * 10) / 10];
}

async function main() {
  const origin = await getOrigin();
  console.log('Origin:', origin);

  // ~1800m radius (~18-20 blocks around Rosetti 1819 in every direction!)
  const RADIUS_M = 1600;
  const dLat = RADIUS_M / 111320;
  const dLon = RADIUS_M / (111320 * Math.cos((origin.lat * Math.PI) / 180));
  const south = origin.lat - dLat;
  const north = origin.lat + dLat;
  const west = origin.lon - dLon;
  const east = origin.lon + dLon;
  const bbox = `${south.toFixed(5)},${west.toFixed(5)},${north.toFixed(5)},${east.toFixed(5)}`;

  console.log('Querying Overpass API for bbox:', bbox);

  const query = `
[out:json][timeout:60];
(
  way["highway"~"^(motorway|trunk|primary|secondary|tertiary|residential|unclassified|living_street|service)$"](${bbox});
  way["railway"="rail"](${bbox});
  way["leisure"~"^(park|garden|pitch)$"](${bbox});
  way["landuse"~"^(grass|forest|meadow|recreation_ground)$"](${bbox});
  way["building"](${bbox});
);
out body;
>;
out skel qt;
`;

  const res = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
      'User-Agent': 'ZurvivalGame/1.0 (local dev)'
    },
    body: 'data=' + encodeURIComponent(query)
  });

  if (!res.ok) {
    throw new Error(`Overpass HTTP ${res.status}: ${await res.text()}`);
  }

  const osm = await res.json();
  const nodes = new Map();
  for (const el of osm.elements) {
    if (el.type === 'node') {
      nodes.set(el.id, project(el.lat, el.lon, origin.lat, origin.lon));
    }
  }

  const roads = [];
  const rails = [];
  const parks = [];
  const buildings = [];

  for (const el of osm.elements) {
    if (el.type !== 'way' || !el.nodes || el.nodes.length < 2) continue;
    const tags = el.tags || {};
    const pts = [];
    for (const nid of el.nodes) {
      const p = nodes.get(nid);
      if (p) pts.push(p);
    }
    if (pts.length < 2) continue;

    if (tags.highway) {
      roads.push({
        name: tags.name || '',
        type: tags.highway,
        pts
      });
    } else if (tags.railway === 'rail') {
      rails.push({ pts });
    } else if (tags.leisure || tags.landuse) {
      if (pts.length >= 3) {
        parks.push({ name: tags.name || '', pts });
      }
    } else if (tags.building) {
      if (pts.length >= 3) {
        const levels = parseInt(tags['building:levels'] || '0', 10) || 0;
        buildings.push({ levels, pts });
      }
    }
  }

  const outDir = path.resolve('src/data');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'sanMiguel.json');
  const payload = {
    origin,
    radius: RADIUS_M,
    roads,
    rails,
    parks,
    buildings
  };
  fs.writeFileSync(outPath, JSON.stringify(payload));
  console.log(
    `Saved ${outPath}: ${roads.length} roads, ${rails.length} rails, ${parks.length} parks, ${buildings.length} buildings`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
