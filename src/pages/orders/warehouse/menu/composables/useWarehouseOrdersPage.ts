import { computed, onMounted, ref, toRef } from 'vue'

import { warehouseApiClient } from '@/api/warehouse/WarehouseApiClient'
import type { WarehouseOrderType } from '@/constants/warehouse/warehouseWorkflow.const'
import { useLoadSpinner } from '@/composables/useLoadSpinner'
import { useLocalStorageState } from '@/composables/useLocalStorageState'
import { useAuthStore } from '@/stores/auth.store'
import type { WarehouseOrder } from '@/types/warehouse/responses/warehouse.response.types'

export function useWarehouseOrdersPage() {
  const pageLoader = useLoadSpinner()
  const authStore = useAuthStore()
  const orders = ref<WarehouseOrder[]>([])
  const filters = useLocalStorageState(
    computed(() => `monday:filters:v1:warehouse-orders:${authStore.user?.id ?? 'anonymous'}`),
    defaultFilters,
  )
  const search = toRef(filters.value, 'search')
  const selectedStatus = toRef(filters.value, 'selectedStatus')
  const selectedOrderType = toRef(filters.value, 'selectedOrderType')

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

  return {
    filteredOrders,
    isPageLoadingVisible,
    loadPageData,
    search,
    selectedOrderType,
    selectedStatus,
    statusOptions,
  }
}

type WarehouseOrdersFilters = {
  search: string
  selectedStatus: string | null
  selectedOrderType: WarehouseOrderType | null
}

const defaultFilters: WarehouseOrdersFilters = {
  search: '',
  selectedStatus: null,
  selectedOrderType: null,
}
