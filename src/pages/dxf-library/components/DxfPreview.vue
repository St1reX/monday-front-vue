<script setup lang="ts">
import { FileQuestion } from '@lucide/vue'
import Skeleton from 'primevue/skeleton'

import type { DxfDrawing } from '../dxfPreview.worker'

defineProps<{ drawing: DxfDrawing | null | undefined }>()
</script>

<template>
  <div class="dxf-preview">
    <Skeleton
      v-if="drawing === undefined"
      width="100%"
      height="100%"
      aria-label="Wczytywanie podglądu"
    />
    <span v-else-if="!drawing"><FileQuestion :size="22" />Brak podglądu</span>
    <svg v-else :viewBox="drawing.viewBox" width="100%" height="100%" aria-hidden="true">
      <path
        :d="drawing.data"
        fill="none"
        stroke="currentColor"
        stroke-linejoin="round"
        stroke-linecap="round"
        vector-effect="non-scaling-stroke"
      />
    </svg>
  </div>
</template>

<style scoped>
.dxf-preview {
  display: grid;
  place-items: center;
  grid-template: minmax(0, 1fr) / minmax(0, 1fr);
  width: 100%;
  height: 100%;
  background-color: var(--app-surface-tinted);
  background-image: radial-gradient(
    color-mix(in srgb, var(--app-border-strong) 65%, transparent) 0.8px,
    transparent 1px
  );
  background-size: 15px 15px;
  color: var(--app-primary);
}
span {
  display: grid;
  justify-items: center;
  gap: 8px;
  color: var(--app-text-muted);
  font-size: 0.85rem;
}
</style>
