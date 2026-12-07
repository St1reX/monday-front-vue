import { computed, onScopeDispose, ref, type Ref } from 'vue'

import { orderSocketEvents } from '@/sockets/orders/ordersSocketEvents.const'
import { palletSocketEvents } from '@/sockets/pallets/palletsSocketEvents.const'
import { useSocketEvent } from '@/composables/socket/useSocketEvent'
import { useSocketPresence } from '@/composables/socket/useSocketPresence'
import { useSocketRefreshToast } from '@/composables/socket/useSocketRefreshToast'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import type {
  OrderItemsSocketEvent,
  OrderSocketEvent,
} from '@/types/orders/sockets/orders.socket.types'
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

  useSocketEvent<OrderItemsSocketEvent>(orderSocketEvents.itemsChanged, handleExternalItemChange)
  useSocketEvent<
    WarehouseSocketEvent | { orderId: number; itemIds?: number[]; actor: WarehouseSocketEvent['actor'] }
  >(
    palletSocketEvents.changed,
    handleExternalPalletChange,
  )
  useSocketEvent<OrderSocketEvent>(orderSocketEvents.ordersChanged, handleExternalOrderMetadataChange)
  useSocketEvent<WarehouseSocketEvent>(orderSocketEvents.ordersChanged, handleWarehouseDepartmentOrdersChange)

  function handleItemConflict(itemId: number): void {
    lockItem(itemId)
    scheduleRefresh()
  }

  function handleExternalItemChange(event: OrderItemsSocketEvent): void {
    if (event.orderId !== orderId.value) return

    event.itemIds.forEach((itemId) => handleExternalRowsChange(itemId, event.actor))
  }

  function handleExternalPalletChange(
    event: WarehouseSocketEvent | { orderId: number; itemIds?: number[]; actor: WarehouseSocketEvent['actor'] },
  ): void {
    const changedOrderId = 'orderId' in event ? event.orderId : event.departmentOrderId
    if (changedOrderId !== orderId.value) return

    if ('itemIds' in event && event.itemIds?.length) {
      event.itemIds.forEach((itemId) => handleExternalRowsChange(itemId, event.actor))
      return
    }

    schedulePalletsRefresh('Zmieniono palety', 'zmienił układ palet', event.actor)
  }

  function handleExternalOrderMetadataChange(event: OrderSocketEvent): void {
    if (event.orderId !== orderId.value) return

    scheduleOrderRefresh('Zmieniono dane zamówienia', 'zmienił dane zamówienia', event.actor)
  }

  function handleWarehouseDepartmentOrdersChange(event: WarehouseSocketEvent): void {
    if (event.departmentOrderId !== orderId.value) return

    scheduleOrderRefresh(
      'Zmieniono zamówienie działowe',
      'zmienił zamówienie działowe',
      event.actor,
    )
  }

  function scheduleOrderRefresh(
    title: string,
    action: string,
    actor: OrderSocketEvent['actor'],
  ): void {
    if (!orderRefreshTimer) {
      showSocketRefreshToast({ title, action, actor, refreshDelayMs })
    }
    if (orderRefreshTimer) window.clearTimeout(orderRefreshTimer)
    orderRefreshTimer = window.setTimeout(() => {
      orderRefreshTimer = undefined
      void refreshOrder(orderId.value)
    }, refreshDelayMs)
  }

  function handleExternalRowsChange(itemId: number, actor: OrderSocketEvent['actor']): void {
    const isRefreshAlreadyScheduled = Boolean(refreshTimer)
    // Wiersz pozostaje zablokowany do pobrania aktualnych danych, aby użytkownik
    // nie wykonał kolejnej operacji na stanie sprzed zewnętrznej zmiany.
    lockItem(itemId)
    if (!isRefreshAlreadyScheduled) {
      showSocketRefreshToast({
        title: 'Zmieniono pozycję zamówienia',
        action: 'zmienił pozycję zamówienia',
        actor,
        refreshDelayMs,
      })
    }
    scheduleRefresh()
  }

  function lockItem(itemId: number): void {
    lockedItemIds.value = new Set(lockedItemIds.value).add(itemId)
  }

  function scheduleRefresh(): void {
    // Kolejne zdarzenia przesuwają wspólne odświeżenie. Zebrane blokady wierszy
    // zdejmujemy dopiero po udanym pobraniu danych; przy błędzie przeładowujemy stronę.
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

  function schedulePalletsRefresh(
    toastTitle: string,
    action: string,
    actor: OrderSocketEvent['actor'],
  ): void {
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
