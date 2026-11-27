<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import Dialog from 'primevue/dialog'
import Button from 'primevue/button'
import Select from 'primevue/select'
import InputText from 'primevue/inputtext'
import InputNumber from 'primevue/inputnumber'
import ToggleSwitch from 'primevue/toggleswitch'
import Message from 'primevue/message'
import DriverRouteFields from '@/pages/transports/components/DriverRouteFields.vue'
import type { DriverLocationOption } from '@/types/drivers/drivers.types'
import type { DriverTriggerInput } from '@/types/drivers/requests/drivers.request.types'
import type { DriverTrigger } from '@/types/drivers/responses/drivers.response.types'
import type { DepartmentResponse } from '@/types/departments/responses/departments.response.types'

const props = defineProps<{
  visible: boolean
  trigger: DriverTrigger | null
  saving: boolean
  error: string
  departments: DepartmentResponse[]
  contractors: { id: number; name: string }[]
  locations: DriverLocationOption[]
  optionsLoading: boolean
  optionsError: string
}>()
const emit = defineEmits<{
  'update:visible': [value: boolean]
  save: [input: DriverTriggerInput]
}>()
const form = reactive({
  name: '',
  active: true,
  priority: 0 as number | null,
  departmentId: null as number | null,
  contractorId: null as number | null,
  pickupWarehouseId: null as number | null,
  pickupProductionSiteId: null as number | null,
  deliveryWarehouseId: null as number | null,
  deliveryProductionSiteId: null as number | null,
  maxPallets: null as number | null,
  maxWeightKg: null as number | null,
})
const contractorOptions = computed(() =>
  props.trigger?.contractor &&
  !props.contractors.some((item) => item.id === props.trigger?.contractorId)
    ? [...props.contractors, props.trigger.contractor]
    : props.contractors,
)
const canSave = computed(
  () =>
    !props.saving &&
    !props.optionsLoading &&
    !props.optionsError &&
    form.name.trim().length > 0 &&
    form.departmentId !== null &&
    form.priority !== null &&
    form.priority >= 0 &&
    (form.pickupWarehouseId !== null || form.pickupProductionSiteId !== null) &&
    (form.deliveryWarehouseId !== null || form.deliveryProductionSiteId !== null) &&
    (form.maxPallets === null || form.maxPallets > 0) &&
    (form.maxWeightKg === null || form.maxWeightKg > 0) &&
    ((form.maxPallets ?? 0) > 0 || (form.maxWeightKg ?? 0) > 0),
)
watch(
  () => [props.visible, props.trigger?.id],
  () => {
    if (!props.visible) return
    const trigger = props.trigger
    Object.assign(form, {
      name: trigger?.name ?? '',
      active: trigger?.active ?? true,
      priority: trigger?.priority ?? 0,
      departmentId: trigger?.departmentId ?? null,
      contractorId: trigger?.contractorId ?? null,
      maxPallets: trigger?.maxPallets ?? null,
      maxWeightKg: trigger?.maxWeightKg ?? null,
      pickupWarehouseId: trigger?.pickupWarehouseId ?? null,
      pickupProductionSiteId: trigger?.pickupProductionSiteId ?? null,
      deliveryWarehouseId: trigger?.deliveryWarehouseId ?? null,
      deliveryProductionSiteId: trigger?.deliveryProductionSiteId ?? null,
    })
  },
)
function submit(): void {
  if (!canSave.value || form.departmentId === null || form.priority === null) return
  emit('save', {
    ...form,
    name: form.name.trim(),
    priority: form.priority,
    departmentId: form.departmentId,
  })
}
</script>

<template>
  <Dialog
    :visible="visible"
    :header="trigger ? `Edytuj: ${trigger.name}` : 'Nowy trigger'"
    modal
    :closable="!saving"
    :close-on-escape="!saving"
    :style="{ width: 'min(760px, 96vw)' }"
    @update:visible="emit('update:visible', $event)"
  >
    <form class="driver-form" @submit.prevent="submit">
      <Message v-if="error || optionsError" severity="error" :closable="false">{{
        error || optionsError
      }}</Message>
      <label
        ><span>Nazwa</span
        ><InputText v-model="form.name" :maxlength="120" :disabled="saving" autofocus fluid
      /></label>
      <div class="driver-form-grid">
        <label
          ><span>Dział</span
          ><Select
            v-model="form.departmentId"
            :options="departments"
            option-label="name"
            option-value="id"
            filter
            placeholder="Wybierz dział"
            :loading="optionsLoading"
            :disabled="saving"
            fluid
        /></label>
        <label
          ><span>Kontrahent (opcjonalnie)</span
          ><Select
            v-model="form.contractorId"
            :options="contractorOptions"
            option-label="name"
            option-value="id"
            filter
            show-clear
            placeholder="Dowolny kontrahent"
            :disabled="saving"
            fluid
        /></label>
      </div>
      <DriverRouteFields
        v-model:pickup-warehouse-id="form.pickupWarehouseId"
        v-model:pickup-production-site-id="form.pickupProductionSiteId"
        v-model:delivery-warehouse-id="form.deliveryWarehouseId"
        v-model:delivery-production-site-id="form.deliveryProductionSiteId"
        :locations="locations"
        :loading="optionsLoading"
        :disabled="saving"
      />
      <div class="driver-form-grid">
        <label
          ><span>Limit palet / skrzyń</span
          ><InputNumber
            v-model="form.maxPallets"
            :min="1"
            :max="2147483647"
            :max-fraction-digits="0"
            placeholder="Bez limitu liczby"
            :disabled="saving"
            fluid
        /></label>
        <label
          ><span>Limit wagi (kg)</span
          ><InputNumber
            v-model="form.maxWeightKg"
            :min="0.001"
            :max-fraction-digits="3"
            placeholder="Bez limitu wagi"
            :disabled="saving"
            fluid
        /></label>
      </div>
      <p class="driver-form-help">
        Podaj przynajmniej jeden limit. Osiągnięcie któregokolwiek tworzy transport. Zatwierdzenie
        zamówienia domyka pozostały ładunek.
      </p>
      <label
        ><span>Priorytet</span
        ><InputNumber
          v-model="form.priority"
          :min="0"
          :max="2147483647"
          :use-grouping="false"
          :disabled="saving"
          fluid
      /></label>
      <p class="driver-form-help">
        Wyższy priorytet wygrywa. Przy remisie wybierany jest trigger z niższym ID. Pusty kontrahent
        pozwala łączyć różne firmy.
      </p>
      <div class="driver-form-toggle">
        <strong>Aktywny trigger</strong
        ><ToggleSwitch v-model="form.active" :disabled="saving" aria-label="Aktywny trigger" />
      </div>
      <footer class="driver-form-footer">
        <Button
          type="button"
          label="Anuluj"
          severity="secondary"
          outlined
          :disabled="saving"
          @click="emit('update:visible', false)"
        /><Button
          type="submit"
          :label="trigger ? 'Zapisz zmiany' : 'Dodaj trigger'"
          :loading="saving"
          :disabled="!canSave"
        />
      </footer>
    </form>
  </Dialog>
</template>
