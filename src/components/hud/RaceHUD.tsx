import { useEffect, useState } from "react";
import {
  Camera,
  Pause,
  RotateCcw,
  ArrowLeft,
  ArrowRight,
  Zap,
} from "lucide-react";
import { runtime, useSession, formatTime } from "../../game/core/runtime";
import { input } from "../../game/input/InputManager";
import { getTrack } from "../../config/tracks";
import { useGame } from "../../stores/game";
import { useT } from "../ui/Primitives";
export function RaceHUD() {
  const screen = useSession((s) => s.screen),
    options = useSession((s) => s.options),
    pause = useSession((s) => s.pause),
    settings = useGame((s) => s.settings),
    t = useT();
  const [, render] = useState(0);
  useEffect(() => {
    const id = setInterval(() => render((n) => n + 1), 80);
    return () => clearInterval(id);
  }, []);
  const track = getTrack(options.track),
    all = [...track.points];
  const xs = all.map((p) => p[0]),
    zs = all.map((p) => p[1]),
    minX = Math.min(...xs),
    minZ = Math.min(...zs),
    scale = 150 / Math.max(Math.max(...xs) - minX, Math.max(...zs) - minZ);
  const point = (x: number, z: number) => [
    20 + (x - minX) * scale,
    20 + (z - minZ) * scale,
  ];
  const line = all.map((p) => point(p[0], p[1]).join(",")).join(" ");
  const player = point(runtime.player.x, runtime.player.z);
  const touch = (key: string, label: React.ReactNode, cls = "") => (
    <button
      className={`touch-button ${cls}`}
      aria-label={typeof label === "string" ? label : key}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        input.touch.add(key);
      }}
      onPointerUp={() => input.touch.delete(key)}
      onPointerCancel={() => input.touch.delete(key)}
      onLostPointerCapture={() => input.touch.delete(key)}
    >
      {label}
    </button>
  );
  return (
    <div className={`race-hud ${runtime.activeBoost ? "boosting" : ""}`}>
      <div className="race-top">
        <div className="race-position">
          <span>{t("Position")}</span>
          <strong>
            {String(runtime.position).padStart(2, "0")}
            <small>
              /{" "}
              {["Drift", "Free Drive", "Time Trial"].includes(options.mode)
                ? "01"
                : "05"}
            </small>
          </strong>
        </div>
        <div className="lap-info">
          <span>{t("Lap")}</span>
          <strong>
            {Math.min(options.laps, runtime.lap)}{" "}
            <small>/ {options.laps}</small>
          </strong>
        </div>
        <div className="time-info">
          <span>{t("Race time")}</span>
          <strong>{formatTime(runtime.time)}</strong>
          <small>
            {t("Best lap")}{" "}
            {runtime.bestLap ? formatTime(runtime.bestLap) : "--:--.--"}
          </small>
        </div>
        <div className="race-tools">
          <button aria-label="Switch camera" onClick={() => runtime.camera++}>
            <Camera size={18} />
          </button>
          <button aria-label="Recover car" onClick={() => runtime.reset++}>
            <RotateCcw size={18} />
          </button>
          <button aria-label="Pause race" onClick={pause}>
            <Pause size={19} />
          </button>
        </div>
      </div>
      <div className="race-location">
        <span className="live-dot" />
        {track.name.toUpperCase()}
        <span>{options.mode.toUpperCase()}</span>
      </div>
      {screen === "COUNTDOWN" && (
        <div className="countdown">
          <span>GET READY</span>
          <strong>{Math.max(1, Math.ceil(runtime.countdown))}</strong>
          <small>W / ↑ TO ACCELERATE</small>
        </div>
      )}
      {screen === "RACING" && runtime.time < 1.1 && (
        <div className="countdown go">
          <strong>GO.</strong>
        </div>
      )}
      {runtime.wrongWay && <div className="wrong-way">↑ WRONG WAY</div>}
      {runtime.combo > 1.1 && (
        <div className="drift-notice">
          <strong>
            PERFECT DRIFT <i>×{runtime.combo.toFixed(1)}</i>
          </strong>
          <span>+ {Math.floor(runtime.drift).toLocaleString()} PTS</span>
        </div>
      )}
      {options.mode === "Drift" && (
        <div className="drift-target">
          {Math.floor(runtime.drift)} / 1,200 PTS{" "}
          <span>{Math.ceil(90 - runtime.time)}s</span>
        </div>
      )}
      {options.mode === "Elimination" && (
        <div className="drift-target">
          ELIMINATION IN <span>{30 - (Math.floor(runtime.time) % 30)}s</span>
        </div>
      )}
      <div className="minimap">
        <svg viewBox="0 0 210 210">
          <polyline
            points={`${line} ${line.split(" ")[0]}`}
            stroke="#45545f"
            strokeWidth={8}
            fill="none"
            strokeLinejoin="round"
          />
          <polyline
            points={`${line} ${line.split(" ")[0]}`}
            stroke="#abb4ba"
            strokeWidth={1}
            fill="none"
            strokeLinejoin="round"
          />
          {runtime.rivals.map((r, i) => {
            const p = point(r.x, r.z);
            return <circle key={i} cx={p[0]} cy={p[1]} r={3} fill="#f0f4f8" />;
          })}
          <g
            transform={`translate(${player[0]} ${player[1]}) rotate(${(-runtime.player.yaw * 180) / Math.PI})`}
          >
            <path d="M0 -6 4 5 0 3 -4 5Z" fill="#d7ff00" />
          </g>
        </svg>
        <div>
          <span>
            CHECKPOINT {runtime.checkpoint === 0 ? "16" : runtime.checkpoint} /
            16
          </span>
          <span>{(runtime.distance / 1000).toFixed(2)} KM</span>
        </div>
      </div>
      <div className="speed-cluster">
        <div className="rev-bars">
          {Array.from({ length: 24 }, (_, i) => (
            <i
              key={i}
              className={i < ((runtime.speed % 42) / 42) * 24 ? "lit" : ""}
            />
          ))}
        </div>
        <div className="speed-line">
          <div className="gear">
            <strong>
              {runtime.speed < 2
                ? "N"
                : Math.min(6, 1 + Math.floor(runtime.speed / 42))}
            </strong>
            <span>GEAR</span>
          </div>
          <strong className="speed-number">
            {Math.floor(runtime.speed).toString().padStart(3, "0")}
          </strong>
          <span className="speed-unit">
            KM
            <br />
            /H
          </span>
        </div>
        <div className="nitro-meter">
          <Zap size={15} />
          <div>
            <i style={{ width: `${runtime.nitro}%` }} />
          </div>
          <span>N2O</span>
        </div>
        <div className="speed-caption">
          <span>
            {runtime.activeBoost ? "NITRO ENGAGED" : "SHIFT / HOLD TO BOOST"}
          </span>
          <span>{Math.round(runtime.nitro)}%</span>
        </div>
      </div>
      <div
        className={`touch-controls ${settings.touchLayout === "swapped" ? "swapped" : ""}`}
      >
        <div className="touch-steering">
          {touch("KeyA", <ArrowLeft />)}
          {touch("KeyD", <ArrowRight />)}
        </div>
        <div className="touch-pedals">
          {touch("Space", "DRIFT", "touch-small")}
          {touch("ShiftLeft", "N2O", "touch-small boost")}
          {touch("KeyS", "BRAKE")}
          {touch("KeyW", "GAS", "gas")}
        </div>
      </div>
      <div className="desktop-key-hint">
        <kbd>WASD</kbd> DRIVE <kbd>SPACE</kbd> DRIFT <kbd>SHIFT</kbd> NITRO{" "}
        <kbd>C</kbd> CAMERA <kbd>ESC</kbd> PAUSE
      </div>
    </div>
  );
}
