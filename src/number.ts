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

const compass = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

/** Converts a wind direction in degrees (where the wind comes from) into a compass point. */
export function compassPoint(degrees: number): string {
  return compass[Math.round((((degrees % 360) + 360) % 360) / 45) % 8]!;
}
