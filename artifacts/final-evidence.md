# APEX VELOCITY — implementation and verification

Built in `car_play` on 27 November 2026. The playable game is available locally at **http://127.0.0.1:4173** (production preview) and **http://127.0.0.1:5173** (development). No GitHub push or public deployment was performed.

## Implemented

- React game UI with a live 3D showroom, original lofted-panel cars, physical race scene, pause and results screens.
- Rapier DynamicRayCastVehicleController: four suspension rays, springs/damping, drive distribution, steering, physical brakes/reverse, tire friction, drag, downforce, CCD chassis collisions and checkpoint recovery. A fixed 60 Hz callback updates the controller before the physics world steps.
- Keyboard, simultaneous pointer controls and Gamepad API inputs; input release and pause on focus loss. Five following-camera modes, speed/boost FOV and optional collision vibration.
- Twelve typed car configurations across procedural body families, FWD/RWD/AWD, five closed spline layouts, local scenery and four physical pursuit-driven AI rivals.
- Quick Race, Time Trial, Drift, Free Drive and Elimination; a 20-event career with event-specific targets. Ordered gates protect lap counts; standings and eliminations use validated route progress.
- Bounded nitro and regeneration, slip-angle/speed/contact drift scoring, combos and collision reset; smoke and tire-mark pools, exhaust flames, rain and weather grip changes.
- Garage purchases, active car selection, eight upgrade categories with three levels affecting the actual vehicle parameters; per-car paint, secondary color, rims, rim design, wing, tint, stripes, material and underglow.
- Starting credits, rewards, XP, achievements, statistics, local records, unique race reward IDs, versioned validated saves, migration, JSON import/export and reset confirmation.
- Local fonts/audio, procedural engine/event sound and menu tone bed, mixer controls, GSAP screen transitions, reduced-motion interface support, primary English/Russian/Kyrgyz UI labels and responsive touch HUD.
- Error boundary, WebGL 2 capability check, graphics context loss message, corrupt-save recovery, static Vercel configuration, lockfile, license inventory and GitHub Actions checks/browser job.

## Actual checks

| Check | Observed result |
| --- | --- |
| `npm ci` | Passed from the committed lockfile; 0 vulnerabilities reported |
| `npm run lint` | Passed, no warnings in final run |
| `npm run typecheck` | Passed, strict TypeScript |
| `npm run test` | **39 passed**, 3 files |
| `npm run test:e2e` | **4 passed**, Chromium against production preview |
| `npm run build` | Passed; static `dist` produced |
| `npm run preview` | Served and tested at port 4173 |
| `npm audit --omit=dev --audit-level=moderate` | 0 vulnerabilities |
| Production browser capture | 0 page/console errors, 0 failed requests, 0 external runtime requests, DEV hooks absent |

Unit coverage includes purchases/balance/unlocks, all tuning categories, save validation/migration and corruption, reward uniqueness, failed-challenge prize protection, ordered checkpoints/laps/standings/elimination, drift/nitro limits, plus the actual Rapier engine's suspension support, mass, acceleration, braking, steering signs and merged touch inputs.

The four browser scenarios exercise the main menu, all 12 cars/five tracks/20 career events, save import, purchasing and tuning, paint changes, reload persistence, actual keyboard acceleration and nitro, pause clock freeze/resume, recovery, five camera switches, restart/exit, Russian/Kyrgyz primary navigation, export/reset confirmation, portrait layout and landscape pointer gas control. They do not claim that every career event or every gamepad device has been physically played.

Earlier browser runs exposed and fixed an overlapping Continue button at shorter desktop heights. An exact-heading test selector also needed its displayed punctuation. Independent review found elimination and shared player/AI settings issues; the complete-lap driver caught an incorrect steering-sign interpretation, now protected by a real-engine test. These failures were rerun; the final suite passes.

## Full race without checkpoint shortcuts

`node scripts/drive-lap.mjs 'Quick Race'` drove a regular one-lap Night City race with four physical rivals. The driver reads development telemetry to choose ordinary keyboard inputs. It never writes the car transform, skips gates, changes the game clock, or grants itself a finish. It used **two normal R-key recoveries** at the last valid checkpoint.

- Finished at **54.2667 game seconds**, **54.343 wall seconds**.
- Travelled **774.295 metres**, finished **5th of 5**, with **50.31 drift points**.
- All ordered gates were passed and the regular results screen appeared.
- Claim Reward became disabled after the claim. Reloaded balance was **11,505 CR**, from 10,000: 500 placement + 1,000 first record + 5 drift credits.
- Final run: **zero browser errors**. Raw final telemetry: [rivals-lap.json](rivals-lap.json).

