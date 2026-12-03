export const driverTransportTypes = {
  container: 'container',
  cut_parts: 'cut_parts',
  finished_shortages: 'finished_shortages',
  custom: 'custom',
} as const

export const driverTransportSources = { manual: 'manual', automatic: 'automatic' } as const

export type DriverTransportSource = (typeof driverTransportSources)[keyof typeof driverTransportSources]
export type DriverTransportType = (typeof driverTransportTypes)[keyof typeof driverTransportTypes]

export const driverTransportStatusCodes = {
  pending: 'pending',
  accepted: 'accepted',
  pickedUp: 'picked_up',
  delivered: 'delivered',
  cancelled: 'cancelled',
} as const

export const driverRoleSlug = 'driver'
export const driverTransportTypeLabels: Record<DriverTransportType, string> = {
  cut_parts: 'Formatki',
  container: 'Palety / skrzynie',
  finished_shortages: 'Gotowe braki',
  custom: 'Inny transport',
}
export const driverTransportTypeOptions = (
  Object.keys(driverTransportTypeLabels) as DriverTransportType[]
).map((value) => ({ value, label: driverTransportTypeLabels[value] }))

export const driverTransportSourceOptions: { label: string; value: DriverTransportSource }[] = [
  { label: 'Ręczne', value: driverTransportSources.manual },
  { label: 'Automatyczne', value: driverTransportSources.automatic },
]
