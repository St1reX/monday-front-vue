import { computed, nextTick, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import { machinesApiClient } from '@/api/machines/MachinesApiClient'
import { ordersApiClient } from '@/api/orders/OrdersApiClient'
import { productsApiClient } from '@/api/products/ProductsApiClient'
import { useLoadSpinner } from '@/composables/ui/useLoadSpinner'
import { warehouseOrderUsesPallets } from '@/constants/warehouse/warehouseWorkflow.const'
import type { Machine } from '@/types/machines/responses/machines.response.types'
import type { Order, OrderItem, Pallet } from '@/types/orders/responses/orders.response.types'
import type { ProductAssignee } from '@/types/products/responses/products.response.types'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'

export function useOrderDetailsData() {
  const route = useRoute()
  const loader = useLoadSpinner()

  const order = ref<Order | null>(null)
  const items = ref<OrderItem[]>([])
  const pallets = ref<Pallet[]>([])
  const statuses = ref<StatusResponse[]>([])
  const lasers = ref<Machine[]>([])
  const users = ref<ProductAssignee[]>([])
  const isLoadingPage = ref(false)
  const hasLoadedPageData = ref(false)

  const orderId = computed(() => Number(route.params.id))
  const isPageLoadingVisible = computed(() => isLoadingPage.value && !hasLoadedPageData.value)

  watch(
    orderId,
    () => {
      hasLoadedPageData.value = false
      void loadPageData()
    },
    { immediate: true },
  )

  async function loadPageData(): Promise<void> {
    if (!Number.isFinite(orderId.value)) return

    const tableScroller = document.querySelector<HTMLElement>(
      '.order-items-table .p-datatable-table-container',
    )
    const scrollPosition = tableScroller
      ? { left: tableScroller.scrollLeft, top: tableScroller.scrollTop }
      : null

    isLoadingPage.value = true

    try {
      const loadedOrder = await loader.run(() => ordersApiClient.getOrder(orderId.value))
      order.value = loadedOrder

      const [loadedItems, loadedPallets, loadedStatuses, loadedLasers, loadedUsers] =
        await Promise.all([
          ordersApiClient.getItems(loadedOrder.id),
          loadedOrder.sourceWarehouseOrderType && !warehouseOrderUsesPallets(loadedOrder.sourceWarehouseOrderType)
            ? Promise.resolve([])
            : ordersApiClient.getPallets(loadedOrder.id),
          ordersApiClient.getItemStatuses(loadedOrder.departmentId),
          machinesApiClient.getMachines({ type: 'LASER' }),
          productsApiClient.getAssignees(),
        ])

      items.value = loadedItems
      pallets.value = loadedPallets
      statuses.value = loadedStatuses
      lasers.value = loadedLasers
      users.value = loadedUsers
      hasLoadedPageData.value = true
      if (scrollPosition) {
        await nextTick()
        requestAnimationFrame(() => {
          const refreshedScroller = document.querySelector<HTMLElement>(
            '.order-items-table .p-datatable-table-container',
          )
          if (!refreshedScroller) return

          refreshedScroller.scrollLeft = scrollPosition.left
          refreshedScroller.scrollTop = scrollPosition.top
        })
      }
    } finally {
      isLoadingPage.value = false
    }
  }

  async function refreshItemsAndPallets(id: number): Promise<void> {
    const loadedOrder = order.value
    const [loadedItems, loadedPallets] = await Promise.all([
      ordersApiClient.getItems(id),
      loadedOrder?.sourceWarehouseOrderType && !warehouseOrderUsesPallets(loadedOrder.sourceWarehouseOrderType)
        ? Promise.resolve([])
        : ordersApiClient.getPallets(id),
    ])

    items.value = loadedItems
    pallets.value = loadedPallets
  }

  async function refreshPallets(id: number): Promise<void> {
    if (order.value?.sourceWarehouseOrderType && !warehouseOrderUsesPallets(order.value.sourceWarehouseOrderType)) {
      pallets.value = []
      return
    }

    pallets.value = await ordersApiClient.getPallets(id)
  }

  async function refreshOrder(id: number): Promise<void> {
    order.value = await ordersApiClient.getOrder(id)
  }

  function upsertItem(item: OrderItem): void {
    const index = items.value.findIndex((candidate) => candidate.id === item.id)
    if (index === -1) {
      items.value = [...items.value, item]
      return
    }

    items.value = items.value.map((candidate) => (candidate.id === item.id ? item : candidate))
  }

  return {
    isPageLoadingVisible,
    items,
    lasers,
    loadPageData,
    order,
    orderId,
    pallets,
    refreshItemsAndPallets,
    refreshOrder,
    refreshPallets,
    statuses,
    upsertItem,
    users,
  }
}
