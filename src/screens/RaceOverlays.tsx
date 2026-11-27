import { ArrowUpRight, Flag, Play, RotateCcw } from "lucide-react";
import { runtime, useSession, formatTime } from "../game/core/runtime";
import { useGame } from "../stores/game";
import { getTrack } from "../config/tracks";
import { Button, useT } from "../components/ui/Primitives";
import { audio } from "../game/audio/audio";
export function PauseOverlay() {
  const session = useSession(),
    t = useT();
  return (
    <div className="modal-shade pause-shade">
      <div className="pause-panel">
        <span className="eyebrow">TAKE A BREATH</span>
        <h1>
          {t("RACE PAUSED")}
          <span className="lime">.</span>
        </h1>
        <p>
          {getTrack(session.options.track).name} / {session.options.mode}
        </p>
        <Button primary onClick={session.resume}>
          <Play size={17} />
          {t("RESUME RACE")}
        </Button>
        <Button onClick={() => session.start()}>
          <RotateCcw size={17} />
          {t("RESTART RACE")}
        </Button>
        {session.options.mode === "Free Drive" && (
          <Button
            onClick={() => {
              session.resume();
              useSession.getState().finish(true);
            }}
          >
            END SESSION <Flag size={16} />
          </Button>
        )}
        <Button
          onClick={() => {
            audio.mute();
            useSession.setState({ screen: "MAIN_MENU" });
          }}
        >
          {t("EXIT TO MENU")}
          <ArrowUpRight size={17} />
        </Button>
        <div className="pause-tip">
          TIP / Brake before the corner. Accelerate through the exit.
        </div>
      </div>
    </div>
  );
}
export function Results() {
  const session = useSession(),
    store = useGame(),
    t = useT();
  const claimed = store.profile.claimed.includes(session.raceId),
    result = store.profile.results.find((r) => r.id === session.raceId);
  const mode = (
    {
      "Quick Race": "quick",
      Career: "career",
      "Time Trial": "time-trial",
      Drift: "drift",
      "Free Drive": "free-drive",
      Elimination: "elimination",
    } as const
  )[session.options.mode];
  const claim = () => {
    store.claim({
      id: session.raceId,
      track: session.options.track,
      car: store.profile.selected,
      mode: session.options.event !== undefined ? "career" : mode,
      event: session.options.event,
      position: runtime.position,
      time: runtime.time,
      drift: runtime.drift,
      distance: runtime.distance,
      maxSpeed: runtime.maxSpeed,
      success: session.result?.success ?? false,
    });
  };
  return (
    <div className="modal-shade results-shade">
      <div className="results-panel">
        <span className="eyebrow">
          {getTrack(session.options.track).name.toUpperCase()} /{" "}
          {session.options.mode.toUpperCase()}
        </span>
        <h1>
          {session.result?.success
            ? t(
                session.options.mode === "Free Drive"
                  ? "SESSION COMPLETE"
                  : "RACE COMPLETE",
              )
            : runtime.eliminated
              ? "ELIMINATED"
              : "CHALLENGE ENDED"}
          <span className="lime">.</span>
        </h1>
        <div className="finish-position">
          <span>FINAL POSITION</span>
          <strong>{String(runtime.position).padStart(2, "0")}</strong>
          <span>
            {runtime.position === 1
              ? "THE APEX IS YOURS."
              : "EVERY FINISH IS A NEW BEGINNING."}
          </span>
        </div>
        <div className="result-stats">
          <div>
            <span>RACE TIME</span>
            <strong>{formatTime(runtime.time)}</strong>
          </div>
          <div>
            <span>BEST LAP</span>
            <strong>
              {runtime.bestLap ? formatTime(runtime.bestLap) : "—"}
            </strong>
          </div>
          <div>
            <span>DRIFT SCORE</span>
            <strong>{Math.floor(runtime.drift).toLocaleString()}</strong>
          </div>
          <div>
            <span>TOP SPEED</span>
            <strong>
              {Math.round(runtime.maxSpeed)} <small>KM/H</small>
            </strong>
          </div>
        </div>
        <div className="reward-line">
          <span>{claimed ? "CREDITS EARNED" : "YOUR REWARD AWAITS"}</span>
          <strong>
            {claimed
              ? `+ ${result?.reward?.toLocaleString()} CR`
              : "FINISH. EARN. UPGRADE."}
          </strong>
        </div>
        <div className="result-actions">
          <Button primary onClick={claim} disabled={claimed}>
            {claimed ? "REWARD SAVED ✓" : t("CLAIM REWARD")}
            <ArrowUpRight size={20} />
          </Button>
          <Button
            onClick={() => {
              audio.mute();
              session.start();
            }}
          >
            {t("TRY AGAIN")}
          </Button>
          <Button
            onClick={() => {
              audio.mute();
              session.navigate("MAIN_MENU");
            }}
          >
            {t("MAIN MENU")}
          </Button>
        </div>
      </div>
    </div>
  );
}
