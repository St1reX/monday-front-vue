<script setup lang="ts">
import { History } from '@lucide/vue'
import Message from 'primevue/message'

import type { LaserQueueItem } from '@/types/lasers/responses/lasers.response.types'
import { formatLocalizedDate } from '@/utils/date/formatDate'
import { getProductName } from '../laserUtils'

defineProps<{
  items: LaserQueueItem[]
  totalCount: number
}>()

function getItemKey(item: LaserQueueItem): string {
  return `${item.source}:${item.id}`
}

</script>

<template>
  <aside class="laser-history-panel">
    <header class="laser-section-header">
      <div>
        <History :size="18" />
        <strong>Historia 24h</strong>
      </div>
      <small>{{ totalCount }} pozycji</small>
    </header>

    <Message v-if="!items.length" severity="info">
      Brak wyciętych pozycji z ostatnich 24 godzin.
    </Message>

    <div v-else class="laser-history">
      <div v-for="item in items" :key="getItemKey(item)" class="laser-history__row">
        <div>
          <strong>{{ getProductName(item) }}</strong>
          <span>{{ item.product.skuCode || '-' }}</span>
        </div>
        <small>{{ item.cutAt ? formatLocalizedDate(item.cutAt, 'DD MMM, HH:mm') : '-' }}</small>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.laser-history-panel {
  position: sticky;
  top: 110px;
  display: grid;
  align-content: start;
  gap: 12px;
  padding: 14px;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 18%, transparent);
  border-radius: var(--app-radius-md);
  background: color-mix(in srgb, var(--color-white) 78%, transparent);
  box-shadow: var(--app-shadow-md);
}

.laser-section-header,
.laser-section-header div {
  display: flex;
  align-items: center;
}

.laser-section-header {
  justify-content: space-between;
  gap: 12px;
}

.laser-section-header div {
  gap: 8px;
  color: var(--app-text);
}

.laser-section-header strong {
  font-size: 1rem;
  font-weight: 950;
}

.laser-section-header small {
  color: var(--app-text-muted);
  font-size: 0.8rem;
  font-weight: 800;
}

.laser-history {
  display: grid;
}

.laser-history__row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 10px;
  padding: 10px 0;
  border-bottom: 1px solid color-mix(in srgb, var(--color-neutral-500) 12%, transparent);
}

.laser-history__row:last-child {
  border-bottom: 0;
}

.laser-history__row strong,
.laser-history__row span {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.laser-history__row strong {
  color: var(--app-text);
  font-size: 0.88rem;
  font-weight: 900;
}

.laser-history__row span,
.laser-history__row small {
  color: var(--app-text-muted);
  font-size: 0.78rem;
  font-weight: 750;
}

@media (max-width: 1280px) {
  .laser-history-panel {
    position: static;
  }
}
</style>
