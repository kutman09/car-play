# Third-party licenses and asset provenance

Original vehicle geometry, scenery, asphalt texture, audio synthesis and the click WAV were authored for this project. No licensed car brands, protected game assets or third-party game code are distributed.

## Bundled local fonts

| Resource | Author / source | License | Local notice |
|---|---|---|---|
| Rajdhani Bold / Medium | Indian Type Foundry, https://github.com/google/fonts/tree/main/ofl/rajdhani | SIL OFL 1.1 | public/fonts/OFL-Rajdhani.txt |
| Space Grotesk variable | Florian Karsten, https://github.com/google/fonts/tree/main/ofl/spacegrotesk | SIL OFL 1.1 | public/fonts/OFL-SpaceGrotesk.txt |

## Direct package dependencies

Exact versions are locked in package-lock.json. npm retains complete dependency notices in each installed package.

| Package | Installed version | License | Source |
|---|---|---|---|
| @eslint/js | 9.39.5 | MIT | https://github.com/eslint/eslint.git |
| @playwright/test | 1.65.1 | Apache-2.0 | https://github.com/microsoft/playwright.git |
| @react-three/drei | 10.7.9 | MIT | https://github.com/pmndrs/drei.git |
| @react-three/fiber | 9.8.2 | MIT | https://github.com/pmndrs/react-three-fiber.git |
| @react-three/postprocessing | 3.2.2 | MIT | https://github.com/pmndrs/react-postprocessing.git |
| @react-three/rapier | 2.2.0 | See package notice | https://github.com/pmndrs/react-three-rapier/tree/master/packages/react-three-rapier |
| @tailwindcss/vite | 4.3.5 | MIT | https://github.com/tailwindlabs/tailwindcss.git |
| @types/howler | 2.2.13 | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped.git |
| @types/node | 24.19.4 | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped.git |
| @types/react | 19.3.3 | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped.git |
| @types/react-dom | 19.3.0 | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped.git |
| @types/three | 0.180.0 | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped.git |
| @vitejs/plugin-react | 5.2.0 | MIT | https://github.com/vitejs/vite-plugin-react.git |
| eslint | 9.39.5 | MIT | eslint/eslint |
| eslint-plugin-react-hooks | 5.2.0 | MIT | https://github.com/facebook/react.git |
| globals | 16.5.0 | MIT | sindresorhus/globals |
| gsap | 3.15.1 | Standard 'no charge' license: https://gsap.com/standard-license. | https://github.com/greensock/GSAP.git |
| howler | 2.2.4 | MIT | https://github.com/goldfire/howler.js.git |
| lucide-react | 0.468.0 | ISC | https://github.com/lucide-icons/lucide.git |
| postprocessing | 6.39.6 | Zlib | https://github.com/pmndrs/postprocessing.git |
| prettier | 3.10.1 | MIT | prettier/prettier |
| react | 19.3.1 | MIT | https://github.com/react/react.git |
| react-dom | 19.3.1 | MIT | https://github.com/react/react.git |
| tailwindcss | 4.3.5 | MIT | https://github.com/tailwindlabs/tailwindcss.git |
| three | 0.180.0 | MIT | https://github.com/mrdoob/three.js |
| typescript | 5.9.3 | Apache-2.0 | https://github.com/microsoft/TypeScript.git |
| typescript-eslint | 8.74.0 | MIT | https://github.com/typescript-eslint/typescript-eslint.git |
| vite | 7.3.8 | MIT | https://github.com/vitejs/vite.git |
| vitest | 5.1.2 | MIT | https://github.com/vitest-dev/vitest.git |
| zustand | 5.1.0 | MIT | https://github.com/pmndrs/zustand.git |

Rapier is distributed under Apache-2.0; its WASM is embedded by @dimforge/rapier3d-compat. GSAP uses its Standard no-charge license, not MIT; see https://gsap.com/standard-license/. Lucide icons are ISC. Other transitive libraries retain the notices included in their packages.

## Research and inspected skills

The repository metadata in docs/research-sources.json records the requested references and reported licenses. Repositories without a clear redistributable code license were treated as read-only references. No install scripts from third-party repositories were executed.

Inspected and used Three.js gameplay guidance: https://github.com/majidmanzarpour/threejs-game-skills (MIT). Copies of inspected guidance and references are under docs/skills with the original MIT notice. The project implementation was authored independently. Other skill repositories were inspected for availability and scope; they are not runtime dependencies.
