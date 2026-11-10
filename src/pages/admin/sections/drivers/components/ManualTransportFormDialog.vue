<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import Dialog from 'primevue/dialog'
import Button from 'primevue/button'
import Select from 'primevue/select'
import Textarea from 'primevue/textarea'
import InputNumber from 'primevue/inputnumber'
import Message from 'primevue/message'
import DriverRouteFields from './DriverRouteFields.vue'
import type { DriverLocationOption } from '@/types/drivers/drivers.types'
import type { DepartmentResponse } from '@/types/departments/responses/departments.response.types'
import type { ManualDriverTransportInput } from '@/types/drivers/requests/drivers.request.types'

const props = defineProps<{
  visible: boolean
  saving: boolean
  error: string
  departments: DepartmentResponse[]
  locations: DriverLocationOption[]
  optionsLoading: boolean
  optionsError: string
}>()
const emit = defineEmits<{
  'update:visible': [value: boolean]
  save: [input: ManualDriverTransportInput]
}>()
const form = reactive({
  departmentId: null as number | null,
  pickupWarehouseId: null as number | null,
  pickupProductionSiteId: null as number | null,
  deliveryWarehouseId: null as number | null,
  deliveryProductionSiteId: null as number | null,
  notes: '',
  weightKg: null as number | null,
})
const departmentOptions = computed(() =>
  props.departments.filter((department) => department.active),
)
const canSave = computed(
  () =>
    !props.saving &&
    !props.optionsLoading &&
    !props.optionsError &&
    form.departmentId !== null &&
    form.notes.trim().length > 0 &&
    (form.weightKg === null || form.weightKg >= 0) &&
    (form.pickupWarehouseId !== null || form.pickupProductionSiteId !== null) &&
    (form.deliveryWarehouseId !== null || form.deliveryProductionSiteId !== null),
)
watch(
  () => props.visible,
  (visible) => {
    if (visible)
      Object.assign(form, {
        departmentId: null,
        pickupWarehouseId: null,
        pickupProductionSiteId: null,
        deliveryWarehouseId: null,
        deliveryProductionSiteId: null,
        notes: '',
        weightKg: null,
      })
  },
)
function submit(): void {
  if (!canSave.value || form.departmentId === null) return
  emit('save', {
    ...form,
    departmentId: form.departmentId,
    notes: form.notes.trim(),
  })
}
</script>

<template>
  <Dialog
    :visible="visible"
    header="Nowe zlecenie przewozu"
    modal
    :closable="!saving"
    :close-on-escape="!saving"
    :style="{ width: 'min(680px, 96vw)' }"
    @update:visible="emit('update:visible', $event)"
  >
    <form class="driver-form" @submit.prevent="submit">
      <Message v-if="error || optionsError" severity="error" :closable="false">{{
        error || optionsError
      }}</Message>
      <label
        ><span>Dział zlecający</span
        ><Select
          v-model="form.departmentId"
          :options="departmentOptions"
          option-label="name"
          option-value="id"
          filter
          placeholder="Wybierz dział"
          :loading="optionsLoading"
          :disabled="saving"
          fluid
      /></label>
      <DriverRouteFields
        v-model:pickup-warehouse-id="form.pickupWarehouseId"
        v-model:pickup-production-site-id="form.pickupProductionSiteId"
        v-model:delivery-warehouse-id="form.deliveryWarehouseId"
        v-model:delivery-production-site-id="form.deliveryProductionSiteId"
        :locations="locations"
        :loading="optionsLoading"
        :disabled="saving"
      />
      <label
        ><span>Co przewieźć</span
        ><Textarea
          v-model="form.notes"
          rows="4"
          auto-resize
          :maxlength="5000"
          placeholder="Opisz ładunek i miejsce odbioru"
          :disabled="saving"
          fluid
      /></label>
      <label
        ><span>Waga (kg, opcjonalnie)</span
        ><InputNumber
          v-model="form.weightKg"
          :min="0"
          :max-fraction-digits="3"
          :disabled="saving"
          fluid
      /></label>
      <p class="driver-form-help">
        Zlecenie trafi do kolejki kierowców. Nie wymaga przypisywania palet.
      </p>
      <footer class="driver-form-footer">
        <Button
          type="button"
          label="Anuluj"
          severity="secondary"
          outlined
          :disabled="saving"
          @click="emit('update:visible', false)"
        /><Button type="submit" label="Utwórz zlecenie" :loading="saving" :disabled="!canSave" />
      </footer>
    </form>
  </Dialog>
</template>
