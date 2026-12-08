<script setup lang="ts">
import { ref, watch } from 'vue'
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import Dialog from 'primevue/dialog'

import { warehouseApiClient } from '@/api/warehouse/WarehouseApiClient'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import type { WarehouseOrder } from '@/types/warehouse/responses/warehouse.response.types'

const visible = defineModel<boolean>('visible', { required: true })
const props = defineProps<{ order: WarehouseOrder | null }>()
const emit = defineEmits<{ updated: [order: WarehouseOrder] }>()

const toast = useAppToast()
const noContainers = ref(false)
const invertedPacking = ref(false)

watch(visible, (isVisible) => {
  if (!isVisible || !props.order) return
  noContainers.value = props.order.noContainers ?? false
  invertedPacking.value = props.order.invertedPacking
})

function disableInvertedPackingWhenPalletsEnabled(): void {
  if (!noContainers.value) invertedPacking.value = false
}

async function startCollection(): Promise<void> {
  if (!props.order || props.order.noContainers !== null) return

  const updatedOrder = await warehouseApiClient.startCollection(props.order.id, {
    createSession: false,
    noContainers: noContainers.value,
    invertedPacking: invertedPacking.value,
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
      <label class="warehouse-order-start-dialog__option" for="no-containers">
        <Checkbox v-model="noContainers" input-id="no-containers" binary @update:model-value="disableInvertedPackingWhenPalletsEnabled" />
        <span>
          <strong>{{ order?.isSmallOrder ? 'Tryb bez paczek' : 'Tryb bez palet' }}</strong>
          <small v-if="order?.isSmallOrder">System utworzy techniczną paczkę P01 i przypisze do niej zbierane pozycje.</small>
          <small v-else>System utworzy techniczną paletę M01 i przypisze do niej zbierane pozycje.</small>
        </span>
      </label>
      <label v-if="!order?.isSmallOrder" class="warehouse-order-start-dialog__option" :class="{ 'is-disabled': !noContainers }" for="inverted-packing">
        <Checkbox v-model="invertedPacking" input-id="inverted-packing" binary :disabled="!noContainers" />
        <span><strong>Inwersja pakowania</strong><small>Wszystkie pozycje od razu będą oznaczone jako zebrane i przypisane do M01.</small></span>
      </label>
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
.warehouse-order-start-dialog__option { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: .7rem; align-items: start; border: 1px solid var(--app-border); border-radius: var(--app-radius-md); padding: .75rem; cursor: pointer; }
.warehouse-order-start-dialog__option.is-disabled { opacity: var(--app-opacity-disabled); cursor: not-allowed; }
.warehouse-order-start-dialog__option strong, .warehouse-order-start-dialog__option small { display: block; }
.warehouse-order-start-dialog__option small { margin-top: .2rem; color: var(--app-text-muted); font-size: .78rem; font-weight: 700; line-height: 1.4; }
</style>
