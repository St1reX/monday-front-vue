<script setup lang="ts">
import { computed } from 'vue'
import Dialog from 'primevue/dialog'

import type { Shortage } from '@/types/shortages/responses/shortages.response.types'

const props = defineProps<{
  visible: boolean
  shortage: Shortage | null
}>()

const emit = defineEmits<{
  'update:visible': [value: boolean]
}>()

const sourceLabel = computed(() => {
  if (props.shortage?.source === 'mobile app') return 'Aplikacja mobilna'
  if (props.shortage?.source === 'browser app') return 'Aplikacja webowa'

  return 'Nieokreślone'
})

function formatDateTime(value: string | null | undefined): string {
  if (!value) return '-'

  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '-'
    : new Intl.DateTimeFormat('pl-PL', { dateStyle: 'short', timeStyle: 'short' }).format(date)
}
</script>

<template>
  <Dialog
    :visible="visible"
    modal
    header="Informacje o braku"
    :draggable="false"
    :style="{ width: 'min(600px, calc(100vw - 24px))' }"
    @update:visible="emit('update:visible', $event)"
  >
    <div v-if="shortage" class="shortage-details">
      <header class="shortage-details__header">
        <div>
          <span>{{ shortage.product?.skuCode || shortage.skuCode || 'Brak SKU' }}</span>
          <strong>{{ shortage.product?.model || shortage.productName || 'Brak ręczny' }}</strong>
        </div>
      </header>

      <section class="shortage-details__grid" aria-label="Podstawowe informacje">
        <div><span>Numer braku</span><strong>#{{ shortage.id }}</strong></div>
        <div><span>Dział</span><strong>{{ shortage.department.name }}</strong></div>
        <div><span>Ilość</span><strong>{{ shortage.quantity }} szt.</strong></div>
        <div><span>Źródło</span><strong>{{ sourceLabel }}</strong></div>
        <div>
          <span>Opiekun</span>
          <strong>{{ shortage.assignedTo?.username || 'Nieprzypisany' }}</strong>
        </div>
        <div><span>Laser</span><strong>{{ shortage.laser?.name || 'Nieprzypisano' }}</strong></div>
      </section>

      <section class="shortage-details__timeline" aria-label="Historia braku">
        <h3>Historia</h3>
        <div>
          <span>Utworzono</span>
          <strong>{{ formatDateTime(shortage.timestamp) }}</strong>
          <small>{{ shortage.creatorName || 'Nieznany użytkownik' }}</small>
        </div>
        <div>
          <span>Ostatnia aktualizacja</span>
          <strong>{{ formatDateTime(shortage.updatedAt) }}</strong>
        </div>
        <div v-if="shortage.cutAt">
          <span>Wycięto</span>
          <strong>{{ formatDateTime(shortage.cutAt) }}</strong>
        </div>
        <div v-if="shortage.finishedAt">
          <span>Zakończono</span>
          <strong>{{ formatDateTime(shortage.finishedAt) }}</strong>
          <small>{{ shortage.finishedByName || 'Nieznany użytkownik' }}</small>
        </div>
        <div v-if="shortage.archivedAt">
          <span>Zarchiwizowano</span>
          <strong>{{ formatDateTime(shortage.archivedAt) }}</strong>
        </div>
      </section>
    </div>
  </Dialog>
</template>

<style scoped>
.shortage-details {
  display: grid;
  gap: 22px;
}

.shortage-details__header {
  display: flex;
  align-items: start;
  justify-content: space-between;
  gap: 16px;
}

.shortage-details__header div {
  display: grid;
  min-width: 0;
  gap: 3px;
}

.shortage-details__header span,
.shortage-details__grid span,
.shortage-details__timeline span {
  color: var(--app-text-muted);
  font-size: 0.76rem;
  font-weight: 800;
}

.shortage-details__header strong {
  overflow: hidden;
  color: var(--app-text);
  font-size: 1rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.shortage-details__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.shortage-details__grid div,
.shortage-details__timeline div {
  display: grid;
  gap: 3px;
  padding: 11px 12px;
  border: 1px solid var(--app-border);
  border-radius: 8px;
  background: var(--app-surface-soft);
}

.shortage-details__grid strong,
.shortage-details__timeline strong {
  color: var(--app-text);
  font-size: 0.86rem;
}

.shortage-details__timeline {
  display: grid;
  gap: 9px;
}

.shortage-details__timeline h3 {
  margin: 0;
  color: var(--app-text);
  font-size: 0.9rem;
}

.shortage-details__timeline small {
  color: var(--app-text-muted);
  font-size: 0.75rem;
}

@media (max-width: 520px) {
  .shortage-details__grid {
    grid-template-columns: 1fr;
  }
}
</style>
