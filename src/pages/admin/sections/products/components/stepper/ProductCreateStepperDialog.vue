<script setup lang="ts">
/*
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { Archive, Box, Boxes, FileArchive, Image, PackageCheck, Plus, Ruler, Trash2, UserRound } from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import FileUpload, {
  type FileUploadRemoveEvent,
  type FileUploadSelectEvent,
} from 'primevue/fileupload'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import Step from 'primevue/step'
import StepList from 'primevue/steplist'
import StepPanel from 'primevue/steppanel'
import StepPanels from 'primevue/steppanels'
import Stepper from 'primevue/stepper'
import Textarea from 'primevue/textarea'

import AppImage from '@/components/common/AppImage.vue'
import type { DepartmentResponse } from '@/types/departments/responses/departments.response.types'
import type { Container, Product, ProductAssignee, ProductFile } from '@/types/products/responses/products.response.types'
import type {
  ProductContainerRequest,
  ProductProductionElementRequest,
} from '@/types/products/requests/products.request.types'
import { resolveBackendAssetUrl } from '@/utils/media/resolveBackendAssetUrl'

type ProductCreateForm = {
  departmentId: number | null
  skuCode: string
  model: string
  manualDimensions: string
  manufacturing: string
  heightCm: number | null
  lengthCm: number | null
  widthCm: number | null
  warehousePosition: string
  moq: number | null
  currentStock: number | null
  minStock: number | null
  maxStock: number | null
  weightKg: number | null
  assignedToId: number | null
  containers: ProductContainerRequest[]
}

type ProductCreateSubmitPayload = Omit<ProductCreateForm, 'departmentId'> & {
  departmentId: number
  image: File | null
  dxfFiles: File[]
  manufacturingFiles: File[]
  productionElements: ProductProductionElementRequest[]
  productionElementDxfFiles: Array<{ name: string; file: File }>
}

type ProductionElementForm = ProductProductionElementRequest & {
  dxfFile: File | null
  dxfFilePath: string | null
}

const props = defineProps<{
  visible: boolean
  mode: 'create' | 'edit'
  product: Product | null
  departments: DepartmentResponse[]
  assignees: ProductAssignee[]
  containers: Container[]
  saving: boolean
  managingAsset: boolean
}>()

const emit = defineEmits<{
  'update:visible': [value: boolean]
  save: [payload: ProductCreateSubmitPayload]
  deleteDxfFile: [fileId: number]
  deleteManufacturingFile: [fileId: number]
}>()

const activeStep = ref(1)
const imageUpload = ref<InstanceType<typeof FileUpload> | null>(null)
const dxfUpload = ref<InstanceType<typeof FileUpload> | null>(null)
const manufacturingUpload = ref<InstanceType<typeof FileUpload> | null>(null)
const imageFile = ref<File | null>(null)
const imagePreviewObjectUrl = ref<string | null>(null)
const dxfFiles = ref<File[]>([])
const manufacturingFiles = ref<File[]>([])
const productionElements = ref<ProductionElementForm[]>([])
const containerQuantities = reactive<Record<number, number | null>>({})

const form = reactive<ProductCreateForm>({
  departmentId: null,
  skuCode: '',
  model: '',
  manualDimensions: '',
  manufacturing: '',
  heightCm: null,
  lengthCm: null,
  widthCm: null,
  warehousePosition: '',
  moq: null,
  currentStock: null,
  minStock: null,
  maxStock: null,
  weightKg: null,
  assignedToId: null,
  containers: [],
})

const departmentOptions = computed(() =>
  props.departments.map((department) => ({
    label: department.shortcut ? `${department.name} (${department.shortcut})` : department.name,
    value: department.id,
  })),
)

const assigneeOptions = computed(() => [
  { label: 'Bez opiekuna', value: null },
  ...props.assignees.map((assignee) => ({
    label: assignee.username,
    value: assignee.id,
  })),
])

const canContinueFromBasics = computed(
  () => Boolean(form.departmentId) && form.skuCode.trim().length > 0 && form.model.trim().length > 0,
)
const canSaveProduct = computed(
  () => canContinueFromBasics.value && productionElements.value.every(
    (element) => element.name.trim().length > 0 && element.quantityPerProduct > 0,
  ),
)

watch(
  () => props.visible,
  (visible) => {
    if (visible) {
      fillForm(props.product)
    }
  },
)

watch(
  () => props.product?.id,
  (productId, previousProductId) => {
    if (props.visible && productId !== previousProductId) {
      fillForm(props.product)
    }
  },
)

const dialogHeader = computed(() => (props.mode === 'edit' ? 'Edytuj produkt' : 'Nowy produkt'))
const submitLabel = computed(() => (props.mode === 'edit' ? 'Zapisz produkt' : 'Dodaj produkt'))
const isEditMode = computed(() => props.mode === 'edit')
const storedImageUrl = computed(() => resolveBackendAssetUrl(props.product?.imagePath || props.product?.thumbnailPath))
const summaryImageUrl = computed(() => imagePreviewObjectUrl.value || storedImageUrl.value)
const summaryImageTitle = computed(() => imageFile.value?.name || props.product?.model || 'Zdjęcie produktu')

function fillForm(product: Product | null): void {
  activeStep.value = 1
  revokeImagePreview()
  imageFile.value = null
  dxfFiles.value = []
  manufacturingFiles.value = []
  productionElements.value = (product?.productionElements ?? []).map((element) => ({
    id: element.id,
    name: element.name,
    warehousePosition: element.warehousePosition,
    currentStock: element.currentStock,
    quantityPerProduct: element.quantityPerProduct,
    dxfFile: null,
    dxfFilePath: element.dxfFilePath,
  }))
  Object.keys(containerQuantities).forEach((containerId) => delete containerQuantities[Number(containerId)])
  props.containers.forEach((container) => {
    containerQuantities[container.id] = product?.containers.find(
      (productContainer) => productContainer.containerId === container.id,
    )?.quantity ?? null
  })
  void nextTick(clearFileUploads)

  form.departmentId = product?.departmentId ?? null
  form.skuCode = product?.skuCode ?? ''
  form.model = product?.model ?? ''
  form.manualDimensions = product?.manualDimensions ?? ''
  form.manufacturing = product?.manufacturing ?? ''
  form.heightCm = product?.heightCm ?? null
  form.lengthCm = product?.lengthCm ?? null
  form.widthCm = product?.widthCm ?? null
  form.warehousePosition = product?.warehousePosition ?? ''
  form.moq = product?.moq ?? null
  form.currentStock = product?.currentStock ?? null
  form.minStock = product?.minStock ?? null
  form.maxStock = product?.maxStock ?? null
  form.weightKg = product?.weightKg ?? null
  form.assignedToId = product?.assignedToId ?? null
  form.containers = []
}

function closeDialog(): void {
  emit('update:visible', false)
}

function selectImage(event: FileUploadSelectEvent): void {
  revokeImagePreview()
  imageFile.value = event.files[0] ?? null
  imagePreviewObjectUrl.value = imageFile.value ? URL.createObjectURL(imageFile.value) : null
}

function selectDxfFiles(event: FileUploadSelectEvent): void {
  dxfFiles.value = [...event.files]
}

function selectManufacturingFiles(event: FileUploadSelectEvent): void {
  manufacturingFiles.value = [...event.files]
}

function clearImageSelection(): void {
  revokeImagePreview()
  imageFile.value = null
}

function revokeImagePreview(): void {
  if (!imagePreviewObjectUrl.value) return

  URL.revokeObjectURL(imagePreviewObjectUrl.value)
  imagePreviewObjectUrl.value = null
}

function removeImageFile(event: FileUploadRemoveEvent): void {
  revokeImagePreview()
  imageFile.value = event.files[0] ?? null
  imagePreviewObjectUrl.value = imageFile.value ? URL.createObjectURL(imageFile.value) : null
}

function removeSelectedFile(removeCallback: (index: number) => void, index: number): void {
  removeCallback(index)
}

function removeDxfFile(event: FileUploadRemoveEvent): void {
  dxfFiles.value = event.files
}

function removeManufacturingFile(event: FileUploadRemoveEvent): void {
  manufacturingFiles.value = event.files
}

function addProductionElement(): void {
  productionElements.value.push({
    name: '',
    warehousePosition: null,
    currentStock: null,
    quantityPerProduct: 1,
    dxfFile: null,
    dxfFilePath: null,
  })
}

function removeProductionElement(index: number): void {
  productionElements.value.splice(index, 1)
}

function selectProductionElementDxfFile(event: FileUploadSelectEvent, index: number): void {
  const element = productionElements.value[index]

  if (!element) return

  element.dxfFile = event.files[0] ?? null
}

function clearFileUploads(): void {
  imageUpload.value?.clear()
  dxfUpload.value?.clear()
  manufacturingUpload.value?.clear()
}

function getFilePickerLabel(count: number): string {
  if (count === 0) {
    return 'Nie wybrano pliku'
  }

  return count === 1 ? 'Wybrano 1 plik' : `Wybrano ${count} plików`
}

function formatFileSize(file: File): string {
  if (file.size < 1024 * 1024) {
    return `${Math.max(1, Math.round(file.size / 1024))} KB`
  }

  return `${(file.size / 1024 / 1024).toFixed(1)} MB`
}

function getStoredFileName(file: ProductFile): string {
  return file.originalName || file.filePath.split('/').pop() || 'Plik'
}

function saveProduct(): void {
  if (!canContinueFromBasics.value || props.saving || !form.departmentId) {
    return
  }

  emit('save', {
    ...form,
    departmentId: form.departmentId,
    image: imageFile.value,
    dxfFiles: dxfFiles.value,
    manufacturingFiles: manufacturingFiles.value,
    productionElements: productionElements.value.map((element) => ({
      id: element.id,
      name: element.name,
      warehousePosition: element.warehousePosition,
      currentStock: element.currentStock,
      quantityPerProduct: element.quantityPerProduct,
    })),
    productionElementDxfFiles: productionElements.value.flatMap((element) => (
      element.dxfFile ? [{ name: element.name, file: element.dxfFile }] : []
    )),
    containers: props.containers.flatMap((container) => {
      const quantity = containerQuantities[container.id]

      return quantity && quantity > 0 ? [{ containerId: container.id, quantity }] : []
    }),
  })
}
*/
import { computed, watch } from 'vue'
import { Archive, Boxes, FileArchive, Image, PackageCheck } from '@lucide/vue'
import Dialog from 'primevue/dialog'
import Step from 'primevue/step'
import StepList from 'primevue/steplist'
import StepPanel from 'primevue/steppanel'
import StepPanels from 'primevue/steppanels'
import Stepper from 'primevue/stepper'
import type { DepartmentResponse } from '@/types/departments/responses/departments.response.types'
import type {
  Container,
  Product,
  ProductAssignee,
} from '@/types/products/responses/products.response.types'
import { resolveBackendAssetUrl } from '@/utils/media/resolveBackendAssetUrl'
import ProductStepperBasicStep from './ProductStepperBasicStep.vue'
import ProductStepperWarehouseStep from './ProductStepperWarehouseStep.vue'
import ProductStepperContainersStep from './ProductStepperContainersStep.vue'
import ProductStepperProductionElementsStep from './ProductStepperProductionElementsStep.vue'
import ProductStepperImageStep from './ProductStepperImageStep.vue'
import ProductStepperFilesStep from './ProductStepperFilesStep.vue'
import ProductStepperSummaryStep from './ProductStepperSummaryStep.vue'
import { useProductCreateStepper, type ProductCreateSubmitPayload } from './useProductCreateStepper'

