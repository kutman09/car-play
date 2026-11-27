import { Suspense, lazy } from "react";
import { Canvas } from "@react-three/fiber";
import {
  EffectComposer,
  Bloom,
  Vignette,
  ToneMapping,
} from "@react-three/postprocessing";
import { ACESFilmicToneMapping } from "three";
import { Showroom } from "./Showroom";
import { useGame } from "../stores/game";
import { useSession } from "../game/core/runtime";
import { getCar } from "../config/cars";
const RaceScene = lazy(() => import("./RaceScene"));
export function GameCanvas({ preview }: { preview: string }) {
  const screen = useSession((s) => s.screen),
    settings = useGame((s) => s.settings),
    custom = useGame((s) => s.profile.custom[preview]);
  const racing = ["COUNTDOWN", "RACING", "PAUSED", "RESULTS"].includes(screen);
  const low = settings.quality === "low",
    dpr = low
      ? 1
      : settings.quality === "ultra"
        ? Math.min(devicePixelRatio, 2)
        : Math.min(devicePixelRatio, 1.5);
  return (
    <div className={`game-canvas ${racing ? "in-race" : ""}`}>
      <Canvas
        shadows={!low}
        dpr={dpr}
        camera={{ position: [8, 3.4, 10.5], fov: 40, near: 0.1, far: 1500 }}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: ACESFilmicToneMapping,
        }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
            window.dispatchEvent(new CustomEvent("apex-context-lost"));
          });
        }}
      >
        <Suspense fallback={null}>
          {racing ? (
            <RaceScene />
          ) : (
            <Showroom
              car={getCar(preview)}
              custom={custom}
              interactive={[
                "GARAGE",
                "CUSTOMIZATION",
                "CAR_SELECTION",
              ].includes(screen)}
            />
          )}
        </Suspense>
        {!low && (
          <EffectComposer multisampling={0}>
            <Bloom intensity={0.35} luminanceThreshold={1.2} mipmapBlur />
            <ToneMapping />
            <Vignette darkness={0.35} offset={0.2} />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
}
