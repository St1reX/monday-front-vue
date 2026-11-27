import { ref } from 'vue'
import { useRequireAccess } from '@/composables/auth/useRequireAccess'
import { driversAccess } from '@/constants/access'
import { useAuthStore } from '@/stores/auth.store'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'

const visible = ref(false)
const snoozeDurationMs = 10 * 60 * 1000

export function useTransportPrompt() {
  const authStore = useAuthStore()
  const { canAccess } = useRequireAccess()

  function storageKey(): string {
    return `monday:transport-prompt:snoozed-until:${authStore.user?.id ?? 'anonymous'}`
  }

  function askAfterStatusChange(
    previousStatus: StatusResponse | null,
    nextStatus: StatusResponse | null,
  ): void {
    if (
      !nextStatus?.isCutStatus ||
      previousStatus?.code === nextStatus.code ||
      !canAccess(driversAccess.write)
    )
      return

    try {
      if (Date.now() < Number(localStorage.getItem(storageKey()))) return
    } catch {
      // Brak dostępu do localStorage nie blokuje pytania o transport.
    }

    visible.value = true
  }

  function dismiss(): void {
    visible.value = false
  }

  function snooze(): void {
    try {
      localStorage.setItem(storageKey(), String(Date.now() + snoozeDurationMs))
    } catch {
      // Brak dostępu do localStorage nie blokuje zamknięcia pytania.
    }
    dismiss()
  }

  return { visible, askAfterStatusChange, dismiss, snooze }
}
