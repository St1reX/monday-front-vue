<script setup lang="ts">
import { CopyCheck, SearchX } from '@lucide/vue'
import Dialog from 'primevue/dialog'
import Tag from 'primevue/tag'

import type { OrderItem } from '@/types/orders/types/orders.response.types'

const visible = defineModel<boolean>('visible', { required: true })

defineProps<{
  groups: Array<{
    sku: string
    model: string
    quantity: number
    items: OrderItem[]
  }>
}>()
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    :draggable="false"
    class="order-item-duplicates-dialog"
    :style="{ width: 'min(860px, calc(100vw - 24px))' }"
  >
    <template #header>
      <div class="order-item-duplicates-dialog__header">
        <span><CopyCheck :size="20" /></span>
        <div>
          <strong>Duplikaty w zamówieniu</strong>
          <small>{{ groups.length }} powtórzonych SKU</small>
        </div>
      </div>
    </template>

    <div v-if="groups.length === 0" class="order-item-duplicates-dialog__empty">
      <SearchX :size="42" />
      <strong>Brak duplikatów</strong>
      <span>Żadne SKU nie występuje więcej niż raz w tym zamówieniu.</span>
    </div>

    <div v-else class="order-item-duplicates-dialog__list">
      <article v-for="group in groups" :key="group.sku">
        <header>
          <div>
            <strong>{{ group.model }}</strong>
            <span>{{ group.sku }}</span>
          </div>
          <Tag :value="`${group.quantity} szt.`" />
        </header>
        <div class="order-item-duplicates-dialog__items">
          <div v-for="item in group.items" :key="item.id">
            <span>#{{ item.id }}</span>
            <strong>{{ item.quantity }} szt.</strong>
            <small>{{ item.status?.label ?? 'Bez statusu' }}</small>
            <small>{{ item.notes || 'Bez uwag' }}</small>
          </div>
        </div>
      </article>
    </div>
  </Dialog>
</template>

<style scoped>
.order-item-duplicates-dialog__header {
  display: flex;
  align-items: center;
  gap: 12px;
}

.order-item-duplicates-dialog__header > span {
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  border-radius: var(--app-radius);
  background: var(--color-primary-50);
  color: var(--app-primary);
}

.order-item-duplicates-dialog__header div,
.order-item-duplicates-dialog__list {
  display: grid;
  gap: 3px;
}

.order-item-duplicates-dialog__header small,
.order-item-duplicates-dialog__items small,
.order-item-duplicates-dialog__empty {
  color: var(--app-text-muted);
}

.order-item-duplicates-dialog__empty {
  min-height: 240px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 8px;
  text-align: center;
}

.order-item-duplicates-dialog__empty strong {
  color: var(--app-text);
}

.order-item-duplicates-dialog__list {
  gap: 12px;
}

.order-item-duplicates-dialog__list article {
  display: grid;
  gap: 10px;
  padding: 12px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius);
  background: var(--color-neutral-50);
}

.order-item-duplicates-dialog__list header,
.order-item-duplicates-dialog__items div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.order-item-duplicates-dialog__list header div {
  min-width: 0;
  display: grid;
  gap: 2px;
}

.order-item-duplicates-dialog__list header strong,
.order-item-duplicates-dialog__list header span,
.order-item-duplicates-dialog__items small {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.order-item-duplicates-dialog__list header span {
  color: var(--app-text-muted);
  font-size: 0.78rem;
  font-weight: 850;
}

.order-item-duplicates-dialog__items {
  display: grid;
  gap: 6px;
}

.order-item-duplicates-dialog__items div {
  display: grid;
  grid-template-columns: 70px 80px minmax(110px, 160px) minmax(0, 1fr);
  padding: 8px 10px;
  border-radius: 7px;
  background: var(--color-white);
}

@media (max-width: 640px) {
  .order-item-duplicates-dialog__items div {
    grid-template-columns: 1fr;
  }
}
</style>
