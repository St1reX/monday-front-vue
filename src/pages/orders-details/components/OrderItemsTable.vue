<script setup lang="ts">
import { computed } from 'vue'
import { MessageCircleWarning, Pencil, Trash2 } from '@lucide/vue'
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Select from 'primevue/select'
import Tag from 'primevue/tag'

import type { OrderItem } from '@/types/orders/types/orders.response.types'
import type { StatusResponse } from '@/types/statuses/types/statuses.response.types'

type Option<TValue> = {
  label: string
  value: TValue
  locked?: boolean
}

const props = defineProps<{
  items: OrderItem[]
  duplicateSkus: Set<string>
  laserOptions: Array<Option<number | null>>
  palletOptions: Array<Option<number | null>>
  statusOptions: Array<Option<string>>
  userOptions: Array<Option<number | null>>
}>()

const emit = defineEmits<{
  edit: [item: OrderItem]
  delete: [item: OrderItem]
  updateStatus: [item: OrderItem, status: string]
  updateLaser: [item: OrderItem, laserId: number | null]
  updatePallet: [item: OrderItem, palletId: number | null]
  updateAssignee: [item: OrderItem, userId: number | null]
}>()

const visibleItems = computed(() => props.items)

function getStatusStyle(status: StatusResponse | null): Record<string, string> {
  if (!status?.color) return {}

  return {
    background: `${status.color}1f`,
    color: status.color,
  }
}

function getRowStyle(item: OrderItem): Record<string, string> {
  if (!item.status?.color) return {}

  return {
    background: `${item.status.color}10`,
  }
}

function isDuplicate(item: OrderItem): boolean {
  return props.duplicateSkus.has(item.product.skuCode)
}
</script>

<template>
  <DataTable class="order-items-table" :value="visibleItems" data-key="id" :row-style="getRowStyle">
    <Column header="Produkt">
      <template #body="{ data: item }">
        <div class="order-items-table__product" :class="{ 'is-duplicate': isDuplicate(item) }">
          <strong>{{ item.product.model }}</strong>
          <span>{{ item.product.skuCode }}</span>
        </div>
      </template>
    </Column>

    <Column header="Ilość">
      <template #body="{ data: item }">
        <strong class="order-items-table__quantity">{{ item.quantity }}</strong>
      </template>
    </Column>

    <Column header="Status">
      <template #body="{ data: item }">
        <Select
          :model-value="item.status?.code"
          :options="statusOptions"
          option-label="label"
          option-value="value"
          class="order-items-table__select"
          @update:model-value="emit('updateStatus', item, $event)"
        >
          <template #value>
            <Tag :value="item.status?.label ?? '-'" :style="getStatusStyle(item.status)" />
          </template>
        </Select>
      </template>
    </Column>

    <Column header="Laser">
      <template #body="{ data: item }">
        <Select
          :model-value="item.laserId"
          :options="laserOptions"
          option-label="label"
          option-value="value"
          class="order-items-table__select"
          @update:model-value="emit('updateLaser', item, $event)"
        />
      </template>
    </Column>

    <Column header="Osoba">
      <template #body="{ data: item }">
        <Select
          :model-value="item.product.assignedToId"
          :options="userOptions"
          option-label="label"
          option-value="value"
          class="order-items-table__select"
          @update:model-value="emit('updateAssignee', item, $event)"
        />
      </template>
    </Column>

    <Column header="Paleta">
      <template #body="{ data: item }">
        <Select
          :model-value="item.palletId"
          :options="palletOptions"
          option-label="label"
          option-value="value"
          class="order-items-table__select"
          @update:model-value="emit('updatePallet', item, $event)"
        />
      </template>
    </Column>

    <Column header="Uwagi">
      <template #body="{ data: item }">
        <span class="order-items-table__notes">{{ item.notes || '-' }}</span>
      </template>
    </Column>

    <Column header="Akcje">
      <template #body="{ data: item }">
        <div class="order-items-table__actions">
          <Button type="button" text rounded title="Edytuj" aria-label="Edytuj" @click="emit('edit', item)">
            <Pencil :size="16" />
          </Button>
          <Button
            type="button"
            text
            rounded
            severity="danger"
            title="Usuń"
            aria-label="Usuń"
            @click="emit('delete', item)"
          >
            <Trash2 :size="16" />
          </Button>
        </div>
      </template>
    </Column>

    <template #empty>
      <div class="order-items-table__empty">
        <MessageCircleWarning :size="36" />
        <strong>Brak pozycji</strong>
        <span>Filtry nie zwróciły żadnych produktów.</span>
      </div>
    </template>
  </DataTable>
</template>

<style scoped>
.order-items-table {
  width: 100%;
}

.order-items-table :deep(.p-datatable-header-cell) {
  padding: 9px 10px;
  border-bottom: 1px solid var(--app-border);
  background: var(--color-neutral-50);
  color: var(--app-text-muted);
  font-size: 0.72rem;
  font-weight: 950;
  text-transform: uppercase;
}

.order-items-table :deep(.p-datatable-tbody > tr > td) {
  padding: 7px 10px;
  border-bottom: 1px solid var(--color-neutral-100);
  background: transparent;
  vertical-align: middle;
}

.order-items-table :deep(.p-datatable-tbody > tr:hover > td) {
  background: var(--color-primary-50);
}

.order-items-table__product {
  min-width: 220px;
  display: grid;
  gap: 2px;
  padding-left: 8px;
  border-left: 3px solid transparent;
}

.order-items-table__product.is-duplicate {
  border-left-color: var(--app-danger);
}

.order-items-table__product strong,
.order-items-table__product span,
.order-items-table__notes {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.order-items-table__product strong {
  color: var(--app-text);
  font-size: 0.88rem;
  font-weight: 900;
}

.order-items-table__product span,
.order-items-table__notes {
  color: var(--app-text-muted);
  font-size: 0.76rem;
  font-weight: 750;
}

.order-items-table__quantity {
  color: var(--app-primary);
  font-size: 0.92rem;
}

.order-items-table__select {
  width: 150px;
}

.order-items-table__select :deep(.p-select-label) {
  padding-top: 0.4rem;
  padding-bottom: 0.4rem;
}

.order-items-table__notes {
  display: block;
  max-width: 220px;
}

.order-items-table__actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.order-items-table__empty {
  min-height: 220px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 8px;
  color: var(--app-text-muted);
  text-align: center;
}

.order-items-table__empty strong {
  color: var(--app-text);
}
</style>
