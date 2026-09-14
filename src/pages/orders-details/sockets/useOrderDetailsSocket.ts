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

type PalletContentsUpdatedEvent = {
  orderId: number
  palletIds: number[]
  itemIds: number[]
  updatedBy: number
}

type PalletChangedEvent = {
  orderId: number
  palletId: number
}

type UseOrderDetailsSocketOptions = {
  departmentSlug: Readonly<Ref<string>>
  orderId: Readonly<Ref<number>>
  refresh: () => Promise<void>
  refreshPallets: (orderId: number) => Promise<void>
  refreshOrder: (orderId: number) => Promise<void>
}

export function useOrderDetailsSocket({
  departmentSlug,
  orderId,
  refresh,
  refreshPallets,
  refreshOrder,
}: UseOrderDetailsSocketOptions) {
  const toast = useAppToast()
  const lockedItemIds = ref(new Set<number>())
  let refreshTimer: ReturnType<typeof window.setTimeout> | undefined
  let palletsRefreshTimer: ReturnType<typeof window.setTimeout> | undefined
  let orderRefreshTimer: ReturnType<typeof window.setTimeout> | undefined

  const orderSocketTab = computed(() =>
    Number.isFinite(orderId.value) && orderId.value > 0 ? String(orderId.value) : null,
  )
  const departmentOrderSocketPage = computed(() =>
    departmentSlug.value ? `${departmentSlug.value}-orders-details` : null,
  )
  useSocketPresence(orderDetailsSocketPage, orderSocketTab)
  useSocketPresence(departmentOrderSocketPage, orderSocketTab)

  useSocketEvent<OrderItemChangedEvent>('orders_item_created', handleExternalItemChange)
  useSocketEvent<OrderItemChangedEvent>('orders_item_updated', handleExternalItemChange)
  useSocketEvent<OrderItemChangedEvent>('orders_item_deleted', handleExternalItemChange)
  useSocketEvent<PalletContentsUpdatedEvent>('pallets_pallet_contents_updated', handleExternalPalletContentsChange)
  useSocketEvent<PalletChangedEvent>('pallets_pallet_created', handleExternalPalletCreated)
  useSocketEvent<PalletChangedEvent>('pallets_pallet_updated', handleExternalPalletUpdated)
  useSocketEvent<PalletChangedEvent>('pallets_pallet_deleted', handleExternalPalletDeleted)
  useSocketEvent<PalletChangedEvent>('pallets_pallet_ready', handleExternalPalletReady)
  useSocketEvent<{ orderId: number }>('orders_order_metadata_updated', handleExternalOrderMetadataChange)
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

  function handleExternalPalletContentsChange(event: PalletContentsUpdatedEvent): void {
    if (event.orderId !== orderId.value) return

    const isRefreshAlreadyScheduled = Boolean(refreshTimer)
    event.itemIds.forEach(lockItem)
    if (!isRefreshAlreadyScheduled) {
      const itemCount = event.itemIds.length
      toast.warning(
        'Zmieniono pozycje palety',
        `${itemCount} ${itemCount === 1 ? 'wiersz został zablokowany' : 'wiersze zostały zablokowane'}. Odświeżę dane za 5 sekund.`,
      )
    }
    scheduleRefresh()
  }

  function handleExternalPalletCreated(event: PalletChangedEvent): void {
    if (event.orderId !== orderId.value) return

    schedulePalletsRefresh('Dodano paletę')
  }

  function handleExternalPalletUpdated(event: PalletChangedEvent): void {
    if (event.orderId !== orderId.value) return

    schedulePalletsRefresh('Zmieniono dane palety')
  }

  function handleExternalPalletDeleted(event: PalletChangedEvent): void {
    if (event.orderId !== orderId.value) return

    schedulePalletsRefresh('Usunięto paletę')
  }

  function handleExternalPalletReady(event: PalletChangedEvent): void {
    if (event.orderId !== orderId.value) return

    schedulePalletsRefresh('Paleta została zgłoszona jako gotowa')
  }

  function handleExternalOrderMetadataChange(event: { orderId: number }): void {
    if (event.orderId !== orderId.value) return

    if (!orderRefreshTimer) {
      toast.warning('Zmieniono dane zamówienia', 'Odświeżę dane za 5 sekund.')
    }
    if (orderRefreshTimer) window.clearTimeout(orderRefreshTimer)
    orderRefreshTimer = window.setTimeout(() => {
      orderRefreshTimer = undefined
      void refreshOrder(orderId.value)
    }, refreshDelayMs)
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

  function schedulePalletsRefresh(toastTitle: string): void {
    const isRefreshAlreadyScheduled = Boolean(palletsRefreshTimer)
    if (!isRefreshAlreadyScheduled) {
      toast.warning(toastTitle, 'Odświeżę listę palet za 5 sekund.')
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
