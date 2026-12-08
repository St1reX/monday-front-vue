<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import AutoComplete from 'primevue/autocomplete'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Select from 'primevue/select'

import { productsApiClient } from '@/api/products/ProductsApiClient'
import { warehouseApiClient } from '@/api/warehouse/WarehouseApiClient'
import { warehouseItemStatusCodes, warehouseOrderStatusCodes } from '@/constants/warehouse/warehouseWorkflow.const'
import type { Product } from '@/types/products/responses/products.response.types'
import type { WarehouseOrder, WarehousePackage, WarehousePallet } from '@/types/warehouse/responses/warehouse.response.types'
import type { WarehouseOrderItemInput } from '@/types/warehouse/requests/warehouse.request.types'
import { normalizeSearchText } from '@/utils/formatting/stringUtils'

const props = defineProps<{ order: WarehouseOrder }>()
const visible = defineModel<boolean>('visible', { required: true })
const emit = defineEmits<{ save: [input: WarehouseOrderItemInput] }>()

type ProductOption = { label: string; value: number }
type ItemStatusCode = WarehouseOrderItemInput['statusCode']

const selectedProduct = ref<ProductOption | string | null>(null)
const selectedStatusCode = ref<ItemStatusCode | null>(null)
const selectedPalletId = ref<number | null>(null)
const selectedPackageId = ref<number | null>(null)
const products = ref<Product[]>([])
const pallets = ref<WarehousePallet[]>([])
const packages = ref<WarehousePackage[]>([])
const filteredProductOptions = ref<ProductOption[]>([])
const quantity = ref(1)
const isSearching = ref(false)
const isLoadingCarriers = ref(false)
let productSearchTimeout: ReturnType<typeof window.setTimeout> | undefined

const productOptions = computed(() => products.value.map((product) => ({ label: `${product.skuCode} - ${product.model}`, value: product.id })))
const selectedProductData = computed(() => {
  const productId = typeof selectedProduct.value === 'object' ? selectedProduct.value?.value : null
  return products.value.find((product) => product.id === productId) ?? null
})
const isProductionStage = computed(() => [warehouseOrderStatusCodes.inProductionShortages, warehouseOrderStatusCodes.waitingForTransport].includes(props.order.status.code as never))
const departmentAlreadyReady = computed(() => selectedProductData.value
  ? props.order.departmentProgress.some((progress) => progress.department.id === selectedProductData.value!.department.id && progress.status?.isTerminal)
  : false)
const statusOptions = computed<Array<{ label: string; value: ItemStatusCode }>>(() => {
  if (!selectedProductData.value) return []
  if (!isProductionStage.value) return [
    { label: 'Niezebrane', value: warehouseItemStatusCodes.notCollected },
    { label: 'Zebrane', value: warehouseItemStatusCodes.collected },
  ]
  return [
    { label: 'Zebrane', value: warehouseItemStatusCodes.collected },
    ...(!departmentAlreadyReady.value ? [{ label: 'W trakcie produkcji', value: warehouseItemStatusCodes.inProduction as ItemStatusCode }] : []),
    { label: 'Gotowe na produkcji', value: warehouseItemStatusCodes.productionReady },
  ]
})
const requiresCarrier = computed(() => !props.order.isInternalOrder && !props.order.noContainers && [warehouseItemStatusCodes.collected, warehouseItemStatusCodes.productionReady].includes(selectedStatusCode.value as never))
const carrierOptions = computed(() => props.order.isSmallOrder
  ? packages.value.map((warehousePackage) => ({ label: warehousePackage.name, value: warehousePackage.id }))
  : pallets.value.map((pallet) => ({ label: pallet.name, value: pallet.id })))
const selectedCarrierId = computed({
  get: () => props.order.isSmallOrder ? selectedPackageId.value : selectedPalletId.value,
  set: (value: number | null) => { if (props.order.isSmallOrder) selectedPackageId.value = value; else selectedPalletId.value = value },
})
const effectMessage = computed(() => {
  if (!selectedStatusCode.value) return null
  const carrierLabel = props.order.isInternalOrder ? 'bez przypisywania do nośnika' : props.order.noContainers ? (props.order.isSmallOrder ? 'do paczki P01' : 'na automatyczną paletę M01') : (props.order.isSmallOrder ? 'do wybranej paczki' : 'do wybranej palety')
  const transportWillBeReopened = props.order.status.code === warehouseOrderStatusCodes.waitingForTransport
    ? ' Zamówienie magazynowe wróci do etapu produkcji braków i będzie wymagało ponownego przygotowania transportu.' : ''
  switch (selectedStatusCode.value) {
    case warehouseItemStatusCodes.notCollected: return 'Pozycja zostanie dodana jako niezebrana. Nie będzie przypisana do nośnika ani przekazana do działu.'
    case warehouseItemStatusCodes.collected: return `Pozycja zostanie oznaczona jako zebrana i przypisana ${carrierLabel}.${transportWillBeReopened}`
    case warehouseItemStatusCodes.inProduction: return `Pozycja zostanie przekazana do realizacji w dziale ${selectedProductData.value?.department.name ?? ''}.${transportWillBeReopened}`
    case warehouseItemStatusCodes.productionReady:
      if (props.order.isSmallOrder && props.order.noContainers) {
        return `Pozycja zostanie dodana jako gotowa na produkcji. Przygotowanie transportu przypisze ją do P01.${transportWillBeReopened}`
      }
      return `Pozycja zostanie dodana jako gotowa na produkcji, przypisana ${carrierLabel} i dopięta do terminalnego zamówienia działowego.${transportWillBeReopened}`
  }
})
const canSave = computed(() => Boolean(selectedProductData.value && selectedStatusCode.value) && quantity.value > 0 && (!requiresCarrier.value || selectedCarrierId.value !== null))

