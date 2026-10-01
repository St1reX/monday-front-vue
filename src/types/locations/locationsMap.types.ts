import type { LocationKind } from './responses/locations.response.types'

export type CompanyLocationMapPoint = {
  id: string
  label: string
  kind: LocationKind | 'contractor'
  latitude: number | null
  longitude: number | null
  address: string | null
}
