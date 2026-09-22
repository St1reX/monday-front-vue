import { onScopeDispose, type MaybeRefOrGetter, toValue } from 'vue'

import { useSocketEvent } from '@/composables/socket/useSocketEvent'
import { useSocketPresence } from '@/composables/socket/useSocketPresence'
import { useSocketRefreshToast } from '@/composables/sockets/useSocketRefreshToast'
import type { WarehouseSocketEvent } from '@/types/warehouse/sockets/warehouse.socket.types'

const refreshDelayMs = 3_000

type Options = {
  page: string
  warehouseOrderId?: MaybeRefOrGetter<number>
  refresh: (event: WarehouseSocketEvent) => Promise<void>
}

const eventMessages: Record<string, [string, string]> = {
  warehouse_pallet_created: ['Dodano paletę', 'dodał paletę'],
  warehouse_pallet_deleted: ['Usunięto paletę', 'usunął paletę'],
  warehouse_pallet_updated: ['Zmieniono dane palety', 'zmienił dane palety'],
  warehouse_pallet_item_added: ['Dodano pozycję na paletę', 'dodał pozycję na paletę'],
  warehouse_pallet_item_removed: ['Usunięto pozycję z palety', 'usunął pozycję z palety'],
  warehouse_pallet_department_order_assigned: ['Przypisano paletę', 'przypisał paletę do zamówienia działowego'],
  warehouse_pallet_department_order_unassigned: ['Odpięto paletę', 'odpiął paletę od zamówienia działowego'],
  warehouse_package_created: ['Dodano paczkę', 'dodał paczkę'],
  warehouse_package_deleted: ['Usunięto paczkę', 'usunął paczkę'],
  warehouse_package_updated: ['Zmieniono dane paczki', 'zmienił dane paczki'],
  warehouse_package_item_added: ['Dodano pozycję do paczki', 'dodał pozycję do paczki'],
  warehouse_package_item_removed: ['Usunięto pozycję z paczki', 'usunął pozycję z paczki'],
  warehouse_package_label_generated: ['Wygenerowano etykietę', 'wygenerował etykietę paczki'],
  warehouse_department_orders_created: ['Utworzono zamówienia działowe', 'przekazał braki do produkcji'],
  warehouse_department_orders_archived: ['Zarchiwizowano zamówienia działowe', 'zakończył realizację zamówienia'],
  department_order_pallet_created: ['Dodano paletę działową', 'dodał paletę działową'],
  department_order_pallet_updated: ['Zmieniono paletę działową', 'zmienił paletę działową'],
  department_order_pallet_deleted: ['Usunięto paletę działową', 'usunął paletę działową'],
  orders_item_completed: ['Pozycja działowa została ukończona', 'ukończył pozycję działową'],
}

export function useWarehouseOrderSocket({ page, warehouseOrderId, refresh }: Options): void {
  const { showSocketRefreshToast } = useSocketRefreshToast()
  let timer: ReturnType<typeof window.setTimeout> | undefined

  useSocketPresence(page, () => warehouseOrderId ? String(toValue(warehouseOrderId) || '') : 'list')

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

  onScopeDispose(() => { if (timer) window.clearTimeout(timer) })
}
