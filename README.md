# Frostline Curling — Aurora Sheet Championship

[![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
![rank](https://make.fun/badge/best-curling-game-20261228-2125/makoryyy-ctrl/frostline-curling/rank.svg)
![reward](https://make.fun/badge/best-curling-game-20261228-2125/makoryyy-ctrl/frostline-curling/reward.svg)

Entered in the make.fun competition [Make the best curling game](https://make.fun/bounty/best-curling-game-20261228-2125).
A complete, original curling game that plays offline in a desktop browser
from its own static files. No network requests, no assets: every pixel is
drawn in code on a canvas and every sound is synthesised with WebAudio.

You skip **Crimson** against the **Aurora AI** (or a friend on the same
keyboard and mouse) on a top-down aurora-night sheet. Draw to the button,
guard your shot stone, freeze onto it, or blast the opposition out of the
house — then sweep your stone home, because sweeping carries it farther and
holds it straighter, and leaves a polished brush trail in the ice.

## How to play

- **Aim** — mouse, or `←` / `→` for fine line. A dotted preview shows the
  curling path and where the stone would come to rest at the current weight.
- **Curl** — `A` for in-turn, `D` for out-turn. Curl grows as the stone
  slows, just like real ice.
- **Weight** — hold `SPACE` or the mouse button to charge the power meter
  (guard / draw / hit-and-roll / take-out zones), release to deliver.
- **Sweep** — while your stone slides, hold `SPACE` or the mouse button.
  The brush works the ice ahead of the stone: less friction, less curl,
  visible brush trail and ice spray.
- `M` toggles sound, `R` restarts the match, `Enter` advances screens.

## The match

- 6 stones per team per end; 2, 4 or 8 ends (choose on the title screen).
- Only the team with the stone closest to the button scores, one point per
  stone closer than the opponent's best.
- The **hammer** (last stone) passes to the team that did not score; a blank
  end keeps the hammer where it is. A tie after the final end plays an
  extra end.
- A delivered stone that stops short of the hog line without touching
  another stone is hogged and removed. Stones through the back or off the
  sides are out of play.
- The Aurora AI skip reads the house: take-outs when behind, draws to the
  button, guards to protect a lead, freezes onto its shot stone, and sweeps
  its own stones when they are dying short.

## Run it

Open `game/index.html` in a desktop browser (it works from `file://`), or
serve it locally with Node 22.18+:

```
node serve.ts        # then open http://localhost:8080
```

## Hand it in (make.fun)

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes
`dossier.json` using `buildDossier` from the kit's
`vendor/makefun-game.ts`, copied unchanged:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are real renders of the game in a browser, taken from the
deterministic scenes listed in `shots.json`
(`game/index.html?shot=cover|aim|takeout|score&seed=1`).

## Layout

- `game/index.html`, `game/styles.css` — page shell
- `game/src/config.js` — sheet geometry, teams, physics tuning
- `game/src/physics.js` — friction, curl, sweeping, collisions, shot solver
- `game/src/ai.js` — the Aurora AI skip's shot selection
- `game/src/render.js` — aurora arena, pebbled ice, stones, brush, HUD
- `game/src/audio.js` — WebAudio rumble, swishes, granite clacks, chimes
- `game/src/main.js` — match flow, ends, hammer, scoring, input
- `main.ts`, `serve.ts` — hand-in program and local static server
- `vendor/makefun-game.ts` — make.fun kit library, unchanged
- `screenshots/` — 4 screenshots, first by name is the cover

## License

MIT — see `LICENSE`.
