import { create } from "zustand";
import { cars, getCar } from "../config/cars";
import { tracks } from "../config/tracks";
import { careerEvents } from "../config/events";
import {
  upgradeCategories,
  upgradeCost,
  type UpgradeCategory,
} from "../config/upgrades";
import type {
  Car,
  Customization,
  Profile,
  Result,
  Settings,
} from "../types/game";

export const SAVE_KEY = "apex-velocity-save";
export const SAVE_VERSION = 2;
const maxValue = 1_000_000_000;
const number = (value: unknown, fallback = 0, max = maxValue) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.min(value, max)
    : fallback;
const object = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
const has = <T extends string>(
  options: readonly T[],
  value: unknown,
  fallback: T,
): T => (options.includes(value as T) ? (value as T) : fallback);
const color = (value: unknown, fallback: string) =>
  typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
const knownCars = new Set(cars.map((car) => car.id));
const knownTracks = new Set(tracks.map((track) => track.id));

export const defaultSettings: Settings = {
  quality: "auto",
  volume: 0.45,
  engineVolume: 0.65,
  effectsVolume: 0.6,
  musicVolume: 0.25,
  language: "en",
  sensitivity: 1,
  shake: true,
  touchLayout: "standard",
  weather: "clear",
};
export const defaultCustomization = (car: Car): Customization => ({
  color: car.color,
  rim: "#dce2e9",
  secondary: "#10151c",
  neon: "#00c8ff",
  stripes: false,
  spoiler: car.class !== "C",
  material: "metallic",
  tint: 0.65,
  rimStyle: 0,
});
export const makeInitialProfile = (): Profile => ({
  credits: 10000,
  xp: 0,
  owned: [cars[0].id],
  selected: cars[0].id,
  upgrades: {},
  custom: {},
  records: {},
  results: [],
  claimed: [],
  career: 0,
  stats: { races: 0, wins: 0, distance: 0, maxSpeed: 0 },
  achievements: [],
});

function cleanCustomization(value: unknown, car: Car): Customization {
  const raw = object(value),
    base = defaultCustomization(car);
  return {
    color: color(raw.color, base.color),
    rim: color(raw.rim, base.rim),
    secondary: color(raw.secondary, base.secondary),
    neon: color(raw.neon, base.neon),
    stripes: raw.stripes === true,
    spoiler: typeof raw.spoiler === "boolean" ? raw.spoiler : base.spoiler,
    material: has(
      ["metallic", "glossy", "matte", "carbon"] as const,
      raw.material,
      base.material,
    ),
    tint: number(raw.tint, base.tint, 1),
    rimStyle: Math.floor(number(raw.rimStyle, 0, 2)),
  };
}
function cleanSettings(value: unknown): Settings {
  const raw = object(value);
  return {
    quality: has(
      ["auto", "low", "medium", "high", "ultra"] as const,
      raw.quality,
      "auto",
    ),
    volume: number(raw.volume, defaultSettings.volume, 1),
    engineVolume: number(raw.engineVolume, defaultSettings.engineVolume, 1),
    effectsVolume: number(raw.effectsVolume, defaultSettings.effectsVolume, 1),
    musicVolume: number(raw.musicVolume, defaultSettings.musicVolume, 1),
    language: has(["en", "ru", "ky"] as const, raw.language, "en"),
    sensitivity: Math.max(0.25, number(raw.sensitivity, 1, 2)),
    shake: typeof raw.shake === "boolean" ? raw.shake : true,
    touchLayout: has(
      ["standard", "swapped"] as const,
      raw.touchLayout,
      "standard",
    ),
    weather: has(["clear", "fog", "rain"] as const, raw.weather, "clear"),
  };
}

export function validResult(value: unknown): value is Result {
  const raw = object(value);
  return (
    typeof raw.id === "string" &&
    raw.id.length > 0 &&
    raw.id.length <= 150 &&
    knownTracks.has(raw.track as string) &&
    knownCars.has(raw.car as string) &&
    typeof raw.mode === "string" &&
    [
      "quick",
      "career",
      "drift",
      "time-trial",
      "free-drive",
      "elimination",
    ].includes(raw.mode) &&
    typeof raw.success === "boolean" &&
    typeof raw.position === "number" &&
    Number.isInteger(raw.position) &&
    raw.position >= 1 &&
    raw.position <= 8 &&
    ["time", "drift", "distance", "maxSpeed"].every(
      (key) =>
        typeof raw[key] === "number" &&
        Number.isFinite(raw[key]) &&
        (raw[key] as number) >= 0,
    ) &&
    (raw.time as number) > 0 &&
    (raw.event === undefined ||
      (Number.isInteger(raw.event) &&
        (raw.event as number) >= 0 &&
        (raw.event as number) < 20))
  );
}

