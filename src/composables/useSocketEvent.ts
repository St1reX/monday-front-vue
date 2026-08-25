import { onScopeDispose } from 'vue'

import { socketClient } from '@/sockets/SocketClient'
import type { SocketEventHandler } from '@/sockets/socket.types'

export function useSocketEvent<TPayload = unknown>(
  eventName: string,
  handler: SocketEventHandler<TPayload>,
): void {
  const unsubscribe = socketClient.on(eventName, handler)

  onScopeDispose(unsubscribe)
}
