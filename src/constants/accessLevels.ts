export const accessLevels = {
  read: 'read',
  write: 'write',
  manage: 'manage',
} as const

export type AccessLevel = (typeof accessLevels)[keyof typeof accessLevels]

export const accessLevelLabels: Record<AccessLevel, string> = {
  [accessLevels.read]: 'Odczyt',
  [accessLevels.write]: 'Edycja',
  [accessLevels.manage]: 'Zarządzanie',
}

const accessRank: Record<AccessLevel, number> = {
  read: 1,
  write: 2,
  manage: 3,
}

export function hasRequiredAccessLevel(actual: AccessLevel, required: AccessLevel): boolean {
  return accessRank[actual] >= accessRank[required]
}
