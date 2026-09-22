import type { SocketActor } from '@/types/sockets/socket.types'

export type OrderSocketEvent = {
  orderId: number
  actor: SocketActor | null
}

export type OrderItemsSocketEvent = OrderSocketEvent & {
  itemIds: number[]
}

export type CuttingPalletSocketEvent = OrderSocketEvent & {
  cuttingPalletId: number
}
