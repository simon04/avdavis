<script setup lang="ts">
import { computed } from "vue";
import type { Station } from "./station.ts";
import { freezingLevel, records, regression } from "./stats.ts";
import DangerBadge from "./DangerBadge.vue";
import { type DangerRatingValue, LEVELS } from "./bulletin.ts";

const props = defineProps<{ stations: Station[] }>();

const tops = computed(() => records(props.stations));
const temperature = computed(() => regression(props.stations, "LT"));
const zeroLine = computed(() => temperature.value && freezingLevel(temperature.value));
const snowLine = computed(() => {
  // lowest altitude with a closed snow cover (≥ 10 cm)
  const snowy = props.stations
    .filter((s) => !s.outdated && (s.feature.properties.HS ?? 0) >= 10)
    .map((s) => s.altitude);
  return snowy.length ? Math.min(...snowy) : undefined;
});

const dangerCounts = computed(() => {
  const counts = new Map<DangerRatingValue, number>();
  for (const s of props.stations) {
    if (s.danger) counts.set(s.danger, (counts.get(s.danger) ?? 0) + 1);
  }
  return [...counts].sort(([a], [b]) => LEVELS[b].level - LEVELS[a].level);
});

const hintCounts = computed(() => {
  const counts = new Map<string, number>();
  for (const s of props.stations) {
    for (const h of s.hints) counts.set(h.label, (counts.get(h.label) ?? 0) + 1);
  }
  return [...counts].sort(([, a], [, b]) => b - a);
});
</script>

<template>
  <section>
    <h2>Today in Tyrol</h2>
    <ul>
      <li v-if="temperature">
        Freezing level:
        <strong v-if="zeroLine && zeroLine > 0">≈ {{ Math.round(zeroLine / 50) * 50 }} m</strong>
        <strong v-else-if="zeroLine !== undefined">below sea level – frost everywhere</strong>
        <strong v-else>temperature inversion – warmer above</strong>
        <span class="muted">
          (lapse rate {{ (temperature.slope * 100).toFixed(2) }} °C/100 m, fit over
          {{ temperature.n }} stations, R² {{ temperature.r2.toFixed(2) }})
        </span>
      </li>
      <li v-if="snowLine">
        Lowest station with ≥ 10 cm snow: <strong>{{ Math.round(snowLine) }} m</strong>
      </li>
      <li v-if="dangerCounts.length">
        Stations by danger level at their elevation:
        <span v-for="[danger, n] in dangerCounts" :key="danger" class="count">
          <DangerBadge :danger="danger" />×{{ n }}
        </span>
      </li>
      <li v-if="hintCounts.length">
        Notable:
        {{ hintCounts.map(([label, n]) => `${label} (${n})`).join(", ") }}
      </li>
    </ul>
    <table v-if="tops.length">
      <tr v-for="r in tops" :key="r.label">
        <th>{{ r.label }}</th>
        <td class="value">{{ r.value }}</td>
        <td>
          <a :href="'#' + r.station.id">{{ r.station.name }}</a>
          <span class="muted">&nbsp;{{ Math.round(r.station.altitude) }}&nbsp;m</span>
        </td>
      </tr>
    </table>
  </section>
</template>

<style scoped>
h2 {
  font-size: 1.1em;
  margin: 0.5em 0;
}
ul {
  padding-left: 2ch;
}
li {
  margin: 0.25em 0;
}
th {
  text-align: left;
  font-weight: normal;
  padding-right: 2ch;
}
.value {
  text-align: right;
  font-weight: bold;
  padding-right: 2ch;
}
.count {
  margin-right: 1ch;
}
.muted {
  opacity: 0.6;
}
</style>
