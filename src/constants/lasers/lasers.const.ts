export const laserQueueItemSources = {
  orderItem: 'order-item',
  shortage: 'shortage',
} as const

export type LaserQueueItemSource = (typeof laserQueueItemSources)[keyof typeof laserQueueItemSources]

type LaserBadgeColors = {
  background: string
  color: string
  border: string
}

const defaultLaserBadgeColors: LaserBadgeColors = {
  background: '#edf3ff',
  color: '#345b9e',
  border: '#b8c9ef',
}

export const laserBadgeColors: Record<string, LaserBadgeColors> = {
  groszek: {
    background: '#e7fbf4',
    color: '#0c6e51',
    border: '#9be3ce',
  },
  kamionka: {
    background: '#fff5dc',
    color: '#98600a',
    border: '#f6cf85',
  },
  tomek: {
    background: '#f4eeff',
    color: '#6439a4',
    border: '#d0b6f5',
  },
}

export function getLaserBadgeStyle(laserName?: string): Record<string, string> {
  const normalizedName = laserName?.toLocaleLowerCase('pl-PL') ?? ''
  const colors =
    Object.entries(laserBadgeColors).find(([name]) => normalizedName.includes(name))?.[1] ??
    defaultLaserBadgeColors

  return {
    backgroundColor: colors.background,
    color: colors.color,
    borderColor: colors.border,
  }
}