An earlier solo Time Trial also completed a full physical lap at 37.2 seconds, before final acceleration/gate refinement; [drive-lap.json](drive-lap.json) is retained as historical evidence, not a benchmark for the final handling.

## Performance evidence and build

The browser environment reports **ANGLE / Vulkan SwiftShader**, a software renderer. The final full-race snapshot at 960×600, Low, reported **5.89 FPS, 162 draw calls and 37,770 triangles**. This is an instantaneous snapshot, not a measured hardware-GPU average or a mobile performance claim. Physics stayed at a fixed 1/60 s and the race clock tracked wall time. The requested 60 FPS desktop / 30–60 FPS mobile targets have **not** been established on physical devices.

All built JavaScript chunks together are **1,334,748 gzip bytes** in the Python gzip measurement. The largest chunk is Rapier compat, **2.31 MB uncompressed / approximately 859 KB gzip**, including its embedded WASM. Vite emits an advisory chunk-size warning for it. RaceScene/physics are loaded on demand. Exact asset sizes and resolved versions are in [build-report.json](build-report.json); graphics/API/network details are in [browser-capture.json](browser-capture.json).

Core resolved versions: React **19.3.1**, Three.js **0.180.0**, Fiber **9.8.2**, Drei **10.7.9**, React Three Rapier **2.2.0**, React Postprocessing **3.2.2**, Zustand **5.1.0**, GSAP **3.15.1**, Howler **2.2.4**, Vite **7.3.8**, Vitest **5.1.2**. `package-lock.json` is authoritative.

## Actual screenshots

- [Desktop menu](screenshots/main-menu.png)
- [3D garage](screenshots/garage.png)
- [Track selection](screenshots/track-selection.png)
- [Active driving](screenshots/race.png)
- [Completed four-rival race](screenshots/rivals-finish.png)
- [Mobile portrait menu](screenshots/mobile-menu.png)
- [Mobile landscape controls](screenshots/mobile-race.png)

Desktop menu/garage/racing and mobile menu/racing captures were opened and visually inspected. Screenshot pixel statistics are coverage/blank-image checks, not a claim of commercial or AAA visual quality.

## Remaining limitations

The core game loop is playable, but the entire aspirational master prompt is not complete:

- Roads are flat; the mountain map has a technical layout and scenery rather than elevation. Complex tunnels, bridges, pit lanes and richly modeled districts remain incomplete.
- The twelve car configurations share broad procedural body families. They are not twelve high-detail GLBs. No cockpit, replay, damage deformation or full interior is implemented.
- Pitch/roll are constrained for arcade stability. Full rollover/weight-transfer dynamics, animated independent wheel travel and measured per-car 0–100/top-speed calibration remain incomplete.
- AI has physical pursuit, speed planning, small lane offsets, collisions and recovery, with limited tactical overtaking/obstacle planning. It keeps driving after completing the requested lap count; results use its route progress rather than a complete multi-driver finish-time table.
- Camera collision avoidance is limited; following traffic can occlude the car. Brake lights have a render hook but are not connected to live braking telemetry.
- Rain/grip changes, bloom, vignette, texture variation, pooled skid/smoke and nitro flames exist. SSAO, detailed impact debris, elaborate motion effects, dynamic weather transitions and physical wet-road reflections are incomplete.
- Quality profiles control DPR/shadows/postprocessing. Separate FPS, texture, draw-distance and particle sliders/adaptive GPU profiling are not implemented.
- Primary UI labels are translated; some flavor copy, hints and configuration labels remain English. Audio is procedural; the complete requested event/ambient/music production kit is simplified.
- No hardware gamepad was available for device testing. No physical mobile-GPU FPS or long-duration memory profile was recorded. Local storage is user-editable and not a secure server economy.

## Handoff

See [README.md](../README.md) for controls, architecture, installation, GitHub commands and Vercel deployment. Use Vite / `npm ci` / `npm run build` / `dist`, Node 24.x, no environment variables. The original implementation is MIT; fonts are OFL, and dependencies retain their own licenses. [THIRD_PARTY_LICENSES.md](../THIRD_PARTY_LICENSES.md) contains authors, source links and license notices; [research notes](../docs/RESEARCH.md) record the technical references and inspected skills.
