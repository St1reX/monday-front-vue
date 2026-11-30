import type { MachineType } from '@/types/machines/responses/machines.response.types'

export const machineTypeOptions: Array<{ label: string; value: MachineType }> = [
  { label: 'Laser', value: 'LASER' },
  { label: 'Gilotyna', value: 'GUILLOTINE' },
]
