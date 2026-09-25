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
  machine: string | null
  installedAt: string | null
  partialInstall: boolean
  originalWeightBeforePartial: number | null
  documentPath: string | null
  documentOriginalName: string | null
  laserId: number
  laserName: string
}
