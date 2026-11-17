<script setup lang="ts">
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
const {
  activeStep,
  imageFile,
  imagePreviewObjectUrl,
  dxfFiles,
  manufacturingFiles,
  productionElements,
  containerQuantities,
  form,
  canContinueFromBasics,
  canSaveProduct,
} = stepper
const dialogHeader = computed(() => (props.mode === 'edit' ? 'Edytuj produkt' : 'Nowy produkt'))
const submitLabel = computed(() => (props.mode === 'edit' ? 'Zapisz produkt' : 'Dodaj produkt'))
const imageUrl = computed(
  () =>
    imagePreviewObjectUrl.value ||
    resolveBackendAssetUrl(props.product?.imagePath || props.product?.thumbnailPath) ||
    null,
)
const imageTitle = computed(
  () => imageFile.value?.name || props.product?.model || 'Zdjęcie produktu',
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
  imageFile.value = file ?? null
  imagePreviewObjectUrl.value = file ? URL.createObjectURL(file) : null
}

function selectProductionElementDxfFile(index: number, file: File | undefined): void {
  const productionElement = productionElements.value[index]

  if (!productionElement) return

  productionElement.dxfFile = file ?? null
}

function save(): void {
  if (!canSaveProduct.value || props.saving) return
  const payload = stepper.payload(props.containers)
  if (payload) emit('save', payload)
}
</script>

<template>
  <Dialog
    :visible="visible"
    modal
    class="product-stepper-dialog"
    :header="dialogHeader"
    :style="{ width: '100vw', height: '100vh', maxHeight: '100vh', borderRadius: '0' }"
    @update:visible="emit('update:visible', $event)"
  >
    <Stepper v-model:value="activeStep" linear class="product-stepper"
      ><StepList
        ><Step :value="1"><PackageCheck :size="15" /> Dane</Step
        ><Step :value="2" :disabled="!canContinueFromBasics"
          ><Archive :size="15" /> Magazyn</Step
        ><Step :value="3" :disabled="!canContinueFromBasics"
          ><Boxes :size="15" /> Jednostki</Step
        ><Step :value="4" :disabled="!canContinueFromBasics"
          ><Boxes :size="15" /> Elementy</Step
        ><Step :value="5" :disabled="!canContinueFromBasics"
          ><Image :size="15" /> Zdjęcie</Step
        ><Step :value="6" :disabled="!canContinueFromBasics"
          ><FileArchive :size="15" /> Pliki</Step
        ><Step :value="7" :disabled="!canContinueFromBasics"
          ><PackageCheck :size="15" /> Podsumowanie</Step
        ></StepList
      ><StepPanels>
        <StepPanel v-slot="{ activateCallback }" :value="1"
          ><ProductStepperBasicStep
            :form="form"
            :departments="departments"
            :assignees="assignees"
            :can-continue="canContinueFromBasics"
            @close="emit('update:visible', false)"
            @next="activateCallback(2)"
        /></StepPanel>
        <StepPanel v-slot="{ activateCallback }" :value="2"
          ><ProductStepperWarehouseStep
            :form="form"
            :current-stock="product?.currentStock ?? null"
            :assignees="assignees"
            @back="activateCallback(1)"
            @next="activateCallback(3)"
        /></StepPanel>
        <StepPanel v-slot="{ activateCallback }" :value="3"
          ><ProductStepperContainersStep
            :containers="containers"
            :quantities="containerQuantities"
            @back="activateCallback(2)"
            @next="activateCallback(4)"
        /></StepPanel>
        <StepPanel v-slot="{ activateCallback }" :value="4"
          ><ProductStepperProductionElementsStep
            :elements="productionElements"
            :managing-asset="managingAsset"
            @add="
              productionElements.push({
                name: '',
                warehousePosition: null,
                currentStock: null,
                quantityPerProduct: 1,
                dxfFile: null,
                dxfFilePath: null,
              })
            "
            @remove="productionElements.splice($event, 1)"
            @select-file="selectProductionElementDxfFile($event.index, $event.event.files[0])"
            @back="activateCallback(3)"
            @next="activateCallback(5)"
        /></StepPanel>
        <StepPanel v-slot="{ activateCallback }" :value="5"
          ><ProductStepperImageStep
            :product="product"
            :image-file="imageFile"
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
            :dxf-files="dxfFiles"
            :manufacturing-files="manufacturingFiles"
            :managing-asset="managingAsset"
            @dxf-select="dxfFiles = [...$event.files]"
            @dxf-remove="dxfFiles = $event.files"
            @manufacturing-select="manufacturingFiles = [...$event.files]"
            @manufacturing-remove="manufacturingFiles = $event.files"
            @delete-dxf="emit('deleteDxfFile', $event)"
            @delete-manufacturing="emit('deleteManufacturingFile', $event)"
            @back="activateCallback(5)"
            @next="activateCallback(7)"
        /></StepPanel>
        <StepPanel v-slot="{ activateCallback }" :value="7"
          ><ProductStepperSummaryStep
            :form="form"
            :file-count="
              dxfFiles.length +
              manufacturingFiles.length +
              (imageFile ? 1 : 0)
            "
            :image-url="imageUrl"
            :image-title="imageTitle"
            :submit-label="submitLabel"
            :saving="saving"
            :can-save="canSaveProduct"
            @back="activateCallback(6)"
            @save="save"
        /></StepPanel> </StepPanels
    ></Stepper>
  </Dialog>
