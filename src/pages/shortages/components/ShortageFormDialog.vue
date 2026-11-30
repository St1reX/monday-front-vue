<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ImagePlus } from '@lucide/vue'
import AutoComplete from 'primevue/autocomplete'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Select from 'primevue/select'
import Textarea from 'primevue/textarea'

import type { DepartmentResponse } from '@/types/departments/responses/departments.response.types'
import type { Machine } from '@/types/machines/responses/machines.response.types'
import type { Product, ProductAssignee } from '@/types/products/responses/products.response.types'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'
import type { ShortageFormState } from '../composables/useShortagesPage'
import { normalizeSearchText } from '@/utils/formatting/stringUtils'

type ProductOption = {
  label: string
  value: number
}

const visible = defineModel<boolean>('visible', { required: true })

const props = defineProps<{
  form: ShortageFormState
  products: Product[]
  assignees: ProductAssignee[]
  canEditAssignments: boolean
  statuses: StatusResponse[]
  lasers: Machine[]
  departments: DepartmentResponse[]
  error: string | null
  isSaving: boolean
}>()

const emit = defineEmits<{
  save: []
}>()

const selectedProduct = ref<ProductOption | string | null>(null)
const filteredProductOptions = ref<ProductOption[]>([])
let productSearchTimeout: ReturnType<typeof window.setTimeout> | undefined

const title = computed(() => (props.form.id ? 'Edytuj brak' : 'Dodaj brak'))
const hasCatalogProduct = computed(() => Boolean(props.form.productId))
const hasPendingCatalogProduct = computed(
  () => typeof selectedProduct.value === 'string' && Boolean(selectedProduct.value.trim()),
)
const hasManualProductDetails = computed(
  () =>
    !hasCatalogProduct.value &&
    Boolean(props.form.productName.trim() || props.form.dimension.trim() || props.form.imageFile),
)
const isCatalogProductMode = computed(() => hasCatalogProduct.value || hasPendingCatalogProduct.value)
const productOptions = computed(() =>
  props.products.map((product) => ({
    label: `${product.skuCode} - ${product.model}`,
    value: product.id,
  })),
)
const statusOptions = computed(() =>
  props.statuses.map((status) => ({
    label: status.label,
    value: status.code,
    disabled: status.isCutStatus && !props.form.laserId,
  })),
)
const isCutStatusWithoutLaser = computed(() =>
  !props.form.laserId && props.statuses.some((status) => status.code === props.form.status && status.isCutStatus),
)
const laserOptions = computed(() =>
  props.lasers
    .filter((laser) => laser.active)
    .map((laser) => ({
      label: laser.name,
      value: laser.id,
    })),
)
const departmentOptions = computed(() =>
  props.departments.map((department) => ({
    label: department.name,
    value: department.slug,
  })),
)
const assigneeOptions = computed(() => [
  { label: 'Bez opiekuna', value: null },
  ...(props.assignees ?? []).map((assignee) => ({ label: assignee.username, value: assignee.id })),
])

watch(
  () => [props.form.productId, props.products.length] as const,
  () => {
    selectedProduct.value = productOptions.value.find((option) => option.value === props.form.productId) ?? null
  },
  { immediate: true },
)

function searchProducts(event: { query: string }): void {
  if (productSearchTimeout) {
    window.clearTimeout(productSearchTimeout)
  }

  productSearchTimeout = window.setTimeout(() => {
    const query = normalizeSearchText(event.query)

    filteredProductOptions.value = productOptions.value
      .filter((product) => !query || normalizeSearchText(product.label).includes(query))
      .slice(0, 40)
  }, 250)
}

function selectProduct(option: ProductOption | string | null): void {
  if (typeof option === 'string') {
    if (!option.trim()) {
      props.form.productId = null
      props.form.productName = ''
      props.form.dimension = ''
      props.form.assignedToId = null
    }
    return
  }

  props.form.productId = option?.value ?? null
  props.form.imageFile = null

  const product = props.products.find((entry) => entry.id === option?.value)
  if (!product) return

  props.form.productName = product.model
  props.form.dimension = product.manualDimensions ?? props.form.dimension
  props.form.departmentSlug = product.department.slug
  props.form.assignedToId = product.assignedToId
}

function save(): void {
  if (hasPendingCatalogProduct.value || isCutStatusWithoutLaser.value) return

  emit('save')
}

function selectImage(event: Event): void {
  const input = event.target as HTMLInputElement
  props.form.imageFile = input.files?.[0] ?? null
}

