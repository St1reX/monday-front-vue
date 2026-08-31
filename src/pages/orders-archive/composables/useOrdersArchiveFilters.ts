import { computed, ref, type Ref } from 'vue'

import type { Order, OrderItem } from '@/types/orders/types/orders.response.types'
import type { StatusResponse } from '@/types/statuses/types/statuses.response.types'
import moment from '@/utils/formatDate'

type UseOrdersArchiveFiltersOptions = {
  orders: Ref<Order[]>
  statuses: Ref<StatusResponse[]>
  itemsByOrder: Ref<Record<number, OrderItem[]>>
}

export function useOrdersArchiveFilters({
  orders,
  statuses,
  itemsByOrder,
}: UseOrdersArchiveFiltersOptions) {
  const search = ref('')
  const selectedCompany = ref<string | null>(null)
  const selectedStatus = ref<string | null>(null)
  const selectedDateRange = ref<Date[] | null>(null)

  const archivedOrders = computed(() => orders.value.filter((order) => order.isArchived))
  const companyOptions = computed(() =>
    [
      ...new Set(archivedOrders.value.map((order) => order.company).filter(Boolean) as string[]),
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
    const [dateFrom, dateTo] = selectedDateRange.value ?? []

    return archivedOrders.value
      .filter((order) => {
        const items = itemsByOrder.value[order.id] ?? []
        const archiveDate = moment(order.updatedAt)
        const matchesCompany = !selectedCompany.value || order.company === selectedCompany.value
        const matchesStatus = !selectedStatus.value || order.status?.code === selectedStatus.value
        const matchesDateFrom = !dateFrom || archiveDate.isSameOrAfter(moment(dateFrom).startOf('day'))
        const matchesDateTo = !dateTo || archiveDate.isSameOrBefore(moment(dateTo).endOf('day'))
        const matchesSearch =
          !normalizedSearch ||
          normalizeSearch(order.name).includes(normalizedSearch) ||
          normalizeSearch(order.company).includes(normalizedSearch) ||
          normalizeSearch(order.notes).includes(normalizedSearch) ||
          normalizeSearch(order.createdBy).includes(normalizedSearch) ||
          items.some((item) =>
            normalizeSearch(
              `${item.product.model} ${item.product.skuCode} ${item.notes ?? ''}`,
            ).includes(normalizedSearch),
          )

        return matchesCompany && matchesStatus && matchesDateFrom && matchesDateTo && matchesSearch
      })
      .sort(sortArchiveOrders)
  })
  const archivedQuantity = computed(() =>
    archivedOrders.value.reduce((sum, order) => sum + getOrderTotalQuantity(order), 0),
  )
  const companiesCount = computed(() => companyOptions.value.length)
  const latestArchiveDate = computed(() => {
    const latestOrder = [...archivedOrders.value].sort(sortArchiveOrders)[0]

    return latestOrder?.updatedAt ?? null
  })

  function clearFilters(): void {
    search.value = ''
    selectedCompany.value = null
    selectedStatus.value = null
    selectedDateRange.value = null
  }

  function getOrderTotalQuantity(order: Order): number {
    return (itemsByOrder.value[order.id] ?? []).reduce((sum, item) => sum + item.quantity, 0)
  }

  function sortArchiveOrders(left: Order, right: Order): number {
    const dateDiff = moment(right.updatedAt).valueOf() - moment(left.updatedAt).valueOf()
    if (dateDiff !== 0) return dateDiff

    return getOrderName(left).localeCompare(getOrderName(right), 'pl')
  }

  function getOrderName(order: Order): string {
    return order.name || `Zamówienie #${order.id}`
  }

  function normalizeSearch(value: unknown): string {
    return String(value ?? '').trim().toLowerCase()
  }

  return {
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
  }
}
