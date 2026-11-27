import { beforeEach, describe, expect, it, vi } from "vitest";
import { cars } from "../src/config/cars";
import { tracks } from "../src/config/tracks";
import { careerEvents } from "../src/config/events";
import { getTunedCar, upgradeCategories } from "../src/config/upgrades";
import {
  decodeSave,
  defaultSettings,
  makeInitialProfile,
  SAVE_KEY,
  useGame,
} from "../src/stores/game";
import type { Result } from "../src/types/game";

const memory = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => memory.set(key, value),
  removeItem: (key: string) => memory.delete(key),
});
const result = (patch: Partial<Result> = {}): Result => ({
  id: "race-1",
  track: tracks[0].id,
  car: cars[0].id,
  mode: "quick",
  position: 1,
  time: 80,
  drift: 0,
  distance: 920,
  maxSpeed: 142,
  success: true,
  ...patch,
});

beforeEach(() => {
  memory.clear();
  useGame.getState().reset();
});

describe("catalog", () => {
  it("contains twelve distinct vehicle silhouettes and target specifications", () => {
    expect(cars).toHaveLength(12);
    expect(new Set(cars.map((car) => car.shape)).size).toBe(12);
    expect(cars[0]).toMatchObject({
      maxSpeed: 180,
      acceleration: 8.2,
      price: 0,
    });
    expect(cars[11]).toMatchObject({
      maxSpeed: 400,
      acceleration: 2,
      price: 500000,
    });
    expect(new Set(cars.map((car) => car.drive))).toEqual(
      new Set(["FWD", "RWD", "AWD"]),
    );
  });
  it("has five closed-circuit configurations and twenty sequential career events", () => {
    expect(tracks).toHaveLength(5);
    expect(
      tracks.every((track) => track.points.length >= 8 && track.width >= 16),
    ).toBe(true);
    expect(careerEvents).toHaveLength(20);
    expect(
      careerEvents.every(
        (event, index) =>
          event.id === index &&
          event.unlock === index &&
          tracks.some((track) => track.id === event.track),
      ),
    ).toBe(true);
  });
});

