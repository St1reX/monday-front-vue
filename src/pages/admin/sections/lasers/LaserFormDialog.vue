<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import { Settings2 } from '@lucide/vue'
import Button from 'primevue/button'
import ColorPicker from 'primevue/colorpicker'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import Textarea from 'primevue/textarea'
import ToggleSwitch from 'primevue/toggleswitch'

import type { LaserInput } from '@/types/lasers/requests/lasers.request.types'
import type { Laser } from '@/types/lasers/responses/lasers.response.types'
import type { LocationResponse } from '@/types/locations/responses/locations.response.types'
import { readCssColor } from '@/utils/styles/readCssColor'

const props = defineProps<{
  visible: boolean
  laser: Laser | null
  productionSites: LocationResponse[]
  saving: boolean
}>()

const emit = defineEmits<{
  'update:visible': [value: boolean]
  save: [input: LaserInput]
}>()

const form = reactive<LaserInput>({
  name: '',
  productionSiteId: null,
  description: null,
  color: readCssColor('--app-default-entity-color'),
  active: true,
  sortOrder: 0,
})

const dialogTitle = computed(() => (props.laser ? `Edytuj: ${props.laser.name}` : 'Nowy laser'))
const submitLabel = computed(() => (props.laser ? 'Zapisz zmiany' : 'Dodaj laser'))
const canSave = computed(() => form.name.trim().length > 0 && !props.saving)
const productionSiteAddress = computed(() => {
  const site = props.productionSites.find((site) => site.id === form.productionSiteId)
  if (!site) return null

  return [
    [site.street, site.buildingNumber].filter(Boolean).join(' '),
    [site.postalCode, site.city].filter(Boolean).join(' '),
    site.countryCode,
  ].filter(Boolean).join(', ')
})

watch(
  () => [props.visible, props.laser?.id],
  ([visible]) => {
    if (!visible) return

    form.name = props.laser?.name ?? ''
    form.productionSiteId = props.laser?.productionSiteId ?? null
    form.description = props.laser?.description ?? null
    form.color = props.laser?.color ?? readCssColor('--app-default-entity-color')
    form.active = props.laser?.active ?? true
    form.sortOrder = props.laser?.sortOrder ?? 0
  },
)

function submit(): void {
  if (!canSave.value) return

  emit('save', {
    name: form.name.trim(),
    productionSiteId: form.productionSiteId,
    description: form.description?.trim() || null,
    color: form.color,
    active: form.active,
    sortOrder: form.sortOrder,
  })
}

function getColorValue(): string {
  return form.color?.replace('#', '') ?? '64748b'
}

function setColor(value: string): void {
  form.color = `#${value.replace('#', '')}`
}
</script>

<template>
  <Dialog
    :visible="visible"
    modal
    :header="dialogTitle"
    :style="{ width: 'min(580px, calc(100vw - 32px))' }"
    @update:visible="emit('update:visible', $event)"
  >
    <form class="laser-form" @submit.prevent="submit">
      <section class="laser-form__section">
        <div class="laser-form__heading">
          <Settings2 :size="18" />
          <div>
            <h3>Dane lasera</h3>
            <p>Nazwa jest widoczna podczas przypisywania pozycji i materiałów.</p>
          </div>
        </div>

        <label>
          <span>Nazwa</span>
          <InputText v-model="form.name" autofocus placeholder="np. Laser Kamionka" />
        </label>
        <label>
          <span>Oddział produkcji</span>
          <Select
            v-model="form.productionSiteId"
            :options="productionSites"
            option-label="name"
            option-value="id"
            placeholder="Wybierz oddział produkcji"
            show-clear
            fluid
          />
          <small v-if="productionSiteAddress">{{ productionSiteAddress }}</small>
        </label>
        <label>
          <span>Opis</span>
          <Textarea
            v-model="form.description"
            rows="3"
            auto-resize
            placeholder="Opcjonalna informacja o maszynie"
          />
        </label>
        <div class="laser-form__color">
          <span>Kolor</span>
          <ColorPicker
            :model-value="getColorValue()"
            format="hex"
            :pt="{ preview: { 'aria-label': 'Zmień kolor lasera' } }"
            @update:model-value="setColor"
          />
        </div>
        <label>
          <span>Kolejność wyświetlania</span>
          <InputNumber v-model="form.sortOrder" :min="0" :use-grouping="false" />
        </label>
      </section>

      <section class="laser-form__active">
        <div>
          <strong>Aktywny laser</strong>
          <span>Aktywne lasery można przypisywać do pozycji i materiałów.</span>
        </div>
        <ToggleSwitch v-model="form.active" />
      </section>

      <footer class="laser-form__actions">
        <Button
          type="button"
          label="Anuluj"
          severity="secondary"
          outlined
          @click="emit('update:visible', false)"
        />
        <Button type="submit" :label="submitLabel" :disabled="!canSave" :loading="saving" />
      </footer>
    </form>
  </Dialog>
</template>

<style scoped>
.laser-form,
.laser-form__section {
  display: grid;
  gap: 18px;
}
.laser-form__heading {
  display: flex;
  align-items: flex-start;
  gap: 11px;
}
.laser-form__heading svg {
  margin-top: 3px;
  color: var(--app-primary);
}
.laser-form__heading h3 {
  margin: 0;
  color: var(--app-text-heading);
  font-size: 1rem;
}
.laser-form__heading p,
.laser-form__active span {
  margin: 4px 0 0;
  color: var(--app-text-muted);
  font-size: 0.84rem;
  line-height: 1.45;
}
.laser-form label {
  display: grid;
  gap: 7px;
  color: var(--app-text-muted);
  font-size: 0.82rem;
  font-weight: 700;
}
.laser-form :deep(.p-inputtext),
.laser-form :deep(.p-textarea),
.laser-form :deep(.p-inputnumber) {
  width: 100%;
}
.laser-form :deep(.p-colorpicker-preview) {
  width: 42px;
  height: 34px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-sm);
}
.laser-form__color {
  width: max-content;
  display: grid;
  gap: 7px;
  color: var(--app-text-muted);
  font-size: 0.82rem;
  font-weight: 700;
}
.laser-form__active {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  padding: 14px;
  background: var(--app-bg);
}
.laser-form__active div {
  min-width: 0;
}
.laser-form__active strong,
.laser-form__active span {
  display: block;
}
.laser-form__active strong {
  color: #34435a;
  font-size: 0.9rem;
}
.laser-form__active :deep(.p-toggleswitch) {
  flex: 0 0 auto;
}
.laser-form__actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style>
