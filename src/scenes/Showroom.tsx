import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Lightformer,
  MeshReflectorMaterial,
  OrbitControls,
} from "@react-three/drei";
import { Group } from "three";
import { CarModel } from "../game/vehicles/CarModel";
import type { Car, Customization } from "../types/game";

export function StudioEnvironment() {
  return (
    <Environment resolution={128} frames={1}>
      <Lightformer
        intensity={5}
        position={[0, 6, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[12, 2, 1]}
        color="white"
      />
      <Lightformer
        intensity={3}
        position={[-5, 2, 2]}
        rotation={[0, Math.PI / 2, 0]}
        scale={[8, 3, 1]}
        color="#79c7ec"
      />
      <Lightformer
        intensity={4}
        position={[5, 4, -3]}
        rotation={[0, -Math.PI / 2, 0]}
        scale={[10, 2, 1]}
        color="#e8ffb3"
      />
    </Environment>
  );
}
export function Showroom({
  car,
  custom,
  interactive,
}: {
  car: Car;
  custom?: Partial<Customization>;
  interactive: boolean;
}) {
  const carGroup = useRef<Group>(null);
  useFrame(({ clock, camera }) => {
    if (!interactive) {
      if (carGroup.current)
        carGroup.current.rotation.y =
          -0.45 + Math.sin(clock.elapsedTime * 0.09) * 0.12;
      camera.position.set(8, 3.4, 10.5);
      camera.lookAt(-1.5, 0.5, 0);
    }
  });
  return (
    <>
      <color attach="background" args={["#0b1016"]} />
      <fog attach="fog" args={["#0b1016", 12, 55]} />
      <StudioEnvironment />
      <ambientLight intensity={0.45} />
      <directionalLight
        position={[4, 8, 5]}
        intensity={2.5}
        color="#c9e5fa"
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <spotLight
        position={[-3, 7, 2]}
        angle={0.7}
        penumbra={1}
        intensity={70}
        color="#d7ff00"
      />
      <pointLight
        position={[5, 2, -4]}
        intensity={25}
        color="#00c8ff"
        distance={13}
      />
      <group
        position={[1.8, 0.65, 0.6]}
        ref={carGroup}
        rotation={[0, -0.45, 0]}
      >
        <CarModel car={car} custom={custom} showroom />
      </group>
      <mesh position={[1.8, 0.12, 0.6]} receiveShadow>
        <cylinderGeometry args={[4.2, 4.35, 0.22, 96]} />
        <meshStandardMaterial color="#171e23" metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[1.8, 0.245, 0.6]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[4.12, 4.15, 96]} />
        <meshBasicMaterial color="#d7ff00" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.015, 0]}>
        <planeGeometry args={[180, 180]} />
        <MeshReflectorMaterial
          resolution={256}
          blur={[180, 80]}
          mixBlur={1}
          mixStrength={8}
          roughness={0.65}
          metalness={0.4}
          color="#20272c"
          mirror={0.4}
          depthScale={0.3}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
        />
      </mesh>
      <ContactShadows
        position={[1.8, 0.25, 0.6]}
        opacity={0.7}
        scale={12}
        blur={2}
        far={4}
        resolution={256}
        frames={1}
      />
      {[-12, -6, 0, 6, 12, 18].map((z, i) => (
        <group key={z} position={[0, 0, -9 - z]}>
          <mesh position={[0, 6, 0]}>
            <boxGeometry args={[24, 0.22, 0.35]} />
            <meshStandardMaterial
              color="#253039"
              metalness={0.8}
              roughness={0.3}
            />
          </mesh>
          {[-1, 1].map((side) => (
            <group key={side}>
              <mesh position={[side * 11, 3, 0]} rotation={[0, 0, side * 0.12]}>
                <boxGeometry args={[0.35, 6, 0.45]} />
                <meshStandardMaterial
                  color="#28343d"
                  metalness={0.5}
                  roughness={0.4}
                />
              </mesh>
              <mesh
                position={[side * 9.2, 5.85, 0]}
                rotation={[0, 0, side * -0.16]}
              >
                <boxGeometry args={[3, 0.035, 0.1]} />
                <meshStandardMaterial
                  color={i % 2 ? "#85b9ce" : "#d7ff00"}
                  emissive={i % 2 ? "#85b9ce" : "#d7ff00"}
                  emissiveIntensity={3}
                />
              </mesh>
            </group>
          ))}
        </group>
      ))}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * 7, 0.01, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[0.045, 100]} />
          <meshBasicMaterial color="#41515c" />
        </mesh>
      ))}
      <mesh position={[0, 3, -11]}>
        <boxGeometry args={[23, 6, 0.25]} />
        <meshStandardMaterial color="#121b23" metalness={0.5} roughness={0.7} />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i} position={[i * 1.7 - 9.2, 3, -10.8]}>
          <boxGeometry args={[0.045, 5, 0.05]} />
          <meshStandardMaterial color="#3d525f" />
        </mesh>
      ))}
      <mesh position={[0, 5.3, -10.6]}>
        <boxGeometry args={[18, 0.035, 0.05]} />
        <meshStandardMaterial
          color="#d7ff00"
          emissive="#d7ff00"
          emissiveIntensity={3}
        />
      </mesh>
      {interactive && (
        <OrbitControls
          makeDefault
          target={[1.8, 1, 0.6]}
          minDistance={4}
          maxDistance={13}
          maxPolarAngle={Math.PI / 2 - 0.05}
          enablePan={false}
        />
      )}
    </>
  );
}