describe("purchases and progression", () => {
  it("starts with 10000 credits and the free starter car", () => {
    expect(useGame.getState().profile).toMatchObject({
      credits: 10000,
      owned: ["vortex-s1"],
      selected: "vortex-s1",
      career: 0,
    });
  });
  it("rejects purchases that would produce a negative balance", () => {
    expect(useGame.getState().buyCar("falcon-gt")).toBe(false);
    expect(useGame.getState().profile.credits).toBe(10000);
  });
  it("allows an affordable car after a race and charges exactly once", () => {
    useGame.getState().claim(result());
    expect(useGame.getState().buyCar("falcon-gt")).toBe(true);
    expect(useGame.getState().profile.credits).toBe(4000);
    expect(useGame.getState().buyCar("falcon-gt")).toBe(false);
    expect(useGame.getState().profile.credits).toBe(4000);
  });
  it("rejects unknown and locked cars even with enough credits", () => {
    useGame.setState({
      profile: { ...makeInitialProfile(), credits: 1000000 },
    });
    expect(useGame.getState().buyCar("unknown")).toBe(false);
    expect(useGame.getState().buyCar("titan-hyper")).toBe(false);
    useGame.setState({
      profile: { ...useGame.getState().profile, career: 15 },
    });
    expect(useGame.getState().buyCar("titan-hyper")).toBe(true);
  });
  it("cannot select a car that has not been bought", () => {
    useGame.getState().selectCar("falcon-gt");
    expect(useGame.getState().profile.selected).toBe("vortex-s1");
    useGame.getState().claim(result());
    useGame.getState().buyCar("falcon-gt");
    useGame.getState().selectCar("falcon-gt");
    expect(useGame.getState().profile.selected).toBe("falcon-gt");
  });
  it("awards placement, record bonus, XP and statistics from the actual result", () => {
    expect(useGame.getState().claim(result({ drift: 1000 }))).toBe(true);
    expect(useGame.getState().profile).toMatchObject({
      credits: 16100,
      xp: 250,
      stats: { races: 1, wins: 1, distance: 920, maxSpeed: 142 },
    });
    expect(useGame.getState().profile.results[0].reward).toBe(6100);
    expect(useGame.getState().profile.achievements).toContain("drift-artist");
  });
  it("prevents duplicate rewards even after save export/import", () => {
    useGame.getState().claim(result());
    const saved = useGame.getState().exportSave();
    useGame.getState().reset();
    expect(useGame.getState().importSave(saved)).toBe(true);
    expect(useGame.getState().claim(result())).toBe(false);
    expect(useGame.getState().profile.credits).toBe(16000);
  });
  it("does not trust a supplied reward value", () => {
    useGame.getState().claim(result({ reward: 999999 }));
    expect(useGame.getState().profile.results[0].reward).toBe(6000);
  });
  it("does not grant a record bonus for a slower race", () => {
    useGame.getState().claim(result());
    useGame.getState().claim(result({ id: "race-2", time: 90, position: 2 }));
    expect(useGame.getState().profile.credits).toBe(19500);
    expect(Object.values(useGame.getState().profile.records)).toEqual([80]);
  });
  it("rejects malformed results and rewards for unowned vehicles", () => {
    for (const patch of [
      { time: -1 },
      { position: 0 },
      { time: NaN },
      { maxSpeed: Infinity },
      { car: "titan-hyper" },
      { track: "missing" },
      { mode: "made-up" },
    ])
      expect(useGame.getState().claim(result(patch))).toBe(false);
    expect(useGame.getState().profile.credits).toBe(10000);
  });
  it("only advances the next career event after success", () => {
    useGame.getState().claim(result({ event: 0, success: false }));
    expect(useGame.getState().profile.career).toBe(0);
    useGame.getState().claim(result({ id: "next", event: 2 }));
    expect(useGame.getState().profile.career).toBe(0);
    useGame.getState().claim(result({ id: "correct", event: 0 }));
    expect(useGame.getState().profile.career).toBe(1);
  });
  it("free drive records distance without farming credits or wins", () => {
    useGame.getState().claim(result({ mode: "free-drive" }));
    expect(useGame.getState().profile).toMatchObject({
      credits: 10000,
      xp: 0,
      stats: { races: 0, wins: 0, distance: 920 },
    });
    expect(useGame.getState().profile.records).toEqual({});
  });
});

describe("upgrades and customization", () => {
  it("checks funds, ownership and three-level cap", () => {
    expect(useGame.getState().upgrade("falcon-gt", "Engine")).toBe(false);
    expect(useGame.getState().upgrade("vortex-s1", "Made up")).toBe(false);
    expect(useGame.getState().upgrade("vortex-s1", "Engine")).toBe(true);
    expect(useGame.getState().upgrade("vortex-s1", "Engine")).toBe(true);
    expect(useGame.getState().upgrade("vortex-s1", "Engine")).toBe(true);
    expect(useGame.getState().profile.credits).toBe(1000);
    expect(useGame.getState().upgrade("vortex-s1", "Engine")).toBe(false);
    expect(useGame.getState().upgrade("vortex-s1", "Turbo")).toBe(false);
  });
  it("every upgrade changes its physics parameter and never mutates the base car", () => {
    const base = { ...cars[0] };
    const fields = [
      "power",
      "maxSpeed",
      "maxSpeed",
      "brake",
      "suspension",
      "grip",
      "nitro",
      "mass",
    ] as const;
    upgradeCategories.forEach((category, index) =>
      expect(getTunedCar(cars[0], { [category]: 1 })[fields[index]]).not.toBe(
        base[fields[index]],
      ),
    );
    expect(cars[0]).toEqual(base);
    expect(
      getTunedCar(cars[0], { "Weight Reduction": 3 }).mass,
    ).toBeGreaterThan(0);
  });
  it("stores customization per car and sanitizes invalid input", () => {
    useGame
      .getState()
      .customize("vortex-s1", {
        color: "#ff0000",
        stripes: true,
        material: "matte",
        tint: 4,
      });
    expect(useGame.getState().profile.custom["vortex-s1"]).toMatchObject({
      color: "#ff0000",
      stripes: true,
      material: "matte",
      tint: 1,
    });
    useGame.getState().customize("vortex-s1", { color: "javascript:bad" });
    expect(useGame.getState().profile.custom["vortex-s1"].color).toBe(
      cars[0].color,
    );
    useGame.getState().customize("falcon-gt", { color: "#ff0000" });
    expect(useGame.getState().profile.custom["falcon-gt"]).toBeUndefined();
  });
});

