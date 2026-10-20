<script setup lang="ts">
import { Boxes, CheckCircle2, Pencil, Printer, Share2, Trash2 } from '@lucide/vue'
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Tag from 'primevue/tag'

import { palletStatusCodes } from '@/constants/pallets/pallets.const'
import type { Pallet } from '@/types/orders/responses/orders.response.types'
import moment from '@/utils/formatDate'
import { getStatusStyle } from '@/utils/statusUtils'

const props = defineProps<{
  canManagePallets: boolean
  canWritePallets: boolean
  departmentId: number
  isOrderLocked: boolean
  pallets: Pallet[]
}>()

const emit = defineEmits<{
  delete: [pallet: Pallet]
  edit: [pallet: Pallet]
  documents: [pallet: Pallet]
  ready: [pallet: Pallet]
}>()

function formatDate(value: string | null): string {
  return value ? moment(value).format('DD.MM.YYYY HH:mm') : '-'
}

function getReadyButtonTitle(pallet: Pallet): string {
  if (pallet.status.code !== palletStatusCodes.inProgress) return 'Paleta jest już ukończona'

  return 'Zakończ paletę'
}

function isPalletOwner(pallet: Pallet): boolean {
  return pallet.ownerDepartmentId === props.departmentId
}
</script>

<template>
  <section class="order-pallets-table" data-tour="order-pallets-table">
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
            <span v-if="!isPalletOwner(pallet)" class="order-pallets-table__shared-badge">
              <Share2 :size="12" />
              Współdzielone
            </span>
          </div>
        </template>
      </Column>

      <Column header="Status">
        <template #body="{ data: pallet }">
          <Tag :value="pallet.status.label" :style="getStatusStyle(pallet.status)" />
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

      <Column header="Ukończona">
        <template #body="{ data: pallet }">
          <span class="order-pallets-table__muted">{{ formatDate(pallet.finishedAt) }}</span>
        </template>
      </Column>

      <Column header="Akcje">
        <template #body="{ data: pallet }">
          <div class="order-pallets-table__actions">
            <Button
              type="button"
              text
              rounded
              :data-tour="pallet.id === props.pallets[0]?.id ? 'order-pallets-documents' : undefined"
              title="Drukuj dokumenty palety"
              aria-label="Drukuj dokumenty palety"
              @click="emit('documents', pallet)"
            >
              <Printer :size="16" />
            </Button>
            <Button
              type="button"
              text
              rounded
              :data-tour="pallet.id === props.pallets[0]?.id ? 'order-pallets-workspace' : undefined"
              title="Edytuj"
              aria-label="Edytuj"
              @click="emit('edit', pallet)"
            >
              <Pencil :size="16" />
            </Button>
            <Button
              v-if="canWritePallets && !isOrderLocked && isPalletOwner(pallet)"
              type="button"
              text
              rounded
              severity="success"
              :data-tour="pallet.id === props.pallets[0]?.id ? 'order-pallets-ready' : undefined"
              :title="getReadyButtonTitle(pallet)"
              aria-label="Zakończ paletę"
              :disabled="pallet.status.code !== palletStatusCodes.inProgress"
              @click="emit('ready', pallet)"
            >
              <CheckCircle2 :size="16" />
            </Button>
            <Button
              v-if="canManagePallets && !isOrderLocked && isPalletOwner(pallet)"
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

.order-pallets-table__shared-badge {
  width: fit-content;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-top: 3px;
  padding: 3px 7px;
  border: 1px solid color-mix(in srgb, var(--app-primary) 18%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--app-primary) 7%, transparent);
  color: var(--app-primary);
  font-size: 0.68rem;
  font-weight: 850;
  line-height: 1.2;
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
