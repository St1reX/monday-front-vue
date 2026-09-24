import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import { ApiError } from '@/api/errors'
import { lasersApiClient } from '@/api/lasers/LasersApiClient'
import { productsApiClient } from '@/api/products/ProductsApiClient'
import { useAppToast } from '@/composables/useAppToast'
import { useLoadSpinner } from '@/composables/useLoadSpinner'
import type {
  Laser,
  LaserQueueItem,
  LaserQueueItemSource,
} from '@/types/lasers/responses/lasers.response.types'
import type { LaserOrderGroup } from '@/types/lasers/views/lasers.view.types'
import { resolveBackendAssetUrl } from '@/utils/resolveBackendAssetUrl'

type SourceFilter = LaserQueueItemSource

export function useLaserPage() {
  const router = useRouter()
  const toast = useAppToast()
  const pageLoader = useLoadSpinner()
  const listLoader = useLoadSpinner()

  const lasers = ref<Laser[]>([])
  const orders = ref<LaserQueueItem[]>([])
  const history = ref<LaserQueueItem[]>([])
  const selectedLaserId = ref<number | null>(null)
  const sourceFilter = ref<SourceFilter>('order-item')
  const departmentFilter = ref<string | null>('')
  const orderFilter = ref<string | null>('')
  const search = ref('')
  const imagePreviewVisible = ref(false)
  const imagePreviewUrl = ref<string | null>(null)
  const imagePreviewTitle = ref('')
  const dxfUploadVisible = ref(false)
  const dxfUploadItem = ref<LaserQueueItem | null>(null)
  const dxfUploadError = ref<string | null>(null)
  const isUploadingDxf = ref(false)

  const activeLasers = computed(() => lasers.value.filter((laser) => laser.active))
  const selectedLaser = computed(
    () => activeLasers.value.find((laser) => laser.id === selectedLaserId.value) ?? null,
  )
  const isPageLoadingVisible = computed(() => pageLoader.isVisible.value)
  const isListLoadingVisible = computed(() => listLoader.isVisible.value)
  const queueCount = computed(() => orders.value.length)
  const shortageCount = computed(
    () => orders.value.filter((item) => item.source === 'shortage').length,
  )
  const orderItemCount = computed(
    () => orders.value.filter((item) => item.source === 'order-item').length,
  )
  const ordersForSource = computed(() =>
    orders.value.filter((item) => item.source === sourceFilter.value),
  )
  const departmentOptions = computed(() => {
    const departments = new Map<string, string>()

    orders.value.forEach((item) => {
      departments.set(item.department.slug, item.department.name)
    })

    return [...departments.entries()]
      .sort((first, second) => first[1].localeCompare(second[1], 'pl'))
      .map(([value, label]) => ({ value, label }))
  })
  const orderOptions = computed(() => {
    const groups = new Map<string, string>()

    ordersForSource.value.forEach((item) => {
      groups.set(getGroupKey(item), getGroupLabel(item))
    })

    return [...groups.entries()]
      .sort((first, second) => first[1].localeCompare(second[1], 'pl'))
      .map(([value, label]) => ({ value, label }))
  })
  const filteredOrders = computed(() => {
    const normalizedSearch = normalizeSearch(search.value)

    return ordersForSource.value.filter((item) => {
      if (departmentFilter.value && item.department.slug !== departmentFilter.value) {
        return false
      }

      if (orderFilter.value && getGroupKey(item) !== orderFilter.value) {
        return false
      }

      if (!normalizedSearch) {
        return true
      }

      return normalizeSearch(
        [
          item.product.model,
          item.product.skuCode,
          item.product.manualDimensions,
          item.department.name,
          item.order.name,
          item.warehouseOrder?.orderNumber,
          item.warehouseOrder?.company,
        ]
          .filter(Boolean)
          .join(' '),
      ).includes(normalizedSearch)
    })
  })
  const groupedOrders = computed<LaserOrderGroup[]>(() => {
    const groups = new Map<string, LaserOrderGroup>()

    filteredOrders.value.forEach((item) => {
      const key =
        sourceFilter.value === 'shortage' ? `department:${item.department.slug}` : getGroupKey(item)
      const label = sourceFilter.value === 'shortage' ? item.department.name : getGroupLabel(item)

      if (!groups.has(key)) {
        groups.set(key, {
          key,
          label,
          meta: item.warehouseOrder?.company ?? null,
          dateTo: item.warehouseOrder?.dateTo ?? item.order.dateTo,
          items: [],
        })
      }

      groups.get(key)?.items.push(item)
    })

    return [...groups.values()].sort((first, second) => first.label.localeCompare(second.label, 'pl'))
  })
  const historyToShow = computed(() => history.value.slice(0, 24))
  const sourceOptions = computed<Array<{ value: SourceFilter; label: string; count: number }>>(() => [
    { value: 'order-item', label: 'Zamówienia hurtowe', count: orderItemCount.value },
    { value: 'shortage', label: 'Braki', count: shortageCount.value },
  ])

  watch(selectedLaserId, (laserId) => {
    if (laserId) {
      void loadLaserData(laserId)
    }
  })

  watch(sourceFilter, () => {
    orderFilter.value = ''
  })

  onMounted(() => {
    void loadPageData()
  })

  async function loadPageData(): Promise<void> {
    await pageLoader.run(async () => {
      const laserRows = await lasersApiClient.getLasers()

      lasers.value = laserRows
      selectedLaserId.value = activeLasers.value[0]?.id ?? null
    })
  }

  async function loadLaserData(laserId: number): Promise<void> {
    await listLoader.run(async () => {
      const [orderRows, historyRows] = await Promise.all([
        lasersApiClient.getOrders(laserId),
        lasersApiClient.getHistory(laserId),
      ])

      orders.value = orderRows
      history.value = historyRows
      departmentFilter.value = ''
      orderFilter.value = ''
    })
  }

  async function refreshCurrentLaser(): Promise<void> {
    if (!selectedLaserId.value) {
      return
    }

    await loadLaserData(selectedLaserId.value)
  }

  async function copySku(item: LaserQueueItem): Promise<void> {
    const skuCode = item.product.skuCode

    if (!skuCode) {
      return
    }

    await navigator.clipboard.writeText(skuCode)
    toast.info('SKU skopiowane', skuCode)
  }

  function openImagePreview(item: LaserQueueItem): void {
    const imageUrl = resolveBackendAssetUrl(item.product.imagePath || item.product.thumbnailPath)

    if (!imageUrl) {
      return
    }

    imagePreviewUrl.value = imageUrl
    imagePreviewTitle.value = getProductName(item)
    imagePreviewVisible.value = true
  }

  function openDxfUpload(item: LaserQueueItem): void {
    dxfUploadItem.value = item
    dxfUploadError.value = null
    dxfUploadVisible.value = true
  }

  async function uploadDxf(file: File): Promise<void> {
    dxfUploadError.value = null
    const productId = dxfUploadItem.value?.product.id

    if (!productId) {
      dxfUploadError.value = 'Ta pozycja nie ma podpiętego produktu.'
      return
    }

    if (!file.name.toLocaleLowerCase('pl-PL').endsWith('.dxf')) {
      dxfUploadError.value = 'Można wgrać tylko plik z rozszerzeniem .dxf.'
      return
    }

    isUploadingDxf.value = true

    try {
      await productsApiClient.addDxfFile(productId, file)
      toast.success('DXF zapisany', `Plik został przypisany do SKU ${dxfUploadItem.value?.product.skuCode || '-'}.`)
      dxfUploadVisible.value = false
      await refreshCurrentLaser()
    } catch (error) {
      dxfUploadError.value = error instanceof ApiError ? error.message : 'Nie udało się wgrać DXF.'
    } finally {
      isUploadingDxf.value = false
    }
  }

  function openOrder(item: LaserQueueItem): void {
    if (item.source === 'shortage') {
      void router.push({
        name: 'shortages',
        params: { department: item.department.slug },
        query: { highlightRow: String(item.id) },
      })
      return
    }

    if (!item.order.id) {
      return
    }

    void router.push({
      name: 'orders-details',
      params: {
        department: item.department.slug,
        id: item.order.id,
      },
    })
  }

  function setSourceFilter(value: SourceFilter): void {
    sourceFilter.value = value
  }

  function clearFilters(): void {
    sourceFilter.value = 'order-item'
    departmentFilter.value = ''
    orderFilter.value = ''
    search.value = ''
  }

  function getGroupKey(item: LaserQueueItem): string {
    return item.warehouseOrder
      ? `warehouse:${item.warehouseOrder.id}`
      : `${item.source}:${item.order.id ?? item.order.name ?? item.department.slug}`
  }

  function getGroupLabel(item: LaserQueueItem): string {
    return item.warehouseOrder?.orderNumber || item.order.name || item.department.name
  }

  function getProductName(item: LaserQueueItem): string {
    return item.product.model || 'Bez nazwy'
  }

  function normalizeSearch(value: string): string {
    return value
      .toLocaleLowerCase('pl-PL')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
  }

  return {
    activeLasers,
    clearFilters,
    copySku,
    departmentFilter,
    departmentOptions,
    dxfUploadError,
    dxfUploadItem,
    dxfUploadVisible,
    filteredOrders,
    groupedOrders,
    history,
    historyToShow,
    imagePreviewTitle,
    imagePreviewUrl,
    imagePreviewVisible,
    isListLoadingVisible,
    isPageLoadingVisible,
    isUploadingDxf,
    openDxfUpload,
    openImagePreview,
    openOrder,
    orderFilter,
    orderOptions,
    queueCount,
    refreshCurrentLaser,
    search,
    selectedLaser,
    selectedLaserId,
    setSourceFilter,
    sourceFilter,
    sourceOptions,
    uploadDxf,
  }
}
