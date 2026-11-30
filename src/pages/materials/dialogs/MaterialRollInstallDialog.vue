<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import DatePicker from 'primevue/datepicker'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import Select from 'primevue/select'

import type { MaterialRollInstallPayload } from '@/types/material-inventory/requests/materialInventory.request.types'
import type { Machine } from '@/types/machines/responses/machines.response.types'
import type { MaterialRoll } from '@/types/material-inventory/responses/materialInventory.response.types'
import { formatDateKey as formatDate } from '@/utils/date/formatDate'

const visible = defineModel<boolean>('visible', { required: true })
const props = defineProps<{
  roll: MaterialRoll | null
  machines: Machine[]
  saving: boolean
}>()
const emit = defineEmits<{
  install: [payload: MaterialRollInstallPayload]
}>()

const form = reactive<{
  installedMachineId: number | null
  installDate: string
  isPartial: boolean
  partialWeight: number | null
}>({
  installedMachineId: null,
  installDate: new Date().toISOString().slice(0, 10),
  isPartial: false,
  partialWeight: null,
})

const canInstall = computed(() => {
  const roll = props.roll
  if (!roll || roll.archivedAt || roll.installedMachineId !== null || !form.installDate || props.saving) return false
  if (!props.machines.some((machine) => machine.id === form.installedMachineId && machine.active)) return false

  return !form.isPartial
    || (form.partialWeight !== null && form.partialWeight > 0 && form.partialWeight < roll.weight)
})
const installDate = computed<Date | null>({
  get: () => parseDate(form.installDate),
  set: (value) => { form.installDate = value ? formatDate(value) : '' },
})

watch(visible, (isVisible) => {
  if (!isVisible) return
  form.installedMachineId = props.machines.find((machine) => machine.active && machine.id === props.roll?.assignedMachineId)?.id ?? null
  form.installDate = new Date().toISOString().slice(0, 10)
  form.isPartial = false
  form.partialWeight = null
})

function submit(): void {
  if (!canInstall.value || form.installedMachineId === null) return
  emit('install', {
    installedMachineId: form.installedMachineId,
    installDate: form.installDate,
    isPartial: form.isPartial,
    partialWeight: form.isPartial ? form.partialWeight ?? undefined : undefined,
  })
}

function parseDate(value: string): Date | null {
  if (!value) return null
  const [year, month, day] = value.split('-').map(Number)
  if (year === undefined || month === undefined || day === undefined) return null

  return new Date(year, month - 1, day)
}

</script>

<template>
  <Dialog v-model:visible="visible" modal :draggable="false" :style="{ width: 'min(540px, calc(100vw - 24px))' }">
    <template #header><strong>Załóż wałek na maszynę</strong></template>

    <form class="install-form" @submit.prevent="submit">
      <div v-if="roll" class="install-form__roll">
        <strong>{{ roll.number }}</strong>
        <span>Przeznaczenie: {{ roll.assignedMachineName }}</span>
        <span>{{ roll.weight }} t · {{ roll.width }} × {{ roll.thickness }} mm</span>
      </div>

      <label>
        <span>Faktyczne założenie na maszynę</span>
        <Select v-model="form.installedMachineId" :options="machines.filter((machine) => machine.active)" option-label="name" option-value="id" />
      </label>
      <label>
        <span>Data założenia</span>
        <DatePicker v-model="installDate" date-format="dd.mm.yy" show-icon icon-display="input" fluid />
      </label>
      <label class="install-form__checkbox"><Checkbox v-model="form.isPartial" binary /><span>Załóż tylko część wałka</span></label>
      <label v-if="form.isPartial">
        <span>Waga zakładanej części (t)</span>
        <InputNumber v-model="form.partialWeight" :min="0.01" :max="roll ? roll.weight - 0.01 : undefined" :max-fraction-digits="2" suffix=" t" />
        <small>Musi być mniejsza niż dostępne {{ roll?.weight }} t. Pozostała część zostanie w ewidencji.</small>
      </label>

      <footer><Button type="button" label="Anuluj" severity="secondary" outlined @click="visible = false" /><Button type="submit" label="Załóż wałek" :disabled="!canInstall" :loading="saving" /></footer>
    </form>
  </Dialog>
</template>

<style scoped>
.install-form { display: grid; gap: 17px; }.install-form label { display: grid; gap: 7px; color: #46566d; font-size: .78rem; font-weight: 750; }.install-form :deep(.p-select), .install-form :deep(.p-inputnumber) { width: 100%; }.install-form__roll { display: grid; gap: 4px; border: 1px solid #dfe6f2; border-radius: var(--app-radius-md); padding: 13px; background: var(--app-bg); }.install-form__roll strong { color: #1c2940; font-size: .95rem; }.install-form__roll span, .install-form small { color: #728198; font-size: .76rem; font-weight: 650; }.install-form__checkbox { grid-template-columns: auto 1fr; align-items: center; gap: 9px; }.install-form footer { display: flex; justify-content: flex-end; gap: 10px; margin-top: 5px; }
</style>
