export const ARRIVAL_WINDOW = 400;

export function buildMissions() {
  const rings = [
    { dist: 700, lat: -0.3, alt: 90, hit: false, missed: false },
    { dist: 1150, lat: 0.25, alt: 130, hit: false, missed: false },
    { dist: 1650, lat: -0.05, alt: 70, hit: false, missed: false },
    { dist: 2150, lat: 0.4, alt: 150, hit: false, missed: false },
    { dist: 2650, lat: -0.35, alt: 100, hit: false, missed: false },
    { dist: 3150, lat: 0.1, alt: 120, hit: false, missed: false }
  ];
  return [
    {
      id: 0,
      name: 'BUOY SLALOM',
      brief: 'Fly the glowing rings over the harbour. Each ring adds 5 seconds.',
      timeLeft: 95,
      rings,
      ringsHit: 0,
      done: false,
      landings: []
    },
    {
      id: 1,
      name: 'PIER DELIVERIES',
      brief: 'Water-land at Pier A and Pier B, drop a parcel at each, take off again.',
      timeLeft: 240,
      targets: [
        { pier: 'pierA', done: false },
        { pier: 'pierB', done: false }
      ],
      done: false,
      landings: []
    },
    {
      id: 2,
      name: 'FOG RESCUE',
      brief: 'Fog over the outlying island. Land at the Island Pier, pick up the hiker, fly the loop home.',
      timeLeft: 300,
      pickedUp: false,
      delivered: false,
      done: false,
      landings: []
    }
  ];
}

export function missionTarget(mission, harbour) {
  if (mission.id === 0) {
    const next = mission.rings.find((r) => !r.hit && !r.missed);
    if (!next) return null;
    return { dist: next.dist, lat: next.lat, alt: next.alt, label: 'RING' };
  }
  if (mission.id === 1) {
    const next = mission.targets.find((t) => !t.done);
    if (!next) return null;
    const pier = harbour.piers.find((p) => p.id === next.pier);
    return { dist: pier.dist, lat: pier.lat, alt: 0, label: pier.label };
  }
  if (!mission.pickedUp) {
    const pier = harbour.piers.find((p) => p.id === 'island');
    return { dist: pier.dist, lat: pier.lat, alt: 0, label: 'ISLAND PIER' };
  }
  if (!mission.delivered) {
    const pier = harbour.piers.find((p) => p.id === 'homeReturn');
    return { dist: pier.dist, lat: pier.lat, alt: 0, label: 'HOME PONTOON' };
  }
  return null;
}

export function updateMission(mission, plane, harbour, dt, onEvent) {
  mission.timeLeft -= dt;
  if (mission.id === 0) {
    for (const ring of mission.rings) {
      if (ring.hit || ring.missed) continue;
      if (plane.dist >= ring.dist - 12 && plane.dist <= ring.dist + 12) {
        const latOk = Math.abs(plane.lat - ring.lat) < 0.34;
        const altOk = Math.abs(plane.alt - ring.alt) < 34;
        if (latOk && altOk && plane.alt > 8) {
          ring.hit = true;
          mission.ringsHit++;
          mission.timeLeft += 5;
          onEvent('ring', ring);
        }
      }
      if (plane.dist > ring.dist + 14 && !ring.hit) {
        ring.missed = true;
        mission.timeLeft -= 5;
        onEvent('miss', ring);
      }
    }
    if (mission.rings.every((r) => r.hit || r.missed)) mission.done = true;
  }
  if (mission.id === 1) {
    for (const target of mission.targets) {
      if (target.done) continue;
      const pier = harbour.piers.find((p) => p.id === target.pier);
      if (plane.onWater && Math.abs(plane.dist - pier.dist) < ARRIVAL_WINDOW && Math.abs(plane.lat - pier.lat) < 0.28) {
        target.done = true;
        onEvent('parcel', pier);
      }
    }
    if (mission.targets.every((t) => t.done)) mission.done = true;
  }
  if (mission.id === 2) {
    const island = harbour.piers.find((p) => p.id === 'island');
    const home = harbour.piers.find((p) => p.id === 'homeReturn');
    if (!mission.pickedUp && plane.onWater && Math.abs(plane.dist - island.dist) < ARRIVAL_WINDOW && Math.abs(plane.lat - island.lat) < 0.28) {
      mission.pickedUp = true;
      onEvent('pickup', island);
    }
    if (mission.pickedUp && !mission.delivered && plane.onWater && Math.abs(plane.dist - home.dist) < ARRIVAL_WINDOW && Math.abs(plane.lat - home.lat) < 0.3) {
      mission.delivered = true;
      mission.done = true;
      onEvent('rescue', home);
    }
  }
  return mission.timeLeft <= 0;
}

export function missionScore(mission, plane, elapsed) {
  let score = 0;
  if (mission.id === 0) score += mission.ringsHit * 150;
  if (mission.id === 1) score += mission.targets.filter((t) => t.done).length * 400;
  if (mission.id === 2) score += (mission.pickedUp ? 300 : 0) + (mission.delivered ? 500 : 0);
  score += Math.round(Math.max(0, mission.timeLeft) * 4);
  score += Math.round(plane.fuel * 2);
  for (const landing of mission.landings) {
    if (landing === 'soft') score += 120;
    if (landing === 'rough') score += 40;
  }
  score -= Math.round(plane.damage * 2);
  return Math.max(0, score);
}

export function scoreCard(mission, plane, elapsed) {
  return {
    name: mission.name,
    time: Math.round(elapsed),
    fuelLeft: Math.round(plane.fuel),
    damage: Math.round(plane.damage),
    ringsHit: mission.ringsHit || 0,
    parcels: mission.targets ? mission.targets.filter((t) => t.done).length : 0,
    landings: mission.landings.slice(),
    score: missionScore(mission, plane, elapsed)
  };
}
