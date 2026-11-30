import type { DriverTransportSource, DriverTransportType } from '../drivers.types'
import type { LocationResponse } from '@/types/locations/responses/locations.response.types'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'

type DriverRouteResponse = {
  pickupWarehouseId: number | null
  pickupProductionSiteId: number | null
  deliveryWarehouseId: number | null
  deliveryProductionSiteId: number | null
}

export type DriverReference = { id: number; name: string; slug: string }
export type DriverTransportUser = { id: number; username: string }
export type DriverTransportLocation = {
  id: number
  name: string
  kind: 'warehouse' | 'production-site'
}
export type ActiveDriverTransport = {
  id: number
  creator: DriverTransportUser | null
  type: DriverTransportType
  source: DriverTransportSource
  pickup: DriverTransportLocation | null
  delivery: DriverTransportLocation | null
  notes: string | null
  palletCount: number
  orderItemCount: number
  shortageCount: number
  status: Pick<StatusResponse, 'code' | 'label' | 'color'>
  createdAt: string
}
export type DriverTransport = DriverRouteResponse & {
  id: number
  type: DriverTransportType
  source: DriverTransportSource
  departmentId: number | null
  department: DriverReference | null
  triggerId: number | null
  status: StatusResponse
  createdById: number | null
  creator: DriverTransportUser | null
  driverId: number | null
  driver: DriverTransportUser | null
  pickupWarehouse: LocationResponse | null
  pickupProductionSite: LocationResponse | null
  deliveryWarehouse: LocationResponse | null
  deliveryProductionSite: LocationResponse | null
  notes: string | null
  weightKg: number | null
  pallets: Array<{
    id: number
    name: string
    type: string | null
    weightKg: number | null
    status: StatusResponse
    releasedAt: string | null
  }>
  orderItems: Array<{
    id: number
    orderId: number
    skuCode: string
    name: string
    quantity: number
    releasedAt: string | null
  }>
  shortages: Array<{
    id: number
    departmentId: number
    skuCode: string | null
    name: string | null
    quantity: number
    stage: DriverTransportType
    releasedAt: string | null
  }>
  acceptedAt: string | null
  pickedUpAt: string | null
  deliveredAt: string | null
  createdAt: string
  updatedAt: string
}
export type DriverTrigger = DriverRouteResponse & {
  id: number
  type: DriverTransportType
  isCronTrigger: boolean
  laserId: number | null
  laser: { id: number; name: string; productionSiteId: number | null } | null
  scheduleDays: number[]
  scheduleTimes: string[]
  lastScheduledAt: string | null
  lastScheduledTransportCount: number
  name: string
  active: boolean
  priority: number
  departmentId: number | null
  contractorId: number | null
  maxPallets: number | null
  maxWeightKg: number | null
  department: DriverReference | null
  contractor: { id: number; name: string } | null
  pickupWarehouse: DriverReference | null
  pickupProductionSite: DriverReference | null
  deliveryWarehouse: DriverReference | null
  deliveryProductionSite: DriverReference | null
  createdAt: string
  updatedAt: string
}
