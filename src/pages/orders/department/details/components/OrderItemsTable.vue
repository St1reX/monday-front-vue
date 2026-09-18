<script setup lang="ts">
import { computed } from 'vue'
import { MessageCircleWarning, Pencil, Trash2 } from '@lucide/vue'
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Select from 'primevue/select'
import Tag from 'primevue/tag'

import type { OrderItem } from '@/types/orders/responses/orders.response.types'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'

type Option<TValue> = {
  label: string
  value: TValue
  locked?: boolean
}

const props = defineProps<{
  disabled?: boolean
  lockedItemIds?: ReadonlySet<number>
  items: OrderItem[]
  laserOptions: Array<Option<number | null>>
  palletOptions: Array<Option<number | null>>
  statusOptions: Array<Option<string | null>>
  userOptions: Array<Option<number | null>>
}>()

const emit = defineEmits<{
  edit: [item: OrderItem]
  delete: [item: OrderItem]
  updateStatus: [item: OrderItem, status: string | null]
  updateLaser: [item: OrderItem, laserId: number | null]
  updatePallet: [item: OrderItem, palletId: number | null]
  updateAssignee: [item: OrderItem, userId: number | null]
}>()

const rowHeightPx = 54
const virtualScrollerOptions = {
  itemSize: rowHeightPx,
  numToleratedItems: 12,
}
const tableRenderKey = computed(() => props.items.map((item) => item.id).join('-'))

function getStatusStyle(status: StatusResponse | null): Record<string, string> {
  if (!status?.color) return {}

  return {
    background: `${status.color}1f`,
    color: status.color,
  }
}

function getRowStyle(item: OrderItem): Record<string, string> {
  if (props.lockedItemIds?.has(item.id)) {
    return {
      background:
        'linear-gradient(90deg, rgba(245, 158, 11, 0.52) 0, rgba(245, 158, 11, 0.52) 5px, rgba(255, 247, 237, 0.96) 5px, rgba(255, 247, 237, 0.96) 100%)',
    }
  }

  if (!item.status?.color) return {}

  return {
    background: `linear-gradient(90deg, ${item.status.color}30 0, ${item.status.color}30 5px, ${item.status.color}18 5px, ${item.status.color}18 100%)`,
  }
}

function isItemLocked(item: OrderItem): boolean {
  return Boolean(props.disabled || props.lockedItemIds?.has(item.id))
}

</script>

<template>
  <DataTable
    :key="tableRenderKey"
    class="order-items-table"
    :value="items"
    data-key="id"
    scrollable
    scroll-height="calc(100vh - 482px)"
    :row-style="getRowStyle"
    :virtual-scroller-options="virtualScrollerOptions"
  >
    <Column header="Produkt" style="width: 50%; min-width: 320px">
      <template #body="{ data: item }">
        <div class="order-items-table__product">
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
          :disabled="isItemLocked(item)"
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
          :disabled="isItemLocked(item)"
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
          :disabled="isItemLocked(item)"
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
          :disabled="isItemLocked(item)"
          @update:model-value="emit('updatePallet', item, $event)"
        />
      </template>
    </Column>

    <Column header="Uwagi" style="width: 108px; min-width: 108px; max-width: 108px">
      <template #body="{ data: item }">
        <span class="order-items-table__notes">{{ item.notes || '-' }}</span>
      </template>
    </Column>

    <Column header="Akcje">
      <template #body="{ data: item }">
        <div class="order-items-table__actions">
          <Button type="button" text rounded title="Edytuj" aria-label="Edytuj" :disabled="isItemLocked(item)" @click="emit('edit', item)">
            <Pencil :size="16" />
          </Button>
          <Button
            type="button"
            text
            rounded
            severity="danger"
            title="Usuń"
            aria-label="Usuń"
            :disabled="isItemLocked(item)"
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

.order-items-table :deep(.p-datatable-wrapper) {
  min-height: 280px;
  max-height: calc(100vh - 482px);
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
  height: 54px;
  padding: 5px 10px;
  border-bottom: 1px solid var(--color-neutral-100);
  background: transparent;
  vertical-align: middle;
}

.order-items-table :deep(.p-datatable-tbody > tr:hover > td) {
  background-color: rgba(246, 249, 255, 0.94);
}

.order-items-table__product {
  min-width: 0;
  display: grid;
  gap: 2px;
  padding-left: 8px;
  border-left: 3px solid transparent;
}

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
  line-height: 1.25;
  overflow-wrap: anywhere;
  white-space: normal;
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
  height: 40px;
  width: 150px;
}

.order-items-table__select :deep(.p-select-label) {
  display: flex;
  align-items: center;
  padding-top: 0.35rem;
  padding-bottom: 0.35rem;
}

.order-items-table__notes {
  display: block;
  max-width: 100%;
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
