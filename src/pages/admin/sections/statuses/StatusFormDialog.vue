<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import { Flag, Settings2 } from '@lucide/vue'
import Button from 'primevue/button'
import ColorPicker from 'primevue/colorpicker'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import ToggleSwitch from 'primevue/toggleswitch'

import { statusScopes, type EditableStatusScope } from '@/constants/statuses/statuses.const'
import type {
  CreateEditableStatusInput,
  UpdateEditableStatusInput,
} from '@/types/statuses/requests/statuses.request.types'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'
import { readCssColor } from '@/utils/styles/readCssColor'

const props = defineProps<{
  visible: boolean
  status: StatusResponse | null
  scope: EditableStatusScope | null
  departmentId: number | null
  departmentName: string | null
  saving: boolean
}>()

const emit = defineEmits<{
  'update:visible': [value: boolean]
  save: [input: CreateEditableStatusInput | UpdateEditableStatusInput]
  delete: []
}>()

const form = reactive({
  label: '',
  color: readCssColor('--app-default-entity-color'),
  sortOrder: 0,
  active: true,
  isCutStatus: false,
  isTerminal: false,
  isArchiveStatus: false,
})

const isShortage = computed(() => props.scope === statusScopes.shortage)
const isEdit = computed(() => props.status !== null)
const title = computed(() => {
  if (props.status) return `Edytuj: ${props.status.label}`
  return props.scope === statusScopes.shortage ? 'Nowy status braków' : `Nowy status: ${props.departmentName}`
})
const canSave = computed(() => form.label.trim().length > 0 && !props.saving)

watch(
  () => [props.visible, props.status?.id, props.scope, props.departmentId],
  ([visible]) => {
    if (!visible) return

    form.label = props.status?.label ?? ''
    form.color = props.status?.color ?? readCssColor('--app-default-entity-color')
    form.sortOrder = props.status?.sortOrder ?? 0
    form.active = props.status?.active ?? true
    form.isCutStatus = props.status?.isCutStatus ?? false
    form.isTerminal = props.status?.isTerminal ?? false
    form.isArchiveStatus = props.status?.isArchiveStatus ?? false
  },
)

function setColor(value: string): void {
  form.color = `#${value.replace('#', '')}`
}

function setArchiveStatus(value: boolean): void {
  form.isArchiveStatus = value
  if (value) form.isTerminal = true
}

function submit(): void {
  if (!canSave.value || !props.scope) return

  const input = {
    label: form.label.trim(),
    color: form.color,
    sortOrder: form.sortOrder,
    active: form.active,
    isCutStatus: form.isCutStatus,
    isTerminal: form.isTerminal,
    isArchiveStatus: form.isArchiveStatus,
  }

  if (props.status) {
    emit('save', input)
    return
  }

  emit('save', {
    ...input,
    scope: props.scope,
    departmentId: props.departmentId,
  })
}
</script>

