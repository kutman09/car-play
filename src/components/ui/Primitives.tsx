import type { ButtonHTMLAttributes, ReactNode } from "react";
import { ArrowUpRight, ChevronLeft } from "lucide-react";
import { audio } from "../../game/audio/audio";
import { useGame } from "../../stores/game";
import { tr } from "../../i18n";
export function useT() {
  const language = useGame((s) => s.settings.language);
  return (key: string) => tr(language, key);
}
export function Button({
  children,
  primary = false,
  className = "",
  onClick,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { primary?: boolean }) {
  return (
    <button
      {...props}
      className={`${primary ? "button-primary" : "button-secondary"} ${className}`}
      onClick={(e) => {
        audio.click();
        onClick?.(e);
      }}
    >
      {children}
    </button>
  );
}
export function Back({ onClick }: { onClick: () => void }) {
  const t = useT();
  return (
    <button className="back" onClick={onClick}>
      <ChevronLeft size={17} />
      {t("BACK")}
    </button>
  );
}
export function SectionTitle({
  index,
  title,
  sub,
}: {
  index: string;
  title: string;
  sub?: string;
}) {
  return (
    <div className="section-title">
      <span className="eyebrow">
        APEX VELOCITY <span>/ {index}</span>
      </span>
      <h1>
        {title}
        <span className="lime">.</span>
      </h1>
      {sub && <p>{sub}</p>}
    </div>
  );
}
export function Stat({
  label,
  value,
  unit,
  percent,
}: {
  label: string;
  value: ReactNode;
  unit?: string;
  percent?: number;
}) {
  return (
    <div className="stat">
      <span>{label}</span>
      <strong>
        {value}
        <small>{unit}</small>
      </strong>
      {percent !== undefined && (
        <div className="stat-track">
          <i style={{ width: `${Math.min(100, percent)}%` }} />
        </div>
      )}
    </div>
  );
}
export function Arrow() {
  return <ArrowUpRight size={21} />;
}
export function TrackMap({
  points,
  color = "#d7ff00",
  className = "",
}: {
  points: [number, number][];
  color?: string;
  className?: string;
}) {
  const xs = points.map((p) => p[0]),
    zs = points.map((p) => p[1]),
    minX = Math.min(...xs),
    minZ = Math.min(...zs),
    w = Math.max(...xs) - minX,
    h = Math.max(...zs) - minZ;
  const coords = points
    .map(
      (p) =>
        `${15 + ((p[0] - minX) / Math.max(w, h)) * 170},${15 + ((p[1] - minZ) / Math.max(w, h)) * 135}`,
    )
    .join(" ");
  return (
    <svg
      className={`track-map ${className}`}
      viewBox="0 0 210 165"
      aria-label="Track layout"
    >
      <polyline
        points={`${coords} ${coords.split(" ")[0]}`}
        fill="none"
        stroke={color}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <circle
        cx={15 + ((points[0][0] - minX) / Math.max(w, h)) * 170}
        cy={15 + ((points[0][1] - minZ) / Math.max(w, h)) * 135}
        r={4}
        fill="white"
      />
    </svg>
  );
}