const props = defineProps<{
  visible: boolean
  mode: 'create' | 'edit'
  product: Product | null
  departments: DepartmentResponse[]
  assignees: ProductAssignee[]
  containers: Container[]
  saving: boolean
  managingAsset: boolean
}>()
const emit = defineEmits<{
  'update:visible': [value: boolean]
  save: [payload: ProductCreateSubmitPayload]
  deleteDxfFile: [fileId: number]
  deleteManufacturingFile: [fileId: number]
}>()
const stepper = useProductCreateStepper()
const dialogHeader = computed(() => (props.mode === 'edit' ? 'Edytuj produkt' : 'Nowy produkt'))
const submitLabel = computed(() => (props.mode === 'edit' ? 'Zapisz produkt' : 'Dodaj produkt'))
const imageUrl = computed(
  () =>
    stepper.imagePreviewObjectUrl.value ||
    resolveBackendAssetUrl(props.product?.imagePath || props.product?.thumbnailPath),
)
const imageTitle = computed(
  () => stepper.imageFile.value?.name || props.product?.model || 'Zdjęcie produktu',
)
watch(
  () => props.visible,
  (visible) => {
    if (visible) stepper.fillForm(props.product, props.containers, () => undefined)
  },
)
watch(
  () => props.product?.id,
  (id, previousId) => {
    if (props.visible && id !== previousId)
      stepper.fillForm(props.product, props.containers, () => undefined)
  },
)
function selectImage(file: File | undefined): void {
  stepper.revokeImagePreview()
  stepper.imageFile.value = file ?? null
  stepper.imagePreviewObjectUrl.value = file ? URL.createObjectURL(file) : null
}
function save(): void {
  if (!stepper.canSaveProduct.value || props.saving) return
  const payload = stepper.payload(props.containers)
  if (payload) emit('save', payload)
}
</script>

