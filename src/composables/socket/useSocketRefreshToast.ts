import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import type { SocketActor } from '@/types/sockets/socket.types'

type SocketRefreshToastOptions = {
  title: string
  action: string
  actor: SocketActor | null
  refreshDelayMs: number
}

export function useSocketRefreshToast() {
  const toast = useAppToast()

  function showSocketRefreshToast({
    title,
    action,
    actor,
    refreshDelayMs,
  }: SocketRefreshToastOptions): void {
    const actorMessage = actor
      ? `Użytkownik ${actor.username} ${action}.`
      : 'Zmiana została wykonana automatycznie.'
    const refreshMessage = refreshDelayMs > 0
      ? ` Odświeżenie danych za ${formatDelay(refreshDelayMs)}.`
      : ''

    toast.warning(title, `${actorMessage}${refreshMessage}`)
  }

  return { showSocketRefreshToast }
}

function formatDelay(delayMs: number): string {
  const seconds = delayMs / 1_000

  return `${seconds} s`
}
