import type { SocketActor } from '@/types/sockets/socket.types'

export type OrderSocketEvent = {
  orderId: number
  actor: SocketActor | null
}

export type OrderItemSocketEvent = OrderSocketEvent & {
  itemId: number
}

export type CuttingPalletSocketEvent = OrderSocketEvent & {
  cuttingPalletId: number
}

export type OrderPalletSocketEvent = OrderSocketEvent & {
  palletId: number
}

export type OrderPalletContentsSocketEvent = OrderSocketEvent & {
  palletIds: number[]
  itemIds: number[]
}
