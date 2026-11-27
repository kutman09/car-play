import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  CuboidCollider,
  RigidBody,
  useBeforePhysicsStep,
  useRapier,
} from "@react-three/rapier";
import type { RapierRigidBody } from "@react-three/rapier";
import type { DynamicRayCastVehicleController } from "@dimforge/rapier3d-compat";
import { Group, Quaternion, Vector3 } from "three";
import { CarModel } from "../vehicles/CarModel";
import { input } from "../input/InputManager";
import type { Intent } from "../input/InputManager";
import { runtime, useSession } from "../core/runtime";
import { useGame } from "../../stores/game";
import { getTunedCar } from "../../config/upgrades";
import type { Car } from "../../types/game";
import { nearestPoint } from "../tracks/trackBuilder";
import type { BuiltTrack } from "../tracks/trackBuilder";
import { audio } from "../audio/audio";
import { careerEvents } from "../../config/events";
import { createController } from "./createController";
import {
  initialProgress,
  passCheckpoint,
  initialDrift,
  driftStep,
  nitroStep,
} from "../systems/rules";

export function Vehicle({
  car,
  built,
  index = 0,
}: {
  car: Car;
  built: BuiltTrack;
  index?: number;
}) {
  const body = useRef<RapierRigidBody>(null),
    model = useRef<Group>(null),
    controller = useRef<DynamicRayCastVehicleController | null>(null);
  const checkpointRule = useRef(initialProgress(16)),
    driftRule = useRef(initialDrift());
  const { world } = useRapier();
  const state = useRef({
    steer: 0,
    reset: -1,
    lastProgress: 0,
    lap: index > 0 ? -1 : 0,
    nextGate: index > 0 ? 0 : 1,
    lastGate: index > 0 ? 15 : 0,
    stuck: 0,
    lastX: 0,
    lastZ: 0,
    eliminated: false,
  });
  const scratch = useRef({
    forward: new Vector3(),
    side: new Vector3(),
    q: new Quaternion(),
    target: new Vector3(),
    gateT: new Vector3(),
  });
  const profile = useGame((s) => s.profile),
    custom = profile.custom[car.id];
  const tuned = useMemo(
    () => getTunedCar(car, index === 0 ? (profile.upgrades[car.id] ?? {}) : {}),
    [car, index, profile.upgrades],
  );
  const startPoint = built.points[0],
    startTangent = built.tangents[0];
  const spawnIndex = (built.points.length - index * 3) % built.points.length;
  const spawn = built.points[spawnIndex],
    spawnT = built.tangents[spawnIndex];
  const lane = index === 0 ? 2.3 : index % 2 === 0 ? 2.8 : -2.8;
  useEffect(() => {
    if (!body.current) return;
    const c = createController(world, body.current, tuned);
    controller.current = c;
    return () => {
      controller.current = null;
      world.removeVehicleController(c);
    };
  }, [world, tuned]);
  useBeforePhysicsStep(() => {
    const rb = body.current,
      c = controller.current;
    if (!rb || !c) return;
    const session = useSession.getState(),
      active = session.screen === "RACING";
    const s = state.current,
      dt = 1 / 60;
    s.eliminated = runtime.eliminatedIds.includes(index);
    const p = rb.translation(),
      v = rb.linvel(),
      q = rb.rotation();
    const { forward, side } = scratch.current;
    forward.set(0, 0, 1).applyQuaternion(q);
    side.set(1, 0, 0).applyQuaternion(q);
    const signed = v.x * forward.x + v.z * forward.z,
      speed = Math.hypot(v.x, v.z) * 3.6;
    const near = nearestPoint(built, p.x, p.z);
    if (index === 0 && !active)
      runtime.player = {
        x: p.x,
        y: p.y,
        z: p.z,
        yaw: Math.atan2(forward.x, forward.z),
      };
    let intent: Intent = {
      throttle: 0,
      brake: 0,
      steer: 0,
      handbrake: false,
      nitro: false,
    };
    if (active) {
      if (index === 0) intent = input.read();
      else if (!s.eliminated) {
        const look = Math.max(6, Math.floor(speed * 0.14));
        const ti = (near.index + look) % built.points.length;
        const target = built.points[ti];
        const tangent = built.tangents[ti];
        const offset = Math.sin(index * 4.2 + session.options.difficulty) * 1.5;
        const dx = target.x + tangent.z * offset - p.x,
          dz = target.z - tangent.x * offset - p.z;
        const error = Math.atan2(
          forward.z * dx - forward.x * dz,
          forward.x * dx + forward.z * dz,
        );
        const turn = Math.abs(built.tangents[near.index].dot(tangent));
        const desired =
          (turn < 0.9 ? 48 : turn < 0.98 ? 67 : 100) +
          session.options.difficulty * 12 +
          index * 1.5;
        intent = {
          throttle: speed < desired ? 1 : 0.12,
          brake: speed > desired + 8 ? 0.45 : 0,
          steer: Math.max(-1, Math.min(1, error * 1.8)),
          handbrake: false,
          nitro: turn > 0.998 && speed > 65 && index % 2 === 0,
        };
      }
    }
    const boost =
      active &&
      intent.nitro &&
      (index > 0 || runtime.nitro > 1) &&
      intent.throttle > 0.1;
    const maxSteer = 0.48 / (1 + speed / 85);
    const targetSteer =
      intent.steer *
      maxSteer *
      (index === 0 ? useGame.getState().settings.sensitivity : 1);
    s.steer += (targetSteer - s.steer) * 0.14;
    const reverse = intent.brake > 0 && signed < 1.2;
    const engine = active
      ? reverse
        ? -intent.brake * 0.48
        : intent.throttle
      : 0;
    const driven = car.drive === "AWD" ? 4 : 2;
    // Force is in newtons. Drag and engine roll-off produce a physical top speed.
    const force = car.mass * (27.78 / tuned.acceleration) * 1.2;
    const driveForce =
      (force *
        engine *
        (boost ? 1 + tuned.nitro : 1) *
        Math.max(
          0,
          Math.min(
            1,
            (tuned.maxSpeed * (boost ? 1.15 : 1) - Math.max(0, signed) * 3.6) /
              12,
          ),
        ) *
        (near.distance > 12 ? 0.5 : 1)) /
      driven;
    for (let i = 0; i < 4; i++) {
      const front = i < 2;
      const powered =
        car.drive === "AWD" || (car.drive === "FWD" ? front : !front);
      c.setWheelSteering(i, front ? s.steer : 0);
      c.setWheelEngineForce(i, powered ? driveForce : 0);
      c.setWheelBrake(
        i,
        !active || s.eliminated
          ? 35
          : (reverse ? 0 : intent.brake * tuned.brake) +
              (intent.handbrake && !front ? 70 : 0),
      );
      c.setWheelFrictionSlip(
        i,
        (intent.handbrake && !front ? 0.7 : 2.6) *
          tuned.grip *
          (useGame.getState().settings.weather === "rain" ? 0.78 : 1),
      );
      c.setWheelSideFrictionStiffness(
        i,
        intent.handbrake && !front ? 0.35 : 1.6,
      );
    }
    rb.resetForces(true);
    rb.addForce(
      {
        x: -v.x * (15 + speed * 0.25),
        y: -Math.min(8000, speed * speed * 0.12),
        z: -v.z * (15 + speed * 0.25),
      },
      true,
    );
    c.updateVehicle(
      dt,
      undefined,
      undefined,
      (col) => col.parent()?.handle !== rb.handle,
    );
    if (active) {
      const gateCount = 16;
      const nextP = built.curve.getPointAt(
        s.nextGate / gateCount,
        scratch.current.target,
      );
      const nextT = built.curve.getTangentAt(
        s.nextGate / gateCount,
        scratch.current.gateT,
      );
      if (
        Math.hypot(p.x - nextP.x, p.z - nextP.z) < 14 &&
        (p.x - nextP.x) * nextT.x + (p.z - nextP.z) * nextT.z >= 0
      ) {
        s.lastGate = s.nextGate;
        s.nextGate = (s.nextGate + 1) % gateCount;
        if (index === 0) {
          checkpointRule.current = passCheckpoint(
            checkpointRule.current,
            s.lastGate,
            16,
            ["Free Drive", "Drift", "Elimination"].includes(
              session.options.mode,
            )
              ? 1000000
              : session.options.laps,
          );
          runtime.checkpoint = checkpointRule.current.next;
          runtime.nitro = Math.min(100, runtime.nitro + 4);
        }
        if (s.lastGate === 0) {
          s.lap++;
          if (index === 0) {
            const lapTime = runtime.time - runtime.lapStart;
            runtime.bestLap =
              runtime.bestLap === 0
                ? lapTime
                : Math.min(runtime.bestLap, lapTime);
            runtime.lapStart = runtime.time;
            runtime.lap = checkpointRule.current.lap;
            if (
              !["Free Drive", "Drift", "Elimination"].includes(
                session.options.mode,
              ) &&
              checkpointRule.current.finished
            ) {
              const event =
                session.options.event === undefined
                  ? undefined
                  : careerEvents[session.options.event];
              session.finish(
                event
                  ? event.mode === "time-trial"
                    ? runtime.time <= event.target * event.laps
                    : runtime.position <= event.target
                  : true,
              );
            }
          }
        }
      }
      const progress =
        s.lap +
        s.lastGate / 16 +
        Math.max(0, Math.min(1 / 16, near.progress - s.lastGate / 16));
      if (index === 0) {
        runtime.progress = progress;
        runtime.speed = speed;
        runtime.maxSpeed = Math.max(runtime.maxSpeed, speed);
        runtime.distance += Math.hypot(v.x, v.z) * dt;
        runtime.nitro = nitroStep(runtime.nitro, boost, dt, runtime.combo > 1);
        runtime.activeBoost = boost;
        runtime.player = {
          x: p.x,
          y: p.y,
          z: p.z,
          yaw: Math.atan2(forward.x, forward.z),
        };
        runtime.wrongWay =
          forward.dot(built.tangents[near.index]) < -0.35 && speed > 12;
        const lateral = Math.abs(v.x * side.x + v.z * side.z);
        const angle = (Math.atan2(lateral, Math.abs(signed)) * 180) / Math.PI;
        driftRule.current = driftStep(
          driftRule.current,
          speed,
          (angle * Math.PI) / 180,
          dt,
          false,
          [0, 1, 2, 3].some((i) => c.wheelIsInContact(i)),
        );
        runtime.combo = driftRule.current.combo;
        runtime.drift = driftRule.current.score;
        audio.update(
          speed,
          intent.throttle,
          useGame.getState().settings.volume *
            useGame.getState().settings.engineVolume,
          true,
          boost,
          car.engineTone,
        );
      } else {
        runtime.rivals[index - 1] = {
          x: p.x,
          z: p.z,
          progress,
          name:
            ["KAI", "NOVA", "REX", "JUNO", "ASH", "JET"][index - 1] ?? "ACE",
        };
      }
      s.stuck = speed < 3 ? s.stuck + dt : 0;
    }
    const needsReset =
      index === 0
        ? runtime.reset !== s.reset
        : p.y < -0.5 || s.stuck > 5 || near.distance > 28;
    if (needsReset) {
      s.reset = runtime.reset;
      s.stuck = 0;
      const t = s.lastGate / 16;
      const point = s.lastGate ? built.curve.getPointAt(t) : startPoint;
      const tangent = s.lastGate ? built.curve.getTangentAt(t) : startTangent;
      scratch.current.q.setFromAxisAngle(
        { x: 0, y: 1, z: 0 } as Vector3,
        Math.atan2(tangent.x, tangent.z),
      );
      rb.setTranslation(
        { x: point.x + tangent.z * lane, y: 1, z: point.z - tangent.x * lane },
        true,
      );
      rb.setRotation(scratch.current.q, true);
      rb.setLinvel({ x: 0, y: 0, z: 0 }, true);
      rb.setAngvel({ x: 0, y: 0, z: 0 }, true);
    }
    s.lastProgress = near.progress;
  });
  useFrame(() => {
    if (model.current) {
      const s = state.current;
      model.current.userData.speed = index === 0 ? runtime.speed : 60;
      model.current.userData.steer = s.steer;
      model.current.userData.boost = index === 0 && runtime.activeBoost;
      model.current.rotation.z =
        -s.steer * (index === 0 ? runtime.speed : 30) * 0.0007;
    }
  });
  return (
    <RigidBody
      ref={body}
      position={[spawn.x + spawnT.z * lane, 1, spawn.z - spawnT.x * lane]}
      rotation={[0, Math.atan2(spawnT.x, spawnT.z), 0]}
      colliders={false}
      mass={tuned.mass}
      linearDamping={0.008}
      angularDamping={2}
      enabledRotations={[false, true, false]}
      ccd
      canSleep={false}
      onCollisionEnter={() => {
        if (index === 0) {
          runtime.combo = 1;
          driftRule.current = {
            ...driftRule.current,
            combo: 1,
            chain: 0,
            idle: 0,
          };
          if (runtime.speed > 15) runtime.impact = 0.65;
          audio.tone(65, 0.15, 0.03 * useGame.getState().settings.volume);
        }
      }}
    >
      <CuboidCollider
        args={[0.94, 0.35, 2.15]}
        position={[0, 0.12, 0]}
        mass={tuned.mass}
        friction={0.35}
      />
      <group ref={model} position={[0, -0.12, 0]}>
        <CarModel
          car={car}
          custom={index === 0 ? custom : undefined}
          boost={index === 0 && runtime.activeBoost}
          speed={index === 0 ? runtime.speed : 45}
        />
      </group>
    </RigidBody>
  );
}
