<template>
  <div class="wrap">
    <div class="head">
      <h3>{{ title }}</h3>
      <button class="link" @click="$emit('seeAll')">See all</button>
    </div>

    <div class="list">
      <div
        v-for="s in items"
        :key="s.id"
        class="row"
        :class="{ active: !!s.isActive }"
      >
        <div class="main">
          <div class="t">{{ s.title }}</div>
          <div class="sub">{{ s.robotName }}</div>
        </div>
        <div class="eta">{{ s.etaText }}</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ScheduleItem } from "@/types/dashboard";

defineProps<{
  title: string;
  items: ScheduleItem[];
}>();

defineEmits<{ (e: "seeAll"): void }>();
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
.link {
  border: none;
  background: transparent;
  color: #2563eb;
  cursor: pointer;
  font-weight: 700;
}
.list { display: grid; gap: 10px; }
.row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px;
  border-radius: 16px;
  border: 1px solid #eef0f6;
  background: #fff;
  min-width: 0;
}
.main {
  min-width: 0; /* ✅ flex 내부 줄바꿈/축소 문제 방지 */
}
.row.active {
  background: #0f4c3a;
  border-color: #0f4c3a;
  color: #fff;
}
.t {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.sub { font-size: 12px; opacity: 0.75; margin-top: 4px; }
.eta { font-weight: 800; }
</style>
