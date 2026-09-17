import { computed, onMounted, ref } from 'vue'

import { warehouseApiClient } from '@/api/warehouse/WarehouseApiClient'
import type { WarehouseOrderType } from '@/constants/warehouse/warehouseWorkflow.const'
import { useLoadSpinner } from '@/composables/useLoadSpinner'
import type { WarehouseOrder } from '@/types/warehouse/responses/warehouse.response.types'

export function useWarehouseOrdersPage() {
  const pageLoader = useLoadSpinner()
  const orders = ref<WarehouseOrder[]>([])
  const search = ref('')
  const selectedStatus = ref<string | null>(null)
  const selectedOrderType = ref<WarehouseOrderType | null>(null)

  const isPageLoadingVisible = computed(() => pageLoader.isVisible.value)
  const statusOptions = computed(() => {
    const statuses = new Map(orders.value.map((order) => [order.status.code, order.status]))

    return [...statuses.values()].map((status) => ({ label: status.label, value: status.code }))
  })
  const filteredOrders = computed(() => {
    const searchPhrase = search.value.trim().toLocaleLowerCase('pl-PL')

    return orders.value.filter((order) => {
      if (selectedStatus.value && order.status.code !== selectedStatus.value) return false
      if (selectedOrderType.value && order.orderType !== selectedOrderType.value) return false

      const searchableValue = [order.orderNumber, order.company, order.status.label]
        .filter(Boolean)
        .join(' ')
        .toLocaleLowerCase('pl-PL')

      return !searchPhrase || searchableValue.includes(searchPhrase)
    })
  })

  onMounted(() => {
    void loadPageData()
  })

  async function loadPageData(): Promise<void> {
    await pageLoader.run(async () => {
      orders.value = await warehouseApiClient.getOrders()
    })
  }

  async function refreshOrder(orderId: number): Promise<void> {
    const index = orders.value.findIndex((order) => order.id === orderId)
    if (index < 0) return

    orders.value.splice(index, 1, await warehouseApiClient.getOrder(orderId))
  }

  return {
    filteredOrders,
    isPageLoadingVisible,
    loadPageData,
    refreshOrder,
    search,
    selectedOrderType,
    selectedStatus,
    statusOptions,
  }
}
