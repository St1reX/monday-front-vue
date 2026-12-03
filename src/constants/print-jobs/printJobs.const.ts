export const printSourceKinds = {
  productionSite: 'production-site',
  warehouse: 'warehouse',
} as const

export type PrintSourceKind = (typeof printSourceKinds)[keyof typeof printSourceKinds]

export const printSizes = { small: 'small', medium: 'medium', large: 'large' } as const
export type PrintSize = (typeof printSizes)[keyof typeof printSizes]

export const printJobStatusCodes = {
  pending: 'PENDING',
  claimed: 'CLAIMED',
  completed: 'COMPLETED',
  failed: 'FAILED',
} as const
export type PrintJobStatusCode = (typeof printJobStatusCodes)[keyof typeof printJobStatusCodes]
