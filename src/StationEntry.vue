<script setup lang="ts">
import { computed } from "vue";
import StationLinks from "./StationLinks.vue";
import DangerBadge from "./DangerBadge.vue";
import { formatTimeAgo } from "@vueuse/core";
import { compassPoint, format } from "./number.ts";
import { now } from "./params.ts";
import { formatElevation, newAvaTimesURL, PROBLEMS } from "./bulletin.ts";
import type { Station } from "./station.ts";

const props = defineProps<{
  station: Station;
  date: string;
}>();

const properties = computed(() => props.station.feature.properties);
const outdated = computed(() => props.station.outdated);
const region = computed(() => props.station.region);
const measured = computed(() => properties.value.date && new Date(properties.value.date));
const windDirection = computed(() =>
  typeof properties.value.WR !== "number" ? "--" : compassPoint(properties.value.WR),
);
const HSor0 = computed(() => properties.value.HS ?? 0);
const HSD72or0 = computed(() => properties.value.HSD72 ?? 0);
const hsHistogram = computed(() => ({
  base: "#".repeat(Math.max(0, HSor0.value - HSD72or0.value) / 4),
  add: "#".repeat(Math.max(0, HSD72or0.value) / 4),
  del: "-".repeat(-Math.min(0, HSD72or0.value) / 4),
}));
const regionName = computed(
  () => props.station.bulletin?.regions.find((r) => r.regionID === props.station.microRegion)?.name,
);
</script>

<template>
  <li :id="station.id">
    <div>
      <a :href="'#' + station.id">#</a>
      {{ " " }}
      <DangerBadge :danger="station.danger" />
      {{ " " }}
      <abbr :title="region">{{ region.split(/ /)[0] }}</abbr>
      {{ " " }}
      <strong>{{ station.name }}</strong>
      {{ " " }}
      {{ format(station.altitude, { unit: "m" }) }}
      <StationLinks :feature="station.feature" />
    </div>

    <div v-if="station.bulletin" class="bulletin">
      <a
        v-if="station.microRegion"
        :href="newAvaTimesURL(date, station.microRegion)"
        :title="`Avalanche bulletin for ${station.microRegion}`"
        >{{ regionName ?? station.microRegion }}</a
      >
      <template v-if="station.problems.length">
        –
        <template v-for="(p, i) in station.problems" :key="i">
          {{ i ? ", " : ""
          }}<span :title="formatElevation(p.elevation)">{{ PROBLEMS[p.problemType] }}</span>
        </template>
      </template>
    </div>

    <div v-if="properties.HS !== undefined">
      <div :class="{ outdated }" style="float: right">
        <ins>{{ hsHistogram.add }}</ins><del>{{ hsHistogram.del }}</del
        ><span>{{ hsHistogram.base }}</span>
      </div>
      <div :class="{ outdated }" style="clear: right">
        Snow height:
        <span>{{ format(properties.HS, { unit: "cm" }) }}</span>
        /
        <span>Δ24h{{ format(properties.HSD24) }}</span>
        /
        <span>Δ48h{{ format(properties.HSD48) }}</span>
        /
        <span>Δ72h{{ format(properties.HSD72) }}</span>
      </div>
    </div>

    <div v-if="properties.LT !== undefined" :class="{ outdated }">
      Air temperature:
      <span>{{ format(properties.LT, { digits: 1, unit: "°C" }) }}</span>
      /
      <span>min{{ format(properties.LT_MIN, { digits: 1 }) }}</span>
      /
      <span>max{{ format(properties.LT_MAX, { digits: 1 }) }}</span>
      <template v-if="properties.RH !== undefined">
        /
        <span>RH{{ format(properties.RH, { width: 3, unit: "%" }) }}</span>
      </template>
    </div>

    <div v-if="properties.OFT !== undefined" :class="{ outdated }">
      Snow surface:
      <span>{{ format(properties.OFT, { digits: 1, unit: "°C" }) }}</span>
      <template v-if="properties.TD !== undefined">
        /
        <span>dew point{{ format(properties.TD, { digits: 1 }) }}</span>
      </template>
    </div>

    <div v-if="properties.WG !== undefined" :class="{ outdated }">
      Wind:
      <span>{{ format(properties.WG, { unit: "km/h" }) }}</span>
      {{ " " }}
      <span
        v-if="typeof properties.WR === 'number'"
        class="arrow"
        :style="{ transform: `rotate(${properties.WR}deg)` }"
        :title="`from ${windDirection} (${Math.round(properties.WR)}°)`"
        >↓</span
      >
      <span>{{ windDirection }}</span>
      /
      <span>max{{ format(properties.WG_BOE) }}</span>
    </div>

    <div v-if="properties.N24 !== undefined" :class="{ outdated }">
      Precipitation:
      <span>24h{{ format(properties.N24, { digits: 1, unit: "mm" }) }}</span>
      /
      <span>48h{{ format(properties.N48, { digits: 1 }) }}</span>
      /
      <span>72h{{ format(properties.N72, { digits: 1 }) }}</span>
    </div>

    <div v-if="station.hints.length" class="hints">
      <span
        v-for="(h, i) in station.hints"
        :key="i"
        class="hint"
        :class="{ confirms: h.confirms }"
        :title="h.confirms ? 'supports the avalanche problem of the bulletin' : ''"
        >{{ h.confirms ? "✓" : "!" }} {{ h.label }}: {{ h.text }}</span
      >
    </div>

    <div v-if="measured" class="muted" :class="{ stale: outdated }">
      measured
      <time :datetime="properties.date" :title="properties.date">{{
        formatTimeAgo(measured, {}, now)
      }}</time>
    </div>
  </li>
</template>

<style scoped>
li {
  list-style: none;
  margin-top: 1ex;
  padding: 0.25em 0.5ch;
}
li:target {
  background: rgba(25, 171, 255, 0.2);
}
li:hover {
  background: rgba(25, 171, 255, 0.1);
  transition: 0.1s ease background;
}
.outdated {
  text-decoration: line-through;
}
.bulletin {
  opacity: 0.8;
}
.arrow {
  display: inline-block;
  margin-right: 0.5ch;
}
.hints {
  margin: 0.2em 0;
}
.hint {
  display: inline-block;
  margin-right: 1ch;
  padding: 0 0.5ch;
  border: 1px dashed currentColor;
}
.hint.confirms {
  border-style: solid;
  border-color: #ff9900;
}
.muted {
  opacity: 0.5;
  font-size: 0.9em;
}
.stale {
  color: red;
}
</style>
