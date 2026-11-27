import type { CareerEvent, RaceMode } from "../types/game";
import { tracks } from "./tracks";

const names = [
  "First ignition",
  "Find your line",
  "Midnight sprint",
  "Sideways society",
  "City champion",
  "Golden rush",
  "Dust and glory",
  "Desert outlaw",
  "Heatwave",
  "Sunset showdown",
  "Into the mist",
  "Hairpin hero",
  "Summit attack",
  "Mountain royalty",
  "Track day",
  "Apex predator",
  "Last car standing",
  "Future shock",
  "Neon horizon",
  "Velocity legend",
];
const modes: RaceMode[] = [
  "quick",
  "time-trial",
  "quick",
  "drift",
  "elimination",
];
export const careerEvents: CareerEvent[] = names.map((name, id) => {
  const track = tracks[Math.min(4, Math.floor(id / 4))];
  const mode = modes[id % modes.length];
  const target =
    mode === "drift"
      ? 1200 + id * 150
      : mode === "time-trial"
        ? 150 - Math.min(id * 2, 30)
        : id < 4
          ? 3
          : id < 12
            ? 2
            : 1;
  return {
    id,
    name,
    track: track.id,
    mode,
    laps: id < 10 ? 1 : 2,
    target,
    unlock: id,
    description:
      mode === "drift"
        ? `Score ${target.toLocaleString()} drift points`
        : mode === "time-trial"
          ? `Finish in ${target} seconds per lap`
          : `Finish in the top ${target}`,
  };
});
