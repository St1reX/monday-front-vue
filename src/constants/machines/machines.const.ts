export const machineTypes = { LASER: 'LASER', GUILLOTINE: 'GUILLOTINE' } as const
export type MachineType = (typeof machineTypes)[keyof typeof machineTypes]

export const machineTypeOptions: Array<{ label: string; value: MachineType }> = [
  { label: 'Laser', value: machineTypes.LASER },
  { label: 'Gilotyna', value: machineTypes.GUILLOTINE },
]
