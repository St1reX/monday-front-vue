import { onScopeDispose } from 'vue'

import { useSocketEvent } from '@/composables/socket/useSocketEvent'
import { useSocketRefreshToast } from '@/composables/sockets/useSocketRefreshToast'
import type { OrderSocketEvent } from '@/types/orders/sockets/orders.socket.types'
import type { WarehouseSocketEvent } from '@/types/warehouse/sockets/warehouse.socket.types'

const refreshDelayMs = 3_000

type UseOrdersMenuOrdersSocketOptions = {
  hasOrder: (orderId: number) => boolean
  refreshOrder: (orderId: number) => Promise<void>
  refreshOrderItems: (orderId: number) => Promise<void>
  refreshOrders: () => Promise<void>
}

export function useOrdersMenuOrdersSocket({
  hasOrder,
  refreshOrder,
  refreshOrderItems,
  refreshOrders,
}: UseOrdersMenuOrdersSocketOptions): void {
  const { showSocketRefreshToast } = useSocketRefreshToast()
  let metadataRefreshTimer: ReturnType<typeof window.setTimeout> | undefined
  let ordersRefreshTimer: ReturnType<typeof window.setTimeout> | undefined

  useSocketEvent<OrderSocketEvent>('orders_order_updated', ({ orderId, actor }) => {
    if (!hasOrder(orderId)) return

    if (!metadataRefreshTimer) {
      showSocketRefreshToast({ title: 'Zmieniono dane zamówienia', action: 'zmienił dane zamówienia', actor, refreshDelayMs })
    }
    if (metadataRefreshTimer) window.clearTimeout(metadataRefreshTimer)
    metadataRefreshTimer = window.setTimeout(() => {
      metadataRefreshTimer = undefined
      void refreshOrder(orderId)
    }, refreshDelayMs)
  })

  useSocketEvent<WarehouseSocketEvent>('warehouse_department_orders_created', ({ actor }) => {
    scheduleOrdersRefresh('Utworzono zamówienia działowe', 'przekazał braki do produkcji', actor)
  })

  useSocketEvent<WarehouseSocketEvent>('warehouse_department_orders_archived', ({ actor }) => {
    scheduleOrdersRefresh('Zarchiwizowano zamówienia działowe', 'zakończył realizację zamówienia', actor)
  })

  useSocketEvent<OrderSocketEvent>('orders_item_completed', ({ orderId, actor }) => {
    if (!hasOrder(orderId)) return

    showSocketRefreshToast({ title: 'Ukończono pozycję zamówienia', action: 'ukończył pozycję zamówienia', actor, refreshDelayMs: 0 })
    void refreshOrderItems(orderId)
  })

  function scheduleOrdersRefresh(
    title: string,
    action: string,
    actor: WarehouseSocketEvent['actor'],
  ): void {
    if (!ordersRefreshTimer) {
      showSocketRefreshToast({ title, action, actor, refreshDelayMs })
    }
    if (ordersRefreshTimer) window.clearTimeout(ordersRefreshTimer)
    ordersRefreshTimer = window.setTimeout(() => {
      ordersRefreshTimer = undefined
      void refreshOrders()
    }, refreshDelayMs)
  }

  onScopeDispose(() => {
    if (metadataRefreshTimer) window.clearTimeout(metadataRefreshTimer)
    if (ordersRefreshTimer) window.clearTimeout(ordersRefreshTimer)
  })
}