<template>
  <Dialog
    :visible="visible"
    modal
    :header="title"
    :style="{ width: 'min(620px, calc(100vw - 32px))' }"
    @update:visible="emit('update:visible', $event)"
  >
    <form class="status-form" @submit.prevent="submit">
      <section class="status-form__section">
        <div class="status-form__heading">
          <Settings2 :size="18" />
          <div>
            <h3>Dane statusu</h3>
            <p>Kod jest nadawany przez system i nie zmienia się po utworzeniu.</p>
          </div>
        </div>

        <label>
          <span>Nazwa</span>
          <InputText v-model="form.label" autofocus placeholder="np. W kontroli jakości" />
        </label>
        <div class="status-form__inline-fields">
          <div class="status-form__color">
            <span>Kolor</span>
            <ColorPicker
              :model-value="form.color.replace('#', '')"
              format="hex"
              :pt="{ preview: { 'aria-label': 'Zmień kolor statusu' } }"
              @update:model-value="setColor"
            />
          </div>
          <label>
            <span>Kolejność</span>
            <InputNumber v-model="form.sortOrder" :min="0" :use-grouping="false" />
          </label>
        </div>
      </section>

      <section class="status-form__section">
        <div class="status-form__heading">
          <Flag :size="18" />
          <div>
            <h3>Znaczenie biznesowe</h3>
            <p>Role używane w procesie nie mogą być zmienione, gdy status ma już historię.</p>
          </div>
        </div>

        <label class="status-form__switch">
          <div><strong>Status wycięty</strong><span>Ustawia moment wycięcia i zasila palety cięcia.</span></div>
          <ToggleSwitch v-model="form.isCutStatus" :disabled="form.isTerminal || form.isArchiveStatus" />
        </label>
        <label class="status-form__switch">
          <div><strong>Status terminalny</strong><span>Kończy proces pozycji lub braku.</span></div>
          <ToggleSwitch v-model="form.isTerminal" :disabled="form.isCutStatus || form.isArchiveStatus" />
        </label>
        <label v-if="isShortage" class="status-form__switch">
          <div><strong>Status archiwalny</strong><span>Przenosi brak do archiwum po zakończeniu.</span></div>
          <ToggleSwitch :model-value="form.isArchiveStatus" :disabled="form.isCutStatus" @update:model-value="setArchiveStatus" />
        </label>
      </section>

      <section class="status-form__switch status-form__switch--active">
        <div><strong>Aktywny status</strong><span>Nieaktywny status pozostaje widoczny w historii i statystykach.</span></div>
        <ToggleSwitch v-model="form.active" />
      </section>

      <footer class="status-form__actions">
        <Button
          v-if="isEdit"
          type="button"
          label="Usuń"
          severity="danger"
          text
          :disabled="saving"
          @click="emit('delete')"
        />
        <span />
        <Button type="button" label="Anuluj" severity="secondary" outlined @click="emit('update:visible', false)" />
        <Button type="submit" :label="isEdit ? 'Zapisz zmiany' : 'Dodaj status'" :disabled="!canSave" :loading="saving" />
      </footer>
    </form>
  </Dialog>
</template>

<style scoped>
.status-form, .status-form__section { display: grid; gap: 18px; }
.status-form__heading { display: flex; align-items: flex-start; gap: 11px; }.status-form__heading svg { margin-top: 3px; color: var(--app-primary); }.status-form__heading h3 { margin: 0; color: var(--app-text-heading); font-size: 1rem; }.status-form__heading p, .status-form__switch span { margin: 4px 0 0; color: var(--app-text-muted); font-size: .84rem; line-height: 1.45; }
.status-form label:not(.status-form__switch), .status-form__color { display: grid; gap: 7px; color: var(--app-text-muted); font-size: .82rem; font-weight: 700; }.status-form :deep(.p-inputtext), .status-form :deep(.p-inputnumber) { width: 100%; }.status-form__inline-fields { display: grid; grid-template-columns: 120px minmax(0, 1fr); gap: 16px; }.status-form__color { width: max-content; }.status-form :deep(.p-colorpicker-preview) { width: 42px; height: 34px; border: 1px solid var(--app-border); border-radius: var(--app-radius-sm); }
.status-form__switch { display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 13px 14px; border: 1px solid var(--app-border); border-radius: var(--app-radius-md); background: var(--app-bg); }.status-form__switch + .status-form__switch { margin-top: -8px; }.status-form__switch div { min-width: 0; }.status-form__switch strong, .status-form__switch span { display: block; }.status-form__switch strong { color: #34435a; font-size: .9rem; }.status-form__switch :deep(.p-toggleswitch) { flex: 0 0 auto; }.status-form__switch--active { border-color: #dbe7f4; background: #f7fbff; }
.status-form__actions { display: grid; grid-template-columns: auto 1fr auto auto; gap: 10px; align-items: center; }
@media (max-width: 520px) { .status-form__inline-fields { grid-template-columns: 1fr; }.status-form__actions { grid-template-columns: auto 1fr auto; }.status-form__actions > :nth-child(3) { grid-column: 2; }.status-form__actions > :nth-child(4) { grid-column: 3; } }
</style>
