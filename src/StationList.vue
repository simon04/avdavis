<script setup lang="ts">
import { computed } from "vue";
import StationEntry from "./StationEntry.vue";
import BulletinHeader from "./BulletinHeader.vue";
import type { Station } from "./station.ts";
import { type Bulletin, dangerAt, LEVELS } from "./bulletin.ts";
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
const groupByBulletin = computed({
  get: () => params.group === "bulletin",
  set: (v) => (params.group = v ? "bulletin" : ""),
});
const query = computed({
  get: () => params.q ?? "",
  set: (v) => (params.q = v),
});
const hintsOnly = computed({
  get: () => !!params.hints,
  set: (v) => (params.hints = v ? "1" : ""),
});
const hideOutdated = computed({
  get: () => !!params.outdated,
  set: (v) => (params.outdated = v ? "hide" : ""),
});

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase();
  return props.stations.filter(
    (s) =>
      (!q ||
        s.name.toLowerCase().includes(q) ||
        s.region.toLowerCase().includes(q) ||
        s.microRegion?.toLowerCase().includes(q) ||
        s.bulletin?.regions
          .find((r) => r.regionID === s.microRegion)
          ?.name.toLowerCase()
          .includes(q)) &&
      (!hintsOnly.value || s.hints.length) &&
      (!hideOutdated.value || !s.outdated),
  );
});

const sorted = computed(() =>
  [...filtered.value].sort((a, b) => SORT[sortKey.value](a, b) || b.latitude - a.latitude),
);

const groups = computed(() => {
  if (!groupByBulletin.value) return [{ bulletin: undefined, stations: sorted.value }];
  const map = new Map<Bulletin | undefined, Station[]>();
  for (const s of sorted.value) {
    map.set(s.bulletin, [...(map.get(s.bulletin) ?? []), s]);
  }
  const max = (b?: Bulletin) => {
    const d = b && dangerAt(b);
    return d ? LEVELS[d].level : -1;
  };
  return [...map]
    .map(([bulletin, stations]) => ({ bulletin, stations }))
    .sort((a, b) => max(b.bulletin) - max(a.bulletin) || b.stations.length - a.stations.length);
});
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
    <div>
      <label>
        Filter:
        <input v-model="query" type="search" placeholder="station, region, AT-07-14…" />
      </label>
      {{ " " }}
      <label><input v-model="groupByBulletin" type="checkbox" /> group by bulletin</label>
      {{ " " }}
      <label><input v-model="hintsOnly" type="checkbox" /> notable only</label>
      {{ " " }}
      <label><input v-model="hideOutdated" type="checkbox" /> hide outdated</label>
      <span class="muted"> – {{ filtered.length }}/{{ stations.length }} stations</span>
    </div>
  </div>
  <section v-for="g in groups" :key="g.bulletin?.bulletinID ?? 'none'">
    <BulletinHeader v-if="groupByBulletin" :bulletin="g.bulletin" :date="date" />
    <ul>
      <StationEntry
        v-for="station in g.stations"
        :key="station.id"
        :station="station"
        :date="date"
      />
    </ul>
  </section>
</template>

<style scoped>
.controls > div {
  margin: 0.5em 0;
}
a.active {
  font-weight: bold;
  text-decoration: none;
}
input[type="search"] {
  font: inherit;
  width: 28ch;
}
ul {
  padding: 0;
}
.muted {
  opacity: 0.6;
}
</style>
