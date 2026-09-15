import { computed, reactive, type Ref } from 'vue'

import { warehouseApiClient } from '@/api/warehouse/WarehouseApiClient'
import { useAppToast } from '@/composables/useAppToast'
import type { StatusResponse } from '@/types/statuses/types/statuses.response.types'
import type {
  WarehouseOrder,
  WarehouseOrderItem,
} from '@/types/warehouse/types/warehouse.response.types'

type Filters = {
  search: string
  department: string | null
  status: string | null
}

export function useWarehouseOrderDetailsItems(
  order: Ref<WarehouseOrder | null>,
  itemStatuses: Ref<StatusResponse[]>,
  setOrder: (order: WarehouseOrder) => void,
) {
  const toast = useAppToast()
  const filters = reactive<Filters>({ search: '', department: null, status: null })
  const departments = computed(() => {
    const values = new Map<string, string>()
    for (const item of order.value?.items ?? []) {
      values.set(item.product.department.slug, item.product.department.name)
    }
    return [...values].map(([value, label]) => ({ value, label }))
  })
  const filteredItems = computed(() => {
    const search = filters.search.trim().toLocaleLowerCase('pl-PL')
    return (order.value?.items ?? []).filter((item) => {
      const text = [item.product.skuCode, item.product.model, item.product.department.name]
        .join(' ')
        .toLocaleLowerCase('pl-PL')
      return (
        (!search || text.includes(search)) &&
        (!filters.department || item.product.department.slug === filters.department) &&
        (!filters.status || item.status.code === filters.status)
      )
    })
  })
  const isReadOnly = computed(() =>
    Boolean(order.value?.archivedAt || order.value?.status.code === 'SHIPPED'),
  )
  const canEditItemStatuses = computed(() =>
    ['READY_FOR_COLLECTION', 'COLLECTING'].includes(order.value?.status.code ?? ''),
  )

  async function updateItemStatus(item: WarehouseOrderItem, status: string): Promise<void> {
    if (!order.value) return

    const updatedItem = await warehouseApiClient.patchItemStatus(order.value.id, item.id, {
      status,
    })
    setOrder({
      ...order.value,
      items: order.value.items?.map((candidate) =>
        candidate.id === updatedItem.id ? updatedItem : candidate,
      ),
    })
    toast.success('Status pozycji zapisany', updatedItem.product.skuCode)
  }

  return {
    canEditItemStatuses,
    departments,
    filteredItems,
    filters,
    isReadOnly,
    itemStatuses,
    updateItemStatus,
  }
}
