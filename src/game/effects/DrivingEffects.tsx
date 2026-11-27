import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { InstancedMesh, Object3D } from "three";
import { runtime, useSession } from "../core/runtime";
export function DrivingEffects() {
  const smoke = useRef<InstancedMesh>(null),
    marks = useRef<InstancedMesh>(null);
  const data = useMemo(
    () => ({
      dummy: new Object3D(),
      particles: Array.from({ length: 60 }, () => ({
        x: 0,
        y: -100,
        z: 0,
        life: 0,
      })),
      skids: Array.from({ length: 100 }, () => ({ x: 0, z: 0, yaw: 0 })),
      cursor: 0,
      skidCursor: 0,
      time: 0,
    }),
    [],
  );
  useFrame((_, delta) => {
    const active = useSession.getState().screen === "RACING",
      dt = Math.min(delta, 0.1);
    if (!active) return;
    const drift = runtime.combo > 1.06 && runtime.speed > 25;
    data.time += dt;
    if (drift && data.time > 0.045) {
      data.time = 0;
      const p = runtime.player,
        yaw = p.yaw;
      for (const side of [-1, 1]) {
        const v = data.particles[data.cursor++ % 60];
        v.x = p.x - Math.sin(yaw) * 1.5 + Math.cos(yaw) * side * 0.9;
        v.z = p.z - Math.cos(yaw) * 1.5 - Math.sin(yaw) * side * 0.9;
        v.y = 0.3;
        v.life = 1;
        const s = data.skids[data.skidCursor++ % 100];
        s.x = v.x;
        s.z = v.z;
        s.yaw = yaw;
      }
    }
    if (smoke.current) {
      data.particles.forEach((p, i) => {
        p.life = Math.max(0, p.life - dt * 0.55);
        p.y += dt * 0.7;
        data.dummy.position.set(p.x, p.life > 0 ? p.y : -100, p.z);
        data.dummy.rotation.set(0, 0, 0);
        data.dummy.scale.setScalar((1 - p.life) * 1.2 + 0.15);
        data.dummy.updateMatrix();
        smoke.current!.setMatrixAt(i, data.dummy.matrix);
      });
      smoke.current.instanceMatrix.needsUpdate = true;
    }
    if (marks.current) {
      data.skids.forEach((p, i) => {
        data.dummy.position.set(p.x, p.x === 0 ? -100 : 0.065, p.z);
        data.dummy.rotation.set(0, p.yaw, 0);
        data.dummy.scale.set(0.23, 0.008, 0.8);
        data.dummy.updateMatrix();
        marks.current!.setMatrixAt(i, data.dummy.matrix);
      });
      marks.current.instanceMatrix.needsUpdate = true;
    }
  });
  return (
    <>
      <instancedMesh
        ref={smoke}
        args={[undefined, undefined, 60]}
        frustumCulled={false}
      >
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial
          color="#c0cbd1"
          transparent
          opacity={0.14}
          depthWrite={false}
        />
      </instancedMesh>
      <instancedMesh
        ref={marks}
        args={[undefined, undefined, 100]}
        frustumCulled={false}
      >
        <boxGeometry />
        <meshStandardMaterial
          color="#0b1015"
          transparent
          opacity={0.5}
          depthWrite={false}
        />
      </instancedMesh>
    </>
  );
}
