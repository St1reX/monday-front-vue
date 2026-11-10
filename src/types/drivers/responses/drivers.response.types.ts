import type { DriverTransportSource } from '@/constants/drivers/drivers.const'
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
export type DriverTransport = DriverRouteResponse & {
  id: number
  source: DriverTransportSource
  departmentId: number
  department: DriverReference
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
  }>
  acceptedAt: string | null
  pickedUpAt: string | null
  deliveredAt: string | null
  createdAt: string
  updatedAt: string
}
export type DriverTrigger = DriverRouteResponse & {
  id: number
  name: string
  active: boolean
  priority: number
  departmentId: number
  contractorId: number | null
  maxPallets: number | null
  maxWeightKg: number | null
  department: DriverReference
  contractor: { id: number; name: string } | null
  pickupWarehouse: DriverReference | null
  pickupProductionSite: DriverReference | null
  deliveryWarehouse: DriverReference | null
  deliveryProductionSite: DriverReference | null
  createdAt: string
  updatedAt: string
}
