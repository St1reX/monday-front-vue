import type { DriverTransportSource } from '../drivers.types'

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
  departmentId: number | null
  notes: string
  weightKg: number | null
}
export type DriverTriggerInput = DriverRouteInput & {
  name: string
  active: boolean
  priority: number
  departmentId: number
  contractorId: number | null
  maxPallets: number | null
  maxWeightKg: number | null
}
export type DriverTransportsQuery = {
  status?: string
  source?: DriverTransportSource
  departmentId?: number
  driverId?: number
  mine?: boolean
  beforeId?: number
  limit?: number
}
