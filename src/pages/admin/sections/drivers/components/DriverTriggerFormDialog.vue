<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import Dialog from 'primevue/dialog'
import Button from 'primevue/button'
import Select from 'primevue/select'
import MultiSelect from 'primevue/multiselect'
import InputText from 'primevue/inputtext'
import DatePicker from 'primevue/datepicker'
import InputNumber from 'primevue/inputnumber'
import ToggleSwitch from 'primevue/toggleswitch'
import Message from 'primevue/message'
import { Plus, X } from '@lucide/vue'

import DriverRouteFields from '@/pages/transports/components/DriverRouteFields.vue'
import { driverTransportTypeOptions, driverTransportTypes } from '@/constants/drivers/drivers.const'
import type { DriverLocationOption, DriverTransportType } from '@/types/drivers/drivers.types'
import type { DriverTriggerInput } from '@/types/drivers/requests/drivers.request.types'
import type { DriverTrigger } from '@/types/drivers/responses/drivers.response.types'
import type { Machine } from '@/types/machines/responses/machines.response.types'
import type { DepartmentResponse } from '@/types/departments/responses/departments.response.types'

const props = defineProps<{
  visible: boolean
  trigger: DriverTrigger | null
  saving: boolean
  error: string
  departments: DepartmentResponse[]
  contractors: { id: number; name: string }[]
  lasers: Machine[]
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
  type: driverTransportTypes.container as DriverTransportType,
  isCronTrigger: false,
  departmentId: null as number | null,
  contractorId: null as number | null,
  laserId: null as number | null,
  scheduleDays: [1, 2, 3, 4, 5],
  scheduleTimes: ['07:10'],
  pickupWarehouseId: null as number | null,
  pickupProductionSiteId: null as number | null,
  deliveryWarehouseId: null as number | null,
  deliveryProductionSiteId: null as number | null,
  maxPallets: null as number | null,
  maxWeightKg: null as number | null,
})
const scheduleDayOptions = [
  { label: 'Poniedziałek', value: 1 },
  { label: 'Wtorek', value: 2 },
  { label: 'Środa', value: 3 },
  { label: 'Czwartek', value: 4 },
  { label: 'Piątek', value: 5 },
  { label: 'Sobota', value: 6 },
  { label: 'Niedziela', value: 7 },
]
const modeOptions = [
  { label: 'Przy zatwierdzaniu palet / zamówienia', value: false },
  { label: 'Według harmonogramu', value: true },
]
const typeOptions = driverTransportTypeOptions.filter((option) => option.value !== driverTransportTypes.custom)
const contractorOptions = computed(() =>
  props.trigger?.contractor &&
  !props.contractors.some((item) => item.id === props.trigger?.contractorId)
    ? [...props.contractors, props.trigger.contractor]
    : props.contractors,
)
const laserOptions = computed(() =>
  props.trigger?.laser && !props.lasers.some((item) => item.id === props.trigger?.laserId)
    ? [...props.lasers, props.trigger.laser]
    : props.lasers,
)
const scheduleTimeModels = computed(() =>
  form.scheduleTimes.map((time) => {
    if (!time) return null
    const [hours, minutes] = time.split(':').map(Number)
    const date = new Date()
    date.setHours(hours ?? 0, minutes ?? 0, 0, 0)
    return date
  }),
)
function updateScheduleTime(index: number, value: Date | (Date | null)[] | null | undefined): void {
  form.scheduleTimes[index] =
    value instanceof Date && !Number.isNaN(value.getTime())
      ? `${String(value.getHours()).padStart(2, '0')}:${String(value.getMinutes()).padStart(2, '0')}`
      : ''
}
const canSave = computed(() => {
  const validSchedule =
    !form.isCronTrigger ||
    !form.active ||
    (form.scheduleDays.length > 0 &&
      form.scheduleTimes.length > 0 &&
      form.scheduleTimes.every((time) => /^([01]\d|2[0-3]):[0-5]\d$/.test(time)) &&
      new Set(form.scheduleTimes).size === form.scheduleTimes.length)
  const differentLocations = !(
    (form.pickupWarehouseId !== null && form.pickupWarehouseId === form.deliveryWarehouseId) ||
    (form.pickupProductionSiteId !== null &&
      form.pickupProductionSiteId === form.deliveryProductionSiteId)
  )
  return (
    !props.saving &&
    !props.optionsLoading &&
    !props.optionsError &&
    form.name.trim().length > 0 &&
    form.priority !== null &&
    form.priority >= 0 &&
    (form.type === driverTransportTypes.cut_parts ? form.laserId !== null : form.departmentId !== null) &&
    (form.pickupWarehouseId !== null || form.pickupProductionSiteId !== null) &&
    (form.deliveryWarehouseId !== null || form.deliveryProductionSiteId !== null) &&
    differentLocations &&
    validSchedule &&
    (form.isCronTrigger ||
      ((form.maxPallets === null || form.maxPallets > 0) &&
        (form.maxWeightKg === null || form.maxWeightKg > 0) &&
        ((form.maxPallets ?? 0) > 0 || (form.maxWeightKg ?? 0) > 0)))
  )
})
watch(
  () => [props.visible, props.trigger?.id],
  () => {
    if (!props.visible) return
    const trigger = props.trigger
    Object.assign(form, {
      name: trigger?.name ?? '',
      active: trigger?.active ?? true,
      priority: trigger?.priority ?? 0,
      type: trigger?.type ?? driverTransportTypes.container,
      isCronTrigger: trigger?.isCronTrigger ?? false,
      departmentId: trigger?.departmentId ?? null,
      contractorId: trigger?.contractorId ?? null,
      laserId: trigger?.laserId ?? null,
      scheduleDays: trigger?.scheduleDays.length ? [...trigger.scheduleDays] : [1, 2, 3, 4, 5],
      scheduleTimes: trigger?.scheduleTimes.length ? [...trigger.scheduleTimes] : ['07:10'],
      maxPallets: trigger?.maxPallets ?? null,
      maxWeightKg: trigger?.maxWeightKg ?? null,
      pickupWarehouseId: trigger?.pickupWarehouseId ?? null,
      pickupProductionSiteId: trigger?.pickupProductionSiteId ?? null,
      deliveryWarehouseId: trigger?.deliveryWarehouseId ?? null,
      deliveryProductionSiteId: trigger?.deliveryProductionSiteId ?? null,
    })
  },
)
function changeMode(isCron: boolean): void {
  form.isCronTrigger = isCron
  if (!isCron) changeType(driverTransportTypes.container)
}
function changeType(type: DriverTransportType): void {
  const wasCutParts = form.type === driverTransportTypes.cut_parts
  form.type = type
  if (type !== driverTransportTypes.container) form.contractorId = null
  if (type !== driverTransportTypes.cut_parts) form.laserId = null
  if (type === driverTransportTypes.cut_parts) {
    form.departmentId = null
    form.pickupWarehouseId = null
    form.pickupProductionSiteId = null
  } else if (wasCutParts) {
    form.pickupWarehouseId = null
    form.pickupProductionSiteId = null
  }
}
function changeLaser(id: number | null): void {
  form.laserId = id
  form.pickupWarehouseId = null
  form.pickupProductionSiteId =
    laserOptions.value.find((laser) => laser.id === id)?.productionSiteId ?? null
  if (form.deliveryProductionSiteId === form.pickupProductionSiteId)
    form.deliveryProductionSiteId = null
}
function submit(): void {
  if (!canSave.value || form.priority === null) return
  emit('save', {
    ...form,
    name: form.name.trim(),
    priority: form.priority,
    laserId: form.type === driverTransportTypes.cut_parts ? form.laserId : null,
    contractorId: form.type === driverTransportTypes.container ? form.contractorId : null,
    scheduleDays: form.isCronTrigger ? form.scheduleDays : [],
    scheduleTimes: form.isCronTrigger
      ? [...new Set(form.scheduleTimes.filter(Boolean))].sort()
      : [],
    maxPallets: form.isCronTrigger ? null : form.maxPallets,
    maxWeightKg: form.isCronTrigger ? null : form.maxWeightKg,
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
          ><span>Uruchomienie</span
          ><Select
            :model-value="form.isCronTrigger"
            :options="modeOptions"
            option-label="label"
            option-value="value"
            :disabled="saving"
            fluid
            @update:model-value="changeMode"
        /></label>
        <label
          ><span>Typ transportu</span
          ><Select
            :model-value="form.type"
            :options="typeOptions"
            option-label="label"
            option-value="value"
            :disabled="saving || !form.isCronTrigger"
            fluid
            @update:model-value="changeType"
        /></label>
      </div>
      <div class="driver-form-grid">
        <label v-if="form.type === driverTransportTypes.cut_parts"
          ><span>Laser</span
          ><Select
            :model-value="form.laserId"
            :options="laserOptions"
            option-label="name"
            option-value="id"
            filter
            :loading="optionsLoading"
            :disabled="saving"
            placeholder="Wybierz laser"
            fluid
            @update:model-value="changeLaser"
        /></label>
        <label
          ><span>{{ form.type === driverTransportTypes.cut_parts ? 'Dział (opcjonalnie)' : 'Dział' }}</span
          ><Select
            v-model="form.departmentId"
            :options="departments"
            option-label="name"
            option-value="id"
            filter
            :show-clear="form.type === driverTransportTypes.cut_parts"
            :placeholder="form.type === driverTransportTypes.cut_parts ? 'Wszystkie działy' : 'Wybierz dział'"
            :loading="optionsLoading"
            :disabled="saving"
            fluid
        /></label>
        <label v-if="form.type === driverTransportTypes.container"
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
        :pickup-disabled="form.type === driverTransportTypes.cut_parts"
      />
      <section v-if="form.isCronTrigger" class="driver-schedule">
        <label
          ><span>Dni tygodnia</span
          ><MultiSelect
            v-model="form.scheduleDays"
            :options="scheduleDayOptions"
            option-label="label"
            option-value="value"
            display="chip"
            :disabled="saving"
            placeholder="Wybierz dni"
            fluid
        /></label>
        <div class="driver-schedule-heading">
          <strong>Godziny</strong
          ><Button
            type="button"
            label="Dodaj godzinę"
            size="small"
            severity="secondary"
            text
            :disabled="saving || form.scheduleTimes.length >= 24"
            @click="form.scheduleTimes.push('')"
            ><template #icon><Plus :size="14" /></template
          ></Button>
        </div>
        <div class="driver-schedule-times">
          <div v-for="(_, index) in form.scheduleTimes" :key="index" class="driver-schedule-time">
            <DatePicker
              :model-value="scheduleTimeModels[index]"
              time-only
              hour-format="24"
              show-icon
              :manual-input="false"
              placeholder="HH:mm"
              :disabled="saving"
              :input-id="`driver-trigger-time-${index}`"
              :aria-label="`Godzina ${index + 1}`"
              @update:model-value="updateScheduleTime(index, $event)"
            />
            <Button
              type="button"
              severity="secondary"
              text
              rounded
              aria-label="Usuń godzinę"
              :disabled="saving"
              @click="form.scheduleTimes.splice(index, 1)"
              ><template #icon><X :size="15" /></template
            ></Button>
          </div>
        </div>
        <p class="driver-form-help">
          Czas: Europe/Warsaw. Transport obejmuje cały dostępny ładunek. Pominięte terminy nie są
          nadrabiane.
        </p>
      </section>
      <template v-else>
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
      </template>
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
      <p class="driver-form-help">Wyższy priorytet rozpatrywany jest jako pierwszy.</p>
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

<style scoped>
.driver-schedule {
  display: grid;
  gap: 12px;
  padding: 16px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
}
.driver-schedule-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 0.84rem;
}
.driver-schedule-times {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}
.driver-schedule-time {
  display: flex;
  align-items: center;
  gap: 2px;
}
.driver-schedule-time :deep(.p-datepicker) {
  width: 160px;
}
</style>
