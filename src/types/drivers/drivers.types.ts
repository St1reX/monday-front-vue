import type { LocationKind } from '@/types/locations/responses/locations.response.types'

export type DriverTransportSource = 'manual' | 'automatic'
export type DriverTransportType = 'container' | 'cut_parts' | 'finished_shortages' | 'custom'

export type DriverLocationOption = {
  id: number
  kind: LocationKind
  label: string
}
