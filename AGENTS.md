# APEX VELOCITY

Client-only React / TypeScript / R3F game. Keep physical driving in the Rapier before-step callback at 60 Hz; never call world.step yourself or translate a moving car to implement acceleration. Telemetry belongs in runtime, not per-frame React state.

Preserve ordered checkpoints, unique race reward IDs and versioned save validation. Test hooks must stay behind import.meta.env.DEV. Use local resources and document third-party licenses. Do not publish or push without user permission.

Run npm run lint, npm run typecheck, npm run test, npm run test:e2e and npm run build for gameplay changes. Browser tests cover the production preview. Record actual results and remaining limitations in artifacts/final-evidence.md. Use real inputs for the complete-lap check.
