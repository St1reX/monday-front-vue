<script setup lang="ts">
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Select from 'primevue/select'

import type { PalletType } from '@/constants/pallets/pallets.const'
import type { PalletForm } from '../composables/useOrderPalletsPage'

type Option<TValue> = {
  label: string
  value: TValue
}

const visible = defineModel<boolean>('visible', { required: true })

defineProps<{
  error: string | null
  form: PalletForm
  isSaving: boolean
  typeOptions: Array<Option<PalletType | null>>
}>()

const emit = defineEmits<{
  save: []
}>()
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    :draggable="false"
    :style="{ width: 'min(540px, calc(100vw - 24px))' }"
  >
    <template #header>
      <strong>{{ form.id ? 'Edytuj paletę' : 'Dodaj paletę' }}</strong>
    </template>

    <form class="order-pallet-form-dialog__form" @submit.prevent="emit('save')">
      <Message v-if="error" severity="error">{{ error }}</Message>
      <label>
        <span>Nazwa</span>
        <InputText v-model="form.name" />
      </label>
      <label>
        <span>Typ</span>
        <Select v-model="form.type" :options="typeOptions" option-label="label" option-value="value" />
      </label>
      <label>
        <span>Dodatkowa waga</span>
        <InputNumber v-model="form.extraWeight" :min="0" suffix=" kg" />
      </label>
      <label>
        <span>Waga ręczna</span>
        <InputNumber v-model="form.manualWeightKg" :min="0" suffix=" kg" />
      </label>
      <div class="order-pallet-form-dialog__actions">
        <Button type="button" label="Anuluj" severity="secondary" outlined @click="visible = false" />
        <Button type="submit" label="Zapisz" :loading="isSaving" />
      </div>
    </form>
  </Dialog>
</template>

<style scoped>
.order-pallet-form-dialog__form {
  display: grid;
  gap: 13px;
}

.order-pallet-form-dialog__form label {
  display: grid;
  gap: 6px;
}

.order-pallet-form-dialog__form label span {
  color: var(--app-text-muted);
  font-size: 0.72rem;
  font-weight: 950;
  text-transform: uppercase;
}

.order-pallet-form-dialog__actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}
</style>
