<script setup lang="ts">
import { ref, watch } from 'vue'
import { Plus, Trash2, Weight } from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import Message from 'primevue/message'

import { warehouseApiClient } from '@/api/warehouse/WarehouseApiClient'
import { useAppConfirm } from '@/composables/useAppConfirm'
import { useAppToast } from '@/composables/useAppToast'
import type { WarehouseOrder } from '@/types/warehouse/types/warehouse.response.types'

type TransportPallet = { palletId: number; palletName: string; manualWeightKg: number | null }
type NewTransportPallet = { name: string; manualWeightKg: number | null }

const visible = defineModel<boolean>('visible', { required: true })
const props = defineProps<{ order: WarehouseOrder | null }>()
const emit = defineEmits<{ updated: [order: WarehouseOrder] }>()

const confirm = useAppConfirm()
const toast = useAppToast()
const noPalletRows = ref<NewTransportPallet[]>([])
const palletWeights = ref<TransportPallet[]>([])

watch(visible, async (isVisible) => {
  if (!isVisible || !props.order) return

  if (props.order.noPallets) {
    noPalletRows.value = [{ name: 'M01', manualWeightKg: null }]
    return
  }

  if (!props.order.isSmallOrder) {
    const pallets = await warehouseApiClient.getPallets(props.order.id)
    palletWeights.value = pallets.map((pallet) => ({
      palletId: pallet.id,
      palletName: pallet.name,
      manualWeightKg: pallet.manualWeightKg,
    }))
  }
})

function addPallet(): void {
  noPalletRows.value.push({
    name: `M${String(noPalletRows.value.length + 1).padStart(2, '0')}`,
    manualWeightKg: null,
  })
}

function removePallet(index: number): void {
  if (noPalletRows.value.length > 1) noPalletRows.value.splice(index, 1)
}

function submit(): void {
  if (!props.order) return
  const pallets = props.order.noPallets ? noPalletRows.value : palletWeights.value
  if (!props.order.isSmallOrder && (!pallets.length || pallets.some((pallet) => !Number.isFinite(pallet.manualWeightKg)))) {
    toast.warning('Uzupełnij ręczne wagi wszystkich palet przed przygotowaniem transportu.')
    return
  }

  confirm.require({
    header: 'Przygotować transport?',
    message: props.order.isSmallOrder
      ? 'System sprawdzi gotowość paczek i wygenerowane etykiety.'
      : 'System zapisze ręczne wagi palet i przełączy zamówienie do transportu.',
    acceptLabel: 'Przygotuj transport',
    accept: async () => {
      const transportPallets = props.order!.isSmallOrder
        ? []
        : pallets.map((pallet) => 'name' in pallet
          ? { palletName: pallet.name, manualWeightKg: pallet.manualWeightKg! }
          : { palletId: pallet.palletId, palletName: pallet.palletName, manualWeightKg: pallet.manualWeightKg! })
      emit('updated', await warehouseApiClient.markReadyForTransport(props.order!.id, transportPallets))
      visible.value = false
      toast.success('Zamówienie oczekuje na transport')
    },
  })
}
</script>

