<template>
  <div class="wrap">
    <MetricCard v-for="m in items" :key="m.key" :metric="m" />
  </div>
</template>

<script setup lang="ts">
import type { Metric } from "@/types/dashboard";
import MetricCard from "./MetricCard.vue";

defineProps<{ items: Metric[] }>();
</script>

<style scoped>
.wrap {
  padding: 18px;
  display: grid;
  grid-template-columns: repeat(5, minmax(120px, 1fr));
  gap: 14px;
}
</style>
