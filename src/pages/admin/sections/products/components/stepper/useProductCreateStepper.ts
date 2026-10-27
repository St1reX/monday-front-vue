import { computed, nextTick, reactive, ref } from 'vue'

import type { Container, Product } from '@/types/products/responses/products.response.types'
import type {
  ProductContainerRequest,
  ProductProductionElementRequest,
} from '@/types/products/requests/products.request.types'

export type ProductCreateForm = {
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

export type ProductCreateSubmitPayload = Omit<ProductCreateForm, 'departmentId'> & {
  departmentId: number
  image: File | null
  dxfFiles: File[]
  manufacturingFiles: File[]
  productionElements: ProductProductionElementRequest[]
  productionElementDxfFiles: Array<{ name: string; file: File }>
}

export type ProductionElementForm = ProductProductionElementRequest & {
  dxfFile: File | null
  dxfFilePath: string | null
}

export function useProductCreateStepper() {
  const activeStep = ref(1)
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
  const canContinueFromBasics = computed(
    () =>
      Boolean(form.departmentId) && form.skuCode.trim().length > 0 && form.model.trim().length > 0,
  )
  const canSaveProduct = computed(
    () =>
      canContinueFromBasics.value &&
      productionElements.value.every(
        (element) => element.name.trim().length > 0 && element.quantityPerProduct > 0,
      ),
  )

  function revokeImagePreview(): void {
    if (imagePreviewObjectUrl.value) URL.revokeObjectURL(imagePreviewObjectUrl.value)
    imagePreviewObjectUrl.value = null
  }

  function fillForm(
    product: Product | null,
    containers: Container[],
    clearUploads: () => void,
  ): void {
    activeStep.value = 1
    revokeImagePreview()
    imageFile.value = null
    dxfFiles.value = []
    manufacturingFiles.value = []
    productionElements.value = (product?.productionElements ?? []).map((element) => ({
      ...element,
      dxfFile: null,
      dxfFilePath: element.dxfFilePath,
    }))
    Object.keys(containerQuantities).forEach(
      (containerId) => delete containerQuantities[Number(containerId)],
    )
    containers.forEach((container) => {
      containerQuantities[container.id] =
        product?.containers.find((item) => item.containerId === container.id)?.quantity ?? null
    })
    void nextTick(clearUploads)
    Object.assign(form, {
      departmentId: product?.departmentId ?? null,
      skuCode: product?.skuCode ?? '',
      model: product?.model ?? '',
      manualDimensions: product?.manualDimensions ?? '',
      manufacturing: product?.manufacturing ?? '',
      heightCm: product?.heightCm ?? null,
      lengthCm: product?.lengthCm ?? null,
      widthCm: product?.widthCm ?? null,
      warehousePosition: product?.warehousePosition ?? '',
      moq: product?.moq ?? null,
      currentStock: product?.currentStock ?? null,
      minStock: product?.minStock ?? null,
      maxStock: product?.maxStock ?? null,
      weightKg: product?.weightKg ?? null,
      assignedToId: product?.assignedToId ?? null,
      containers: [],
    })
  }

  function payload(containers: Container[]): ProductCreateSubmitPayload | null {
    if (!form.departmentId) return null
    return {
      ...form,
      departmentId: form.departmentId,
      image: imageFile.value,
      dxfFiles: dxfFiles.value,
      manufacturingFiles: manufacturingFiles.value,
      productionElements: productionElements.value.map(
        ({ dxfFile, dxfFilePath, ...element }) => element,
      ),
      productionElementDxfFiles: productionElements.value.flatMap((element) =>
        element.dxfFile ? [{ name: element.name, file: element.dxfFile }] : [],
      ),
      containers: containers.flatMap((container) => {
        const quantity = containerQuantities[container.id]
        return quantity && quantity > 0 ? [{ containerId: container.id, quantity }] : []
      }),
    }
  }

  return {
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
    revokeImagePreview,
    fillForm,
    payload,
  }
}