watch(visible, async (open) => {
  if (!open) return
  selectedProduct.value = null
  selectedStatusCode.value = null
  selectedPalletId.value = null
  selectedPackageId.value = null
  filteredProductOptions.value = []
  quantity.value = 1
  isSearching.value = true
  try { products.value = await productsApiClient.getProducts() } finally { isSearching.value = false }
})
watch(selectedProductData, (product) => {
  selectedStatusCode.value = null
  selectedPalletId.value = null
  selectedPackageId.value = null
  if (product) void loadCarriers()
})
watch(selectedStatusCode, () => {
  selectedPalletId.value = null
  selectedPackageId.value = null
})

async function loadCarriers(): Promise<void> {
  if (props.order.isInternalOrder) return
  isLoadingCarriers.value = true
  try {
    if (props.order.isSmallOrder) packages.value = await warehouseApiClient.getPackages(props.order.id)
    else pallets.value = await warehouseApiClient.getPallets(props.order.id)
  } finally { isLoadingCarriers.value = false }
}
function searchProducts(event: { query: string }): void {
  if (productSearchTimeout) window.clearTimeout(productSearchTimeout)
  productSearchTimeout = window.setTimeout(() => {
    const query = normalizeSearchText(event.query)
    filteredProductOptions.value = productOptions.value.filter((product) => !query || normalizeSearchText(product.label).includes(query)).slice(0, 40)
  }, 250)
}
function selectProduct(option: ProductOption | string | null): void { if (typeof option === 'string' && !option.trim()) selectedProduct.value = null }
function submit(): void {
  if (!selectedProductData.value || !selectedStatusCode.value || !canSave.value) return
  emit('save', {
    productId: selectedProductData.value.id,
    quantity: quantity.value,
    statusCode: selectedStatusCode.value,
    ...(props.order.isSmallOrder && selectedPackageId.value ? { packageId: selectedPackageId.value } : {}),
    ...(!props.order.isSmallOrder && selectedPalletId.value ? { palletId: selectedPalletId.value } : {}),
  })
}
</script>

<template>
  <Dialog v-model:visible="visible" modal header="Dodaj pozycję" :draggable="false" :style="{ width: 'min(620px, calc(100vw - 24px))' }">
    <form class="warehouse-order-item-form" @submit.prevent="submit">
      <label><span>Produkt</span><AutoComplete v-model="selectedProduct" :suggestions="filteredProductOptions" option-label="label" dropdown fluid append-to="self" class="warehouse-order-item-form__product-select" :loading="isSearching" placeholder="Najpierw wybierz produkt" @complete="searchProducts" @update:model-value="selectProduct" /></label>
      <section class="warehouse-order-item-form__details">
        <label><span>SKU</span><InputText :model-value="selectedProductData?.skuCode ?? ''" readonly :disabled="Boolean(selectedProductData)" /></label><label><span>Nazwa</span><InputText :model-value="selectedProductData?.model ?? ''" readonly :disabled="Boolean(selectedProductData)" /></label><label><span>Dział</span><InputText :model-value="selectedProductData?.department.name ?? ''" readonly :disabled="Boolean(selectedProductData)" /></label><label><span>Ilość</span><InputNumber v-model="quantity" :min="1" show-buttons button-layout="horizontal" fluid /></label>
      </section>
      <Message v-if="departmentAlreadyReady" severity="warn">Ten dział zgłosił już gotowość. Możesz dodać wyłącznie pozycję gotową na produkcji.</Message>
      <label><span>Status</span><Select v-model="selectedStatusCode" :options="statusOptions" option-label="label" option-value="value" placeholder="Wybierz status" :disabled="!selectedProductData" fluid /></label>
      <label v-if="requiresCarrier"><span>{{ order.isSmallOrder ? 'Paczka' : 'Paleta' }}</span><Select v-model="selectedCarrierId" :options="carrierOptions" option-label="label" option-value="value" :placeholder="`Wybierz ${order.isSmallOrder ? 'paczkę' : 'paletę'}`" :loading="isLoadingCarriers" :disabled="isLoadingCarriers" fluid /></label>
      <Message v-if="effectMessage" severity="warn">{{ effectMessage }}</Message>
      <footer><Button type="button" label="Anuluj" severity="secondary" outlined @click="visible = false" /><Button type="submit" label="Dodaj pozycję" :disabled="!canSave" /></footer>
    </form>
  </Dialog>
</template>

<style scoped>
.warehouse-order-item-form { display:grid; gap:1rem; }.warehouse-order-item-form label { display:grid; gap:.4rem; color:var(--app-text-muted); font-size:.8rem; font-weight:800; }.warehouse-order-item-form__product-select { min-width:0; max-width:100%; }.warehouse-order-item-form__product-select :deep(.p-autocomplete-overlay), .warehouse-order-item-form__product-select :deep(.p-autocomplete-list-container) { max-width:100%; }.warehouse-order-item-form__details { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.75rem; }.warehouse-order-item-form :deep(.p-message) { margin:0; }.warehouse-order-item-form footer { display:flex; justify-content:flex-end; gap:.5rem; } @media (max-width:560px) { .warehouse-order-item-form__details { grid-template-columns:1fr; } }
</style>
