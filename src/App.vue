<script setup lang="ts">
import { computed, shallowRef } from "vue";
import AppTitle from "./AppTitle.vue";
import AppLoading from "./AppLoading.vue";
import StationList from "./StationList.vue";
import WeatherSummary from "./WeatherSummary.vue";
import AltitudeChart from "./AltitudeChart.vue";
import { useFetch } from "@vueuse/core";
import { params } from "./params.ts";
import { type Bulletin, bulletinURL, shiftDate, today } from "./bulletin.ts";
import { toStation, withBulletin } from "./station.ts";
import { loadMicroRegions, type MicroRegionLookup } from "./regions.ts";
import { relativeTime } from "./number.ts";

const { data, isFetching, isFinished, error, response } = useFetch(
  "https://wiski.tirol.gv.at/lawine/produkte/ogd.geojson",
).json<Geo.FeatureCollection>();
const lastModified = computed(() => response.value?.headers.get("Last-Modified"));

const date = computed(() => params.date || today());
// refetches (aborting any pending request) whenever the date changes
const {
  data: bulletinData,
  error: bulletinError,
  statusCode: bulletinStatus,
} = useFetch(
  computed(() => bulletinURL(date.value)),
  { refetch: true },
).json<{ bulletins: Bulletin[] }>();
const bulletins = computed(() =>
  bulletinError.value ? [] : (bulletinData.value?.bulletins ?? []),
);

// point-in-polygon lookup is done once per station, bulletin assignment on every bulletin change
const microRegionAt = shallowRef<MicroRegionLookup>();
loadMicroRegions().then((lookup) => (microRegionAt.value = lookup));
const baseStations = computed(() =>
  (data.value?.features ?? []).map((f) => toStation(f, microRegionAt.value)),
);
const stations = computed(() => baseStations.value.map((s) => withBulletin(s, bulletins.value)));

function setDate(d: string) {
  params.date = d === today() ? "" : d;
}
</script>

<template>
  <main>
    <AppTitle />
    <p v-if="isFetching">
      Loading station data
      <AppLoading />
    </p>
    <p v-if="isFinished">
      The data is ready:
      <span>{{ data?.features?.length }} stations loaded.</span>
      <span v-if="lastModified">
        Last updated
        <time :datetime="new Date(lastModified).toISOString()" :title="lastModified">{{
          relativeTime(new Date(lastModified))
        }}</time
        >.
      </span>
    </p>
    <p v-if="isFinished">
      Avalanche bulletin of
      <a href="#" @click.prevent="setDate(shiftDate(date, -1))" title="previous day">‹</a>&nbsp;<a
        :href="bulletinURL(date)"
        >{{ date }}</a
      >&nbsp;<a href="#" @click.prevent="setDate(shiftDate(date, +1))" title="next day">›</a>
      <template v-if="bulletins.length"> – {{ bulletins.length }} danger regions.</template>
      <span v-if="bulletinError" class="error">
        No bulletin for {{ date }}:
        {{
          bulletinStatus && bulletinStatus >= 400 ? `HTTP ${bulletinStatus}` : bulletinError
        }}</span
      >
    </p>
    <p v-if="isFinished">
      Data &copy;
      <a href="https://www.tirol.gv.at/">Land Tirol</a>
      –
      <a href="https://www.data.gv.at/katalog/dataset/bb43170b-30fb-48aa-893f-51c60d27056f">
        data.tirol.gv.at
      </a>
      –
      <a href="https://avalanche.report/">avalanche.report</a>
      –
      <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
    </p>
    <p v-if="isFinished">
      av/da/vis &copy;
      <a href="https://github.com/simon04">Simon Legner</a>
      –
      <a href="https://github.com/simon04/avdavis">simon04/avdavis</a>
      –
      <a href="https://www.gnu.org/licenses/gpl-3.0-standalone.html">GPL 3.0</a>
    </p>
    <template v-if="stations.length">
      <hr />
      <WeatherSummary :stations="stations" />
      <hr />
      <AltitudeChart :stations="stations" />
      <hr />
      <StationList :stations="stations" :date="date" />
    </template>
    <p v-if="error" class="error">{{ error.message ?? error }}</p>
  </main>
</template>

<style scoped>
main {
  background: var(--surface);
  box-shadow: 0 0 10px var(--surface);
  padding: 1em;
  max-width: 1024px;
  margin: 0 auto;
}
.error {
  color: red;
}
</style>
