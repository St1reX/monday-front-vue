<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { Building2, Image, Route } from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import FileUpload, {
  type FileUploadRemoveEvent,
  type FileUploadSelectEvent,
} from 'primevue/fileupload'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'

import type { ContractorSavePayload } from '@/types/contractors/requests/contractors.request.types'
import type { OrderContractorCourier } from '@/constants/contractors/contractorCouriers.const'
import type {
  Contractor,
  ContractorCourierOption,
} from '@/types/contractors/responses/contractors.response.types'
import { resolveBackendAssetUrl } from '@/utils/resolveBackendAssetUrl'

type ContractorForm = {
  name: string
  email: string
  phone: string
  street: string
  buildingNumber: string
  city: string
  postalCode: string
  country: string
  preferredCourier: OrderContractorCourier
  sortOrder: number
}

const props = defineProps<{
  visible: boolean
  contractor: Contractor | null
  courierOptions: ContractorCourierOption[]
  saving: boolean
  requireAddress?: boolean
}>()

const emit = defineEmits<{
  'update:visible': [value: boolean]
  save: [payload: ContractorSavePayload]
}>()

const photoUpload = ref<InstanceType<typeof FileUpload> | null>(null)
const photoFile = ref<File | null>(null)
const photoPreviewUrl = ref<string | null>(null)
const photoPreviewFailed = ref(false)

const form = reactive<ContractorForm>({
  name: '',
  email: '',
  phone: '',
  street: '',
  buildingNumber: '',
  city: '',
  postalCode: '',
  country: 'PL',
  preferredCourier: 'gls',
  sortOrder: 0,
})

const dialogHeader = computed(() => (props.contractor ? 'Edytuj kontrahenta' : 'Nowy kontrahent'))
const submitLabel = computed(() => (props.contractor ? 'Zapisz kontrahenta' : 'Dodaj kontrahenta'))
const currentPhotoUrl = computed(() => resolveBackendAssetUrl(props.contractor?.photo))
const visiblePhotoUrl = computed(() => photoPreviewUrl.value || currentPhotoUrl.value)
const canSave = computed(() => {
  const hasRequiredAddress =
    !props.requireAddress ||
    Boolean(
      form.street.trim() &&
      form.buildingNumber.trim() &&
      form.city.trim() &&
      form.postalCode.trim(),
    )

  return form.name.trim().length > 0 && hasRequiredAddress && !props.saving
})

watch(
  () => props.visible,
  (visible) => {
    if (visible) {
      fillForm(props.contractor)
    }
  },
)

watch(
  () => props.contractor?.id,
  (contractorId, previousContractorId) => {
    if (props.visible && contractorId !== previousContractorId) {
      fillForm(props.contractor)
    }
  },
)

function fillForm(contractor: Contractor | null): void {
  revokePhotoPreview()
  photoFile.value = null
  photoPreviewFailed.value = false
  void nextTick(() => photoUpload.value?.clear())

  form.name = contractor?.name ?? ''
  form.email = contractor?.email ?? ''
  form.phone = contractor?.phone ?? ''
  form.street = contractor?.street ?? ''
  form.buildingNumber = contractor?.buildingNumber ?? ''
  form.city = contractor?.city ?? ''
  form.postalCode = contractor?.postalCode ?? ''
  form.country = contractor?.country ?? 'PL'
  form.preferredCourier = contractor?.preferredCourier ?? 'gls'
  form.sortOrder = contractor?.sortOrder ?? 0
}

function closeDialog(): void {
  emit('update:visible', false)
}

function selectPhoto(event: FileUploadSelectEvent): void {
  revokePhotoPreview()
  photoFile.value = event.files[0] ?? null
  photoPreviewUrl.value = photoFile.value ? URL.createObjectURL(photoFile.value) : null
  photoPreviewFailed.value = false
}

function clearPhotoSelection(): void {
  revokePhotoPreview()
  photoFile.value = null
  photoPreviewFailed.value = false
}

function revokePhotoPreview(): void {
  if (!photoPreviewUrl.value) return

  URL.revokeObjectURL(photoPreviewUrl.value)
  photoPreviewUrl.value = null
}

function handlePhotoPreviewError(): void {
  photoPreviewFailed.value = true
}

