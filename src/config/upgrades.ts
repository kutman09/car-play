import type { Car } from "../types/game";

export const upgradeCategories = [
  "Engine",
  "Turbo",
  "Transmission",
  "Brakes",
  "Suspension",
  "Tires",
  "Nitro",
  "Weight Reduction",
] as const;
export type UpgradeCategory = (typeof upgradeCategories)[number];
export const upgradeCost = (category: string, level: number): number => {
  const index = upgradeCategories.indexOf(category as UpgradeCategory);
  return index < 0 || level < 0 || level >= 3
    ? Infinity
    : (1500 + index * 250) * (level + 1);
};
export function getTunedCar(
  car: Car,
  upgrades: Record<string, number> = {},
): Car {
  const level = (key: string) => Math.max(0, Math.min(3, upgrades[key] ?? 0));
  const engine = level("Engine"),
    turbo = level("Turbo"),
    transmission = level("Transmission");
  return {
    ...car,
    power: car.power * (1 + engine * 0.1 + turbo * 0.08 + transmission * 0.045),
    maxSpeed: car.maxSpeed * (1 + turbo * 0.025 + transmission * 0.025),
    acceleration:
      car.acceleration /
      (1 + engine * 0.07 + turbo * 0.05 + transmission * 0.04),
    brake: car.brake * (1 + level("Brakes") * 0.17),
    grip: car.grip * (1 + level("Tires") * 0.085),
    suspension: car.suspension * (1 + level("Suspension") * 0.12),
    damping: car.damping * (1 + level("Suspension") * 0.08),
    nitro: car.nitro + level("Nitro") * 0.15,
    mass: car.mass * (1 - level("Weight Reduction") * 0.055),
  };
}
