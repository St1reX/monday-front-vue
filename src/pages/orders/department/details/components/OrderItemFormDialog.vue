<script setup lang="ts">
import { computed } from 'vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Select from 'primevue/select'
import Textarea from 'primevue/textarea'

import type { OrderItemForm } from '@/pages/orders/department/details/composables/useOrderDetailsPage'
import {
  addPalletOptionValue,
  type PalletOptionValue,
} from '../composables/useOrderDetailsItems'
type Option<TValue> = {
  label: string
  value: TValue
  locked?: boolean
}

const visible = defineModel<boolean>('visible', { required: true })

const props = defineProps<{
  canSave: boolean
  error: string | null
  form: OrderItemForm
  isSaving: boolean
  machineOptions: Array<Option<number | null>>
  palletOptions: Array<Option<PalletOptionValue>>
  statusOptions: Array<Option<string | null> & { isCutStatus: boolean }>
  userOptions: Array<Option<number | null>>
}>()

const availablePalletOptions = computed(() =>
  props.palletOptions.filter((option) => !option.locked || option.value === props.form.palletId),
)
const isPalletLocked = computed(() =>
  Boolean(props.palletOptions.find((option) => option.value === props.form.palletId)?.locked),
)
const isCutStatusWithoutLaser = computed(() =>
  !props.form.laserId && props.statusOptions.some((option) => option.value === props.form.status && option.isCutStatus),
)

const emit = defineEmits<{
  save: []
  addPallet: []
}>()

function updatePallet(value: PalletOptionValue): void {
  if (value === addPalletOptionValue) {
    emit('addPallet')
    return
  }

  props.form.palletId = value
}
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
      <strong>Edytuj pozycję</strong>
    </template>

    <form class="order-item-form-dialog__form" @submit.prevent="!isCutStatusWithoutLaser && emit('save')">
      <Message v-if="error" severity="error">{{ error }}</Message>

      <label>
        <span>Wymiar</span>
        <InputText v-model="form.manualDimensions" placeholder="np. 1200 x 300" />
      </label>

      <label>
        <span>Status</span>
        <Select
          v-model="form.status"
          :options="statusOptions"
          :option-disabled="(option) => option.isCutStatus && !form.laserId"
          option-label="label"
          option-value="value"
        >
          <template #option="{ option }">
            <span>{{ option.label }}<small v-if="option.isCutStatus && !form.laserId"> — najpierw przypisz maszynę</small></span>
          </template>
        </Select>
        <small v-if="isCutStatusWithoutLaser">Przed ustawieniem statusu „wycięte” przypisz laser lub gilotynę.</small>
      </label>

      <label>
        <span>Laser / gilotyna</span>
        <Select
          v-model="form.laserId"
          :options="machineOptions"
          option-label="label"
          option-value="value"
        />
      </label>

      <label>
        <span>Paleta</span>
        <Select
          :model-value="form.palletId"
          :options="availablePalletOptions"
          option-label="label"
          option-value="value"
          :disabled="isPalletLocked"
          @update:model-value="updatePallet"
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
        <Button type="submit" label="Zapisz" :disabled="!canSave || isCutStatusWithoutLaser" :loading="isSaving" />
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
