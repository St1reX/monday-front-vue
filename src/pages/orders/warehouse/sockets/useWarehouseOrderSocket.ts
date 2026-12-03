import { onScopeDispose, type MaybeRefOrGetter, toValue } from 'vue'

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
  warehouse_orders_merged: ['Scalono zamówienia', 'scalił zamówienia magazynowe'],
  packages_changed: ['Zmieniono paczki', 'zmienił dane paczek'],
  pallets_changed: ['Zmieniono palety', 'zmienił układ palet'],
  department_orders_changed: ['Zmieniono zamówienia działowe', 'zmienił zamówienia działowe'],
  orders_items_changed: ['Zmieniono pozycje działowe', 'zmienił pozycje działowe'],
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
