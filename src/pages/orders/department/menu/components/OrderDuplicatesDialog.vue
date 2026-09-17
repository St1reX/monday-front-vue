<script setup lang="ts">
import { computed } from 'vue'
import { CopyCheck, SearchX } from '@lucide/vue'
import Dialog from 'primevue/dialog'
import Tag from 'primevue/tag'

import type { Order, OrderItem } from '@/types/orders/responses/orders.response.types'

export type DuplicateProductGroup = {
  sku: string
  model: string
  totalQuantity: number
  orders: Array<{
    orderId: number
    orderName: string
    company: string | null
    quantity: number
  }>
}

const visible = defineModel<boolean>('visible', { required: true })

const props = defineProps<{
  orders: Order[]
  itemsByOrder: Record<number, OrderItem[]>
}>()

const duplicateGroups = computed<DuplicateProductGroup[]>(() => {
  const skuMap = new Map<string, DuplicateProductGroup>()

  props.orders.forEach((order) => {
    const orderItems = props.itemsByOrder[order.id] ?? []

    orderItems.forEach((item) => {
      const sku = item.product.skuCode.trim()
      if (!sku) return

      const current = skuMap.get(sku) ?? {
        sku,
        model: item.product.model,
        totalQuantity: 0,
        orders: [],
      }
      const orderEntry = current.orders.find((entry) => entry.orderId === order.id)

      current.totalQuantity += item.quantity

      if (orderEntry) {
        orderEntry.quantity += item.quantity
      } else {
        current.orders.push({
          orderId: order.id,
          orderName: order.name || `Zamówienie #${order.id}`,
          company: order.company,
          quantity: item.quantity,
        })
      }

      skuMap.set(sku, current)
    })
  })

  return [...skuMap.values()]
    .filter((group) => group.orders.length > 1)
    .sort((left, right) => right.orders.length - left.orders.length || right.totalQuantity - left.totalQuantity)
})
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    :draggable="false"
    class="order-duplicates-dialog"
    :style="{ width: 'min(920px, calc(100vw - 24px))' }"
  >
    <template #header>
      <div class="order-duplicates-dialog__header">
        <span>
          <CopyCheck :size="20" />
        </span>
        <div>
          <strong>Duplikaty produktów</strong>
          <small>{{ duplicateGroups.length }} pozycji występuje w kilku zamówieniach</small>
        </div>
      </div>
    </template>

    <div v-if="duplicateGroups.length === 0" class="order-duplicates-dialog__empty">
      <SearchX :size="44" />
      <strong>Brak duplikatów</strong>
      <span>Nie znaleziono SKU powtarzających się w aktywnych zamówieniach tego działu.</span>
    </div>

    <div v-else class="order-duplicates-dialog__list">
      <article
        v-for="group in duplicateGroups"
        :key="group.sku"
        class="order-duplicates-dialog__group"
      >
        <div class="order-duplicates-dialog__group-head">
          <div>
            <strong>{{ group.model }}</strong>
            <span>{{ group.sku }}</span>
          </div>
          <Tag :value="`${group.totalQuantity} szt.`" />
        </div>

        <div class="order-duplicates-dialog__orders">
          <div v-for="order in group.orders" :key="order.orderId">
            <span>{{ order.orderName }}</span>
            <small>{{ order.company || 'Bez firmy' }}</small>
            <strong>{{ order.quantity }} szt.</strong>
          </div>
        </div>
      </article>
    </div>
  </Dialog>
</template>

<style scoped>
.order-duplicates-dialog__header {
  display: flex;
  align-items: center;
  gap: 12px;
}

.order-duplicates-dialog__header > span {
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  border-radius: var(--app-radius);
  background: var(--color-primary-50);
  color: var(--app-primary);
}

.order-duplicates-dialog__header div {
  display: grid;
  gap: 3px;
}

.order-duplicates-dialog__header strong {
  color: var(--app-text);
  font-weight: 950;
}

.order-duplicates-dialog__header small {
  color: var(--app-text-muted);
  font-weight: 700;
}

.order-duplicates-dialog__empty {
  min-height: 260px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 10px;
  color: var(--app-text-muted);
  text-align: center;
}

.order-duplicates-dialog__empty strong {
  color: var(--app-text);
  font-weight: 950;
}

.order-duplicates-dialog__list {
  display: grid;
  gap: 12px;
}

.order-duplicates-dialog__group {
  display: grid;
  gap: 12px;
  padding: 14px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius);
  background: var(--color-neutral-50);
}

.order-duplicates-dialog__group-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.order-duplicates-dialog__group-head div {
  min-width: 0;
  display: grid;
  gap: 3px;
}

.order-duplicates-dialog__group-head strong,
.order-duplicates-dialog__group-head span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.order-duplicates-dialog__group-head span {
  color: var(--app-text-muted);
  font-size: 0.8rem;
  font-weight: 850;
}

.order-duplicates-dialog__orders {
  display: grid;
  gap: 7px;
}

.order-duplicates-dialog__orders div {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(120px, auto) auto;
  align-items: center;
  gap: 12px;
  padding: 9px 10px;
  border-radius: var(--app-radius);
  background: var(--color-white);
}

.order-duplicates-dialog__orders span,
.order-duplicates-dialog__orders small {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.order-duplicates-dialog__orders small {
  color: var(--app-text-muted);
  font-weight: 700;
}

@media (max-width: 640px) {
  .order-duplicates-dialog__orders div {
    grid-template-columns: 1fr;
  }
}
</style>

