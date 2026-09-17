import { computed, onScopeDispose, ref, type Ref } from 'vue'

import { useSocketEvent } from '@/composables/socket/useSocketEvent'
import { useSocketPresence } from '@/composables/socket/useSocketPresence'
import { useSocketRefreshToast } from '@/composables/sockets/useSocketRefreshToast'
import { useAppToast } from '@/composables/useAppToast'
import type { SocketActor } from '@/types/sockets/socket.types'

const refreshDelayMs = 3_000

type ShortageChangedEvent = {
  shortageId: number
  actor: SocketActor | null
}

type ProductModifiedEvent = {
  productId: number
  shortageIds: number[]
  actor: SocketActor | null
}

type UseShortagesSocketOptions = {
  departmentSlug: Readonly<Ref<string>>
  refresh: () => Promise<void>
}

export function useShortagesSocket({ departmentSlug, refresh }: UseShortagesSocketOptions) {
  const toast = useAppToast()
  const { showSocketRefreshToast } = useSocketRefreshToast()
  const lockedShortageIds = ref(new Set<number>())
  let refreshTimer: ReturnType<typeof window.setTimeout> | undefined

  const shortageSocketPage = computed(() =>
    departmentSlug.value ? `${departmentSlug.value}-braki` : null,
  )
  useSocketPresence(shortageSocketPage)

  useSocketEvent<ShortageChangedEvent>('shortages_shortage_created', handleExternalShortageChange)
  useSocketEvent<ShortageChangedEvent>('shortages_shortage_updated', handleExternalShortageChange)
  useSocketEvent<ShortageChangedEvent>('shortages_shortage_archived', handleExternalShortageChange)
  useSocketEvent<ProductModifiedEvent>('products_product_modified', handleExternalProductChange)

  function handleShortageConflict(shortageId: number): void {
    lockShortage(shortageId)
    scheduleRefresh()
  }

  function handleExternalShortageChange(event: ShortageChangedEvent): void {
    handleExternalRowsChange(event.shortageId, event.actor)
  }

  function handleExternalProductChange(event: ProductModifiedEvent): void {
    event.shortageIds.forEach((shortageId) => handleExternalRowsChange(shortageId, event.actor))
  }

  function handleExternalRowsChange(shortageId: number, actor: SocketActor | null): void {
    const isRefreshAlreadyScheduled = Boolean(refreshTimer)
    lockShortage(shortageId)
    if (!isRefreshAlreadyScheduled) {
      showSocketRefreshToast({ title: 'Zmieniono listę braków', action: 'zmienił dane braku', actor, refreshDelayMs })
    }
    scheduleRefresh()
  }

  function lockShortage(shortageId: number): void {
    lockedShortageIds.value = new Set(lockedShortageIds.value).add(shortageId)
  }

  function scheduleRefresh(): void {
    if (refreshTimer) {
      window.clearTimeout(refreshTimer)
    }

    refreshTimer = window.setTimeout(() => {
      refreshTimer = undefined
      void refresh()
        .then(() => {
          lockedShortageIds.value = new Set()
          toast.success('Dane zostały odświeżone', 'Pobrano aktualny stan braków.')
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
    handleShortageConflict,
    lockedShortageIds,
  }
}
