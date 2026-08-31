import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { departmentsApiClient } from '@/api/departments/DepartmentsApiClient'
import { ordersApiClient } from '@/api/orders/OrdersApiClient'
import { useLoadSpinner } from '@/composables/useLoadSpinner'
import { accessLevels } from '@/constants/accessLevels'
import type { DepartmentResponse } from '@/types/departments/types/departments.response.types'
import type { Order, OrderItem } from '@/types/orders/types/orders.response.types'
import type { StatusResponse } from '@/types/statuses/types/statuses.response.types'
import { useOrdersArchiveAccess } from './useOrdersArchiveAccess'
import { useOrdersArchiveDialogs } from './useOrdersArchiveDialogs'
import { useOrdersArchiveFilters } from './useOrdersArchiveFilters'

export function useOrdersArchivePage() {
  const route = useRoute()
  const router = useRouter()
  const pageLoader = useLoadSpinner()

  const departments = ref<DepartmentResponse[]>([])
  const orders = ref<Order[]>([])
  const statuses = ref<StatusResponse[]>([])
  const itemsByOrder = ref<Record<number, OrderItem[]>>({})

  const departmentSlug = computed(() => String(route.params.department || '').trim().toLowerCase())
  const {
    accessibleDepartments,
    canAccessDepartment,
    canUseDepartment,
    currentDepartment,
    requestedDepartmentExists,
  } = useOrdersArchiveAccess({
    departments,
    departmentSlug,
  })
  const {
    archivedOrders,
    archivedQuantity,
    clearFilters,
    companiesCount,
    companyOptions,
    filteredOrders,
    latestArchiveDate,
    search,
    selectedCompany,
    selectedDateRange,
    selectedStatus,
    statusOptions,
  } = useOrdersArchiveFilters({
    orders,
    statuses,
    itemsByOrder,
  })
  const { detailsOrder, detailsVisible, openDetails } = useOrdersArchiveDialogs()

  const isPageLoadingVisible = computed(() => pageLoader.isVisible.value)

  watch(
    () => departmentSlug.value,
    () => {
      void loadPageData()
    },
  )

  onMounted(() => {
    void loadPageData()
  })

  async function loadPageData(): Promise<void> {
    await pageLoader.run(async () => {
      const departmentRows = await departmentsApiClient.getDepartments()
      departments.value = departmentRows

      const department = departmentRows.find((item) => item.slug === departmentSlug.value)
      if (!department || !canAccessDepartment(department.slug, accessLevels.read)) {
        orders.value = []
        itemsByOrder.value = {}
        return
      }

      const [orderRows, statusRows] = await Promise.all([
        ordersApiClient.getOrders({
          departmentId: department.id,
          type: 'standard',
          isArchived: true,
        }),
        ordersApiClient.getStatuses(),
      ])

      orders.value = orderRows
      statuses.value = statusRows
      await loadOrderItems(orderRows)
    })
  }

  async function loadOrderItems(orderRows: Order[]): Promise<void> {
    const entries = await Promise.all(
      orderRows.map(async (order) => [order.id, await ordersApiClient.getItems(order.id)] as const),
    )

    itemsByOrder.value = Object.fromEntries(entries)
  }

  function goToDepartment(slug: string): void {
    void router.push({ name: 'orders-archive', params: { department: slug } })
  }

  return {
    accessibleDepartments,
    archivedOrders,
    archivedQuantity,
    canUseDepartment,
    clearFilters,
    companiesCount,
    companyOptions,
    currentDepartment,
    departmentSlug,
    detailsOrder,
    detailsVisible,
    filteredOrders,
    goToDepartment,
    isPageLoadingVisible,
    itemsByOrder,
    latestArchiveDate,
    loadPageData,
    openDetails,
    requestedDepartmentExists,
    search,
    selectedCompany,
    selectedDateRange,
    selectedStatus,
    statusOptions,
  }
}
