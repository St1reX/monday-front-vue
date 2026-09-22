import { computed, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useRoute, useRouter } from 'vue-router'

import { chatApiClient } from '@/api/chat/ChatApiClient'
import { departmentsApiClient } from '@/api/departments/DepartmentsApiClient'
import { ordersApiClient } from '@/api/orders/OrdersApiClient'
import { useLoadSpinner } from '@/composables/useLoadSpinner'
import { useSocketPresence } from '@/composables/socket/useSocketPresence'
import { accessLevels } from '@/constants/accessLevels'
import { useAuthStore } from '@/stores/auth.store'
import type { ChatUnreadCounts } from '@/types/chat/responses/chat.response.types'
import type { DepartmentResponse } from '@/types/departments/responses/departments.response.types'
import type { Order, OrderItem } from '@/types/orders/responses/orders.response.types'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'
import { useOrdersMenuAccess } from './useOrdersMenuAccess'
import { useOrdersMenuDialogs } from './useOrdersMenuDialogs'
import { useOrdersMenuFilters } from './useOrdersMenuFilters'
import { useOrdersMenuChatBadgesSocket } from '../sockets/orderChat.socket'
import { useOrdersMenuOrdersSocket } from '../sockets/useOrdersMenuOrdersSocket'

export function useOrdersMenuPage() {
  const route = useRoute()
  const router = useRouter()
  const pageLoader = useLoadSpinner()
  const authStore = useAuthStore()
  const { user } = storeToRefs(authStore)

  const departments = ref<DepartmentResponse[]>([])
  const orders = ref<Order[]>([])
  const statuses = ref<StatusResponse[]>([])
  const itemsByOrder = ref<Record<number, OrderItem[]>>({})
  const unreadCounts = ref<ChatUnreadCounts>({})
  const showStatusDetails = ref(false)

  const departmentSlug = computed(() => String(route.params.department || '').trim().toLowerCase())
  const {
    accessibleDepartments,
    canAccessDepartment,
    canDeleteOrders,
    canEditOrders,
    canUseChat,
    canUseDepartment,
    currentDepartment,
    requestedDepartmentExists,
  } = useOrdersMenuAccess({
    departments,
    departmentSlug,
  })
  const {
    activeOrders,
    companyOptions,
    filteredOrders,
    lateOrdersCount,
    overallProgressPercent,
    search,
    selectedCompany,
    selectedSegment,
    selectedStatus,
    statusOptions,
  } = useOrdersMenuFilters({
    orders,
    statuses,
    itemsByOrder,
  })
  const {
    chatOrder,
    chatTitle,
    chatVisible,
    clearUnread,
    confirmDeleteOrder,
    duplicateDialogVisible,
    form,
    formDialogVisible,
    formError,
    isSavingOrder,
    openChat,
    openEditDialog,
    saveOrder,
  } = useOrdersMenuDialogs({
    orders,
    itemsByOrder,
    unreadCounts,
    upsertOrder,
  })

  const isPageLoadingVisible = computed(() => pageLoader.isVisible.value)

  useSocketPresence(computed(() => (departmentSlug.value ? `${departmentSlug.value}-orders-menu` : null)))
  useOrdersMenuChatBadgesSocket({
    chatOrder,
    chatVisible,
    unreadCounts,
    user,
    refreshUnreadCounts: () => chatApiClient.getOrderUnreadCounts(),
  })
  useOrdersMenuOrdersSocket({
    hasOrder: (orderId) => orders.value.some((order) => order.id === orderId),
    refreshOrder,
    refreshOrderItems,
    refreshOrders: loadPageData,
  })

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

      const [orderRows, statusRows, unreadRows] = await Promise.all([
        ordersApiClient.getOrders({
          departmentId: department.id,
          type: 'standard',
          isArchived: false,
        }),
        ordersApiClient.getStatuses(),
        canUseChat.value ? chatApiClient.getOrderUnreadCounts() : Promise.resolve({}),
      ])

      orders.value = orderRows
      statuses.value = statusRows
      unreadCounts.value = unreadRows
      await loadOrderItems(orderRows)
    })
  }

  async function loadOrderItems(orderRows: Order[]): Promise<void> {
    const entries = await Promise.all(
      orderRows.map(async (order) => [order.id, await ordersApiClient.getItems(order.id)] as const),
    )

    itemsByOrder.value = Object.fromEntries(entries)
  }

  async function upsertOrder(order: Order): Promise<void> {
    orders.value = orders.value.map((item) => (item.id === order.id ? order : item))
    itemsByOrder.value = {
      ...itemsByOrder.value,
      [order.id]: await ordersApiClient.getItems(order.id),
    }
  }

  async function refreshOrder(orderId: number): Promise<void> {
    const updatedOrder = await ordersApiClient.getOrder(orderId)
    orders.value = orders.value.map((order) => (order.id === orderId ? updatedOrder : order))
  }

  async function refreshOrderItems(orderId: number): Promise<void> {
    itemsByOrder.value = {
      ...itemsByOrder.value,
      [orderId]: await ordersApiClient.getItems(orderId),
    }
  }

  function goToDepartment(slug: string): void {
    void router.push({ name: 'orders-menu', params: { department: slug } })
  }

  return {
    activeOrders,
    accessibleDepartments,
    canDeleteOrders,
    canEditOrders,
    canUseChat,
    canUseDepartment,
    chatOrder,
    chatTitle,
    chatVisible,
    clearUnread,
    companyOptions,
    confirmDeleteOrder,
    currentDepartment,
    departmentSlug,
    duplicateDialogVisible,
    filteredOrders,
    form,
    formDialogVisible,
    formError,
    goToDepartment,
    isPageLoadingVisible,
    isSavingOrder,
    itemsByOrder,
    lateOrdersCount,
    loadPageData,
    openChat,
    openEditDialog,
    overallProgressPercent,
    requestedDepartmentExists,
    saveOrder,
    search,
    selectedCompany,
    selectedSegment,
    selectedStatus,
    showStatusDetails,
    statusOptions,
    unreadCounts,
  }
}
