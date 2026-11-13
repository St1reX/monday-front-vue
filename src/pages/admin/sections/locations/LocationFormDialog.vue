<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import { Factory, MapPin, Warehouse } from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'

import type { LocationSavePayload } from '@/types/locations/requests/locations.request.types'
import type {
  LocationKind,
  LocationResponse,
} from '@/types/locations/responses/locations.response.types'

const props = defineProps<{
  visible: boolean
  location: LocationResponse | null
  locationKind: LocationKind
  saving: boolean
}>()

const emit = defineEmits<{
  'update:visible': [value: boolean]
  save: [payload: LocationSavePayload]
}>()

const form = reactive<LocationSavePayload>({
  slug: '',
  name: '',
  shortcut: null,
  street: null,
  buildingNumber: null,
  city: null,
  postalCode: null,
  countryCode: 'PL',
  latitude: null,
  longitude: null,
})

const isWarehouse = computed(() => props.locationKind === 'warehouse')
const locationLabel = computed(() => (isWarehouse.value ? 'magazyn' : 'zakład produkcyjny'))
const dialogHeader = computed(() =>
  props.location ? `Edytuj: ${props.location.name}` : `Nowy ${locationLabel.value}`,
)
const submitLabel = computed(() => (props.location ? 'Zapisz zmiany' : `Dodaj ${locationLabel.value}`))
const hasCompleteAddress = computed(() => Boolean(
  form.street?.trim() && form.buildingNumber?.trim() && form.city?.trim() && form.postalCode?.trim(),
))
const hasLatitude = computed(() => form.latitude !== null)
const hasLongitude = computed(() => form.longitude !== null)
const hasCompleteCoordinates = computed(() => hasLatitude.value && hasLongitude.value)
const hasPartialCoordinates = computed(() => hasLatitude.value !== hasLongitude.value)
const hasLocationPosition = computed(() =>
  !hasPartialCoordinates.value && (hasCompleteAddress.value || hasCompleteCoordinates.value),
)
const canSave = computed(() =>
  form.name.trim().length > 0 && form.slug.trim().length > 0 && hasLocationPosition.value && !props.saving,
)
let isFillingForm = false

watch(
  () => [props.visible, props.location?.id, props.locationKind],
  ([visible]) => {
    if (visible) fillForm(props.location)
  },
)

watch(
  () => form.name,
  (name) => {
    if (isFillingForm) return

    form.slug = toSlug(name)
  },
  { flush: 'sync' },
)

function fillForm(location: LocationResponse | null): void {
  isFillingForm = true
  form.slug = location?.slug ?? ''
  form.name = location?.name ?? ''
  form.shortcut = location?.shortcut ?? null
  form.street = location?.street ?? null
  form.buildingNumber = location?.buildingNumber ?? null
  form.city = location?.city ?? null
  form.postalCode = location?.postalCode ?? null
  form.countryCode = location?.countryCode ?? 'PL'
  form.latitude = location?.latitude ?? null
  form.longitude = location?.longitude ?? null
  isFillingForm = false
}

function toSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function toNullableText(value: string | null): string | null {
  const trimmedValue = value?.trim()

  return trimmedValue || null
}

function submit(): void {
  if (!canSave.value) return

  emit('save', {
    slug: form.slug.trim().toLowerCase(),
    name: form.name.trim(),
    shortcut: toNullableText(form.shortcut),
    street: toNullableText(form.street),
    buildingNumber: toNullableText(form.buildingNumber),
    city: toNullableText(form.city),
    postalCode: toNullableText(form.postalCode),
    countryCode: form.countryCode.trim().toUpperCase() || 'PL',
    latitude: form.latitude,
    longitude: form.longitude,
  })
}
</script>

