<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Plus, Trash2, Weight } from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import Message from 'primevue/message'
import Select from 'primevue/select'

import { warehouseApiClient } from '@/api/warehouse/WarehouseApiClient'
import { useAppConfirm } from '@/composables/ui/feedback/useAppConfirm'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import type { WarehouseTransportPalletInput } from '@/types/warehouse/requests/warehouse.request.types'
import type { WarehouseOrder } from '@/types/warehouse/responses/warehouse.response.types'

type TransportPallet = { palletId: number; palletName: string; manualWeightKg: number | null }
type NewTransportPallet = { manualWeightKg: number | null }

const visible = defineModel<boolean>('visible', { required: true })
const props = defineProps<{ order: WarehouseOrder | null }>()
const emit = defineEmits<{ updated: [order: WarehouseOrder] }>()

const confirm = useAppConfirm()
const toast = useAppToast()
const noPalletRows = ref<NewTransportPallet[]>([])
const palletWeights = ref<TransportPallet[]>([])
const packageWeights = ref<Array<{ packageId: number; packageName: string; manualWeightKg: number | null }>>([])
const packageCount = ref(0)
const warehousePrintClients = ref<Array<{ id: number; name: string }>>([])
const selectedPrintClientId = ref<number | null>(null)
const usesVirtualPackage = computed(() => props.order?.isSmallOrder && props.order.noContainers)
const loading = ref(false)
const loadFailed = ref(false)

watch([visible, () => props.order?.id], async ([isVisible], _previous, onCleanup) => {
  const order = props.order
  if (!isVisible || !order) return

  loading.value = false
  loadFailed.value = false
  if (usesVirtualPackage.value) return
  if (!order.isSmallOrder && order.noContainers) {
    noPalletRows.value = [{ manualWeightKg: null }]
    return
  }

  let cancelled = false
  onCleanup(() => { cancelled = true })
  loading.value = true
  try {
    if (order.isSmallOrder) {
      const packages = await warehouseApiClient.getPackages(order.id)
      if (cancelled) return

      const packagesToPrepare = packages.filter((warehousePackage) => !warehousePackage.ready)
      const clients = packagesToPrepare.length
        ? await warehouseApiClient.getPackagePrintClients(order.id)
        : []
      if (cancelled) return

      packageCount.value = packages.length
      packageWeights.value = packagesToPrepare.map((warehousePackage) => ({
        packageId: warehousePackage.id,
        packageName: warehousePackage.name,
        manualWeightKg: warehousePackage.manualWeightKg,
      }))
      warehousePrintClients.value = clients
      selectedPrintClientId.value = null
    } else {
      const pallets = await warehouseApiClient.getPallets(order.id)
      if (cancelled) return

      palletWeights.value = pallets.map((pallet) => ({
        palletId: pallet.id,
        palletName: pallet.name,
        manualWeightKg: pallet.manualWeightKg,
      }))
    }
  } catch {
    if (!cancelled) loadFailed.value = true
  } finally {
    if (!cancelled) loading.value = false
  }
})

function addPallet(): void {
  noPalletRows.value.push({
    manualWeightKg: null,
  })
}

function removePallet(index: number): void {
  if (noPalletRows.value.length > 1) noPalletRows.value.splice(index, 1)
}

function isTransportPallet(pallet: TransportPallet | NewTransportPallet): pallet is TransportPallet {
  return 'palletId' in pallet
}

