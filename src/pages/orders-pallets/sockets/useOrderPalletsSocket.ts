import { onScopeDispose, type Ref } from 'vue'

import { useSocketEvent } from '@/composables/socket/useSocketEvent'
import { useSocketPresence } from '@/composables/socket/useSocketPresence'
import { useAppToast } from '@/composables/useAppToast'

const orderPalletsSocketPage = 'orders-pallets'
const refreshDelayMs = 250

type PalletChangedEvent = {
  orderId: number
  palletId: number
  createdBy?: number
  updatedBy?: number
  deletedBy?: number
}

type PalletContentsUpdatedEvent = {
  orderId: number
  palletIds: number[]
  itemIds: number[]
  updatedBy: number
}

type UseOrderPalletsSocketOptions = {
  orderId: Readonly<Ref<number>>
  refresh: () => Promise<void>
}

export function useOrderPalletsSocket({ orderId, refresh }: UseOrderPalletsSocketOptions): void {
  const toast = useAppToast()
  let refreshTimer: ReturnType<typeof window.setTimeout> | undefined

  useSocketPresence(orderPalletsSocketPage, () => String(orderId.value || ''))

  useSocketEvent<PalletChangedEvent>('pallets_pallet_created', handleExternalPalletCreated)
  useSocketEvent<PalletChangedEvent>('pallets_pallet_updated', handleExternalPalletUpdated)
  useSocketEvent<PalletChangedEvent>('pallets_pallet_deleted', handleExternalPalletDeleted)
  useSocketEvent<PalletChangedEvent>('pallets_pallet_ready', handleExternalPalletReady)
  useSocketEvent<PalletContentsUpdatedEvent>(
    'pallets_pallet_contents_updated',
    handleExternalPalletContentsUpdated,
  )

  function handleExternalPalletCreated(event: PalletChangedEvent): void {
    if (event.orderId !== orderId.value) return

    toast.info('Dodano paletę', 'Odświeżam dane palet.')
    scheduleRefresh()
  }

  function handleExternalPalletUpdated(event: PalletChangedEvent): void {
    if (event.orderId !== orderId.value) return

    toast.info('Zmieniono dane palety', 'Odświeżam dane palet.')
    scheduleRefresh()
  }

  function handleExternalPalletDeleted(event: PalletChangedEvent): void {
    if (event.orderId !== orderId.value) return

    toast.info('Usunięto paletę', 'Odświeżam dane palet.')
    scheduleRefresh()
  }

  function handleExternalPalletReady(event: PalletChangedEvent): void {
    if (event.orderId !== orderId.value) return

    toast.info('Paleta została zgłoszona jako gotowa', 'Odświeżam dane palet.')
    scheduleRefresh()
  }

  function handleExternalPalletContentsUpdated(event: PalletContentsUpdatedEvent): void {
    if (event.orderId !== orderId.value) return

    const itemCount = event.itemIds.length
    toast.info(
      'Zmieniono pozycje palety',
      itemCount === 1 ? 'Zmieniono 1 pozycję. Odświeżam dane palet.' : `Zmieniono ${itemCount} pozycji. Odświeżam dane palet.`,
    )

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
