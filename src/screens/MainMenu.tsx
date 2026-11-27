import {
  Flag,
  ArrowUpRight,
  Radio,
  Route,
  ChevronRight,
  Gamepad2,
} from "lucide-react";
import { useSession } from "../game/core/runtime";
import { useGame } from "../stores/game";
import { getCar } from "../config/cars";
import { Button, useT } from "../components/ui/Primitives";
export function MainMenu() {
  const navigate = useSession((s) => s.navigate),
    start = useSession((s) => s.start),
    profile = useGame((s) => s.profile),
    car = getCar(profile.selected),
    t = useT();
  return (
    <main className="lobby">
      <div className="lobby-side">
        <span>01</span>
        <i />
        <span className="vertical-text">THE STREETS ARE CALLING</span>
      </div>
      <div className="hero-copy">
        <div className="season">
          <span className="live-dot" /> VOLUME 01 <i /> AFTER HOURS
        </div>
        <h1>
          {t("FIND YOUR LIMIT.").split(" ").slice(0, -1).join(" ")}
          <br />
          <em>{t("FIND YOUR LIMIT.").split(" ").slice(-1)}</em>
        </h1>
        <p>
          No limits. No second chances.
          <br />
          Just you, the asphalt, and the next apex.
        </p>
        <Button
          primary
          className="race-cta"
          onClick={() => navigate("CAR_SELECTION")}
        >
          <span>
            <Flag size={19} />
            {t("RACE NOW")}
          </span>
          <ArrowUpRight size={25} />
        </Button>
        <div className="hero-controls">
          <Gamepad2 size={16} />
          <span>KEYBOARD · CONTROLLER · TOUCH</span>
        </div>
      </div>
      <div className="car-callout">
        <span className="eyebrow">
          YOUR CURRENT RIDE <span>/ 01</span>
        </span>
        <div>
          <h2>{car.name.toUpperCase()}</h2>
          <b>{car.class}</b>
        </div>
        <p>
          {car.drive} <i /> {car.maxSpeed} KM/H <i />{" "}
          {car.acceleration.toFixed(1)}s 0–100
        </p>
        <button onClick={() => navigate("GARAGE")}>
          ENTER GARAGE <ChevronRight size={14} />
        </button>
      </div>
      <div className="mode-tiles">
        <button
          className="mode-tile featured"
          onClick={() => navigate("CAREER")}
        >
          <div className="tile-top">
            <span className="eyebrow">BUILD YOUR LEGACY</span>
            <Flag size={20} />
          </div>
          <h3>{t("CAREER")}</h3>
          <div className="tile-bottom">
            <span>20 EVENTS · ONE WAY TO THE TOP</span>
            <ArrowUpRight size={20} />
          </div>
          <span className="tile-lines" />
        </button>
        <button className="mode-tile" onClick={() => navigate("CAR_SELECTION")}>
          <div className="tile-top">
            <span className="eyebrow">STRAIGHT TO THE STARTING LINE</span>
            <Route size={20} />
          </div>
          <h3>{t("QUICK RACE")}</h3>
          <div className="tile-bottom">
            <span>YOUR CAR. YOUR TRACK. YOUR RULES.</span>
            <ArrowUpRight size={20} />
          </div>
        </button>
        <button
          className="mode-tile free-tile"
          onClick={() =>
            start({ mode: "Free Drive", laps: 1, event: undefined })
          }
        >
          <div className="tile-top">
            <span className="eyebrow">TAKE THE LONG WAY HOME</span>
            <Radio size={20} />
          </div>
          <h3>{t("Free Drive").toUpperCase()}</h3>
          <div className="tile-bottom">
            <span>NO CLOCK. JUST THE DRIVE.</span>
            <ArrowUpRight size={20} />
          </div>
        </button>
      </div>
    </main>
  );
}
