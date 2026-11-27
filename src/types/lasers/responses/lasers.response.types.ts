import type { LocationResponse } from '@/types/locations/responses/locations.response.types'

export type Laser = {
  id: number
  name: string
  productionSiteId: number | null
  productionSite: LocationResponse | null
  description: string | null
  color: string | null
  active: boolean
  sortOrder: number
  createdAt: string
  updatedAt: string
}
