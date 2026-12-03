import type { driverTransportTypes } from '@/constants/drivers/drivers.const'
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
  expectedCargo?: Array<{
    kind: 'pallet' | 'order_item' | 'shortage'
    id: number
    quantity: number
  }>
  type?: DriverTransportType
  palletIds?: number[]
  orderItemIds?: number[]
  shortageIds?: number[]
  departmentId: number | null
  notes: string | null
  weightKg: number | null
}
export type DriverTransportCargoQuery =
  | { type: typeof driverTransportTypes.container; orderIds: string }
  | { type: typeof driverTransportTypes.cut_parts; laserId: number }
  | { type: typeof driverTransportTypes.finished_shortages; departmentId: number }
export type DriverTriggerInput = DriverRouteInput & {
  type?: DriverTransportType
  isCronTrigger?: boolean
  laserId: number | null
  scheduleDays: number[]
  scheduleTimes: string[]
  name: string
  active: boolean
  priority: number
  departmentId: number | null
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
