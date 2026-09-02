<script setup lang="ts">
import { Boxes, CheckCircle2, FileText, Pencil, Trash2 } from '@lucide/vue'
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Tag from 'primevue/tag'

import { palletStatusCodes } from '@/constants/pallets/pallets.const'
import type { Pallet } from '@/types/orders/types/orders.response.types'
import moment from '@/utils/formatDate'

defineProps<{
  canManagePallets: boolean
  isOrderLocked: boolean
  pallets: Pallet[]
}>()

const emit = defineEmits<{
  delete: [pallet: Pallet]
  edit: [pallet: Pallet]
  packingList: [pallet: Pallet]
  ready: [pallet: Pallet]
}>()

function formatDate(value: string | null): string {
  return value ? moment(value).format('DD.MM.YYYY HH:mm') : '-'
}

function getStatusStyle(pallet: Pallet): Record<string, string> {
  if (!pallet.status.color) return {}

  return {
    background: `${pallet.status.color}1f`,
    color: pallet.status.color,
  }
}

function getReadyButtonTitle(pallet: Pallet): string {
  if (pallet.status.code !== palletStatusCodes.inProgress) return 'Paleta jest już zgłoszona'

  return 'Zgłoś gotowość palety'
}
</script>

<template>
  <section class="order-pallets-table">
    <div v-if="pallets.length === 0" class="order-pallets-table__empty">
      <Boxes :size="42" />
      <strong>Brak palet</strong>
      <span>Dodaj pierwszą paletę dla tego zamówienia, żeby rozpocząć pakowanie.</span>
    </div>

    <DataTable v-else class="order-pallets-table__table" :value="pallets" data-key="id">
      <Column header="Paleta">
        <template #body="{ data: pallet }">
          <div class="order-pallets-table__name">
            <strong>{{ pallet.name }}</strong>
            <span>{{ pallet.type || 'Bez typu' }}</span>
          </div>
        </template>
      </Column>

      <Column header="Status">
        <template #body="{ data: pallet }">
          <Tag :value="pallet.status.label" :style="getStatusStyle(pallet)" />
        </template>
      </Column>

      <Column header="Pozycje">
        <template #body="{ data: pallet }">
          <strong>{{ pallet.summary.itemCount }}</strong>
          <span class="order-pallets-table__muted"> / {{ pallet.summary.quantity }} szt.</span>
        </template>
      </Column>

      <Column header="Waga">
        <template #body="{ data: pallet }">
          <strong>{{ pallet.summary.totalWeightKg.toFixed(2) }} kg</strong>
        </template>
      </Column>

      <Column header="Gotowa">
        <template #body="{ data: pallet }">
          <span class="order-pallets-table__muted">{{ formatDate(pallet.readyForTransportAt) }}</span>
        </template>
      </Column>

      <Column header="Akcje">
        <template #body="{ data: pallet }">
          <div class="order-pallets-table__actions">
            <Button
              type="button"
              text
              rounded
              title="Packing list"
              aria-label="Packing list"
              @click="emit('packingList', pallet)"
            >
              <FileText :size="16" />
            </Button>
            <Button
              type="button"
              text
              rounded
              title="Edytuj"
              aria-label="Edytuj"
              @click="emit('edit', pallet)"
            >
              <Pencil :size="16" />
            </Button>
            <Button
              v-if="!isOrderLocked"
              type="button"
              text
              rounded
              severity="success"
              :title="getReadyButtonTitle(pallet)"
              aria-label="Zgłoś do odbioru"
              :disabled="pallet.status.code !== palletStatusCodes.inProgress"
              @click="emit('ready', pallet)"
            >
              <CheckCircle2 :size="16" />
            </Button>
            <Button
              v-if="canManagePallets && !isOrderLocked"
              type="button"
              text
              rounded
              severity="danger"
              title="Usuń"
              aria-label="Usuń"
              :disabled="pallet.status.code !== palletStatusCodes.inProgress || pallet.summary.itemCount > 0"
              @click="emit('delete', pallet)"
            >
              <Trash2 :size="16" />
            </Button>
          </div>
        </template>
      </Column>
    </DataTable>
  </section>
</template>

<style scoped>
.order-pallets-table {
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: var(--app-radius);
  background: var(--color-white);
  box-shadow: 0 14px 36px rgba(18, 31, 104, 0.07);
  overflow: hidden;
}

.order-pallets-table__table :deep(.p-datatable-header-cell) {
  padding: 9px 10px;
  background: var(--color-neutral-50);
  color: var(--app-text-muted);
  font-size: 0.72rem;
  font-weight: 950;
  text-transform: uppercase;
}

.order-pallets-table__table :deep(.p-datatable-tbody > tr > td) {
  padding: 8px 10px;
  border-bottom: 1px solid var(--color-neutral-100);
}

.order-pallets-table__name {
  display: grid;
  gap: 2px;
}

.order-pallets-table__name span,
.order-pallets-table__muted {
  color: var(--app-text-muted);
  font-size: 0.78rem;
  font-weight: 750;
}

.order-pallets-table__actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.order-pallets-table__empty {
  min-height: 320px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 10px;
  color: var(--app-text-muted);
}

.order-pallets-table__empty strong {
  color: var(--app-text);
  font-size: 1rem;
  font-weight: 950;
}

.order-pallets-table__empty span {
  max-width: 360px;
  line-height: 1.45;
}

@media (max-width: 920px) {
  .order-pallets-table {
    overflow-x: auto;
  }

  .order-pallets-table__table {
    min-width: 900px;
  }
}
</style>
