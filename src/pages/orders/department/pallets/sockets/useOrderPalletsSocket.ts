import { onScopeDispose, type Ref } from 'vue'

import { useSocketEvent } from '@/composables/socket/useSocketEvent'
import { useSocketPresence } from '@/composables/socket/useSocketPresence'
import { useSocketRefreshToast } from '@/composables/sockets/useSocketRefreshToast'
import type { OrderPalletContentsSocketEvent, OrderPalletSocketEvent, OrderSocketEvent } from '@/types/orders/sockets/orders.socket.types'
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

  useSocketEvent<OrderPalletSocketEvent>('pallets_pallet_created', handleExternalPalletCreated)
  useSocketEvent<OrderPalletSocketEvent>('pallets_pallet_updated', handleExternalPalletUpdated)
  useSocketEvent<OrderPalletSocketEvent>('pallets_pallet_deleted', handleExternalPalletDeleted)
  useSocketEvent<OrderPalletSocketEvent>('pallets_pallet_ready', handleExternalPalletReady)
  useSocketEvent<OrderPalletContentsSocketEvent>(
    'pallets_pallet_contents_updated',
    handleExternalPalletContentsUpdated,
  )
  useSocketEvent<OrderSocketEvent>('orders_item_completed', handleExternalOrderItemCompleted)
  useSocketEvent<OrderSocketEvent>('orders_order_ready_for_warehouse', handleExternalOrderReadyForWarehouse)
  useSocketEvent<WarehouseSocketEvent>(
    'warehouse_pallet_department_order_assigned',
    handlePalletAssignmentChange,
  )
  useSocketEvent<WarehouseSocketEvent>(
    'warehouse_pallet_department_order_unassigned',
    handlePalletAssignmentChange,
  )

  function handleExternalPalletCreated(event: OrderPalletSocketEvent): void {
    if (event.orderId !== orderId.value) return

    showSocketRefreshToast({ title: 'Dodano paletę', action: 'dodał paletę', actor: event.actor, refreshDelayMs })
    scheduleRefresh()
  }

  function handleExternalPalletUpdated(event: OrderPalletSocketEvent): void {
    if (event.orderId !== orderId.value) return

    showSocketRefreshToast({ title: 'Zmieniono dane palety', action: 'zmienił dane palety', actor: event.actor, refreshDelayMs })
    scheduleRefresh()
  }

  function handleExternalPalletDeleted(event: OrderPalletSocketEvent): void {
    if (event.orderId !== orderId.value) return

    showSocketRefreshToast({ title: 'Usunięto paletę', action: 'usunął paletę', actor: event.actor, refreshDelayMs })
    scheduleRefresh()
  }

  function handleExternalPalletReady(event: OrderPalletSocketEvent): void {
    if (event.orderId !== orderId.value) return

    showSocketRefreshToast({ title: 'Paleta została ukończona', action: 'ukończył paletę', actor: event.actor, refreshDelayMs })
    scheduleRefresh()
  }

  function handleExternalPalletContentsUpdated(event: OrderPalletContentsSocketEvent): void {
    if (event.orderId !== orderId.value) return

    showSocketRefreshToast({ title: 'Zmieniono pozycje palety', action: 'zmienił pozycje palety', actor: event.actor, refreshDelayMs })

    scheduleRefresh()
  }

  function handleExternalOrderItemCompleted(event: OrderSocketEvent): void {
    if (event.orderId !== orderId.value) return

    showSocketRefreshToast({ title: 'Pozycja została ukończona', action: 'ukończył pozycję', actor: event.actor, refreshDelayMs })
    scheduleRefresh()
  }

  function handleExternalOrderReadyForWarehouse(event: OrderSocketEvent): void {
    if (event.orderId !== orderId.value) return

    showSocketRefreshToast({ title: 'Zamówienie przekazano do magazynu', action: 'przekazał zamówienie do magazynu', actor: event.actor, refreshDelayMs })
    scheduleRefresh()
  }

  function handlePalletAssignmentChange(event: WarehouseSocketEvent): void {
    if (event.departmentOrderId !== orderId.value) return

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
