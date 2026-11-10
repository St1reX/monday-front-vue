import { computed, onScopeDispose, ref, shallowRef, type Ref, type VNode } from 'vue'
import { useVirtualizer } from '@tanstack/vue-virtual'
import type { DataTablePassThroughOptions } from 'primevue/datatable'

import type { OrderItem } from '@/types/orders/responses/orders.response.types'

export function useOrderItemsVirtualScroll(items: Ref<OrderItem[]>, tableHeight: Ref<number>) {
  const scrollElement = shallowRef<HTMLElement | null>(null)
  const headerHeight = ref(0)
  let headerObserver: ResizeObserver | null = null

  const virtualizer = useVirtualizer<HTMLElement, HTMLTableRowElement>(computed(() => ({
    count: items.value.length,
    getScrollElement: () => scrollElement.value,
    getItemKey: (index: number) => items.value[index]!.id,
    // To tylko oszacowanie przed pomiarem, nie wysokość narzucona wierszom.
    estimateSize: () => 54,
    overscan: 12,
    scrollMargin: headerHeight.value,
    initialRect: { width: 0, height: tableHeight.value },
  })))

  const virtualRows = computed(() => virtualizer.value.getVirtualItems())
  const visibleItems = computed(() => virtualRows.value.map((row) => items.value[row.index]!))
  const paddingTop = computed(() => Math.max(
    0,
    (virtualRows.value[0]?.start ?? headerHeight.value) - headerHeight.value,
  ))
  const paddingBottom = computed(() => {
    const lastRow = virtualRows.value[virtualRows.value.length - 1]
    return lastRow
      ? Math.max(0, virtualizer.value.getTotalSize() - (lastRow.end - headerHeight.value))
      : 0
  })

  function measureRow(vnode: VNode): void {
    if (vnode.el instanceof HTMLTableRowElement) {
      virtualizer.value.measureElement(vnode.el)
    }
  }

  function forgetRemovedRows(): void {
    virtualizer.value.measureElement(null)
  }

  function disconnectContainer(): void {
    headerObserver?.disconnect()
    headerObserver = null
    scrollElement.value = null
  }

  function connectContainer(vnode: VNode): void {
    disconnectContainer()
    if (!(vnode.el instanceof HTMLElement)) return

    scrollElement.value = vnode.el
    const header = vnode.el.querySelector('thead')
    if (header) {
      headerHeight.value = header.getBoundingClientRect().height
      headerObserver = new ResizeObserver(() => {
        headerHeight.value = header.getBoundingClientRect().height
      })
      headerObserver.observe(header)
    }
    virtualizer.value.measure()
  }

  const tablePassThrough = computed<DataTablePassThroughOptions>(() => ({
    tableContainer: {
      onVnodeMounted: connectContainer,
      onVnodeBeforeUnmount: disconnectContainer,
      // Pozycję przy zmianie zmierzonych wysokości utrzymuje virtualizer.
      style: { overflowAnchor: 'none' },
    },
    tbody: {
      style: {
        '--virtual-padding-top': `${paddingTop.value}px`,
        '--virtual-padding-bottom': `${paddingBottom.value}px`,
      },
    },
    bodyRow: ({ context }) => ({
      'data-index': virtualRows.value[context.index]?.index,
      onVnodeMounted: measureRow,
      onVnodeUpdated: measureRow,
      onVnodeUnmounted: forgetRemovedRows,
    }),
  }))

  onScopeDispose(disconnectContainer)

  function scrollToTop(): void {
    if (scrollElement.value) scrollElement.value.scrollTop = 0
  }

  return { visibleItems, tablePassThrough, scrollToTop }
}
