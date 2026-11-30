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
  installedMachineId: number | null
  installedMachineName: string | null
  installedAt: string | null
  partialInstall: boolean
  originalWeightBeforePartial: number | null
  documentPath: string | null
  documentOriginalName: string | null
  archivedAt: string | null
  assignedMachineId: number
  assignedMachineName: string
  assignedMachineColor: string | null
}
