<template>
  <div class="wrap">
    <div class="head">
      <h3>{{ title }}</h3>
      <div class="right">
        <slot name="toolbar" />
      </div>
    </div>

    <div class="grid" :style="gridStyle">
      <template v-for="cell in renderedCells" :key="cell.key">
        <button
          v-if="cell.type === 'sector'"
          class="cell"
          :class="statusClass(cell.data.status)"
          :title="cell.data.tooltip ?? cell.data.label ?? ''"
          @click="$emit('select', cell.data.id)"
        >
          <span class="cellLabel">{{ cell.data.label ?? '' }}</span>
        </button>

        <div v-else class="cell empty"></div>
      </template>
    </div>

    <div v-if="showAxis" class="axis">
      <div class="axisHint">* row/col 위치값에 따라 자동 배치</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { SectorCell, SectorStatus } from "@/types/dashboard";

const props = withDefaults(
  defineProps<{
    title: string;
    cells: SectorCell[];
    showAxis?: boolean;
    cellMinWidth?: number; // 카드 크기 조절
    gap?: number;
  }>(),
  {
    showAxis: false,
    cellMinWidth: 92,
    gap: 12,
  }
);

defineEmits<{ (e: "select", sectorId: string | number): void }>();

const maxRow = computed(() => Math.max(0, ...props.cells.map((c) => c.row)));
const maxCol = computed(() => Math.max(0, ...props.cells.map((c) => c.col)));

const cellMap = computed(() => {
  const map = new Map<string, SectorCell>();
  for (const c of props.cells) map.set(`${c.row}:${c.col}`, c);
  return map;
});

const renderedCells = computed(() => {
  const out: Array<
    | { type: "sector"; key: string; data: SectorCell }
    | { type: "empty"; key: string }
  > = [];

  for (let r = 1; r <= maxRow.value; r++) {
    for (let c = 1; c <= maxCol.value; c++) {
      const key = `${r}:${c}`;
      const found = cellMap.value.get(key);
      if (found) out.push({ type: "sector", key, data: found });
      else out.push({ type: "empty", key });
    }
  }
  return out;
});

const gridStyle = computed(() => ({
  gridTemplateColumns: `repeat(${maxCol.value || 1}, minmax(${props.cellMinWidth}px, 1fr))`,
  gap: `${props.gap}px`,
}));

function statusClass(s: SectorStatus) {
  return {
    good: "good",
    warn: "warn",
    bad: "bad",
    unknown: "unknown",
  }[s];
}
</script>

<style scoped>
.wrap { padding: 18px; }
.head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
}
h3 { margin: 0; font-size: 16px; }
.grid {
  display: grid;
}
.cell {
  height: 70px;
  border-radius: 16px;
  border: 1px solid #eef0f6;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  background: #f8fafc;
}
.cellLabel {
  position: absolute;
  left: 12px;
  bottom: 10px;
  font-weight: 800;
  font-size: 12px;
  opacity: 0.75;
}

.cell.good { background: #d9f2d3; border-color: #cce9c6; }
.cell.warn { background: #f6d6df; border-color: #efc1cf; }
.cell.bad  { background: #d24a4a; border-color: #c33e3e; color: #fff; }
.cell.unknown { background: #e2e8f0; border-color: #cbd5e1; }

.cell.empty {
  height: 70px;
  border-radius: 16px;
  border: 1px dashed #e5e7eb;
  background: #ffffff;
}

.axis { margin-top: 10px; }
.axisHint { font-size: 12px; color: #94a3b8; font-weight: 700; }
</style>
