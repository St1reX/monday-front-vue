import { onScopeDispose, toValue, watch, type MaybeRefOrGetter } from 'vue'

import { socketClient } from '@/sockets/SocketClient'

type PresenceTarget = {
  page: string
  tab: string
}

export function useSocketPresence(
  page: MaybeRefOrGetter<string | null | undefined>,
  tab: MaybeRefOrGetter<string | null | undefined> = 'default',
): void {
  let currentTarget: PresenceTarget | null = null

  const stop = watch(
    () => ({
      page: toValue(page)?.trim() || null,
      tab: toValue(tab)?.trim() || null,
    }),
    (target) => {
      if (currentTarget) {
        void socketClient.leavePresence(currentTarget.page, currentTarget.tab)
        currentTarget = null
      }

      if (!target.page || !target.tab) return

      currentTarget = {
        page: target.page,
        tab: target.tab,
      }
      void socketClient.enterPresence(target.page, target.tab)
    },
    { immediate: true },
  )

  onScopeDispose(() => {
    stop()

    if (currentTarget) {
      void socketClient.leavePresence(currentTarget.page, currentTarget.tab)
      currentTarget = null
    }
  })
}

export function useSocketPresenceSubscription(
  page: MaybeRefOrGetter<string | null | undefined>,
  tab: MaybeRefOrGetter<string | null | undefined> = 'default',
): void {
  const stop = watch(
    () => ({
      page: toValue(page)?.trim() || null,
      tab: toValue(tab)?.trim() || null,
    }),
    (target) => {
      if (!target.page || !target.tab) return

      void socketClient.subscribePresence(target.page, target.tab)
    },
    { immediate: true },
  )

  onScopeDispose(stop)
}
