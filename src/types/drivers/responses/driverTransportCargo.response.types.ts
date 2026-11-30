import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'

export type DriverTransportCargo = {
  kind: 'pallet' | 'order_item' | 'shortage'
  id: number
  name: string | null
  skuCode: string | null
  quantity: number
  orderId: number | null
  weightKg: number | null
}
export type DriverCargoRow = DriverTransportCargo & {
  releasedAt?: string | null
  status?: StatusResponse
}
export type DriverCargoOrder = {
  id: number
  name: string | null
  company: string | null
  dateTo: string | null
  department: { id: number; name: string }
  warehouseOrder: {
    id: number
    orderNumber: string
    company: string | null
    dateTo: string | null
  } | null
  pallets: DriverTransportCargo[]
}
export type DriverCargoLaser = {
  id: number
  name: string
  productionSiteId: number | null
  productionSiteName: string | null
}
export type DriverCargoDepartment = { id: number; name: string }
