<script setup lang="ts">
import { computed } from "vue";
import StationEntry from "./StationEntry.vue";
import type { Station } from "./station.ts";
import { LEVELS } from "./bulletin.ts";
import { params } from "./params.ts";

const props = defineProps<{
  stations: Station[];
  date: string;
}>();

type Compare = (a: Station, b: Station) => number;
const desc =
  (key: keyof Geo.Properties): Compare =>
  (a, b) =>
    ((b.feature.properties[key] as number) ?? -Infinity) -
    ((a.feature.properties[key] as number) ?? -Infinity);
const level = (s: Station) => (s.danger ? LEVELS[s.danger].level : -1);

const SORT = {
  "LWD-Region": (a, b) => a.region.localeCompare(b.region),
  Name: (a, b) => a.name.localeCompare(b.name),
  Altitude: (a, b) => b.altitude - a.altitude,
  Danger: (a, b) => level(b) - level(a),
  "Snow height": desc("HS"),
  Δ24h: desc("HSD24"),
  Δ48h: desc("HSD48"),
  Δ72h: desc("HSD72"),
  "Air temperature": desc("LT"),
  Wind: desc("WG"),
} satisfies Record<string, Compare>;
type SortKey = keyof typeof SORT;

const sortKey = computed<SortKey>({
  get: () => (params.sort && params.sort in SORT ? (params.sort as SortKey) : "LWD-Region"),
  set: (v) => (params.sort = v === "LWD-Region" ? "" : v),
});
const sorted = computed(() =>
  [...props.stations].sort((a, b) => SORT[sortKey.value](a, b) || b.latitude - a.latitude),
);
</script>

<template>
  <div class="controls">
    <div>
      Sort by:
      <template v-for="(_, key, i) in SORT" :key="key">
        {{ i ? " | " : "" }}
        <a href="#" :class="{ active: key === sortKey }" @click.prevent="sortKey = key">
          {{ key }}
        </a>
      </template>
    </div>
  </div>
  <ul>
    <StationEntry v-for="station in sorted" :key="station.id" :station="station" :date="date" />
  </ul>
</template>

<style scoped>
.controls > div {
  margin: 0.5em 0;
}
a.active {
  font-weight: bold;
  text-decoration: none;
}
ul {
  padding: 0;
}
</style>
