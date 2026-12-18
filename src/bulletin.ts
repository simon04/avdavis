// Minimal subset of the CAAMLv6 avalanche bulletin JSON as published on avalanche.report
// https://www.caaml.org/Schemas/BulletinEAWS/v6.0/json/CAAMLv6_BulletinEAWS.json

export type DangerRatingValue =
  | "low"
  | "moderate"
  | "considerable"
  | "high"
  | "very_high"
  | "no_snow"
  | "no_rating";

export type ValidTimePeriod = "all_day" | "earlier" | "later";

export type AvalancheProblemType =
  | "new_snow"
  | "wind_slab"
  | "persistent_weak_layers"
  | "wet_snow"
  | "gliding_snow"
  | "cornices"
  | "favourable_situation"
  | "no_distinct_avalanche_problem";

export interface Elevation {
  lowerBound?: string;
  upperBound?: string;
}

export interface DangerRating {
  mainValue: DangerRatingValue;
  elevation?: Elevation;
  validTimePeriod?: ValidTimePeriod;
}

export interface AvalancheProblem {
  problemType: AvalancheProblemType;
  elevation?: Elevation;
  validTimePeriod?: ValidTimePeriod;
  snowpackStability?: string;
  frequency?: string;
  avalancheSize?: number;
  aspects?: string[];
}

export interface Bulletin {
  bulletinID: string;
  publicationTime: string;
  validTime: { startTime: string; endTime: string };
  regions: { regionID: string; name: string }[];
  dangerRatings?: DangerRating[];
  avalancheProblems?: AvalancheProblem[];
  avalancheActivity?: { highlights?: string; comment?: string };
  snowpackStructure?: { comment?: string };
  tendency?: { tendencyType?: "decreasing" | "steady" | "increasing" }[];
}

export const LEVELS: Record<DangerRatingValue, { level: number; color: string; label: string }> = {
  no_rating: { level: 0, color: "#cccccc", label: "no rating" },
  no_snow: { level: 0, color: "#cccccc", label: "no snow" },
  low: { level: 1, color: "#ccff66", label: "low" },
  moderate: { level: 2, color: "#ffff00", label: "moderate" },
  considerable: { level: 3, color: "#ff9900", label: "considerable" },
  high: { level: 4, color: "#ff0000", label: "high" },
  very_high: { level: 5, color: "#000000", label: "very high" },
};

export const PROBLEMS: Record<AvalancheProblemType, string> = {
  new_snow: "new snow",
  wind_slab: "wind slab",
  persistent_weak_layers: "persistent weak layers",
  wet_snow: "wet snow",
  gliding_snow: "gliding snow",
  cornices: "cornices",
  favourable_situation: "favourable situation",
  no_distinct_avalanche_problem: "no distinct problem",
};

/**
 * The treeline is not a fixed elevation; in Tyrol it lies roughly between 1800 m and 2200 m.
 * Used only to decide which elevation band a station belongs to.
 */
export const TREELINE = 2000;

function bound(value: string | undefined): number | undefined {
  if (!value) return undefined;
  if (value === "treeline") return TREELINE;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

export function isInElevation(elevation: Elevation | undefined, altitude: number): boolean {
  const lo = bound(elevation?.lowerBound);
  const hi = bound(elevation?.upperBound);
  if (lo !== undefined && altitude < lo) return false;
  if (hi !== undefined && altitude >= hi) return false;
  return true;
}

export function formatElevation(elevation: Elevation | undefined): string {
  const f = (v: string) => (v === "treeline" ? "treeline" : `${v} m`);
  const { lowerBound: lo, upperBound: hi } = elevation ?? {};
  if (lo && hi) return `${f(lo)}–${f(hi)}`;
  if (lo) return `>${f(lo)}`;
  if (hi) return `<${f(hi)}`;
  return "all elevations";
}

const ASPECTS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

/** Orders aspects clockwise, starting after a gap (e.g. W NW N NE E). */
export function formatAspects(aspects: string[] = []): string {
  const set = new Set(aspects);
  if (set.size === 0 || set.size >= 8) return set.size ? "all aspects" : "";
  const start = ASPECTS.findIndex((a, i) => set.has(a) && !set.has(ASPECTS[(i + 7) % 8]!));
  return [...ASPECTS.slice(start), ...ASPECTS.slice(0, start)].filter((a) => set.has(a)).join(" ");
}

export function maxRating(ratings: DangerRating[]): DangerRatingValue | undefined {
  return ratings.map((r) => r.mainValue).sort((a, b) => LEVELS[b].level - LEVELS[a].level)[0];
}

/** Highest danger rating applying to the given altitude (over all time periods). */
export function dangerAt(bulletin: Bulletin, altitude?: number): DangerRatingValue | undefined {
  const ratings = (bulletin.dangerRatings ?? []).filter(
    (r) => altitude === undefined || isInElevation(r.elevation, altitude),
  );
  return maxRating(ratings);
}

export function problemsAt(bulletin: Bulletin, altitude?: number): AvalancheProblem[] {
  return (bulletin.avalancheProblems ?? []).filter(
    (p) => altitude === undefined || isInElevation(p.elevation, altitude),
  );
}

/** Today's date (local time) as YYYY-MM-DD; today's bulletin describes the conditions the stations measure. */
export function today(): string {
  return new Date().toLocaleDateString("sv");
}

export function shiftDate(date: string, days: number): string {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function bulletinURL(date: string, lang = "en"): string {
  return `https://avalanche.report/bulletins/${date}/${date}_AT-07_${lang}_CAAMLv6.json`;
}

export function newAvaTimesURL(date: string, regionID: string): string {
  const p = new URLSearchParams({ date, region: regionID });
  return `https://eaws-bulletin-map.legner.me/new-ava-times.html?${p}`;
}

export async function fetchBulletins(date: string): Promise<Bulletin[]> {
  const response = await fetch(bulletinURL(date));
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
  const json: { bulletins: Bulletin[] } = await response.json();
  return json.bulletins;
}
