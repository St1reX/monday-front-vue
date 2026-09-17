import type { SocketActor } from '@/types/sockets/socket.types'

export type WarehouseSocketEvent = {
  warehouseOrderId: number
  palletId?: number
  packageId?: number
  departmentOrderId?: number
  actor: SocketActor | null
}
