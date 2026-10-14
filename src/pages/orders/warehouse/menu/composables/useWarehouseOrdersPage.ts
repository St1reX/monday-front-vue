import { computed, onMounted, ref, toRef } from 'vue'

import { contractorsApiClient } from '@/api/contractors/ContractorsApiClient'
import { warehouseApiClient } from '@/api/warehouse/WarehouseApiClient'
import type { WarehouseOrderType } from '@/constants/warehouse/warehouseWorkflow.const'
import { useLoadSpinner } from '@/composables/ui/useLoadSpinner'
import { useLocalStorageState } from '@/composables/browser/useLocalStorageState'
import { useAuthStore } from '@/stores/auth.store'
import type { WarehouseOrder } from '@/types/warehouse/responses/warehouse.response.types'

export function useWarehouseOrdersPage() {
  const pageLoader = useLoadSpinner()
  const authStore = useAuthStore()
  const orders = ref<WarehouseOrder[]>([])
  const companyPhotos = ref(new Map<string, string>())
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
      const [orderRows, contractorRows] = await Promise.all([
        warehouseApiClient.getOrders(),
        contractorsApiClient.getContractors().catch(() => []),
      ])

      orders.value = orderRows
      companyPhotos.value = new Map(
        contractorRows.flatMap((contractor) =>
          contractor.photo ? [[contractor.name, contractor.photo] as const] : [],
        ),
      )
    })
  }

  function getCompanyPhoto(company: string | null): string | null {
    return company ? companyPhotos.value.get(company) ?? null : null
  }

  function clearFilters(): void {
    search.value = defaultFilters.search
    selectedStatus.value = defaultFilters.selectedStatus
    selectedOrderType.value = defaultFilters.selectedOrderType
  }

  return {
    clearFilters,
    filteredOrders,
    getCompanyPhoto,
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
