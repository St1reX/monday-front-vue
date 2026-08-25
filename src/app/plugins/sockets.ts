import type { App } from 'vue'

import { socketClient } from '@/sockets/SocketClient'
import { useAuthStore } from '@/stores/auth.store'

export function installSockets(_app: App): void {
  const authStore = useAuthStore()

  authStore.$subscribe((_mutation, state) => {
    if (state.user) {
      socketClient.connect()
      return
    }

    socketClient.disconnect()
  })
}
