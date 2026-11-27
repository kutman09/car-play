import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { BufferGeometry, Float32BufferAttribute, Group } from "three";
import type { Car, Customization } from "../../types/game";

// Lofted body panels: z station, half-width, lower edge, upper crown.
function loft(stations: number[][]) {
  const verts: number[] = [],
    idx: number[] = [];
  for (const [z, w, b, t] of stations) {
    verts.push(
      -w * 0.83,
      b,
      z,
      -w,
      b + 0.13,
      z,
      -w * 0.93,
      t - 0.08,
      z,
      -w * 0.65,
      t,
      z,
      w * 0.65,
      t,
      z,
      w * 0.93,
      t - 0.08,
      z,
      w,
      b + 0.13,
      z,
      w * 0.83,
      b,
      z,
    );
  }
  for (let j = 0; j < stations.length - 1; j++)
    for (let i = 0; i < 8; i++) {
      const a = j * 8 + i,
        b = j * 8 + ((i + 1) % 8);
      idx.push(a, b, a + 8, b, b + 8, a + 8);
    }
  for (let i = 1; i < 7; i++) {
    idx.push(0, i + 1, i);
    const a = (stations.length - 1) * 8;
    idx.push(a, a + i, a + i + 1);
  }
  for (let i = 0; i < idx.length; i += 3) {
    const swap = idx[i];
    idx[i] = idx[i + 2];
    idx[i + 2] = swap;
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(verts, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
export function CarModel({
  car,
  custom,
  showroom = false,
  braking = false,
  boost = false,
  speed = 0,
  steer = 0,
}: {
  car: Car;
  custom?: Partial<Customization>;
  showroom?: boolean;
  braking?: boolean;
  boost?: boolean;
  speed?: number;
  steer?: number;
}) {
  const wheels = useRef<Group>(null);
  const root = useRef<Group>(null),
    exhaust = useRef<Group>(null);
  const shape = car.shape.toLowerCase();
  const hyper =
    shape.includes("hyper") ||
    shape.includes("super") ||
    ["wedge", "prototype", "electric"].includes(shape);
  const hatch = shape.includes("hatch");
  const sedan = shape.includes("sedan");
  const length = car.length / 2;
  const width = car.width / 2;
  const body = useMemo(
    () =>
      loft([
        [-length, width * 0.78, 0.05, 0.42],
        [-length * 0.82, width, 0.02, 0.61],
        [-length * 0.45, width, 0.02, 0.66],
        [length * 0.45, width, 0.02, hyper ? 0.45 : 0.64],
        [length * 0.82, width * 0.95, 0.07, 0.44],
        [length, width * 0.74, 0.13, 0.36],
      ]),
    [length, width, hyper],
  );
  const glass = useMemo(
    () =>
      loft([
        [-length * 0.49, width * 0.77, 0.57, 0.67],
        [
          -length * (hatch ? 0.39 : 0.26),
          width * 0.68,
          0.6,
          hyper ? 1.02 : 1.19,
        ],
        [
          length * (sedan ? 0.23 : 0.07),
          width * 0.66,
          0.59,
          hyper ? 1.05 : 1.2,
        ],
        [length * 0.48, width * 0.77, 0.48, 0.59],
      ]),
    [length, width, hatch, sedan, hyper],
  );
  const paint = custom?.color ?? car.color;
  const metallic =
    custom?.material === "matte"
      ? 0.08
      : custom?.material === "carbon"
        ? 0.5
        : 0.72;
  useFrame((_, dt) => {
    const data = root.current?.parent?.userData;
    const currentSpeed = data?.speed ?? speed,
      currentSteer = data?.steer ?? steer;
    if (wheels.current)
      for (const wheel of wheels.current.children) {
        wheel.children[0].rotation.x -= ((currentSpeed / 3.6) * dt) / 0.36;
        wheel.rotation.y = wheel.position.z > 0 ? currentSteer : 0;
      }
    if (exhaust.current) exhaust.current.visible = data?.boost ?? boost;
  });
  return (
    <group ref={root}>
      <mesh geometry={body} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={paint}
          metalness={metallic}
          roughness={custom?.material === "matte" ? 0.8 : 0.25}
          clearcoat={1}
          clearcoatRoughness={0.12}
        />
      </mesh>
      <mesh geometry={glass} castShadow>
        <meshPhysicalMaterial
          color="#18333e"
          metalness={0.2 + (custom?.tint ?? 0.65) * 0.7}
          roughness={0.08 + (custom?.tint ?? 0.65) * 0.15}
          clearcoat={1}
          envMapIntensity={2 - (custom?.tint ?? 0.65)}
        />
      </mesh>
      <mesh
        position={[-0.01, hyper ? 1.01 : 1.19, -length * 0.09]}
        scale={[width * 1.18, 0.045, length * 0.32]}
      >
        <boxGeometry />
        <meshStandardMaterial
          color={paint}
          metalness={metallic}
          roughness={0.25}
        />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh
            position={[side * width * 0.78, 0.84, -length * 0.17]}
            rotation={[0, 0, side * -0.13]}
            scale={[0.045, 0.63, 0.048]}
          >
            <boxGeometry />
            <meshStandardMaterial
              color={paint}
              metalness={0.7}
              roughness={0.3}
            />
          </mesh>
          <mesh
            position={[side * width * 1.03, 0.62, length * 0.25]}
            scale={[0.25, 0.12, 0.23]}
          >
            <boxGeometry />
            <meshStandardMaterial
              color={paint}
              metalness={0.7}
              roughness={0.2}
            />
          </mesh>
          <mesh
            position={[side * width * 0.58, 0.37, length + 0.012]}
            scale={[width * 0.54, 0.065, 0.035]}
          >
            <boxGeometry />
            <meshStandardMaterial
              color="#d9f9ff"
              emissive="#c5f3ff"
              emissiveIntensity={4}
            />
          </mesh>
          <mesh
            position={[side * width * 0.61, 0.47, -length - 0.01]}
            scale={[width * 0.57, 0.045, 0.025]}
          >
            <boxGeometry />
            <meshStandardMaterial
              color="#ff304b"
              emissive="#ff1538"
              emissiveIntensity={braking ? 6 : 2}
            />
          </mesh>
          <mesh
            position={[side * width * 0.99, 0.13, 0]}
            scale={[0.07, 0.11, length * 1.42]}
          >
            <boxGeometry />
            <meshStandardMaterial
              color={custom?.secondary ?? "#14191d"}
              metalness={0.7}
              roughness={0.3}
            />
          </mesh>
          <mesh
            position={[side * 0.56, 0.14, -length - 0.06]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <cylinderGeometry args={[0.095, 0.1, 0.18, 12]} />
            <meshStandardMaterial
              color="#69717a"
              metalness={1}
              roughness={0.2}
            />
          </mesh>
          <mesh
            position={[side * width * 0.94, 0.48, -0.25]}
            scale={[0.02, 0.025, 0.24]}
          >
            <boxGeometry />
            <meshStandardMaterial
              color="#87939e"
              metalness={1}
              roughness={0.1}
            />
          </mesh>
        </group>
      ))}
      <group ref={exhaust} visible={boost}>
        {[-1, 1].map((side) => (
          <mesh
            key={side}
            position={[side * 0.56, 0.14, -length - 0.75]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <coneGeometry args={[0.13, 1.3, 8]} />
            <meshBasicMaterial color="#00c8ff" transparent opacity={0.7} />
          </mesh>
        ))}
      </group>
      <mesh
        position={[0, 0.18, length + 0.02]}
        scale={[width * 1.4, 0.17, 0.06]}
      >
        <boxGeometry />
        <meshStandardMaterial color="#070a0d" roughness={0.65} />
      </mesh>
      <mesh
        position={[0, 0.07, length + 0.1]}
        scale={[width * 1.8, 0.045, 0.25]}
      >
        <boxGeometry />
        <meshStandardMaterial
          color="#151b20"
          metalness={0.6}
          roughness={0.35}
        />
      </mesh>
      <mesh
        position={[0, 0.17, -length - 0.01]}
        scale={[width * 1.5, 0.19, 0.05]}
      >
        <boxGeometry />
        <meshStandardMaterial color="#0b0d10" roughness={0.7} />
      </mesh>
      {Array.from({ length: 7 }, (_, i) => (
        <mesh
          key={i}
          position={[(i - 3) * 0.14, 0.12, -length - 0.07]}
          scale={[0.035, 0.18, 0.2]}
        >
          <boxGeometry />
          <meshStandardMaterial color="#171c20" />
        </mesh>
      ))}
      {custom?.stripes &&
        [-0.18, 0.18].map((x) => (
          <mesh
            key={x}
            position={[x, 0.509, length * 0.65]}
            rotation={[-0.08, 0, 0]}
            scale={[0.13, 0.01, length * 0.46]}
          >
            <boxGeometry />
            <meshStandardMaterial color={custom.secondary ?? "#d7ff00"} />
          </mesh>
        ))}
      {(custom?.spoiler ?? (hyper || car.class === "S")) && (
        <group position={[0, 0.76, -length * 0.83]}>
          {[-0.68, 0.68].map((x) => (
            <mesh key={x} position={[x, -0.09, 0]} scale={[0.045, 0.35, 0.07]}>
              <boxGeometry />
              <meshStandardMaterial color="#11171b" />
            </mesh>
          ))}
          <mesh rotation={[-0.1, 0, 0]} scale={[width * 2.06, 0.07, 0.37]}>
            <boxGeometry />
            <meshStandardMaterial
              color={custom?.secondary ?? "#111820"}
              metalness={0.5}
              roughness={0.3}
            />
          </mesh>
        </group>
      )}
      <group ref={wheels}>
        {[-1, 1].flatMap((side) =>
          [-1, 1].map((axle) => (
            <group
              key={`${side}${axle}`}
              position={[side * (width - 0.03), 0.02, axle * length * 0.62]}
            >
              <group>
                <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
                  <cylinderGeometry args={[0.37, 0.37, 0.28, 24]} />
                  <meshStandardMaterial color="#121416" roughness={0.88} />
                </mesh>
                <mesh
                  position={[side * 0.15, 0, 0]}
                  rotation={[0, Math.PI / 2, 0]}
                >
                  <torusGeometry args={[0.28, 0.026, 8, 24]} />
                  <meshStandardMaterial
                    color={custom?.rim ?? "#bbc4cb"}
                    metalness={0.95}
                    roughness={0.2}
                  />
                </mesh>
                <mesh
                  position={[side * 0.15, 0, 0]}
                  rotation={[0, 0, Math.PI / 2]}
                >
                  <cylinderGeometry args={[0.1, 0.1, 0.04, 12]} />
                  <meshStandardMaterial
                    color="#89949b"
                    metalness={1}
                    roughness={0.2}
                  />
                </mesh>
                {Array.from(
                  { length: custom?.rimStyle === 1 ? 8 : 5 },
                  (_, i) => (
                    <group
                      key={i}
                      rotation={[
                        (i * Math.PI * 2) / (custom?.rimStyle === 1 ? 8 : 5),
                        0,
                        0,
                      ]}
                    >
                      <mesh
                        position={[side * 0.155, 0.16, 0]}
                        scale={[0.035, 0.24, 0.043]}
                      >
                        <boxGeometry />
                        <meshStandardMaterial
                          color={custom?.rim ?? "#bac6cf"}
                          metalness={1}
                          roughness={0.2}
                        />
                      </mesh>
                    </group>
                  ),
                )}
              </group>
              <mesh
                position={[side * 0.12, 0.1, 0.13]}
                scale={[0.045, 0.16, 0.09]}
              >
                <boxGeometry />
                <meshStandardMaterial color="#d7ff00" />
              </mesh>
            </group>
          )),
        )}
      </group>
      {(showroom || custom?.neon) && (
        <pointLight
          position={[0, -0.18, 0]}
          color={custom?.neon ?? "#d7ff00"}
          intensity={showroom ? 1.5 : 1}
          distance={3}
        />
      )}
    </group>
  );
}
