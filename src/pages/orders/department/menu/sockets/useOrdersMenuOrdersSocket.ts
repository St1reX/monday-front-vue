import { onScopeDispose } from 'vue'

import { useSocketEvent } from '@/composables/socket/useSocketEvent'
import { useSocketRefreshToast } from '@/composables/sockets/useSocketRefreshToast'
import type { SocketActor } from '@/types/sockets/socket.types'

const refreshDelayMs = 3_000

type OrderEvent = { orderId: number; actor: SocketActor | null }

type UseOrdersMenuOrdersSocketOptions = {
  hasOrder: (orderId: number) => boolean
  refreshOrder: (orderId: number) => Promise<void>
  refreshOrderItems: (orderId: number) => Promise<void>
}

export function useOrdersMenuOrdersSocket({
  hasOrder,
  refreshOrder,
  refreshOrderItems,
}: UseOrdersMenuOrdersSocketOptions): void {
  const { showSocketRefreshToast } = useSocketRefreshToast()
  let metadataRefreshTimer: ReturnType<typeof window.setTimeout> | undefined

  useSocketEvent<OrderEvent>('orders_order_metadata_updated', ({ orderId, actor }) => {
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

  useSocketEvent<OrderEvent>('orders_item_completed', ({ orderId, actor }) => {
    if (!hasOrder(orderId)) return

    showSocketRefreshToast({ title: 'Ukończono pozycję zamówienia', action: 'ukończył pozycję zamówienia', actor, refreshDelayMs: 0 })
    void refreshOrderItems(orderId)
  })

  onScopeDispose(() => {
    if (metadataRefreshTimer) window.clearTimeout(metadataRefreshTimer)
  })
}
