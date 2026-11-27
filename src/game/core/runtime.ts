import { create } from "zustand";
export type Screen =
  | "MAIN_MENU"
  | "CAR_SELECTION"
  | "TRACK_SELECTION"
  | "GARAGE"
  | "CUSTOMIZATION"
  | "CAREER"
  | "LEADERBOARD"
  | "SETTINGS"
  | "COUNTDOWN"
  | "RACING"
  | "PAUSED"
  | "RESULTS";
export type Mode =
  | "Quick Race"
  | "Time Trial"
  | "Drift"
  | "Free Drive"
  | "Elimination"
  | "Career";
export type RaceOptions = {
  track: string;
  mode: Mode;
  laps: number;
  difficulty: number;
  event?: number;
};
export const runtime = {
  speed: 0,
  nitro: 100,
  drift: 0,
  combo: 1,
  time: 0,
  lap: 1,
  position: 1,
  countdown: 3,
  checkpoint: 1,
  bestLap: 0,
  lapStart: 0,
  distance: 0,
  maxSpeed: 0,
  wrongWay: false,
  activeBoost: false,
  camera: 0,
  reset: 0,
  player: { x: 0, y: 1, z: 0, yaw: 0 },
  rivals: [] as { x: number; z: number; progress: number; name: string }[],
  progress: 0,
  finished: false,
  eliminated: false,
  eliminatedIds: [] as number[],
  lastElimination: 0,
  fps: 0,
  drawCalls: 0,
  triangles: 0,
  impact: 0,
};
type Session = {
  screen: Screen;
  previous: Screen;
  options: RaceOptions;
  raceId: string;
  result: null | { position: number; time: number; success: boolean };
  navigate: (screen: Screen) => void;
  start: (options?: Partial<RaceOptions>) => void;
  pause: () => void;
  resume: () => void;
  finish: (success?: boolean) => void;
};
const menuStates: Screen[] = [
  "MAIN_MENU",
  "CAR_SELECTION",
  "TRACK_SELECTION",
  "GARAGE",
  "CUSTOMIZATION",
  "CAREER",
  "LEADERBOARD",
  "SETTINGS",
  "RESULTS",
];
export const useSession = create<Session>((set, get) => ({
  screen: "MAIN_MENU",
  previous: "MAIN_MENU",
  options: { track: "night-city", mode: "Quick Race", laps: 3, difficulty: 1 },
  raceId: "",
  result: null,
  navigate: (screen) => {
    const current = get().screen;
    if (menuStates.includes(current) && menuStates.includes(screen))
      set({ screen, previous: current });
  },
  start: (patch) => {
    if (!menuStates.includes(get().screen) && get().screen !== "PAUSED") return;
    inputReset();
    Object.assign(runtime, {
      speed: 0,
      nitro: 100,
      drift: 0,
      combo: 1,
      time: 0,
      lap: 1,
      position: 1,
      countdown: 3,
      checkpoint: 1,
      bestLap: 0,
      lapStart: 0,
      distance: 0,
      maxSpeed: 0,
      progress: 0,
      finished: false,
      eliminated: false,
      eliminatedIds: [],
      lastElimination: 0,
      wrongWay: false,
      activeBoost: false,
      reset: 0,
      rivals: [],
      player: { x: 0, y: 1, z: 0, yaw: 0 },
    });
    set({
      screen: "COUNTDOWN",
      options: { ...get().options, ...patch },
      raceId: crypto.randomUUID(),
      result: null,
    });
  },
  pause: () => {
    if (["COUNTDOWN", "RACING"].includes(get().screen)) {
      inputReset();
      set({ previous: get().screen, screen: "PAUSED" });
    }
  },
  resume: () => {
    if (get().screen === "PAUSED")
      set({ screen: get().previous === "COUNTDOWN" ? "COUNTDOWN" : "RACING" });
  },
  finish: (success = true) => {
    if (get().screen !== "RACING" || runtime.finished) return;
    runtime.finished = true;
    inputReset();
    set({
      screen: "RESULTS",
      result: { position: runtime.position, time: runtime.time, success },
    });
  },
}));
import { input } from "../input/InputManager";
function inputReset() {
  input.clear();
}
export function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  return `${String(m).padStart(2, "0")}:${(seconds % 60).toFixed(2).padStart(5, "0")}`;
}
