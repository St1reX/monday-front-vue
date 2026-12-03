import { onScopeDispose } from 'vue'

import { orderSocketEvents } from '@/sockets/orders/ordersSocketEvents.const'
import { useSocketEvent } from '@/composables/socket/useSocketEvent'
import { useSocketRefreshToast } from '@/composables/socket/useSocketRefreshToast'
import type {
  OrderItemsSocketEvent,
  OrderSocketEvent,
} from '@/types/orders/sockets/orders.socket.types'
import type { WarehouseSocketEvent } from '@/types/warehouse/sockets/warehouse.socket.types'

const refreshDelayMs = 3_000

type UseOrdersMenuOrdersSocketOptions = {
  getCurrentDepartmentSlug: () => string
  hasOrder: (orderId: number) => boolean
  refreshOrder: (orderId: number) => Promise<void>
  refreshOrderItems: (orderId: number) => Promise<void>
  refreshOrders: () => Promise<void>
}

export function useOrdersMenuOrdersSocket({
  getCurrentDepartmentSlug,
  hasOrder,
  refreshOrder,
  refreshOrderItems,
  refreshOrders,
}: UseOrdersMenuOrdersSocketOptions): void {
  const { showSocketRefreshToast } = useSocketRefreshToast()
  let metadataRefreshTimer: ReturnType<typeof window.setTimeout> | undefined
  let ordersRefreshTimer: ReturnType<typeof window.setTimeout> | undefined
  let metadataRefreshDepartmentSlug: string | null = null
  let ordersRefreshDepartmentSlug: string | null = null

  useSocketEvent<OrderSocketEvent>(orderSocketEvents.ordersChanged, ({ orderId, actor }) => {
    if (!hasOrder(orderId)) return

    if (!metadataRefreshTimer) {
      showSocketRefreshToast({
        title: 'Zmieniono dane zamówienia',
        action: 'zmienił dane zamówienia',
        actor,
        refreshDelayMs,
      })
    }
    if (metadataRefreshTimer) window.clearTimeout(metadataRefreshTimer)
    metadataRefreshDepartmentSlug = getCurrentDepartmentSlug()
    metadataRefreshTimer = window.setTimeout(() => {
      metadataRefreshTimer = undefined
      const targetDepartmentSlug = metadataRefreshDepartmentSlug
      metadataRefreshDepartmentSlug = null
      if (targetDepartmentSlug !== getCurrentDepartmentSlug()) return

      void refreshOrder(orderId)
    }, refreshDelayMs)
  })

  useSocketEvent<WarehouseSocketEvent>(orderSocketEvents.ordersChanged, ({ actor }) => {
    scheduleOrdersRefresh('Zmieniono zamówienia działowe', 'zmienił zamówienia działowe', actor)
  })

  useSocketEvent<OrderItemsSocketEvent>(orderSocketEvents.itemsChanged, ({ orderId, actor }) => {
    if (!hasOrder(orderId)) return

    showSocketRefreshToast({
      title: 'Ukończono pozycję zamówienia',
      action: 'ukończył pozycję zamówienia',
      actor,
      refreshDelayMs: 0,
    })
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
    ordersRefreshDepartmentSlug = getCurrentDepartmentSlug()
    ordersRefreshTimer = window.setTimeout(() => {
      ordersRefreshTimer = undefined
      const targetDepartmentSlug = ordersRefreshDepartmentSlug
      ordersRefreshDepartmentSlug = null
      if (targetDepartmentSlug !== getCurrentDepartmentSlug()) return

      void refreshOrders()
    }, refreshDelayMs)
  }

  onScopeDispose(() => {
    if (metadataRefreshTimer) window.clearTimeout(metadataRefreshTimer)
    if (ordersRefreshTimer) window.clearTimeout(ordersRefreshTimer)
  })
}
