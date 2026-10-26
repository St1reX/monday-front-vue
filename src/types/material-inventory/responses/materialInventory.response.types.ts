export type MaterialRoll = {
  id: number
  number: string
  receivedDate: string
  weight: number
  width: number
  thickness: number
  grade: string | null
  hardness: number
  installDate: string | null
  machine: MaterialRollMachine | null
  installedAt: string | null
  partialInstall: boolean
  originalWeightBeforePartial: number | null
  documentPath: string | null
  documentOriginalName: string | null
  archivedAt: string | null
  laserId: number
  laserName: string
  laserColor: string | null
}
import type { MaterialRollMachine } from '@/constants/material-inventory/materialInventory.const'
