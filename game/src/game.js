import { newPlane, stepPlane, refuelAtPontoon, landingVerdict, applyLandingDamage } from './plane.js';
import { buildHarbour, towerHit, ferryHit, gustAt, nearestPier, pierLaneOk } from './harbour.js';
import { buildMissions, missionTarget, updateMission, scoreCard, missionScore } from './missions.js';
import { render } from './render.js';

export function newGame() {
  const plane = newPlane();
  const harbour = buildHarbour();
  const missions = buildMissions();
  return {
    plane,
    harbour,
    missions,
    missionIndex: 0,
    phase: 'title',
    t: 0,
    elapsed: 0,
    missionElapsed: 0,
    target: null,
    flash: '',
    flashT: 0,
    card: null,
    totalScore: 0,
    crashReason: '',
    refuelling: false,
    audio: null,
    muted: false
  };
}

export function startMission(state, index) {
  state.missionIndex = index;
  state.missionElapsed = 0;
  state.plane.dist = 0;
  state.plane.alt = 0;
  state.plane.speed = 0;
  state.plane.throttle = 0.55;
  state.plane.lat = 0;
  state.plane.heading = 90;
  state.plane.bank = 0;
  state.plane.pitch = 0;
  state.plane.fuel = 100;
  state.plane.damage = 0;
  state.plane.onWater = true;
  state.plane.airborne = false;
  state.plane.vspeed = 0;
  state.phase = 'flying';
  state.flash = 'MISSION ' + (index + 1) + ': ' + state.missions[index].name;
  state.flashT = 3;
}

export function beginGame(state) {
  state.totalScore = 0;
  startMission(state, 0);
}

function setFlash(state, text, seconds) {
  state.flash = text;
  state.flashT = seconds || 2.5;
}

function crash(state, reason) {
  state.phase = 'crashed';
  state.crashReason = reason;
  if (state.audio) state.audio.crash();
}

function finishMission(state) {
  const mission = state.missions[state.missionIndex];
  const card = scoreCard(mission, state.plane, state.missionElapsed);
  state.card = card;
  state.totalScore += card.score;
  if (state.missionIndex + 1 >= state.missions.length) {
    state.phase = 'allComplete';
    if (state.audio) state.audio.win();
  } else {
    state.phase = 'missionComplete';
    if (state.audio) state.audio.win();
  }
}

