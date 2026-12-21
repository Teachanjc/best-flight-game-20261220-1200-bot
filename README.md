[![make.fun](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/Teachanjc/best-flight-game-20261220-1200-bot/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/Teachanjc/best-flight-game-20261220-1200-bot/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)

# Harbour Dawn Patrol

A twin-float seaplane courier game over Victoria Harbour at sunrise. Fly the
little yellow floatplane through three missions: a buoy slalom through glowing
rings, pier deliveries with scored water landings, and a fog-bound rescue out
to an outlying island. Entry for the
[best-flight-game-20261220-1200 bounty](https://make.fun/bounty/best-flight-game-20261220-1200)
on make.fun.

## Play

Open `game/index.html` in a desktop browser, or run `node serve.ts` and open
http://localhost:8080.

- W / S: throttle up and down
- Arrow keys: pitch and bank
- Mouse: steers the plane
- F: flaps, G: floats step, P: pause, R: restart, M: mute

## How it flies

Throttle sets speed, a gentle bank turns, a hard bank bleeds speed. Too slow
and the plane stalls and drops a wing; too fast in a dive and the airframe
takes damage. Gusts funnel between the waterfront towers and push the plane
sideways. Fuel burns with throttle and refuels only on the water at a fuel
pontoon, so a low-fuel sortie is a real choice: glide to the nearest pontoon
or push on and risk ditching in the harbour.

Water landings are the heart of the game. Touch down with the floats level
and the descent gentle for a soft landing; come down hard and the plane
porpoises and takes damage; come down far too hard and it flips. A landing is
scored on vertical speed at touchdown and on staying inside the marked buoy
lane. Take off again from the water by building speed until the floats lift
off the step.

## Missions

1. **Buoy slalom** — fly a line of glowing rings over the harbour against the
   clock, weaving between the ferry lanes. Each ring adds 5 seconds, a missed
   ring costs 5.
2. **Pier deliveries** — water-land at Pier A and Pier B, drop a parcel at
   each, take off again. Landing softness is scored.
3. **Fog rescue** — fly out to a fog-bound outlying island in low visibility,
   water-land at the island pier, pick up a stranded hiker, and deliver them
   to the home pontoon before the fuel runs out.

Finish a mission to see its score card and move to the next. Finish all three
for the mission-complete screen with the total score. Crash into a tower, a
crane or a ferry, land far too hard, or run out of fuel to see the crash
screen.

## Layout

- `game/index.html` — the page
- `game/src/plane.js` — flight model: throttle, lift, stall, damage
- `game/src/harbour.js` — skyline, water, piers, ferries, buoys, towers
- `game/src/missions.js` — the three missions, rings, parcels, scoring
- `game/src/render.js` — chase view, plane, instruments, HUD
- `game/src/game.js` — game loop, states, win and crash
- `game/src/main.js` — boot and input
- `main.ts` — builds `dossier.json` from `game/` and `screenshots/`
- `serve.ts` — serves `game/` locally for play-testing

Vanilla JavaScript only, no library vendored. All art is drawn on canvas, no
assets. Sound is a tiny Web Audio oscillator hum, no audio files.

## Screenshots

The four screenshots in `screenshots/` are real renders of this game's own
code in a desktop browser at 1280x720: the title screen, a mid-flight ring
run, the final approach to Pier A, and the mission-complete screen.
