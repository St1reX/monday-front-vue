import type { DriverTransportSource, DriverTransportType } from '../drivers.types'

export type DriverTransportStatusInput = {
  status: string
  driverId: number | null
}

export type DriverRouteInput = {
  pickupWarehouseId: number | null
  pickupProductionSiteId: number | null
  deliveryWarehouseId: number | null
  deliveryProductionSiteId: number | null
}
export type ManualDriverTransportInput = DriverRouteInput & {
  type?: DriverTransportType
  palletIds?: number[]
  orderItemIds?: number[]
  shortageIds?: number[]
  departmentId: number | null
  notes: string
  weightKg: number | null
}
export type DriverTriggerInput = DriverRouteInput & {
  type?: DriverTransportType
  isCronTrigger?: boolean
  name: string
  active: boolean
  priority: number
  departmentId: number
  contractorId: number | null
  maxPallets: number | null
  maxWeightKg: number | null
}
export type DriverTransportsQuery = {
  type?: DriverTransportType
  status?: string
  source?: DriverTransportSource
  departmentId?: number
  driverId?: number
  mine?: boolean
  beforeId?: number
  limit?: number
}
