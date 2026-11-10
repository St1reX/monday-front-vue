import type { DriverTransportSource } from '@/types/drivers/drivers.types'

export const driverRoleSlug = 'driver'

export const driverTransportSourceOptions: { label: string; value: DriverTransportSource }[] = [
  { label: 'Ręczne', value: 'manual' },
  { label: 'Automatyczne', value: 'automatic' },
]
