<script setup lang="ts">
import { computed } from 'vue'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Tag from 'primevue/tag'
import { formatWeight } from '@/utils/formatting/numberUtils'
import { getStatusStyle } from '@/utils/styles/statusUtils'
import type { DriverCargoRow } from '@/types/drivers/responses/driverTransportCargo.response.types'

const props = defineProps<{ cargo: DriverCargoRow[]; loading?: boolean }>()
const rows = computed(() =>
  props.cargo.map((item) => ({ ...item, key: `${item.kind}:${item.id}` })),
)
const kindLabels = {
  pallet: 'Paleta / skrzynia',
  order_item: 'Pozycja zamówienia',
  shortage: 'Brak',
}
const hasWeight = computed(() => props.cargo.some((item) => item.weightKg !== null))
const hasStatus = computed(() => props.cargo.some((item) => item.status))
const hasReservation = computed(() => props.cargo.some((item) => item.releasedAt !== undefined))
</script>

<template>
  <DataTable
    :value="rows"
    data-key="key"
    :loading="loading"
    :paginator="rows.length > 8"
    :rows="8"
    scrollable
    class="transport-cargo-table"
  >
    <template #empty>Brak dostępnego ładunku dla wybranego zakresu.</template>
    <Column header="Ładunek">
      <template #body="{ data }">
        <strong>{{
          data.name ?? data.skuCode ?? kindLabels[data.kind as keyof typeof kindLabels]
        }}</strong>
        <small v-if="data.name || data.skuCode"
          >{{ kindLabels[data.kind as keyof typeof kindLabels]
          }}<template v-if="data.skuCode"> · {{ data.skuCode }}</template></small
        >
      </template>
    </Column>
    <Column field="quantity" header="Szt." />
    <Column v-if="hasWeight" header="Waga">
      <template #body="{ data }">{{
        data.weightKg === null ? '—' : formatWeight(data.weightKg, { unit: 'kg' })
      }}</template>
    </Column>
    <Column v-if="hasStatus" header="Status">
      <template #body="{ data }"
        ><Tag v-if="data.status" :value="data.status.label" :style="getStatusStyle(data.status)"
      /></template>
    </Column>
    <Column v-if="hasReservation" header="Rezerwacja">
      <template #body="{ data }"
        ><Tag
          :value="data.releasedAt ? 'Zwolniona' : 'Przypisana'"
          :severity="data.releasedAt ? 'secondary' : 'info'"
      /></template>
    </Column>
  </DataTable>
</template>

<style scoped>
.transport-cargo-table {
  font-size: 0.82rem;
}
.transport-cargo-table strong {
  display: block;
  overflow-wrap: anywhere;
}
.transport-cargo-table small {
  display: block;
  margin-top: 4px;
  color: var(--app-text-muted);
  font-size: 0.72rem;
}
</style>
