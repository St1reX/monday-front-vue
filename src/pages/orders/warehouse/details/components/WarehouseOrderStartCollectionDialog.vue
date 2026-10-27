<script setup lang="ts">
import { ref, watch } from 'vue'
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import Dialog from 'primevue/dialog'
import Message from 'primevue/message'

import { warehouseApiClient } from '@/api/warehouse/WarehouseApiClient'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import { warehouseOrderTypeLabel, warehouseOrderTypes } from '@/constants/warehouse/warehouseWorkflow.const'
import type { WarehouseOrder } from '@/types/warehouse/responses/warehouse.response.types'

const visible = defineModel<boolean>('visible', { required: true })
const props = defineProps<{ order: WarehouseOrder | null }>()
const emit = defineEmits<{ updated: [order: WarehouseOrder] }>()

const toast = useAppToast()
const noPallets = ref(false)
const invertedPacking = ref(false)

watch(visible, (isVisible) => {
  if (!isVisible || !props.order) return
  noPallets.value = props.order.noPallets
  invertedPacking.value = props.order.invertedPacking
})

function disableInvertedPackingWhenPalletsEnabled(): void {
  if (!noPallets.value) invertedPacking.value = false
}

async function startCollection(): Promise<void> {
  if (!props.order) return

  const updatedOrder = await warehouseApiClient.startCollection(props.order.id, {
    createSession: false,
    noPallets: props.order.isSmallOrder ? false : noPallets.value,
    invertedPacking: props.order.isSmallOrder ? false : invertedPacking.value,
  })
  emit('updated', updatedOrder)
  visible.value = false
  toast.success('Zbieranie zostało rozpoczęte')
}
</script>

<template>
  <Dialog v-model:visible="visible" modal header="Rozpocznij zbieranie" :draggable="false">
    <div class="warehouse-order-start-dialog">
      <p>Zamówienie przejdzie do aktywnego zbierania. Z panelu administratora nie tworzymy sesji pakowania.</p>
      <template v-if="!order?.isSmallOrder">
        <label class="warehouse-order-start-dialog__option" for="no-pallets">
          <Checkbox v-model="noPallets" input-id="no-pallets" binary @update:model-value="disableInvertedPackingWhenPalletsEnabled" />
          <span><strong>Tryb bez palet</strong><small>System utworzy techniczną paletę M01 i przypisze do niej zbierane pozycje.</small></span>
        </label>
        <label class="warehouse-order-start-dialog__option" :class="{ 'is-disabled': !noPallets }" for="inverted-packing">
          <Checkbox v-model="invertedPacking" input-id="inverted-packing" binary :disabled="!noPallets" />
          <span><strong>Inwersja pakowania</strong><small>Wszystkie pozycje od razu będą oznaczone jako zebrane i przypisane do M01.</small></span>
        </label>
      </template>
      <Message v-else severity="info">
        {{ warehouseOrderTypeLabel(warehouseOrderTypes.small) }} zamówienie używa paczek,
        dlatego tryby paletowe nie są dostępne.
      </Message>
    </div>
    <template #footer>
      <Button label="Anuluj" severity="secondary" text @click="visible = false" />
      <Button label="Rozpocznij zbieranie" @click="startCollection" />
    </template>
  </Dialog>
</template>

<style scoped>
.warehouse-order-start-dialog { display: grid; gap: .8rem; min-width: min(100%, 430px); }
.warehouse-order-start-dialog > p { margin: 0; color: var(--app-text-muted); font-weight: 600; line-height: 1.5; }
.warehouse-order-start-dialog__option { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: .7rem; align-items: start; border: 1px solid var(--app-border-color, #dce4ee); border-radius: var(--app-radius-md); padding: .75rem; cursor: pointer; }
.warehouse-order-start-dialog__option.is-disabled { opacity: var(--app-opacity-disabled); cursor: not-allowed; }
.warehouse-order-start-dialog__option strong, .warehouse-order-start-dialog__option small { display: block; }
.warehouse-order-start-dialog__option small { margin-top: .2rem; color: var(--app-text-muted); font-size: .78rem; font-weight: 700; line-height: 1.4; }
</style>