function removePhotoFile(event: FileUploadRemoveEvent): void {
  revokePhotoPreview()
  photoFile.value = event.files[0] ?? null
  photoPreviewUrl.value = photoFile.value ? URL.createObjectURL(photoFile.value) : null
  photoPreviewFailed.value = false
}

function submit(): void {
  if (!canSave.value) return

  emit('save', {
    ...form,
    name: form.name.trim(),
    email: form.email.trim() || null,
    phone: form.phone.trim() || null,
    street: form.street.trim() || null,
    buildingNumber: form.buildingNumber.trim() || null,
    city: form.city.trim() || null,
    postalCode: form.postalCode.trim() || null,
    country: form.country.trim().toUpperCase() || 'PL',
    photo: photoFile.value,
  })
}
</script>

<template>
  <Dialog
    :visible="visible"
    modal
    class="contractor-dialog"
    :header="dialogHeader"
    :style="{ width: 'min(860px, calc(100vw - 32px))' }"
    @update:visible="emit('update:visible', $event)"
  >
    <form class="contractor-form" @submit.prevent="submit">
      <section class="contractor-form__section">
        <div class="contractor-form__heading">
          <Building2 :size="18" />
          <div>
            <h3>Dane firmy</h3>
            <p>Nazwa, kontakt i preferowany przewoźnik.</p>
          </div>
        </div>

        <div class="contractor-form__grid">
          <label class="contractor-form__wide">
            <span>Nazwa</span>
            <InputText v-model="form.name" placeholder="Nazwa kontrahenta" autofocus />
          </label>

          <label>
            <span>E-mail</span>
            <InputText v-model="form.email" type="email" placeholder="kontakt@firma.pl" />
          </label>

          <label>
            <span>Telefon</span>
            <InputText v-model="form.phone" type="tel" placeholder="+48 ..." />
          </label>

          <label>
            <span>Preferowany kurier</span>
            <Select
              v-model="form.preferredCourier"
              :options="courierOptions"
              option-label="label"
              option-value="value"
            />
          </label>

          <label>
            <span>Kolejność</span>
            <InputNumber v-model="form.sortOrder" :min="0" :use-grouping="false" />
          </label>
        </div>
      </section>

      <section class="contractor-form__section">
        <div class="contractor-form__heading">
          <Route :size="18" />
          <div>
            <h3>Adres</h3>
            <p>
              Dane używane przy zamówieniach i wysyłce.
              <template v-if="requireAddress">
                Ulica, numer, miasto i kod pocztowy są wymagane.</template
              >
            </p>
          </div>
        </div>

        <div class="contractor-form__grid contractor-form__grid--address">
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

          <label class="contractor-form__country">
            <span>Kraj</span>
            <InputText v-model="form.country" maxlength="2" placeholder="PL" />
            <small>Kod kraju w standardzie ISO 3166-1 alpha-2, wymagany przez kurierów.</small>
          </label>
        </div>
      </section>

      <section class="contractor-form__section">
        <div class="contractor-form__heading">
          <Image :size="18" />
          <div>
            <h3>Zdjęcie lub logo</h3>
            <p>Plik PNG, JPG albo WEBP do 5 MB.</p>
          </div>
        </div>

        <div class="contractor-photo">
          <div class="contractor-photo__preview">
            <img
              v-if="visiblePhotoUrl && !photoPreviewFailed"
              :src="visiblePhotoUrl"
              alt=""
              @error="handlePhotoPreviewError"
            />
            <span v-else>{{ form.name.slice(0, 2).toUpperCase() || 'KO' }}</span>
          </div>

          <FileUpload
            ref="photoUpload"
            class="contractor-photo__upload"
            custom-upload
            accept="image/*"
            :file-limit="1"
            :show-upload-button="false"
            :show-cancel-button="false"
            @select="selectPhoto"
            @remove="removePhotoFile"
            @clear="clearPhotoSelection"
          >
            <template #header="{ chooseCallback }">
              <div class="contractor-photo__picker">
                <Button
                  type="button"
                  label="Wybierz zdjęcie"
                  severity="secondary"
                  outlined
                  @click="chooseCallback"
                />
                <span :title="photoFile?.name || props.contractor?.photo || ''">
                  {{ photoFile?.name || props.contractor?.photo || 'Nie wybrano pliku' }}
                </span>
              </div>
            </template>
            <template #empty />
          </FileUpload>
        </div>
      </section>

      <div class="contractor-form__actions">
        <Button type="button" label="Anuluj" severity="secondary" outlined @click="closeDialog" />
        <Button type="submit" :label="submitLabel" :loading="saving" :disabled="!canSave" />
      </div>
    </form>
  </Dialog>
