import type { World, RigidBody } from "@dimforge/rapier3d-compat";
import type { Car } from "../../types/game";
/** A +Z-forward, +Y-up four-wheel vehicle; positive steering turns toward +X. */
export function createController(world: World, body: RigidBody, car: Car) {
  const controller = world.createVehicleController(body);
  controller.indexUpAxis = 1;
  controller.setIndexForwardAxis = 2;
  for (const z of [1.4, -1.4])
    for (const x of [-0.89, 0.89]) {
      controller.addWheel(
        { x, y: 0.12, z },
        { x: 0, y: -1, z: 0 },
        { x: -1, y: 0, z: 0 },
        0.36,
        0.37,
      );
      const i = controller.numWheels() - 1;
      controller.setWheelSuspensionStiffness(i, car.suspension);
      controller.setWheelSuspensionCompression(i, car.damping);
      controller.setWheelSuspensionRelaxation(i, car.damping * 1.18);
      controller.setWheelMaxSuspensionForce(i, 25000);
      controller.setWheelMaxSuspensionTravel(i, 0.25);
      controller.setWheelFrictionSlip(i, 2.6 * car.grip);
      controller.setWheelSideFrictionStiffness(i, 1.6);
    }
  return controller;
}
