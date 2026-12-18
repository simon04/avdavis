type Ring = number[][];
type Polygon = Ring[];

interface MicroRegion {
  id: string;
  polygons: Polygon[];
}

/** Ray casting point-in-ring test */
function inRing([x, y]: [number, number], ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i] as [number, number];
    const [xj, yj] = ring[j] as [number, number];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function inPolygon(point: [number, number], [outer, ...holes]: Polygon): boolean {
  return !!outer && inRing(point, outer) && !holes.some((h) => inRing(point, h));
}

export type MicroRegionLookup = (lon: number, lat: number) => string | undefined;

/** Loads the micro-region geometries (lazily, ~0.5 MB) and returns a point → micro-region ID lookup. */
export async function loadMicroRegions(): Promise<MicroRegionLookup> {
  const { default: regions } = await import("@eaws/micro-regions/AT-07_micro-regions.geojson.json");
  // only currently valid micro-regions (regions are versioned via start_date/end_date)
  const microRegions: MicroRegion[] = (
    regions as {
      features: {
        properties: { id: string; end_date: string | null };
        geometry: { type: "Polygon" | "MultiPolygon"; coordinates: unknown };
      }[];
    }
  ).features
    .filter((f) => !f.properties.end_date)
    .map((f) => ({
      id: f.properties.id,
      polygons:
        f.geometry.type === "Polygon"
          ? [f.geometry.coordinates as Polygon]
          : (f.geometry.coordinates as Polygon[]),
    }));
  return (lon, lat) =>
    microRegions.find((r) => r.polygons.some((p) => inPolygon([lon, lat], p)))?.id;
}
