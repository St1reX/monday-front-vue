<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import DatePicker from 'primevue/datepicker'
import FileUpload, { type FileUploadSelectEvent } from 'primevue/fileupload'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'

import type { MaterialRollCreatePayload } from '@/types/material-inventory/requests/materialInventory.request.types'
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
  save: [payload: MaterialRollCreatePayload, document: File | null]
}>()

const document = ref<File | null>(null)

const form = reactive<Omit<MaterialRollCreatePayload, 'assignedMachineId'> & { assignedMachineId: number | null }>({
  number: '',
  receivedDate: new Date().toISOString().slice(0, 10),
  weight: 0,
  width: 0,
  thickness: 0,
  grade: null,
  hardness: 0,
  assignedMachineId: null,
})

const title = computed(() => (props.roll ? 'Edytuj wałek' : 'Dodaj wałek'))
const machineOptions = computed(() => props.machines
  .filter((machine) => machine.active || machine.id === props.roll?.assignedMachineId)
  .map((machine) => ({ ...machine, disabled: !machine.active })))
const isCreating = computed(() => props.roll === null)
const receivedDate = computed<Date | null>({
  get: () => parseDate(form.receivedDate),
  set: (value) => { form.receivedDate = value ? formatDate(value) : '' },
})

watch(
  () => [visible.value, props.roll, machineOptions.value.length] as const,
  ([isVisible, roll]) => {
    if (!isVisible) return

    form.number = roll?.number ?? ''
    form.receivedDate = (roll?.receivedDate ?? new Date().toISOString()).slice(0, 10)
    form.weight = roll?.weight ?? 0
    form.width = roll?.width ?? 0
    form.thickness = roll?.thickness ?? 0
    form.grade = roll?.grade ?? null
    form.hardness = roll?.hardness ?? 0
    form.assignedMachineId = roll?.assignedMachineId ?? null
    document.value = null
  },
  { immediate: true },
)

function submit(): void {
  emit('save', {
    ...form,
    assignedMachineId: form.assignedMachineId ?? undefined,
    number: form.number.trim(),
    grade: form.grade?.trim() || null,
  }, document.value)
}

function selectDocument(event: FileUploadSelectEvent): void {
  document.value = event.files[0] ?? null
}

function parseDate(value: string): Date | null {
  if (!value) return null
  const [year, month, day] = value.split('-').map(Number)
  if (year === undefined || month === undefined || day === undefined) return null

  return new Date(year, month - 1, day)
}

