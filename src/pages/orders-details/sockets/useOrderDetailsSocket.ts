import { computed, onScopeDispose, ref, type Ref } from 'vue'

import { useSocketEvent } from '@/composables/socket/useSocketEvent'
import { useSocketPresence } from '@/composables/socket/useSocketPresence'
import { useAppToast } from '@/composables/useAppToast'

const orderDetailsSocketPage = 'orders-details'
const refreshDelayMs = 5_000

type OrderItemChangedEvent = {
  orderId: number
  itemId: number
  updatedBy: number
}

type ProductModifiedEvent = {
  productId: number
  itemIds: number[]
}

type UseOrderDetailsSocketOptions = {
  orderId: Readonly<Ref<number>>
  refresh: () => Promise<void>
}

export function useOrderDetailsSocket({ orderId, refresh }: UseOrderDetailsSocketOptions) {
  const toast = useAppToast()
  const lockedItemIds = ref(new Set<number>())
  let refreshTimer: ReturnType<typeof window.setTimeout> | undefined

  const orderSocketTab = computed(() =>
    Number.isFinite(orderId.value) && orderId.value > 0 ? String(orderId.value) : null,
  )
  useSocketPresence(orderDetailsSocketPage, orderSocketTab)

  useSocketEvent<OrderItemChangedEvent>('orders_item_created', handleExternalItemChange)
  useSocketEvent<OrderItemChangedEvent>('orders_item_updated', handleExternalItemChange)
  useSocketEvent<OrderItemChangedEvent>('orders_item_deleted', handleExternalItemChange)
  useSocketEvent<OrderItemChangedEvent>('orders_item_pallet_changed', handleExternalItemChange)
  useSocketEvent<ProductModifiedEvent>('products_product_modified', handleExternalProductChange)

  function handleItemConflict(itemId: number): void {
    lockItem(itemId)
    scheduleRefresh()
  }

  function handleExternalItemChange(event: OrderItemChangedEvent): void {
    if (event.orderId !== orderId.value) return

    handleExternalRowsChange(event.itemId)
  }

  function handleExternalProductChange(event: ProductModifiedEvent): void {
    event.itemIds.forEach(handleExternalRowsChange)
  }

  function handleExternalRowsChange(itemId: number): void {
    const isRefreshAlreadyScheduled = Boolean(refreshTimer)
    lockItem(itemId)
    if (!isRefreshAlreadyScheduled) {
      toast.warning('Pozycja została zmieniona', 'Odświeżę dane za 5 sekund.')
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

  onScopeDispose(() => {
    if (refreshTimer) {
      window.clearTimeout(refreshTimer)
    }
  })

  return {
    handleItemConflict,
    lockedItemIds,
  }
}
