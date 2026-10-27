import { computed, toRef, unref, type MaybeRef, type Ref } from 'vue'

import { useLocalStorageState } from '@/composables/browser/useLocalStorageState'
import type { Order, OrderItem } from '@/types/orders/responses/orders.response.types'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'
import { orderStatusCodes } from '@/constants/orders/orders.const'
import { warehouseOrderTypes } from '@/constants/warehouse/warehouseWorkflow.const'
import moment from '@/utils/date/formatDate'
import { normalizeSearchText } from '@/utils/formatting/stringUtils'
import { getOrderName } from '../../utils/orderUtils'

export type DepartmentOrderSegment = 'all' | 'standard' | 'small' | 'internal'

type UseOrdersMenuFiltersOptions = {
  orders: Ref<Order[]>
  statuses: Ref<StatusResponse[]>
  itemsByOrder: Ref<Record<number, OrderItem[]>>
  departmentSlug: MaybeRef<string>
  userId: MaybeRef<number | null | undefined>
}

type OrdersMenuFilters = {
  search: string
  selectedCompany: string | null
  selectedStatus: string | null
  selectedSegment: DepartmentOrderSegment
}

const defaultFilters: OrdersMenuFilters = {
  search: '',
  selectedCompany: null,
  selectedStatus: null,
  selectedSegment: 'all',
}

export function useOrdersMenuFilters({
  orders,
  statuses,
  itemsByOrder,
  departmentSlug,
  userId,
}: UseOrdersMenuFiltersOptions) {
  const filters = useLocalStorageState(
    computed(
      () =>
        `monday:filters:v1:department-orders:${unref(userId) ?? 'anonymous'}:${unref(departmentSlug)}`,
    ),
    defaultFilters,
  )
  const search = toRef(filters.value, 'search')
  const selectedCompany = toRef(filters.value, 'selectedCompany')
  const selectedStatus = toRef(filters.value, 'selectedStatus')
  const selectedSegment = toRef(filters.value, 'selectedSegment')

  const activeOrders = computed(() => orders.value.filter((order) => !order.isArchived))
  const companyOptions = computed(() =>
    [...new Set(activeOrders.value.map((order) => order.company).filter(Boolean) as string[])].sort(
      (left, right) => left.localeCompare(right, 'pl'),
    ),
  )
  const statusOptions = computed(() =>
    statuses.value.map((status) => ({
      label: status.label,
      value: status.code,
    })),
  )
  const filteredOrders = computed(() => {
    const normalizedSearch = normalizeSearchText(search.value)

    return activeOrders.value
      .filter((order) => {
        const items = itemsByOrder.value[order.id] ?? []
        const matchesCompany = !selectedCompany.value || order.company === selectedCompany.value
        const matchesStatus = !selectedStatus.value || order.status?.code === selectedStatus.value
        const matchesSegment =
          selectedSegment.value === 'all' ||
          (selectedSegment.value === 'standard' &&
            order.sourceWarehouseOrderType !== warehouseOrderTypes.small &&
            order.sourceWarehouseOrderType !== warehouseOrderTypes.internal) ||
          (selectedSegment.value === 'small' &&
            order.sourceWarehouseOrderType === warehouseOrderTypes.small) ||
          (selectedSegment.value === 'internal' &&
            order.sourceWarehouseOrderType === warehouseOrderTypes.internal)
        const matchesSearch =
          !normalizedSearch ||
          normalizeSearchText(order.name).includes(normalizedSearch) ||
          normalizeSearchText(order.company).includes(normalizedSearch) ||
          normalizeSearchText(order.notes).includes(normalizedSearch) ||
          items.some((item) =>
            normalizeSearchText(
              `${item.product.model} ${item.product.skuCode} ${item.notes ?? ''}`,
            ).includes(normalizedSearch),
          )

        return matchesCompany && matchesStatus && matchesSegment && matchesSearch
      })
      .sort(sortOrders)
  })
  const totalQuantity = computed(() =>
    activeOrders.value.reduce((sum, order) => sum + getOrderProgress(order).totalQuantity, 0),
  )
  const finishedQuantity = computed(() =>
    activeOrders.value.reduce((sum, order) => sum + getOrderProgress(order).finishedQuantity, 0),
  )
  const overallProgressPercent = computed(() =>
    totalQuantity.value ? Math.round((finishedQuantity.value / totalQuantity.value) * 100) : 0,
  )
  const lateOrdersCount = computed(
    () => activeOrders.value.filter((order) => getDeadlineSeverity(order) === 'danger').length,
  )

  function clearFilters(): void {
    search.value = defaultFilters.search
    selectedCompany.value = defaultFilters.selectedCompany
    selectedStatus.value = defaultFilters.selectedStatus
    selectedSegment.value = defaultFilters.selectedSegment
  }

  function getOrderProgress(order: Order): {
    totalQuantity: number
    finishedQuantity: number
  } {
    const items = itemsByOrder.value[order.id] ?? []

    return {
      totalQuantity: items.reduce((sum, item) => sum + item.quantity, 0),
      finishedQuantity: items
        .filter((item) => item.finishedAt || item.status?.isTerminal)
        .reduce((sum, item) => sum + item.quantity, 0),
    }
  }

  function getDeadlineSeverity(order: Order): 'success' | 'warn' | 'danger' | 'secondary' {
    if (!order.dateTo) return 'secondary'

    const today = moment().startOf('day')
    const deadline = moment(order.dateTo).startOf('day')
    const remainingDays = deadline.diff(today, 'days')

    if (remainingDays < 0) return 'danger'
    if (remainingDays <= 2) return 'warn'

    return 'success'
  }

  function sortOrders(left: Order, right: Order): number {
    const typeDiff = getOrderTypeRank(left) - getOrderTypeRank(right)
    if (typeDiff !== 0) return typeDiff

    const readyDiff = Number(isOrderReady(left)) - Number(isOrderReady(right))
    if (readyDiff !== 0) return readyDiff

    const leftDate = left.dateTo ? moment(left.dateTo).valueOf() : Number.MAX_SAFE_INTEGER
    const rightDate = right.dateTo ? moment(right.dateTo).valueOf() : Number.MAX_SAFE_INTEGER
    if (leftDate !== rightDate) return leftDate - rightDate

    return getOrderName(left).localeCompare(getOrderName(right), 'pl')
  }

  function getOrderTypeRank(order: Order): number {
    if (order.sourceWarehouseOrderType === warehouseOrderTypes.small) return 1
    if (order.sourceWarehouseOrderType === warehouseOrderTypes.internal) return 2

    return 0
  }

  function isOrderReady(order: Order): boolean {
    return (
      order.status?.code === orderStatusCodes.sentToWarehouse || Boolean(order.status?.isTerminal)
    )
  }

  return {
    activeOrders,
    companyOptions,
    clearFilters,
    filteredOrders,
    lateOrdersCount,
    overallProgressPercent,
    search,
    selectedCompany,
    selectedSegment,
    selectedStatus,
    statusOptions,
  }
}
