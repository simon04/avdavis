<script setup lang="ts">
import { computed } from "vue";
import { type DangerRatingValue, LEVELS } from "./bulletin.ts";

const props = defineProps<{ danger?: DangerRatingValue; title?: string }>();
const level = computed(() => (props.danger ? LEVELS[props.danger] : undefined));
</script>

<template>
  <span
    v-if="level"
    class="badge"
    :class="'level-' + level.level"
    :style="{ background: level.color }"
    :title="title ?? `danger level ${level.level} – ${level.label}`"
    >{{ level.level || "–" }}</span
  >
  <span v-else class="badge none" title="no bulletin">?</span>
</template>

<style scoped>
.badge {
  display: inline-block;
  min-width: 1.5ch;
  padding: 0 0.4ch;
  text-align: center;
  font-weight: bold;
  color: #000;
  border: 1px solid rgba(0, 0, 0, 0.4);
}
/* EAWS: level 5 is a red/black checkerboard */
.level-5 {
  color: #fff;
  background-image: repeating-conic-gradient(#000 0 25%, #f00 0 50%) !important;
  background-size: 8px 8px;
}
.none {
  color: var(--text);
  opacity: 0.5;
}
</style>