export function decodeSave(
  text: string,
): { profile: Profile; settings: Settings } | null {
  try {
    const root = object(JSON.parse(text));
    // Version 1 stored profile fields at the root; version 2 separates profile/settings.
    if (root.version !== 1 && root.version !== SAVE_VERSION) return null;
    const raw = object(root.profile ?? (root.version === 1 ? root : null));
    if (
      !Array.isArray(raw.owned) ||
      typeof raw.credits !== "number" ||
      !Number.isFinite(raw.credits) ||
      raw.credits < 0
    )
      return null;
    const profile = makeInitialProfile();
    profile.credits = number(raw.credits, 10000);
    profile.xp = number(raw.xp);
    profile.owned = [
      ...new Set([
        cars[0].id,
        ...raw.owned.filter(
          (id): id is string => typeof id === "string" && knownCars.has(id),
        ),
      ]),
    ];
    profile.selected =
      typeof raw.selected === "string" && profile.owned.includes(raw.selected)
        ? raw.selected
        : cars[0].id;
    profile.career = Math.floor(number(raw.career, 0, careerEvents.length));
    for (const carId of profile.owned) {
      const upgrades = object(object(raw.upgrades)[carId]);
      profile.upgrades[carId] = {};
      for (const category of upgradeCategories)
        profile.upgrades[carId][category] = Math.floor(
          number(upgrades[category], 0, 3),
        );
      profile.custom[carId] = cleanCustomization(
        object(raw.custom)[carId],
        getCar(carId),
      );
    }
    for (const [key, value] of Object.entries(object(raw.records))) {
      if (
        key.length < 150 &&
        typeof value === "number" &&
        Number.isFinite(value) &&
        value > 0
      )
        profile.records[key] = value;
    }
    profile.results = Array.isArray(raw.results)
      ? raw.results.filter(validResult).slice(-100)
      : [];
    const oldClaims = Array.isArray(raw.claimed)
      ? raw.claimed.filter(
          (id): id is string =>
            typeof id === "string" && id.length > 0 && id.length <= 150,
        )
      : [];
    profile.claimed = [
      ...new Set([...oldClaims, ...profile.results.map((result) => result.id)]),
    ];
    const stats = object(raw.stats);
    profile.stats = {
      races: Math.floor(number(stats.races)),
      wins: Math.floor(number(stats.wins)),
      distance: number(stats.distance),
      maxSpeed: number(stats.maxSpeed, 0, 1000),
    };
    profile.achievements = Array.isArray(raw.achievements)
      ? [
          ...new Set(
            raw.achievements.filter(
              (key): key is string =>
                typeof key === "string" &&
                [
                  "first-finish",
                  "first-win",
                  "collector",
                  "drift-artist",
                  "speed-demon",
                  "career-legend",
                ].includes(key),
            ),
          ),
        ]
      : [];
    return { profile, settings: cleanSettings(root.settings) };
  } catch {
    return null;
  }
}

function loadSave() {
  try {
    const saved =
      typeof localStorage !== "undefined"
        ? localStorage.getItem(SAVE_KEY)
        : null;
    if (!saved)
      return {
        profile: makeInitialProfile(),
        settings: { ...defaultSettings },
        saveError: "",
      };
    const decoded = decodeSave(saved);
    return decoded
      ? { ...decoded, saveError: "" }
      : {
          profile: makeInitialProfile(),
          settings: { ...defaultSettings },
          saveError:
            "The saved file was damaged or unsupported. A fresh profile has been loaded.",
        };
  } catch {
    return {
      profile: makeInitialProfile(),
      settings: { ...defaultSettings },
      saveError:
        "Local storage is unavailable. Export your progress before closing the game.",
    };
  }
}

export const recordKey = (result: Pick<Result, "track" | "mode" | "car">) =>
  `${result.track}:${result.mode}:${result.car}`;
export function calculateReward(result: Result, newRecord: boolean): number {
  if (result.mode === "free-drive") return 0;
  if (!result.success) return Math.min(500, Math.floor(result.drift / 10));
  const placement =
    result.position === 1
      ? 5000
      : result.position === 2
        ? 3500
        : result.position === 3
          ? 2000
          : 500;
  return (
    placement +
    (newRecord ? 1000 : 0) +
    Math.min(3000, Math.floor(result.drift / 10))
  );
}

export interface GameStore {
  profile: Profile;
  settings: Settings;
  saveError: string;
  buyCar: (id: string) => boolean;
  selectCar: (id: string) => void;
  upgrade: (id: string, category: string) => boolean;
  customize: (id: string, patch: Partial<Customization>) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  claim: (result: Result) => boolean;
  importSave: (text: string) => boolean;
  exportSave: () => string;
  reset: () => void;
}

