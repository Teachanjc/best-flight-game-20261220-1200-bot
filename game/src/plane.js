export const MAX_ALT = 320;
export const STALL_SPEED = 55;
export const LIFT_OFF_SPEED = 72;
export const MAX_SPEED = 150;
export const FUEL_BURN_FULL = 0.32;
export const FUEL_BURN_IDLE = 0.10;

export function newPlane() {
  return {
    dist: 0,
    alt: 0,
    speed: 0,
    throttle: 0.55,
    pitch: 0,
    bank: 0,
    lat: 0,
    vspeed: 0,
    heading: 90,
    fuel: 100,
    damage: 0,
    flaps: false,
    floatsDown: true,
    onWater: true,
    airborne: false,
    spray: 0,
    gust: 0,
    stalled: false,
    overspeed: false,
    touchdownVspeed: 0,
    touchdownLane: true,
    lastLandingSoft: null
  };
}

export function stepPlane(p, input, dt, wind) {
  if (input.throttleUp) p.throttle = Math.min(1, p.throttle + dt * 0.7);
  if (input.throttleDown) p.throttle = Math.max(0, p.throttle - dt * 0.7);
  const targetSpeed = 18 + p.throttle * 132;
  const accel = p.onWater ? 9 : 16;
  if (p.speed < targetSpeed) p.speed = Math.min(targetSpeed, p.speed + accel * dt);
  else p.speed = Math.max(targetSpeed, p.speed - accel * 0.6 * dt);
  const bankTarget = input.bank;
  p.bank += (bankTarget - p.bank) * Math.min(1, dt * 3.2);
  const pitchTarget = input.pitch;
  p.pitch += (pitchTarget - p.pitch) * Math.min(1, dt * 2.6);
  const turnRate = p.bank * (p.speed / 60) * 0.55;
  p.heading += turnRate * dt * 22;
  if (p.heading >= 360) p.heading -= 360;
  if (p.heading < 0) p.heading += 360;
  const latRate = Math.sin((p.heading - 90) * Math.PI / 180) * p.speed * 0.018 + p.bank * p.speed * 0.008;
  p.lat += latRate * dt;
  p.lat = Math.max(-1, Math.min(1, p.lat));
  p.gust += (wind - p.gust) * Math.min(1, dt * 0.8);
  p.lat += p.gust * dt * 0.05;
  p.lat = Math.max(-1, Math.min(1, p.lat));
  const stallSpeed = p.flaps ? STALL_SPEED - 9 : STALL_SPEED;
  const lift = p.speed >= stallSpeed ? 1 : p.speed / stallSpeed;
  p.stalled = lift < 0.85 && !p.onWater;
  let climb = p.pitch * 22 * lift;
  if (p.stalled) climb -= 18;
  if (p.flaps) climb += 4;
  if (!p.airborne && !p.onWater) climb -= 6;
  p.vspeed += (climb - p.vspeed) * Math.min(1, dt * 2.2);
  if (p.onWater) {
    p.vspeed = 0;
    if (p.speed >= LIFT_OFF_SPEED && p.throttle > 0.5) {
      p.onWater = false;
      p.airborne = true;
      p.alt = 2;
    }
  } else {
    p.alt += p.vspeed * dt;
    if (p.alt <= 0.5 && p.vspeed <= 0.5) {
      p.touchdownVspeed = Math.abs(p.vspeed);
      p.alt = 0;
      p.vspeed = 0;
      p.onWater = true;
      p.airborne = false;
      p.spray = 1;
      p.pitch = 0;
    }
  }
  if (p.alt > MAX_ALT) {
    p.alt = MAX_ALT;
    p.vspeed = Math.min(0, p.vspeed);
  }
  const burn = (FUEL_BURN_IDLE + (FUEL_BURN_FULL - FUEL_BURN_IDLE) * p.throttle) * (p.flaps ? 1.15 : 1);
  p.fuel = Math.max(0, p.fuel - burn * dt);
  p.overspeed = p.speed > 142 && p.vspeed < -8;
  if (p.overspeed) p.damage = Math.min(100, p.damage + 5 * dt);
  if (p.speed > 148) p.damage = Math.min(100, p.damage + 4 * dt);
  if (p.spray > 0) p.spray = Math.max(0, p.spray - dt * 1.4);
  p.dist += p.speed * 0.514 * dt;
}

export function refuelAtPontoon(p, dt) {
  if (p.onWater && p.speed < 12) {
    p.fuel = Math.min(100, p.fuel + 9 * dt);
    return true;
  }
  return false;
}

export function landingVerdict(p, laneOk) {
  p.touchdownLane = laneOk;
  const v = p.touchdownVspeed;
  if (v > 5.5) return 'flip';
  if (v > 3.2) return 'hard';
  if (!laneOk) return 'rough';
  return 'soft';
}

export function applyLandingDamage(p, verdict) {
  if (verdict === 'flip') {
    p.damage = 100;
    return;
  }
  if (verdict === 'hard') p.damage = Math.min(100, p.damage + 26);
  if (verdict === 'rough') p.damage = Math.min(100, p.damage + 10);
  p.lastLandingSoft = verdict;
}
