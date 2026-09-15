import { onScopeDispose } from 'vue'

import { useSocketEvent } from '@/composables/socket/useSocketEvent'
import { useAppToast } from '@/composables/useAppToast'

const refreshDelayMs = 5_000

type OrderEvent = { orderId: number }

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
  const toast = useAppToast()
  let metadataRefreshTimer: ReturnType<typeof window.setTimeout> | undefined

  useSocketEvent<OrderEvent>('orders_order_metadata_updated', ({ orderId }) => {
    if (!hasOrder(orderId)) return

    if (!metadataRefreshTimer) {
      toast.warning('Zmieniono dane zamówienia', 'Odświeżę dane za 5 sekund.')
    }
    if (metadataRefreshTimer) window.clearTimeout(metadataRefreshTimer)
    metadataRefreshTimer = window.setTimeout(() => {
      metadataRefreshTimer = undefined
      void refreshOrder(orderId)
    }, refreshDelayMs)
  })

  useSocketEvent<OrderEvent>('orders_item_completed', ({ orderId }) => {
    if (!hasOrder(orderId)) return

    toast.success('Ukończono pozycję zamówienia', 'Aktualizuję licznik ukończenia.')
    void refreshOrderItems(orderId)
  })

  onScopeDispose(() => {
    if (metadataRefreshTimer) window.clearTimeout(metadataRefreshTimer)
  })
}
