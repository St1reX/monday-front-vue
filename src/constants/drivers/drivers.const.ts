export const driverRoleSlug = 'driver'
export const driverAdminSections = {
  transports: 'drivers-transports',
  triggers: 'drivers-triggers',
  drivers: 'drivers-users',
} as const

export const driverTransportStatusCodes = {
  pending: 'pending',
  accepted: 'accepted',
  pickedUp: 'picked_up',
  delivered: 'delivered',
} as const
export type DriverTransportStatusCode =
  (typeof driverTransportStatusCodes)[keyof typeof driverTransportStatusCodes]
export const driverTransportStatusOptions = [
  { label: 'Oczekuje na kierowcę', value: driverTransportStatusCodes.pending },
  { label: 'Przyjęty', value: driverTransportStatusCodes.accepted },
  { label: 'Odebrany', value: driverTransportStatusCodes.pickedUp },
  { label: 'Dostarczony', value: driverTransportStatusCodes.delivered },
]
export const driverTransportSources = { manual: 'manual', automatic: 'automatic' } as const
export type DriverTransportSource =
  (typeof driverTransportSources)[keyof typeof driverTransportSources]
export const driverTransportSourceOptions = [
  { label: 'Ręczne', value: driverTransportSources.manual },
  { label: 'Automatyczne', value: driverTransportSources.automatic },
]
export const driverTriggerActivityOptions = [
  { label: 'Aktywne', value: true },
  { label: 'Wyłączone', value: false },
]
export const driverTransportPageSize = 50
