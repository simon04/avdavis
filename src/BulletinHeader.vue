<script setup lang="ts">
import { computed } from "vue";
import DangerBadge from "./DangerBadge.vue";
import {
  type Bulletin,
  formatAspects,
  formatElevation,
  newAvaTimesURL,
  PROBLEMS,
} from "./bulletin.ts";

const props = defineProps<{ bulletin?: Bulletin; date: string }>();

const regions = computed(() => props.bulletin?.regions.map((r) => r.name).join(", "));
const firstRegion = computed(() => props.bulletin?.regions[0]?.regionID);
const tendency = computed(
  () => props.bulletin?.tendency?.find((t) => t.tendencyType)?.tendencyType,
);
const TENDENCY = { increasing: "↗ increasing", steady: "→ steady", decreasing: "↘ decreasing" };
</script>

<template>
  <header v-if="bulletin">
    <h3>
      <DangerBadge
        v-for="(r, i) in bulletin.dangerRatings"
        :key="i"
        :danger="r.mainValue"
        :title="`${r.mainValue.replace('_', ' ')} ${formatElevation(r.elevation)}${
          r.validTimePeriod && r.validTimePeriod !== 'all_day' ? ` (${r.validTimePeriod})` : ''
        }`"
      />
      {{ " " }}
      <span>{{ bulletin.avalancheActivity?.highlights ?? regions }}</span>
    </h3>
    <p v-if="bulletin.avalancheActivity?.highlights" class="regions">{{ regions }}</p>
    <p>
      <template v-for="(p, i) in bulletin.avalancheProblems" :key="i">
        {{ i ? " · " : "" }}<strong>{{ PROBLEMS[p.problemType] }}</strong>
        <span class="muted">{{ " " + formatElevation(p.elevation) }}</span>
        <span v-if="p.aspects?.length" class="muted">{{ " " + formatAspects(p.aspects) }}</span>
      </template>
      <template v-if="tendency"> · tendency {{ TENDENCY[tendency] }}</template>
      <template v-if="firstRegion">
        ·
        <a :href="newAvaTimesURL(date, firstRegion)">read the bulletin</a>
      </template>
    </p>
  </header>
  <header v-else>
    <h3>Stations without bulletin</h3>
  </header>
</template>

<style scoped>
header {
  margin-top: 1.5em;
  border-top: 2px solid #00367b;
  padding-top: 0.5em;
}
h3 {
  font-size: 1em;
  margin: 0;
}
h3 :deep(.badge) {
  margin-right: 0.3ch;
}
p {
  margin: 0.25em 0;
}
.regions,
.muted {
  opacity: 0.6;
}
</style>