<template>
  <!-- Legacy template kept in source history during the extraction.
  <Dialog
    :visible="visible"
    modal
    class="product-stepper-dialog"
    :header="dialogHeader"
    :style="{ width: '100vw', height: '100vh', maxHeight: '100vh', borderRadius: '0' }"
    @update:visible="emit('update:visible', $event)"
  >
    <Stepper v-model:value="activeStep" linear class="product-stepper">
      <StepList>
        <Step :value="1">
          <PackageCheck :size="15" />
          Dane
        </Step>
        <Step :value="2" :disabled="!canContinueFromBasics">
          <Archive :size="15" />
          Magazyn
        </Step>
        <Step :value="3" :disabled="!canContinueFromBasics">
          <Boxes :size="15" />
          Jednostki
        </Step>
        <Step :value="4" :disabled="!canContinueFromBasics">
          <Boxes :size="15" />
          Elementy
        </Step>
        <Step :value="5" :disabled="!canContinueFromBasics">
          <Image :size="15" />
          Zdjęcie
        </Step>
        <Step :value="6" :disabled="!canContinueFromBasics">
          <FileArchive :size="15" />
          Pliki
        </Step>
        <Step :value="7" :disabled="!canContinueFromBasics">
          <PackageCheck :size="15" />
          Podsumowanie
        </Step>
      </StepList>

      <StepPanels>
        <StepPanel v-slot="{ activateCallback }" :value="1">
          <div class="step-panel">
            <div class="step-heading">
              <Box :size="18" />
              <div>
                <h3>Podstawowe dane</h3>
                <p>SKU, nazwa modelu i dział produktu.</p>
              </div>
            </div>

            <div class="product-form-grid">
              <label>
                <span>Dział</span>
                <Select
                  v-model="form.departmentId"
                  :options="departmentOptions"
                  option-label="label"
                  option-value="value"
                  placeholder="Wybierz dział"
                />
              </label>

              <label>
                <span>SKU</span>
                <InputText v-model="form.skuCode" placeholder="np. PRG-001" />
              </label>

              <label class="product-form-grid__wide">
                <span>Model</span>
                <InputText v-model="form.model" placeholder="Nazwa produktu" />
              </label>

              <label class="product-form-grid__wide">
                <span>Opis wykonania</span>
                <Textarea v-model="form.manufacturing" rows="4" auto-resize />
              </label>
            </div>

            <div class="step-actions">
              <Button type="button" label="Anuluj" severity="secondary" outlined @click="closeDialog" />
              <Button
                type="button"
                label="Dalej"
                :disabled="!canContinueFromBasics"
                @click="activateCallback(2)"
              />
            </div>
          </div>
        </StepPanel>

        <StepPanel v-slot="{ activateCallback }" :value="2">
          <div class="step-panel">
            <div class="step-heading">
              <Ruler :size="18" />
              <div>
                <h3>Wymiary i magazyn</h3>
                <p>Dane potrzebne do pakowania, stanów i szybkiej identyfikacji.</p>
              </div>
            </div>

            <div class="product-form-grid product-form-grid--four">
              <label>
                <span>Wymiar ręczny</span>
                <InputText v-model="form.manualDimensions" placeholder="np. 120 x 40" />
              </label>

              <label>
                <span>Waga kg</span>
                <InputNumber v-model="form.weightKg" :min-fraction-digits="0" :max-fraction-digits="3" />
              </label>

              <label>
                <span>Wysokość cm</span>
                <InputNumber v-model="form.heightCm" :min-fraction-digits="0" :max-fraction-digits="2" />
              </label>

              <label>
                <span>Długość cm</span>
                <InputNumber v-model="form.lengthCm" :min-fraction-digits="0" :max-fraction-digits="2" />
              </label>

              <label>
                <span>Szerokość cm</span>
                <InputNumber v-model="form.widthCm" :min-fraction-digits="0" :max-fraction-digits="2" />
              </label>

              <label>
                <span>MOQ</span>
                <InputNumber v-model="form.moq" :min="0" :use-grouping="false" />
              </label>

              <label>
                <span>Stan obecny</span>
                <InputNumber v-model="form.currentStock" :min="0" :use-grouping="false" />
              </label>

              <label>
                <span>Min. stan</span>
                <InputNumber v-model="form.minStock" :min="0" :use-grouping="false" />
              </label>

              <label>
                <span>Max. stan</span>
                <InputNumber v-model="form.maxStock" :min="0" :use-grouping="false" />
              </label>

              <label>
                <span>Pozycja magazynowa</span>
                <InputText v-model="form.warehousePosition" placeholder="np. A-12" />
              </label>

              <label>
                <span>Opiekun</span>
                <Select
                  v-model="form.assignedToId"
                  :options="assigneeOptions"
                  option-label="label"
                  option-value="value"
                />
              </label>
            </div>

            <div class="step-actions">
              <Button type="button" label="Wstecz" severity="secondary" outlined @click="activateCallback(1)" />
              <Button type="button" label="Dalej" @click="activateCallback(3)" />
            </div>
          </div>
        </StepPanel>

        <StepPanel v-slot="{ activateCallback }" :value="3">
          <div class="step-panel">
            <div class="step-heading">
              <Boxes :size="18" />
              <div>
                <h3>Jednostki dodatkowe</h3>
                <p>Podaj liczbę sztuk produktu w danej jednostce. Ten krok jest opcjonalny.</p>
              </div>
            </div>

            <div v-if="containers.length" class="container-list">
              <label v-for="container in containers" :key="container.id" class="container-list__item">
                <span>{{ container.name }}</span>
                <InputNumber
                  v-model="containerQuantities[container.id]"
                  :min="1"
                  :use-grouping="false"
                  placeholder="Liczba sztuk"
                />
              </label>
            </div>
            <p v-else class="empty-containers">Brak zdefiniowanych jednostek dodatkowych.</p>

            <div class="step-actions">
              <Button type="button" label="Wstecz" severity="secondary" outlined @click="activateCallback(2)" />
              <Button type="button" label="Dalej" @click="activateCallback(4)" />
            </div>
          </div>
        </StepPanel>

        <StepPanel v-slot="{ activateCallback }" :value="4">
          <div class="step-panel">
            <div class="step-heading">
              <Boxes :size="18" />
              <div>
                <h3>Elementy produkcyjne</h3>
                <p>Dodaj części, które trzeba przygotować do wyprodukowania jednej sztuki produktu.</p>
              </div>
            </div>

            <div v-if="productionElements.length" class="production-elements-list">
              <section
                v-for="(element, index) in productionElements"
                :key="element.id ?? `new-${index}`"
                class="production-element-card"
              >
                <div class="production-element-card__header">
                  <strong>Element {{ index + 1 }}</strong>
                  <Button
                    type="button"
                    label="Usuń"
                    severity="danger"
                    text
                    size="small"
                    @click="removeProductionElement(index)"
                  >
                    <template #icon><Trash2 :size="15" /></template>
                  </Button>
                </div>

                <div class="product-form-grid product-form-grid--four">
                  <label class="product-form-grid__wide">
                    <span>Nazwa</span>
                    <InputText v-model="element.name" placeholder="np. Płaskownik" />
                  </label>
                  <label>
                    <span>Potrzeba na 1 produkt</span>
                    <InputNumber v-model="element.quantityPerProduct" :min="1" :use-grouping="false" />
                  </label>
                  <label>
                    <span>Pozycja magazynowa</span>
                    <InputText v-model="element.warehousePosition" placeholder="np. A-12" />
                  </label>
                  <label>
                    <span>Dostępna ilość</span>
                    <InputNumber v-model="element.currentStock" :min="0" :use-grouping="false" />
                  </label>
                  <label class="product-form-grid__wide">
                    <span>DXF</span>
                    <FileUpload
                      class="production-element-file"
                      custom-upload
                      accept=".dxf"
                      :file-limit="1"
                      :show-upload-button="false"
                      :show-cancel-button="false"
                      @select="selectProductionElementDxfFile($event, index)"
                      @remove="element.dxfFile = null"
                      @clear="element.dxfFile = null"
                    >
                      <template #header="{ chooseCallback }">
                        <div class="file-picker">
                          <Button type="button" label="Wybierz DXF" severity="secondary" outlined :disabled="managingAsset" @click="chooseCallback" />
                          <span :title="element.dxfFile?.name || element.dxfFilePath || ''">
                            {{ element.dxfFile?.name || element.dxfFilePath?.split('/').pop() || 'Nie wybrano pliku' }}
                          </span>
                        </div>
                      </template>
                      <template #empty />
                    </FileUpload>
                    <small v-if="!element.dxfFile && !element.dxfFilePath">Opcjonalny plik DXF elementu.</small>
                  </label>
                </div>
              </section>
            </div>
            <p v-else class="empty-containers">Brak elementów produkcyjnych.</p>

            <div class="step-actions">
              <Button type="button" label="Dodaj element" severity="secondary" outlined @click="addProductionElement">
                <template #icon><Plus :size="15" /></template>
              </Button>
              <span class="step-actions__spacer" />
              <Button type="button" label="Wstecz" severity="secondary" outlined @click="activateCallback(3)" />
              <Button type="button" label="Dalej" @click="activateCallback(5)" />
            </div>
          </div>
        </StepPanel>

        <StepPanel v-slot="{ activateCallback }" :value="5">
          <div class="step-panel">
            <div class="step-heading">
              <Image :size="18" />
              <div>
                <h3>Zdjęcie produktu</h3>
                <p>Jedno główne zdjęcie produktu z podglądem przed zapisem.</p>
              </div>
            </div>

            <section class="product-image-upload">
              <FileUpload
                ref="imageUpload"
                class="product-image-upload__control"
                custom-upload
                accept="image/*"
                :file-limit="1"
                :show-upload-button="false"
                :show-cancel-button="false"
                @select="selectImage"
                @remove="removeImageFile"
                @clear="clearImageSelection"
              >
                <template #header="{ chooseCallback }">
                  <div class="product-image-upload__picker">
                    <Button
                      type="button"
                      label="Wybierz zdjęcie"
                      severity="secondary"
                      outlined
                      :disabled="managingAsset"
                      @click="chooseCallback"
                    />
                    <span :title="imageFile?.name || props.product?.imagePath || props.product?.thumbnailPath || ''">
                      {{ imageFile?.name || props.product?.imagePath || props.product?.thumbnailPath || 'Nie wybrano pliku' }}
                    </span>
                  </div>
                </template>
                <template #empty />
              </FileUpload>
            </section>

            <div class="step-actions">
              <Button type="button" label="Wstecz" severity="secondary" outlined @click="activateCallback(4)" />
              <Button type="button" label="Dalej" @click="activateCallback(6)" />
            </div>
          </div>
        </StepPanel>

        <StepPanel v-slot="{ activateCallback }" :value="6">
          <div class="step-panel">
            <div class="step-heading">
              <FileArchive :size="18" />
              <div>
                <h3>Pliki produktu</h3>
                <p>DXF oraz pliki pomocnicze do produkcji.</p>
              </div>
            </div>

            <div v-if="isEditMode && product" class="file-grid">
              <section class="file-box">
                <h4>Pliki DXF</h4>
                <FileUpload
                  ref="dxfUpload"
                  class="product-file-upload"
                  custom-upload
                  multiple
                  accept=".dxf"
                  :show-upload-button="false"
                  :show-cancel-button="false"
                  @select="selectDxfFiles"
                  @remove="removeDxfFile"
                  @clear="dxfFiles = []"
                >
                  <template #header="{ chooseCallback }">
                    <div class="file-picker">
                      <Button
                        type="button"
                        label="Dodaj DXF"
                        severity="secondary"
                        outlined
                        :disabled="managingAsset"
                        @click="chooseCallback"
                      />
                      <span>{{ getFilePickerLabel(dxfFiles.length) }}</span>
                    </div>
                  </template>

                  <template #content="{ files, removeFileCallback }">
                    <ul v-if="files.length" class="selected-files">
                      <li v-for="(file, index) in files" :key="`${file.name}-${index}`">
                        <span>
                          <strong>{{ file.name }}</strong>
                          <small><b>Do zapisu</b> {{ formatFileSize(file) }}</small>
                        </span>
                        <button
                          type="button"
                          aria-label="Usuń wybrany DXF"
                          title="Usuń wybrany DXF"
                          @click="removeSelectedFile(removeFileCallback, index)"
                        >
                          <Trash2 :size="15" />
                        </button>
                      </li>
                    </ul>
                  </template>
                  <template #empty />
                </FileUpload>

                <ul v-if="product.dxfFiles.length" class="selected-files">
                  <li v-for="file in product.dxfFiles" :key="file.id">
                    <span>
                      <strong>{{ getStoredFileName(file) }}</strong>
                      <small>{{ file.filePath }}</small>
                    </span>
                    <button
                      type="button"
                      aria-label="Usuń DXF"
                      title="Usuń DXF"
                      :disabled="managingAsset"
                      @click="emit('deleteDxfFile', file.id)"
                    >
                      <Trash2 :size="15" />
                    </button>
                  </li>
                </ul>
                <p v-else class="empty-files">Brak plików DXF.</p>
              </section>

              <section class="file-box">
                <h4>Instrukcje wytwarzania</h4>
                <FileUpload
                  ref="manufacturingUpload"
                  class="product-file-upload"
                  custom-upload
                  multiple
                  :show-upload-button="false"
                  :show-cancel-button="false"
                  @select="selectManufacturingFiles"
                  @remove="removeManufacturingFile"
                  @clear="manufacturingFiles = []"
                >
                  <template #header="{ chooseCallback }">
                    <div class="file-picker">
                      <Button
                        type="button"
                        label="Dodaj pliki"
                        severity="secondary"
                        outlined
                        :disabled="managingAsset"
                        @click="chooseCallback"
                      />
                      <span>{{ getFilePickerLabel(manufacturingFiles.length) }}</span>
                    </div>
                  </template>

                  <template #content="{ files, removeFileCallback }">
                    <ul v-if="files.length" class="selected-files">
                      <li v-for="(file, index) in files" :key="`${file.name}-${index}`">
                        <span>
                          <strong>{{ file.name }}</strong>
                          <small><b>Do zapisu</b> {{ formatFileSize(file) }}</small>
                        </span>
                        <button
                          type="button"
                          aria-label="Usuń wybrany plik produkcyjny"
                          title="Usuń wybrany plik produkcyjny"
                          @click="removeSelectedFile(removeFileCallback, index)"
                        >
                          <Trash2 :size="15" />
                        </button>
                      </li>
                    </ul>
                  </template>
                  <template #empty />
                </FileUpload>

                <ul v-if="product.manufacturingFiles.length" class="selected-files">
                  <li v-for="file in product.manufacturingFiles" :key="file.id">
                    <span>
                      <strong>{{ getStoredFileName(file) }}</strong>
                      <small>{{ file.filePath }}</small>
                    </span>
                    <button
                      type="button"
                      aria-label="Usuń plik wytwarzania"
                      title="Usuń plik wytwarzania"
                      :disabled="managingAsset"
                      @click="emit('deleteManufacturingFile', file.id)"
                    >
                      <Trash2 :size="15" />
                    </button>
                  </li>
                </ul>
                <p v-else class="empty-files">Brak plików wytwarzania.</p>
              </section>
            </div>

            <div v-else class="file-grid">
              <section class="file-box">
                <h4>Pliki DXF</h4>
                <FileUpload
                  ref="dxfUpload"
                  class="product-file-upload"
                  custom-upload
                  multiple
                  accept=".dxf"
                  :show-upload-button="false"
                  :show-cancel-button="false"
                  @select="selectDxfFiles"
                  @remove="removeDxfFile"
                  @clear="dxfFiles = []"
                >
                  <template #header="{ chooseCallback }">
                    <div class="file-picker">
                      <Button
                        type="button"
                        label="Wybierz DXF"
                        severity="secondary"
                        outlined
                        @click="chooseCallback"
                      />
                      <span>{{ getFilePickerLabel(dxfFiles.length) }}</span>
                    </div>
                  </template>

                  <template #content="{ files, removeFileCallback }">
                    <ul v-if="files.length" class="selected-files">
                      <li v-for="(file, index) in files" :key="`${file.name}-${index}`">
                        <span>
                          <strong>{{ file.name }}</strong>
                          <small>{{ formatFileSize(file) }}</small>
                        </span>
                        <button
                          type="button"
                          aria-label="Usuń DXF"
                          title="Usuń DXF"
                          @click="removeSelectedFile(removeFileCallback, index)"
                        >
                          <Trash2 :size="15" />
                        </button>
                      </li>
                    </ul>
                  </template>

                  <template #empty />
                </FileUpload>
              </section>

              <section class="file-box">
                <h4>Instrukcje wytwarzania</h4>
                <FileUpload
                  ref="manufacturingUpload"
                  class="product-file-upload"
                  custom-upload
                  multiple
                  :show-upload-button="false"
                  :show-cancel-button="false"
                  @select="selectManufacturingFiles"
                  @remove="removeManufacturingFile"
                  @clear="manufacturingFiles = []"
                >
                  <template #header="{ chooseCallback }">
                    <div class="file-picker">
                      <Button
                        type="button"
                        label="Wybierz pliki"
                        severity="secondary"
                        outlined
                        @click="chooseCallback"
                      />
                      <span>{{ getFilePickerLabel(manufacturingFiles.length) }}</span>
                    </div>
                  </template>

                  <template #content="{ files, removeFileCallback }">
                    <ul v-if="files.length" class="selected-files">
                      <li v-for="(file, index) in files" :key="`${file.name}-${index}`">
                        <span>
                          <strong>{{ file.name }}</strong>
                          <small>{{ formatFileSize(file) }}</small>
                        </span>
                        <button
                          type="button"
                          aria-label="Usuń plik produkcyjny"
                          title="Usuń plik produkcyjny"
                          @click="removeSelectedFile(removeFileCallback, index)"
                        >
                          <Trash2 :size="15" />
                        </button>
                      </li>
                    </ul>
                  </template>

                  <template #empty />
                </FileUpload>
              </section>
            </div>

            <div class="step-actions">
              <Button type="button" label="Wstecz" severity="secondary" outlined @click="activateCallback(5)" />
              <Button type="button" label="Dalej" @click="activateCallback(7)" />
            </div>
          </div>
        </StepPanel>

        <StepPanel v-slot="{ activateCallback }" :value="7">
          <div class="step-panel">
            <div class="step-heading">
              <UserRound :size="18" />
              <div>
                <h3>Gotowe do zapisu</h3>
                <p>Sprawdź najważniejsze dane przed dodaniem produktu.</p>
              </div>
            </div>

            <dl class="summary-list">
              <div>
                <dt>Produkt</dt>
                <dd>{{ form.model || '-' }}</dd>
              </div>
              <div>
                <dt>SKU</dt>
                <dd>{{ form.skuCode || '-' }}</dd>
              </div>
              <div>
                <dt>Załączniki</dt>
                <dd>{{ dxfFiles.length + manufacturingFiles.length + (imageFile ? 1 : 0) }}</dd>
              </div>
            </dl>

            <figure class="summary-image">
              <figcaption>Zdjęcie produktu</figcaption>
              <div class="summary-image__preview">
                <AppImage
                  class="summary-image__preview-image"
                  :source="summaryImageUrl"
                  :alt="summaryImageTitle"
                  fit="contain"
                >
                  <template #fallback><Image :size="42" /></template>
                </AppImage>
              </div>
            </figure>

            <div class="step-actions">
              <Button type="button" label="Wstecz" severity="secondary" outlined @click="activateCallback(6)" />
              <Button
                type="button"
                :label="submitLabel"
                :loading="saving"
                :disabled="!canSaveProduct"
                @click="saveProduct"
              />
            </div>
          </div>
        </StepPanel>
      </StepPanels>
    </Stepper>

  </Dialog>-->
  <Dialog
    :visible="visible"
    modal
    class="product-stepper-dialog"
    :header="dialogHeader"
    :style="{ width: '100vw', height: '100vh', maxHeight: '100vh', borderRadius: '0' }"
    @update:visible="emit('update:visible', $event)"
  >
    <Stepper v-model:value="stepper.activeStep" linear class="product-stepper"
      ><StepList
        ><Step :value="1"><PackageCheck :size="15" /> Dane</Step
        ><Step :value="2" :disabled="!stepper.canContinueFromBasics"
          ><Archive :size="15" /> Magazyn</Step
        ><Step :value="3" :disabled="!stepper.canContinueFromBasics"
          ><Boxes :size="15" /> Jednostki</Step
        ><Step :value="4" :disabled="!stepper.canContinueFromBasics"
          ><Boxes :size="15" /> Elementy</Step
        ><Step :value="5" :disabled="!stepper.canContinueFromBasics"
          ><Image :size="15" /> Zdjęcie</Step
        ><Step :value="6" :disabled="!stepper.canContinueFromBasics"
          ><FileArchive :size="15" /> Pliki</Step
        ><Step :value="7" :disabled="!stepper.canContinueFromBasics"
          ><PackageCheck :size="15" /> Podsumowanie</Step
        ></StepList
      ><StepPanels>
        <StepPanel v-slot="{ activateCallback }" :value="1"
          ><ProductStepperBasicStep
            :form="stepper.form"
            :departments="departments"
            :assignees="assignees"
            :can-continue="stepper.canContinueFromBasics"
            @close="emit('update:visible', false)"
            @next="activateCallback(2)"
        /></StepPanel>
        <StepPanel v-slot="{ activateCallback }" :value="2"
          ><ProductStepperWarehouseStep
            :form="stepper.form"
            :assignees="assignees"
            @back="activateCallback(1)"
            @next="activateCallback(3)"
        /></StepPanel>
        <StepPanel v-slot="{ activateCallback }" :value="3"
          ><ProductStepperContainersStep
            :containers="containers"
            :quantities="stepper.containerQuantities"
            @back="activateCallback(2)"
            @next="activateCallback(4)"
        /></StepPanel>
        <StepPanel v-slot="{ activateCallback }" :value="4"
          ><ProductStepperProductionElementsStep
            :elements="stepper.productionElements"
            :managing-asset="managingAsset"
            @add="
              stepper.productionElements.push({
                name: '',
                warehousePosition: null,
                currentStock: null,
                quantityPerProduct: 1,
                dxfFile: null,
                dxfFilePath: null,
              })
            "
            @remove="stepper.productionElements.splice($event, 1)"
            @select-file="
              stepper.productionElements[$event.index].dxfFile = $event.event.files[0] ?? null
            "
            @back="activateCallback(3)"
            @next="activateCallback(5)"
        /></StepPanel>
        <StepPanel v-slot="{ activateCallback }" :value="5"
          ><ProductStepperImageStep
            :product="product"
            :image-file="stepper.imageFile"
            :managing-asset="managingAsset"
            @select="selectImage($event.files[0])"
            @remove="selectImage($event.files[0])"
            @clear="selectImage(undefined)"
            @back="activateCallback(4)"
            @next="activateCallback(6)"
        /></StepPanel>
        <StepPanel v-slot="{ activateCallback }" :value="6"
          ><ProductStepperFilesStep
            :product="product"
            :mode="mode"
            :dxf-files="stepper.dxfFiles"
            :manufacturing-files="stepper.manufacturingFiles"
            :managing-asset="managingAsset"
            @dxf-select="stepper.dxfFiles = [...$event.files]"
            @dxf-remove="stepper.dxfFiles = $event.files"
            @manufacturing-select="stepper.manufacturingFiles = [...$event.files]"
            @manufacturing-remove="stepper.manufacturingFiles = $event.files"
            @delete-dxf="emit('deleteDxfFile', $event)"
            @delete-manufacturing="emit('deleteManufacturingFile', $event)"
            @back="activateCallback(5)"
            @next="activateCallback(7)"
        /></StepPanel>
        <StepPanel v-slot="{ activateCallback }" :value="7"
          ><ProductStepperSummaryStep
            :form="stepper.form"
            :file-count="
              stepper.dxfFiles.length +
              stepper.manufacturingFiles.length +
              (stepper.imageFile ? 1 : 0)
            "
            :image-url="imageUrl"
            :image-title="imageTitle"
            :submit-label="submitLabel"
            :saving="saving"
            :can-save="stepper.canSaveProduct"
            @back="activateCallback(6)"
            @save="save"
        /></StepPanel> </StepPanels
    ></Stepper>
  </Dialog>