<template>
  <Dialog
    :visible="visible"
    modal
    class="location-dialog"
    :header="dialogHeader"
    :style="{ width: 'min(760px, calc(100vw - 32px))' }"
    @update:visible="emit('update:visible', $event)"
  >
    <form class="location-form" @submit.prevent="submit">
      <section class="location-form__section">
        <div class="location-form__heading">
          <Warehouse v-if="isWarehouse" :size="18" />
          <Factory v-else :size="18" />
          <div>
            <h3>Dane podstawowe</h3>
            <p>Nazwa i identyfikator używany przez system.</p>
          </div>
        </div>

        <div class="location-form__grid">
          <label class="location-form__wide">
            <span>Nazwa</span>
            <InputText v-model="form.name" :placeholder="isWarehouse ? 'np. Magazyn główny' : 'np. Zakład produkcyjny Laskowa'" autofocus />
          </label>

          <label>
            <span>Slug</span>
            <InputText v-model="form.slug" placeholder="np. magazyn-glowny" />
          </label>

          <label>
            <span>Skrót</span>
            <InputText v-model="form.shortcut" placeholder="np. MG" />
          </label>
        </div>
      </section>

      <section class="location-form__section">
        <div class="location-form__heading">
          <MapPin :size="18" />
          <div>
            <h3>Adres i pozycja</h3>
            <p>Po zapisie pełnego adresu współrzędne zostaną pobrane automatycznie.</p>
          </div>
        </div>

        <div class="location-form__grid location-form__grid--address">
          <label>
            <span>Ulica</span>
            <InputText v-model="form.street" placeholder="Ulica" />
          </label>

          <label>
            <span>Numer</span>
            <InputText v-model="form.buildingNumber" placeholder="1A" />
          </label>

          <label>
            <span>Kod pocztowy</span>
            <InputText v-model="form.postalCode" placeholder="00-000" />
          </label>

          <label>
            <span>Miasto</span>
            <InputText v-model="form.city" placeholder="Miasto" />
          </label>

          <label>
            <span>Kraj</span>
            <InputText v-model="form.countryCode" maxlength="2" placeholder="PL" />
            <small>Kod kraju w standardzie ISO 3166-1 alpha-2.</small>
          </label>
        </div>

        <div class="location-form__coordinates">
          <label>
            <span>Szerokość geograficzna</span>
            <InputNumber v-model="form.latitude" locale="en-US" :min="-90" :max="90" :min-fraction-digits="0" :max-fraction-digits="7" :use-grouping="false" placeholder="np. 49.749" />
          </label>

          <label>
            <span>Długość geograficzna</span>
            <InputNumber v-model="form.longitude" locale="en-US" :min="-180" :max="180" :min-fraction-digits="0" :max-fraction-digits="7" :use-grouping="false" placeholder="np. 20.632" />
          </label>
        </div>

        <p v-if="!hasLocationPosition" class="location-form__validation-error">
          Uzupełnij ulicę, numer, kod pocztowy i miasto albo podaj obie współrzędne geograficzne.
        </p>
      </section>

      <div class="location-form__actions">
        <Button type="button" label="Anuluj" severity="secondary" outlined @click="emit('update:visible', false)" />
        <Button type="submit" :label="submitLabel" :loading="saving" :disabled="!canSave" />
      </div>
    </form>
  </Dialog>
</template>

<style scoped>
.location-form {
  display: grid;
  gap: 22px;
}

.location-form__section {
  display: grid;
  gap: 15px;
}

.location-form__heading {
  display: flex;
  align-items: flex-start;
  gap: 11px;
}

.location-form__heading svg {
  margin-top: 3px;
  color: var(--app-primary);
}

.location-form__heading h3 {
  margin: 0;
  color: var(--app-text-heading);
  font-size: 1rem;
}

.location-form__heading p {
  margin: 4px 0 0;
  color: var(--app-text-muted);
  font-size: 0.84rem;
  line-height: 1.45;
}

.location-form__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.location-form__grid--address {
  grid-template-columns: minmax(0, 1.5fr) minmax(110px, 0.65fr) minmax(120px, 0.8fr) minmax(0, 1fr);
}

.location-form__coordinates {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.location-form__wide {
  grid-column: 1 / -1;
}

.location-form label {
  min-width: 0;
  display: grid;
  gap: 7px;
  color: var(--app-text-muted);
  font-size: 0.82rem;
  font-weight: 700;
}

.location-form label small {
  color: #77869b;
  font-size: 0.74rem;
  font-weight: 650;
  line-height: 1.35;
}

.location-form__validation-error {
  margin: 0;
  border-left: 3px solid var(--app-danger);
  padding-left: 10px;
  color: var(--app-danger);
  font-size: 0.78rem;
  font-weight: 700;
  line-height: 1.45;
}

.location-form :deep(.p-inputtext),
.location-form :deep(.p-inputnumber) {
  width: 100%;
}

.location-form__actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

@media (max-width: 760px) {
  .location-form__grid,
  .location-form__grid--address,
  .location-form__coordinates {
    grid-template-columns: 1fr;
  }
}
</style>
