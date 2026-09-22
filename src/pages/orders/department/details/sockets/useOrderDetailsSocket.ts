import { computed, onScopeDispose, ref, type Ref } from 'vue'

import { useSocketEvent } from '@/composables/socket/useSocketEvent'
import { useSocketPresence } from '@/composables/socket/useSocketPresence'
import { useSocketRefreshToast } from '@/composables/sockets/useSocketRefreshToast'
import { useAppToast } from '@/composables/useAppToast'
import type { OrderItemSocketEvent, OrderPalletContentsSocketEvent, OrderPalletSocketEvent, OrderSocketEvent } from '@/types/orders/sockets/orders.socket.types'
import type { ProductOrderModifiedSocketEvent } from '@/types/products/sockets/products.socket.types'
import type { WarehouseSocketEvent } from '@/types/warehouse/sockets/warehouse.socket.types'

const orderDetailsSocketPage = 'orders-details'
const refreshDelayMs = 3_000

type UseOrderDetailsSocketOptions = {
  orderId: Readonly<Ref<number>>
  refresh: () => Promise<void>
  refreshPallets: (orderId: number) => Promise<void>
  refreshOrder: (orderId: number) => Promise<void>
}

export function useOrderDetailsSocket({
  orderId,
  refresh,
  refreshPallets,
  refreshOrder,
}: UseOrderDetailsSocketOptions) {
  const toast = useAppToast()
  const { showSocketRefreshToast } = useSocketRefreshToast()
  const lockedItemIds = ref(new Set<number>())
  let refreshTimer: ReturnType<typeof window.setTimeout> | undefined
  let palletsRefreshTimer: ReturnType<typeof window.setTimeout> | undefined
  let orderRefreshTimer: ReturnType<typeof window.setTimeout> | undefined

  const orderSocketTab = computed(() =>
    Number.isFinite(orderId.value) && orderId.value > 0 ? String(orderId.value) : null,
  )
  useSocketPresence(orderDetailsSocketPage, orderSocketTab)

  useSocketEvent<OrderItemSocketEvent>('orders_item_updated', handleExternalItemChange)
  useSocketEvent<OrderItemSocketEvent>('orders_item_completed', handleExternalItemChange)
  useSocketEvent<OrderPalletContentsSocketEvent>('pallets_pallet_contents_updated', handleExternalPalletContentsChange)
  useSocketEvent<OrderPalletSocketEvent>('pallets_pallet_created', handleExternalPalletCreated)
  useSocketEvent<OrderPalletSocketEvent>('pallets_pallet_updated', handleExternalPalletUpdated)
  useSocketEvent<OrderPalletSocketEvent>('pallets_pallet_deleted', handleExternalPalletDeleted)
  useSocketEvent<OrderPalletSocketEvent>('pallets_pallet_ready', handleExternalPalletReady)
  useSocketEvent<OrderSocketEvent>(
    'orders_order_updated',
    handleExternalOrderMetadataChange,
  )
  useSocketEvent<OrderSocketEvent>(
    'orders_order_ready_for_warehouse',
    (event) => handleExternalOrderMetadataChange(event),
  )
  useSocketEvent<ProductOrderModifiedSocketEvent>('products_product_modified', handleExternalProductChange)
  useSocketEvent<WarehouseSocketEvent>('warehouse_department_orders_created', (event) => {
    handleWarehouseDepartmentOrdersChange(event, true)
  })
  useSocketEvent<WarehouseSocketEvent>('warehouse_department_orders_archived', (event) => {
    handleWarehouseDepartmentOrdersChange(event, false)
  })
  useSocketEvent<WarehouseSocketEvent>(
    'warehouse_pallet_department_order_assigned',
    handleWarehousePalletAssignmentChange,
  )
  useSocketEvent<WarehouseSocketEvent>(
    'warehouse_pallet_department_order_unassigned',
    handleWarehousePalletAssignmentChange,
  )

  function handleItemConflict(itemId: number): void {
    lockItem(itemId)
    scheduleRefresh()
  }

  function handleExternalItemChange(event: OrderItemSocketEvent): void {
    if (event.orderId !== orderId.value) return

    handleExternalRowsChange(event.itemId, event.actor)
  }

  function handleExternalProductChange(event: ProductOrderModifiedSocketEvent): void {
    event.itemIds.forEach((itemId) => handleExternalRowsChange(itemId, event.actor))
  }

  function handleExternalPalletContentsChange(event: OrderPalletContentsSocketEvent): void {
    if (event.orderId !== orderId.value) return

    const isRefreshAlreadyScheduled = Boolean(refreshTimer)
    event.itemIds.forEach(lockItem)
    if (!isRefreshAlreadyScheduled) {
      showSocketRefreshToast({ title: 'Zmieniono pozycje palety', action: 'zmienił pozycje palety', actor: event.actor, refreshDelayMs })
    }
    scheduleRefresh()
  }

  function handleExternalPalletCreated(event: OrderPalletSocketEvent): void {
    if (event.orderId !== orderId.value) return

    schedulePalletsRefresh('Dodano paletę', 'dodał paletę', event.actor)
  }

  function handleExternalPalletUpdated(event: OrderPalletSocketEvent): void {
    if (event.orderId !== orderId.value) return

    schedulePalletsRefresh('Zmieniono dane palety', 'zmienił dane palety', event.actor)
  }

  function handleExternalPalletDeleted(event: OrderPalletSocketEvent): void {
    if (event.orderId !== orderId.value) return

    schedulePalletsRefresh('Usunięto paletę', 'usunął paletę', event.actor)
  }

  function handleExternalPalletReady(event: OrderPalletSocketEvent): void {
    if (event.orderId !== orderId.value) return

    schedulePalletsRefresh('Paleta została zgłoszona jako gotowa', 'zgłosił paletę jako gotową', event.actor)
  }

  function handleExternalOrderMetadataChange(event: OrderSocketEvent): void {
    if (event.orderId !== orderId.value) return

    scheduleOrderRefresh('Zmieniono dane zamówienia', 'zmienił dane zamówienia', event.actor)
  }

  function handleWarehouseDepartmentOrdersChange(event: WarehouseSocketEvent, isCreated: boolean): void {
    if (event.departmentOrderId !== orderId.value) return

    scheduleOrderRefresh(
      isCreated ? 'Utworzono zamówienie działowe' : 'Zarchiwizowano zamówienie działowe',
      isCreated ? 'przekazał braki do produkcji' : 'zakończył realizację zamówienia',
      event.actor,
    )
  }

  function scheduleOrderRefresh(title: string, action: string, actor: OrderSocketEvent['actor']): void {
    if (!orderRefreshTimer) {
      showSocketRefreshToast({ title, action, actor, refreshDelayMs })
    }
    if (orderRefreshTimer) window.clearTimeout(orderRefreshTimer)
    orderRefreshTimer = window.setTimeout(() => {
      orderRefreshTimer = undefined
      void refreshOrder(orderId.value)
    }, refreshDelayMs)
  }

  function handleWarehousePalletAssignmentChange(event: WarehouseSocketEvent): void {
    if (event.departmentOrderId !== orderId.value) return

    schedulePalletsRefresh('Zmieniono przypisanie palety magazynowej', 'zmienił przypisanie palety', event.actor)
  }

  function handleExternalRowsChange(itemId: number, actor: OrderSocketEvent['actor']): void {
    const isRefreshAlreadyScheduled = Boolean(refreshTimer)
    lockItem(itemId)
    if (!isRefreshAlreadyScheduled) {
      showSocketRefreshToast({ title: 'Zmieniono pozycję zamówienia', action: 'zmienił pozycję zamówienia', actor, refreshDelayMs })
    }
    scheduleRefresh()
  }

  function lockItem(itemId: number): void {
    lockedItemIds.value = new Set(lockedItemIds.value).add(itemId)
  }

  function scheduleRefresh(): void {
    if (refreshTimer) {
      window.clearTimeout(refreshTimer)
    }

    refreshTimer = window.setTimeout(() => {
      refreshTimer = undefined
      void refresh()
        .then(() => {
          lockedItemIds.value = new Set()
          toast.success('Dane zostały odświeżone', 'Pobrano aktualny stan pozycji zamówienia.')
        })
        .catch(() => {
          toast.error(
            'Wykryto niespójność danych',
            'Nie udało się pobrać aktualnego stanu. Strona zostanie odświeżona.',
          )
          window.setTimeout(() => window.location.reload(), 1_500)
        })
    }, refreshDelayMs)
  }

  function schedulePalletsRefresh(toastTitle: string, action: string, actor: OrderSocketEvent['actor']): void {
    const isRefreshAlreadyScheduled = Boolean(palletsRefreshTimer)
    if (!isRefreshAlreadyScheduled) {
      showSocketRefreshToast({ title: toastTitle, action, actor, refreshDelayMs })
    }

    if (palletsRefreshTimer) {
      window.clearTimeout(palletsRefreshTimer)
    }
    palletsRefreshTimer = window.setTimeout(() => {
      palletsRefreshTimer = undefined
      void refreshPallets(orderId.value).catch(() => {
        toast.error('Nie udało się odświeżyć palet', 'Odśwież stronę, aby pobrać aktualne dane.')
      })
    }, refreshDelayMs)
  }

  onScopeDispose(() => {
    if (refreshTimer) {
      window.clearTimeout(refreshTimer)
    }
    if (palletsRefreshTimer) {
      window.clearTimeout(palletsRefreshTimer)
    }
    if (orderRefreshTimer) {
      window.clearTimeout(orderRefreshTimer)
    }
  })

  return {
    handleItemConflict,
    lockedItemIds,
  }
}
