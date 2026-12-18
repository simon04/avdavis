import {
  type AvalancheProblem,
  type Bulletin,
  type DangerRatingValue,
  dangerAt,
  PROBLEMS,
  problemsAt,
} from "./bulletin.ts";
import type { MicroRegionLookup } from "./regions.ts";

export interface Hint {
  /** short label, e.g. "wind slab" */
  label: string;
  /** explanation */
  text: string;
  /** whether the hint confirms an avalanche problem of the bulletin */
  confirms?: AvalancheProblem["problemType"];
}

export interface Station {
  feature: Geo.Feature;
  id: string;
  name: string;
  /** e.g. "AT-07-14 Kitzbüheler Alpen Ost" */
  region: string;
  altitude: number;
  longitude: number;
  latitude: number;
  outdated: boolean;
  microRegion?: string;
  bulletin?: Bulletin;
  danger?: DangerRatingValue;
  problems: AvalancheProblem[];
  hints: Hint[];
}

const OUTDATED_MS = 3 * 60 * 60 * 1000;

/** Plausible measurement ranges, to ignore sensor glitches. */
const PLAUSIBLE: Partial<Record<keyof Geo.Properties, [number, number]>> = {
  LT: [-45, 40],
  LT_MIN: [-45, 40],
  LT_MAX: [-45, 40],
  OFT: [-45, 5],
  TD: [-60, 30],
  HS: [0, 1500],
  HSD24: [-150, 200],
  HSD48: [-200, 300],
  HSD72: [-250, 400],
  WG: [0, 250],
  WG_BOE: [0, 300],
  N24: [0, 300],
};

/** Drops implausible values (sensor glitches such as a −75 °C snow surface). */
function sanitize(properties: Geo.Properties): Geo.Properties {
  const p = { ...properties };
  for (const [key, [min, max]] of Object.entries(PLAUSIBLE) as [keyof Geo.Properties, number[]][]) {
    const v = p[key];
    if (typeof v === "number" && (!Number.isFinite(v) || v < min! || v > max!)) delete p[key];
  }
  return p;
}

export function toStation(raw: Geo.Feature, microRegionAt?: MicroRegionLookup): Station {
  const [longitude = 0, latitude = 0, altitude = 0] = raw.geometry.coordinates;
  const p = sanitize(raw.properties);
  const feature = { ...raw, properties: p };
  return {
    feature,
    id: feature.id,
    name: p.name,
    region: p["LWD-Region"],
    altitude: Math.round(altitude),
    longitude,
    latitude,
    outdated: !p.date || new Date(p.date).getTime() + OUTDATED_MS < Date.now(),
    microRegion: microRegionAt?.(longitude, latitude),
    problems: [],
    hints: weatherHints(p),
  };
}

/** Assigns the bulletin covering the station's micro-region (falling back to its LWD region). */
export function withBulletin(station: Station, bulletins: Bulletin[]): Station {
  // "LWD-Region" is either a region (AT-07-14) or a micro-region (AT-07-02-01)
  const lwdRegion = station.region.split(" ")[0] ?? "";
  const bulletin =
    bulletins.find((b) => b.regions.some((r) => r.regionID === station.microRegion)) ??
    bulletins.find((b) =>
      b.regions.some((r) => r.regionID === lwdRegion || r.regionID.startsWith(lwdRegion + "-")),
    );
  if (!bulletin) return station;
  const problems = problemsAt(bulletin, station.altitude);
  return {
    ...station,
    bulletin,
    danger: dangerAt(bulletin, station.altitude),
    problems,
    hints: [...problemHints(station.feature.properties, problems), ...station.hints],
  };
}

const round = (x: number) => Math.round(x);

/** Measurements that support an avalanche problem stated in the bulletin. */
function problemHints(p: Geo.Properties, problems: AvalancheProblem[]): Hint[] {
  const hints: Hint[] = [];
  for (const { problemType } of problems) {
    const label = PROBLEMS[problemType];
    if (problemType === "new_snow" && (p.HSD24 ?? 0) >= 10) {
      hints.push({
        label,
        text: `${round(p.HSD24!)} cm new snow within 24 h`,
        confirms: problemType,
      });
    } else if (problemType === "wind_slab" && ((p.WG_BOE ?? 0) >= 40 || (p.WG ?? 0) >= 25)) {
      hints.push({
        label,
        text: `wind ${round(p.WG ?? 0)} km/h, gusts ${round(p.WG_BOE ?? p.WG ?? 0)} km/h`,
        confirms: problemType,
      });
    } else if (problemType === "wet_snow" && (p.LT_MAX ?? p.LT ?? -99) > 0 && (p.HS ?? 0) > 0) {
      hints.push({
        label,
        text: `air temperature up to ${(p.LT_MAX ?? p.LT)!.toFixed(1)} °C`,
        confirms: problemType,
      });
    } else if (problemType === "gliding_snow" && (p.GS_O ?? -99) >= -0.5 && (p.HS ?? 0) > 50) {
      hints.push({
        label,
        text: `snow base at ${p.GS_O!.toFixed(1)} °C under ${round(p.HS!)} cm of snow`,
        confirms: problemType,
      });
    }
  }
  return hints;
}

/** Noteworthy weather situations, independent of the bulletin. */
function weatherHints(p: Geo.Properties): Hint[] {
  const hints: Hint[] = [];
  if (p.OFT !== undefined && p.TD !== undefined && p.OFT < p.TD && p.OFT < 0) {
    hints.push({
      label: "surface hoar",
      text: `snow surface ${p.OFT.toFixed(1)} °C below dew point ${p.TD.toFixed(1)} °C`,
    });
  }
  if ((p.N24 ?? 0) > 1 && (p.LT ?? -99) > 1 && (p.HS ?? 0) > 0) {
    hints.push({
      label: "rain on snow",
      text: `${p.N24!.toFixed(1)} mm precipitation at ${p.LT!.toFixed(1)} °C`,
    });
  }
  if ((p.HSD24 ?? 0) >= 30) {
    hints.push({ label: "heavy snowfall", text: `${round(p.HSD24!)} cm within 24 h` });
  }
  if ((p.WG_BOE ?? 0) >= 80) {
    hints.push({ label: "storm", text: `gusts up to ${round(p.WG_BOE!)} km/h` });
  }
  return hints;
}
