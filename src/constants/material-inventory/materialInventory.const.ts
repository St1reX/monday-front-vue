export const materialRollMachines = {
  laser: 'Laser',
  largeGuillotine: 'GilotynaDuza',
  smallGuillotine: 'GilotynaMala',
} as const

export type MaterialRollMachine = (typeof materialRollMachines)[keyof typeof materialRollMachines]

export const materialRollMachineOptions: Array<{
  value: MaterialRollMachine
  label: string
}> = [
  { value: materialRollMachines.laser, label: 'Laser' },
  { value: materialRollMachines.largeGuillotine, label: 'Gilotyna Duża' },
  { value: materialRollMachines.smallGuillotine, label: 'Gilotyna Mała' },
]

export const materialRollMachineLabels: Record<MaterialRollMachine, string> = {
  [materialRollMachines.laser]: 'Laser',
  [materialRollMachines.largeGuillotine]: 'Gilotyna Duża',
  [materialRollMachines.smallGuillotine]: 'Gilotyna Mała',
}
