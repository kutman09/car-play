import { useState } from "react";
import { Check, Lock, Paintbrush, Wrench, ChevronRight } from "lucide-react";
import { cars, getCar } from "../config/cars";
import {
  getTunedCar,
  upgradeCategories,
  upgradeCost,
} from "../config/upgrades";
import { defaultCustomization, useGame } from "../stores/game";
import { useSession } from "../game/core/runtime";
import {
  Back,
  Button,
  SectionTitle,
  Stat,
  useT,
} from "../components/ui/Primitives";

export function Garage({
  preview,
  setPreview,
}: {
  preview: string;
  setPreview: (id: string) => void;
}) {
  const screen = useSession((s) => s.screen),
    navigate = useSession((s) => s.navigate),
    start = useSession((s) => s.start),
    store = useGame(),
    t = useT();
  const [tuning, setTuning] = useState(
      () => sessionStorage.getItem("apex-workshop") === "tuning",
    ),
    [notice, setNotice] = useState("");
  const car = getCar(preview),
    owned = store.profile.owned.includes(car.id),
    selected = store.profile.selected === car.id,
    upgrades = store.profile.upgrades[car.id] ?? {},
    tuned = getTunedCar(car, upgrades),
    custom = { ...defaultCustomization(car), ...store.profile.custom[car.id] };
  const selection = screen === "CAR_SELECTION",
    customizing = screen === "CUSTOMIZATION";
  const pick = () => {
    if (!owned) {
      setNotice(
        store.buyCar(car.id)
          ? "Added to your garage."
          : "Insufficient credits or driver level.",
      );
    } else {
      store.selectCar(car.id);
      setNotice("Ready to race.");
    }
  };
  return (
    <main className="garage-screen">
      <div className="garage-details">
        <Back onClick={() => navigate("MAIN_MENU")} />
        <SectionTitle
          index={selection ? "SELECT YOUR MACHINE" : "THE WORKSHOP"}
          title={
            customizing
              ? t("CUSTOMIZATION")
              : selection
                ? t("SELECT CAR")
                : t("Your garage")
          }
          sub={`${String(cars.findIndex((c) => c.id === preview) + 1).padStart(2, "0")} / 12 MACHINES`}
        />
        <div className="car-heading">
          <b className="class-badge">{car.class}</b>
          <h2>{car.name}</h2>
        </div>
        <span className="eyebrow">
          {car.shape.toUpperCase()}{" "}
          <span>
            / {car.drive} / {Math.round(tuned.mass)} KG
          </span>
        </span>
        <div className="garage-stats">
          <Stat
            label={t("TOP SPEED")}
            value={Math.round(tuned.maxSpeed)}
            unit="KM/H"
            percent={tuned.maxSpeed / 4}
          />
          <Stat
            label={t("ACCELERATION")}
            value={tuned.acceleration.toFixed(1)}
            unit="s 0–100"
            percent={100 - tuned.acceleration * 7}
          />
          <Stat
            label={t("HANDLING")}
            value={Math.round(tuned.grip * 35)}
            unit="/100"
            percent={tuned.grip * 35}
          />
        </div>
        <div className="garage-actions">
          <Button primary onClick={pick} disabled={selected}>
            {selected ? (
              <>
                <Check size={17} />
                {t("SELECTED")}
              </>
            ) : owned ? (
              t("SELECT CAR")
            ) : (
              <>
                {t("BUY CAR")} <span>{car.price.toLocaleString()} CR</span>
              </>
            )}
          </Button>
          {selection ? (
            <Button
              onClick={() => {
                store.selectCar(car.id);
                navigate("TRACK_SELECTION");
              }}
              disabled={!owned}
            >
              {t("CONTINUE")}
              <ChevronRight size={18} />
            </Button>
          ) : (
            <div className="action-pair">
              <Button
                disabled={!owned}
                onClick={() => {
                  sessionStorage.setItem(
                    "apex-workshop",
                    !tuning ? "tuning" : "",
                  );
                  setTuning(!tuning);
                  if (customizing) navigate("GARAGE");
                }}
              >
                <Wrench size={16} /> TUNING
              </Button>
              <Button
                disabled={!owned}
                onClick={() => {
                  sessionStorage.removeItem("apex-workshop");
                  setTuning(false);
                  navigate(customizing ? "GARAGE" : "CUSTOMIZATION");
                }}
              >
                <Paintbrush size={16} /> PAINT
              </Button>
            </div>
          )}
          {!selection && (
            <button
              className="text-button"
              disabled={!owned}
              onClick={() => {
                store.selectCar(car.id);
                start({
                  mode: "Free Drive",
                  track: "grand-circuit",
                  event: undefined,
                });
              }}
            >
              TAKE A TEST DRIVE ↗
            </button>
          )}
          <p className="notice" role="status">
            {notice}
          </p>
        </div>
      </div>
      <span className="orbit-hint">
        DRAG TO ORBIT <i /> SCROLL TO ZOOM
      </span>
      {tuning && owned && (
        <aside className="workshop-panel">
          <button
            className="close-workshop"
            onClick={() => {
              setTuning(false);
              sessionStorage.removeItem("apex-workshop");
            }}
          >
            CLOSE ×
          </button>
          <span className="eyebrow">PERFORMANCE LAB</span>
          <h2>BUILT TO GO FURTHER.</h2>
          {upgradeCategories.map((category) => {
            const level = upgrades[category] ?? 0,
              cost = upgradeCost(category, level);
            return (
              <div className="upgrade" key={category}>
                <div>
                  <strong>{category}</strong>
                  <span>
                    {[0, 1, 2].map((i) => (
                      <i className={i < level ? "on" : ""} key={i} />
                    ))}
                  </span>
                </div>
                <button
                  disabled={level >= 3 || store.profile.credits < cost}
                  onClick={() =>
                    setNotice(
                      store.upgrade(car.id, category)
                        ? `${category} upgraded.`
                        : "Upgrade unavailable.",
                    )
                  }
                >
                  {level >= 3 ? "MAX" : `${cost.toLocaleString()} CR +`}
                </button>
              </div>
            );
          })}
        </aside>
      )}
      {customizing && owned && (
        <aside className="workshop-panel custom-panel">
          <button className="close-workshop" onClick={() => navigate("GARAGE")}>
            CLOSE ×
          </button>
          <span className="eyebrow">MAKE IT YOURS</span>
          <h2>ONE OF ONE.</h2>
          {(["color", "secondary", "rim", "neon"] as const).map((key) => (
            <label key={key}>
              {
                {
                  color: "Body paint",
                  secondary: "Accent color",
                  rim: "Wheel finish",
                  neon: "Underglow",
                }[key]
              }
              <input
                aria-label={key}
                type="color"
                value={custom[key]}
                onChange={(e) =>
                  store.customize(car.id, { [key]: e.target.value })
                }
              />
            </label>
          ))}
          <label>
            Paint material
            <select
              value={custom.material}
              onChange={(e) =>
                store.customize(car.id, {
                  material: e.target.value as typeof custom.material,
                })
              }
            >
              {["metallic", "glossy", "matte", "carbon"].map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <label>
            Wheel design
            <select
              value={custom.rimStyle}
              onChange={(e) =>
                store.customize(car.id, { rimStyle: +e.target.value })
              }
            >
              <option value={0}>Forged five-spoke</option>
              <option value={1}>Touring eight-spoke</option>
            </select>
          </label>
          <label>
            Glass tint
            <input
              type="range"
              min="0"
              max="1"
              step=".05"
              value={custom.tint}
              onChange={(e) =>
                store.customize(car.id, { tint: +e.target.value })
              }
            />
          </label>
          {(["stripes", "spoiler"] as const).map((key) => (
            <label key={key}>
              {key === "stripes" ? "Racing stripes" : "Rear wing"}
              <input
                type="checkbox"
                checked={custom[key]}
                onChange={(e) =>
                  store.customize(car.id, { [key]: e.target.checked })
                }
              />
            </label>
          ))}
          <p className="muted">Changes saved automatically to this car.</p>
        </aside>
      )}
      <div className="car-carousel">
        {cars.map((c, i) => {
          const has = store.profile.owned.includes(c.id);
          return (
            <button
              aria-label={`Preview ${c.name}`}
              key={c.id}
              onClick={() => {
                setPreview(c.id);
                setNotice("");
              }}
              className={`car-card ${c.id === preview ? "active" : ""}`}
            >
              <div>
                <span>{String(i + 1).padStart(2, "0")}</span>
                <b>{c.class}</b>
              </div>
              <div
                className={`car-silhouette ${c.shape}`}
                style={{ "--paint": c.color } as React.CSSProperties}
              >
                <i />
                <i />
              </div>
              <strong>{c.name}</strong>
              <small>
                {has ? (
                  <>
                    <Check size={10} /> {t("OWNED")}
                  </>
                ) : (
                  <>
                    <Lock size={10} /> {c.price.toLocaleString()} CR
                  </>
                )}
              </small>
            </button>
          );
        })}
      </div>
    </main>
  );
}
