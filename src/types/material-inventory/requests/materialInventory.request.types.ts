export type MaterialRollCreatePayload = {
  number: string
  receivedDate: string
  weight: number
  width: number
  thickness: number
  grade: string | null
  hardness: number
  laserId: number
}

export type MaterialRollUpdatePayload = Partial<MaterialRollCreatePayload>

export type MaterialRollInstallPayload = {
  machine: MaterialRollMachine
  installDate: string
  isPartial: boolean
  partialWeight?: number
}
import type { MaterialRollMachine } from '@/constants/material-inventory/materialInventory.const'