</template>

<style>
.product-stepper-dialog :deep(.p-dialog-content) {
  height: calc(100vh - 68px);
  overflow: auto;
}

.product-stepper {
  min-width: 0;
  max-width: 100%;
  display: grid;
  gap: 22px;
  overflow: hidden;
}

.product-stepper :deep(.p-steplist) {
  gap: 10px;
  padding: 0 0 16px;
  border-bottom: 1px solid var(--app-border);
}

.product-stepper :deep(.p-steppanels) {
  padding: 20px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  background: var(--color-white);
}

.product-stepper :deep(.p-step-header) {
  gap: 8px;
}

.step-panel {
  min-width: 0;
  min-height: calc(100vh - 230px);
  display: flex;
  flex-direction: column;
  gap: 22px;
}

.step-heading {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  color: var(--app-text-heading);
}

.step-heading svg {
  margin-top: 3px;
  color: var(--app-primary);
}

.step-heading h3,
.file-box h4 {
  margin: 0;
  color: var(--app-text-heading);
  font-size: 1rem;
}

.step-heading p {
  margin: 4px 0 0;
  color: #69778d;
  font-size: 0.9rem;
}

.product-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.product-form-grid--four {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.product-form-grid label {
  display: grid;
  gap: 7px;
  min-width: 0;
  color: var(--app-text-muted);
  font-size: 0.82rem;
  font-weight: 700;
}

.product-form-grid__wide {
  grid-column: 1 / -1;
}

.product-form-grid :deep(.p-inputtext),
.product-form-grid :deep(.p-select),
.product-form-grid :deep(.p-inputnumber) {
  width: 100%;
}

.file-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.production-elements-list {
  display: grid;
  gap: 14px;
}

.production-element-card {
  display: grid;
  gap: 16px;
  padding: 16px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  background: var(--app-bg);
}

.production-element-card__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  color: var(--app-text-heading);
}

