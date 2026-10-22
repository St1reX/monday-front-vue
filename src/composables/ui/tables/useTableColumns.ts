import { computed, unref, watch, type MaybeRef } from 'vue'

import { useLocalStorageState } from '@/composables/browser/useLocalStorageState'

export type TableColumnDefinition = {
  key: string
  label: string
  locked?: boolean
}

type TableColumnsState = {
  order: string[]
  visible: string[]
}

export function useTableColumns(
  storageKey: MaybeRef<string>,
  columns: readonly TableColumnDefinition[],
) {
  const columnKeys = columns.map((column) => column.key)
  const lockedColumnKeys = columns.filter((column) => column.locked).map((column) => column.key)
  const state = useLocalStorageState<TableColumnsState>(storageKey, {
    order: columnKeys,
    visible: columnKeys,
  })

  function normalize(): void {
    const knownOrder = state.value.order.filter((key) => columnKeys.includes(key))
    const order = [...knownOrder, ...columnKeys.filter((key) => !knownOrder.includes(key))]
    const visible = [...new Set(state.value.visible.filter((key) => columnKeys.includes(key)))]

    lockedColumnKeys.forEach((key) => {
      if (!visible.includes(key)) visible.push(key)
    })

    if (
      order.join('|') === state.value.order.join('|') &&
      visible.join('|') === state.value.visible.join('|')
    ) return

    state.value = { order, visible }
  }

  watch(state, normalize, { deep: true, immediate: true })
  watch(() => unref(storageKey), normalize)

  const orderedColumns = computed(() =>
    state.value.order
      .filter((key) => state.value.visible.includes(key))
      .map((key) => columns.find((column) => column.key === key))
      .filter((column): column is TableColumnDefinition => Boolean(column)),
  )

  return {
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
}