describe("save validation and migration", () => {
  it("persists a valid snapshot whenever state changes", () => {
    useGame.getState().updateSettings({ language: "ky", volume: 0.2 });
    const saved = decodeSave(memory.get(SAVE_KEY)!);
    expect(saved?.settings).toMatchObject({ language: "ky", volume: 0.2 });
    expect(saved?.profile.selected).toBe("vortex-s1");
  });
  it("roundtrips balance, upgrades, settings and customization", () => {
    useGame.getState().upgrade("vortex-s1", "Engine");
    useGame.getState().customize("vortex-s1", { rim: "#123456" });
    useGame.getState().updateSettings({ language: "ru" });
    const saved = useGame.getState().exportSave();
    useGame.getState().reset();
    expect(useGame.getState().importSave(saved)).toBe(true);
    expect(useGame.getState().profile).toMatchObject({
      credits: 8500,
      upgrades: { "vortex-s1": { Engine: 1 } },
      custom: { "vortex-s1": { rim: "#123456" } },
    });
    expect(useGame.getState().settings.language).toBe("ru");
  });
  it("migrates a version-one flat save and supplies missing fields", () => {
    const save = decodeSave(
      JSON.stringify({
        version: 1,
        credits: 12345,
        owned: ["vortex-s1", "falcon-gt"],
        selected: "falcon-gt",
      }),
    );
    expect(save?.profile).toMatchObject({
      credits: 12345,
      selected: "falcon-gt",
      career: 0,
      claimed: [],
    });
    expect(save?.settings).toEqual(defaultSettings);
  });
  it("rejects damaged, negative and unsupported saves without destroying progress", () => {
    for (const text of [
      "bad json",
      "{}",
      JSON.stringify({ version: 99, profile: makeInitialProfile() }),
      JSON.stringify({
        version: 2,
        profile: { ...makeInitialProfile(), credits: -2 },
      }),
    ])
      expect(useGame.getState().importSave(text)).toBe(false);
    expect(useGame.getState().profile.credits).toBe(10000);
  });
  it("filters unknown content, impossible upgrade levels and unowned selection", () => {
    const save = decodeSave(
      JSON.stringify({
        version: 2,
        profile: {
          ...makeInitialProfile(),
          owned: ["bogus"],
          selected: "titan-hyper",
          upgrades: { "vortex-s1": { Engine: 999, Tires: -1 } },
          stats: { distance: -3 },
        },
      }),
    );
    expect(save?.profile.owned).toEqual(["vortex-s1"]);
    expect(save?.profile.selected).toBe("vortex-s1");
    expect(save?.profile.upgrades["vortex-s1"]).toMatchObject({
      Engine: 3,
      Tires: 0,
    });
    expect(save?.profile.stats.distance).toBe(0);
  });
  it("does not award a first-place prize for a failed challenge", () => {
    useGame.getState().claim(result({ success: false, position: 1, drift: 0 }));
    expect(useGame.getState().profile.results[0].reward).toBe(0);
  });
});
