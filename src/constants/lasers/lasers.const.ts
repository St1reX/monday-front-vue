export const laserQueueItemSources = {
  orderItem: 'order-item',
  shortage: 'shortage',
} as const

export type LaserQueueItemSource = (typeof laserQueueItemSources)[keyof typeof laserQueueItemSources]
