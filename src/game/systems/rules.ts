export interface CheckpointProgress {
  next: number;
  lap: number;
  passed: number;
  finished: boolean;
  lastCheckpoint: number;
}

/** Checkpoint zero is the start/finish. A new race must reach checkpoints 1…N−1 before zero. */
export function initialProgress(checkpointCount: number): CheckpointProgress {
  if (!Number.isInteger(checkpointCount) || checkpointCount < 3)
    throw new Error("A circuit needs at least three checkpoints.");
  return { next: 1, lap: 1, passed: 0, finished: false, lastCheckpoint: 0 };
}

export function passCheckpoint(
  state: CheckpointProgress,
  checkpoint: number,
  checkpointCount: number,
  totalLaps: number,
): CheckpointProgress {
  if (
    state.finished ||
    checkpoint !== state.next ||
    checkpointCount < 3 ||
    totalLaps < 1
  )
    return state;
  const completedLap = checkpoint === 0;
  const finished = completedLap && state.lap >= totalLaps;
  return {
    next: (checkpoint + 1) % checkpointCount,
    lap: completedLap && !finished ? state.lap + 1 : state.lap,
    passed: state.passed + 1,
    finished,
    lastCheckpoint: checkpoint,
  };
}

export interface Standing {
  id: string;
  passed: number;
  segment: number;
  finishedAt?: number;
}
/** Segment is the normalized distance toward the next mandatory checkpoint, never a global nearest spline point. */
export function racePositions(standings: Standing[]): Standing[] {
  return [...standings].sort((a, b) => {
    if (a.finishedAt !== undefined && b.finishedAt !== undefined)
      return a.finishedAt - b.finishedAt;
    if (a.finishedAt !== undefined) return -1;
    if (b.finishedAt !== undefined) return 1;
    return (
      b.passed - a.passed || b.segment - a.segment || a.id.localeCompare(b.id)
    );
  });
}

export interface DriftState {
  score: number;
  combo: number;
  chain: number;
  idle: number;
}
export const initialDrift = (): DriftState => ({
  score: 0,
  combo: 1,
  chain: 0,
  idle: 0,
});
export function driftStep(
  state: DriftState,
  speedKmh: number,
  angleRadians: number,
  seconds: number,
  collision = false,
  grounded = true,
): DriftState {
  const dt = Math.max(0, Math.min(0.1, Number.isFinite(seconds) ? seconds : 0));
  const angle = Math.abs(angleRadians);
  if (collision) return { ...state, combo: 1, chain: 0, idle: 0 };
  if (grounded && speedKmh > 25 && angle > 0.16 && angle < 1.2) {
    const chain = state.chain + dt;
    const combo = Math.min(5, 1 + Math.floor(chain / 2));
    return {
      score: state.score + speedKmh * angle * dt * combo,
      combo,
      chain,
      idle: 0,
    };
  }
  const idle = state.idle + dt;
  return {
    ...state,
    idle,
    combo: idle > 1.2 ? 1 : state.combo,
    chain: idle > 1.2 ? 0 : state.chain,
  };
}

export const clampNitro = (nitro: number): number =>
  Number.isFinite(nitro) ? Math.max(0, Math.min(100, nitro)) : 0;
export function nitroStep(
  nitro: number,
  active: boolean,
  seconds: number,
  drifting = false,
): number {
  const dt = Math.max(0, Math.min(0.1, Number.isFinite(seconds) ? seconds : 0));
  return clampNitro(
    clampNitro(nitro) + (active ? -22 : drifting ? 9 : 2.5) * dt,
  );
}

export function eliminationLoser(
  standings: Standing[],
  eliminated: ReadonlySet<string>,
): string | undefined {
  return racePositions(standings)
    .filter((entry) => !eliminated.has(entry.id))
    .at(-1)?.id;
}
