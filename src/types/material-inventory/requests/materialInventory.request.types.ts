export type MaterialRollCreatePayload = {
  number: string
  receivedDate: string
  weight: number
  width: number
  thickness: number
  grade: string | null
  hardness: number
  assignedMachineId?: number
}

export type MaterialRollUpdatePayload = Partial<MaterialRollCreatePayload>

export type MaterialRollInstallPayload = {
  installedMachineId: number
  installDate: string
  isPartial: boolean
  partialWeight?: number
}
