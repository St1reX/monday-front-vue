import { computed, ref, unref, watch, type MaybeRef } from 'vue'

type OrderItemsTableColumn = {
  key: string
  label: string
  locked?: boolean
}

const orderItemsTableColumns: OrderItemsTableColumn[] = [
  { key: 'product', label: 'Nazwa', locked: true },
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
const lockedTableColumnKeys = orderItemsTableColumns
  .filter((column) => column.locked)
  .map((column) => column.key)

export function useOrderItemsTableColumns(userId: MaybeRef<number | null | undefined>) {
  const visibleTableColumns = ref<string[]>([...defaultVisibleTableColumns])
  const tableColumnsStorageKey = computed(
    () => `monday:order-items-table-columns:${unref(userId) ?? 'anonymous'}`,
  )

  function normalizeVisibleTableColumns(value: unknown): string[] {
    if (!Array.isArray(value)) return [...defaultVisibleTableColumns]

    const selectedColumns = new Set(value.filter((column): column is string => typeof column === 'string'))
    lockedTableColumnKeys.forEach((column) => selectedColumns.add(column))

    return orderItemsTableColumns
      .map((column) => column.key)
      .filter((column) => selectedColumns.has(column))
  }

  function loadVisibleTableColumns(): void {
    if (typeof window === 'undefined') return

    try {
      visibleTableColumns.value = normalizeVisibleTableColumns(
        JSON.parse(window.localStorage.getItem(tableColumnsStorageKey.value) ?? 'null'),
      )
    } catch {
      visibleTableColumns.value = [...defaultVisibleTableColumns]
    }
  }

  watch(tableColumnsStorageKey, loadVisibleTableColumns, { immediate: true })

  watch(
    visibleTableColumns,
    (columns) => {
      if (typeof window === 'undefined') return

      window.localStorage.setItem(
        tableColumnsStorageKey.value,
        JSON.stringify(normalizeVisibleTableColumns(columns)),
      )
    },
    { deep: true },
  )

  return {
    orderItemsTableColumns,
    visibleTableColumns,
  }
}