</template>

<style scoped>
.contractor-form {
  display: grid;
  gap: 18px;
}

.contractor-form__section {
  display: grid;
  gap: 16px;
}

.contractor-form__heading {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  color: #172033;
}

.contractor-form__heading svg {
  margin-top: 3px;
  color: var(--app-primary);
}

.contractor-form__heading h3 {
  margin: 0;
  color: #172033;
  font-size: 1rem;
}

.contractor-form__heading p {
  margin: 4px 0 0;
  color: #69778d;
  font-size: 0.88rem;
}

.contractor-form__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.contractor-form__grid--address {
  grid-template-columns: minmax(0, 1.5fr) minmax(110px, 0.65fr) minmax(120px, 0.8fr) minmax(0, 1fr);
}

.contractor-form__wide {
  grid-column: 1 / -1;
}

.contractor-form label {
  min-width: 0;
  display: grid;
  gap: 7px;
  color: #43516a;
  font-size: 0.82rem;
  font-weight: 700;
}

.contractor-form label small {
  color: #77869b;
  font-size: 0.74rem;
  font-weight: 650;
  line-height: 1.35;
}

.contractor-form :deep(.p-inputtext),
.contractor-form :deep(.p-select),
.contractor-form :deep(.p-inputnumber) {
  width: 100%;
}

.contractor-photo {
  min-width: 0;
  display: grid;
  grid-template-columns: 92px minmax(0, 1fr);
  align-items: center;
  gap: 14px;
  border: 1px dashed #cdd7e6;
  border-radius: 8px;
  padding: 14px;
  background: #f8fafc;
}

.contractor-photo__preview {
  width: 78px;
  height: 78px;
  display: grid;
  place-items: center;
  overflow: hidden;
  border-radius: 8px;
  background: #eaf0f7;
  color: #516079;
  font-weight: 850;
}

.contractor-photo__preview img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.contractor-photo__upload :deep(.p-fileupload-header),
.contractor-photo__upload :deep(.p-fileupload-content) {
  min-width: 0;
  padding: 0;
  border: 0;
  background: transparent;
}

.contractor-photo__upload :deep(.p-fileupload-file-list),
.contractor-photo__upload :deep(.p-fileupload-file) {
  min-width: 0;
}

.contractor-photo__upload :deep(.p-fileupload-content) {
  overflow: hidden;
}

.contractor-photo__upload :deep(.p-fileupload-file) {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto auto;
  gap: 10px;
  padding: 10px;
  border: 1px solid #dce4ef;
  border-radius: 6px;
  background: #fff;
}

.contractor-photo__upload :deep(.p-fileupload-file-info),
.contractor-photo__upload :deep(.p-fileupload-file-name),
.contractor-photo__upload :deep(.p-fileupload-file-size) {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.contractor-photo__upload :deep(.p-fileupload-file-thumbnail) {
  width: 42px;
  height: 42px;
  object-fit: contain;
  border-radius: 6px;
  background: #eef3f8;
}

.contractor-photo__upload :deep(.p-fileupload-file-badge) {
  white-space: nowrap;
}

.contractor-photo__picker {
  min-width: 0;
  min-height: 40px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.contractor-photo__picker :deep(.p-button) {
  flex: 0 0 auto;
  white-space: nowrap;
}

.contractor-photo__picker :deep(.p-button-label) {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.contractor-photo__picker span {
  min-width: 0;
  flex: 1 1 auto;
  overflow: hidden;
  color: #64748b;
  font-size: 0.82rem;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.contractor-photo__picker > button:not(.p-button) {
  width: 30px;
  height: 30px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: #95a3b8;
  cursor: pointer;
}

.contractor-photo__picker > button:not(.p-button):hover {
  background: #fff1f1;
  color: var(--app-danger);
}

.contractor-form__actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

@media (max-width: 760px) {
  .contractor-form__grid,
  .contractor-form__grid--address,
  .contractor-photo {
    grid-template-columns: 1fr;
  }
}
</style>
