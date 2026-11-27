export type Drive = "FWD" | "RWD" | "AWD";
export type RaceMode =
  "quick" | "career" | "drift" | "time-trial" | "free-drive" | "elimination";

export interface Car {
  id: string;
  name: string;
  class: "C" | "B" | "A" | "S" | "S+";
  maxSpeed: number;
  acceleration: number;
  price: number;
  mass: number;
  drive: Drive;
  shape: string;
  color: string;
  power: number;
  grip: number;
  unlock: number;
  brake: number;
  suspension: number;
  damping: number;
  nitro: number;
  length: number;
  width: number;
  engineTone: number;
}

export interface Track {
  id: string;
  name: string;
  subtitle: string;
  color: string;
  sky: string;
  ground: string;
  points: [number, number][];
  width: number;
  unlock: number;
}

export interface Customization {
  color: string;
  rim: string;
  secondary: string;
  neon: string;
  stripes: boolean;
  spoiler: boolean;
  material: "metallic" | "glossy" | "matte" | "carbon";
  tint: number;
  rimStyle: number;
}

export interface Result {
  id: string;
  track: string;
  car: string;
  mode: string;
  position: number;
  time: number;
  drift: number;
  reward?: number;
  distance: number;
  maxSpeed: number;
  event?: number;
  success: boolean;
}

export interface Profile {
  credits: number;
  xp: number;
  owned: string[];
  selected: string;
  upgrades: Record<string, Record<string, number>>;
  custom: Record<string, Customization>;
  records: Record<string, number>;
  results: Result[];
  claimed: string[];
  career: number;
  stats: { races: number; wins: number; distance: number; maxSpeed: number };
  achievements: string[];
}

export interface Settings {
  quality: "auto" | "low" | "medium" | "high" | "ultra";
  volume: number;
  engineVolume: number;
  effectsVolume: number;
  musicVolume: number;
  language: "en" | "ru" | "ky";
  sensitivity: number;
  shake: boolean;
  touchLayout: "standard" | "swapped";
  weather: "clear" | "fog" | "rain";
}

export interface CareerEvent {
  id: number;
  name: string;
  track: string;
  mode: RaceMode;
  laps: number;
  target: number;
  unlock: number;
  description: string;
}
