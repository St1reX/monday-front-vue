import { computed, unref, type MaybeRef } from 'vue'

import { useLocalStorageState } from '@/composables/browser/useLocalStorageState'

type OrderItemsTableColumn = {
  key: string
  label: string
  locked?: boolean
}

const orderItemsTableColumns: OrderItemsTableColumn[] = [
  { key: 'product', label: 'Nazwa', locked: true },
  { key: 'dimensions', label: 'Wymiar' },
  { key: 'image', label: 'Zdjęcie' },
  { key: 'quantity', label: 'Ilość' },
  { key: 'status', label: 'Status' },
  { key: 'laser', label: 'Laser' },
  { key: 'assignee', label: 'Osoba' },
  { key: 'pallet', label: 'Paleta' },
  { key: 'notes', label: 'Uwagi' },
  { key: 'actions', label: 'Akcje', locked: true },
]

const defaultVisibleTableColumns = orderItemsTableColumns.map((column) => column.key)

export function useOrderItemsTableColumns(userId: MaybeRef<number | null | undefined>) {
  const tableColumnsStorageKey = computed(
    () => `monday:order-items-table-columns:v2:${unref(userId) ?? 'anonymous'}`,
  )

  const visibleTableColumns = useLocalStorageState(
    tableColumnsStorageKey,
    defaultVisibleTableColumns,
  )

  return {
    orderItemsTableColumns,
    visibleTableColumns,
  }
}
