# Aurora Post — Polar Night Freight

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/akbar9696/aurora-post-white-coast/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/akbar9696/aurora-post-white-coast/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

An original arctic night-freight flight game, built for the make.fun bounty
[Make the best flight game](https://make.fun/bounty/best-flight-game-20261220-1200).

One red bush plane on skis, three snowbound villages, and the long polar
dark between them — all under a living aurora. Fly three sorties over the
White Coast from a chase camera, with a glass-cockpit HUD (speed and
altitude tapes, compass ribbon, chart minimap) over a warmly lit steam-gauge
panel: attitude ball, airspeed, altimeter, heading gyro, fuel, hull and
throttle, plus STALL / FUEL / WIND / BOOST warning lamps.

1. **Aurora Rings** — thread five glowing hoops over frozen lakes and pine
   forest; centre hits pay double.
2. **Medicine Run** — parachute crates onto the lit village greens of
   Kallik, Sirmiq and Aput; accuracy decides the score, the wind drifts
   every crate, and you only carry three.
3. **Blizzard Run Home** — slip three icicle storm gates in gusting
   crosswind and heavy snow, then land slow and level on the sequenced
   lights of ice runway 36.

Throttle discipline matters: climbing bleeds speed, a stall drops the nose,
boost burns fuel fast, green fuel caches top the tank up if you skim them,
and missed gates rake the hull. Score, S–D grade, pause, restart, game
over and victory screens included. Every pixel and sound is generated in
code — synthesised radial engine, wind, chimes and fanfare via WebAudio,
no assets, no network requests, fully offline.

## Play

Open `game/index.html` in a desktop browser. That is all — static files.

- **← →** or **A / D** turn · **↑ ↓** climb / sink · **W / S** throttle
- **SHIFT** boost · **SPACE** drop crate · drag mouse to steer, wheel = throttle
- **P** pause · **R** restart · **M** mute · **ENTER** start

## Source layout

One clear job per file under `game/src/`:

- `config.js` — tuning, palette, seeded random, math helpers
- `world.js` — the White Coast: peaks, pines, lakes, villages, rings, zones, gates, ice runway
- `missions.js` — the three sorties, objective text, grading
- `physics.js` — flight model: throttle, banked turns, stall, crosswind, fuel, landing verdict
- `input.js` — keyboard and mouse controls
- `sound.js` — synthesised engine, wind and effects (WebAudio)
- `aircraft.js` — the ski-equipped bush plane, nav lights, snow spray
- `hud.js` — speed/altitude tapes, compass, lit gauge panel, chart minimap
- `render.js` — aurora sky, snow coast, villages, rings, storm gates, runway, screens
- `main.js` — game loop, sortie logic, screenshot scenes

`main.ts` (Node 22) copies `game/` and `screenshots/` to the output
directory and writes `dossier.json` with the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see `LICENSE`.
