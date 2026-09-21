<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import AutoComplete from 'primevue/autocomplete'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import { productsApiClient } from '@/api/products/ProductsApiClient'
import type { Product } from '@/types/products/responses/products.response.types'
const visible = defineModel<boolean>('visible', { required: true })
const emit = defineEmits<{ save: [input: { productId: number; quantity: number }] }>()
type ProductOption = { label: string; value: number }
const selectedProduct = ref<ProductOption | string | null>(null)
const products = ref<Product[]>([])
const filteredProductOptions = ref<ProductOption[]>([])
const quantity = ref(1)
const isSearching = ref(false)
let productSearchTimeout: ReturnType<typeof window.setTimeout> | undefined
const productOptions = computed(() => products.value.map((product) => ({ label: `${product.skuCode} - ${product.model}`, value: product.id })))
const selectedProductData = computed(() => {
  const productId = typeof selectedProduct.value === 'object' ? selectedProduct.value?.value : null
  return products.value.find((product) => product.id === productId) ?? null
})
watch(visible, async (open) => {
  if (!open) return
  selectedProduct.value = null
  filteredProductOptions.value = []
  quantity.value = 1
  isSearching.value = true
  try { products.value = await productsApiClient.getProducts() } finally { isSearching.value = false }
})
function searchProducts(event: { query: string }): void {
  if (productSearchTimeout) window.clearTimeout(productSearchTimeout)
  productSearchTimeout = window.setTimeout(() => {
    const query = normalizeSearch(event.query)
    filteredProductOptions.value = productOptions.value.filter((product) => !query || normalizeSearch(product.label).includes(query)).slice(0, 40)
  }, 250)
}
function selectProduct(option: ProductOption | string | null): void { if (typeof option === 'string' && !option.trim()) selectedProduct.value = null }
function submit(): void { if (selectedProductData.value && quantity.value > 0) emit('save', { productId: selectedProductData.value.id, quantity: quantity.value }) }
function normalizeSearch(value: string): string { return value.toLocaleLowerCase('pl-PL').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim() }
</script>
<template>
  <Dialog v-model:visible="visible" modal header="Dodaj pozycję" :draggable="false" :style="{ width: 'min(620px, calc(100vw - 24px))' }">
    <form class="warehouse-order-item-form" @submit.prevent="submit">
      <label><span>Produkt</span><AutoComplete v-model="selectedProduct" :suggestions="filteredProductOptions" option-label="label" dropdown fluid append-to="self" class="warehouse-order-item-form__product-select" :loading="isSearching" placeholder="Wyszukaj po SKU lub nazwie" @complete="searchProducts" @update:model-value="selectProduct" /></label>
      <section class="warehouse-order-item-form__details">
        <label><span>SKU</span><InputText :model-value="selectedProductData?.skuCode ?? ''" readonly :disabled="Boolean(selectedProductData)" /></label><label><span>Nazwa</span><InputText :model-value="selectedProductData?.model ?? ''" readonly :disabled="Boolean(selectedProductData)" /></label><label><span>Dział</span><InputText :model-value="selectedProductData?.department.name ?? ''" readonly :disabled="Boolean(selectedProductData)" /></label><label><span>Ilość</span><InputNumber v-model="quantity" :min="1" show-buttons button-layout="horizontal" fluid /></label>
      </section>
      <Message severity="info">Status pozycji zostanie ustawiony automatycznie zgodnie z etapem zamówienia.</Message>
      <footer><Button type="button" label="Anuluj" severity="secondary" outlined @click="visible = false" /><Button type="submit" label="Dodaj pozycję" :disabled="!selectedProductData" /></footer>
    </form>
  </Dialog>
</template>
<style scoped>
.warehouse-order-item-form { display:grid; gap:1rem; }.warehouse-order-item-form label { display:grid; gap:.4rem; color:var(--app-text-muted); font-size:.8rem; font-weight:800; }.warehouse-order-item-form__product-select { min-width:0; max-width:100%; }.warehouse-order-item-form__product-select :deep(.p-autocomplete-overlay), .warehouse-order-item-form__product-select :deep(.p-autocomplete-list-container) { max-width:100%; }.warehouse-order-item-form__details { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.75rem; }.warehouse-order-item-form :deep(.p-message) { margin:0; }.warehouse-order-item-form footer { display:flex; justify-content:flex-end; gap:.5rem; } @media (max-width:560px) { .warehouse-order-item-form__details { grid-template-columns:1fr; } }
</style>
