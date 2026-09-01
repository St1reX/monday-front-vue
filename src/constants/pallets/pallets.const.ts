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
