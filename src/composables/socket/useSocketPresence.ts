import { onScopeDispose } from 'vue'

import { socketClient } from '@/sockets/SocketClient'

export function useSocketPresence(page: string, tab = 'default'): void {
  void socketClient.enterPresence(page, tab)

  onScopeDispose(() => {
    void socketClient.leavePresence(page, tab)
  })
}

export function useSocketPresenceSubscription(page: string, tab = 'default'): void {
  void socketClient.subscribePresence(page, tab)
}