function submit(): void {
  const order = props.order
  if (!order || loading.value || loadFailed.value) return

  const packages = order.isSmallOrder && !usesVirtualPackage.value ? packageWeights.value : []
  const pallets = order.isSmallOrder ? [] : order.noContainers ? noPalletRows.value : palletWeights.value
  if (order.isSmallOrder && !usesVirtualPackage.value && !packageCount.value) return
  if (packages.some(({ manualWeightKg }) => manualWeightKg === null || !Number.isFinite(manualWeightKg) || manualWeightKg <= 0)) {
    toast.warning('Uzupełnij dodatnie ręczne wagi paczek wymagających przygotowania.')
    return
  }
  const printClientId = packages.length ? selectedPrintClientId.value : undefined
  if (printClientId === null) {
    toast.warning('Wybierz klienta druku dla etykiet paczek.')
    return
  }
  if (!order.isSmallOrder && (!pallets.length || pallets.some((pallet) => !Number.isFinite(pallet.manualWeightKg)))) {
    toast.warning('Uzupełnij ręczne wagi wszystkich palet przed przygotowaniem transportu.')
    return
  }

  const transportPallets: WarehouseTransportPalletInput[] = pallets.map((pallet) => isTransportPallet(pallet)
    ? { palletId: pallet.palletId, manualWeightKg: pallet.manualWeightKg! }
    : { manualWeightKg: pallet.manualWeightKg! })
  const transportPackages = packages.map(({ packageId, manualWeightKg }) => ({ packageId, manualWeightKg: manualWeightKg! }))

  let message = 'Zamówienie przejdzie do oczekiwania na transport.'
  if (usesVirtualPackage.value) {
    message = 'Wszystkie pozycje zostaną przypisane do P01, a zamówienie przejdzie do oczekiwania na transport.'
  } else if (packages.length) {
    message = 'System przygotuje pozostałe paczki, wygeneruje brakujące etykiety i przełączy zamówienie do transportu.'
  } else if (!order.isSmallOrder) {
    message = 'System zapisze ręczne wagi palet i przełączy zamówienie do transportu.'
  }

  confirm.require({
    header: 'Przygotować transport?',
    message,
    acceptLabel: 'Przygotuj transport',
    accept: async () => {
      emit('updated', await warehouseApiClient.markReadyForTransport(order.id, transportPallets, transportPackages, printClientId))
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
          <strong>{{ usesVirtualPackage ? 'Paczka P01' : order?.isSmallOrder ? 'Weryfikacja paczek' : 'Deklaracja wag palet' }}</strong>
          <p v-if="usesVirtualPackage">Przygotowanie transportu przypisze wszystkie pozycje do P01.</p>
          <p v-else>{{ order?.isSmallOrder ? 'Przed przekazaniem do transportu sprawdzimy paczki i etykiety.' : order?.noContainers ? 'Podaj wagi palet, które zostaną utworzone na potrzeby transportu.' : 'Podaj ręczną wagę każdej palety przypisanej do tego zamówienia.' }}</p>
        </div>
      </header>
      <Message v-if="loading" severity="info">Pobieranie danych zamówienia…</Message>
      <Message v-else-if="loadFailed" severity="error">Nie udało się pobrać danych transportu. Otwórz okno ponownie.</Message>
      <template v-else-if="order?.isSmallOrder && !usesVirtualPackage">
        <Message v-if="!packageCount" severity="warn">Dodaj co najmniej jedną paczkę przed przygotowaniem transportu.</Message>
        <Message v-else-if="!packageWeights.length" severity="success">Wszystkie paczki są gotowe do transportu.</Message>
        <template v-else>
          <label class="warehouse-order-transport-dialog__print-client"><span>Klient druku</span><Select v-model="selectedPrintClientId" :options="warehousePrintClients" option-label="name" option-value="id" placeholder="Wybierz klienta druku" filter fluid /></label>
          <Message v-if="!warehousePrintClients.length" severity="warn">Brak aktywnych klientów druku przypisanych do magazynu.</Message>
          <div class="warehouse-order-transport-dialog__list">
            <article v-for="(warehousePackage, index) in packageWeights" :key="warehousePackage.packageId">
              <div class="warehouse-order-transport-dialog__pallet"><span>{{ index + 1 }}</span><div><strong>{{ warehousePackage.packageName }}</strong><small>Paczka zamówienia</small></div></div>
              <label><span>Waga ręczna</span><InputNumber v-model="warehousePackage.manualWeightKg" :min="0.01" :max-fraction-digits="2" suffix=" kg" placeholder="np. 2,50" /></label>
            </article>
          </div>
        </template>
      </template>
      <template v-else-if="!order?.isSmallOrder && order?.noContainers">
        <div class="warehouse-order-transport-dialog__list">
          <article v-for="(pallet, index) in noPalletRows" :key="index">
            <div class="warehouse-order-transport-dialog__pallet"><span>{{ index + 1 }}</span><div><strong>Paleta {{ index + 1 }}</strong><small>Paleta zostanie utworzona</small></div></div>
            <label><span>Waga ręczna</span><InputNumber v-model="pallet.manualWeightKg" :min="0" :max-fraction-digits="2" suffix=" kg" placeholder="np. 125,50" /></label>
            <Button severity="danger" text rounded title="Usuń paletę" aria-label="Usuń paletę" :disabled="noPalletRows.length === 1" @click="removePallet(index)"><Trash2 :size="18" /></Button>
          </article>
        </div>
        <Button class="warehouse-order-transport-dialog__add" label="Dodaj paletę" severity="secondary" outlined @click="addPallet"><Plus :size="17" /></Button>
      </template>
      <template v-else-if="!order?.isSmallOrder">
        <div v-if="palletWeights.length" class="warehouse-order-transport-dialog__list">
          <article v-for="(pallet, index) in palletWeights" :key="pallet.palletId">
            <div class="warehouse-order-transport-dialog__pallet"><span>{{ index + 1 }}</span><div><strong>{{ pallet.palletName }}</strong><small>Istniejąca paleta</small></div></div>
            <label><span>Waga ręczna</span><InputNumber v-model="pallet.manualWeightKg" :min="0" :max-fraction-digits="2" suffix=" kg" placeholder="np. 125,50" /></label>
          </article>
        </div>
        <Message v-else severity="warn">Dodaj paletę do zamówienia przed przygotowaniem transportu.</Message>
      </template>
    </div>
    <template #footer>
      <Button label="Anuluj" severity="secondary" text @click="visible = false" />
      <Button label="Przygotuj transport" :disabled="loading || loadFailed || (order?.isSmallOrder && !usesVirtualPackage && !packageCount)" @click="submit" />
    </template>
  </Dialog>
</template>

<style scoped>
.warehouse-order-transport-dialog { display: grid; gap: 1rem; }
.warehouse-order-transport-dialog__intro { display: grid; grid-template-columns: 44px minmax(0, 1fr); gap: .8rem; align-items: center; border: 1px solid var(--color-primary-200); border-radius: var(--app-radius-md); padding: .85rem; background: linear-gradient(135deg, var(--app-primary-bg), var(--app-surface)); }
.warehouse-order-transport-dialog__intro > span { display: grid; width: 44px; height: 44px; place-items: center; border-radius: var(--app-radius-md); background: var(--color-primary-100); color: var(--app-primary); }
.warehouse-order-transport-dialog__intro strong { color: var(--app-text); font-size: .95rem; }.warehouse-order-transport-dialog__intro p { margin: .2rem 0 0; color: var(--app-text-muted); font-size: .84rem; font-weight: 650; line-height: 1.4; }
.warehouse-order-transport-dialog__list { display: grid; gap: .55rem; }.warehouse-order-transport-dialog__list article { display: grid; grid-template-columns: minmax(180px, 1fr) minmax(180px, .9fr) auto; gap: .75rem; align-items: end; border: 1px solid var(--app-border); border-radius: var(--app-radius-md); padding: .7rem .75rem; background: var(--app-surface); }
.warehouse-order-transport-dialog__pallet { display: flex; gap: .6rem; align-items: center; min-width: 0; }.warehouse-order-transport-dialog__pallet > span { display: grid; flex: 0 0 auto; width: 27px; height: 27px; place-items: center; border-radius: 50%; background: var(--color-primary-100); color: var(--app-primary); font-size: .78rem; font-weight: 900; }.warehouse-order-transport-dialog__pallet strong, .warehouse-order-transport-dialog__pallet small { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }.warehouse-order-transport-dialog__pallet small { margin-top: .1rem; color: var(--app-text-muted); font-size: .72rem; font-weight: 700; }
.warehouse-order-transport-dialog__list label { display: grid; gap: .3rem; color: var(--app-text-muted); font-size: .72rem; font-weight: 850; text-transform: uppercase; }.warehouse-order-transport-dialog__list label :deep(.p-inputnumber), .warehouse-order-transport-dialog__list label :deep(.p-inputtext) { width: 100%; }.warehouse-order-transport-dialog__add { justify-self: start; }
.warehouse-order-transport-dialog__print-client { display: grid; gap: .35rem; color: var(--app-text-muted); font-size: .72rem; font-weight: 850; text-transform: uppercase; }.warehouse-order-transport-dialog__print-client :deep(.p-select) { width: 100%; }
@media (max-width: 760px) { .warehouse-order-transport-dialog__list article { grid-template-columns: 1fr auto; }.warehouse-order-transport-dialog__list label { grid-column: 1 / -1; } }
</style>
