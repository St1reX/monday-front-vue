import { onScopeDispose, type Ref } from 'vue'

import { orderSocketEvents } from '@/sockets/orders/ordersSocketEvents.const'
import { palletSocketEvents } from '@/sockets/pallets/palletsSocketEvents.const'
import { useSocketEvent } from '@/composables/socket/useSocketEvent'
import { useSocketPresence } from '@/composables/socket/useSocketPresence'
import { useSocketRefreshToast } from '@/composables/socket/useSocketRefreshToast'
import type { OrderSocketEvent } from '@/types/orders/sockets/orders.socket.types'
import type { WarehouseSocketEvent } from '@/types/warehouse/sockets/warehouse.socket.types'

const orderPalletsSocketPage = 'orders-pallets'
const refreshDelayMs = 3_000

type UseOrderPalletsSocketOptions = {
  orderId: Readonly<Ref<number>>
  refresh: () => Promise<void>
}

export function useOrderPalletsSocket({ orderId, refresh }: UseOrderPalletsSocketOptions): void {
  const { showSocketRefreshToast } = useSocketRefreshToast()
  let refreshTimer: ReturnType<typeof window.setTimeout> | undefined

  useSocketPresence(orderPalletsSocketPage, () => String(orderId.value || ''))

  useSocketEvent<WarehouseSocketEvent | { orderId: number; actor: WarehouseSocketEvent['actor'] }>(
    palletSocketEvents.changed,
    handleExternalPalletChange,
  )
  useSocketEvent<OrderSocketEvent>(orderSocketEvents.itemsChanged, handleExternalOrderItemCompleted)
  useSocketEvent<OrderSocketEvent>(orderSocketEvents.ordersChanged, handleExternalOrderReadyForWarehouse)
  function handleExternalPalletChange(event: WarehouseSocketEvent | { orderId: number; actor: WarehouseSocketEvent['actor'] }): void {
    const changedOrderId = 'orderId' in event ? event.orderId : event.departmentOrderId
    if (changedOrderId !== orderId.value) return

    showSocketRefreshToast({ title: 'Zmieniono palety', action: 'zmienił układ palet', actor: event.actor, refreshDelayMs })
    scheduleRefresh()
  }

  function handleExternalOrderItemCompleted(event: OrderSocketEvent): void {
    if (event.orderId !== orderId.value) return

    showSocketRefreshToast({
      title: 'Pozycja została ukończona',
      action: 'ukończył pozycję',
      actor: event.actor,
      refreshDelayMs,
    })
    scheduleRefresh()
  }

  function handleExternalOrderReadyForWarehouse(event: OrderSocketEvent): void {
    if (event.orderId !== orderId.value) return

    showSocketRefreshToast({
      title: 'Zamówienie przekazano do magazynu',
      action: 'przekazał zamówienie do magazynu',
      actor: event.actor,
      refreshDelayMs,
    })
    scheduleRefresh()
  }

  function scheduleRefresh(): void {
    if (refreshTimer) {
      window.clearTimeout(refreshTimer)
    }

    refreshTimer = window.setTimeout(() => {
      refreshTimer = undefined
      void refresh()
    }, refreshDelayMs)
  }

  onScopeDispose(() => {
    if (refreshTimer) {
      window.clearTimeout(refreshTimer)
    }
  })
}
