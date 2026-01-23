<template>
  <div class="wrap">
    <button
      v-for="a in items"
      :key="a.key"
      class="btn"
      :class="a.variant ?? 'neutral'"
      @click="$emit('action', a.key)"
    >
      {{ a.label }}
    </button>
  </div>
</template>

<script setup lang="ts">
import type { ActionItem } from "@/types/dashboard";
defineProps<{ items: ActionItem[] }>();
defineEmits<{ (e: "action", key: string): void }>();
</script>

<style scoped>
.wrap {
  padding: 18px;
  display: grid;
  gap: 12px;
}
.btn {
  padding: 14px 14px;
  border-radius: 16px;
  border: 1px solid #eef0f6;
  font-weight: 700;
  cursor: pointer;
  background: #fff;
}
.primary { background: #ecfdf5; border-color: #d1fae5; color: #065f46; }
.danger { background: #fff1f2; border-color: #ffe4e6; color: #9f1239; }
.neutral { background: #f8fafc; border-color: #eef0f6; color: #0f172a; }
</style>