export function updateGame(state, input, dt) {
  state.t += dt;
  if (state.flashT > 0) {
    state.flashT -= dt;
    if (state.flashT <= 0) state.flash = '';
  }
  if (state.phase !== 'flying') return;
  state.elapsed += dt;
  state.missionElapsed += dt;
  const plane = state.plane;
  const wind = gustAt(plane.dist);
  const wasOnWater = plane.onWater;
  stepPlane(plane, input, dt, wind);
  if (plane.onWater && !wasOnWater) {
    const near = nearestPier(state.harbour, plane.dist);
    const laneOk = near.pier ? pierLaneOk(near.pier, plane.lat, plane.dist) : false;
    const verdict = landingVerdict(plane, laneOk);
    applyLandingDamage(plane, verdict);
    const mission = state.missions[state.missionIndex];
    mission.landings.push(verdict);
    if (verdict === 'flip') {
      crash(state, 'Landed too hard and flipped on the water.');
      return;
    }
    if (verdict === 'soft') setFlash(state, 'SOFT LANDING  +' + 120, 2.5);
    else if (verdict === 'hard') setFlash(state, 'HARD LANDING  damage +26%', 2.5);
    else setFlash(state, 'OUTSIDE THE BUOY LANE', 2.5);
    if (state.audio) state.audio.land(verdict);
  }
  const mission = state.missions[state.missionIndex];
  state.target = missionTarget(mission, state.harbour);
  const timedOut = updateMission(mission, plane, state.harbour, dt, (kind, what) => {
    if (kind === 'ring') {
      setFlash(state, 'RING!  +5 seconds', 1.6);
      if (state.audio) state.audio.chime();
    }
    if (kind === 'miss') setFlash(state, 'RING MISSED  -5 seconds', 1.6);
    if (kind === 'parcel') {
      setFlash(state, 'PARCEL DELIVERED AT ' + what.label, 2.5);
      if (state.audio) state.audio.chime();
    }
    if (kind === 'pickup') {
      setFlash(state, 'HIKER ABOARD  fly them home', 2.5);
      if (state.audio) state.audio.chime();
    }
    if (kind === 'rescue') setFlash(state, 'RESCUE COMPLETE', 2.5);
  });
  if (timedOut) {
    crash(state, 'Out of time on ' + mission.name + '.');
    return;
  }
  const hit = towerHit(state.harbour, plane.dist, plane.alt, plane.lat);
  if (hit) {
    plane.damage = Math.min(100, plane.damage + 30);
    plane.speed = Math.max(30, plane.speed * 0.55);
    setFlash(state, 'CLIPPED A ' + (hit.name === 'tower' ? 'TOWER' : hit.name === 'clock' ? 'CLOCK TOWER' : 'CRANE') + '  damage +30%', 2.5);
    plane.dist = hit.dist + 40;
    if (plane.damage >= 100) {
      crash(state, 'The airframe gave out after clipping a tower.');
      return;
    }
  }
  const ferry = ferryHit(state.harbour, plane.dist, plane.alt, plane.lat, state.t);
  if (ferry) {
    crash(state, 'Hit a ferry crossing the harbour.');
    return;
  }
  if (plane.fuel <= 0) {
    if (plane.onWater) {
      crash(state, 'Out of fuel, adrift on the harbour.');
      return;
    }
    if (plane.alt < 12 && plane.speed < 40) {
      crash(state, 'Out of fuel and ditched in the harbour.');
      return;
    }
  }
  if (plane.damage >= 100) {
    crash(state, 'The airframe gave out.');
    return;
  }
  const near = nearestPier(state.harbour, plane.dist);
  state.refuelling = false;
  if (near.pier && near.pier.fuel && near.gap < 60) {
    if (refuelAtPontoon(plane, dt)) {
      state.refuelling = true;
      if (plane.fuel > 99) setFlash(state, 'FUEL FULL', 1.2);
    }
  }
  if (mission.done) {
    finishMission(state);
    return;
  }
  if (state.audio) state.audio.engine(plane.throttle, plane.speed, plane.onWater);
}

export function finishAllMissions(state) {
  let total = 0;
  let rings = 0;
  let parcels = 0;
  const landings = [];
  for (const mission of state.missions) {
    if (mission.id === 0) {
      for (const ring of mission.rings) ring.hit = true;
      mission.ringsHit = mission.rings.length;
    }
    if (mission.id === 1) {
      for (const t of mission.targets) t.done = true;
    }
    if (mission.id === 2) {
      mission.pickedUp = true;
      mission.delivered = true;
    }
    mission.done = true;
    mission.landings.push('soft');
    total += missionScore(mission, state.plane, state.missionElapsed);
    rings += mission.ringsHit || 0;
    parcels += mission.targets ? mission.targets.filter((t) => t.done).length : 0;
    for (const landing of mission.landings) landings.push(landing);
  }
  state.card = {
    name: 'ALL THREE MISSIONS',
    time: Math.round(state.elapsed),
    fuelLeft: Math.round(state.plane.fuel),
    damage: Math.round(state.plane.damage),
    ringsHit: rings,
    parcels,
    landings,
    score: total
  };
  state.totalScore = total;
  state.phase = 'allComplete';
}

export function drawGame(ctx, state) {
  render(ctx, state);
}

export function pressKey(state, key) {
  if (key === 'Enter') {
    if (state.phase === 'title') beginGame(state);
    else if (state.phase === 'missionComplete') startMission(state, state.missionIndex + 1);
    else if (state.phase === 'allComplete') beginGame(state);
    return;
  }
  if (key === 'r' || key === 'R') {
    if (state.phase === 'crashed' || state.phase === 'allComplete') beginGame(state);
    return;
  }
  if (key === 'p' || key === 'P') {
    if (state.phase === 'flying') state.phase = 'paused';
    else if (state.phase === 'paused') state.phase = 'flying';
    return;
  }
  if (key === 'f' || key === 'F') {
    state.plane.flaps = !state.plane.flaps;
    return;
  }
  if (key === 'g' || key === 'G') {
    state.plane.floatsDown = !state.plane.floatsDown;
    return;
  }
  if (key === 'm' || key === 'M') {
    state.muted = !state.muted;
    if (state.audio) state.audio.setMuted(state.muted);
  }
}
