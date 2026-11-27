import { useRef, useState } from "react";
import {
  Check,
  Download,
  Upload,
  Maximize,
  Lock,
  Trophy,
  ArrowUpRight,
} from "lucide-react";
import { useGame } from "../stores/game";
import { careerEvents } from "../config/events";
import { getTrack } from "../config/tracks";
import { getCar } from "../config/cars";
import { formatTime, useSession } from "../game/core/runtime";
import type { Mode } from "../game/core/runtime";
import { Back, Button, SectionTitle, useT } from "../components/ui/Primitives";
import type { Settings } from "../types/game";
export const modeLabels: Record<string, Mode> = {
  quick: "Quick Race",
  career: "Career",
  "time-trial": "Time Trial",
  drift: "Drift",
  "free-drive": "Free Drive",
  elimination: "Elimination",
};
export function Career() {
  const profile = useGame((s) => s.profile),
    navigate = useSession((s) => s.navigate),
    start = useSession((s) => s.start),
    t = useT();
  return (
    <main className="panel-screen">
      <Back onClick={() => navigate("MAIN_MENU")} />
      <SectionTitle
        index="FROM UNKNOWN TO UNFORGETTABLE"
        title={t("CAREER")}
        sub={`${profile.career} / 20 events completed · Win your place in the city.`}
      />
      <div className="career-grid">
        {careerEvents.map((event) => (
          <button
            key={event.id}
            className={`career-card ${event.id === profile.career ? "current" : ""}`}
            disabled={event.id > profile.career}
            onClick={() =>
              start({
                track: event.track,
                mode: modeLabels[event.mode],
                laps: event.laps,
                difficulty: Math.min(3, Math.floor(event.id / 6)),
                event: event.id,
              })
            }
          >
            <span className="eyebrow">
              EVENT {String(event.id + 1).padStart(2, "0")}
              {event.id < profile.career ? (
                <Check size={14} />
              ) : event.id > profile.career ? (
                <Lock size={14} />
              ) : (
                <ArrowUpRight size={16} />
              )}
            </span>
            <h3>{event.name}</h3>
            <p>
              {getTrack(event.track).name} / {modeLabels[event.mode]}
            </p>
            <small>{event.description}</small>
          </button>
        ))}
      </div>
    </main>
  );
}
export function Leaderboard() {
  const profile = useGame((s) => s.profile),
    navigate = useSession((s) => s.navigate),
    t = useT();
  return (
    <main className="panel-screen records-screen">
      <Back onClick={() => navigate("MAIN_MENU")} />
      <SectionTitle
        index="YOUR PERSONAL HALL OF FAME"
        title={t("LOCAL RECORDS")}
        sub="Your real results, stored on this device."
      />
      <div className="profile-stats">
        <div>
          <strong>{profile.stats.races}</strong>
          <span>RACES</span>
        </div>
        <div>
          <strong>{profile.stats.wins}</strong>
          <span>WINS</span>
        </div>
        <div>
          <strong>{(profile.stats.distance / 1000).toFixed(1)}</strong>
          <span>KM DRIVEN</span>
        </div>
        <div>
          <strong>{Math.round(profile.stats.maxSpeed)}</strong>
          <span>KM/H PERSONAL BEST</span>
        </div>
      </div>
      {profile.results.length ? (
        <div className="results-table">
          <div className="table-row table-head">
            <span>POS</span>
            <span>TRACK / CAR</span>
            <span>MODE</span>
            <span>TIME</span>
            <span>REWARD</span>
          </div>
          {[...profile.results].reverse().map((r) => (
            <div className="table-row" key={r.id}>
              <b>{String(r.position).padStart(2, "0")}</b>
              <span>
                {getTrack(r.track).name}
                <small>{getCar(r.car).name}</small>
              </span>
              <span>{modeLabels[r.mode]}</span>
              <span>{formatTime(r.time)}</span>
              <span className="lime">+ {r.reward?.toLocaleString()} CR</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <Trophy size={45} />
          <h2>{t("NO RECORDS YET")}</h2>
          <p>Your first finish is the start of something.</p>
          <Button primary onClick={() => navigate("CAR_SELECTION")}>
            {t("RACE NOW")}
            <ArrowUpRight size={18} />
          </Button>
        </div>
      )}
      <div className="achievement-row">
        {[
          "first-finish",
          "first-win",
          "collector",
          "drift-artist",
          "speed-demon",
          "career-legend",
        ].map((a) => (
          <span
            className={profile.achievements.includes(a) ? "unlocked" : ""}
            key={a}
          >
            <Trophy size={18} />
            {a.replaceAll("-", " ").toUpperCase()}
          </span>
        ))}
      </div>
    </main>
  );
}

export function SettingsScreen() {
  const settings = useGame((s) => s.settings),
    update = useGame((s) => s.updateSettings),
    store = useGame(),
    navigate = useSession((s) => s.navigate),
    t = useT();
  const file = useRef<HTMLInputElement>(null),
    [notice, setNotice] = useState(""),
    [confirm, setConfirm] = useState(false);
  const range = (
    key:
      | "volume"
      | "engineVolume"
      | "effectsVolume"
      | "musicVolume"
      | "sensitivity",
    label: string,
    max = 1,
  ) => (
    <label key={key}>
      {t(label)}
      <div>
        <input
          aria-label={label}
          type="range"
          min={key === "sensitivity" ? 0.25 : 0}
          max={max}
          step=".05"
          value={settings[key]}
          onChange={(e) => update({ [key]: +e.target.value })}
        />
        <output>{Math.round(settings[key] * 100)}%</output>
      </div>
    </label>
  );
  const select = <K extends keyof Settings>(
    key: K,
    label: string,
    values: [string, string][],
  ) => (
    <label key={key}>
      {t(label)}
      <select
        aria-label={label}
        value={String(settings[key])}
        onChange={(e) => update({ [key]: e.target.value })}
      >
        {values.map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
  const exportSave = () => {
    const url = URL.createObjectURL(
      new Blob([store.exportSave()], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "apex-velocity-save.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice("Progress exported.");
  };
  return (
    <main className="panel-screen settings-screen">
      <Back onClick={() => navigate("MAIN_MENU")} />
      <SectionTitle
        index="DIAL IT IN"
        title={t("SETTINGS")}
        sub="Your game. Your setup."
      />
      <div className="settings-grid">
        <section>
          <h3>01 / {t("GRAPHICS")}</h3>
          {select("quality", "QUALITY", [
            ["auto", "Auto"],
            ["low", "Low"],
            ["medium", "Medium"],
            ["high", "High"],
            ["ultra", "Ultra"],
          ])}
          {select("weather", "WEATHER", [
            ["clear", "Clear"],
            ["fog", "Fog"],
            ["rain", "Rain"],
          ])}
          <label>
            Camera vibration
            <input
              type="checkbox"
              checked={settings.shake}
              onChange={(e) => update({ shake: e.target.checked })}
            />
          </label>
          <Button
            onClick={async () => {
              try {
                if (document.fullscreenElement) await document.exitFullscreen();
                else if (document.documentElement.requestFullscreen)
                  await document.documentElement.requestFullscreen();
                else
                  setNotice(
                    "Fullscreen is unavailable. Use your browser fullscreen control.",
                  );
              } catch {
                setNotice("Your browser did not allow fullscreen.");
              }
            }}
          >
            <Maximize size={16} />
            {t("FULLSCREEN")}
          </Button>
          <p className="muted">
            Auto uses a capped pixel ratio. Low disables shadows and
            postprocessing.
          </p>
        </section>
        <section>
          <h3>02 / {t("AUDIO")}</h3>
          {range("volume", "VOLUME")}
          {range("engineVolume", "Engine")}
          {range("effectsVolume", "Effects")}
          {range("musicVolume", "Music")}
          <p className="muted">
            Engine audio starts after your first interaction.
          </p>
        </section>
        <section>
          <h3>03 / {t("CONTROLS")}</h3>
          {range("sensitivity", "Steering sensitivity", 2)}
          {select("touchLayout", "Touch layout", [
            ["standard", "Steering left / pedals right"],
            ["swapped", "Pedals left / steering right"],
          ])}
          {select("language", "LANGUAGE", [
            ["en", "English"],
            ["ru", "Русский"],
            ["ky", "Кыргызча"],
          ])}
          <div className="key-guide">
            <span>
              <kbd>W A S D</kbd> Drive
            </span>
            <span>
              <kbd>SHIFT</kbd> Nitro
            </span>
            <span>
              <kbd>SPACE</kbd> Handbrake
            </span>
            <span>
              <kbd>C</kbd> Camera
            </span>
            <span>
              <kbd>R</kbd> Recover
            </span>
            <span>
              <kbd>H</kbd> Horn
            </span>
            <span>
              <kbd>ESC</kbd> Pause
            </span>
          </div>
        </section>
      </div>
      <div className="save-actions">
        <Button onClick={exportSave}>
          <Download size={16} />
          {t("EXPORT SAVE")}
        </Button>
        <Button onClick={() => file.current?.click()}>
          <Upload size={16} />
          {t("IMPORT SAVE")}
        </Button>
        <input
          hidden
          ref={file}
          aria-label="Import progress JSON"
          type="file"
          accept=".json,application/json"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f)
              setNotice(
                store.importSave(await f.text())
                  ? "Progress imported."
                  : "Invalid or unsupported save file.",
              );
            e.target.value = "";
          }}
        />
        <Button className="danger-button" onClick={() => setConfirm(true)}>
          {t("RESET PROGRESS")}
        </Button>
        <span className="notice" role="status">
          {notice}
        </span>
      </div>
      {confirm && (
        <div className="modal-shade">
          <div className="confirm-dialog">
            <h2>RESET YOUR LEGACY?</h2>
            <p>
              This removes your cars, credits and local records. Export a save
              first if you want to keep them.
            </p>
            <Button onClick={() => setConfirm(false)}>CANCEL</Button>
            <Button
              primary
              onClick={() => {
                store.reset();
                setConfirm(false);
                setNotice("Progress reset.");
              }}
            >
              RESET PROGRESS
            </Button>
          </div>
        </div>
      )}
    </main>
  );
}
