import { useEffect, useMemo, useRef } from "react";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import { Instances, Instance, Text } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Color, InstancedMesh, Object3D } from "three";
import type { Track } from "../../types/game";
import type { BuiltTrack } from "./trackBuilder";
import { runtime } from "../core/runtime";
import { useGame } from "../../stores/game";
import { asphaltTexture } from "./materials";

function City({ built, track }: { built: BuiltTrack; track: Track }) {
  const buildings = useMemo(
    () =>
      Array.from({ length: 95 }, (_, i) => {
        const t = (i * 0.61803398875) % 1,
          p = built.curve.getPointAt(t),
          tan = built.curve.getTangentAt(t),
          side = i % 2 === 0 ? 1 : -1,
          d = track.width / 2 + 16 + (i % 7) * 10;
        return {
          x: p.x + tan.z * d * side,
          z: p.z - tan.x * d * side,
          w: 9 + (i % 5) * 3,
          h: 16 + ((i * 17) % 75),
          d: 10 + (i % 4) * 3,
        };
      }),
    [built, track],
  );
  return (
    <>
      <Instances limit={100} castShadow receiveShadow>
        <boxGeometry />
        <meshStandardMaterial color="#15232e" roughness={0.4} metalness={0.4} />
        {buildings.map((b, i) => (
          <Instance
            key={i}
            position={[b.x, b.h / 2, b.z]}
            scale={[b.w, b.h, b.d]}
          />
        ))}
      </Instances>
      <Instances limit={1600}>
        <boxGeometry />
        <meshStandardMaterial
          color={track.color}
          emissive={track.color}
          emissiveIntensity={1.2}
        />
        {buildings.flatMap((b, i) =>
          Array.from({ length: Math.floor(b.h / 5) }, (_, j) => (
            <Instance
              key={`${i}-${j}`}
              position={[b.x, b.h - j * 5 - 2, b.z - b.d / 2 - 0.02]}
              scale={[b.w * 0.8, 0.14, 0.035]}
            />
          )),
        )}
      </Instances>
      <Instances limit={300}>
        <boxGeometry />
        <meshStandardMaterial
          color="#4d6573"
          metalness={0.7}
          roughness={0.35}
        />
        {buildings.flatMap((b, i) =>
          [0, 1].map((j) => (
            <Instance
              key={`${i}-${j}`}
              position={[
                b.x + (j - 0.5) * b.w * 0.8,
                b.h / 2,
                b.z - b.d / 2 - 0.05,
              ]}
              scale={[0.18, b.h, 0.15]}
            />
          )),
        )}
      </Instances>
      {buildings
        .filter((_, i) => i % 9 === 0)
        .map((b, i) => (
          <mesh key={i} position={[b.x, b.h + 3, b.z]}>
            <cylinderGeometry args={[0.2, 0.3, 8, 4]} />
            <meshStandardMaterial
              color={track.color}
              emissive={track.color}
              emissiveIntensity={2}
            />
          </mesh>
        ))}
    </>
  );
}
function Nature({ built, track }: { built: BuiltTrack; track: Track }) {
  const desert = track.id === "desert-highway";
  const props = useMemo(
    () =>
      Array.from({ length: 120 }, (_, i) => {
        const p = built.curve.getPointAt((i * 0.618) % 1),
          t = built.curve.getTangentAt((i * 0.618) % 1),
          d = (track.width / 2 + 8 + (i % 13) * 5) * (i % 2 ? 1 : -1);
        return { x: p.x + t.z * d, z: p.z - t.x * d, s: 2 + (i % 5) * 1.5 };
      }),
    [built, track],
  );
  return (
    <>
      <Instances limit={130} castShadow>
        <coneGeometry args={[1, 2.8, desert ? 5 : 7]} />
        <meshStandardMaterial
          color={desert ? "#b75e38" : "#244943"}
          roughness={1}
        />
        {props.map((p, i) => (
          <Instance
            key={i}
            position={[p.x, p.s * 1.2, p.z]}
            scale={[p.s, p.s * (desert ? 1.1 : 1.7), p.s]}
            rotation={[0, i, 0]}
          />
        ))}
      </Instances>
      <Instances limit={100}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial
          color={desert ? "#d99963" : "#465854"}
          roughness={0.95}
        />
        {props
          .filter((_, i) => i % 2 === 0)
          .map((p, i) => (
            <Instance
              key={i}
              position={[p.x + 6, p.s * 0.35, p.z]}
              scale={[p.s * 1.3, p.s * 0.8, p.s]}
            />
          ))}
      </Instances>
      {Array.from({ length: 14 }, (_, i) => (
        <mesh
          key={i}
          position={[Math.sin(i * 2) * 480, 10, Math.cos(i * 2) * 480]}
          rotation={[0, i, 0]}
        >
          <coneGeometry args={[100 + (i % 3) * 30, 120 + (i % 4) * 40, 5]} />
          <meshStandardMaterial
            color={desert ? "#814d3c" : "#344d50"}
            roughness={1}
          />
        </mesh>
      ))}
    </>
  );
}
function Rain() {
  const ref = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    for (let i = 0; i < 160; i++) {
      dummy.position.set(
        runtime.player.x + ((i * 13) % 65) - 32,
        runtime.player.y + 18 - ((clock.elapsedTime * 18 + i * 1.3) % 22),
        runtime.player.z + ((i * 17) % 65) - 32,
      );
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, 160]}>
      <boxGeometry args={[0.016, 0.65, 0.016]} />
      <meshBasicMaterial color="#92c9e7" transparent opacity={0.4} />
    </instancedMesh>
  );
}
export function World({ track, built }: { track: Track; built: BuiltTrack }) {
  const asphalt = useMemo(asphaltTexture, []);
  const quality = useGame((s) => s.settings.quality),
    weather = useGame((s) => s.settings.weather);
  const barriers = useMemo(
    () =>
      Array.from({ length: 100 }, (_, i) => {
        const p = built.curve.getPointAt(i / 100),
          t = built.curve.getTangentAt(i / 100);
        return { p, t, yaw: Math.atan2(t.x, t.z) };
      }),
    [built],
  );
  useEffect(
    () => () => {
      for (const g of [
        built.road,
        built.left,
        built.right,
        built.lineLeft,
        built.lineRight,
      ])
        g.dispose();
      asphalt.dispose();
    },
    [built, asphalt],
  );
  const city = track.id === "night-city" || track.id === "cyber-district";
  const color = new Color(track.sky);
  return (
    <>
      <color attach="background" args={[color]} />
      <fog
        attach="fog"
        args={[
          track.sky,
          weather === "fog" ? 35 : 100,
          weather === "fog" ? 180 : 650,
        ]}
      />
      <hemisphereLight
        args={[city ? "#a4ccf4" : "#d9e8ec", track.ground, city ? 1.1 : 2.3]}
      />
      <directionalLight
        position={[80, 120, 40]}
        intensity={city ? 1 : 3}
        color={city ? "#8fb9ff" : "#ffe1bb"}
        castShadow={quality !== "low"}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-120}
        shadow-camera-right={120}
        shadow-camera-top={120}
        shadow-camera-bottom={-120}
        shadow-camera-far={350}
        shadow-bias={-0.001}
      />
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider
          args={[1200, 0.5, 1200]}
          position={[0, -0.5, 0]}
          friction={1}
        />
        {barriers.flatMap(({ p, t, yaw }, i) =>
          [-1, 1].map((side) => (
            <CuboidCollider
              key={`${i}${side}`}
              args={[0.3, 0.55, built.length / 200 + 0.35]}
              position={[
                p.x + t.z * (track.width / 2 + 1.5) * side,
                0.55,
                p.z - t.x * (track.width / 2 + 1.5) * side,
              ]}
              rotation={[0, yaw, 0]}
            />
          )),
        )}
      </RigidBody>
      <mesh
        receiveShadow
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.01, 0]}
      >
        <planeGeometry args={[2400, 2400]} />
        <meshStandardMaterial color={track.ground} roughness={0.94} />
      </mesh>
      <mesh geometry={built.road} receiveShadow>
        <meshStandardMaterial
          map={asphalt}
          color={city ? "#65737e" : "#7c8487"}
          metalness={weather === "rain" ? 0.55 : 0.18}
          roughness={weather === "rain" ? 0.24 : 0.8}
        />
      </mesh>
      {[built.left, built.right].map((geometry, i) => (
        <mesh key={i} geometry={geometry}>
          <meshStandardMaterial
            color={city ? "#1c4558" : "#eeece3"}
            roughness={0.65}
          />
        </mesh>
      ))}
      {[built.lineLeft, built.lineRight].map((geometry, i) => (
        <mesh key={i} geometry={geometry}>
          <meshStandardMaterial
            color={track.color}
            emissive={track.color}
            emissiveIntensity={city ? 1.1 : 0.1}
          />
        </mesh>
      ))}
      <Instances limit={210} castShadow>
        <boxGeometry />
        <meshStandardMaterial color="#4d6168" metalness={0.6} roughness={0.4} />
        {barriers.flatMap(({ p, t, yaw }, i) =>
          [-1, 1].map((side) => (
            <Instance
              key={`${i}-${side}`}
              position={[
                p.x + t.z * (track.width / 2 + 1.5) * side,
                0.55,
                p.z - t.x * (track.width / 2 + 1.5) * side,
              ]}
              rotation={[0, yaw, 0]}
              scale={[0.35, 0.7, built.length / 100 + 0.25]}
            />
          )),
        )}
      </Instances>
      <Instances limit={210}>
        <boxGeometry />
        <meshStandardMaterial
          color={track.color}
          emissive={track.color}
          emissiveIntensity={city ? 2 : 0.2}
        />
        {barriers.flatMap(({ p, t, yaw }, i) =>
          [-1, 1].map((side) => (
            <Instance
              key={`${i}-${side}`}
              position={[
                p.x + t.z * (track.width / 2 + 1.5) * side,
                0.95,
                p.z - t.x * (track.width / 2 + 1.5) * side,
              ]}
              rotation={[0, yaw, 0]}
              scale={[0.4, 0.055, (built.length / 100) * 0.92]}
            />
          )),
        )}
      </Instances>
      <Instances limit={80}>
        <boxGeometry />
        <meshStandardMaterial color="#c9d3d1" roughness={0.8} />
        {Array.from({ length: 80 }, (_, i) => {
          const p = built.curve.getPointAt(i / 80),
            t = built.curve.getTangentAt(i / 80);
          return (
            <Instance
              key={i}
              position={[p.x, 0.045, p.z]}
              rotation={[0, Math.atan2(t.x, t.z), 0]}
              scale={[0.15, 0.01, 2.5]}
            />
          );
        })}
      </Instances>
      {city ? (
        <City track={track} built={built} />
      ) : (
        <Nature track={track} built={built} />
      )}
      <Instances limit={80}>
        <cylinderGeometry args={[0.07, 0.12, 6, 6]} />
        <meshStandardMaterial color="#52626e" metalness={0.7} roughness={0.4} />
        {barriers
          .filter((_, i) => i % 4 === 0)
          .flatMap(({ p, t }, i) =>
            [-1, 1].map((side) => (
              <Instance
                key={`${i}${side}`}
                position={[
                  p.x + t.z * (track.width / 2 + 3) * side,
                  3,
                  p.z - t.x * (track.width / 2 + 3) * side,
                ]}
              />
            )),
          )}
      </Instances>
      <Instances limit={80}>
        <boxGeometry />
        <meshStandardMaterial
          color="#c9eafa"
          emissive="#a8def5"
          emissiveIntensity={city ? 2 : 0.2}
        />
        {barriers
          .filter((_, i) => i % 4 === 0)
          .flatMap(({ p, t, yaw }, i) =>
            [-1, 1].map((side) => (
              <Instance
                key={`${i}${side}`}
                position={[
                  p.x + t.z * (track.width / 2 + 2.5) * side,
                  6,
                  p.z - t.x * (track.width / 2 + 2.5) * side,
                ]}
                rotation={[0, yaw, 0]}
                scale={[1.8, 0.1, 0.6]}
              />
            )),
          )}
      </Instances>
      {[0.14, 0.38, 0.64, 0.85].map((value, i) => {
        const p = built.curve.getPointAt(value),
          t = built.curve.getTangentAt(value);
        return (
          <group
            key={i}
            position={[
              p.x + t.z * (track.width / 2 + 5),
              3,
              p.z - t.x * (track.width / 2 + 5),
            ]}
            rotation={[0, Math.atan2(t.x, t.z), 0]}
          >
            <mesh>
              <boxGeometry args={[5, 2, 0.15]} />
              <meshStandardMaterial color="#0a141c" />
            </mesh>
            <Text
              font="/fonts/Rajdhani-Bold.ttf"
              position={[0, 0.05, -0.1]}
              rotation={[0, Math.PI, 0]}
              fontSize={0.8}
              color={track.color}
            >
              « APEX
            </Text>
            <mesh position={[0, -1.5, 0]}>
              <boxGeometry args={[0.2, 3, 0.2]} />
              <meshStandardMaterial color="#667782" />
            </mesh>
          </group>
        );
      })}
      {track.id === "grand-circuit" &&
        Array.from({ length: 6 }, (_, i) => {
          const p = built.curve.getPointAt(0.15 + i * 0.1);
          return (
            <group key={i} position={[p.x + 35, 0, p.z]}>
              <mesh position={[0, 6, 0]} rotation={[0.2, 0, 0]}>
                <boxGeometry args={[25, 9, 12]} />
                <meshStandardMaterial color="#668189" />
              </mesh>
              <mesh position={[0, 12, 0]}>
                <boxGeometry args={[28, 0.3, 15]} />
                <meshStandardMaterial color="#d7ff00" />
              </mesh>
            </group>
          );
        })}
      {Array.from({ length: 16 }, (_, i) => {
        const p = built.curve.getPointAt(i / 16),
          t = built.curve.getTangentAt(i / 16),
          yaw = Math.atan2(t.x, t.z);
        return (
          <group key={i} position={[p.x, 0, p.z]} rotation={[0, yaw, 0]}>
            {[-1, 1].map((side) => (
              <mesh
                key={side}
                position={[side * (track.width / 2 - 1), 2.4, 0]}
              >
                <boxGeometry args={[0.18, 4.8, 0.18]} />
                <meshStandardMaterial
                  color={i === 0 ? "#d7ff00" : track.color}
                  emissive={i === 0 ? "#d7ff00" : track.color}
                  emissiveIntensity={1.8}
                />
              </mesh>
            ))}
            {i === 0 && (
              <>
                <mesh position={[0, 5.3, 0]}>
                  <boxGeometry args={[track.width, 1.2, 0.5]} />
                  <meshStandardMaterial color="#0b131b" />
                </mesh>
                <Text
                  font="/fonts/Rajdhani-Bold.ttf"
                  position={[0, 5.3, -0.28]}
                  rotation={[0, Math.PI, 0]}
                  fontSize={0.65}
                  color="#d7ff00"
                >
                  APEX VELOCITY / START
                </Text>
                <mesh position={[0, 0.055, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <planeGeometry args={[track.width, 1.1]} />
                  <meshStandardMaterial color="#eff3ee" />
                </mesh>
              </>
            )}
            {i % 2 === 0 && i !== 0 && (
              <mesh position={[0, 5.3, 0]}>
                <boxGeometry args={[track.width + 0.5, 0.1, 0.1]} />
                <meshStandardMaterial
                  color={track.color}
                  emissive={track.color}
                  emissiveIntensity={2}
                />
              </mesh>
            )}
          </group>
        );
      })}
      {weather === "rain" && <Rain />}
    </>
  );
}
