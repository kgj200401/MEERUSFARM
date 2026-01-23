<template>
  <div class="wrap">
    <div class="head">
      <h3>{{ title }}</h3>
      <button class="more">⋯</button>
    </div>

    <div class="table">
      <div class="thead">
        <div>Title</div>
        <div>Type</div>
        <div>Date</div>
      </div>

      <button
        v-for="r in items"
        :key="r.id"
        class="trow"
        @click="$emit('rowClick', r.id)"
      >
        <div class="t">{{ r.title }}</div>
        <div class="tag">
          <span class="dot" :class="r.status ?? 'ok'"></span>
          <span>{{ r.tag }}</span>
        </div>
        <div class="d">{{ r.date }}</div>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { LogItem } from "@/types/dashboard";

defineProps<{
  title: string;
  items: LogItem[];
}>();

defineEmits<{ (e: "rowClick", id: string | number): void }>();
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
.more {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  border: 1px solid #eef0f6;
  background: #fff;
  cursor: pointer;
  font-size: 18px;
}

.table { display: grid; gap: 8px; }
.thead {
  display: grid;
  grid-template-columns: 1fr 120px 110px;
  color: #94a3b8;
  font-size: 12px;
  font-weight: 800;
  padding: 8px 10px;
}
.trow {
  display: grid;
  grid-template-columns: 1fr 120px 110px;
  align-items: center;
  gap: 10px;
  padding: 12px 10px;
  border-radius: 14px;
  border: 1px solid #eef0f6;
  background: #fff;
  cursor: pointer;
  text-align: left;
}
.t { font-weight: 800; color: #0f172a; }
.tag {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 800;
  color: #334155;
}
.dot {
  width: 10px;
  height: 10px;
  border-radius: 999px;
}
.dot.ok { background: #22c55e; }
.dot.warn { background: #f59e0b; }
.dot.bad { background: #ef4444; }

.d { font-weight: 800; color: #64748b; }
</style>