.production-element-file {
  min-width: 0;
}

.production-element-file + small {
  color: #69778d;
  font-size: 0.76rem;
  font-weight: 600;
}

.container-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.container-list__item {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 180px;
  align-items: center;
  gap: 14px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  padding: 12px 14px;
  background: var(--app-bg);
  color: #314057;
  font-size: 0.9rem;
  font-weight: 750;
}

.container-list__item :deep(.p-inputnumber),
.container-list__item :deep(.p-inputnumber-input) {
  width: 100%;
}

.empty-containers {
  margin: 0;
  color: var(--app-text-muted);
  font-size: 0.88rem;
}

.product-image-upload {
  min-width: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: center;
  gap: 14px;
  border: 1px dashed #cdd7e6;
  border-radius: var(--app-radius-md);
  padding: 14px;
  background: var(--app-bg);
}

.product-image-upload__control {
  min-width: 0;
}

.product-image-upload__control :deep(.p-fileupload-header),
.product-image-upload__control :deep(.p-fileupload-content) {
  min-width: 0;
  padding: 0;
  border: 0;
  background: transparent;
}

.product-image-upload__control :deep(.p-fileupload-file-list),
.product-image-upload__control :deep(.p-fileupload-file) {
  min-width: 0;
}

.product-image-upload__control :deep(.p-fileupload-content) {
  overflow: hidden;
}

