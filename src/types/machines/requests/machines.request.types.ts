import type { MachineType } from '../responses/machines.response.types'

export type MachineInput = {
  type: MachineType
  name: string
  productionSiteId: number
  description: string | null
  color: string | null
  active: boolean
  sortOrder: number
}
