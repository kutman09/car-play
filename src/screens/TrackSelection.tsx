import { useMemo, useState } from "react";
import { CatmullRomCurve3, Vector3 } from "three";
import { Flag, ArrowRight, Gauge, Trophy } from "lucide-react";
import { tracks } from "../config/tracks";
import { useSession } from "../game/core/runtime";
import type { Mode } from "../game/core/runtime";
import {
  Back,
  Button,
  SectionTitle,
  TrackMap,
  useT,
} from "../components/ui/Primitives";
export function TrackSelection() {
  const options = useSession((s) => s.options),
    start = useSession((s) => s.start),
    navigate = useSession((s) => s.navigate),
    t = useT();
  const [trackId, setTrack] = useState(options.track),
    [mode, setMode] = useState<Mode>("Quick Race"),
    [laps, setLaps] = useState(3),
    [difficulty, setDifficulty] = useState(1);
  const track = tracks.find((t) => t.id === trackId)!;
  const length = useMemo(
    () =>
      Math.round(
        new CatmullRomCurve3(
          track.points.map((p) => new Vector3(p[0], 0, p[1])),
          true,
          "catmullrom",
          0.35,
        ).getLength(),
      ),
    [track],
  );
  return (
    <main className="panel-screen">
      <div className="panel-heading">
        <Back onClick={() => navigate("CAR_SELECTION")} />
        <SectionTitle
          index="CHOOSE YOUR BATTLEGROUND"
          title={t("SELECT TRACK")}
          sub="Five destinations. Infinite racing lines."
        />
      </div>
      <div className="track-grid">
        {tracks.map((track, i) => (
          <button
            key={track.id}
            onClick={() => setTrack(track.id)}
            className={`track-card ${track.id === trackId ? "selected" : ""}`}
            style={{ "--track": track.color } as React.CSSProperties}
          >
            <div className="track-number">
              0{i + 1}
              <span>{track.id === trackId ? "SELECTED" : "DISCOVER"}</span>
            </div>
            <TrackMap
              points={track.points}
              color={track.id === trackId ? "#d7ff00" : "#7d929f"}
            />
            <h2>{track.name}</h2>
            <p>{track.subtitle}</p>
            <span className="track-tag">
              {i === 0 || i === 4
                ? "NIGHT RUN"
                : i === 2
                  ? "TECHNICAL"
                  : "HIGH SPEED"}{" "}
              <ArrowRight size={14} />
            </span>
          </button>
        ))}
      </div>
      <div className="race-config">
        <label>
          <Flag size={16} /> MODE
          <select
            aria-label="Race mode"
            value={mode}
            onChange={(e) => setMode(e.target.value as Mode)}
          >
            {(
              [
                "Quick Race",
                "Time Trial",
                "Drift",
                "Free Drive",
                "Elimination",
              ] as Mode[]
            ).map((m) => (
              <option key={m} value={m}>
                {t(m)}
              </option>
            ))}
          </select>
        </label>
        <label>
          <Gauge size={16} /> LAPS
          <select
            aria-label="Laps"
            value={laps}
            onChange={(e) => setLaps(+e.target.value)}
            disabled={["Drift", "Free Drive", "Elimination"].includes(mode)}
          >
            {[1, 2, 3, 5].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label>
          <Trophy size={16} /> RIVALS
          <select
            aria-label="Difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(+e.target.value)}
          >
            {["Easy", "Normal", "Hard", "Expert"].map((d, i) => (
              <option value={i} key={d}>
                {d}
              </option>
            ))}
          </select>
        </label>
        <div className="track-length">
          <strong>{(length / 1000).toFixed(2)}</strong>
          <span>KM / LAP</span>
        </div>
        <Button
          primary
          onClick={() =>
            start({ track: trackId, mode, laps, difficulty, event: undefined })
          }
        >
          {t("START RACE")}
          <ArrowRight size={20} />
        </Button>
      </div>
      <p className="mode-description">
        {mode === "Drift"
          ? "90 seconds. Score 1,200 points with clean, controlled slides."
          : mode === "Time Trial"
            ? "Beat the clock. 180 seconds per lap. Your best time is saved locally."
            : mode === "Free Drive"
              ? "The road is yours. End your session from the pause menu."
              : mode === "Elimination"
                ? "Every 30 seconds, the last driver is eliminated. Stay ahead for 2 minutes."
                : "Race four physical rivals through every checkpoint. Finish first. Find your limit."}
      </p>
    </main>
  );
}
