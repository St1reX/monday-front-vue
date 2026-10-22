import { computed, ref } from 'vue'

import type { ProductCreatePayload } from '@/types/products/requests/products.request.types'
import { useAppConfirm } from '@/composables/ui/feedback/useAppConfirm'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import type { ProductPatchRequest } from '@/types/products/requests/products.request.types'
import type { Product } from '@/types/products/responses/products.response.types'

type ProductStepperSubmitPayload = ProductCreatePayload & {
  id?: number | null
}

type UseAdminProductsDialogsOptions = {
  createProduct: (payload: ProductCreatePayload) => Promise<Product>
  updateProduct: (productId: number, payload: ProductPatchRequest) => Promise<Product>
  getProduct: (productId: number) => Promise<Product>
  deleteProduct: (productId: number) => Promise<void>
  deleteProductImage: (productId: number) => Promise<Product>
  setProductImage: (productId: number, file: File) => Promise<Product>
  addDxfFile: (productId: number, file: File) => Promise<void>
  setProductionElementDxfFile: (productId: number, elementId: number, file: File) => Promise<void>
  deleteDxfFile: (productId: number, fileId: number) => Promise<void>
  deleteProductionElementDxfFile: (productId: number, elementId: number) => Promise<void>
  addManufacturingFile: (productId: number, file: File) => Promise<void>
  deleteManufacturingFile: (productId: number, fileId: number) => Promise<void>
  loadProducts: () => Promise<void>
  selectProduct: (product: Product | null) => void
}

