import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { departmentsApiClient } from '@/api/departments/DepartmentsApiClient'
import { ordersApiClient } from '@/api/orders/OrdersApiClient'
import { useLoadSpinner } from '@/composables/useLoadSpinner'
import { accessLevels } from '@/constants/accessLevels'
import type { DepartmentResponse } from '@/types/departments/responses/departments.response.types'
import type { Order, OrderItem } from '@/types/orders/responses/orders.response.types'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'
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
  let dataRevision = 0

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
    (slug) => {
      void loadPageData(slug)
    },
  )

  onMounted(() => {
    void loadPageData(departmentSlug.value)
  })

  async function loadPageData(targetDepartmentSlug = departmentSlug.value): Promise<void> {
    const requestRevision = ++dataRevision

    await pageLoader.run(async () => {
      const departmentRows = await departmentsApiClient.getDepartments()

      const department = departmentRows.find((item) => item.slug === targetDepartmentSlug)
      if (!department || !canAccessDepartment(department.slug, accessLevels.read)) {
        if (!isCurrentRequest(requestRevision, targetDepartmentSlug)) return

        departments.value = departmentRows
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
      const orderItems = await ordersApiClient.getItemsBatch(orderRows.map((order) => order.id))

      if (!isCurrentRequest(requestRevision, targetDepartmentSlug)) return

      departments.value = departmentRows
      orders.value = orderRows
      statuses.value = statusRows
      itemsByOrder.value = orderItems
    })
  }

  function isCurrentRequest(requestRevision: number, targetDepartmentSlug: string): boolean {
    return requestRevision === dataRevision && targetDepartmentSlug === departmentSlug.value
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
