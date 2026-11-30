import type { LocationResponse } from '@/types/locations/responses/locations.response.types'

export type MachineType = 'LASER' | 'GUILLOTINE'

export type Machine = {
  type: MachineType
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
