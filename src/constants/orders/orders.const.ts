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
