import type { LocationKind } from '@/types/locations/responses/locations.response.types'

export type { DriverTransportSource, DriverTransportType } from '@/constants/drivers/drivers.const'

export type DriverLocationOption = {
  id: number
  kind: LocationKind
  label: string
}
