import type { SocketActor } from '@/types/sockets/socket.types'

type ProductModifiedSocketEvent = {
  productId: number
  actor: SocketActor | null
}

export type ProductOrderModifiedSocketEvent = ProductModifiedSocketEvent & { itemIds: number[] }

export type ProductShortageModifiedSocketEvent = ProductModifiedSocketEvent & { shortageIds: number[] }