</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    :draggable="false"
    :style="{ width: 'min(760px, calc(100vw - 24px))' }"
  >
    <template #header>
      <strong>{{ title }}</strong>
    </template>

    <form class="shortage-form" @submit.prevent="save">
      <Message v-if="error" severity="error">{{ error }}</Message>
      <Message v-if="hasPendingCatalogProduct" severity="warn">
        Wybierz produkt z listy albo wyczyść pole, aby dodać brak ręcznie.
      </Message>
      <Message v-if="isCutStatusWithoutLaser" severity="warn">
        Przed ustawieniem statusu „wycięte” przypisz laser.
      </Message>

      <section class="shortage-form__grid">
        <label>
          <span>Produkt z katalogu</span>
          <AutoComplete
            v-model="selectedProduct"
            :suggestions="filteredProductOptions"
            option-label="label"
            dropdown
            fluid
            append-to="self"
            class="shortage-form__product-select"
            placeholder="Wyszukaj po SKU lub nazwie"
            :disabled="hasManualProductDetails"
            @complete="searchProducts"
            @update:model-value="selectProduct"
          />
        </label>

        <label>
          <span>Dział</span>
          <Select
            v-model="form.departmentSlug"
            :options="departmentOptions"
            option-label="label"
            option-value="value"
            placeholder="Dział"
            :disabled="isCatalogProductMode"
          />
        </label>

        <label>
          <span>Nazwa / opis</span>
          <InputText v-model="form.productName" placeholder="Nazwa elementu" :disabled="isCatalogProductMode" />
        </label>

        <label>
          <span>Wymiar</span>
          <InputText v-model="form.dimension" placeholder="np. 1200 x 300" :disabled="isCatalogProductMode" />
        </label>

        <label>
          <span>Ilość</span>
          <InputNumber v-model="form.quantity" :min="1" show-buttons button-layout="horizontal" />
        </label>

        <label>
          <span>Status</span>
          <Select
            v-model="form.status"
            :options="statusOptions"
            option-label="label"
            option-value="value"
            option-disabled="disabled"
            placeholder="Status"
          >
            <template #option="{ option }">
              <span>{{ option.label }}<small v-if="option.disabled"> — najpierw przypisz laser</small></span>
            </template>
          </Select>
        </label>

        <label>
          <span>Laser</span>
          <Select
            v-model="form.laserId"
            :options="laserOptions"
            option-label="label"
            option-value="value"
            show-clear
            placeholder="Bez lasera"
          />
        </label>

        <label>
          <span>Osoba odpowiedzialna</span>
          <Select
            v-model="form.assignedToId"
            :options="assigneeOptions"
            option-label="label"
            option-value="value"
            placeholder="Bez opiekuna"
            :disabled="!hasCatalogProduct || !canEditAssignments"
          />
        </label>

      </section>

      <label>
        <span>Powód / uwagi</span>
        <Textarea v-model="form.reason" rows="3" auto-resize placeholder="Krótki opis braku" />
      </label>

      <label
        class="shortage-form__image"
        :class="{ 'is-disabled': isCatalogProductMode }"
      >
        <span>Zdjęcie</span>
        <div>
          <ImagePlus :size="19" />
          <strong>{{ form.imageFile?.name || 'Wybierz obraz' }}</strong>
          <small>
            {{ isCatalogProductMode ? 'Zdjęcie produktu jest zarządzane w katalogu' : 'PNG, JPG, JPEG albo WEBP' }}
          </small>
        </div>
        <input
          type="file"
          accept="image/*"
          :disabled="isCatalogProductMode"
          @change="selectImage"
        />
      </label>

      <footer class="shortage-form__actions">
        <Button
          type="button"
          label="Anuluj"
          severity="secondary"
          outlined
          @click="visible = false"
        />
        <Button type="submit" label="Zapisz" :loading="isSaving" :disabled="hasPendingCatalogProduct || isCutStatusWithoutLaser" />
      </footer>
    </form>
  </Dialog>
</template>

<style scoped>
.shortage-form {
  display: grid;
  gap: 14px;
}

.shortage-form > :deep(.p-message) {
  margin-top: 2px;
}

.shortage-form__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.shortage-form label {
  min-width: 0;
  display: grid;
  gap: 6px;
  color: var(--app-text-soft);
  font-size: 0.82rem;
  font-weight: 850;
}

.shortage-form__product-select {
  min-width: 0;
  max-width: 100%;
}

.shortage-form__product-select :deep(.p-autocomplete-overlay) {
  width: calc(200% + 12px);
  max-width: none;
}

.shortage-form__image {
  position: relative;
}

.shortage-form__image div {
  min-height: 82px;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  column-gap: 10px;
  padding: 14px;
  border: 1px dashed color-mix(in srgb, var(--color-neutral-500) 34%, transparent);
  border-radius: var(--app-radius);
  background: var(--app-bg);
  color: var(--app-text-soft);
  cursor: pointer;
}

.shortage-form__image svg {
  grid-row: span 2;
  color: var(--app-danger);
}

.shortage-form__image strong {
  overflow: hidden;
  color: var(--app-text);
  font-size: 0.9rem;
  font-weight: 900;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.shortage-form__image small {
  color: var(--app-text-muted);
  font-size: 0.76rem;
  font-weight: 750;
}

.shortage-form__image input {
  position: absolute;
  inset: 22px 0 0;
  opacity: 0;
  cursor: pointer;
}

.shortage-form__image.is-disabled div,
.shortage-form__image.is-disabled input {
  cursor: not-allowed;
}

.shortage-form__image.is-disabled div {
  opacity: var(--app-opacity-disabled);
}

.shortage-form__actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

@media (max-width: 720px) {
  .shortage-form__grid {
    grid-template-columns: 1fr;
  }

  .shortage-form__product-select :deep(.p-autocomplete-overlay) {
    width: 100%;
  }
}
</style>
