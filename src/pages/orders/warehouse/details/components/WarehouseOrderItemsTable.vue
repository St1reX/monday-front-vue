<script setup lang="ts">
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Select from 'primevue/select'
import Tag from 'primevue/tag'

import type { StatusResponse } from '@/types/statuses/types/statuses.response.types'
import type { WarehouseOrderItem } from '@/types/warehouse/types/warehouse.response.types'

defineProps<{
  canEditStatuses: boolean
  isSmallOrder: boolean
  isReadOnly: boolean
  items: WarehouseOrderItem[]
  statuses: StatusResponse[]
}>()

const emit = defineEmits<{
  updateStatus: [item: WarehouseOrderItem, status: string]
}>()
</script>

<template>
  <DataTable :value="items" striped-rows class="warehouse-order-items-table">
    <Column header="SKU / model" style="min-width: 230px">
      <template #body="{ data }">
        <strong>{{ data.product.skuCode }}</strong>
        <small>{{ data.product.model }}</small>
      </template>
    </Column>
    <Column field="product.department.name" header="Dział" style="min-width: 150px" />
    <Column field="quantity" header="Ilość" style="width: 90px" />
    <Column :header="isSmallOrder ? 'Paczka' : 'Paleta'" style="min-width: 130px">
      <template #body="{ data }">
        {{ isSmallOrder ? (data.package?.name ?? '-') : (data.pallet?.name ?? '-') }}
      </template>
    </Column>
    <Column header="Status" style="min-width: 180px">
      <template #body="{ data }">
        <Select
          v-if="canEditStatuses && !isReadOnly"
          :model-value="data.status.code"
          :options="statuses"
          option-label="label"
          option-value="code"
          size="small"
          @update:model-value="
            (status) => typeof status === 'string' && emit('updateStatus', data, status)
          "
        />
        <Tag
          v-else
          :value="data.status.label"
          :style="{ backgroundColor: data.status.color || '#607086' }"
        />
        <small v-if="data.errorReason" class="warehouse-item-error">{{ data.errorReason }}</small>
      </template>
    </Column>
  </DataTable>
</template>

<style scoped>
.warehouse-order-items-table :deep(.p-datatable-tbody td) {
  vertical-align: middle;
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
</style>
