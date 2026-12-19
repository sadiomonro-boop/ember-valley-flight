# Ember Valley Flight

[![make.fun bounty](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/sadiomonro-boop/ember-valley-flight/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/sadiomonro-boop/ember-valley-flight/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)

A sunset chase-view flight game over a seeded valley: patchwork fields, a
winding river, a lit town, snowy ridges and two runways. Thread five golden
rings, mind the stall warning and your fuel, then land gently on the far
runway for the mission bonus.

## Play

Serve `game/` with any static server and open `index.html` in desktop Chrome.
No network requests, no external assets, no libraries.

- **W / S** — throttle up / down
- **Arrow keys or A / D** — pitch and roll (mouse steers too)
- **Space** — brake · **R** — restart · **Enter / click** — take off

The cockpit panel shows a live attitude indicator, altimeter, airspeed and
fuel gauges, throttle bar and a valley minimap; altitude, airspeed and
heading tapes stay readable at a glance. Engine sound and ring chimes are
procedural WebAudio.

## Structure

- `game/src/world.js` — seeded terrain, river, town, trees, clouds, runways
- `game/src/flight.js` — flight model, stall, fuel, ring mission, landing
- `game/src/render.js` — chase-view projection and scene rendering
- `game/src/hud.js` — cockpit instruments, tapes, minimap, overlays
- `game/src/main.js` — input, loop, sound, screenshot scenes
- `main.ts` — copies `game/` and `screenshots/` to `/output`, writes the dossier

Entered in the [make.fun best flight game bounty](https://make.fun/bounty/best-flight-game-20261219-1200).
