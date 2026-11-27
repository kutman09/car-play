# Implementation research

Reviewed 2026-11-27. Repository availability and license metadata are recorded in research-sources.json. No reference game's source was copied, especially from projects with unspecified licenses.

- [Three.js](https://threejs.org/docs/): indexed BufferGeometry for authored lofted vehicle panels and road ribbons, PBR surfaces, instancing, explicit resource lifetime.
- [React Three Fiber](https://r3f.docs.pmnd.rs/getting-started/introduction): stable Fiber 9 pairs with React 19; frame-rate telemetry lives outside React render state. Fiber 10 alpha was deliberately avoided.
- [React Three Rapier](https://pmndrs.github.io/react-three-rapier/): version 2 supports Fiber 9 and React 19. useBeforePhysicsStep owns force and controller updates; Physics alone steps the world.
- [Rapier vehicle API](https://rapier.rs/javascript3d/classes/DynamicRayCastVehicleController.html): wheel connection points, local suspension rays, axle direction, spring/damper parameters, engine force, steering, braking and contact queries. Use the published setIndexForwardAxis setter (the naming is unusual). A one-second isolated experiment verified the sign convention; a long circular trajectory initially produced a misleading interpretation, now covered by an actual engine test.
- [Rapier forces](https://rapier.rs/docs/user_guides/javascript/rigid_body_forces_and_impulses/): clear persistent forces each step, use Newtons and physical mass, measure speed from body velocity. Suspension is updated before the fixed step.
- [Vite](https://vite.dev/guide/) and [Vercel Vite deployment](https://vercel.com/docs/frameworks/frontend/vite): pure static output with no browser-history router or unnecessary rewrite. Local fonts/audio; compat Rapier WASM is bundled into the physics chunk. RaceScene is a dynamic import.
- Drei: studio lightformers and a generated environment avoid an HDRI CDN. MeshReflectorMaterial is restricted to the showroom.
- Zustand: persisted validated plain data is separate from mutable render/physics telemetry.
- React Postprocessing: optional bloom, tone mapping and vignette; Low removes the composer and shadows.
- Yuka and racing repositories: waypoint/pursuit navigation and look-ahead speed planning were evaluated. This game uses a small original deterministic pursuit controller with physical suspension, not a copied framework.
- GSAP: screen transition context is reverted on unmount, with reduced-motion opt-out. GSAP retains its Standard no-charge license.
- Howler and Web Audio: gesture unlock, local UI WAV, procedural pitch/load engine, menu tone bed and event oscillators. Independent mixer settings are honored.
- Playwright and Vitest: production-preview browser checks plus real-engine unit tests, persistence/rules tests and a full-lap keyboard driver. No claimed tests are substituted by invented results.

Inspected skill sources: majidmanzarpour/threejs-game-skills, MengTo/Skills, agioracle/web-game-development-skills, hexclave/game-dev-skills, vercel-labs/agent-skills and vercel-labs/open-agents. Applied the MIT Three.js gameplay guidance for the brief, core loop, track plan and fixed-step physics; other inspected references are retained for provenance. No third-party installation or credential scripts were executed. The actual project was bootstrapped directly rather than running an unreviewed starter script.
