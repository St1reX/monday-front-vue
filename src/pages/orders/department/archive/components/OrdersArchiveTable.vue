<script setup lang="ts">
import { Info } from '@lucide/vue'
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Tag from 'primevue/tag'

import type { Order, OrderItem } from '@/types/orders/responses/orders.response.types'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'
import moment from '@/utils/formatDate'

defineProps<{
  orders: Order[]
  itemsByOrder: Record<number, OrderItem[]>
}>()

const emit = defineEmits<{
  details: [order: Order]
}>()

function getOrderName(order: Order): string {
  return order.name || `Zamówienie #${order.id}`
}

function getContractorName(order: Order): string {
  return order.company || order.contractor?.name || 'Bez kontrahenta'
}

function getOrderDetailsLocation(order: Order): { name: string; params: { department: string; id: number } } {
  return {
    name: 'orders-details',
    params: {
      department: order.department.slug,
      id: order.id,
    },
  }
}

function getOrderQuantity(order: Order, itemsByOrder: Record<number, OrderItem[]>): number {
  return (itemsByOrder[order.id] ?? []).reduce((sum, item) => sum + item.quantity, 0)
}

function getStatusStyle(status: StatusResponse | null): Record<string, string> {
  if (!status?.color) return {}

  return {
    background: `${status.color}1f`,
    color: status.color,
  }
}
</script>

<template>
  <DataTable
    class="orders-archive-table"
    :value="orders"
    data-key="id"
    paginator
    :rows="20"
    :rows-per-page-options="[10, 20, 50, 100]"
  >
    <Column header="Archiwizacja" sortable sort-field="updatedAt">
      <template #body="{ data: order }">
        <div class="orders-archive-table__date">
          <strong>{{ moment(order.updatedAt).format('DD.MM.YYYY') }}</strong>
          <span>{{ moment(order.updatedAt).format('HH:mm') }}</span>
        </div>
      </template>
    </Column>

    <Column header="Kontrahent">
      <template #body="{ data: order }">
        <div class="orders-archive-table__order">
          <RouterLink :to="getOrderDetailsLocation(order)">
            {{ getContractorName(order) }}
          </RouterLink>
          <span>{{ getOrderName(order) }}</span>
        </div>
      </template>
    </Column>

    <Column header="Status">
      <template #body="{ data: order }">
        <Tag
          :value="order.status?.label ?? 'Archiwum'"
          severity="secondary"
          :style="getStatusStyle(order.status)"
        />
      </template>
    </Column>

    <Column header="Pozycje">
      <template #body="{ data: order }">
        <div class="orders-archive-table__items">
          <strong>{{ order.itemsCount }} poz. / {{ getOrderQuantity(order, itemsByOrder) }} szt.</strong>
        </div>
      </template>
    </Column>

    <Column header="Akcje">
      <template #body="{ data: order }">
        <Button
          type="button"
          text
          rounded
          title="Szczegóły"
          aria-label="Szczegóły zamówienia"
          @click="emit('details', order)"
        >
          <Info :size="17" />
        </Button>
      </template>
    </Column>
  </DataTable>
</template>

<style scoped>
.orders-archive-table {
  width: 100%;
}

.orders-archive-table :deep(.p-datatable-header-cell) {
  padding: 13px 14px;
  border-bottom: 1px solid var(--app-border);
  background: var(--color-neutral-50);
  color: var(--app-text-muted);
  font-size: 0.76rem;
  font-weight: 950;
  text-align: left;
  text-transform: uppercase;
}

.orders-archive-table :deep(.p-datatable-tbody > tr > td) {
  padding: 14px;
  border-bottom: 1px solid var(--color-neutral-100);
  vertical-align: middle;
}

.orders-archive-table :deep(.p-datatable-tbody > tr:hover > td) {
  background: var(--color-neutral-50);
}

.orders-archive-table__date,
.orders-archive-table__items,
.orders-archive-table__order {
  display: grid;
  gap: 4px;
}

.orders-archive-table__date strong,
.orders-archive-table__items strong,
.orders-archive-table__order a {
  color: var(--app-text);
  font-weight: 950;
  line-height: 1.1;
}

.orders-archive-table__order a {
  width: max-content;
  max-width: 280px;
  overflow: hidden;
  text-decoration: none;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: color 0.18s ease;
}

.orders-archive-table__order a:hover {
  color: var(--app-primary);
  text-decoration: underline;
  text-underline-offset: 4px;
}

.orders-archive-table__date span,
.orders-archive-table__items span,
.orders-archive-table__order span {
  color: var(--app-text-muted);
  font-size: 0.82rem;
  font-weight: 750;
}

.orders-archive-table :deep(.p-paginator) {
  border-top: 1px solid var(--app-border);
}
</style>