<template>
  <Dialog v-model:visible="visible" modal header="Przygotowanie transportu" :draggable="false" :style="{ width: 'min(680px, calc(100vw - 2rem))' }">
    <div class="warehouse-order-transport-dialog">
      <header class="warehouse-order-transport-dialog__intro">
        <span><Weight :size="22" /></span>
        <div>
          <strong>{{ order?.isSmallOrder ? 'Weryfikacja paczek' : 'Deklaracja wag palet' }}</strong>
          <p>{{ order?.isSmallOrder ? 'Przed przekazaniem do transportu sprawdzimy paczki i etykiety.' : order?.noPallets ? 'Podaj wagi palet, które zostaną utworzone na potrzeby transportu.' : 'Podaj ręczną wagę każdej palety przypisanej do tego zamówienia.' }}</p>
        </div>
      </header>
      <Message v-if="order?.isSmallOrder" severity="info">Po potwierdzeniu system sprawdzi gotowość paczek oraz wygenerowane etykiety.</Message>
      <template v-else-if="order?.noPallets">
        <div class="warehouse-order-transport-dialog__list">
          <article v-for="(pallet, index) in noPalletRows" :key="pallet.name">
            <div class="warehouse-order-transport-dialog__pallet"><span>{{ index + 1 }}</span><div><strong>{{ pallet.name }}</strong><small>Paleta zostanie utworzona</small></div></div>
            <label><span>Waga ręczna</span><InputNumber v-model="pallet.manualWeightKg" :min="0" :max-fraction-digits="2" suffix=" kg" placeholder="np. 125,50" /></label>
            <Button severity="danger" text rounded title="Usuń paletę" aria-label="Usuń paletę" :disabled="noPalletRows.length === 1" @click="removePallet(index)"><Trash2 :size="18" /></Button>
          </article>
        </div>
        <Button class="warehouse-order-transport-dialog__add" label="Dodaj paletę" severity="secondary" outlined @click="addPallet"><Plus :size="17" /></Button>
      </template>
      <template v-else>
        <div v-if="palletWeights.length" class="warehouse-order-transport-dialog__list">
          <article v-for="(pallet, index) in palletWeights" :key="pallet.palletId">
            <div class="warehouse-order-transport-dialog__pallet"><span>{{ index + 1 }}</span><div><strong>{{ pallet.palletName }}</strong><small>Istniejąca paleta</small></div></div>
            <label><span>Waga ręczna</span><InputNumber v-model="pallet.manualWeightKg" :min="0" :max-fraction-digits="2" suffix=" kg" placeholder="np. 125,50" /></label>
          </article>
        </div>
        <Message v-else severity="warn">Dodaj paletę do zamówienia przed przygotowaniem transportu.</Message>
      </template>
    </div>
    <template #footer><Button label="Anuluj" severity="secondary" text @click="visible = false" /><Button label="Przygotuj transport" @click="submit" /></template>
  </Dialog>
</template>

<style scoped>
.warehouse-order-transport-dialog { display: grid; gap: 1rem; }
.warehouse-order-transport-dialog__intro { display: grid; grid-template-columns: 44px minmax(0, 1fr); gap: .8rem; align-items: center; border: 1px solid var(--color-primary-200); border-radius: 10px; padding: .85rem; background: linear-gradient(135deg, var(--color-primary-50), #fff); }
.warehouse-order-transport-dialog__intro > span { display: grid; width: 44px; height: 44px; place-items: center; border-radius: 10px; background: var(--color-primary-100); color: var(--app-primary); }
.warehouse-order-transport-dialog__intro strong { color: var(--app-text); font-size: .95rem; }.warehouse-order-transport-dialog__intro p { margin: .2rem 0 0; color: var(--app-text-muted); font-size: .84rem; font-weight: 650; line-height: 1.4; }
.warehouse-order-transport-dialog__list { display: grid; gap: .55rem; }.warehouse-order-transport-dialog__list article { display: grid; grid-template-columns: minmax(180px, 1fr) minmax(180px, .9fr) auto; gap: .75rem; align-items: end; border: 1px solid var(--app-border-color, #e8edf5); border-radius: 10px; padding: .7rem .75rem; background: #fff; }
.warehouse-order-transport-dialog__pallet { display: flex; gap: .6rem; align-items: center; min-width: 0; }.warehouse-order-transport-dialog__pallet > span { display: grid; flex: 0 0 auto; width: 27px; height: 27px; place-items: center; border-radius: 50%; background: var(--color-primary-100); color: var(--app-primary); font-size: .78rem; font-weight: 900; }.warehouse-order-transport-dialog__pallet strong, .warehouse-order-transport-dialog__pallet small { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }.warehouse-order-transport-dialog__pallet small { margin-top: .1rem; color: var(--app-text-muted); font-size: .72rem; font-weight: 700; }
.warehouse-order-transport-dialog__list label { display: grid; gap: .3rem; color: var(--app-text-muted); font-size: .72rem; font-weight: 850; text-transform: uppercase; }.warehouse-order-transport-dialog__list label :deep(.p-inputnumber), .warehouse-order-transport-dialog__list label :deep(.p-inputtext) { width: 100%; }.warehouse-order-transport-dialog__add { justify-self: start; }
@media (max-width: 760px) { .warehouse-order-transport-dialog__list article { grid-template-columns: 1fr auto; }.warehouse-order-transport-dialog__list label { grid-column: 1 / -1; } }
</style>
