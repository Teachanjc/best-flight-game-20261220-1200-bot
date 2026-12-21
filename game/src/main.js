import { newGame, updateGame, drawGame, pressKey, startMission, finishAllMissions } from './game.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const state = newGame();

const keys = {};
const input = { throttleUp: false, throttleDown: false, pitch: 0, bank: 0 };
let mouseX = 640;
let mouseActive = false;

function makeAudio() {
  let ac = null;
  let osc = null;
  let gain = null;
  let noiseGain = null;
  return {
    ensure() {
      if (ac) return;
      try {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        osc = ac.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = 60;
        gain = ac.createGain();
        gain.gain.value = 0.0;
        const filter = ac.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 320;
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ac.destination);
        osc.start();
        const len = ac.sampleRate * 1;
        const buffer = ac.createBuffer(1, len, ac.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        const noise = ac.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;
        const nfilter = ac.createBiquadFilter();
        nfilter.type = 'bandpass';
        nfilter.frequency.value = 800;
        noiseGain = ac.createGain();
        noiseGain.gain.value = 0.0;
        noise.connect(nfilter);
        nfilter.connect(noiseGain);
        noiseGain.connect(ac.destination);
        noise.start();
      } catch (e) {
        ac = null;
      }
    },
    engine(throttle, speed, onWater) {
      if (!ac || state.muted) return;
      if (ac.state === 'suspended') ac.resume();
      const target = onWater ? 0.012 : 0.02 + throttle * 0.05;
      gain.gain.setTargetAtTime(target, ac.currentTime, 0.1);
      osc.frequency.setTargetAtTime(48 + throttle * 70 + speed * 0.25, ac.currentTime, 0.1);
      noiseGain.gain.setTargetAtTime(0.004 + speed * 0.00012, ac.currentTime, 0.2);
    },
    tone(freq, dur, vol, type) {
      if (!ac || state.muted) return;
      try {
        const o = ac.createOscillator();
        const g = ac.createGain();
        o.type = type || 'sine';
        o.frequency.value = freq;
        g.gain.setValueAtTime(vol, ac.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
        o.connect(g);
        g.connect(ac.destination);
        o.start();
        o.stop(ac.currentTime + dur);
      } catch (e) {}
    },
    chime() {
      this.tone(880, 0.35, 0.12);
      this.tone(1318, 0.5, 0.1);
    },
    land(verdict) {
      if (verdict === 'soft') this.tone(660, 0.4, 0.12);
      else this.tone(140, 0.5, 0.18, 'triangle');
    },
    crash() {
      this.tone(70, 0.8, 0.22, 'triangle');
      this.tone(48, 1.0, 0.2, 'sine');
    },
    win() {
      this.tone(523, 0.3, 0.12);
      this.tone(659, 0.3, 0.12);
      this.tone(784, 0.6, 0.12);
    },
    setMuted(m) {
      if (gain) gain.gain.setTargetAtTime(m ? 0 : 0.03, ac.currentTime, 0.1);
      if (noiseGain) noiseGain.gain.setTargetAtTime(0, ac.currentTime, 0.1);
    }
  };
}

state.audio = makeAudio();

function readInput() {
  input.throttleUp = !!(keys['w'] || keys['W']);
  input.throttleDown = !!(keys['s'] || keys['S']);
  let pitch = 0;
  if (keys['ArrowUp']) pitch += 0.55;
  if (keys['ArrowDown']) pitch -= 0.55;
  let bank = 0;
  if (keys['ArrowLeft']) bank -= 1;
  if (keys['ArrowRight']) bank += 1;
  if (mouseActive) {
    const target = (mouseX / canvas.width) * 2 - 1;
    bank += Math.max(-1, Math.min(1, target * 1.2));
    pitch += Math.max(-0.4, Math.min(0.4, -target * 0.25));
  }
  input.pitch = Math.max(-1, Math.min(1, pitch));
  input.bank = Math.max(-1, Math.min(1, bank));
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ' || e.key.startsWith('Arrow')) e.preventDefault();
  keys[e.key] = true;
  state.audio.ensure();
  pressKey(state, e.key);
});

window.addEventListener('keyup', (e) => {
  keys[e.key] = false;
});

canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  mouseX = ((e.clientX - rect.left) / rect.width) * canvas.width;
  mouseActive = true;
});

canvas.addEventListener('click', () => {
  state.audio.ensure();
  if (state.phase === 'title') pressKey(state, 'Enter');
  else if (state.phase === 'missionComplete') pressKey(state, 'Enter');
  else if (state.phase === 'allComplete' || state.phase === 'crashed') pressKey(state, 'r');
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  readInput();
  updateGame(state, input, dt);
  drawGame(ctx, state);
  requestAnimationFrame(frame);
}

window.HarbourDawn = {
  state,
  startMission(index) {
    startMission(state, index);
  },
  place(dist, alt, lat, speed) {
    state.plane.dist = dist;
    state.plane.alt = alt;
    state.plane.lat = lat;
    state.plane.speed = speed;
    state.plane.onWater = alt <= 0;
    state.plane.airborne = alt > 0;
    state.plane.vspeed = 0;
  },
  completeMission() {
    const mission = state.missions[state.missionIndex];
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
  },
  completeAll() {
    finishAllMissions(state);
  }
};

requestAnimationFrame(frame);
