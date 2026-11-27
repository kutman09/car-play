import { beforeAll, describe, expect, it, vi } from "vitest";
import RAPIER from "@dimforge/rapier3d-compat";
import { createController } from "../src/game/physics/createController";
import { cars } from "../src/config/cars";
import { input } from "../src/game/input/InputManager";
beforeAll(async () => {
  await RAPIER.init();
  vi.stubGlobal("navigator", { getGamepads: () => [] });
});
function drive(steer: number, brake = false) {
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(200, 0.5, 200).setTranslation(0, -0.5, 0),
  );
  const body = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(0, 1, 0)
      .enabledRotations(false, true, false),
  );
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(0.94, 0.35, 2.15)
      .setMass(cars[0].mass)
      .setTranslation(0, 0.12, 0),
    body,
  );
  const vehicle = createController(world, body, cars[0]);
  for (let step = 0; step < 180; step++) {
    for (let i = 0; i < 4; i++) {
      vehicle.setWheelSteering(i, i < 2 && step > 90 ? steer : 0);
      vehicle.setWheelEngineForce(i, i < 2 && !(brake && step > 90) ? 2400 : 0);
      vehicle.setWheelBrake(i, brake && step > 90 ? 85 : 0);
    }
    vehicle.updateVehicle(
      1 / 60,
      undefined,
      undefined,
      (c) => c.parent()?.handle !== body.handle,
    );
    world.step();
  }
  const p = body.translation(),
    result = {
      x: p.x,
      z: p.z,
      speed: Math.hypot(body.linvel().x, body.linvel().z),
      height: p.y,
      mass: body.mass(),
    };
  world.free();
  return result;
}
describe("actual Rapier raycast driving", () => {
  it("supports a one-tonne chassis on four suspension rays and accelerates forward", () => {
    const car = drive(0);
    expect(car.z).toBeGreaterThan(12);
    expect(car.speed).toBeGreaterThan(8);
    expect(car.height).toBeGreaterThan(0.4);
    expect(car.height).toBeLessThan(0.8);
    expect(car.mass).toBeCloseTo(1160);
  });
  it("keyboard left and right steer to their corresponding sides", () => {
    input.clear();
    input.keys.add("KeyA");
    const left = drive(input.read().steer * 0.25);
    input.clear();
    input.keys.add("KeyD");
    const right = drive(input.read().steer * 0.25);
    input.clear();
    expect(left.x).toBeLessThan(-1);
    expect(right.x).toBeGreaterThan(1);
  });
  it("braking reduces physical body speed", () => {
    expect(drive(0, true).speed).toBeLessThan(drive(0).speed * 0.25);
  });
  it("simultaneous touch steering, gas and nitro combine; clear releases every input", () => {
    input.touch.add("KeyD");
    input.touch.add("KeyW");
    input.touch.add("ShiftLeft");
    expect(input.read()).toMatchObject({ throttle: 1, steer: 1, nitro: true });
    input.clear();
    expect(input.read()).toMatchObject({ throttle: 0, steer: 0, nitro: false });
  });
});
