import {
  computed,
  unref,
  watch,
  type ComputedRef,
  type MaybeRef,
  type WritableComputedRef,
} from 'vue'

import { useLocalStorageState } from '@/composables/browser/useLocalStorageState'

export type TableColumnDefinition = {
  key: string
  label: string
  locked?: boolean
}

export type TableHeightSettings = {
  min: number
  max: number
  step: number
  defaultValue: number
}

type TableColumnsOptions = {
  tableHeight?: TableHeightSettings
}

type TableColumnsState = {
  order: string[]
  visible: string[]
  tableHeight?: number
}

type TableColumnsResult = {
  columnOrder: WritableComputedRef<string[]>
  orderedColumns: ComputedRef<TableColumnDefinition[]>
  visibleColumnKeys: WritableComputedRef<string[]>
}

type TableColumnsWithHeightResult = TableColumnsResult & {
  tableHeight: WritableComputedRef<number>
}

export function useTableColumns(
  storageKey: MaybeRef<string>,
  columns: readonly TableColumnDefinition[],
): TableColumnsResult
export function useTableColumns(
  storageKey: MaybeRef<string>,
  columns: readonly TableColumnDefinition[],
  options: Required<Pick<TableColumnsOptions, 'tableHeight'>>,
): TableColumnsWithHeightResult

export function useTableColumns(
  storageKey: MaybeRef<string>,
  columns: readonly TableColumnDefinition[],
  options: TableColumnsOptions = {},
) {
  const columnKeys = columns.map((column) => column.key)
  const lockedColumnKeys = columns.filter((column) => column.locked).map((column) => column.key)
  const tableHeightSettings = options.tableHeight
  const state = useLocalStorageState<TableColumnsState>(storageKey, {
    order: columnKeys,
    visible: columnKeys,
    ...(tableHeightSettings ? { tableHeight: tableHeightSettings.defaultValue } : {}),
  })

  function normalize(): void {
    const knownOrder = state.value.order.filter((key) => columnKeys.includes(key))
    const order = [...knownOrder, ...columnKeys.filter((key) => !knownOrder.includes(key))]
    const visible = [...new Set(state.value.visible.filter((key) => columnKeys.includes(key)))]

    lockedColumnKeys.forEach((key) => {
      if (!visible.includes(key)) visible.push(key)
    })

    const tableHeight = tableHeightSettings
      ? Math.min(
        tableHeightSettings.max,
        Math.max(tableHeightSettings.min, state.value.tableHeight ?? tableHeightSettings.defaultValue),
      )
      : undefined

    if (
      order.join('|') === state.value.order.join('|') &&
      visible.join('|') === state.value.visible.join('|') &&
      tableHeight === state.value.tableHeight
    ) return

    state.value = {
      order,
      visible,
      ...(tableHeightSettings ? { tableHeight } : {}),
    }
  }

  watch(state, normalize, { deep: true, immediate: true })
  watch(() => unref(storageKey), normalize)

  const orderedColumns = computed(() =>
    state.value.order
      .filter((key) => state.value.visible.includes(key))
      .map((key) => columns.find((column) => column.key === key))
      .filter((column): column is TableColumnDefinition => Boolean(column)),
  )

  const result: TableColumnsResult = {
    columnOrder: computed({
      get: () => state.value.order,
      set: (order: string[]) => { state.value.order = order },
    }),
    orderedColumns,
    visibleColumnKeys: computed({
      get: () => state.value.visible,
      set: (visible: string[]) => { state.value.visible = visible },
    }),
  }

  if (!tableHeightSettings) return result

  return {
    ...result,
    tableHeight: computed({
      get: () => state.value.tableHeight ?? tableHeightSettings.defaultValue,
      set: (height: number) => {
        state.value.tableHeight = Math.min(
          tableHeightSettings.max,
          Math.max(tableHeightSettings.min, height),
        )
      },
    }),
  }
}
