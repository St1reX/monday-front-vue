<script setup lang="ts">
import { FileText, QrCode } from '@lucide/vue'
import Dialog from 'primevue/dialog'

import type { Pallet } from '@/types/orders/responses/orders.response.types'

const visible = defineModel<boolean>('visible', { required: true })

defineProps<{
  pallet: Pallet | null
}>()

const emit = defineEmits<{
  packingList: []
  palletLabel: []
}>()

function selectDocument(type: 'packingList' | 'palletLabel'): void {
  visible.value = false

  if (type === 'packingList') emit('packingList')
  else emit('palletLabel')
}
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    :draggable="false"
    class="order-pallet-documents-dialog"
    :style="{ width: 'min(620px, calc(100vw - 24px))' }"
  >
    <template #header>
      <div class="order-pallet-documents-dialog__header">
        <span><FileText :size="22" /></span>
        <div>
          <strong>Drukowanie dokumentów</strong>
          <small>{{ pallet?.name ?? 'Wybierz dokument do wydruku' }}</small>
        </div>
      </div>
    </template>

    <div class="order-pallet-documents-dialog__options">
      <button type="button" class="order-pallet-documents-dialog__option" @click="selectDocument('packingList')">
        <FileText :size="21" />
        <span>
          <strong>Packing list</strong>
          <small>Lista pozycji przypisanych do palety.</small>
        </span>
      </button>
      <button type="button" class="order-pallet-documents-dialog__option" @click="selectDocument('palletLabel')">
        <QrCode :size="21" />
        <span>
          <strong>Naklejka paletowa</strong>
          <small>Etykieta 100 × 80 mm z kodem QR palety.</small>
        </span>
      </button>
    </div>
  </Dialog>
</template>

<style scoped>
.order-pallet-documents-dialog__header,
.order-pallet-documents-dialog__option {
  display: flex;
  align-items: center;
}

.order-pallet-documents-dialog__header {
  gap: 10px;
}

.order-pallet-documents-dialog__header > span {
  display: grid;
  place-items: center;
  color: var(--app-primary);
}

.order-pallet-documents-dialog__header div,
.order-pallet-documents-dialog__option span {
  display: grid;
  gap: 3px;
}

.order-pallet-documents-dialog__header strong,
.order-pallet-documents-dialog__option strong {
  color: var(--app-text);
  font-weight: 950;
}

.order-pallet-documents-dialog__header small,
.order-pallet-documents-dialog__option small {
  color: var(--app-text-muted);
}

.order-pallet-documents-dialog__options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.order-pallet-documents-dialog__option {
  gap: 11px;
  min-height: 112px;
  padding: 15px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius);
  background: var(--color-white);
  color: var(--app-primary);
  text-align: left;
  cursor: pointer;
}

.order-pallet-documents-dialog__option:hover {
  border-color: var(--app-primary);
  background: var(--color-primary-50);
}

@media (max-width: 560px) {
  .order-pallet-documents-dialog__options {
    grid-template-columns: 1fr;
  }
}
</style>