.product-image-upload__control :deep(.p-fileupload-file) {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto auto;
  gap: 10px;
  padding: 10px;
  border: 1px solid #dce4ef;
  border-radius: var(--app-radius-sm);
  background: var(--color-white);
}

.product-image-upload__control :deep(.p-fileupload-file-info),
.product-image-upload__control :deep(.p-fileupload-file-name),
.product-image-upload__control :deep(.p-fileupload-file-size) {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.product-image-upload__control :deep(.p-fileupload-file-thumbnail) {
  width: 42px;
  height: 42px;
  object-fit: contain;
  border-radius: var(--app-radius-sm);
  background: #eef3f8;
}

.product-image-upload__control :deep(.p-fileupload-file-badge) {
  white-space: nowrap;
}

.product-image-upload__picker {
  min-width: 0;
  min-height: 40px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.product-image-upload__picker :deep(.p-button) {
  flex: 0 0 auto;
  white-space: nowrap;
}

.product-image-upload__picker :deep(.p-button-label) {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.product-image-upload__picker span {
  min-width: 0;
  flex: 1 1 auto;
  overflow: hidden;
  color: var(--app-default-entity-color);
  font-size: 0.82rem;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.product-image-upload__picker > button:not(.p-button) {
  width: 30px;
  height: 30px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: var(--app-radius-sm);
  background: transparent;
  color: #95a3b8;
  cursor: pointer;
}

.product-image-upload__picker > button:not(.p-button):hover {
  background: var(--color-danger-50);
  color: var(--app-danger);
}

.file-box {
  min-width: 0;
  min-height: 170px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  border: 1px dashed #cdd7e6;
  border-radius: var(--app-radius-md);
  padding: 16px;
  background: var(--app-bg);
}

.product-file-upload :deep(.p-fileupload-header),
.product-file-upload :deep(.p-fileupload-content) {
  min-width: 0;
  padding: 0;
  border: 0;
  background: transparent;
}

.product-file-upload {
  min-width: 0;
  max-width: 100%;
}

.product-file-upload :deep(.p-fileupload-file-list),
.product-file-upload :deep(.p-fileupload-file) {
  min-width: 0;
}

.product-file-upload :deep(.p-fileupload-header) {
  display: block;
}

.product-file-upload :deep(.p-fileupload-content) {
  margin-top: 0;
  overflow: hidden;
}

.product-file-upload :deep(.p-fileupload-file) {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto auto;
  gap: 10px;
  padding: 10px;
  border: 1px solid #dce4ef;
  border-radius: var(--app-radius-sm);
  background: var(--color-white);
}

.product-file-upload :deep(.p-fileupload-file-info),
.product-file-upload :deep(.p-fileupload-file-name),
.product-file-upload :deep(.p-fileupload-file-size) {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.product-file-upload :deep(.p-fileupload-file-thumbnail) {
  width: 42px;
  height: 42px;
  object-fit: contain;
  border-radius: var(--app-radius-sm);
  background: #eef3f8;
}

.product-file-upload :deep(.p-fileupload-file-badge) {
  white-space: nowrap;
}

.file-picker {
  min-width: 0;
  min-height: 38px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.file-picker :deep(.p-button) {
  flex: 0 0 auto;
  white-space: nowrap;
}

.file-picker :deep(.p-button-label) {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.file-picker span {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  color: var(--app-default-entity-color);
  font-size: 0.82rem;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.file-picker > button:not(.p-button) {
  width: 30px;
  height: 30px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: var(--app-radius-sm);
  background: transparent;
  color: #95a3b8;
  cursor: pointer;
}

.file-picker > button:not(.p-button):hover {
  background: var(--color-danger-50);
  color: var(--app-danger);
}

.selected-files {
  min-width: 0;
  display: grid;
  gap: 7px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.selected-files li {
  min-width: 0;
  min-height: 38px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 30px;
  align-items: center;
  gap: 8px;
  border: 1px solid #dce4ef;
  border-radius: var(--app-radius-sm);
  padding: 6px 6px 6px 10px;
  background: var(--color-white);
}

.selected-files span {
  min-width: 0;
  display: grid;
  gap: 2px;
}

.selected-files strong,
.selected-files small {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.selected-files strong {
  color: #314057;
  font-size: 0.82rem;
}

.selected-files small {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--app-text-muted);
  font-size: 0.74rem;
  font-weight: 700;
}

.selected-files small b {
  flex: 0 0 auto;
  border-radius: 999px;
  padding: 2px 7px;
  background: #ecfdf3;
  color: #15803d;
  font-size: 0.7rem;
  line-height: 1.25;
}

.selected-files button {
  width: 30px;
  height: 30px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: var(--app-radius-sm);
  background: transparent;
  color: #95a3b8;
  cursor: pointer;
}

.selected-files button:hover {
  background: var(--color-danger-50);
  color: var(--app-danger);
}

.selected-files button:disabled {
  cursor: wait;
  opacity: var(--app-opacity-disabled);
}

.empty-files {
  margin: 0;
  color: var(--app-text-muted);
  font-size: 0.82rem;
  font-weight: 700;
}

.summary-list {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin: 0;
}

.summary-list div {
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  padding: 14px;
  background: var(--app-bg);
}

.summary-list dt {
  color: var(--app-text-muted);
  font-size: 0.76rem;
  font-weight: 700;
}

.summary-list dd {
  margin: 6px 0 0;
  color: var(--app-text-heading);
  font-weight: 800;
}

.summary-image {
  display: grid;
  gap: 10px;
  margin: 0;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  padding: 14px;
  background: var(--app-bg);
}

.summary-image figcaption {
  color: var(--app-text-muted);
  font-size: 0.76rem;
  font-weight: 700;
}

.summary-image__preview {
  min-height: 240px;
  display: grid;
  place-items: center;
  overflow: hidden;
  border-radius: var(--app-radius-sm);
  background: #eef3f8;
  color: #8a99ae;
}

.summary-image__preview-image {
  width: 100%;
  height: 100%;
  max-height: 440px;
}

.step-actions {
  position: sticky;
  bottom: -20px;
  z-index: 2;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin: auto -20px -20px;
  padding: 14px 20px;
  border-top: 1px solid var(--app-border);
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 -8px 18px rgba(23, 32, 51, 0.05);
}

.step-actions__spacer {
  flex: 1;
}

@media (max-width: 860px) {
  .product-form-grid,
  .product-form-grid--four,
  .file-grid,
  .container-list,
  .product-image-upload,
  .summary-list {
    grid-template-columns: 1fr;
  }

  .container-list__item {
    grid-template-columns: 1fr;
  }
}
</style>
