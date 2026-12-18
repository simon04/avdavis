<script setup lang="ts">
import { computed, ref } from "vue";
import type { Station } from "./station.ts";
import { regression, value } from "./stats.ts";
import { LEVELS } from "./bulletin.ts";

const props = defineProps<{ stations: Station[] }>();

const PARAMETERS = {
  HS: { label: "Snow height", unit: "cm" },
  HSD24: { label: "Δ24h", unit: "cm" },
  HSD72: { label: "Δ72h", unit: "cm" },
  LT: { label: "Air temperature", unit: "°C" },
  OFT: { label: "Snow surface temperature", unit: "°C" },
  WG_BOE: { label: "Wind gust", unit: "km/h" },
} as const satisfies Partial<Record<keyof Geo.Properties, { label: string; unit: string }>>;
type Parameter = keyof typeof PARAMETERS;

const parameter = ref<Parameter>("HS");

const W = 800;
const H = 360;
const M = { top: 10, right: 10, bottom: 30, left: 50 };

const points = computed(() =>
  props.stations
    .filter((s) => !s.outdated)
    .map((s) => ({ station: s, value: value(s, parameter.value) }))
    .filter((p): p is { station: Station; value: number } => typeof p.value === "number"),
);

function niceRange(values: number[]): [number, number] {
  let lo = Math.min(0, ...values);
  let hi = Math.max(1, ...values);
  const step = 10 ** Math.floor(Math.log10(hi - lo));
  lo = Math.floor(lo / step) * step;
  hi = Math.ceil(hi / step) * step;
  return [lo, hi];
}

const xRange = computed(() => niceRange(points.value.map((p) => p.value)));
const yRange = computed<[number, number]>(() => {
  const alts = props.stations.map((s) => s.altitude);
  return [Math.floor(Math.min(...alts) / 500) * 500, Math.ceil(Math.max(...alts) / 500) * 500];
});

const x = (v: number) =>
  M.left + ((v - xRange.value[0]) / (xRange.value[1] - xRange.value[0])) * (W - M.left - M.right);
const y = (a: number) =>
  H -
  M.bottom -
  ((a - yRange.value[0]) / (yRange.value[1] - yRange.value[0])) * (H - M.top - M.bottom);

const xTicks = computed(() => {
  const [lo, hi] = xRange.value;
  let step = 10 ** Math.floor(Math.log10(hi - lo));
  while ((hi - lo) / step < 4) step /= 2;
  const ticks = [];
  for (let v = lo; v <= hi + 1e-9; v += step) ticks.push(Math.round(v * 100) / 100);
  return ticks;
});
const yTicks = computed(() => {
  const ticks = [];
  for (let a = yRange.value[0]; a <= yRange.value[1]; a += 500) ticks.push(a);
  return ticks;
});

// linear fit value = intercept + slope × altitude, drawn as line across the altitude range
const fit = computed(() => {
  const r = regression(props.stations, parameter.value);
  if (!r || r.r2 < 0.3) return;
  const [a0, a1] = yRange.value;
  return {
    r,
    x1: x(r.intercept + r.slope * a0),
    y1: y(a0),
    x2: x(r.intercept + r.slope * a1),
    y2: y(a1),
  };
});

function color(s: Station) {
  return s.danger ? LEVELS[s.danger].color : "#888";
}
</script>

<template>
  <section>
    <h2>
      Altitude profile:
      <select v-model="parameter">
        <option v-for="(p, key) in PARAMETERS" :key="key" :value="key">{{ p.label }}</option>
      </select>
    </h2>
    <svg
      :viewBox="`0 0 ${W} ${H}`"
      role="img"
      :aria-label="`${PARAMETERS[parameter].label} by altitude`"
    >
      <g class="grid">
        <line
          v-for="a in yTicks"
          :key="'y' + a"
          :x1="M.left"
          :x2="W - M.right"
          :y1="y(a)"
          :y2="y(a)"
        />
        <line
          v-for="v in xTicks"
          :key="'x' + v"
          :x1="x(v)"
          :x2="x(v)"
          :y1="M.top"
          :y2="H - M.bottom"
        />
      </g>
      <line
        v-if="xRange[0] < 0"
        class="zero"
        :x1="x(0)"
        :x2="x(0)"
        :y1="M.top"
        :y2="H - M.bottom"
      />
      <g class="labels">
        <text v-for="a in yTicks" :key="'yl' + a" :x="M.left - 6" :y="y(a) + 4" text-anchor="end">
          {{ a }}
        </text>
        <text
          v-for="v in xTicks"
          :key="'xl' + v"
          :x="x(v)"
          :y="H - M.bottom + 16"
          text-anchor="middle"
        >
          {{ v }}
        </text>
        <text :x="W - M.right" :y="H - 2" text-anchor="end">{{ PARAMETERS[parameter].unit }}</text>
        <text :x="4" :y="M.top + 4">m</text>
      </g>
      <line v-if="fit" class="fit" :x1="fit.x1" :y1="fit.y1" :x2="fit.x2" :y2="fit.y2">
        <title>
          linear fit: {{ (fit.r.slope * 100).toFixed(2) }} {{ PARAMETERS[parameter].unit }}/100 m,
          R² {{ fit.r.r2.toFixed(2) }}
        </title>
      </line>
      <a v-for="p in points" :key="p.station.id" :href="'#' + p.station.id">
        <circle :cx="x(p.value)" :cy="y(p.station.altitude)" r="5" :fill="color(p.station)">
          <title>
            {{ p.station.name }} ({{ p.station.altitude }} m): {{ p.value }}
            {{ PARAMETERS[parameter].unit }}
          </title>
        </circle>
      </a>
    </svg>
    <p class="muted">Dots are coloured by the danger level at the station's elevation.</p>
  </section>
</template>

<style scoped>
h2 {
  font-size: 1.1em;
  margin: 0.5em 0;
}
select {
  font: inherit;
}
svg {
  width: 100%;
  height: auto;
  font-family: monospace;
  font-size: 12px;
}
.grid line {
  stroke: currentColor;
  stroke-opacity: 0.1;
}
.zero {
  stroke: #19abff;
  stroke-dasharray: 4 3;
}
.fit {
  stroke: var(--link);
  stroke-width: 2;
  stroke-dasharray: 6 4;
}
.labels text {
  fill: currentColor;
  opacity: 0.7;
}
circle {
  stroke: rgba(0, 0, 0, 0.6);
  stroke-width: 1;
}
a:hover circle {
  stroke-width: 3;
}
.muted {
  opacity: 0.6;
  margin: 0;
}
</style>
