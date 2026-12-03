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

import { machineTypeOptions, machineTypes } from '@/constants/machines/machines.const'
import type { MachineInput } from '@/types/machines/requests/machines.request.types'
import type { Machine } from '@/types/machines/responses/machines.response.types'
import type { LocationResponse } from '@/types/locations/responses/locations.response.types'
import { readCssColor } from '@/utils/styles/readCssColor'

const props = defineProps<{
  visible: boolean
  machine: Machine | null
  productionSites: LocationResponse[]
  saving: boolean
}>()

const emit = defineEmits<{
  'update:visible': [value: boolean]
  save: [input: MachineInput]
}>()

const form = reactive<Omit<MachineInput, 'productionSiteId'> & { productionSiteId: number | null }>({
  type: machineTypes.LASER,
  name: '',
  productionSiteId: null,
  description: null,
  color: readCssColor('--app-default-entity-color'),
  active: true,
  sortOrder: 0,
})

const dialogTitle = computed(() => (props.machine ? `Edytuj: ${props.machine.name}` : 'Nowa maszyna'))
const submitLabel = computed(() => (props.machine ? 'Zapisz zmiany' : 'Dodaj maszynę'))
const canSave = computed(() => form.name.trim().length > 0 && form.productionSiteId !== null && !props.saving)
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
  () => [props.visible, props.machine?.id],
  ([visible]) => {
    if (!visible) return

    form.type = props.machine?.type ?? machineTypes.LASER
    form.name = props.machine?.name ?? ''
    form.productionSiteId = props.machine?.productionSiteId ?? null
    form.description = props.machine?.description ?? null
    form.color = props.machine?.color ?? readCssColor('--app-default-entity-color')
    form.active = props.machine?.active ?? true
    form.sortOrder = props.machine?.sortOrder ?? 0
  },
)

function submit(): void {
  if (!canSave.value || form.productionSiteId === null) return

  emit('save', {
    type: form.type,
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
    <form class="machine-form" @submit.prevent="submit">
      <section class="machine-form__section">
        <div class="machine-form__heading">
          <Settings2 :size="18" />
          <div>
            <h3>Dane maszyny</h3>
            <p>Nazwa jest widoczna podczas przypisywania pozycji i materiałów.</p>
          </div>
        </div>

        <label>
          <span>Typ maszyny</span>
          <Select v-model="form.type" :options="machineTypeOptions" option-label="label" option-value="value" fluid />
        </label>
        <label>
          <span>Nazwa</span>
          <InputText v-model="form.name" autofocus placeholder="np. Laser Kamionka" />
        </label>
        <label>
          <span>Oddział produkcji *</span>
          <Select
            v-model="form.productionSiteId"
            :options="productionSites"
            option-label="name"
            option-value="id"
            placeholder="Wybierz oddział produkcji"
            required
            fluid
          />
          <small v-if="form.productionSiteId === null">Wybierz oddział produkcji — pole wymagane.</small>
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
        <div class="machine-form__color">
          <span>Kolor</span>
          <ColorPicker
            :model-value="getColorValue()"
            format="hex"
            :pt="{ preview: { 'aria-label': 'Zmień kolor maszyny' } }"
            @update:model-value="setColor"
          />
        </div>
        <label>
          <span>Kolejność wyświetlania</span>
          <InputNumber v-model="form.sortOrder" :min="0" :use-grouping="false" />
        </label>
      </section>

      <section class="machine-form__active">
        <div>
          <strong>Aktywna maszyna</strong>
          <span>Aktywne maszyny można przypisywać do materiałów, a lasery również do pozycji.</span>
        </div>
        <ToggleSwitch v-model="form.active" />
      </section>

      <footer class="machine-form__actions">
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
.machine-form,
.machine-form__section {
  display: grid;
  gap: 18px;
}
.machine-form__heading {
  display: flex;
  align-items: flex-start;
  gap: 11px;
}
.machine-form__heading svg {
  margin-top: 3px;
  color: var(--app-primary);
}
.machine-form__heading h3 {
  margin: 0;
  color: var(--app-text-heading);
  font-size: 1rem;
}
.machine-form__heading p,
.machine-form__active span {
  margin: 4px 0 0;
  color: var(--app-text-muted);
  font-size: 0.84rem;
  line-height: 1.45;
}
.machine-form label {
  display: grid;
  gap: 7px;
  color: var(--app-text-muted);
  font-size: 0.82rem;
  font-weight: 700;
}
.machine-form :deep(.p-inputtext),
.machine-form :deep(.p-textarea),
.machine-form :deep(.p-inputnumber) {
  width: 100%;
}
.machine-form :deep(.p-colorpicker-preview) {
  width: 42px;
  height: 34px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-sm);
}
.machine-form__color {
  width: max-content;
  display: grid;
  gap: 7px;
  color: var(--app-text-muted);
  font-size: 0.82rem;
  font-weight: 700;
}
.machine-form__active {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  padding: 14px;
  background: var(--app-bg);
}
.machine-form__active div {
  min-width: 0;
}
.machine-form__active strong,
.machine-form__active span {
  display: block;
}
.machine-form__active strong {
  color: #34435a;
  font-size: 0.9rem;
}
.machine-form__active :deep(.p-toggleswitch) {
  flex: 0 0 auto;
}
.machine-form__actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style>
