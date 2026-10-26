export const laserQueueItemSources = {
  orderItem: 'order-item',
  shortage: 'shortage',
} as const

export type LaserQueueItemSource =
  (typeof laserQueueItemSources)[keyof typeof laserQueueItemSources]

const defaultLaserBadgeColor = {
  background: '#edf3ff',
  color: '#345b9e',
  border: '#b8c9ef',
}

export function getLaserBadgeStyle(color?: string | null): Record<string, string> {
  if (!color || !/^#[0-9a-fA-F]{6}$/.test(color)) {
    return {
      backgroundColor: defaultLaserBadgeColor.background,
      color: defaultLaserBadgeColor.color,
      borderColor: defaultLaserBadgeColor.border,
    }
  }

  return {
    backgroundColor: `${color}1f`,
    color,
    borderColor: `${color}55`,
  }
}
