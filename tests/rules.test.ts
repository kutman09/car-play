import { describe, expect, it } from "vitest";
import {
  clampNitro,
  driftStep,
  eliminationLoser,
  initialDrift,
  initialProgress,
  nitroStep,
  passCheckpoint,
  racePositions,
} from "../src/game/systems/rules";

describe("ordered checkpoints and laps", () => {
  it("rejects an invalid circuit", () => {
    expect(() => initialProgress(2)).toThrow();
  });
  it("does not allow the finish line to count before mandatory checkpoints", () => {
    const state = initialProgress(4);
    expect(passCheckpoint(state, 0, 4, 2)).toBe(state);
    expect(passCheckpoint(state, 2, 4, 2)).toBe(state);
  });
  it("ignores repeated checkpoints and advances the lap only at finish", () => {
    let state = initialProgress(4);
    state = passCheckpoint(state, 1, 4, 2);
    expect(passCheckpoint(state, 1, 4, 2)).toBe(state);
    state = passCheckpoint(state, 2, 4, 2);
    state = passCheckpoint(state, 3, 4, 2);
    expect(state.lap).toBe(1);
    state = passCheckpoint(state, 0, 4, 2);
    expect(state).toMatchObject({
      lap: 2,
      next: 1,
      passed: 4,
      finished: false,
      lastCheckpoint: 0,
    });
  });
  it("finishes once and retains the final lap number", () => {
    let state = initialProgress(4);
    for (const checkpoint of [1, 2, 3, 0, 1, 2, 3, 0])
      state = passCheckpoint(state, checkpoint, 4, 2);
    expect(state).toMatchObject({ lap: 2, passed: 8, finished: true });
    expect(passCheckpoint(state, 1, 4, 2)).toBe(state);
  });
});

describe("race standings and elimination", () => {
  it("sorts by completed checkpoints, then segment progress", () => {
    expect(
      racePositions([
        { id: "a", passed: 4, segment: 0.9 },
        { id: "b", passed: 5, segment: 0.1 },
        { id: "c", passed: 4, segment: 0.95 },
      ]).map((entry) => entry.id),
    ).toEqual(["b", "c", "a"]);
  });
  it("preserves finish order after the leader stops moving", () => {
    expect(
      racePositions([
        { id: "b", passed: 20, segment: 0.1, finishedAt: 120 },
        { id: "c", passed: 19, segment: 1 },
        { id: "a", passed: 20, segment: 0, finishedAt: 100 },
      ]).map((entry) => entry.id),
    ).toEqual(["a", "b", "c"]);
  });
  it("eliminates only the last active racer", () => {
    const racers = [
      { id: "a", passed: 4, segment: 0.5 },
      { id: "b", passed: 2, segment: 0.5 },
      { id: "c", passed: 1, segment: 0.5 },
    ];
    expect(eliminationLoser(racers, new Set(["c"]))).toBe("b");
  });
});

describe("drift scoring", () => {
  it("does not reward spinning in place, straight driving or airborne motion", () => {
    expect(driftStep(initialDrift(), 0, 0.5, 0.1).score).toBe(0);
    expect(driftStep(initialDrift(), 100, 0.05, 0.1).score).toBe(0);
    expect(driftStep(initialDrift(), 100, 1.6, 0.1).score).toBe(0);
    expect(driftStep(initialDrift(), 100, 0.5, 0.1, false, false).score).toBe(
      0,
    );
  });
  it("rewards sustained controlled slip and grows a bounded combo", () => {
    let state = initialDrift();
    for (let i = 0; i < 100; i++) state = driftStep(state, 80, 0.5, 0.1);
    expect(state.score).toBeGreaterThan(800);
    expect(state.combo).toBe(5);
  });
  it("clears the chain after a collision or expired grace period", () => {
    const state = { score: 500, combo: 3, chain: 5, idle: 0 };
    expect(driftStep(state, 80, 0.5, 0.1, true)).toMatchObject({
      score: 500,
      chain: 0,
      combo: 1,
    });
    expect(driftStep({ ...state, idle: 1.2 }, 10, 0, 0.1)).toMatchObject({
      chain: 0,
      combo: 1,
    });
  });
});

describe("nitro energy", () => {
  it("bounds nitro and handles malformed values", () => {
    expect(clampNitro(-5)).toBe(0);
    expect(clampNitro(200)).toBe(100);
    expect(clampNitro(NaN)).toBe(0);
    expect(nitroStep(0, true, 0.1)).toBe(0);
    expect(nitroStep(100, false, 0.1)).toBe(100);
  });
  it("drains while active and regenerates faster during a clean drift", () => {
    expect(nitroStep(50, true, 0.1)).toBeCloseTo(47.8);
    expect(nitroStep(50, false, 0.1, true)).toBeGreaterThan(
      nitroStep(50, false, 0.1),
    );
  });
});
