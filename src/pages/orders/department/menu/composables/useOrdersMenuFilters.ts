import { computed, ref, type Ref } from 'vue'

import type { Order, OrderItem } from '@/types/orders/responses/orders.response.types'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'
import moment from '@/utils/formatDate'

type UseOrdersMenuFiltersOptions = {
  orders: Ref<Order[]>
  statuses: Ref<StatusResponse[]>
  itemsByOrder: Ref<Record<number, OrderItem[]>>
}

export function useOrdersMenuFilters({
  orders,
  statuses,
  itemsByOrder,
}: UseOrdersMenuFiltersOptions) {
  const search = ref('')
  const selectedCompany = ref<string | null>(null)
  const selectedStatus = ref<string | null>(null)

  const activeOrders = computed(() => orders.value.filter((order) => !order.isArchived))
  const companyOptions = computed(() =>
    [
      ...new Set(activeOrders.value.map((order) => order.company).filter(Boolean) as string[]),
    ].sort((left, right) => left.localeCompare(right, 'pl')),
  )
  const statusOptions = computed(() =>
    statuses.value.map((status) => ({
      label: status.label,
      value: status.code,
    })),
  )
  const filteredOrders = computed(() => {
    const normalizedSearch = normalizeSearch(search.value)

    return activeOrders.value
      .filter((order) => {
        const items = itemsByOrder.value[order.id] ?? []
        const matchesCompany = !selectedCompany.value || order.company === selectedCompany.value
        const matchesStatus = !selectedStatus.value || order.status?.code === selectedStatus.value
        const matchesSearch =
          !normalizedSearch ||
          normalizeSearch(order.name).includes(normalizedSearch) ||
          normalizeSearch(order.company).includes(normalizedSearch) ||
          normalizeSearch(order.notes).includes(normalizedSearch) ||
          items.some((item) =>
            normalizeSearch(
              `${item.product.model} ${item.product.skuCode} ${item.notes ?? ''}`,
            ).includes(normalizedSearch),
          )

        return matchesCompany && matchesStatus && matchesSearch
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
    const readyDiff = Number(isOrderReady(left)) - Number(isOrderReady(right))
    if (readyDiff !== 0) return readyDiff

    const leftDate = left.dateTo ? moment(left.dateTo).valueOf() : Number.MAX_SAFE_INTEGER
    const rightDate = right.dateTo ? moment(right.dateTo).valueOf() : Number.MAX_SAFE_INTEGER
    if (leftDate !== rightDate) return leftDate - rightDate

    return getOrderName(left).localeCompare(getOrderName(right), 'pl')
  }

  function isOrderReady(order: Order): boolean {
    return order.status?.code === 'SENT_TO_WAREHOUSE' || Boolean(order.status?.isTerminal)
  }

  function getOrderName(order: Order): string {
    return order.name || `Zamówienie #${order.id}`
  }

  function normalizeSearch(value: unknown): string {
    return String(value ?? '').trim().toLowerCase()
  }

  return {
    activeOrders,
    companyOptions,
    filteredOrders,
    lateOrdersCount,
    overallProgressPercent,
    search,
    selectedCompany,
    selectedStatus,
    statusOptions,
  }
}
