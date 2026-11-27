# APEX VELOCITY

An original, client-side 3D arcade racing game. Drive physical raycast vehicles, race local AI, earn credits and build a garage across five atmospheric locations. No account, backend, external API, or paid service is required.

![Actual desktop main menu](artifacts/screenshots/main-menu.png)
![Actual gameplay](artifacts/screenshots/race.png)

## Run locally

Use Node.js 24 LTS (see `.nvmrc`) and npm.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. For a production check:

```sh
npm run build
npm run preview
```

## Controls

| Input | Action |
| --- | --- |
| W / ↑ | Accelerate |
| S / ↓ | Brake, then reverse |
| A D / ← → | Steer |
| Space | Handbrake / drift |
| Shift | Nitro |
| C | Cycle five cameras |
| R | Recover at last checkpoint |
| H | Horn |
| Escape | Pause / resume |
| Gamepad left stick | Steer |
| Gamepad right / left trigger | Accelerate / brake |
| Gamepad A / B | Handbrake / nitro |

Touch screens have simultaneous pointer controls; the Settings screen swaps pedal and steering sides. Touch controls are most comfortable in landscape. Losing window focus releases inputs and pauses the race.

## Game content

- **Quick Race:** pick a car, one of five tracks, 1–5 laps, and four rival difficulty levels.
- **Time Trial:** solo timed laps and locally stored best results.
- **Drift:** a 90-second score challenge; drifting requires meaningful speed and slip angle.
- **Free Drive:** untimed practice. End the session from Pause.
- **Elimination:** the last active driver leaves every 30 seconds. Survive two minutes.
- **Career:** 20 sequential events with placement, time, drift and elimination targets.
- **Garage:** 12 original procedural cars with distinct parameters and body families. Buy, select, tune eight upgrade categories through three stages, customize paint, rims, wing, stripes, tint and underglow, or take a test drive.
- Versioned local saves, validated JSON import/export, reset confirmation, credits, XP, achievements and local results. This is a local leaderboard, not an online service.

The starter Vortex S1 is free, with 10,000 credits. Race results must be claimed, and each race ID can be rewarded only once. Career events unlock sequentially; quick race lets you explore every location.

## Technology and architecture

React 19, strict TypeScript, Vite 7, Tailwind 4, Three.js, React Three Fiber 9, Drei 10, React Three Rapier 2, React Three Postprocessing, Zustand 5, GSAP, Howler and Web Audio. Exact reproducible versions are in `package-lock.json`.

```text
src/
  components/    UI primitives and telemetry HUD
  config/        typed cars, tracks, upgrades and 20 career events
  game/
    core/        session state machine, mutable telemetry, DEV-only diagnostics
    physics/     four-wheel Rapier DynamicRayCastVehicleController
    vehicles/    original lofted panel car models, wheels and lights
    tracks/      spline ribbons, barriers, materials and environment kits
    input/       keyboard, simultaneous touch and Gamepad API
    audio/       procedural engine and event synthesis, local UI click
    effects/     pooled smoke and tire marks
    systems/     pure ordered checkpoint, standings and progression rules
  scenes/        showroom, lazy-loaded race world and render pipeline
  screens/       menus, garage, settings, career, results and track selection
  stores/        validated persistence, migration and economy
  i18n/          English, Russian and Kyrgyz primary UI labels
tests/           Vitest economy, saves and race-rule cases
e2e/             Playwright production-preview checks
scripts/         browser capture and complete-lap input driver
artifacts/       real captures and verification report
```

The physics body owns movement. Each physics step sets steering, engine forces, brakes and tire grip, updates the raycast controller, and lets React Three Rapier step exactly once. The sim uses metres, kilograms, seconds and a fixed 1/60 s timestep. Speed is measured from body velocity. Simplified colliders and CCD handle contact; pitch and roll are constrained for arcade stability. Road rules use ordered checkpoints, with no credit for skipped gates. Geometry, materials, environment maps and audio are produced locally; no runtime CDN assets are needed.

## Checks

```sh
npm run lint
npm run typecheck
npm run test
npx playwright install chromium
npm run test:e2e
npm run build
```

GitHub Actions runs the same checks and browser suite. The browser test configuration builds and serves production assets. `node scripts/drive-lap.mjs` additionally drives an entire lap through keyboard input against the development server at port 5173. It reads DEV telemetry for steering, and does not teleport the car or skip gates. It writes its actual outcome to `artifacts/drive-lap.json`. Development diagnostics are excluded from production.

See [verification evidence](artifacts/final-evidence.md) for commands actually run, screenshots, measured results and remaining defects. A successful build is not proof of a particular frame rate.

## GitHub

Create an empty repository in your GitHub account, then run these commands locally after reviewing the source:

```sh
git init
git add .
git commit -m "Build APEX VELOCITY racing game"
git branch -M main
git remote add origin https://github.com/YOUR_ACCOUNT/apex-velocity.git
git push -u origin main
```

No repository has been pushed by the build agent. `node_modules`, `dist`, secrets and tool caches are ignored. Keep `package-lock.json` committed.

## Vercel

Import the GitHub repository into Vercel. Framework: **Vite**; install command: **npm ci**; build command: **npm run build**; output: **dist**; Node: **24.x**. No environment variables are necessary. `vercel.json` supplies static asset caching. Navigation stays within one route, so there is no SPA rewrite to interfere with WASM or assets. Rapier's WASM is bundled by its compat package, so it does not require a separately hosted WASM URL.

## Known limitations

This is an independently authored arcade game, not a commercial racing simulator. The five tracks have distinct layouts and scenery, but use flat physical road surfaces; mountain elevation, tunnels, bridges, pit lanes and complex cities are not fully modeled. Vehicles use broad procedural body families, with model-specific dimensions and detailing, rather than 12 licensed high-detail GLBs. There is no cockpit camera or replay system.

The sim constrains pitch and roll for accessible handling; full rollover dynamics and independently rendered suspension travel are not modeled. Vehicle speeds and 0–100 times are design targets, not calibrated claims. AI uses local look-ahead steering and speed planning; sophisticated tactical overtaking and dynamic obstacle planning are limited. Advanced effects such as SSAO, physical wet reflections, collision debris, dynamic weather transitions and camera wall-ray avoidance are not complete.

Graphics profiles control DPR, shadows and postprocessing; separate texture/draw-distance/particle/FPS sliders and adaptive GPU profiling are not implemented. Primary UI labels support three languages; flavor copy and some configuration labels remain English. Audio is procedural and intentionally simple. There is no online multiplayer or online leaderboard. Browser storage is user-editable and is not a secure economy.

## Licenses

Original game code, procedural car/scenery geometry and synthesized audio: MIT. Font files: SIL OFL 1.1. Dependencies retain their individual licenses, including the GSAP Standard License. Third-party games were researched as references, not copied. See [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md) and `public/fonts/OFL-*.txt`.
