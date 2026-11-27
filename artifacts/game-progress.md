# APEX VELOCITY build

Player promise: master an original sports car through neon streets and technical circuits, win credits and build a personal garage.

Core loop: steer, brake and boost through ordered gates while physical rivals race the same route; clean laps and placement earn saved credits, upgrades and career progress. A lost race still invites an immediate retry.

Track plan: wide initial straight, readable illuminated apexes, sweeping technical sector, recovery room outside curbs, start gantry and numbered checkpoint guidance. Five authored spline layouts share a track builder and use distinct scenery palettes and kits.

Architecture: React 19 UI; R3F scene; Rapier 60 Hz raycast vehicle simulation; mutable runtime telemetry; Zustand persisted progression. No backend or paid services. Original procedural vehicles, scenery and audio. No publication or push authorized.

Implemented: lead integrated physics, rendering, UI and browser verification; game_systems worker supplied typed catalogs, rules, persistence, translations and unit tests, and performed an independent defect review.

Verified: clean npm ci; lint; strict typecheck; 39 Vitest cases; four production-preview Playwright scenarios; production build; desktop and mobile captures; a complete physical race with four rivals, ordinary keyboard input and two legal checkpoint recoveries. Final race console errors: zero. Reward and save persistence were observed after reload.

Handoff: see final-evidence.md and ../README.md. Development server is on port 5173 and production preview on 4173. No push/publication performed. All known incomplete portions of the broad master prompt are listed explicitly in the evidence report; hardware FPS targets remain unverified.
