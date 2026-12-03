import { onScopeDispose, type MaybeRefOrGetter, toValue } from 'vue'

import { orderSocketEvents } from '@/sockets/orders/ordersSocketEvents.const'
import { packageSocketEvents } from '@/sockets/package/packageSocketEvents.const'
import { palletSocketEvents } from '@/sockets/pallets/palletsSocketEvents.const'
import { warehouseSocketEvents } from '@/sockets/warehouse/warehouseSocketEvents.const'
import { useSocketEvent } from '@/composables/socket/useSocketEvent'
import { useSocketPresence } from '@/composables/socket/useSocketPresence'
import { useSocketRefreshToast } from '@/composables/socket/useSocketRefreshToast'
import type { WarehouseSocketEvent } from '@/types/warehouse/sockets/warehouse.socket.types'

const refreshDelayMs = 3_000

type Options = {
  page: string
  warehouseOrderId?: MaybeRefOrGetter<number>
  refresh: (event: WarehouseSocketEvent) => Promise<void>
}

const eventMessages: Record<string, [string, string]> = {
  [warehouseSocketEvents.ordersMerged]: ['Scalono zamówienia', 'scalił zamówienia magazynowe'],
  [packageSocketEvents.changed]: ['Zmieniono paczki', 'zmienił dane paczek'],
  [palletSocketEvents.changed]: ['Zmieniono palety', 'zmienił układ palet'],
  [orderSocketEvents.ordersChanged]: ['Zmieniono zamówienia działowe', 'zmienił zamówienia działowe'],
  [orderSocketEvents.itemsChanged]: ['Zmieniono pozycje działowe', 'zmienił pozycje działowe'],
}

export function useWarehouseOrderSocket({ page, warehouseOrderId, refresh }: Options): void {
  const { showSocketRefreshToast } = useSocketRefreshToast()
  let timer: ReturnType<typeof window.setTimeout> | undefined

  useSocketPresence(page, () =>
    warehouseOrderId ? String(toValue(warehouseOrderId) || '') : 'list',
  )

  Object.keys(eventMessages).forEach((eventName) => {
    useSocketEvent<WarehouseSocketEvent>(eventName, (event) => {
      if (warehouseOrderId && event.warehouseOrderId !== toValue(warehouseOrderId)) return
      const eventMessage = eventMessages[eventName]
      if (!eventMessage) return

      const [title, action] = eventMessage
      if (!timer) showSocketRefreshToast({ title, action, actor: event.actor, refreshDelayMs })
      if (timer) window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        timer = undefined
        void refresh(event)
      }, refreshDelayMs)
    })
  })

  onScopeDispose(() => {
    if (timer) window.clearTimeout(timer)
  })
}
