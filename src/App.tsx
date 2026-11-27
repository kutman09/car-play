import {
  Component,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import {
  Settings,
  Volume2,
  VolumeX,
  ChevronDown,
  UserRound,
  Maximize,
  ArrowUpRight,
} from "lucide-react";
import gsap from "gsap";
import { GameCanvas } from "./scenes/GameCanvas";
import { MainMenu } from "./screens/MainMenu";
import { Garage } from "./screens/Garage";
import { TrackSelection } from "./screens/TrackSelection";
import {
  Career,
  Leaderboard,
  SettingsScreen,
} from "./screens/SecondaryScreens";
import { RaceHUD } from "./components/hud/RaceHUD";
import { PauseOverlay, Results } from "./screens/RaceOverlays";
import { useSession, runtime } from "./game/core/runtime";
import type { Screen } from "./game/core/runtime";
import { useGame } from "./stores/game";
import { input } from "./game/input/InputManager";
import { audio } from "./game/audio/audio";
import { useT } from "./components/ui/Primitives";
import "./styles/index.css";

// Keep the WebGL capability failure visible even when the renderer cannot mount.
function webglAvailable() {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}
export class ErrorBoundary extends Component<
  { children: ReactNode },
  { error: string }
> {
  state = { error: "" };
  static getDerivedStateFromError(e: Error) {
    return { error: e.message };
  }
  render() {
    return this.state.error ? (
      <div className="error-screen">
        <span className="eyebrow">APEX VELOCITY / PIT STOP</span>
        <h1>LET’S GET YOU BACK ON TRACK.</h1>
        <p>{this.state.error}</p>
        <button className="button-primary" onClick={() => location.reload()}>
          RELOAD GAME <ArrowUpRight size={18} />
        </button>
      </div>
    ) : (
      this.props.children
    );
  }
}
function App() {
  const screen = useSession((s) => s.screen),
    navigate = useSession((s) => s.navigate),
    profile = useGame((s) => s.profile),
    settings = useGame((s) => s.settings),
    update = useGame((s) => s.updateSettings),
    saveError = useGame((s) => s.saveError),
    t = useT();
  const [preview, setPreview] = useState(profile.selected),
    [contextLost, setContextLost] = useState(false),
    [ready, setReady] = useState(false),
    [supported] = useState(webglAvailable),
    root = useRef<HTMLDivElement>(null);
  const racing = ["COUNTDOWN", "RACING", "PAUSED", "RESULTS"].includes(screen);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 900);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (screen === "MAIN_MENU") setPreview(useGame.getState().profile.selected);
  }, [screen]);
  useLayoutEffect(() => {
    if (!root.current || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".screen-layer",
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.45, ease: "power2.out" },
      );
    }, root);
    return () => ctx.revert();
  }, [screen]);
  useEffect(
    () =>
      input.bind((key) => {
        const session = useSession.getState();
        if (key === "Escape") {
          if (session.screen === "PAUSED") session.resume();
          else session.pause();
        }
        if (key === "Blur" && ["RACING", "COUNTDOWN"].includes(session.screen))
          session.pause();
        if (key === "KeyR" && session.screen === "RACING") runtime.reset++;
        if (key === "KeyC" && session.screen === "RACING") runtime.camera++;
        if (key === "KeyH" && session.screen === "RACING")
          audio.tone(220, 0.35, 0.1 * useGame.getState().settings.volume);
      }),
    [],
  );
  useEffect(() => {
    const onLost = () => setContextLost(true);
    window.addEventListener("apex-context-lost", onLost);
    return () => window.removeEventListener("apex-context-lost", onLost);
  }, []);
  useEffect(() => {
    if (screen !== "RACING") audio.mute();
    audio.setMenu(!racing);
  }, [screen, racing, settings.volume, settings.musicVolume]);
  if (!supported || contextLost)
    return (
      <div className="error-screen">
        <h1>
          {contextLost ? "GRAPHICS CONNECTION LOST." : "WEBGL 2 IS REQUIRED."}
        </h1>
        <p>
          {contextLost
            ? "Your browser released the graphics context. Reload to reconnect. Your progress is saved."
            : "Enable hardware acceleration or open the game in a WebGL 2 compatible browser."}
        </p>
        <button className="button-primary" onClick={() => location.reload()}>
          RELOAD GAME
        </button>
      </div>
    );
  return (
    <div
      className={`app ${racing ? "race-app" : ""}`}
      ref={root}
      onPointerDown={() => audio.unlock()}
    >
      <GameCanvas preview={preview} />
      {!racing && (
        <>
          <div className="menu-scrim" />
          <header className="header">
            <button
              className="brand"
              aria-label="APEX VELOCITY home"
              onClick={() => navigate("MAIN_MENU")}
            >
              <svg viewBox="0 0 38 38">
                <path
                  d="M2 31 19 4 36 31H26L19 19 12 31Z"
                  fill="currentColor"
                />
                <path d="m19 27 3 4h-6Z" fill="currentColor" />
              </svg>
              <span>
                APEX<small>VELOCITY</small>
              </span>
            </button>
            <nav>
              {(
                ["MAIN_MENU", "GARAGE", "CAREER", "LEADERBOARD"] as Screen[]
              ).map((s, i) => (
                <button
                  key={s}
                  className={
                    screen === s ||
                    (s === "GARAGE" && screen === "CUSTOMIZATION")
                      ? "active"
                      : ""
                  }
                  onClick={() => {
                    setPreview(profile.selected);
                    navigate(s);
                  }}
                >
                  <span>0{i + 1}</span>
                  {t(s === "MAIN_MENU" ? "PLAY" : s)}
                </button>
              ))}
            </nav>
            <div className="profile-bar">
              <div className="credits">
                <span className="credit-symbol">₡</span>
                <strong>{profile.credits.toLocaleString()}</strong>
                <small>CR</small>
              </div>
              <div className="driver">
                <div className="avatar">
                  <UserRound size={19} />
                  <b>{1 + Math.floor(profile.xp / 1000)}</b>
                </div>
                <div>
                  <strong>ROOKIE DRIVER</strong>
                  <div className="xp-bar">
                    <i style={{ width: `${(profile.xp % 1000) / 10}%` }} />
                  </div>
                </div>
                <ChevronDown size={13} />
              </div>
              <button
                className="icon-button"
                aria-label={
                  settings.volume === 0 ? "Unmute sound" : "Mute sound"
                }
                onClick={() =>
                  update({ volume: settings.volume === 0 ? 0.45 : 0 })
                }
              >
                {settings.volume === 0 ? (
                  <VolumeX size={19} />
                ) : (
                  <Volume2 size={19} />
                )}
              </button>
              <button
                className={`icon-button ${screen === "SETTINGS" ? "lime" : ""}`}
                aria-label="Settings"
                onClick={() => navigate("SETTINGS")}
              >
                <Settings size={19} />
              </button>
            </div>
          </header>
        </>
      )}
      <div className="screen-layer" key={screen}>
        {screen === "MAIN_MENU" && <MainMenu />}
        {["GARAGE", "CUSTOMIZATION", "CAR_SELECTION"].includes(screen) && (
          <Garage preview={preview} setPreview={setPreview} />
        )}
        {screen === "TRACK_SELECTION" && <TrackSelection />}
        {screen === "CAREER" && <Career />}
        {screen === "LEADERBOARD" && <Leaderboard />}
        {screen === "SETTINGS" && <SettingsScreen />}
        {["RACING", "COUNTDOWN", "PAUSED"].includes(screen) && <RaceHUD />}
        {screen === "PAUSED" && <PauseOverlay />}
        {screen === "RESULTS" && <Results />}
      </div>
      {!racing && (
        <footer className="footer">
          <span>
            <i className="live-dot" /> ALL SYSTEMS GO <b>BUILD 1.0</b>
          </span>
          <span className="footer-center">PRECISION IS A STATE OF MIND.</span>
          <button
            onClick={() => {
              if (document.documentElement.requestFullscreen)
                void document.documentElement
                  .requestFullscreen()
                  .catch(() => {});
            }}
          >
            <Maximize size={13} /> FULLSCREEN
          </button>
          <span className="footer-time">AV / 2026</span>
        </footer>
      )}
      {saveError && <div className="save-warning">{saveError}</div>}
      {!ready && (
        <div className="loading-screen">
          <div className="loading-brand">
            APEX<span>VELOCITY</span>
          </div>
          <div className="loading-bar">
            <i />
          </div>
          <span>WARMING UP THE ENGINE</span>
        </div>
      )}
    </div>
  );
}
export default function Root() {
  return (
    <ErrorBoundary>
      <Suspense
        fallback={
          <div className="loading-screen">INITIALIZING APEX VELOCITY</div>
        }
      >
        <App />
      </Suspense>
    </ErrorBoundary>
  );
}
