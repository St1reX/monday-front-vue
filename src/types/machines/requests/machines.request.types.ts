import type { MachineType } from '../responses/machines.response.types'

export type MachineInput = {
  type: MachineType
  name: string
  productionSiteId: number | null
  description: string | null
  color: string | null
  active: boolean
  sortOrder: number
}
