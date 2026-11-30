import type { DriverTransportSource, DriverTransportType } from '@/types/drivers/drivers.types'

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
  { label: 'Ręczne', value: 'manual' },
  { label: 'Automatyczne', value: 'automatic' },
]
