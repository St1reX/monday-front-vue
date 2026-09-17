<script setup lang="ts">
import AutoComplete from 'primevue/autocomplete'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Select from 'primevue/select'
import Textarea from 'primevue/textarea'

import type { OrderItemForm } from '@/pages/orders/department/details/composables/useOrderDetailsPage'
import type { Product } from '@/types/products/responses/products.response.types'

type Option<TValue> = {
  label: string
  value: TValue
}

const visible = defineModel<boolean>('visible', { required: true })

defineProps<{
  canSave: boolean
  error: string | null
  form: OrderItemForm
  isSaving: boolean
  laserOptions: Array<Option<number | null>>
  palletOptions: Array<Option<number | null>>
  productSuggestions: Product[]
  statusOptions: Array<Option<string | null>>
  userOptions: Array<Option<number | null>>
}>()

const emit = defineEmits<{
  save: []
  searchProducts: [event: { query: string }]
}>()
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    :draggable="false"
    class="order-item-form-dialog"
    :style="{ width: 'min(700px, calc(100vw - 24px))' }"
  >
    <template #header>
      <strong>{{ form.id ? 'Edytuj pozycję' : 'Dodaj pozycję' }}</strong>
    </template>

    <form class="order-item-form-dialog__form" @submit.prevent="emit('save')">
      <Message v-if="error" severity="error">{{ error }}</Message>

      <label class="order-item-form-dialog__wide">
        <span>Produkt</span>
        <AutoComplete
          v-model="form.product"
          :suggestions="productSuggestions"
          option-label="model"
          force-selection
          dropdown
          placeholder="Wpisz SKU albo model"
          @complete="emit('searchProducts', $event)"
        >
          <template #option="{ option }">
            <div class="order-item-form-dialog__product">
              <strong>{{ option.skuCode }}</strong>
              <span>{{ option.model }}</span>
            </div>
          </template>
        </AutoComplete>
      </label>

      <label>
        <span>Ilość</span>
        <InputNumber v-model="form.quantity" :min="1" show-buttons />
      </label>

      <label v-if="form.id">
        <span>Wymiar</span>
        <InputText v-model="form.manualDimensions" placeholder="np. 1200 x 300" />
      </label>

      <label>
        <span>Status</span>
        <Select
          v-model="form.status"
          :options="statusOptions"
          option-label="label"
          option-value="value"
        />
      </label>

      <label>
        <span>Laser</span>
        <Select
          v-model="form.laserId"
          :options="laserOptions"
          option-label="label"
          option-value="value"
        />
      </label>

      <label>
        <span>Paleta</span>
        <Select
          v-model="form.palletId"
          :options="palletOptions"
          option-label="label"
          option-value="value"
        />
      </label>

      <label>
        <span>Osoba</span>
        <Select
          v-model="form.assignedToId"
          :options="userOptions"
          option-label="label"
          option-value="value"
        />
      </label>

      <label class="order-item-form-dialog__wide">
        <span>Uwagi</span>
        <Textarea v-model="form.notes" rows="3" auto-resize />
      </label>

      <div class="order-item-form-dialog__actions">
        <Button
          type="button"
          label="Anuluj"
          severity="secondary"
          outlined
          @click="visible = false"
        />
        <Button type="submit" label="Zapisz" :disabled="!canSave" :loading="isSaving" />
      </div>
    </form>
  </Dialog>
</template>

<style scoped>
.order-item-form-dialog__form {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 13px;
}

.order-item-form-dialog__form label {
  min-width: 0;
  display: grid;
  gap: 6px;
  color: var(--app-text-soft);
  font-size: 0.78rem;
  font-weight: 850;
}

.order-item-form-dialog__wide {
  grid-column: 1 / -1;
}

.order-item-form-dialog__wide :deep(.p-autocomplete),
.order-item-form-dialog__wide :deep(input) {
  width: 100%;
}

.order-item-form-dialog__product {
  display: grid;
  gap: 2px;
}

.order-item-form-dialog__product strong {
  color: var(--app-primary);
}

.order-item-form-dialog__product span {
  color: var(--app-text-muted);
  font-size: 0.8rem;
}

.order-item-form-dialog__actions {
  grid-column: 1 / -1;
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

@media (max-width: 640px) {
  .order-item-form-dialog__form {
    grid-template-columns: 1fr;
  }
}
</style>
