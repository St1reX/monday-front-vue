import { onScopeDispose } from 'vue'
import { useSocketPresence } from '@/composables/socket/useSocketPresence'
import { useSocketEvent } from '@/composables/socket/useSocketEvent'
import { socketClient } from '@/sockets/SocketClient'
import { driversSocketPage } from './driverSocketPages'
import { driverTransportSocketEvents } from './driverTransportSocketEvents'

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
  useSocketEvent('drivers:cargo_changed', scheduleRefresh)
  useSocketEvent('connect', () => {
    void socketClient.enterPresence(driversSocketPage, 'transports').then(scheduleRefresh)
  })
  onScopeDispose(() => {
    disposed = true
    if (refreshTimer) clearTimeout(refreshTimer)
  })
}
