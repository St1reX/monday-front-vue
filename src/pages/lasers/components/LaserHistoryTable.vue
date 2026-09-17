<script setup lang="ts">
import { History } from '@lucide/vue'
import Message from 'primevue/message'

import type { LaserQueueItem } from '@/types/lasers/responses/lasers.response.types'
import moment from '@/utils/formatDate'

defineProps<{
  items: LaserQueueItem[]
  totalCount: number
}>()

function getItemKey(item: LaserQueueItem): string {
  return `${item.source}:${item.id}`
}

function getProductName(item: LaserQueueItem): string {
  return item.product.model || 'Bez nazwy'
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
        <small>{{ item.cutAt ? moment(item.cutAt).format('DD MMM, HH:mm') : '-' }}</small>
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
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.78);
  box-shadow: 0 16px 42px rgba(18, 31, 104, 0.08);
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
  border-bottom: 1px solid rgba(126, 131, 153, 0.12);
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