</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    :draggable="false"
    :style="{ width: 'min(660px, calc(100vw - 24px))' }"
  >
    <template #header><strong>{{ title }}</strong></template>

    <form class="roll-form" @submit.prevent="submit">
      <div class="roll-form__grid">
        <label>
          <span>Numer wałka</span>
          <InputText v-model="form.number" required autocomplete="off" placeholder="np. 2026/001" />
        </label>
        <label>
          <span>Data przyjęcia</span>
          <DatePicker v-model="receivedDate" date-format="dd.mm.yy" show-icon icon-display="input" fluid />
        </label>
        <label>
          <span>Waga (t)</span>
          <InputNumber v-model="form.weight" :min="0.01" :min-fraction-digits="0" :max-fraction-digits="2" suffix=" t" />
        </label>
        <label>
          <span>Szerokość (mm)</span>
          <InputNumber v-model="form.width" :min="0.01" :min-fraction-digits="0" :max-fraction-digits="2" suffix=" mm" />
        </label>
        <label>
          <span>Grubość (mm)</span>
          <InputNumber v-model="form.thickness" :min="0.01" :min-fraction-digits="1" :max-fraction-digits="2" suffix=" mm" />
        </label>
        <label>
          <span>Twardość</span>
          <InputNumber v-model="form.hardness" :min="0" :max-fraction-digits="2" />
        </label>
        <label>
          <span>Gatunek</span>
          <InputText v-model="form.grade" autocomplete="off" placeholder="np. DX51D" />
        </label>
        <label>
          <span>Przeznaczenie</span>
          <Select
            v-model="form.assignedMachineId"
            :options="machineOptions"
            option-label="name"
            option-value="id"
            :placeholder="isCreating ? 'Automatyczny dobór lasera' : 'Wybierz maszynę'"
            option-disabled="disabled"
            :show-clear="isCreating"
          />
          <small v-if="isCreating">Bez wyboru maszyny laser zostanie dobrany według szerokości i twardości. Możesz wybrać konkretny laser lub gilotynę.</small>
        </label>
      </div>

      <section class="roll-form__document">
        <div>
          <strong>Dokument wałka</strong>
          <small>Opcjonalnie: PDF, Word, Excel, CSV lub TXT do 15 MB.</small>
        </div>
        <FileUpload
          custom-upload
          accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt"
          :file-limit="1"
          :show-upload-button="false"
          :show-cancel-button="false"
          class="roll-document-upload"
          @select="selectDocument"
          @remove="document = null"
          @clear="document = null"
        >
          <template #header="{ chooseCallback }">
            <div class="roll-document-upload__picker">
              <Button type="button" label="Wybierz dokument" severity="secondary" outlined @click="chooseCallback" />
              <span :title="document?.name || roll?.documentOriginalName || ''">
                {{ document?.name || roll?.documentOriginalName || 'Nie wybrano pliku' }}
              </span>
            </div>
          </template>
          <template #empty />
        </FileUpload>
      </section>

      <footer class="roll-form__actions">
        <Button type="button" label="Anuluj" severity="secondary" outlined @click="visible = false" />
        <Button type="submit" label="Zapisz" :loading="saving" />
      </footer>
    </form>
  </Dialog>
</template>

<style scoped>
.roll-form { display: grid; gap: 24px; }
.roll-form__grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.roll-form label { display: grid; align-content: start; gap: 7px; color: #46566d; font-size: .78rem; font-weight: 750; }
.roll-form label small { color: var(--app-text-muted); font-size: .7rem; font-weight: 600; }
.roll-form :deep(.p-inputnumber), .roll-form :deep(.p-select) { width: 100%; }
.roll-form__document { display: grid; gap: 12px; padding-top: 16px; border-top: 1px solid #e6ebf2; }
.roll-form__document > div { display: grid; gap: 3px; }.roll-form__document strong { color: #46566d; font-size: .78rem; }.roll-form__document small { color: var(--app-text-muted); font-size: .72rem; font-weight: 600; }
.roll-document-upload :deep(.p-fileupload-header), .roll-document-upload :deep(.p-fileupload-content) { padding: 0; border: 0; background: transparent; }.roll-document-upload :deep(.p-fileupload-content) { overflow: hidden; }.roll-document-upload :deep(.p-fileupload-file) { display: grid; grid-template-columns: auto minmax(0, 1fr) auto auto; gap: 10px; padding: 10px; border: 1px solid #dce4ef; border-radius: var(--app-radius-sm); background: var(--app-surface); }.roll-document-upload :deep(.p-fileupload-file-info), .roll-document-upload :deep(.p-fileupload-file-name), .roll-document-upload :deep(.p-fileupload-file-size) { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.roll-document-upload__picker { min-width: 0; min-height: 40px; display: flex; align-items: center; gap: 10px; padding: 12px; border: 1px dashed #cdd7e6; border-radius: var(--app-radius-md); background: var(--app-bg); }.roll-document-upload__picker :deep(.p-button) { flex: 0 0 auto; white-space: nowrap; }.roll-document-upload__picker span { min-width: 0; overflow: hidden; color: var(--app-default-entity-color); font-size: .82rem; font-weight: 700; text-overflow: ellipsis; white-space: nowrap; }
.roll-form__actions { display: flex; justify-content: flex-end; gap: 10px; }
@media (max-width: 560px) { .roll-form__grid { grid-template-columns: 1fr; } }
</style>