</template>

<style>
.product-stepper-dialog .p-dialog-content {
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

.product-stepper .p-steplist {
  gap: 10px;
  padding: 0 0 16px;
  border-bottom: 1px solid var(--app-border);
}

.product-stepper .p-steppanels {
  padding: 20px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  background: var(--app-surface);
}

.product-stepper .p-step-header {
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
  color: var(--app-text-muted);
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

.product-form-grid .p-inputtext,
.product-form-grid .p-select,
.product-form-grid .p-inputnumber {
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
  color: var(--app-text-muted);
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

.container-list__item .p-inputnumber,
.container-list__item .p-inputnumber-input {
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
  border: 1px dashed var(--app-border-strong);
  border-radius: var(--app-radius-md);
  padding: 14px;
  background: var(--app-bg);
}

.product-image-upload__control {
  min-width: 0;
}

.product-image-upload__control .p-fileupload-header,
.product-image-upload__control .p-fileupload-content {
  min-width: 0;
  padding: 0;
  border: 0;
  background: transparent;
}

.product-image-upload__control .p-fileupload-file-list,
.product-image-upload__control .p-fileupload-file {
  min-width: 0;
}

.product-image-upload__control .p-fileupload-content {
  overflow: hidden;
}

.product-image-upload__control .p-fileupload-file {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto auto;
  gap: 10px;
  padding: 10px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-sm);
  background: var(--app-surface);
}

.product-image-upload__control .p-fileupload-file-info,
.product-image-upload__control .p-fileupload-file-name,
.product-image-upload__control .p-fileupload-file-size {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.product-image-upload__control .p-fileupload-file-thumbnail {
  width: 42px;
  height: 42px;
  object-fit: contain;
  border-radius: var(--app-radius-sm);
  background: var(--app-surface-muted);
}

.product-image-upload__control .p-fileupload-file-badge {
  white-space: nowrap;
}

.product-image-upload__picker {
  min-width: 0;
  min-height: 40px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.product-image-upload__picker .p-button {
  flex: 0 0 auto;
  white-space: nowrap;
}

.product-image-upload__picker .p-button-label {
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
  background: var(--app-danger-bg);
  color: var(--app-danger);
}

.file-box {
  min-width: 0;
  min-height: 170px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  border: 1px dashed var(--app-border-strong);
  border-radius: var(--app-radius-md);
  padding: 16px;
  background: var(--app-bg);
}

.product-file-upload .p-fileupload-header,
.product-file-upload .p-fileupload-content {
  min-width: 0;
  padding: 0;
  border: 0;
  background: transparent;
}

.product-file-upload {
  min-width: 0;
  max-width: 100%;
}

.product-file-upload .p-fileupload-file-list,
.product-file-upload .p-fileupload-file {
  min-width: 0;
}

.product-file-upload .p-fileupload-header {
  display: block;
}

.product-file-upload .p-fileupload-content {
  margin-top: 0;
  overflow: hidden;
}

.product-file-upload .p-fileupload-file {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto auto;
  gap: 10px;
  padding: 10px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-sm);
  background: var(--app-surface);
}

.product-file-upload .p-fileupload-file-info,
.product-file-upload .p-fileupload-file-name,
.product-file-upload .p-fileupload-file-size {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.product-file-upload .p-fileupload-file-thumbnail {
  width: 42px;
  height: 42px;
  object-fit: contain;
  border-radius: var(--app-radius-sm);
  background: var(--app-surface-muted);
}

.product-file-upload .p-fileupload-file-badge {
  white-space: nowrap;
}

.file-picker {
  min-width: 0;
  min-height: 38px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.file-picker .p-button {
  flex: 0 0 auto;
  white-space: nowrap;
}

.file-picker .p-button-label {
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
  background: var(--app-danger-bg);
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
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-sm);
  padding: 6px 6px 6px 10px;
  background: var(--app-surface);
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
  border-radius: var(--app-radius-pill);
  padding: 2px 7px;
  background: var(--app-success-bg);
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
  background: var(--app-danger-bg);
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
  background: var(--app-surface-muted);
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
  background: var(--app-surface);
  box-shadow: 0 -8px 18px color-mix(in srgb, var(--color-neutral-950) 5%, transparent);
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
