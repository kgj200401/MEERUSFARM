<template>
  <div class="wrap">
    <div class="head">
      <h3>{{ title }}</h3>
      <span class="range">{{ rangeLabel }}</span>
    </div>

    <div class="chart">
      <div v-for="p in points" :key="p.dayLabel" class="barWrap">
        <div class="bar" :style="{ height: clamp(p.value) + '%' }"></div>
        <div class="x">{{ p.dayLabel }}</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { RiskPoint } from "@/types/dashboard";

const props = defineProps<{
  title: string;
  points: RiskPoint[];
  rangeLabel?: string;
}>();

function clamp(v: number) {
  return Math.max(0, Math.min(100, v));
}
</script>

<style scoped>
.wrap { padding: 18px; }
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}
h3 { margin: 0; font-size: 16px; }
.range {
  font-size: 12px;
  padding: 6px 10px;
  border-radius: 999px;
  border: 1px solid #eef0f6;
  background: #fafbfe;
  color: #64748b;
  font-weight: 700;
}

.chart {
  height: 220px;
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 12px;
  align-items: end;
}

.barWrap {
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 10px;
  align-items: center;
}

.bar {
  width: 16px;
  border-radius: 999px;
  background: linear-gradient(180deg, rgba(255,127,80,1), rgba(255,127,80,0.25));
  transition: height 200ms ease;
}
.x {
  font-size: 12px;
  color: #94a3b8;
  font-weight: 700;
}
</style>
