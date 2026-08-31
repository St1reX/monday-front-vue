export const orderStatusCodes = {
  active: 'ACTIVE',
  sentToWarehouse: 'SENT_TO_WAREHOUSE',
  archived: 'ARCHIVED',
} as const

export const orderItemStatusCodes = {
  cut: 'CUT',
  done: 'DONE',
  packed: 'PACKED',
} as const

export const laserStatusCodes = {
  waiting: 'LASER_WAITING',
  cut: 'LASER_CUT',
} as const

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
