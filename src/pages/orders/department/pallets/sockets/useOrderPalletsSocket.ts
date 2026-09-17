import { onScopeDispose, type Ref } from 'vue'

import { useSocketEvent } from '@/composables/socket/useSocketEvent'
import { useSocketPresence } from '@/composables/socket/useSocketPresence'
import { useSocketRefreshToast } from '@/composables/sockets/useSocketRefreshToast'
import type { SocketActor } from '@/types/sockets/socket.types'

const orderPalletsSocketPage = 'orders-pallets'
const refreshDelayMs = 3_000

type PalletChangedEvent = {
  orderId: number
  palletId: number
  actor: SocketActor | null
}

type PalletContentsUpdatedEvent = {
  orderId: number
  palletIds: number[]
  itemIds: number[]
  actor: SocketActor | null
}

type UseOrderPalletsSocketOptions = {
  orderId: Readonly<Ref<number>>
  refresh: () => Promise<void>
}

export function useOrderPalletsSocket({ orderId, refresh }: UseOrderPalletsSocketOptions): void {
  const { showSocketRefreshToast } = useSocketRefreshToast()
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

    showSocketRefreshToast({ title: 'Dodano paletę', action: 'dodał paletę', actor: event.actor, refreshDelayMs })
    scheduleRefresh()
  }

  function handleExternalPalletUpdated(event: PalletChangedEvent): void {
    if (event.orderId !== orderId.value) return

    showSocketRefreshToast({ title: 'Zmieniono dane palety', action: 'zmienił dane palety', actor: event.actor, refreshDelayMs })
    scheduleRefresh()
  }

  function handleExternalPalletDeleted(event: PalletChangedEvent): void {
    if (event.orderId !== orderId.value) return

    showSocketRefreshToast({ title: 'Usunięto paletę', action: 'usunął paletę', actor: event.actor, refreshDelayMs })
    scheduleRefresh()
  }

  function handleExternalPalletReady(event: PalletChangedEvent): void {
    if (event.orderId !== orderId.value) return

    showSocketRefreshToast({ title: 'Paleta została ukończona', action: 'ukończył paletę', actor: event.actor, refreshDelayMs })
    scheduleRefresh()
  }

  function handleExternalPalletContentsUpdated(event: PalletContentsUpdatedEvent): void {
    if (event.orderId !== orderId.value) return

    showSocketRefreshToast({ title: 'Zmieniono pozycje palety', action: 'zmienił pozycje palety', actor: event.actor, refreshDelayMs })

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
