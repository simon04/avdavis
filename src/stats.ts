import type { Station } from "./station.ts";

export interface StationRecord {
  label: string;
  station: Station;
  value: string;
}

type Key = keyof Geo.Properties;

export function value(station: Station, key: Key): number | undefined {
  const v = station.feature.properties[key];
  return typeof v === "number" && Number.isFinite(v) ? v : undefined;
}

function extreme(
  stations: Station[],
  key: Key,
  direction: 1 | -1,
): { station: Station; value: number } | undefined {
  let best: { station: Station; value: number } | undefined;
  for (const station of stations) {
    const v = value(station, key);
    if (v === undefined) continue;
    if (!best || direction * v > direction * best.value) best = { station, value: v };
  }
  return best;
}

/** Superlatives among the current (not outdated) measurements. */
export function records(stations: Station[]): StationRecord[] {
  const current = stations.filter((s) => !s.outdated);
  const defs: [string, Key, 1 | -1, (v: number) => string][] = [
    ["most new snow (24 h)", "HSD24", 1, (v) => `+${v.toFixed(0)} cm`],
    ["most new snow (72 h)", "HSD72", 1, (v) => `+${v.toFixed(0)} cm`],
    ["deepest snow", "HS", 1, (v) => `${v.toFixed(0)} cm`],
    ["strongest gust", "WG_BOE", 1, (v) => `${v.toFixed(0)} km/h`],
    ["coldest", "LT", -1, (v) => `${v.toFixed(1)} °C`],
    ["warmest", "LT", 1, (v) => `${v.toFixed(1)} °C`],
    ["coldest snow surface", "OFT", -1, (v) => `${v.toFixed(1)} °C`],
    ["wettest (24 h)", "N24", 1, (v) => `${v.toFixed(1)} mm`],
  ];
  return defs.flatMap(([label, key, direction, format]) => {
    const e = extreme(current, key, direction);
    return e && e.value !== 0 ? [{ label, station: e.station, value: format(e.value) }] : [];
  });
}

export interface Regression {
  /** °C at sea level */
  intercept: number;
  /** °C per metre */
  slope: number;
  /** number of stations used */
  n: number;
  /** coefficient of determination */
  r2: number;
}

/** Least-squares fit of a measured value against station altitude. */
export function regression(stations: Station[], key: Key): Regression | undefined {
  const points = stations
    .filter((s) => !s.outdated)
    .map((s) => [s.altitude, value(s, key)] as const)
    .filter((p): p is readonly [number, number] => typeof p[1] === "number");
  const n = points.length;
  if (n < 5) return;
  const mx = points.reduce((a, [x]) => a + x, 0) / n;
  const my = points.reduce((a, [, y]) => a + y, 0) / n;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (const [x, y] of points) {
    sxy += (x - mx) * (y - my);
    sxx += (x - mx) ** 2;
    syy += (y - my) ** 2;
  }
  const slope = sxy / sxx;
  return { slope, intercept: my - slope * mx, n, r2: syy ? sxy ** 2 / (sxx * syy) : 0 };
}

/** Altitude at which the air temperature fit crosses 0 °C, if the atmosphere cools with height. */
export function freezingLevel(r: Regression): number | undefined {
  if (r.slope >= 0) return;
  return -r.intercept / r.slope;
}