export const useGame = create<GameStore>((set, get) => ({
  ...loadSave(),
  buyCar(id) {
    const car = cars.find((item) => item.id === id),
      profile = get().profile;
    if (
      !car ||
      profile.owned.includes(id) ||
      profile.credits < car.price ||
      profile.career < car.unlock
    )
      return false;
    set({
      profile: {
        ...profile,
        credits: profile.credits - car.price,
        owned: [...profile.owned, id],
      },
    });
    return true;
  },
  selectCar(id) {
    const profile = get().profile;
    if (profile.owned.includes(id))
      set({ profile: { ...profile, selected: id } });
  },
  upgrade(id, category) {
    const profile = get().profile;
    if (
      !profile.owned.includes(id) ||
      !upgradeCategories.includes(category as UpgradeCategory)
    )
      return false;
    const upgrades = profile.upgrades[id] ?? {},
      level = upgrades[category] ?? 0;
    const cost = upgradeCost(category, level);
    if (level >= 3 || profile.credits < cost) return false;
    set({
      profile: {
        ...profile,
        credits: profile.credits - cost,
        upgrades: {
          ...profile.upgrades,
          [id]: { ...upgrades, [category]: level + 1 },
        },
      },
    });
    return true;
  },
  customize(id, patch) {
    const profile = get().profile;
    if (!profile.owned.includes(id)) return;
    const current = profile.custom[id] ?? defaultCustomization(getCar(id));
    set({
      profile: {
        ...profile,
        custom: {
          ...profile.custom,
          [id]: cleanCustomization({ ...current, ...patch }, getCar(id)),
        },
      },
    });
  },
  updateSettings(patch) {
    set({ settings: cleanSettings({ ...get().settings, ...patch }) });
  },
  claim(result) {
    const profile = get().profile;
    if (
      !validResult(result) ||
      profile.claimed.includes(result.id) ||
      !profile.owned.includes(result.car)
    )
      return false;
    const timed = result.mode !== "free-drive" && result.mode !== "drift";
    const key = recordKey(result),
      previous = profile.records[key];
    const newRecord =
      timed && result.success && (!previous || result.time < previous);
    const reward = calculateReward(result, newRecord);
    const stored = { ...result, reward };
    const career =
      result.event === profile.career && result.success
        ? Math.min(20, profile.career + 1)
        : profile.career;
    const wins =
      profile.stats.wins +
      (result.position === 1 && result.success && result.mode !== "free-drive"
        ? 1
        : 0);
    const achievements = new Set(profile.achievements);
    if (result.mode !== "free-drive") achievements.add("first-finish");
    if (wins > 0) achievements.add("first-win");
    if (profile.owned.length >= 4) achievements.add("collector");
    if (result.drift >= 1000) achievements.add("drift-artist");
    if (result.maxSpeed >= 250) achievements.add("speed-demon");
    if (career >= 20) achievements.add("career-legend");
    set({
      profile: {
        ...profile,
        credits: Math.min(maxValue, profile.credits + reward),
        xp:
          profile.xp +
          (result.mode === "free-drive"
            ? 0
            : 150 + (result.position === 1 ? 100 : 0)),
        career,
        records: newRecord
          ? { ...profile.records, [key]: result.time }
          : profile.records,
        results: [...profile.results, stored].slice(-100),
        claimed: [...profile.claimed, result.id],
        achievements: [...achievements],
        stats: {
          races: profile.stats.races + (result.mode === "free-drive" ? 0 : 1),
          wins,
          distance: profile.stats.distance + result.distance,
          maxSpeed: Math.max(profile.stats.maxSpeed, result.maxSpeed),
        },
      },
    });
    return true;
  },
  importSave(text) {
    const decoded = decodeSave(text);
    if (!decoded) return false;
    set({ ...decoded, saveError: "" });
    return true;
  },
  exportSave() {
    return JSON.stringify(
      {
        version: SAVE_VERSION,
        profile: get().profile,
        settings: get().settings,
      },
      null,
      2,
    );
  },
  reset() {
    set({
      profile: makeInitialProfile(),
      settings: { ...defaultSettings },
      saveError: "",
    });
  },
}));

useGame.subscribe((state) => {
  try {
    if (typeof localStorage !== "undefined")
      localStorage.setItem(
        SAVE_KEY,
        JSON.stringify({
          version: SAVE_VERSION,
          profile: state.profile,
          settings: state.settings,
        }),
      );
  } catch {
    /* Gameplay remains available when browser storage quota is exhausted. */
  }
});
