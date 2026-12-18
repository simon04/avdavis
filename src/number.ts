export function format(
  number: number | undefined,
  { width = 4, digits = 0, unit = "", factor = 1 } = {},
) {
  if (typeof number === "number") {
    number *= factor;
    const sign = Math.sign(number) >= 0 ? "+" : "\u2212";
    const string = Math.abs(number).toFixed(digits);
    const padding = "0".repeat(Math.max(0, width - string.length));
    return sign + padding + string + (unit ? `\u2009${unit}` : "");
  } else {
    return ":" + "-".repeat(width);
  }
}

const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

/** e.g. "5 minutes ago", "yesterday" */
export function relativeTime(date: Date, now = Date.now()): string {
  const seconds = (date.getTime() - now) / 1000;
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];
  for (const [unit, s] of units) {
    if (Math.abs(seconds) >= s) return rtf.format(Math.round(seconds / s), unit);
  }
  return rtf.format(Math.round(seconds), "second");
}

const compass = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

/** Converts a wind direction in degrees (where the wind comes from) into a compass point. */
export function compassPoint(degrees: number): string {
  return compass[Math.round((((degrees % 360) + 360) % 360) / 45) % 8]!;
}
