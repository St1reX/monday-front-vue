import { formatDate } from '@/utils/date/formatDate'
import { useOrderDetailsData } from './useOrderDetailsData'
import { useOrderDetailsItems } from './useOrderDetailsItems'
import { useOrderDetailsSocket } from '../sockets/useOrderDetailsSocket'

export type { OrderItemFilters, OrderItemForm } from './useOrderDetailsItems'

export function useOrderDetailsPage() {
  const data = useOrderDetailsData()
  const socketState = useOrderDetailsSocket({
    orderId: data.orderId,
    refresh: data.loadPageData,
    refreshPallets: data.refreshPallets,
    refreshOrder: data.refreshOrder,
  })
  const itemState = useOrderDetailsItems({
    items: data.items,
    order: data.order,
    pallets: data.pallets,
    statuses: data.statuses,
    machines: data.machines,
    users: data.users,
    refreshItemsAndPallets: data.refreshItemsAndPallets,
    setOrder: (order) => {
      data.order.value = order
    },
    upsertItem: data.upsertItem,
    handleItemConflict: socketState.handleItemConflict,
  })

  return {
    ...data,
    ...itemState,
    ...socketState,
    formatDate,
  }
}
import { computed } from 'vue'
