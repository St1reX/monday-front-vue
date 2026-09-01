import moment from '@/utils/formatDate'
import { useOrderDetailsData } from './useOrderDetailsData'
import { useOrderDetailsItems } from './useOrderDetailsItems'

export type { OrderItemFilters, OrderItemForm } from './useOrderDetailsItems'

export function useOrderDetailsPage() {
  const data = useOrderDetailsData()
  const itemState = useOrderDetailsItems({
    items: data.items,
    order: data.order,
    pallets: data.pallets,
    statuses: data.statuses,
    lasers: data.lasers,
    users: data.users,
    refreshItemsAndPallets: data.refreshItemsAndPallets,
    removeItem: data.removeItem,
    setItems: (items) => {
      data.items.value = items
    },
    setOrder: (order) => {
      data.order.value = order
    },
    upsertItem: data.upsertItem,
  })

  function formatDate(value: string | null): string {
    return value ? moment(value).format('DD.MM.YYYY') : '-'
  }

  return {
    ...data,
    ...itemState,
    formatDate,
  }
}
