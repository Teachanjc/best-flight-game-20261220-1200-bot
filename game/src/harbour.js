export function seededRand(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildHarbour() {
  const rnd = seededRand(20261220);
  const north = [];
  let x = -40;
  while (x < 1340) {
    const w = 34 + rnd() * 66;
    const h = 90 + rnd() * 190;
    north.push({ x, w, h, lit: rnd() });
    x += w + 4 + rnd() * 18;
  }
  const south = [];
  x = -60;
  while (x < 1360) {
    const w = 30 + rnd() * 58;
    const h = 60 + rnd() * 130;
    south.push({ x, w, h, lit: rnd() });
    x += w + 6 + rnd() * 22;
  }
  const towers = [
    { dist: 900, lat: -0.72, height: 210, name: 'tower' },
    { dist: 1200, lat: 0.62, height: 120, name: 'clock' },
    { dist: 1500, lat: 0.78, height: 170, name: 'tower' },
    { dist: 2600, lat: -0.68, height: 235, name: 'tower' },
    { dist: 4100, lat: 0.7, height: 190, name: 'tower' },
    { dist: 5800, lat: -0.74, height: 150, name: 'tower' },
    { dist: 7300, lat: 0.72, height: 205, name: 'tower' },
    { dist: 10800, lat: -0.7, height: 175, name: 'tower' },
    { dist: 14200, lat: 0.7, height: 190, name: 'tower' }
  ];
  const cranes = [
    { dist: 1900, lat: -0.9, height: 120 },
    { dist: 3400, lat: 0.92, height: 110 },
    { dist: 5200, lat: -0.9, height: 130 },
    { dist: 6900, lat: 0.9, height: 105 },
    { dist: 12600, lat: -0.9, height: 115 }
  ];
  const ferries = [];
  for (let i = 0; i < 7; i++) {
    ferries.push({
      baseDist: 700 + i * 1150 + rnd() * 400,
      lat: -0.8 + rnd() * 1.6,
      speed: (0.5 + rnd() * 0.9) * (rnd() > 0.5 ? 1 : -1),
      kind: i % 3 === 0 ? 'junk' : 'ferry',
      hue: rnd()
    });
  }
  const buoys = [];
  for (let i = 0; i < 26; i++) {
    buoys.push({ dist: 300 + i * 330, lat: i % 2 === 0 ? -0.42 : 0.42, phase: rnd() * 6.28 });
  }
  const piers = [
    { id: 'home', dist: 0, lat: 0, label: 'HOME PONTOON', fuel: true },
    { id: 'pierA', dist: 4200, lat: -0.15, label: 'PIER A', fuel: false },
    { id: 'pierB', dist: 5700, lat: 0.18, label: 'PIER B', fuel: false },
    { id: 'island', dist: 9000, lat: -0.1, label: 'ISLAND PIER', fuel: false },
    { id: 'homeReturn', dist: 17200, lat: 0, label: 'HOME PONTOON', fuel: true }
  ];
  return { north, south, towers, cranes, ferries, buoys, piers };
}

export function ferryAt(f, planeDist, t) {
  const d = f.baseDist + f.speed * t * 22;
  const wrapped = ((d % 9000) + 9000) % 9000;
  return { dist: wrapped, lat: f.lat + Math.sin(t * 0.3 + f.hue * 9) * 0.05, kind: f.kind, hue: f.hue };
}

export function nearestPier(harbour, dist) {
  let best = null;
  let bestD = Infinity;
  for (const pier of harbour.piers) {
    const d = Math.abs(pier.dist - dist);
    if (d < bestD) {
      bestD = d;
      best = pier;
    }
  }
  return { pier: best, gap: bestD };
}

export function pierLaneOk(pier, planeLat, planeDist) {
  return Math.abs(planeDist - pier.dist) < 90 && Math.abs(planeLat - pier.lat) < 0.3;
}

export function towerHit(harbour, dist, alt, lat) {
  for (const t of harbour.towers) {
    if (Math.abs(dist - t.dist) < 26 && alt < t.height && Math.abs(lat - t.lat) < 0.12) return t;
  }
  for (const c of harbour.cranes) {
    if (Math.abs(dist - c.dist) < 18 && alt < c.height && Math.abs(lat - c.lat) < 0.1) return c;
  }
  return null;
}

export function ferryHit(harbour, dist, alt, lat, t) {
  if (alt > 26) return null;
  for (const f of harbour.ferries) {
    const pos = ferryAt(f, dist, t);
    if (Math.abs(dist - pos.dist) < 42 && Math.abs(lat - pos.lat) < 0.1) return pos;
  }
  return null;
}

export function gustAt(dist) {
  const near = Math.sin(dist * 0.004) * Math.sin(dist * 0.0013 + 2);
  return near * 0.9;
}
