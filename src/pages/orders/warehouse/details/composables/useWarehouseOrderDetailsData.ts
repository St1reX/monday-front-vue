import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import { warehouseApiClient } from '@/api/warehouse/WarehouseApiClient'
import { ApiError } from '@/api/errors'
import { useLoadSpinner } from '@/composables/useLoadSpinner'
import type { StatusResponse } from '@/types/statuses/types/statuses.response.types'
import type { WarehouseOrder } from '@/types/warehouse/types/warehouse.response.types'

export function useWarehouseOrderDetailsData() {
  const route = useRoute()
  const loader = useLoadSpinner()
  const order = ref<WarehouseOrder | null>(null)
  const orderStatuses = ref<StatusResponse[]>([])
  const itemStatuses = ref<StatusResponse[]>([])
  const isLoading = ref(false)
  const loadError = ref<string | null>(null)
  const orderId = computed(() => Number(route.params.id ?? route.query.id))
  const isPageLoadingVisible = computed(() => isLoading.value && !order.value)

  watch(orderId, () => void loadPageData(), { immediate: true })

  async function loadPageData(): Promise<void> {
    if (!Number.isInteger(orderId.value) || orderId.value <= 0) return

    isLoading.value = true
    loadError.value = null
    try {
      const loadedOrder = await loader.run(() => warehouseApiClient.getOrder(orderId.value))
      order.value = loadedOrder
      void loadStatuses()
    } catch (error) {
      loadError.value =
        error instanceof ApiError ? error.message : 'Nie udało się pobrać zamówienia.'
    } finally {
      isLoading.value = false
    }
  }

  async function loadStatuses(): Promise<void> {
    try {
      const [loadedOrderStatuses, loadedItemStatuses] = await Promise.all([
        warehouseApiClient.getOrderStatuses(),
        warehouseApiClient.getItemStatuses(),
      ])
      orderStatuses.value = loadedOrderStatuses
      itemStatuses.value = loadedItemStatuses
    } catch {
      // Dane zamówienia pozostają dostępne, a listy statusów można odświeżyć przy kolejnym wejściu.
    }
  }

  function setOrder(nextOrder: WarehouseOrder): void {
    order.value = nextOrder
  }

  return {
    isLoading,
    isPageLoadingVisible,
    itemStatuses,
    loadError,
    loadPageData,
    order,
    orderId,
    orderStatuses,
    setOrder,
  }
}
