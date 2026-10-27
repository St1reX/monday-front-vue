<script setup lang="ts">
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import { Check, Ellipsis, Split, X } from '@lucide/vue'
import Tag from 'primevue/tag'
import { computed, ref, watch } from 'vue'

import type { WarehouseOrderItem } from '@/types/warehouse/responses/warehouse.response.types'
import { warehouseItemStatusCodes } from '@/constants/warehouse/warehouseWorkflow.const'
import { getStatusColor } from '@/utils/styles/statusUtils'
import { getWarehouseContainerNames } from '../utils/warehouseContainerNames'

const props = defineProps<{
  canManageItems: boolean
  canEditStatuses: boolean
  isSmallOrder: boolean
  isReadOnly: boolean
  items: WarehouseOrderItem[]
}>()

const first = ref(0)

const partiallyCollectedProductIds = computed(() => {
  const occurrences = new Map<number, number>()

  for (const item of props.items) {
    occurrences.set(item.productId, (occurrences.get(item.productId) ?? 0) + 1)
  }

  return new Set([...occurrences].filter(([, count]) => count > 1).map(([productId]) => productId))
})

function isPartiallyCollected(item: WarehouseOrderItem): boolean {
  return partiallyCollectedProductIds.value.has(item.productId)
}

function containerNames(item: WarehouseOrderItem): string {
  return getWarehouseContainerNames(item, props.isSmallOrder) || '-'
}

watch(
  () => props.items,
  () => {
    first.value = 0
  },
)

const emit = defineEmits<{
  collect: [item: WarehouseOrderItem]
  uncollect: [item: WarehouseOrderItem]
  collectPartially: [item: WarehouseOrderItem]
  actions: [item: WarehouseOrderItem]
}>()
</script>

<template>
  <DataTable
    v-model:first="first"
    :value="items"
    paginator
    :rows="25"
    :rows-per-page-options="[10, 25, 50, 100]"
    paginator-template="RowsPerPageDropdown FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink"
    striped-rows
    class="warehouse-order-items-table"
  >
    <Column header="SKU / model" style="min-width: 230px">
      <template #body="{ data }">
        <strong>{{ data.product.skuCode }}</strong>
        <small>{{ data.product.model }}</small>
        <span v-if="isPartiallyCollected(data)" class="warehouse-item-partial"
          >Produkt częściowo zrealizowany</span
        >
      </template>
    </Column>
    <Column field="product.department.name" header="Dział" style="min-width: 150px" />
    <Column field="quantity" header="Ilość" style="width: 90px" />
    <Column :header="isSmallOrder ? 'Paczka' : 'Paleta'" style="min-width: 130px">
      <template #body="{ data }">
        {{ containerNames(data) }}
      </template>
    </Column>
    <Column header="Status" style="min-width: 180px">
      <template #body="{ data }">
        <Tag
          :value="data.status.label"
          :style="{ backgroundColor: getStatusColor(data.status) }"
          class="warehouse-item-status"
        />
        <small v-if="data.errorReason" class="warehouse-item-error">{{ data.errorReason }}</small>
      </template>
    </Column>
    <Column
      header-class="warehouse-order-items-table__actions-column"
      style="width: 1%; min-width: 370px; white-space: nowrap; text-align: right"
      header-style="text-align: right"
      body-style="text-align: right"
    >
      <template #header>
        <span class="p-datatable-column-title warehouse-order-items-table__actions-header"
          >Akcje</span
        >
      </template>
      <template #body="{ data }">
        <div v-if="canManageItems && !isReadOnly" class="row-actions" aria-label="Akcje pozycji">
          <template v-if="canEditStatuses">
            <button
              class="item-action"
              :disabled="data.status.code === warehouseItemStatusCodes.collected"
              @click="emit('collect', data)"
            >
              <Check :size="15" /> Zebrane
            </button>
            <button
              class="item-action"
              :disabled="
                data.status.code !== warehouseItemStatusCodes.notCollected || data.quantity <= 1
              "
              @click="emit('collectPartially', data)"
            >
              <Split :size="15" /> Częściowo
            </button>
            <button
              class="item-action"
              :disabled="data.status.code === warehouseItemStatusCodes.notCollected"
              @click="emit('uncollect', data)"
            >
              <X :size="15" /> Niezebrane
            </button>
          </template>
          <button class="item-menu-button" title="Akcje pozycji" @click="emit('actions', data)">
            <Ellipsis :size="18" />
          </button>
        </div>
        <span v-else>-</span>
      </template>
    </Column>
  </DataTable>
</template>

<style scoped>
.warehouse-order-items-table :deep(.p-datatable-tbody td) {
  vertical-align: middle;
}
.warehouse-order-items-table
  :deep(.warehouse-order-items-table__actions-column .p-column-header-content) {
  width: 100%;
}
.warehouse-order-items-table__actions-header {
  display: block;
  width: 100%;
  text-align: right;
}
.warehouse-order-items-table :deep(.p-paginator) {
  gap: 0.3rem;
  border-top: 1px solid var(--app-border-color, var(--app-border));
  padding: 0.75rem;
}

strong,
small {
  display: block;
}

small {
  margin-top: 3px;
  color: var(--app-text-muted);
}

.warehouse-item-error {
  color: var(--p-red-600);
}
.warehouse-item-partial {
  display: inline-flex;
  margin-top: 6px;
  border: 1px solid color-mix(in srgb, var(--app-primary) 22%, transparent);
  border-radius: 999px;
  padding: 3px 7px;
  background: color-mix(in srgb, var(--app-primary) 9%, var(--color-white));
  color: var(--app-primary);
  font-size: 0.7rem;
  font-weight: 850;
  line-height: 1.2;
}
.warehouse-item-status,
.warehouse-item-status :deep(.p-tag-label) {
  color: var(--color-white) !important;
  font-weight: 800;
}
.row-actions {
  display: inline-grid;
  grid-template-columns: repeat(3, minmax(92px, 1fr)) 38px;
  gap: 0.25rem;
  padding: 0.25rem;
  border: 1px solid var(--app-border-color, var(--app-border));
  border-radius: var(--app-radius-md);
  background: var(--app-bg);
  text-align: left;
}
.item-action {
  display: inline-flex;
  min-height: 34px;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  border: 1px solid transparent;
  border-radius: var(--app-radius-sm);
  padding: 0.42rem 0.58rem;
  background: var(--color-white);
  color: var(--app-text-color, var(--app-text-heading));
  font: inherit;
  font-size: 0.78rem;
  font-weight: 800;
  cursor: pointer;
}
.item-action:hover:not(:disabled),
.item-menu-button:hover:not(:disabled) {
  border-color: #c7d2fe;
  background: #eff6ff;
  color: #1d4ed8;
}
.item-action:disabled {
  cursor: default;
  background: var(--app-border);
  color: #94a3b8;
}
.item-menu-button {
  display: inline-grid;
  width: 38px;
  height: 38px;
  place-items: center;
  border: 1px solid var(--app-border-color, #cbd5e1);
  border-radius: var(--app-radius-md);
  background: var(--color-white);
  color: var(--app-text-color, var(--app-text-heading));
  cursor: pointer;
}
</style>
