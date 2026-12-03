import { computed, nextTick, onMounted, onScopeDispose, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { machineTypes } from '@/constants/machines/machines.const'
import { departmentsApiClient } from '@/api/departments/DepartmentsApiClient'
import { ApiError } from '@/api/errors'
import { machinesApiClient } from '@/api/machines/MachinesApiClient'
import { productsApiClient } from '@/api/products/ProductsApiClient'
import { shortagesApiClient } from '@/api/shortages/ShortagesApiClient'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import { useImagePreview } from '@/composables/media/useImagePreview'
import { useAuthStore } from '@/stores/auth.store'
import { useTransportPrompt } from '@/components/transports/composables/useTransportPrompt'
import type { ShortageSourceCode } from '@/constants/shortages/shortages.const'
import type { DepartmentResponse } from '@/types/departments/responses/departments.response.types'
import type { Machine } from '@/types/machines/responses/machines.response.types'
import type { Product, ProductAssignee } from '@/types/products/responses/products.response.types'
import type {
  ShortageInput,
  ShortagePatchInput,
} from '@/types/shortages/requests/shortages.request.types'
import type { Shortage } from '@/types/shortages/responses/shortages.response.types'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'
import { useShortagesAccess } from './useShortagesAccess'
import { useShortagesFilters } from './useShortagesFilters'
import { useShortagesSocket } from '../sockets/useShortagesSocket'

export type ShortageFormState = {
  id: number | null
  departmentSlug: string
  productId: number | null
  productName: string
  dimension: string
  quantity: number
  reason: string
  source: ShortageSourceCode | null
  laserId: number | null
  status: string
  assignedToId: number | null
  imageFile: File | null
}

const emptyForm: ShortageFormState = {
  id: null,
  departmentSlug: '',
  productId: null,
  productName: '',
  dimension: '',
  quantity: 1,
  reason: '',
  source: null,
  laserId: null,
  status: '',
  assignedToId: null,
  imageFile: null,
}

export function useShortagesPage() {
  const route = useRoute()
  const router = useRouter()
  const toast = useAppToast()
  const authStore = useAuthStore()
  const transportPrompt = useTransportPrompt()

  const departments = ref<DepartmentResponse[]>([])
  const shortages = ref<Shortage[]>([])
  const statuses = ref<StatusResponse[]>([])
  const lasers = ref<Machine[]>([])
  const products = ref<Product[]>([])
  const assignees = ref<ProductAssignee[]>([])
  const form = reactive<ShortageFormState>({ ...emptyForm })
  const formVisible = ref(false)
  const formError = ref<string | null>(null)
  const duplicateVisible = ref(false)
  const manualShortageBlockedVisible = ref(false)
  const archiveConfirmVisible = ref(false)
  const shortageToArchive = ref<Shortage | null>(null)
  const { imagePreviewTitle, imagePreviewUrl, imagePreviewVisible, openImagePreview } =
    useImagePreview()
  const pendingDuplicateInput = ref<ShortageInput | null>(null)
  const isLoadingPage = ref(false)
  const isSaving = ref(false)
  const uploadingDxfShortageId = ref<number | null>(null)
  const highlightedShortageId = ref<number | null>(null)
  let departmentDataRevision = 0
  let highlightTimeout: ReturnType<typeof window.setTimeout> | undefined

  const departmentSlug = computed(() => String(route.params.department ?? ''))
  const productsById = computed(
    () => new Map(products.value.map((product) => [product.id, product])),
  )
  const {
    accessibleDepartments,
    canEditShortages,
    canUseDepartment,
    currentDepartment,
    requestedDepartmentExists,
  } = useShortagesAccess({ departments, departmentSlug })
  const filters = useShortagesFilters({
    shortages,
    statuses,
    lasers,
    productsById,
    departmentSlug,
    userId: computed(() => authStore.user?.id),
  })
  const isPageLoadingVisible = computed(() => isLoadingPage.value && shortages.value.length === 0)
  const { handleShortageConflict, lockedShortageIds } = useShortagesSocket({
    departmentSlug,
    refresh: loadDepartmentData,
  })

  onMounted(loadPageData)

  watch(departmentSlug, async (slug) => {
    await loadDepartmentData(slug)
  })

  watch(
    () => route.query.highlithtRow ?? route.query.highlightRow,
    () => {
      void highlightShortageFromQuery()
    },
  )

  onScopeDispose(() => {
    if (highlightTimeout) window.clearTimeout(highlightTimeout)
  })

  async function loadPageData(): Promise<void> {
    isLoadingPage.value = true

    try {
      const [departmentList, statusList, laserList, productList, assigneeList] = await Promise.all([
        departmentsApiClient.getDepartments(true),
        shortagesApiClient.getStatuses(),
        machinesApiClient.getMachines({ type: machineTypes.LASER }),
        productsApiClient.getProducts(),
        productsApiClient.getAssignees(),
      ])

      departments.value = departmentList
      statuses.value = statusList
      lasers.value = laserList
      products.value = productList
      assignees.value = assigneeList
      await loadDepartmentData(departmentSlug.value)
    } finally {
      isLoadingPage.value = false
    }
  }

  async function loadDepartmentData(targetDepartmentSlug = departmentSlug.value): Promise<void> {
    const requestRevision = ++departmentDataRevision
    const department = currentDepartment.value

    if (!department) {
      if (!isCurrentDepartmentRequest(requestRevision, targetDepartmentSlug)) return

      shortages.value = []
      return
    }

    const shortageList = await shortagesApiClient.getShortages({
      departmentSlug: department.slug,
      isArchived: false,
    })

    if (!isCurrentDepartmentRequest(requestRevision, targetDepartmentSlug)) return

    shortages.value = shortageList
    await highlightShortageFromQuery()
  }

  async function highlightShortageFromQuery(): Promise<void> {
    const rawShortageId = route.query.highlithtRow ?? route.query.highlightRow
    const shortageId = Number(rawShortageId)
    if (
      !Number.isSafeInteger(shortageId) ||
      shortageId <= 0 ||
      !shortages.value.some((shortage) => shortage.id === shortageId)
    ) {
      highlightedShortageId.value = null
      return
    }

    filters.clearFilters()
    highlightedShortageId.value = shortageId
    await nextTick()

    window.requestAnimationFrame(() => {
      document.querySelector('.shortages-table__highlighted-row')?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      })
    })

    if (highlightTimeout) window.clearTimeout(highlightTimeout)
    highlightTimeout = window.setTimeout(() => {
      highlightedShortageId.value = null
      highlightTimeout = undefined
    }, 2_000)
  }

  function isCurrentDepartmentRequest(
    requestRevision: number,
    targetDepartmentSlug: string,
  ): boolean {
    return (
      requestRevision === departmentDataRevision && targetDepartmentSlug === departmentSlug.value
    )
  }

  function openCreateDialog(): void {
    Object.assign(form, {
      ...emptyForm,
      departmentSlug: currentDepartment.value?.slug ?? departmentSlug.value,
      status: statuses.value.find((status) => status.isDefault)?.code ?? '',
      imageFile: null,
    })
    formError.value = null
    formVisible.value = true
  }

  function openEditDialog(shortage: Shortage): void {
    Object.assign(form, {
      id: shortage.id,
      departmentSlug: shortage.department.slug,
      productId: shortage.productId,
      productName: shortage.product?.model ?? shortage.productName ?? '',
      dimension: shortage.product?.manualDimensions ?? shortage.dimension ?? '',
      quantity: shortage.quantity,
      reason: shortage.reason ?? '',
      source: shortage.source,
      laserId: shortage.laserId,
      status: shortage.status.code,
      assignedToId: shortage.assignedTo?.id ?? shortage.product?.assignedToId ?? null,
      imageFile: null,
    })
    formError.value = null
    formVisible.value = true
  }

  async function saveShortage(allowDuplicate = false): Promise<void> {
    if (isManualShortageBlockedByPrinting()) {
      manualShortageBlockedVisible.value = true
      return
    }

    formError.value = null
    isSaving.value = true

    try {
      const input = buildShortageInput(allowDuplicate)
      const previousStatus =
        shortages.value.find((shortage) => shortage.id === form.id)?.status ?? null
      let savedShortage = form.id
        ? await shortagesApiClient.patchShortage(
            form.id,
            buildShortagePatchInput(
              input,
              shortages.value.find((shortage) => shortage.id === form.id)?.updatedAt,
            ),
          )
        : await shortagesApiClient.createShortage(input)

      if (form.imageFile && !form.productId) {
        savedShortage = await shortagesApiClient.uploadShortageImage(
          savedShortage.id,
          form.imageFile,
        )
      }

      upsertShortage(savedShortage)
      formVisible.value = false
      pendingDuplicateInput.value = null
      duplicateVisible.value = false
      if (form.id) {
        showShortageUpdated(savedShortage)
      } else {
        toast.success('Brak został dodany', getShortageLabel(savedShortage))
      }
      transportPrompt.askAfterStatusChange(previousStatus, savedShortage.status)
    } catch (error) {
      if (isManualShortageBlockedByPrintingError(error)) {
        manualShortageBlockedVisible.value = true
        return
      }

      if (!form.id && error instanceof ApiError && error.status === 409) {
        pendingDuplicateInput.value = buildShortageInput(true)
        duplicateVisible.value = true
        return
      }

      if (form.id && error instanceof ApiError && error.status === 409) {
        handleShortageConflict(form.id)
        toast.warning('Brak wymaga odświeżenia', 'Ktoś zmienił go przed Twoim zapisem.')
      }

      formError.value = error instanceof ApiError ? error.message : 'Nie udało się zapisać braku.'
    } finally {
      isSaving.value = false
    }
  }

  async function confirmDuplicate(): Promise<void> {
    if (!pendingDuplicateInput.value) return

    isSaving.value = true

    try {
      const savedShortage = await shortagesApiClient.createShortage(pendingDuplicateInput.value)
      upsertShortage(savedShortage)
      formVisible.value = false
      duplicateVisible.value = false
      pendingDuplicateInput.value = null
      toast.success('Dodano mimo duplikatu', getShortageLabel(savedShortage))
      transportPrompt.askAfterStatusChange(null, savedShortage.status)
    } catch (error) {
      if (isManualShortageBlockedByPrintingError(error)) {
        duplicateVisible.value = false
        manualShortageBlockedVisible.value = true
        return
      }

      formError.value = error instanceof ApiError ? error.message : 'Nie udało się dodać braku.'
    } finally {
      isSaving.value = false
    }
  }

  async function changeStatus(shortage: Shortage, status: string): Promise<void> {
    if (status === shortage.status.code) return

    try {
      const updatedShortage = await shortagesApiClient.patchShortageStatus(
        shortage.id,
        status,
        shortage.updatedAt,
      )
      upsertShortage(updatedShortage)
      showShortageFieldChanged('Status', updatedShortage)
      transportPrompt.askAfterStatusChange(shortage.status, updatedShortage.status)
    } catch (error) {
      handleShortageUpdateError(error, shortage.id)
    }
  }

  async function changeShortageLaser(shortage: Shortage, laserId: number | null): Promise<void> {
    if (shortage.laserId === laserId) return

    try {
      const updatedShortage = await shortagesApiClient.patchShortage(shortage.id, {
        laserId,
        expectedUpdatedAt: shortage.updatedAt,
      })
      upsertShortage(updatedShortage)
      showShortageFieldChanged('Laser', updatedShortage)
    } catch (error) {
      handleShortageUpdateError(error, shortage.id)
    }
  }

  async function changeShortageAssignment(
    shortage: Shortage,
    assignedToId: number | null,
  ): Promise<void> {
    if (!shortage.productId || getShortageAssigneeId(shortage) === assignedToId) return

    try {
      const updatedShortage = await shortagesApiClient.patchShortage(shortage.id, {
        assignedToId,
        expectedUpdatedAt: shortage.updatedAt,
      })
      upsertShortage(updatedShortage)
      showShortageFieldChanged('Osoba odpowiedzialna', updatedShortage)
    } catch (error) {
      handleShortageUpdateError(error, shortage.id)
    }
  }

  async function archiveShortage(shortage: Shortage): Promise<void> {
    shortageToArchive.value = shortage
    archiveConfirmVisible.value = true
  }

  async function confirmArchiveShortage(): Promise<void> {
    if (!shortageToArchive.value) return

    const archivedShortage = await shortagesApiClient.archiveShortage(shortageToArchive.value.id)
    shortages.value = shortages.value.filter((item) => item.id !== archivedShortage.id)
    archiveConfirmVisible.value = false
    shortageToArchive.value = null
    toast.success('Brak przeniesiony do archiwum', getShortageLabel(archivedShortage))
  }

  async function uploadProductDxf(shortage: Shortage): Promise<void> {
    if (!shortage.productId) {
      toast.warning('Brak produktu', 'DXF można przypisać tylko do braku z podpiętym SKU.')
      return
    }

    const file = await pickFile('.dxf')
    if (!file) return

    if (!file.name.toLocaleLowerCase('pl-PL').endsWith('.dxf')) {
      toast.warning('Nieprawidłowy plik', 'Wybierz plik z rozszerzeniem .dxf.')
      return
    }

    uploadingDxfShortageId.value = shortage.id

    try {
      await productsApiClient.addDxfFile(shortage.productId, file)
      products.value = await productsApiClient.getProducts()
      toast.success('DXF zapisany', getShortageLabel(shortage))
    } finally {
      uploadingDxfShortageId.value = null
    }
  }

  async function goToDepartment(slug: string): Promise<void> {
    await router.push({
      name: 'shortages',
      params: { department: slug },
    })
  }

  function buildShortageInput(allowDuplicate = false): ShortageInput {
    const product = form.productId ? productsById.value.get(form.productId) : null

    return {
      departmentSlug: form.departmentSlug || currentDepartment.value?.slug || departmentSlug.value,
      productId: form.id ? form.productId : form.productId || undefined,
      skuCode: product?.skuCode,
      productName: normalizeText(form.productName || product?.model),
      dimension: normalizeText(form.dimension || product?.manualDimensions) ?? null,
      quantity: Number(form.quantity) || 1,
      reason: normalizeText(form.reason) ?? null,
      imagePath: null,
      source: form.source,
      laserId: form.laserId,
      assignedToId:
        product && form.assignedToId !== product.assignedToId ? form.assignedToId : null,
      ...(form.status ? { status: form.status } : {}),
      allowDuplicate,
    }
  }

  function buildShortagePatchInput(
    input: ShortageInput,
    expectedUpdatedAt?: string,
  ): ShortagePatchInput {
    const { allowDuplicate, imagePath, ...patchInput } = input

    void allowDuplicate
    void imagePath

    return { ...patchInput, expectedUpdatedAt }
  }

  function isManualShortageBlockedByPrinting(): boolean {
    if (form.id || form.productId) return false

    const selectedDepartmentSlug =
      form.departmentSlug || currentDepartment.value?.slug || departmentSlug.value
    return departments.value.some(
      (department) =>
        department.slug === selectedDepartmentSlug && department.autoCreatePrintJobForShortage,
    )
  }

  function isManualShortageBlockedByPrintingError(error: unknown): boolean {
    if (!(error instanceof ApiError)) return false

    const details = error.details?.details
    return (
      typeof details === 'object' &&
      details !== null &&
      (details as Record<string, unknown>).reason === 'manual_shortage_printing_enabled'
    )
  }

  function getShortageAssigneeId(shortage: Shortage): number | null {
    return shortage.assignedTo?.id ?? shortage.product?.assignedToId ?? null
  }

  function upsertShortage(shortage: Shortage): void {
    if (shortage.department.slug !== departmentSlug.value) {
      shortages.value = shortages.value.filter((item) => item.id !== shortage.id)
      return
    }

    const index = shortages.value.findIndex((item) => item.id === shortage.id)
    if (index >= 0) {
      shortages.value[index] = shortage
      return
    }

    shortages.value = [shortage, ...shortages.value]
  }

  function getShortageLabel(shortage: Shortage): string {
    return (
      [
        shortage.product?.skuCode ?? shortage.skuCode,
        shortage.product?.model ?? shortage.productName,
      ]
        .filter(Boolean)
        .join(' - ') || `Brak #${shortage.id}`
    )
  }

  function handleShortageUpdateError(error: unknown, shortageId: number): void {
    if (error instanceof ApiError && error.status === 409) {
      handleShortageConflict(shortageId)
      toast.warning('Brak wymaga odświeżenia', 'Ktoś zmienił go przed Twoim zapisem.')
      return
    }

    toast.error(
      'Nie udało się zapisać braku',
      error instanceof ApiError ? error.message : undefined,
    )
  }

  function showShortageUpdated(shortage: Shortage): void {
    toast.success(
      `Zmieniono brak ${getShortageLabel(shortage)}`,
      `Brak ${getShortageLabel(shortage)} został zmieniony.`,
    )
  }

  function showShortageFieldChanged(field: string, shortage: Shortage): void {
    toast.success(
      `Pole „${field}” zostało zmienione`,
      `Brak ${getShortageLabel(shortage)} został zmieniony przez użytkownika ${authStore.user?.username ?? 'nieznany'}.`,
    )
  }

  function normalizeText(value: unknown): string | undefined {
    const text = String(value ?? '').trim()
    return text || undefined
  }

  function pickFile(accept: string): Promise<File | null> {
    return new Promise((resolve) => {
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = accept
      input.onchange = () => resolve(input.files?.[0] ?? null)
      input.click()
    })
  }

  return {
    ...filters,
    accessibleDepartments,
    archiveConfirmVisible,
    assignees,
    archiveShortage,
    canEditShortages,
    changeShortageAssignment,
    changeShortageLaser,
    canUseDepartment,
    changeStatus,
    confirmArchiveShortage,
    confirmDuplicate,
    currentDepartment,
    departmentSlug,
    duplicateVisible,
    form,
    formError,
    formVisible,
    goToDepartment,
    imagePreviewTitle,
    imagePreviewUrl,
    imagePreviewVisible,
    highlightedShortageId,
    isLoadingPage,
    isPageLoadingVisible,
    isSaving,
    lasers,
    loadPageData,
    lockedShortageIds,
    manualShortageBlockedVisible,
    openCreateDialog,
    openEditDialog,
    openImagePreview,
    products,
    productsById,
    requestedDepartmentExists,
    saveShortage,
    shortageToArchive,
    statuses,
    shortages,
    uploadProductDxf,
    uploadingDxfShortageId,
  }
}
