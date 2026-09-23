import { computed, nextTick, onMounted, onScopeDispose, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { departmentsApiClient } from '@/api/departments/DepartmentsApiClient'
import { ApiError } from '@/api/errors'
import { lasersApiClient } from '@/api/lasers/LasersApiClient'
import { productsApiClient } from '@/api/products/ProductsApiClient'
import { shortagesApiClient } from '@/api/shortages/ShortagesApiClient'
import { useAppToast } from '@/composables/useAppToast'
import { useAuthStore } from '@/stores/auth.store'
import type { ShortageSourceCode } from '@/constants/shortages/shortages.const'
import type { DepartmentResponse } from '@/types/departments/responses/departments.response.types'
import type { Laser } from '@/types/lasers/responses/lasers.response.types'
import type { Product } from '@/types/products/responses/products.response.types'
import type { ShortageInput, ShortagePatchInput } from '@/types/shortages/requests/shortages.request.types'
import type { Shortage } from '@/types/shortages/responses/shortages.response.types'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'
import { resolveBackendAssetUrl } from '@/utils/resolveBackendAssetUrl'
import { useShortagesAccess } from './useShortagesAccess'
import { useShortagesFilters } from './useShortagesFilters'
import { useShortagesSocket } from '../sockets/useShortagesSocket'

export type ShortageFormState = {
  id: number | null
  departmentSlug: string
  productId: number | null
  skuCode: string
  productName: string
  dimension: string
  quantity: number
  reason: string
  source: ShortageSourceCode | null
  laserId: number | null
  status: string
  imageFile: File | null
}

const emptyForm: ShortageFormState = {
  id: null,
  departmentSlug: '',
  productId: null,
  skuCode: '',
  productName: '',
  dimension: '',
  quantity: 1,
  reason: '',
  source: null,
  laserId: null,
  status: '',
  imageFile: null,
}

export function useShortagesPage() {
  const route = useRoute()
  const router = useRouter()
  const toast = useAppToast()
  const authStore = useAuthStore()

  const departments = ref<DepartmentResponse[]>([])
  const shortages = ref<Shortage[]>([])
  const statuses = ref<StatusResponse[]>([])
  const lasers = ref<Laser[]>([])
  const products = ref<Product[]>([])
  const form = reactive<ShortageFormState>({ ...emptyForm })
  const formVisible = ref(false)
  const formError = ref<string | null>(null)
  const duplicateVisible = ref(false)
  const archiveConfirmVisible = ref(false)
  const shortageToArchive = ref<Shortage | null>(null)
  const imagePreviewVisible = ref(false)
  const imagePreviewUrl = ref<string | null>(null)
  const imagePreviewTitle = ref('')
  const pendingDuplicateInput = ref<ShortageInput | null>(null)
  const isLoadingPage = ref(false)
  const isSaving = ref(false)
  const uploadingDxfShortageId = ref<number | null>(null)
  const highlightedShortageId = ref<number | null>(null)
  let departmentDataRevision = 0
  let highlightTimeout: ReturnType<typeof window.setTimeout> | undefined

  const departmentSlug = computed(() => String(route.params.department ?? ''))
  const productsById = computed(() => new Map(products.value.map((product) => [product.id, product])))
  const {
    accessibleDepartments,
    canEditShortages,
    canUseDepartment,
    currentDepartment,
    requestedDepartmentExists,
  } = useShortagesAccess({ departments, departmentSlug })
  const filters = useShortagesFilters({ shortages, statuses, lasers, productsById })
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
      const [departmentList, statusList, laserList] = await Promise.all([
        departmentsApiClient.getDepartments(true),
        shortagesApiClient.getStatuses(),
        lasersApiClient.getLasers(),
      ])

      departments.value = departmentList
      statuses.value = statusList
      lasers.value = laserList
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
      products.value = []
      return
    }

    const [shortageList, productList] = await Promise.all([
      shortagesApiClient.getShortages({
        departmentSlug: department.slug,
        isArchived: false,
      }),
      productsApiClient.getProducts({
        departmentSlug: department.slug,
      }),
    ])

    if (!isCurrentDepartmentRequest(requestRevision, targetDepartmentSlug)) return

    shortages.value = shortageList
    products.value = productList
    await highlightShortageFromQuery()
  }

  async function highlightShortageFromQuery(): Promise<void> {
    const rawShortageId = route.query.highlithtRow ?? route.query.highlightRow
    const shortageId = Number(rawShortageId)
    if (!Number.isSafeInteger(shortageId) || shortageId <= 0 || !shortages.value.some((shortage) => shortage.id === shortageId)) {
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

  function isCurrentDepartmentRequest(requestRevision: number, targetDepartmentSlug: string): boolean {
    return requestRevision === departmentDataRevision && targetDepartmentSlug === departmentSlug.value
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
      skuCode: shortage.product?.skuCode ?? shortage.skuCode ?? '',
      productName: shortage.product?.model ?? shortage.productName ?? '',
      dimension: shortage.product?.manualDimensions ?? shortage.dimension ?? '',
      quantity: shortage.quantity,
      reason: shortage.reason ?? '',
      source: shortage.source,
      laserId: shortage.laserId,
      status: shortage.status.code,
      imageFile: null,
    })
    formError.value = null
    formVisible.value = true
  }

  async function saveShortage(allowDuplicate = false): Promise<void> {
    formError.value = null
    isSaving.value = true

    try {
      const input = buildShortageInput(allowDuplicate)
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
        savedShortage = await shortagesApiClient.uploadShortageImage(savedShortage.id, form.imageFile)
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
    } catch (error) {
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
    } catch (error) {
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
      products.value = await productsApiClient.getProducts({ departmentSlug: currentDepartment.value?.slug })
      toast.success('DXF zapisany', getShortageLabel(shortage))
    } finally {
      uploadingDxfShortageId.value = null
    }
  }

  function openImage(shortage: Shortage): void {
    const imagePath = shortage.imagePath || shortage.product?.imagePath || shortage.product?.thumbnailPath
    const url = resolveBackendAssetUrl(imagePath)
    if (!url) return

    imagePreviewUrl.value = url
    imagePreviewTitle.value = getShortageLabel(shortage)
    imagePreviewVisible.value = true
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
      skuCode: normalizeText(form.skuCode || product?.skuCode),
      productName: normalizeText(form.productName || product?.model),
      dimension: normalizeText(form.dimension || product?.manualDimensions) ?? null,
      quantity: Number(form.quantity) || 1,
      reason: normalizeText(form.reason) ?? null,
      imagePath: null,
      source: form.source,
      laserId: form.laserId,
      ...(form.status ? { status: form.status } : {}),
      allowDuplicate,
    }
  }

  function buildShortagePatchInput(input: ShortageInput, expectedUpdatedAt?: string): ShortagePatchInput {
    const { allowDuplicate, imagePath, ...patchInput } = input

    void allowDuplicate
    void imagePath

    return { ...patchInput, expectedUpdatedAt }
  }

  function upsertShortage(shortage: Shortage): void {
    const index = shortages.value.findIndex((item) => item.id === shortage.id)
    if (index >= 0) {
      shortages.value[index] = shortage
      return
    }

    shortages.value = [shortage, ...shortages.value]
  }

  function getShortageLabel(shortage: Shortage): string {
    return [
      shortage.product?.skuCode ?? shortage.skuCode,
      shortage.product?.model ?? shortage.productName,
    ].filter(Boolean).join(' - ') || `Brak #${shortage.id}`
  }

  function handleShortageUpdateError(error: unknown, shortageId: number): void {
    if (error instanceof ApiError && error.status === 409) {
      handleShortageConflict(shortageId)
      toast.warning('Brak wymaga odświeżenia', 'Ktoś zmienił go przed Twoim zapisem.')
      return
    }

    toast.error('Nie udało się zapisać braku', error instanceof ApiError ? error.message : undefined)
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
    archiveShortage,
    canEditShortages,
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
    openCreateDialog,
    openEditDialog,
    openImage,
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
