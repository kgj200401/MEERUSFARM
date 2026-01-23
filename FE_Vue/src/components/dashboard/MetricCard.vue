<template>
  <div class="metric">
    <div class="label">{{ metric.label }}</div>
    <div class="value">
      <span class="num">{{ metric.value }}</span>
      <span v-if="metric.unit" class="unit">{{ metric.unit }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Metric } from "@/types/dashboard";
defineProps<{ metric: Metric }>();
</script>

<style scoped>
.metric {
  border: 1px solid #eef0f6;
  border-radius: 16px;
  padding: 14px;
  background: #fafbfe;
}
.label {
  font-size: 12px;
  color: #6b7280;
  margin-bottom: 6px;
}
.value {
  display: flex;
  align-items: baseline;
  gap: 6px;
}
.num {
  font-size: 24px;
  font-weight: 800;
  color: #111827;
}
.unit {
  font-size: 12px;
  color: #6b7280;
}
</style>
