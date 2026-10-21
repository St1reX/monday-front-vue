export const palletStatusCodes = {
  inProgress: 'in_progress',
  waitingForDriverPickup: 'waiting_for_driver_pickup',
  pickedUpByDriver: 'picked_up_by_driver',
  deliveredByDriver: 'delivered_by_driver',
} as const

export const palletTypes = {
  euroPallet: 'EuPaleta',
  crate: 'Skrzynia',
} as const

export type PalletType = (typeof palletTypes)[keyof typeof palletTypes]

export const palletConstructionWeights: Record<PalletType, number> = {
  [palletTypes.euroPallet]: 25,
  [palletTypes.crate]: 65,
}

export function getPalletConstructionWeight(type: PalletType | null): number {
  return type ? palletConstructionWeights[type] : 0
}

export const palletItemSourceTypes = {
  order: 'order',
  warehouse: 'warehouse',
} as const

export type PalletItemSourceType = (typeof palletItemSourceTypes)[keyof typeof palletItemSourceTypes]