export function useAdminProductsDialogs({
  createProduct,
  updateProduct,
  getProduct,
  deleteProduct,
  deleteProductImage,
  setProductImage,
  addDxfFile,
  setProductionElementDxfFile,
  deleteDxfFile,
  deleteProductionElementDxfFile,
  addManufacturingFile,
  deleteManufacturingFile,
  loadProducts,
  selectProduct,
}: UseAdminProductsDialogsOptions) {
  const toast = useAppToast()
  const confirm = useAppConfirm()

  const stepperDialogVisible = ref(false)
  const editedProduct = ref<Product | null>(null)
  const isSaving = ref(false)
  const isManagingAsset = ref(false)

  const stepperMode = computed(() => (editedProduct.value ? 'edit' : 'create'))

  function openCreateDialog(): void {
    editedProduct.value = null
    stepperDialogVisible.value = true
  }

  function openEditDialog(product: Product): void {
    editedProduct.value = product
    selectProduct(product)
    stepperDialogVisible.value = true
  }

  async function saveProduct(payload: ProductStepperSubmitPayload): Promise<void> {
    isSaving.value = true

    try {
      if (editedProduct.value) {
        const productId = editedProduct.value.id

        await updateProduct(productId, toPatchPayload(payload))
        await uploadPendingFiles(productId, payload)

        const savedProduct = await getProduct(productId)
        stepperDialogVisible.value = false
        toast.success('Produkt zapisany', savedProduct.model)
        await loadProducts()
        selectProduct(savedProduct)
        return
      }

      const createdProduct = await createProduct(payload)
      await uploadProductionElementDxfFiles(createdProduct, payload)
      const savedProduct = await getProduct(createdProduct.id)
      stepperDialogVisible.value = false
      toast.success('Produkt dodany', savedProduct.model)
      await loadProducts()
      selectProduct(savedProduct)
    } finally {
      isSaving.value = false
    }
  }

  function confirmDeleteProduct(product: Product): void {
    confirm.require({
      header: 'Usunąć produkt?',
      message: `Czy na pewno chcesz trwale usunąć „${product.model}”?`,
      acceptLabel: 'Usuń',
      accept: async () => {
        await deleteProduct(product.id)
        toast.success('Produkt usunięty', product.model)
        await loadProducts()
      },
    })
  }

  function removeProductImage(): void {
    if (!editedProduct.value || isManagingAsset.value) {
      return
    }

    const product = editedProduct.value

    confirm.require({
      header: 'Usunąć zdjęcie?',
      message: `Czy na pewno chcesz usunąć zdjęcie produktu „${product.model}”?`,
      acceptLabel: 'Usuń',
      accept: async () => {
        if (!editedProduct.value || isManagingAsset.value) {
          return
        }

        isManagingAsset.value = true

        try {
          await deleteProductImage(product.id)
          const refreshedProduct = await refreshEditedProduct(product.id)
          toast.success('Zdjęcie usunięte', refreshedProduct.model)
        } finally {
          isManagingAsset.value = false
        }
      },
    })
  }

  function removeDxfFile(fileId: number): void {
    if (!editedProduct.value || isManagingAsset.value) {
      return
    }

    const product = editedProduct.value
    const fileName =
      product.dxfFiles.find((file) => file.id === fileId)?.originalName ??
      product.dxfFiles.find((file) => file.id === fileId)?.filePath.split('/').pop() ??
      'ten plik DXF'

    confirm.require({
      header: 'Usunąć DXF?',
      message: `Czy na pewno chcesz usunąć „${fileName}”?`,
      acceptLabel: 'Usuń',
      accept: async () => {
        if (!editedProduct.value || isManagingAsset.value) {
          return
        }

        isManagingAsset.value = true

        try {
          await deleteDxfFile(product.id, fileId)
          const refreshedProduct = await refreshEditedProduct(product.id)
          toast.success('Plik DXF usunięty', refreshedProduct.model)
        } finally {
          isManagingAsset.value = false
        }
      },
    })
  }

  function removeProductionElementDxfFile(elementId: number): void {
    if (!editedProduct.value || isManagingAsset.value) {
      return
    }

    const product = editedProduct.value
    const element = product.productionElements.find((candidate) => candidate.id === elementId)
    if (!element?.dxfFilePath) {
      return
    }

    confirm.require({
      header: 'Usunąć DXF elementu?',
      message: `Czy na pewno chcesz usunąć DXF dla elementu „${element.name}”?`,
      acceptLabel: 'Usuń',
      accept: async () => {
        if (!editedProduct.value || isManagingAsset.value) {
          return
        }

        isManagingAsset.value = true

        try {
          await deleteProductionElementDxfFile(product.id, elementId)
          const refreshedProduct = await refreshEditedProduct(product.id)
          toast.success('Plik DXF usunięty', element.name)
        } finally {
          isManagingAsset.value = false
        }
      },
    })
  }

  function removeManufacturingFile(fileId: number): void {
    if (!editedProduct.value || isManagingAsset.value) {
      return
    }

    const product = editedProduct.value
    const fileName =
      product.manufacturingFiles.find((file) => file.id === fileId)?.originalName ??
      product.manufacturingFiles.find((file) => file.id === fileId)?.filePath.split('/').pop() ??
      'ten plik wytwarzania'

    confirm.require({
      header: 'Usunąć plik?',
      message: `Czy na pewno chcesz usunąć „${fileName}”?`,
      acceptLabel: 'Usuń',
      accept: async () => {
        if (!editedProduct.value || isManagingAsset.value) {
          return
        }

        isManagingAsset.value = true

        try {
          await deleteManufacturingFile(product.id, fileId)
          const refreshedProduct = await refreshEditedProduct(product.id)
          toast.success('Plik wytwarzania usunięty', refreshedProduct.model)
        } finally {
          isManagingAsset.value = false
        }
      },
    })
  }

  function toPatchPayload(payload: ProductStepperSubmitPayload): ProductPatchRequest {
    const {
      image: _image,
      dxfFiles: _dxfFiles,
      manufacturingFiles: _manufacturingFiles,
      productionElementDxfFiles: _productionElementDxfFiles,
      ...productPayload
    } = payload

    return productPayload
  }

  async function uploadPendingFiles(productId: number, payload: ProductStepperSubmitPayload): Promise<void> {
    if (payload.image) {
      await setProductImage(productId, payload.image)
    }

    for (const file of payload.dxfFiles ?? []) {
      await addDxfFile(productId, file)
    }

    for (const file of payload.manufacturingFiles ?? []) {
      await addManufacturingFile(productId, file)
    }

    const product = await getProduct(productId)
    await uploadProductionElementDxfFiles(product, payload)
  }

  async function uploadProductionElementDxfFiles(product: Product, payload: ProductStepperSubmitPayload): Promise<void> {
    for (const upload of payload.productionElementDxfFiles ?? []) {
      const element = product.productionElements.find(
        (candidate) => normalizeElementName(candidate.name) === normalizeElementName(upload.name),
      )

      if (element) {
        await setProductionElementDxfFile(product.id, element.id, upload.file)
      }
    }
  }

  function normalizeElementName(name: string): string {
    return name.trim().toLocaleLowerCase('pl')
  }

  async function refreshEditedProduct(productId: number): Promise<Product> {
    const product = await getProduct(productId)

    editedProduct.value = product
    await loadProducts()
    selectProduct(product)

    return product
  }

  return {
    confirmDeleteProduct,
    editedProduct,
    isManagingAsset,
    isSaving,
    openCreateDialog,
    openEditDialog,
    removeDxfFile,
    removeProductionElementDxfFile,
    removeManufacturingFile,
    removeProductImage,
    saveProduct,
    stepperDialogVisible,
    stepperMode,
  }
}
