import { onScopeDispose } from 'vue'

import {
  driverTransportSocketEvents,
  driverSocketEvents,
} from '@/sockets/drivers/driversSocketEvents.const'
import { useSocketPresence } from '@/composables/socket/useSocketPresence'
import { useSocketEvent } from '@/composables/socket/useSocketEvent'
import { socketClient } from '@/sockets/SocketClient'
import { driversSocketPage } from './driverSocketPages'

export function useDriverTransportsSocket(refresh: () => Promise<void>): void {
  let refreshTimer: ReturnType<typeof setTimeout> | undefined
  let disposed = false
  useSocketPresence(driversSocketPage, 'transports')
  function scheduleRefresh(): void {
    if (disposed) return
    if (refreshTimer) clearTimeout(refreshTimer)
    refreshTimer = setTimeout(() => {
      void refresh()
    }, 150)
  }
  for (const event of Object.values(driverTransportSocketEvents))
    useSocketEvent(event, scheduleRefresh)
  useSocketEvent(driverSocketEvents.cargoChanged, scheduleRefresh)
  useSocketEvent('connect', () => {
    void socketClient.enterPresence(driversSocketPage, 'transports').then(scheduleRefresh)
  })
  onScopeDispose(() => {
    disposed = true
    if (refreshTimer) clearTimeout(refreshTimer)
  })
}
