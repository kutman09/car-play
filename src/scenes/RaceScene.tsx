import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Physics, useBeforePhysicsStep } from "@react-three/rapier";
import { PerspectiveCamera, Vector3 } from "three";
import { getCar, cars } from "../config/cars";
import { getTrack } from "../config/tracks";
import { careerEvents } from "../config/events";
import { useGame } from "../stores/game";
import { runtime, useSession } from "../game/core/runtime";
import { buildTrack } from "../game/tracks/trackBuilder";
import { World } from "../game/tracks/World";
import { Vehicle } from "../game/physics/Vehicle";
import { StudioEnvironment } from "./Showroom";
import { audio } from "../game/audio/audio";
import { DrivingEffects } from "../game/effects/DrivingEffects";
import { racePositions, eliminationLoser } from "../game/systems/rules";

function RaceDirector() {
  const tick = useRef(0);
  useBeforePhysicsStep(() => {
    const session = useSession.getState();
    if (session.screen === "COUNTDOWN") {
      runtime.countdown -= 1 / 60;
      const n = Math.ceil(runtime.countdown);
      if (n !== tick.current) {
        tick.current = n;
        audio.tone(
          n > 0 ? 380 : 760,
          0.13,
          0.08 * useGame.getState().settings.volume,
        );
      }
      if (runtime.countdown <= 0) useSession.setState({ screen: "RACING" });
    }
    if (session.screen === "RACING") {
      runtime.time += 1 / 60;
      const standings = [
        {
          id: "0",
          passed: Math.floor(runtime.progress * 16),
          segment: (runtime.progress * 16) % 1,
        },
        ...runtime.rivals.map((r, i) => ({
          id: String(i + 1),
          passed: Math.floor(r.progress * 16),
          segment: r.progress * 16 - Math.floor(r.progress * 16),
        })),
      ];
      const eliminated = new Set(runtime.eliminatedIds.map(String));
      runtime.position =
        racePositions(standings)
          .filter((r) => !eliminated.has(r.id))
          .findIndex((r) => r.id === "0") + 1;
      const mode = session.options.mode;
      const event =
        session.options.event === undefined
          ? undefined
          : careerEvents[session.options.event];
      if (mode === "Drift" && runtime.time >= 90)
        session.finish(runtime.drift >= (event?.target ?? 1200));
      if (
        mode === "Time Trial" &&
        runtime.time > (event?.target ?? 180) * session.options.laps
      )
        session.finish(false);
      if (mode === "Elimination") {
        const boundary = Math.floor(runtime.time / 30);
        if (boundary > runtime.lastElimination) {
          runtime.lastElimination = boundary;
          const loser = eliminationLoser(standings, eliminated);
          if (loser !== undefined) {
            runtime.eliminatedIds.push(Number(loser));
            if (loser === "0") {
              runtime.eliminated = true;
              session.finish(false);
            } else if (runtime.eliminatedIds.length === 4) session.finish(true);
          }
        }
      }
    }
  });
  return null;
}
function ChaseCamera() {
  const { camera, gl } = useThree();
  const data = useRef({
    pos: new Vector3(),
    look: new Vector3(),
    forward: new Vector3(),
    ready: false,
    frames: 0,
    time: 0,
  });
  useFrame((_, dt) => {
    const d = data.current,
      p = runtime.player,
      yaw = p.yaw;
    d.forward.set(Math.sin(yaw), 0, Math.cos(yaw));
    const mode = runtime.camera % 5;
    const distance = [9, 6, -1.6, 12, 1][mode],
      height = [3.8, 2.2, 1.1, 5.5, 30][mode];
    d.pos.set(
      p.x - d.forward.x * distance,
      p.y + height,
      p.z - d.forward.z * distance,
    );
    if (mode === 3) {
      d.pos.x += d.forward.z * 6;
      d.pos.z -= d.forward.x * 6;
    }
    if (!d.ready) {
      camera.position.copy(d.pos);
      d.ready = true;
    } else
      camera.position.lerp(d.pos, 1 - Math.exp(-dt * (mode === 2 ? 24 : 6)));
    if (useGame.getState().settings.shake && runtime.impact > 0) {
      camera.position.x += Math.sin(runtime.time * 57) * runtime.impact * 0.25;
      camera.position.y += Math.sin(runtime.time * 43) * runtime.impact * 0.12;
    }
    runtime.impact = Math.max(0, runtime.impact - dt * 1.5);
    d.look.set(
      p.x + d.forward.x * (mode === 4 ? 1 : 8),
      p.y + 0.5,
      p.z + d.forward.z * (mode === 4 ? 1 : 8),
    );
    camera.lookAt(d.look);
    const cam = camera as PerspectiveCamera;
    const fov =
      58 + Math.min(14, runtime.speed * 0.065) + (runtime.activeBoost ? 8 : 0);
    cam.fov += (fov - cam.fov) * Math.min(1, dt * 4);
    cam.updateProjectionMatrix();
    d.frames++;
    d.time += dt;
    if (d.time > 1) {
      runtime.fps = d.frames / d.time;
      runtime.drawCalls = gl.info.render.calls;
      runtime.triangles = gl.info.render.triangles;
      d.frames = 0;
      d.time = 0;
    }
  });
  return null;
}
export default function RaceScene() {
  const options = useSession((s) => s.options),
    screen = useSession((s) => s.screen),
    raceId = useSession((s) => s.raceId);
  const carId = useGame((s) => s.profile.selected),
    car = getCar(carId),
    track = getTrack(options.track);
  const built = useMemo(() => buildTrack(track), [track]);
  const solo = ["Time Trial", "Drift", "Free Drive"].includes(options.mode);
  return (
    <>
      <StudioEnvironment />
      <Physics
        key={raceId}
        timeStep={1 / 60}
        interpolate
        paused={screen === "PAUSED" || screen === "RESULTS"}
        gravity={[0, -9.81, 0]}
      >
        <World track={track} built={built} />
        <Vehicle car={car} built={built} />
        {!solo &&
          [1, 2, 3, 4].map((i) => (
            <Vehicle key={i} car={cars[i % 3]} built={built} index={i} />
          ))}
        <RaceDirector />
      </Physics>
      <ChaseCamera key={`camera-${raceId}`} />
      <DrivingEffects key={`effects-${raceId}`} />
    </>
  );
}
