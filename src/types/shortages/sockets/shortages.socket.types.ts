import type { SocketActor } from '@/types/sockets/socket.types'

export type ShortageSocketEvent = {
  shortageId: number
  actor: SocketActor | null
}
