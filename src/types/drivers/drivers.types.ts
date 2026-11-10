import type { LocationKind } from '@/types/locations/responses/locations.response.types'

export type DriverTransportSource = 'manual' | 'automatic'

export type DriverLocationOption = {
  id: number
  kind: LocationKind
  label: string
}
