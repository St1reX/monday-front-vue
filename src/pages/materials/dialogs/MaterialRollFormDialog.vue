<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import DatePicker from 'primevue/datepicker'
import FileUpload, { type FileUploadSelectEvent } from 'primevue/fileupload'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'

import {
  defaultMaterialRollLaserName,
  materialRollAutomaticLaserRules,
} from '@/constants/material-inventory/materialInventory.const'
import type { MaterialRollCreatePayload } from '@/types/material-inventory/requests/materialInventory.request.types'
import type { MaterialRoll } from '@/types/material-inventory/responses/materialInventory.response.types'
import type { Laser } from '@/types/lasers/responses/lasers.response.types'

const visible = defineModel<boolean>('visible', { required: true })
const props = defineProps<{
  roll: MaterialRoll | null
  lasers: Laser[]
  saving: boolean
}>()
const emit = defineEmits<{
  save: [payload: MaterialRollCreatePayload, document: File | null]
}>()

const document = ref<File | null>(null)

const form = reactive<MaterialRollCreatePayload>({
  number: '',
  receivedDate: new Date().toISOString().slice(0, 10),
  weight: 0,
  width: 0,
  thickness: 0,
  grade: null,
  hardness: 0,
  laserId: 0,
})

const title = computed(() => (props.roll ? 'Edytuj wałek' : 'Dodaj wałek'))
const laserOptions = computed(() => props.lasers.filter((laser) => laser.active))
const isCreating = computed(() => props.roll === null)
const receivedDate = computed<Date | null>({
  get: () => parseDate(form.receivedDate),
  set: (value) => { form.receivedDate = value ? formatDate(value) : '' },
})
let laserAssignmentTimeout: ReturnType<typeof setTimeout> | undefined

watch(
  () => [visible.value, props.roll, laserOptions.value.length] as const,
  ([isVisible, roll]) => {
    if (!isVisible) return

    form.number = roll?.number ?? ''
    form.receivedDate = (roll?.receivedDate ?? new Date().toISOString()).slice(0, 10)
    form.weight = roll?.weight ?? 0
    form.width = roll?.width ?? 0
    form.thickness = roll?.thickness ?? 0
    form.grade = roll?.grade ?? null
    form.hardness = roll?.hardness ?? 0
    form.laserId = roll?.laserId ?? laserOptions.value[0]?.id ?? 0
    document.value = null
  },
  { immediate: true },
)

watch(
  [() => visible.value, () => form.width, () => form.hardness, () => laserOptions.value],
  () => {
    if (!visible.value || !isCreating.value) return

    if (laserAssignmentTimeout) clearTimeout(laserAssignmentTimeout)
    laserAssignmentTimeout = setTimeout(assignAutomaticLaser, 250)
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  if (laserAssignmentTimeout) clearTimeout(laserAssignmentTimeout)
})

function submit(): void {
  emit('save', {
    ...form,
    number: form.number.trim(),
    grade: form.grade?.trim() || null,
  }, document.value)
}

function assignAutomaticLaser(): void {
  const laserName = getAutomaticLaserName(form.width, form.hardness)
  form.laserId = laserOptions.value.find((laser) => laser.name === laserName)?.id ?? 0
}

function getAutomaticLaserName(width: number, hardness: number): string {
  const matchingRule = materialRollAutomaticLaserRules.find((rule) => (
    width >= rule.minimumWidth
    && width <= rule.maximumWidth
    && hardness <= rule.maximumHardness
  ))

  return matchingRule?.laserName ?? defaultMaterialRollLaserName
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

function formatDate(value: Date): string {
  const year = value.getFullYear()
  const month = String(value.getMonth() + 1).padStart(2, '0')
  const day = String(value.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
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
          <InputNumber v-model="form.hardness" :min="0.01" :max-fraction-digits="2" />
        </label>
        <label>
          <span>Gatunek</span>
          <InputText v-model="form.grade" autocomplete="off" placeholder="np. DX51D" />
        </label>
        <label>
          <span>{{ isCreating ? 'Laser (dobierany automatycznie)' : 'Laser' }}</span>
          <Select
            v-model="form.laserId"
            :options="laserOptions"
            option-label="name"
            option-value="id"
            placeholder="Wybierz laser"
            :disabled="isCreating"
            required
          />
          <small v-if="isCreating">Laser zostanie dobrany po zmianie szerokości lub twardości.</small>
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
.roll-form label small { color: #7c8ba1; font-size: .7rem; font-weight: 600; }
.roll-form :deep(.p-inputnumber), .roll-form :deep(.p-select) { width: 100%; }
.roll-form__document { display: grid; gap: 12px; padding-top: 16px; border-top: 1px solid #e6ebf2; }
.roll-form__document > div { display: grid; gap: 3px; }.roll-form__document strong { color: #46566d; font-size: .78rem; }.roll-form__document small { color: #7c8ba1; font-size: .72rem; font-weight: 600; }
.roll-document-upload :deep(.p-fileupload-header), .roll-document-upload :deep(.p-fileupload-content) { padding: 0; border: 0; background: transparent; }.roll-document-upload :deep(.p-fileupload-content) { overflow: hidden; }.roll-document-upload :deep(.p-fileupload-file) { display: grid; grid-template-columns: auto minmax(0, 1fr) auto auto; gap: 10px; padding: 10px; border: 1px solid #dce4ef; border-radius: 6px; background: var(--color-white); }.roll-document-upload :deep(.p-fileupload-file-info), .roll-document-upload :deep(.p-fileupload-file-name), .roll-document-upload :deep(.p-fileupload-file-size) { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.roll-document-upload__picker { min-width: 0; min-height: 40px; display: flex; align-items: center; gap: 10px; padding: 12px; border: 1px dashed #cdd7e6; border-radius: 8px; background: #f8fafc; }.roll-document-upload__picker :deep(.p-button) { flex: 0 0 auto; white-space: nowrap; }.roll-document-upload__picker span { min-width: 0; overflow: hidden; color: var(--app-default-entity-color); font-size: .82rem; font-weight: 700; text-overflow: ellipsis; white-space: nowrap; }
.roll-form__actions { display: flex; justify-content: flex-end; gap: 10px; }
@media (max-width: 560px) { .roll-form__grid { grid-template-columns: 1fr; } }
</style>
