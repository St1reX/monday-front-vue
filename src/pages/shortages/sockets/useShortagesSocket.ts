import { computed, onScopeDispose, ref, type Ref } from 'vue'

import { useSocketEvent } from '@/composables/socket/useSocketEvent'
import { useSocketPresence } from '@/composables/socket/useSocketPresence'
import { useAppToast } from '@/composables/useAppToast'

const refreshDelayMs = 5_000

type ShortageChangedEvent = {
  shortageId: number
}

type UseShortagesSocketOptions = {
  departmentSlug: Readonly<Ref<string>>
  refresh: () => Promise<void>
}

export function useShortagesSocket({ departmentSlug, refresh }: UseShortagesSocketOptions) {
  const toast = useAppToast()
  const lockedShortageIds = ref(new Set<number>())
  let refreshTimer: ReturnType<typeof window.setTimeout> | undefined

  const shortageSocketPage = computed(() =>
    departmentSlug.value ? `${departmentSlug.value}-braki` : null,
  )
  useSocketPresence(shortageSocketPage)

  useSocketEvent<ShortageChangedEvent>('shortages_shortage_created', handleExternalShortageChange)
  useSocketEvent<ShortageChangedEvent>('shortages_shortage_updated', handleExternalShortageChange)
  useSocketEvent<ShortageChangedEvent>('shortages_shortage_archived', handleExternalShortageChange)

  function handleShortageConflict(shortageId: number): void {
    lockShortage(shortageId)
    scheduleRefresh()
  }

  function handleExternalShortageChange(event: ShortageChangedEvent): void {
    const isRefreshAlreadyScheduled = Boolean(refreshTimer)
    lockShortage(event.shortageId)
    if (!isRefreshAlreadyScheduled) {
      toast.warning('Brak został zmieniony', 'Odświeżę dane za 5 sekund.')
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
