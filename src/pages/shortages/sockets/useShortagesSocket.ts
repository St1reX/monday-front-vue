import { computed, onScopeDispose, ref, type Ref } from 'vue'

import { shortageSocketEvents } from '@/sockets/shortages/shortagesSocketEvents.const'
import { useSocketEvent } from '@/composables/socket/useSocketEvent'
import { useSocketPresence } from '@/composables/socket/useSocketPresence'
import { useSocketRefreshToast } from '@/composables/socket/useSocketRefreshToast'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import type { ShortageSocketEvent } from '@/types/shortages/sockets/shortages.socket.types'

const refreshDelayMs = 3_000

type UseShortagesSocketOptions = {
  departmentSlug: Readonly<Ref<string>>
  refresh: () => Promise<void>
}

export function useShortagesSocket({ departmentSlug, refresh }: UseShortagesSocketOptions) {
  const toast = useAppToast()
  const { showSocketRefreshToast } = useSocketRefreshToast()
  const lockedShortageIds = ref(new Set<number>())
  let refreshTimer: ReturnType<typeof window.setTimeout> | undefined
  let refreshDepartmentSlug: string | null = null

  const shortageSocketPage = computed(() =>
    departmentSlug.value ? `${departmentSlug.value}-braki` : null,
  )
  useSocketPresence(shortageSocketPage)

  useSocketEvent<ShortageSocketEvent>(shortageSocketEvents.changed, handleExternalShortageChange)

  function handleShortageConflict(shortageId: number): void {
    lockShortage(shortageId)
    scheduleRefresh()
  }

  function handleExternalShortageChange(event: ShortageSocketEvent): void {
    handleExternalRowsChange(event.shortageId, event.actor)
  }

  function handleExternalRowsChange(shortageId: number, actor: ShortageSocketEvent['actor']): void {
    const isRefreshAlreadyScheduled = Boolean(refreshTimer)
    lockShortage(shortageId)
    if (!isRefreshAlreadyScheduled) {
      showSocketRefreshToast({
        title: 'Zmieniono listę braków',
        action: 'zmienił dane braku',
        actor,
        refreshDelayMs,
      })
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

    refreshDepartmentSlug = departmentSlug.value
    refreshTimer = window.setTimeout(() => {
      refreshTimer = undefined
      const targetDepartmentSlug = refreshDepartmentSlug
      refreshDepartmentSlug = null
      if (targetDepartmentSlug !== departmentSlug.value) return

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
